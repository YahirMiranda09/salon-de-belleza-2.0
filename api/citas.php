<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

$pdo    = getDB();
$accion = $_GET['accion'] ?? ($_SERVER['REQUEST_METHOD'] === 'POST' ? 'crear' : 'disponibilidad');
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

/**
 * Calcula qué horas están ocupadas en una fecha para el especialista elegido.
 * El salón cuenta con 2 especialistas (Yadira Darío y Carlos Mendoza).
 */
function obtenerHorasOcupadas(PDO $pdo, string $fecha, string $estilista): array
{
    $stmt = $pdo->prepare(
        "SELECT hora, estilista
         FROM citas
         WHERE fecha = :fecha
           AND estado IN ('PENDIENTE', 'CONFIRMADA')"
    );
    $stmt->execute([':fecha' => $fecha]);
    $registros = $stmt->fetchAll();

    $totalPorHora       = [];
    $ocupadasEstilista  = [];

    foreach ($registros as $fila) {
        $h   = trim((string) $fila['hora']);
        $est = trim((string) $fila['estilista']);

        $totalPorHora[$h] = ($totalPorHora[$h] ?? 0) + 1;

        if ($estilista !== '' && $estilista !== 'Sin preferencia' && strcasecmp($est, $estilista) === 0) {
            $ocupadasEstilista[$h] = true;
        }
    }

    $horasBloqueadas = [];
    foreach ($totalPorHora as $hora => $cantidad) {
        // Si no tiene preferencia, solo se bloquea cuando ambos especialistas están ocupados (2 citas)
        if ($estilista === '' || $estilista === 'Sin preferencia') {
            if ($cantidad >= 2) {
                $horasBloqueadas[] = $hora;
            }
        } else {
            // Si eligió especialista específico, se bloquea si ya tiene cita o si se llenó el cupo del salón
            if (!empty($ocupadasEstilista[$hora]) || $cantidad >= 2) {
                $horasBloqueadas[] = $hora;
            }
        }
    }

    return $horasBloqueadas;
}

// 1. Consultar disponibilidad en vivo (GET)
if ($accion === 'disponibilidad') {
    $fecha     = trim((string) ($_GET['fecha'] ?? ''));
    $estilista = trim((string) ($_GET['estilista'] ?? 'Sin preferencia'));

    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
        jsonResponse(['ok' => false, 'error' => 'Formato de fecha no válido.'], 400);
    }

    $esDomingo = (date('w', strtotime($fecha)) === '0');
    $ocupadas  = obtenerHorasOcupadas($pdo, $fecha, $estilista);

    jsonResponse([
        'ok'             => true,
        'fecha'          => $fecha,
        'es_domingo'     => $esDomingo,
        'horas_ocupadas' => $ocupadas,
    ]);
}

// 2. Registrar cita desde el formulario público (contacto.html)
if ($accion === 'crear') {
    $nombre    = trim((string) ($input['nombre_cliente'] ?? $input['nombre'] ?? ''));
    $telefono  = preg_replace('/\D/', '', (string) ($input['telefono'] ?? ''));
    $correo    = trim((string) ($input['correo'] ?? ''));
    $servClave = trim((string) ($input['servicio_clave'] ?? $input['servicio'] ?? ''));
    $servNom   = trim((string) ($input['servicio_nombre'] ?? ''));
    $estilista = trim((string) ($input['estilista'] ?? 'Sin preferencia'));
    $modalidad = trim((string) ($input['modalidad'] ?? 'En sucursal (Centro)'));
    $fecha     = trim((string) ($input['fecha'] ?? ''));
    $hora      = trim((string) ($input['hora'] ?? ''));
    $notas     = trim((string) ($input['notas'] ?? ''));

    if ($nombre === '' || strlen($telefono) !== 10 || $servClave === '' || $fecha === '' || $hora === '') {
        jsonResponse(['ok' => false, 'error' => 'Completa nombre, teléfono de 10 dígitos, servicio, fecha y hora.'], 400);
    }

    if ($fecha < date('Y-m-d')) {
        jsonResponse(['ok' => false, 'error' => 'No puedes agendar en una fecha pasada.'], 400);
    }

    // Validar horario dominical en servidor (11:00 AM a 05:00 PM)
    $horasDomingo = ['11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'];
    if (date('w', strtotime($fecha)) === '0' && !in_array($hora, $horasDomingo, true)) {
        jsonResponse(['ok' => false, 'error' => 'Los domingos nuestro horario de atención es de 11:00 AM a 5:00 PM.'], 400);
    }

    // Verificación final anti-empalme antes de insertar
    $ocupadas = obtenerHorasOcupadas($pdo, $fecha, $estilista ?: 'Sin preferencia');
    if (in_array($hora, $ocupadas, true)) {
        jsonResponse([
            'ok'    => false,
            'error' => 'Ese horario acaba de ser reservado. Selecciona otra hora disponible.',
        ], 409);
    }

    // Obtener nombre y precio oficial del servicio si no viene completo
    if ($servNom === '') {
        $stmtServ = $pdo->prepare('SELECT nombre, precio, es_valoracion FROM servicios WHERE clave = :clave LIMIT 1');
        $stmtServ->execute([':clave' => $servClave]);
        $rowServ = $stmtServ->fetch();

        if ($rowServ) {
            $precioTxt = (int) $rowServ['es_valoracion'] === 1
                ? 'Previa valoración'
                : 'Desde $' . number_format((float) $rowServ['precio'], 0) . ' MXN';
            $servNom = $rowServ['nombre'] . ' — ' . $precioTxt;
        } else {
            $servNom = $servClave;
        }
    }

    $usuarioId = isset($_SESSION['usuario']['id']) ? (int) $_SESSION['usuario']['id'] : null;

    $ins = $pdo->prepare(
        'INSERT INTO citas (usuario_id, nombre_cliente, telefono, correo, servicio_clave, servicio_nombre, estilista, modalidad, fecha, hora, notas, estado)
         VALUES (:uid, :nombre, :tel, :correo, :sclave, :snombre, :estilista, :modalidad, :fecha, :hora, :notas, "PENDIENTE")'
    );
    $ins->execute([
        ':uid'       => $usuarioId,
        ':nombre'    => $nombre,
        ':tel'       => $telefono,
        ':correo'    => $correo,
        ':sclave'    => $servClave,
        ':snombre'   => $servNom,
        ':estilista' => $estilista ?: 'Sin preferencia',
        ':modalidad' => $modalidad ?: 'En sucursal (Centro)',
        ':fecha'     => $fecha,
        ':hora'      => $hora,
        ':notas'     => $notas,
    ]);

    jsonResponse(['ok' => true, 'id' => (int) $pdo->lastInsertId()]);
}

jsonResponse(['ok' => false, 'error' => 'Acción no válida.'], 400);