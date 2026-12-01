<?php
declare(strict_types=1);
require_once __DIR__ . '/conexion.php';

try {
    $pdo = getDB();

    $colCheck = $pdo->query("SHOW COLUMNS FROM servicios LIKE 'imagen_url'")->fetch();
    if (!$colCheck) {
        $pdo->exec("ALTER TABLE servicios ADD COLUMN imagen_url VARCHAR(255) NULL AFTER descripcion");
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

    $servicios = $pdo->query(
        'SELECT id, clave, nombre, categoria, descripcion, imagen_url, precio, es_valoracion
         FROM servicios
         WHERE activo = 1
         ORDER BY id ASC'
    )->fetchAll(PDO::FETCH_ASSOC);

    $mapaServicios = [];
    foreach ($servicios as $s) {
        $mapaServicios[$s['clave']] = $s['nombre'];
    }

    $productos = $pdo->query(
        'SELECT id, nombre, marca, categoria, presentacion, descripcion, precio, stock, imagen_url
         FROM productos
         WHERE activo = 1
         ORDER BY id DESC'
    )->fetchAll(PDO::FETCH_ASSOC);

    $lookbook = $pdo->query(
        'SELECT id, titulo, categoria, servicio_clave, descripcion, imagen_url
         FROM lookbook
         WHERE activo = 1
         ORDER BY id DESC'
    )->fetchAll(PDO::FETCH_ASSOC);

    foreach ($lookbook as &$item) {
        $clave = (string) ($item['servicio_clave'] ?? '');
        $item['servicio_nombre'] = $mapaServicios[$clave] ?? '';
    }
    unset($item);

    jsonResponse([
        'ok'        => true,
        'servicios' => $servicios,
        'productos' => $productos,
        'lookbook'  => $lookbook,
    ]);
} catch (Throwable $e) {
    jsonResponse([
        'ok'    => false,
        'error' => 'Error al consultar el catálogo: ' . $e->getMessage(),
    ], 500);
}