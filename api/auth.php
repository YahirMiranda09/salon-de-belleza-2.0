<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

$pdo    = getDB();
$accion = $_GET['accion'] ?? '';
$input  = json_decode(file_get_contents('php://input'), true) ?? [];

function rutaPorRol(string $rol): string
{
    return match ($rol) {
        'ADMIN'    => 'admin/dashboard.php',
        'EMPLEADO' => 'empleado/panel.php',
        default    => 'cliente/panel.php',
    };
}

if ($accion === 'sesion') {
    jsonResponse([
        'ok'      => true,
        'usuario' => $_SESSION['usuario'] ?? null,
    ]);
}

if ($accion === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    jsonResponse(['ok' => true]);
}

if ($accion === 'login') {
    $correo     = trim((string) ($input['correo'] ?? ''));
    $contrasena = (string) ($input['contrasena'] ?? '');

    if ($correo === '' || $contrasena === '') {
        jsonResponse(['ok' => false, 'error' => 'Ingresa tu correo y contraseña.'], 400);
    }

    $stmt = $pdo->prepare('SELECT * FROM usuarios WHERE correo = :correo LIMIT 1');
    $stmt->execute([':correo' => $correo]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($contrasena, $user['password_hash'])) {
        jsonResponse(['ok' => false, 'error' => 'Correo o contraseña incorrectos.'], 401);
    }

    if ((int) $user['activo'] !== 1) {
        jsonResponse(['ok' => false, 'error' => 'Tu cuenta está desactivada. Contacta al administrador.'], 403);
    }

    $apellidos = trim(($user['apellido_paterno'] ?? '') . ' ' . ($user['apellido_materno'] ?? ''));
    $sesion = [
        'id'         => (int) $user['id'],
        'nombre'     => $user['nombre'],
        'apellidos'  => $apellidos,
        'rol'        => $user['rol'],
        'correo'     => $user['correo'],
        'telefono'   => $user['telefono'] ?? '',
        'avatar_url' => $user['avatar_url'] ?? '',
    ];
    $_SESSION['usuario'] = $sesion;

    // Registrar en bitácora de inicios de sesión
    $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
    $logStmt = $pdo->prepare(
        'INSERT INTO sesiones_log (usuario_id, nombre, rol, ip_address) VALUES (:uid, :nombre, :rol, :ip)'
    );
    $logStmt->execute([
        ':uid'    => $sesion['id'],
        ':nombre' => trim($sesion['nombre'] . ' ' . $apellidos),
        ':rol'    => $sesion['rol'],
        ':ip'     => $ip,
    ]);

    jsonResponse([
        'ok'       => true,
        'usuario'  => $sesion,
        'redirect' => rutaPorRol($sesion['rol']),
    ]);
}

if ($accion === 'registro') {
    $nombre    = trim((string) ($input['nombre'] ?? ''));
    $apPaterno = trim((string) ($input['apellido_paterno'] ?? ''));
    $apMaterno = trim((string) ($input['apellido_materno'] ?? ''));
    $telefono  = preg_replace('/\D/', '', (string) ($input['telefono'] ?? ''));
    $correo    = trim((string) ($input['correo'] ?? ''));
    $pass      = (string) ($input['contrasena'] ?? '');

    if ($nombre === '' || $apPaterno === '' || strlen($telefono) !== 10 || !filter_var($correo, FILTER_VALIDATE_EMAIL) || strlen($pass) < 6) {
        jsonResponse(['ok' => false, 'error' => 'Verifica los datos ingresados en el registro.'], 400);
    }

    $existe = $pdo->prepare('SELECT id FROM usuarios WHERE correo = :correo LIMIT 1');
    $existe->execute([':correo' => $correo]);
    if ($existe->fetch()) {
        jsonResponse(['ok' => false, 'error' => 'Este correo electrónico ya está registrado.'], 409);
    }

    $hash = password_hash($pass, PASSWORD_DEFAULT);
    $ins = $pdo->prepare(
        'INSERT INTO usuarios (nombre, apellido_paterno, apellido_materno, telefono, correo, password_hash, rol)
         VALUES (:nombre, :ap, :am, :tel, :correo, :hash, "CLIENTE")'
    );
    $ins->execute([
        ':nombre' => $nombre,
        ':ap'     => $apPaterno,
        ':am'     => $apMaterno,
        ':tel'    => $telefono,
        ':correo' => $correo,
        ':hash'   => $hash,
    ]);

    $nuevoId = (int) $pdo->lastInsertId();
    $apellidos = trim($apPaterno . ' ' . $apMaterno);
    $sesion = [
        'id'         => $nuevoId,
        'nombre'     => $nombre,
        'apellidos'  => $apellidos,
        'rol'        => 'CLIENTE',
        'correo'     => $correo,
        'telefono'   => $telefono,
        'avatar_url' => '',
    ];
    $_SESSION['usuario'] = $sesion;

    jsonResponse([
        'ok'       => true,
        'usuario'  => $sesion,
        'redirect' => rutaPorRol('CLIENTE'),
    ]);
}

jsonResponse(['ok' => false, 'error' => 'Acción no válida.'], 400);