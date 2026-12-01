<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

$pdo = getDB();
$usuario = $_SESSION['usuario'] ?? null;

if (!$usuario || !in_array($usuario['rol'] ?? '', ['EMPLEADO', 'ADMIN'], true)) {
    jsonResponse(['ok' => false, 'error' => 'Acceso denegado. Se requiere sesión de empleado.'], 403);
}

$primerApellido  = explode(' ', trim((string) ($usuario['apellidos'] ?? '')))[0] ?? '';
$nombreEstilista = trim(($usuario['nombre'] ?? '') . ' ' . $primerApellido);
$accion          = $_GET['accion'] ?? 'resumen';
$input           = json_decode(file_get_contents('php://input'), true) ?? [];

// 1. Obtener KPIs, citas asignadas/disponibles, servicios, productos y perfil
if ($accion === 'resumen') {
    $stmtHoy = $pdo->prepare(
        "SELECT COUNT(*) FROM citas
         WHERE fecha = CURDATE()
           AND estado != 'CANCELADA'
           AND (estilista LIKE :est OR estilista = 'Sin preferencia')"
    );
    $stmtHoy->execute([':est' => $nombreEstilista . '%']);
    $citasHoy = (int) $stmtHoy->fetchColumn();

    $stmtPend = $pdo->prepare(
        "SELECT COUNT(*) FROM citas
         WHERE estado = 'PENDIENTE'
           AND (estilista LIKE :est OR estilista = 'Sin preferencia')"
    );
    $stmtPend->execute([':est' => $nombreEstilista . '%']);
    $pendientes = (int) $stmtPend->fetchColumn();

    $stmtComp = $pdo->prepare(
        "SELECT COUNT(*) FROM citas
         WHERE estado = 'COMPLETADA'
           AND estilista LIKE :est"
    );
    $stmtComp->execute([':est' => $nombreEstilista . '%']);
    $completadas = (int) $stmtComp->fetchColumn();

    $productosDisp = (int) $pdo->query('SELECT COUNT(*) FROM productos WHERE activo = 1 AND stock > 0')->fetchColumn();

    $stmtCitas = $pdo->prepare(
        "SELECT * FROM citas
         WHERE estilista LIKE :est OR estilista = 'Sin preferencia'
         ORDER BY fecha ASC, id DESC"
    );
    $stmtCitas->execute([':est' => $nombreEstilista . '%']);
    $citas = $stmtCitas->fetchAll();

    $servicios = $pdo->query('SELECT id, nombre, categoria, descripcion, precio, es_valoracion FROM servicios WHERE activo = 1 ORDER BY categoria, id')->fetchAll();
    $productos = $pdo->query('SELECT id, nombre, marca, categoria, presentacion, precio, stock FROM productos WHERE activo = 1 ORDER BY marca, nombre')->fetchAll();

    $stmtPerfil = $pdo->prepare('SELECT id, nombre, apellido_paterno, apellido_materno, telefono, correo, rol FROM usuarios WHERE id = :id LIMIT 1');
    $stmtPerfil->execute([':id' => (int) $usuario['id']]);
    $perfil = $stmtPerfil->fetch();

    jsonResponse([
        'ok'               => true,
        'nombre_estilista' => $nombreEstilista,
        'kpis'             => [
            'citas_hoy'             => $citasHoy,
            'pendientes'            => $pendientes,
            'completadas'           => $completadas,
            'productos_disponibles' => $productosDisp,
        ],
        'citas'     => $citas,
        'servicios' => $servicios,
        'productos' => $productos,
        'perfil'    => $perfil,
    ]);
}

// 2. Actualizar estado, tomar cita sin preferencia y guardar notas técnicas
if ($accion === 'cita_actualizar') {
    $id     = (int) ($input['id'] ?? 0);
    $estado = (string) ($input['estado'] ?? '');
    $notas  = trim((string) ($input['notas'] ?? ''));
    $tomar  = !empty($input['tomar_cita']);

    $permitidos = ['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA'];
    if ($id <= 0 || !in_array($estado, $permitidos, true)) {
        jsonResponse(['ok' => false, 'error' => 'Datos de cita no válidos.'], 400);
    }

    $check = $pdo->prepare('SELECT estilista FROM citas WHERE id = :id LIMIT 1');
    $check->execute([':id' => $id]);
    $actual = $check->fetch();

    if (!$actual) {
        jsonResponse(['ok' => false, 'error' => 'La cita no existe.'], 404);
    }

    $nuevoEstilista = ($tomar || $actual['estilista'] === 'Sin preferencia')
        ? $nombreEstilista
        : $actual['estilista'];

    $stmt = $pdo->prepare(
        'UPDATE citas
         SET estado = :estado, notas = :notas, estilista = :estilista
         WHERE id = :id'
    );
    $stmt->execute([
        ':estado'    => $estado,
        ':notas'     => $notas,
        ':estilista' => $nuevoEstilista,
        ':id'        => $id,
    ]);

    jsonResponse(['ok' => true]);
}

// 3. Actualizar teléfono o contraseña del empleado
if ($accion === 'perfil_actualizar') {
    $telefono   = preg_replace('/\D/', '', (string) ($input['telefono'] ?? ''));
    $passActual = (string) ($input['pass_actual'] ?? '');
    $passNueva  = (string) ($input['pass_nueva'] ?? '');

    if (strlen($telefono) !== 10) {
        jsonResponse(['ok' => false, 'error' => 'El teléfono debe tener exactamente 10 dígitos.'], 400);
    }

    $uid = (int) $usuario['id'];

    if ($passNueva !== '') {
        if (strlen($passNueva) < 6) {
            jsonResponse(['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 6 caracteres.'], 400);
        }

        $stmtUser = $pdo->prepare('SELECT password_hash FROM usuarios WHERE id = :id LIMIT 1');
        $stmtUser->execute([':id' => $uid]);
        $row = $stmtUser->fetch();

        if (!$row || !password_verify($passActual, $row['password_hash'])) {
            jsonResponse(['ok' => false, 'error' => 'Tu contraseña actual no es correcta.'], 401);
        }

        $nuevoHash = password_hash($passNueva, PASSWORD_DEFAULT);
        $upd = $pdo->prepare('UPDATE usuarios SET telefono = :tel, password_hash = :hash WHERE id = :id');
        $upd->execute([':tel' => $telefono, ':hash' => $nuevoHash, ':id' => $uid]);
    } else {
        $upd = $pdo->prepare('UPDATE usuarios SET telefono = :tel WHERE id = :id');
        $upd->execute([':tel' => $telefono, ':id' => $uid]);
    }

    $_SESSION['usuario']['telefono'] = $telefono;
    jsonResponse(['ok' => true]);
}

jsonResponse(['ok' => false, 'error' => 'Acción no válida.'], 400);