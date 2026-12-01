<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

$pdo = getDB();
$usuario = $_SESSION['usuario'] ?? null;

if (!$usuario || !in_array($usuario['rol'] ?? '', ['CLIENTE', 'ADMIN'], true)) {
    jsonResponse(['ok' => false, 'error' => 'Acceso denegado. Inicia sesión con tu cuenta de cliente.'], 403);
}

$uid    = (int) $usuario['id'];
$accion = $_GET['accion'] ?? 'resumen';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

// Obtener datos frescos del usuario desde MySQL
$stmtUsr = $pdo->prepare('SELECT id, nombre, apellido_paterno, apellido_materno, telefono, correo, rol FROM usuarios WHERE id = :id LIMIT 1');
$stmtUsr->execute([':id' => $uid]);
$perfil = $stmtUsr->fetch();

if (!$perfil) {
    jsonResponse(['ok' => false, 'error' => 'Usuario no encontrado.'], 404);
}

$nombreCompleto = trim($perfil['nombre'] . ' ' . $perfil['apellido_paterno'] . ' ' . ($perfil['apellido_materno'] ?? ''));

// 1. Resumen general, historial de citas y catálogo de servicios
if ($accion === 'resumen') {
    $stmtCitas = $pdo->prepare(
        "SELECT * FROM citas
         WHERE usuario_id = :uid
            OR (:correo1 != '' AND correo = :correo2)
            OR (:tel1 != '' AND telefono = :tel2)
         ORDER BY fecha DESC, id DESC"
    );
    $stmtCitas->execute([
        ':uid'     => $uid,
        ':correo1' => $perfil['correo'],
        ':correo2' => $perfil['correo'],
        ':tel1'    => $perfil['telefono'],
        ':tel2'    => $perfil['telefono'],
    ]);
    $citas = $stmtCitas->fetchAll();

    $servicios = $pdo->query(
        'SELECT id, clave, nombre, categoria, descripcion, precio, es_valoracion
         FROM servicios
         WHERE activo = 1
         ORDER BY categoria, id'
    )->fetchAll();

    jsonResponse([
        'ok'        => true,
        'perfil'    => $perfil,
        'citas'     => $citas,
        'servicios' => $servicios,
    ]);
}

// 2. Agendar nueva cita vinculada a la cuenta del cliente
if ($accion === 'cita_crear') {
    $servClave = trim((string) ($input['servicio_clave'] ?? ''));
    $estilista = trim((string) ($input['estilista'] ?? 'Sin preferencia'));
    $modalidad = trim((string) ($input['modalidad'] ?? 'En sucursal (Centro)'));
    $fecha     = trim((string) ($input['fecha'] ?? ''));
    $hora      = trim((string) ($input['hora'] ?? ''));
    $notas     = trim((string) ($input['notas'] ?? ''));

    if ($servClave === '' || $fecha === '' || $hora === '') {
        jsonResponse(['ok' => false, 'error' => 'Selecciona servicio, fecha y horario para tu cita.'], 400);
    }

    if ($fecha < date('Y-m-d')) {
        jsonResponse(['ok' => false, 'error' => 'La fecha seleccionada no puede ser anterior a hoy.'], 400);
    }

    $horasDomingo = ['11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];
    if (date('w', strtotime($fecha)) === '0' && !in_array($hora, $horasDomingo, true)) {
        jsonResponse(['ok' => false, 'error' => 'Los domingos atendemos de 11:00 AM a 5:00 PM.'], 400);
    }

    // Verificar que el horario siga libre en MySQL
    $stmtCheck = $pdo->prepare(
        "SELECT estilista FROM citas
         WHERE fecha = :fecha AND hora = :hora AND estado IN ('PENDIENTE', 'CONFIRMADA')"
    );
    $stmtCheck->execute([':fecha' => $fecha, ':hora' => $hora]);
    $existentes = $stmtCheck->fetchAll();

    $ocupadoPorEstilista = false;
    foreach ($existentes as $ex) {
        if ($estilista !== 'Sin preferencia' && strcasecmp(trim((string) $ex['estilista']), $estilista) === 0) {
            $ocupadoPorEstilista = true;
            break;
        }
    }

    if (count($existentes) >= 2 || $ocupadoPorEstilista) {
        jsonResponse([
            'ok'    => false,
            'error' => 'Ese horario ya está ocupado para esa fecha. Por favor elige otra hora.',
        ], 409);
    }

    $stmtServ = $pdo->prepare('SELECT nombre, precio, es_valoracion FROM servicios WHERE clave = :clave AND activo = 1 LIMIT 1');
    $stmtServ->execute([':clave' => $servClave]);
    $servRow = $stmtServ->fetch();

    if (!$servRow) {
        jsonResponse(['ok' => false, 'error' => 'El servicio seleccionado no está disponible.'], 400);
    }

    $etiquetaPrecio = (int) $servRow['es_valoracion'] === 1
        ? 'Previa valoración'
        : 'Desde $' . number_format((float) $servRow['precio'], 0) . ' MXN';
    $servicioNombre = $servRow['nombre'] . ' — ' . $etiquetaPrecio;

    $ins = $pdo->prepare(
        'INSERT INTO citas (usuario_id, nombre_cliente, telefono, correo, servicio_clave, servicio_nombre, estilista, modalidad, fecha, hora, notas, estado)
         VALUES (:uid, :nombre, :tel, :correo, :sclave, :snombre, :estilista, :modalidad, :fecha, :hora, :notas, "PENDIENTE")'
    );
    $ins->execute([
        ':uid'       => $uid,
        ':nombre'    => $nombreCompleto,
        ':tel'       => $perfil['telefono'],
        ':correo'    => $perfil['correo'],
        ':sclave'    => $servClave,
        ':snombre'   => $servicioNombre,
        ':estilista' => $estilista ?: 'Sin preferencia',
        ':modalidad' => $modalidad ?: 'En sucursal (Centro)',
        ':fecha'     => $fecha,
        ':hora'      => $hora,
        ':notas'     => $notas,
    ]);

    jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()]);
}

// 3. Cancelar una cita propia pendiente o confirmada
if ($accion === 'cita_cancelar') {
    $citaId = (int) ($input['id'] ?? 0);
    if ($citaId <= 0) {
        jsonResponse(['ok' => false, 'error' => 'Cita no válida.'], 400);
    }

    $check = $pdo->prepare(
        "SELECT id, estado FROM citas
         WHERE id = :id
           AND (usuario_id = :uid OR (:correo1 != '' AND correo = :correo2) OR (:tel1 != '' AND telefono = :tel2))
         LIMIT 1"
    );
    $check->execute([
        ':id'      => $citaId,
        ':uid'     => $uid,
        ':correo1' => $perfil['correo'],
        ':correo2' => $perfil['correo'],
        ':tel1'    => $perfil['telefono'],
        ':tel2'    => $perfil['telefono'],
    ]);
    $cita = $check->fetch();

    if (!$cita) {
        jsonResponse(['ok' => false, 'error' => 'No se encontró la cita en tu historial.'], 404);
    }

    if (!in_array($cita['estado'], ['PENDIENTE', 'CONFIRMADA'], true)) {
        jsonResponse(['ok' => false, 'error' => 'Solo se pueden cancelar citas pendientes o confirmadas.'], 400);
    }

    $upd = $pdo->prepare('UPDATE citas SET estado = "CANCELADA" WHERE id = :id');
    $upd->execute([':id' => $citaId]);

    jsonResponse(['ok' => true]);
}

// 4. Actualizar datos personales y contraseña del cliente
if ($accion === 'perfil_actualizar') {
    $nombre     = trim((string) ($input['nombre'] ?? ''));
    $apPaterno  = trim((string) ($input['apellido_paterno'] ?? ''));
    $apMaterno  = trim((string) ($input['apellido_materno'] ?? ''));
    $telefono   = preg_replace('/\D/', '', (string) ($input['telefono'] ?? ''));
    $passActual = (string) ($input['pass_actual'] ?? '');
    $passNueva  = (string) ($input['pass_nueva'] ?? '');

    if ($nombre === '' || $apPaterno === '' || strlen($telefono) !== 10) {
        jsonResponse(['ok' => false, 'error' => 'Nombre, apellido paterno y teléfono de 10 dígitos son obligatorios.'], 400);
    }

    if ($passNueva !== '') {
        if (strlen($passNueva) < 6) {
            jsonResponse(['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 6 caracteres.'], 400);
        }

        $stmtPass = $pdo->prepare('SELECT password_hash FROM usuarios WHERE id = :id LIMIT 1');
        $stmtPass->execute([':id' => $uid]);
        $row = $stmtPass->fetch();

        if (!$row || !password_verify($passActual, $row['password_hash'])) {
            jsonResponse(['ok' => false, 'error' => 'Tu contraseña actual no es correcta.'], 401);
        }

        $nuevoHash = password_hash($passNueva, PASSWORD_DEFAULT);
        $upd = $pdo->prepare(
            'UPDATE usuarios
             SET nombre = :nombre, apellido_paterno = :ap, apellido_materno = :am, telefono = :tel, password_hash = :hash
             WHERE id = :id'
        );
        $upd->execute([
            ':nombre' => $nombre,
            ':ap'     => $apPaterno,
            ':am'     => $apMaterno,
            ':tel'    => $telefono,
            ':hash'   => $nuevoHash,
            ':id'     => $uid,
        ]);
    } else {
        $upd = $pdo->prepare(
            'UPDATE usuarios
             SET nombre = :nombre, apellido_paterno = :ap, apellido_materno = :am, telefono = :tel
             WHERE id = :id'
        );
        $upd->execute([
            ':nombre' => $nombre,
            ':ap'     => $apPaterno,
            ':am'     => $apMaterno,
            ':tel'    => $telefono,
            ':id'     => $uid,
        ]);
    }

    $_SESSION['usuario']['nombre']    = $nombre;
    $_SESSION['usuario']['apellidos'] = trim($apPaterno . ' ' . $apMaterno);
    $_SESSION['usuario']['telefono']  = $telefono;

    jsonResponse(['ok' => true]);
}

jsonResponse(['ok' => false, 'error' => 'Acción no válida.'], 400);