<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function jsonResponse(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getDB(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = 'localhost';
    $db   = 'yady_estudio';
    $user = 'root';
    $pass = ''; // En WAMP por defecto el usuario root no lleva contraseña

    try {
        $pdo = new PDO(
            "mysql:host={$host};dbname={$db};charset=utf8mb4",
            $user,
            $pass,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]
        );
    } catch (PDOException $e) {
        jsonResponse(['ok' => false, 'error' => 'Error de conexión con MySQL: ' . $e->getMessage()], 500);
    }

    sembrarUsuariosIniciales($pdo);
    return $pdo;
}

function sembrarUsuariosIniciales(PDO $pdo): void
{
    $total = (int) $pdo->query('SELECT COUNT(*) FROM usuarios')->fetchColumn();
    if ($total > 0) {
        return;
    }

    $hashDefault = password_hash('123456', PASSWORD_DEFAULT);
    $stmt = $pdo->prepare(
        'INSERT INTO usuarios (nombre, apellido_paterno, apellido_materno, telefono, correo, password_hash, rol)
         VALUES (:nombre, :ap, :am, :tel, :correo, :hash, :rol)'
    );

    $cuentas = [
        ['Yadira', 'Darío', 'Martínez', '7153050047', 'admin@yadiestudio.com', $hashDefault, 'ADMIN'],
        ['Carlos', 'Mendoza', 'Ruiz', '7151002233', 'carlos@yadiestudio.com', $hashDefault, 'EMPLEADO'],
        ['Ana', 'Torres', 'Sánchez', '7152003344', 'cliente@correo.com', $hashDefault, 'CLIENTE'],
    ];

    foreach ($cuentas as $c) {
        $stmt->execute([
            ':nombre' => $c[0],
            ':ap'     => $c[1],
            ':am'     => $c[2],
            ':tel'    => $c[3],
            ':correo' => $c[4],
            ':hash'   => $c[5],
            ':rol'    => $c[6],
        ]);
    }
}