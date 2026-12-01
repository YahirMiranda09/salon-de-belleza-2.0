<?php
declare(strict_types=1);
session_start();

if (!isset($_SESSION['usuario'])) {
    header('Location: ../login.html');
    exit;
}

$rol = $_SESSION['usuario']['rol'] ?? '';
if ($rol === 'CLIENTE') {
    header('Location: ../cliente/panel.php');
    exit;
}
if ($rol !== 'EMPLEADO' && $rol !== 'ADMIN') {
    header('Location: ../login.html');
    exit;
}

$empNombre = htmlspecialchars($_SESSION['usuario']['nombre'] ?? 'Especialista', ENT_QUOTES, 'UTF-8');
$empCorreo = htmlspecialchars($_SESSION['usuario']['correo'] ?? '', ENT_QUOTES, 'UTF-8');
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Montserrat:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css">
    <link rel="stylesheet" href="../css/empleado.css">
    <link rel="icon" type="image/png" href="../img/logo2.png">
    <title>Panel Especialista | YADY ESTUDIO</title>
</head>
<body>
    <div class="emp-backdrop" id="emp-backdrop" hidden></div>

    <div class="emp-layout">
        <!-- BARRA LATERAL -->
        <aside class="emp-sidebar" id="emp-sidebar">
            <div class="sidebar-brand">
                <span class="brand-tag">Cabina &amp; Estilismo</span>
                <h1>YADY ESTUDIO</h1>
                <p>Portal de especialistas</p>
            </div>

            <nav class="sidebar-nav" aria-label="Menú de especialista">
                <button type="button" class="nav-tab is-active" data-section="sec-agenda">
                    <i class="fa-regular fa-calendar-check"></i>
                    <span>Mi agenda de citas</span>
                    <span class="nav-pill" id="badge-emp-pendientes">0</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-servicios">
                    <i class="fa-solid fa-scissors"></i>
                    <span>Tarifario de servicios</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-boutique">
                    <i class="fa-solid fa-pump-soap"></i>
                    <span>Stock de boutique</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-perfil">
                    <i class="fa-regular fa-id-badge"></i>
                    <span>Mi perfil y clave</span>
                </button>
            </nav>

            <div class="sidebar-footer">
                <a href="../index.html" class="sidebar-link">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> Ir al sitio público
                </a>
                <button type="button" class="sidebar-logout" id="btn-emp-logout">
                    <i class="fa-solid fa-right-from-bracket"></i> Cerrar sesión
                </button>
            </div>
        </aside>

        <!-- CONTENIDO PRINCIPAL -->
        <div class="emp-main">
            <header class="emp-topbar">
                <div class="topbar-left">
                    <button type="button" class="btn-sidebar-toggle" id="btn-sidebar-toggle" aria-label="Abrir menú">
                        <i class="fa-solid fa-bars"></i>
                    </button>
                    <div>
                        <span class="topbar-eyebrow">Área de trabajo</span>
                        <h2 id="topbar-titulo">Mi agenda de citas</h2>
                    </div>
                </div>

                <div class="topbar-user">
                    <div class="user-meta">
                        <strong><?= $empNombre ?></strong>
                        <span><?= $empCorreo ?></span>
                    </div>
                    <div class="user-avatar" aria-hidden="true">
                        <?= strtoupper(substr($empNombre, 0, 1)) ?>
                    </div>
                </div>
            </header>

            <main class="emp-content">
                <!-- KPIs DEL ESPECIALISTA -->
                <div class="kpi-grid">
                    <article class="kpi-card kpi-card--gold">
                        <div class="kpi-icon"><i class="fa-regular fa-calendar"></i></div>
                        <div>
                            <span class="kpi-label">Mis citas hoy</span>
                            <strong class="kpi-value" id="kpi-emp-hoy">0</strong>
                        </div>
                    </article>

                    <article class="kpi-card">
                        <div class="kpi-icon"><i class="fa-regular fa-clock"></i></div>
                        <div>
                            <span class="kpi-label">Por confirmar</span>
                            <strong class="kpi-value" id="kpi-emp-pendientes">0</strong>
                        </div>
                    </article>

                    <article class="kpi-card">
                        <div class="kpi-icon"><i class="fa-solid fa-check-double"></i></div>
                        <div>
                            <span class="kpi-label">Servicios completados</span>
                            <strong class="kpi-value" id="kpi-emp-completadas">0</strong>
                        </div>
                    </article>

                    <article class="kpi-card">
                        <div class="kpi-icon"><i class="fa-solid fa-bag-shopping"></i></div>
                        <div>
                            <span class="kpi-label">Productos en stock</span>
                            <strong class="kpi-value" id="kpi-emp-stock">0</strong>
                        </div>
                    </article>
                </div>

                <!-- 1. MI AGENDA DE CITAS -->
                <section class="emp-section is-active" id="sec-agenda">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Citas asignadas y disponibles</h3>
                                <p>Confirma horarios, marca servicios completados o registra notas técnicas de colorimetría</p>
                            </div>
                        </div>

                        <div class="toolbar-row">
                            <div class="search-box">
                                <i class="fa-solid fa-magnifying-glass"></i>
                                <input type="search" id="filtro-emp-texto" placeholder="Buscar por clienta o servicio...">
                            </div>
                            <select id="filtro-emp-asignacion" aria-label="Filtrar asignación">
                                <option value="TODAS">Mis citas + Sin preferencia</option>
                                <option value="MIAS">Solo asignadas a mí</option>
                                <option value="DISPONIBLES">Disponibles (Sin preferencia)</option>
                            </select>
                            <select id="filtro-emp-estado" aria-label="Filtrar estado">
                                <option value="TODOS">Todos los estados</option>
                                <option value="PENDIENTE">Pendientes</option>
                                <option value="CONFIRMADA">Confirmadas</option>
                                <option value="COMPLETADA">Completadas</option>
                                <option value="CANCELADA">Canceladas</option>
                            </select>
                        </div>

                        <div class="table-wrap">
                            <table class="emp-table">
                                <thead>
                                    <tr>
                                        <th>Clienta</th>
                                        <th>Servicio y notas técnicas</th>
                                        <th>Fecha y hora</th>
                                        <th>Modalidad</th>
                                        <th>Asignación</th>
                                        <th>Estado</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-emp-citas">
                                    <tr><td colspan="7" class="empty-cell">Cargando agenda...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                <!-- 2. TARIFARIO DE SERVICIOS -->
                <section class="emp-section" id="sec-servicios">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Menú y precios de referencia</h3>
                                <p>Consulta las tarifas vigentes del salón para cotizar en cabina</p>
                            </div>
                        </div>

                        <div class="table-wrap">
                            <table class="emp-table">
                                <thead>
                                    <tr>
                                        <th>Servicio</th>
                                        <th>Categoría</th>
                                        <th>Descripción</th>
                                        <th>Tarifa</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-emp-servicios"></tbody>
                            </table>
                        </div>
                    </div>
                </section>

                <!-- 3. STOCK DE BOUTIQUE -->
                <section class="emp-section" id="sec-boutique">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Disponibilidad en Boutique</h3>
                                <p>Verifica existencias en tiempo real antes de recomendar productos de cuidado en casa</p>
                            </div>
                        </div>

                        <div class="table-wrap">
                            <table class="emp-table">
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Marca</th>
                                        <th>Presentación</th>
                                        <th>Precio público</th>
                                        <th>Disponibilidad</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-emp-productos"></tbody>
                            </table>
                        </div>
                    </div>
                </section>

                <!-- 4. MI PERFIL Y CONTRASEÑA -->
                <section class="emp-section" id="sec-perfil">
                    <div class="panel-card perfil-card">
                        <div class="card-header">
                            <div>
                                <h3>Datos de mi cuenta</h3>
                                <p>Mantén actualizado tu teléfono o cambia tu contraseña de acceso</p>
                            </div>
                        </div>

                        <form id="form-emp-perfil" class="perfil-form">
                            <div class="form-row-2">
                                <div class="field">
                                    <label>Nombre completo</label>
                                    <input type="text" id="ep-nombre" disabled>
                                </div>
                                <div class="field">
                                    <label>Correo institucional</label>
                                    <input type="email" id="ep-correo" disabled>
                                </div>
                            </div>

                            <div class="form-row-2">
                                <div class="field">
                                    <label for="ep-telefono">Teléfono / WhatsApp (10 dígitos) *</label>
                                    <input type="tel" id="ep-telefono" maxlength="10" required>
                                </div>
                                <div class="field">
                                    <label>Rol en el sistema</label>
                                    <input type="text" value="ESPECIALISTA / EMPLEADO" disabled>
                                </div>
                            </div>

                            <hr class="divider">
                            <p class="sub-legend">Cambiar contraseña (deja en blanco si no deseas modificarla)</p>

                            <div class="form-row-2">
                                <div class="field">
                                    <label for="ep-pass-actual">Contraseña actual</label>
                                    <input type="password" id="ep-pass-actual" placeholder="••••••••">
                                </div>
                                <div class="field">
                                    <label for="ep-pass-nueva">Nueva contraseña (mín. 6 caracteres)</label>
                                    <input type="password" id="ep-pass-nueva" placeholder="••••••••">
                                </div>
                            </div>

                            <div class="form-end">
                                <button type="submit" class="btn-primary-sm">Guardar cambios</button>
                            </div>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    </div>

    <!-- MODAL: NOTAS TÉCNICAS / FÓRMULA DE SERVICIO -->
    <div class="modal-backdrop" id="modal-notas" hidden>
        <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-notas-titulo">
            <div class="modal-head">
                <h3 id="modal-notas-titulo">Ficha técnica de la cita</h3>
                <button type="button" class="modal-close" id="btn-cerrar-modal-notas"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="form-emp-notas" class="modal-form">
                <input type="hidden" id="en-cita-id">
                <p class="modal-sub" id="en-cita-resumen"></p>

                <div class="field">
                    <label for="en-estado">Estado del servicio</label>
                    <select id="en-estado">
                        <option value="PENDIENTE">PENDIENTE</option>
                        <option value="CONFIRMADA">CONFIRMADA</option>
                        <option value="COMPLETADA">COMPLETADA</option>
                        <option value="CANCELADA">CANCELADA</option>
                    </select>
                </div>

                <div class="field">
                    <label for="en-notas">Notas técnicas / fórmula aplicada</label>
                    <textarea id="en-notas" rows="4" placeholder="Ej. Tono 8.1 + peróxido 20 vol, tiempo de pose 35 min. Se recomendó shampoo matizador..."></textarea>
                </div>

                <div class="modal-actions">
                    <button type="button" class="btn-outline-sm" id="btn-cancelar-notas">Cancelar</button>
                    <button type="submit" class="btn-primary-sm">Guardar ficha</button>
                </div>
            </form>
        </div>
    </div>

    <div class="emp-toast" id="emp-toast" role="status" aria-live="polite"></div>

    <script src="../js/empleado.js" defer></script>
</body>
</html>