<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

$pdo = getDB();

if (($_SESSION['usuario']['rol'] ?? '') !== 'ADMIN') {
    jsonResponse(['ok' => false, 'error' => 'Acceso denegado. Se requiere rol ADMIN.'], 403);
}

$accion = $_GET['accion'] ?? 'resumen';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

// 1. Obtener todo el estado del panel (KPIs + tablas)
if ($accion === 'resumen') {
    $colsUsr = $pdo->query("SHOW COLUMNS FROM usuarios")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('avatar_url', $colsUsr, true)) {
        $pdo->exec("ALTER TABLE usuarios ADD COLUMN avatar_url VARCHAR(255) NULL AFTER correo");
    }

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS lookbook (
            id INT AUTO_INCREMENT PRIMARY KEY,
            titulo VARCHAR(150) NOT NULL,
            categoria VARCHAR(100) NOT NULL DEFAULT 'Colorimetría y balayage',
            servicio_clave VARCHAR(100) NULL,
            descripcion TEXT NULL,
            imagen_url VARCHAR(255) NOT NULL,
            activo TINYINT(1) NOT NULL DEFAULT 1,
            creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $citasHoy = (int) $pdo->query("SELECT COUNT(*) FROM citas WHERE fecha = CURDATE() AND estado != 'CANCELADA'")->fetchColumn();
    $citasPendientes = (int) $pdo->query("SELECT COUNT(*) FROM citas WHERE estado = 'PENDIENTE'")->fetchColumn();
    $totalClientes = (int) $pdo->query("SELECT COUNT(*) FROM usuarios WHERE rol = 'CLIENTE'")->fetchColumn();
    $bajoStock = (int) $pdo->query("SELECT COUNT(*) FROM productos WHERE activo = 1 AND stock <= 5")->fetchColumn();

    $citas = $pdo->query('SELECT * FROM citas ORDER BY fecha DESC, id DESC')->fetchAll();
    $servicios = $pdo->query('SELECT * FROM servicios ORDER BY categoria, id')->fetchAll();
    $productos = $pdo->query('SELECT * FROM productos ORDER BY id DESC')->fetchAll();
    $lookbook = $pdo->query('SELECT * FROM lookbook ORDER BY id DESC')->fetchAll();
    $usuarios = $pdo->query('SELECT id, nombre, apellido_paterno, apellido_materno, telefono, correo, avatar_url, rol, activo, creado_en FROM usuarios ORDER BY id ASC')->fetchAll();
    $sesiones = $pdo->query('SELECT * FROM sesiones_log ORDER BY id DESC LIMIT 30')->fetchAll();

    jsonResponse([
        'ok'       => true,
        'admin_id' => (int) ($_SESSION['usuario']['id'] ?? 0),
        'kpis'     => [
            'citas_hoy'        => $citasHoy,
            'citas_pendientes' => $citasPendientes,
            'total_clientes'   => $totalClientes,
            'bajo_stock'       => $bajoStock,
        ],
        'citas'     => $citas,
        'servicios' => $servicios,
        'productos' => $productos,
        'lookbook'  => $lookbook,
        'usuarios'  => $usuarios,
        'sesiones'  => $sesiones,
    ]);
}

// 2. Actualizar estado o estilista de una cita
if ($accion === 'cita_actualizar') {
    $id        = (int) ($input['id'] ?? 0);
    $estado    = (string) ($input['estado'] ?? '');
    $estilista = trim((string) ($input['estilista'] ?? ''));

    $permitidos = ['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA'];
    if ($id <= 0 || !in_array($estado, $permitidos, true)) {
        jsonResponse(['ok' => false, 'error' => 'Datos de cita no válidos.'], 400);
    }

    $stmt = $pdo->prepare('UPDATE citas SET estado = :estado, estilista = :estilista WHERE id = :id');
    $stmt->execute([':estado' => $estado, ':estilista' => $estilista ?: 'Sin preferencia', ':id' => $id]);
    jsonResponse(['ok' => true]);
}

// 3. Registrar cita manual desde recepción
if ($accion === 'cita_crear') {
    $nombre    = trim((string) ($input['nombre_cliente'] ?? ''));
    $telefono  = preg_replace('/\D/', '', (string) ($input['telefono'] ?? ''));
    $servClave = trim((string) ($input['servicio_clave'] ?? ''));
    $servNom   = trim((string) ($input['servicio_nombre'] ?? ''));
    $estilista = trim((string) ($input['estilista'] ?? 'Yadira Darío'));
    $modalidad = trim((string) ($input['modalidad'] ?? 'En sucursal (Centro)'));
    $fecha     = trim((string) ($input['fecha'] ?? ''));
    $hora      = trim((string) ($input['hora'] ?? ''));
    $notas     = trim((string) ($input['notas'] ?? ''));

    if ($nombre === '' || strlen($telefono) < 8 || $servClave === '' || $fecha === '' || $hora === '') {
        jsonResponse(['ok' => false, 'error' => 'Completa nombre, teléfono, servicio, fecha y hora.'], 400);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO citas (nombre_cliente, telefono, servicio_clave, servicio_nombre, estilista, modalidad, fecha, hora, notas, estado)
         VALUES (:nombre, :tel, :sclave, :snombre, :estilista, :modalidad, :fecha, :hora, :notas, "CONFIRMADA")'
    );
    $stmt->execute([
        ':nombre'    => $nombre,
        ':tel'       => $telefono,
        ':sclave'    => $servClave,
        ':snombre'   => $servNom,
        ':estilista' => $estilista,
        ':modalidad' => $modalidad,
        ':fecha'     => $fecha,
        ':hora'      => $hora,
        ':notas'     => $notas,
    ]);
    jsonResponse(['ok' => true]);
}

// 4. Crear, editar o eliminar servicio
if ($accion === 'servicio_guardar') {
    $colCheck = $pdo->query("SHOW COLUMNS FROM servicios LIKE 'imagen_url'")->fetch();
    if (!$colCheck) {
        $pdo->exec("ALTER TABLE servicios ADD COLUMN imagen_url VARCHAR(255) NULL AFTER descripcion");
    }

    $datos = !empty($_POST) ? $_POST : $input;

    $id           = (int) ($datos['id'] ?? 0);
    $nombre       = trim((string) ($datos['nombre'] ?? ''));
    $categoria    = trim((string) ($datos['categoria'] ?? 'Corte, color y tratamientos'));
    $descripcion  = trim((string) ($datos['descripcion'] ?? ''));
    $precio       = (float) ($datos['precio'] ?? 0);
    $esValoracion = !empty($datos['es_valoracion']) && $datos['es_valoracion'] !== '0' && $datos['es_valoracion'] !== 'false' ? 1 : 0;
    $activo       = !isset($datos['activo']) || ($datos['activo'] !== '0' && $datos['activo'] !== 'false' && !empty($datos['activo'])) ? 1 : 0;
    $imagenUrl    = trim((string) ($datos['imagen_url'] ?? ''));

    if ($nombre === '') {
        jsonResponse(['ok' => false, 'error' => 'El nombre del servicio es obligatorio.'], 400);
    }

    if (!empty($_FILES['imagen_archivo']['name']) && $_FILES['imagen_archivo']['error'] === UPLOAD_ERR_OK) {
        $tmpName = $_FILES['imagen_archivo']['tmp_name'];
        $finfo   = new finfo(FILEINFO_MIME_TYPE);
        $mime    = $finfo->file($tmpName);

        $extPermitidas = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        if (!isset($extPermitidas[$mime])) {
            jsonResponse(['ok' => false, 'error' => 'Formato no válido. Usa JPG, PNG o WEBP.'], 400);
        }

        $carpetaDestino = dirname(__DIR__) . '/img/servicios';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $nombreArchivo = 'srv_' . date('Ymd_His') . '_' . bin2hex(random_bytes(3)) . '.' . $extPermitidas[$mime];
        $rutaFisica    = $carpetaDestino . '/' . $nombreArchivo;

        if (!move_uploaded_file($tmpName, $rutaFisica)) {
            jsonResponse(['ok' => false, 'error' => 'No se pudo guardar la imagen del servicio.'], 500);
        }

        $imagenUrl = 'img/servicios/' . $nombreArchivo;
    }

    if ($id > 0) {
        $stmt = $pdo->prepare(
            'UPDATE servicios SET nombre = :nombre, categoria = :cat, descripcion = :desc, imagen_url = :img, precio = :precio, es_valoracion = :val, activo = :activo WHERE id = :id'
        );
        $stmt->execute([
            ':nombre' => $nombre,
            ':cat'    => $categoria,
            ':desc'   => $descripcion,
            ':img'    => $imagenUrl !== '' ? $imagenUrl : null,
            ':precio' => $esValoracion ? 0 : $precio,
            ':val'    => $esValoracion,
            ':activo' => $activo,
            ':id'     => $id,
        ]);
    } else {
        $clave = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $nombre)) . '-' . random_int(10, 99);
        $stmt = $pdo->prepare(
            'INSERT INTO servicios (clave, nombre, categoria, descripcion, imagen_url, precio, es_valoracion, activo)
             VALUES (:clave, :nombre, :cat, :desc, :img, :precio, :val, :activo)'
        );
        $stmt->execute([
            ':clave'  => $clave,
            ':nombre' => $nombre,
            ':cat'    => $categoria,
            ':desc'   => $descripcion,
            ':img'    => $imagenUrl !== '' ? $imagenUrl : null,
            ':precio' => $esValoracion ? 0 : $precio,
            ':val'    => $esValoracion,
            ':activo' => $activo,
        ]);
    }
    jsonResponse(['ok' => true]);
}

if ($accion === 'servicio_eliminar') {
    $id = (int) ($input['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['ok' => false, 'error' => 'ID de servicio no válido.'], 400);
    }

    $colCheck = $pdo->query("SHOW COLUMNS FROM servicios LIKE 'imagen_url'")->fetch();
    if ($colCheck) {
        $stmtImg = $pdo->prepare('SELECT imagen_url FROM servicios WHERE id = :id LIMIT 1');
        $stmtImg->execute([':id' => $id]);
        $serv = $stmtImg->fetch();

        if ($serv && str_starts_with((string) ($serv['imagen_url'] ?? ''), 'img/servicios/')) {
            $rutaArchivo = dirname(__DIR__) . '/' . $serv['imagen_url'];
            if (is_file($rutaArchivo)) {
                @unlink($rutaArchivo);
            }
        }
    }

    $stmt = $pdo->prepare('DELETE FROM servicios WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

// 5. Crear, editar, ajustar stock o eliminar producto
if ($accion === 'producto_guardar') {
    $datos = !empty($_POST) ? $_POST : $input;

    $id           = (int) ($datos['id'] ?? 0);
    $nombre       = trim((string) ($datos['nombre'] ?? ''));
    $marca        = trim((string) ($datos['marca'] ?? 'A.V.Y.N.A'));
    $categoria    = trim((string) ($datos['categoria'] ?? 'shampoo'));
    $presentacion = trim((string) ($datos['presentacion'] ?? ''));
    $descripcion  = trim((string) ($datos['descripcion'] ?? ''));
    $precio       = (float) ($datos['precio'] ?? 0);
    $stock        = max(0, (int) ($datos['stock'] ?? 0));
    $imagenUrl    = trim((string) ($datos['imagen_url'] ?? ''));

    if ($nombre === '' || $marca === '' || $precio <= 0) {
        jsonResponse(['ok' => false, 'error' => 'Nombre, marca y precio mayor a 0 son obligatorios.'], 400);
    }

    if (!empty($_FILES['imagen_archivo']['name']) && $_FILES['imagen_archivo']['error'] === UPLOAD_ERR_OK) {
        $tmpName = $_FILES['imagen_archivo']['tmp_name'];
        $finfo   = new finfo(FILEINFO_MIME_TYPE);
        $mime    = $finfo->file($tmpName);

        $extPermitidas = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        if (!isset($extPermitidas[$mime])) {
            jsonResponse(['ok' => false, 'error' => 'Formato no válido. Sube una imagen JPG, PNG o WEBP.'], 400);
        }

        $carpetaDestino = dirname(__DIR__) . '/img/productos';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $nombreArchivo = 'prod_' . date('Ymd_His') . '_' . bin2hex(random_bytes(3)) . '.' . $extPermitidas[$mime];
        $rutaFisica    = $carpetaDestino . '/' . $nombreArchivo;

        if (!move_uploaded_file($tmpName, $rutaFisica)) {
            jsonResponse(['ok' => false, 'error' => 'No se pudo guardar la imagen en el servidor.'], 500);
        }

        $imagenUrl = 'img/productos/' . $nombreArchivo;
    }

    if ($imagenUrl === '') {
        $imagenUrl = 'img/logo2.png';
    }

    if ($id > 0) {
        $stmt = $pdo->prepare(
            'UPDATE productos SET nombre = :nombre, marca = :marca, categoria = :cat, presentacion = :pres, descripcion = :desc, precio = :precio, stock = :stock, imagen_url = :img WHERE id = :id'
        );
        $stmt->execute([
            ':nombre' => $nombre,
            ':marca'  => $marca,
            ':cat'    => $categoria,
            ':pres'   => $presentacion,
            ':desc'   => $descripcion,
            ':precio' => $precio,
            ':stock'  => $stock,
            ':img'    => $imagenUrl,
            ':id'     => $id,
        ]);
    } else {
        $stmt = $pdo->prepare(
            'INSERT INTO productos (nombre, marca, categoria, presentacion, descripcion, precio, stock, imagen_url)
             VALUES (:nombre, :marca, :cat, :pres, :desc, :precio, :stock, :img)'
        );
        $stmt->execute([
            ':nombre' => $nombre,
            ':marca'  => $marca,
            ':cat'    => $categoria,
            ':pres'   => $presentacion,
            ':desc'   => $descripcion,
            ':precio' => $precio,
            ':stock'  => $stock,
            ':img'    => $imagenUrl,
        ]);
    }
    jsonResponse(['ok' => true]);
}

if ($accion === 'producto_stock') {
    $id    = (int) ($input['id'] ?? 0);
    $delta = (int) ($input['delta'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['ok' => false, 'error' => 'Producto no válido.'], 400);
    }
    $stmt = $pdo->prepare('UPDATE productos SET stock = GREATEST(0, stock + :delta) WHERE id = :id');
    $stmt->execute([':delta' => $delta, ':id' => $id]);
    jsonResponse(['ok' => true]);
}

if ($accion === 'producto_eliminar') {
    $id = (int) ($input['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['ok' => false, 'error' => 'ID de producto no válido.'], 400);
    }

    $stmtImg = $pdo->prepare('SELECT imagen_url FROM productos WHERE id = :id LIMIT 1');
    $stmtImg->execute([':id' => $id]);
    $prod = $stmtImg->fetch();

    if ($prod && str_starts_with((string) $prod['imagen_url'], 'img/productos/')) {
        $rutaArchivo = dirname(__DIR__) . '/' . $prod['imagen_url'];
        if (is_file($rutaArchivo)) {
            @unlink($rutaArchivo);
        }
    }

    $stmt = $pdo->prepare('DELETE FROM productos WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

// 6. Cambiar rol o estado activo de un usuario
if ($accion === 'usuario_actualizar') {
    $id     = (int) ($input['id'] ?? 0);
    $rol    = (string) ($input['rol'] ?? 'CLIENTE');
    $activo = isset($input['activo']) ? (int) (bool) $input['activo'] : 1;

    if ($id === (int) $_SESSION['usuario']['id']) {
        jsonResponse(['ok' => false, 'error' => 'No puedes modificar tu propio rol o desactivar tu cuenta activa.'], 400);
    }
    if (!in_array($rol, ['ADMIN', 'EMPLEADO', 'CLIENTE'], true)) {
        jsonResponse(['ok' => false, 'error' => 'Rol no válido.'], 400);
    }

    $stmt = $pdo->prepare('UPDATE usuarios SET rol = :rol, activo = :activo WHERE id = :id');
    $stmt->execute([':rol' => $rol, ':activo' => $activo, ':id' => $id]);
    jsonResponse(['ok' => true]);
}

// 7. Actualizar perfil y foto de administradora
if ($accion === 'perfil_guardar') {
    $cols = $pdo->query("SHOW COLUMNS FROM usuarios")->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('avatar_url', $cols, true)) {
        $pdo->exec("ALTER TABLE usuarios ADD COLUMN avatar_url VARCHAR(255) NULL AFTER correo");
    }

    $idAdmin  = (int) ($_SESSION['usuario']['id'] ?? 0);
    $nombre   = trim((string) ($_POST['nombre'] ?? ''));
    $telefono = preg_replace('/\D/', '', (string) ($_POST['telefono'] ?? ''));

    if ($idAdmin <= 0 || $nombre === '') {
        jsonResponse(['ok' => false, 'error' => 'El nombre es obligatorio.'], 400);
    }

    $stmtActual = $pdo->prepare('SELECT avatar_url FROM usuarios WHERE id = :id LIMIT 1');
    $stmtActual->execute([':id' => $idAdmin]);
    $avatarUrl = (string) ($stmtActual->fetchColumn() ?: '');

    if (!empty($_FILES['avatar_archivo']['name']) && $_FILES['avatar_archivo']['error'] === UPLOAD_ERR_OK) {
        $tmpName = $_FILES['avatar_archivo']['tmp_name'];
        $finfo   = new finfo(FILEINFO_MIME_TYPE);
        $mime    = $finfo->file($tmpName);

        $extPermitidas = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        if (!isset($extPermitidas[$mime])) {
            jsonResponse(['ok' => false, 'error' => 'Formato no válido. Usa JPG, PNG o WEBP.'], 400);
        }

        $carpetaDestino = dirname(__DIR__) . '/img/avatares';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $nombreArchivo = 'admin_' . $idAdmin . '_' . date('Ymd_His') . '.' . $extPermitidas[$mime];
        if (!move_uploaded_file($tmpName, $carpetaDestino . '/' . $nombreArchivo)) {
            jsonResponse(['ok' => false, 'error' => 'No se pudo guardar la fotografía de perfil.'], 500);
        }

        $avatarUrl = 'img/avatares/' . $nombreArchivo;
    }

    $stmt = $pdo->prepare('UPDATE usuarios SET nombre = :nombre, telefono = :tel, avatar_url = :avatar WHERE id = :id');
    $stmt->execute([
        ':nombre' => $nombre,
        ':tel'    => $telefono,
        ':avatar' => $avatarUrl !== '' ? $avatarUrl : null,
        ':id'     => $idAdmin,
    ]);

    $_SESSION['usuario']['nombre']     = $nombre;
    $_SESSION['usuario']['avatar_url'] = $avatarUrl;

    jsonResponse([
        'ok'         => true,
        'nombre'     => $nombre,
        'avatar_url' => $avatarUrl,
    ]);
}

// 8. Cambiar contraseña del administrador
if ($accion === 'password_cambiar') {
    $idAdmin = (int) ($_SESSION['usuario']['id'] ?? 0);
    $actual  = (string) ($input['password_actual'] ?? '');
    $nueva   = (string) ($input['password_nueva'] ?? '');

    if ($idAdmin <= 0 || strlen($nueva) < 6) {
        jsonResponse(['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 6 caracteres.'], 400);
    }

    $cols = $pdo->query("SHOW COLUMNS FROM usuarios")->fetchAll(PDO::FETCH_COLUMN);
    $colPass = in_array('password_hash', $cols, true)
        ? 'password_hash'
        : (in_array('password', $cols, true) ? 'password' : 'contrasena');

    $stmt = $pdo->prepare("SELECT {$colPass} FROM usuarios WHERE id = :id LIMIT 1");
    $stmt->execute([':id' => $idAdmin]);
    $hashActual = (string) ($stmt->fetchColumn() ?: '');

    if ($hashActual === '' || !password_verify($actual, $hashActual)) {
        jsonResponse(['ok' => false, 'error' => 'La contraseña actual no es correcta.'], 400);
    }

    $nuevoHash = password_hash($nueva, PASSWORD_DEFAULT);
    $upd = $pdo->prepare("UPDATE usuarios SET {$colPass} = :hash WHERE id = :id");
    $upd->execute([':hash' => $nuevoHash, ':id' => $idAdmin]);

    jsonResponse(['ok' => true]);
}

// 9. Crear o editar estilo en Lookbook
if ($accion === 'lookbook_guardar') {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS lookbook (
            id INT AUTO_INCREMENT PRIMARY KEY,
            titulo VARCHAR(150) NOT NULL,
            categoria VARCHAR(100) NOT NULL DEFAULT 'Colorimetría y balayage',
            servicio_clave VARCHAR(100) NULL,
            descripcion TEXT NULL,
            imagen_url VARCHAR(255) NOT NULL,
            activo TINYINT(1) NOT NULL DEFAULT 1,
            creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $datos = !empty($_POST) ? $_POST : $input;

    $id          = (int) ($datos['id'] ?? 0);
    $titulo      = trim((string) ($datos['titulo'] ?? ''));
    $categoria   = trim((string) ($datos['categoria'] ?? 'Colorimetría y balayage'));
    $servClave   = trim((string) ($datos['servicio_clave'] ?? ''));
    $descripcion = trim((string) ($datos['descripcion'] ?? ''));
    $activo      = !isset($datos['activo']) || ($datos['activo'] !== '0' && $datos['activo'] !== 'false' && !empty($datos['activo'])) ? 1 : 0;
    $imagenUrl   = trim((string) ($datos['imagen_url'] ?? ''));

    if ($titulo === '') {
        jsonResponse(['ok' => false, 'error' => 'El título del estilo es obligatorio.'], 400);
    }

    if (!empty($_FILES['imagen_archivo']['name']) && $_FILES['imagen_archivo']['error'] === UPLOAD_ERR_OK) {
        $tmpName = $_FILES['imagen_archivo']['tmp_name'];
        $finfo   = new finfo(FILEINFO_MIME_TYPE);
        $mime    = $finfo->file($tmpName);

        $extPermitidas = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        if (!isset($extPermitidas[$mime])) {
            jsonResponse(['ok' => false, 'error' => 'Formato no válido. Usa JPG, PNG o WEBP.'], 400);
        }

        $carpetaDestino = dirname(__DIR__) . '/img/lookbook';
        if (!is_dir($carpetaDestino)) {
            mkdir($carpetaDestino, 0755, true);
        }

        $nombreArchivo = 'look_' . date('Ymd_His') . '_' . bin2hex(random_bytes(3)) . '.' . $extPermitidas[$mime];
        if (!move_uploaded_file($tmpName, $carpetaDestino . '/' . $nombreArchivo)) {
            jsonResponse(['ok' => false, 'error' => 'No se pudo guardar la fotografía en el servidor.'], 500);
        }

        $imagenUrl = 'img/lookbook/' . $nombreArchivo;
    }

    if ($imagenUrl === '') {
        $imagenUrl = 'img/salon.jpg';
    }

    if ($id > 0) {
        $stmt = $pdo->prepare(
            'UPDATE lookbook SET titulo = :titulo, categoria = :cat, servicio_clave = :sclave, descripcion = :desc, imagen_url = :img, activo = :activo WHERE id = :id'
        );
        $stmt->execute([
            ':titulo' => $titulo,
            ':cat'    => $categoria,
            ':sclave' => $servClave !== '' ? $servClave : null,
            ':desc'   => $descripcion,
            ':img'    => $imagenUrl,
            ':activo' => $activo,
            ':id'     => $id,
        ]);
    } else {
        $stmt = $pdo->prepare(
            'INSERT INTO lookbook (titulo, categoria, servicio_clave, descripcion, imagen_url, activo)
             VALUES (:titulo, :cat, :sclave, :desc, :img, :activo)'
        );
        $stmt->execute([
            ':titulo' => $titulo,
            ':cat'    => $categoria,
            ':sclave' => $servClave !== '' ? $servClave : null,
            ':desc'   => $descripcion,
            ':img'    => $imagenUrl,
            ':activo' => $activo,
        ]);
    }

    jsonResponse(['ok' => true]);
}

// 10. Eliminar estilo del Lookbook
if ($accion === 'lookbook_eliminar') {
    $id = (int) ($input['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['ok' => false, 'error' => 'ID de estilo no válido.'], 400);
    }

    $stmtImg = $pdo->prepare('SELECT imagen_url FROM lookbook WHERE id = :id LIMIT 1');
    $stmtImg->execute([':id' => $id]);
    $item = $stmtImg->fetch();

    if ($item && str_starts_with((string) ($item['imagen_url'] ?? ''), 'img/lookbook/')) {
        $rutaArchivo = dirname(__DIR__) . '/' . $item['imagen_url'];
        if (is_file($rutaArchivo)) {
            @unlink($rutaArchivo);
        }
    }

    $stmt = $pdo->prepare('DELETE FROM lookbook WHERE id = :id');
    $stmt->execute([':id' => $id]);

    jsonResponse(['ok' => true]);
}

jsonResponse(['ok' => false, 'error' => 'Acción administrativa desconocida.'], 400);