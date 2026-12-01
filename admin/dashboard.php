<?php
declare(strict_types=1);
session_start();

if (!isset($_SESSION['usuario']) || ($_SESSION['usuario']['rol'] ?? '') !== 'ADMIN') {
    header('Location: ../login.html');
    exit;
}

    $adminNombre = htmlspecialchars($_SESSION['usuario']['nombre'] ?? 'Administradora', ENT_QUOTES, 'UTF-8');
    $adminCorreo = htmlspecialchars($_SESSION['usuario']['correo'] ?? 'admin@yadiestudio.com', ENT_QUOTES, 'UTF-8');
    $adminAvatar = htmlspecialchars($_SESSION['usuario']['avatar_url'] ?? '', ENT_QUOTES, 'UTF-8');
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
        <link rel="stylesheet" href="../css/admin.css">
        <link rel="icon" type="image/png" href="../img/logo2.png">
        <title>Panel Administrador | YADY ESTUDIO</title>
    </head>
    <body>
        <div class="admin-backdrop" id="admin-backdrop" hidden></div>

        <div class="admin-layout">
            <!-- BARRA LATERAL -->
            <aside class="admin-sidebar" id="admin-sidebar">
                <div class="sidebar-brand">
                    <span class="brand-tag">Administración</span>
                    <h1>YADY ESTUDIO</h1>
                    <p>Centro, Zitácuaro</p>
                </div>

                <nav class="sidebar-nav" aria-label="Secciones del panel">
                    <button type="button" class="nav-tab is-active" data-section="sec-resumen">
                        <i class="fa-solid fa-chart-pie"></i>
                        <span>Resumen general</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-citas">
                        <i class="fa-regular fa-calendar-check"></i>
                        <span>Agenda de citas</span>
                        <span class="nav-pill" id="badge-pendientes">0</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-servicios">
                        <i class="fa-solid fa-scissors"></i>
                        <span>Servicios y precios</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-boutique">
                        <i class="fa-solid fa-bag-shopping"></i>
                        <span>Inventario boutique</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-lookbook">
                        <i class="fa-regular fa-images"></i>
                        <span>Lookbook / Galería</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-usuarios">
                        <i class="fa-solid fa-users-gear"></i>
                        <span>Usuarios y bitácora</span>
                    </button>
                    <button type="button" class="nav-tab" data-section="sec-ajustes">
                        <i class="fa-solid fa-sliders"></i>
                        <span>Ajustes y perfil</span>
                    </button>
                </nav>

                <div class="sidebar-footer">
                    <a href="../index.html" class="sidebar-link">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i> Ver sitio público
                    </a>
                    <button type="button" class="sidebar-logout" id="btn-admin-logout">
                        <i class="fa-solid fa-right-from-bracket"></i> Cerrar sesión
                    </button>
                </div>
            </aside>

            <!-- CONTENIDO PRINCIPAL -->
            <div class="admin-main">
                <header class="admin-topbar">
                    <div class="topbar-left">
                        <button type="button" class="btn-sidebar-toggle" id="btn-sidebar-toggle" aria-label="Abrir menú">
                            <i class="fa-solid fa-bars"></i>
                        </button>
                        <div>
                            <span class="topbar-eyebrow">Panel de control</span>
                            <h2 id="topbar-titulo">Resumen general</h2>
                        </div>
                    </div>

                    <div class="topbar-user" id="topbar-user-btn" title="Ir a Ajustes y perfil" style="cursor: pointer;">
                        <div class="user-meta">
                            <strong id="topbar-admin-nombre"><?= $adminNombre ?></strong>
                            <span id="topbar-admin-correo"><?= $adminCorreo ?></span>
                        </div>
                        <div class="user-avatar" id="topbar-user-avatar" aria-hidden="true">
                            <?php if ($adminAvatar !== ''): ?>
                                <img src="../<?= $adminAvatar ?>" alt="<?= $adminNombre ?>">
                            <?php else: ?>
                                <?= strtoupper(substr($adminNombre, 0, 1)) ?>
                            <?php endif; ?>
                        </div>
                    </div>
                </header>

                <main class="admin-content">

                    <!-- 1. RESUMEN GENERAL -->
                    <section class="admin-section is-active" id="sec-resumen">
                        <div class="kpi-grid">
                            <article class="kpi-card">
                                <div class="kpi-icon"><i class="fa-regular fa-calendar"></i></div>
                                <div>
                                    <span class="kpi-label">Citas para hoy</span>
                                    <strong class="kpi-value" id="kpi-hoy">0</strong>
                                </div>
                            </article>

                            <article class="kpi-card kpi-card--gold">
                                <div class="kpi-icon"><i class="fa-regular fa-clock"></i></div>
                                <div>
                                    <span class="kpi-label">Pendientes de confirmar</span>
                                    <strong class="kpi-value" id="kpi-pendientes">0</strong>
                                </div>
                            </article>

                            <article class="kpi-card">
                                <div class="kpi-icon"><i class="fa-solid fa-user-group"></i></div>
                                <div>
                                    <span class="kpi-label">Clientes registradas</span>
                                    <strong class="kpi-value" id="kpi-clientes">0</strong>
                                </div>
                            </article>

                            <article class="kpi-card kpi-card--alert">
                                <div class="kpi-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
                                <div>
                                    <span class="kpi-label">Productos con stock bajo</span>
                                    <strong class="kpi-value" id="kpi-stock">0</strong>
                                </div>
                            </article>
                        </div>

                        <div class="resumen-split">
                            <div class="panel-card">
                                <div class="card-header">
                                    <div>
                                        <h3>Próximas citas</h3>
                                        <p>Solicitudes recientes pendientes o confirmadas</p>
                                    </div>
                                    <button type="button" class="btn-outline-sm" data-goto="sec-citas">Ver todas</button>
                                </div>
                                <div class="table-wrap">
                                    <table class="admin-table">
                                        <thead>
                                            <tr>
                                                <th>Clienta</th>
                                                <th>Servicio</th>
                                                <th>Fecha y hora</th>
                                                <th>Estado</th>
                                            </tr>
                                        </thead>
                                        <tbody id="resumen-citas-body">
                                            <tr><td colspan="4" class="empty-cell">Cargando citas...</td></tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div class="panel-card">
                                <div class="card-header">
                                    <div>
                                        <h3>Alertas de inventario</h3>
                                        <p>Productos con 5 o menos unidades</p>
                                    </div>
                                    <button type="button" class="btn-outline-sm" data-goto="sec-boutique">Ir a boutique</button>
                                </div>
                                <ul class="stock-alert-list" id="resumen-stock-list">
                                    <li class="empty-cell">Verificando existencias...</li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    <!-- 2. AGENDA DE CITAS -->
                    <section class="admin-section" id="sec-citas">
                        <div class="panel-card">
                            <div class="card-header">
                                <div>
                                    <h3>Agenda general de citas</h3>
                                    <p>Confirma solicitudes, asigna especialista o registra citas presenciales</p>
                                </div>
                                <button type="button" class="btn-primary-sm" id="btn-nueva-cita">
                                    <i class="fa-solid fa-plus"></i> Agendar cita manual
                                </button>
                            </div>

                            <div class="toolbar-row">
                                <div class="search-box">
                                    <i class="fa-solid fa-magnifying-glass"></i>
                                    <input type="search" id="filtro-citas-texto" placeholder="Buscar por clienta, teléfono o servicio...">
                                </div>
                                <select id="filtro-citas-estado" aria-label="Filtrar por estado">
                                    <option value="TODOS">Todos los estados</option>
                                    <option value="PENDIENTE">Pendientes</option>
                                    <option value="CONFIRMADA">Confirmadas</option>
                                    <option value="COMPLETADA">Completadas</option>
                                    <option value="CANCELADA">Canceladas</option>
                                </select>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Clienta / Contacto</th>
                                            <th>Servicio</th>
                                            <th>Fecha y hora</th>
                                            <th>Modalidad</th>
                                            <th>Especialista</th>
                                            <th>Estado</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-citas-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <!-- 3. CATÁLOGO DE SERVICIOS -->
                    <section class="admin-section" id="sec-servicios">
                        <div class="panel-card">
                            <div class="card-header">
                                <div>
                                    <h3>Menú de servicios y tarifas</h3>
                                    <p>Actualiza precios, descripciones o disponibilidad de cada servicio</p>
                                </div>
                                <button type="button" class="btn-primary-sm" id="btn-nuevo-servicio">
                                    <i class="fa-solid fa-plus"></i> Nuevo servicio
                                </button>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Servicio</th>
                                            <th>Categoría</th>
                                            <th>Tarifa</th>
                                            <th>Visibilidad</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-servicios-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <!-- 4. INVENTARIO BOUTIQUE -->
                    <section class="admin-section" id="sec-boutique">
                        <div class="panel-card">
                            <div class="card-header">
                                <div>
                                    <h3>Inventario de Boutique</h3>
                                    <p>Control de existencias y precios de A.V.Y.N.A y Marcel Carré París</p>
                                </div>
                                <button type="button" class="btn-primary-sm" id="btn-nuevo-producto">
                                    <i class="fa-solid fa-plus"></i> Agregar producto
                                </button>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th>Marca</th>
                                            <th>Categoría</th>
                                            <th>Precio</th>
                                            <th>Existencias</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-productos-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <!-- 5. LOOKBOOK / GALERÍA DE TRABAJOS -->
                    <section class="admin-section" id="sec-lookbook">
                        <div class="panel-card">
                            <div class="card-header">
                                <div>
                                    <h3>Galería Lookbook y estilos</h3>
                                    <p>Publica trabajos realizados y vincúlalos con un servicio para el botón "Quiero este estilo"</p>
                                </div>
                                <button type="button" class="btn-primary-sm" id="btn-nuevo-look">
                                    <i class="fa-solid fa-plus"></i> Nuevo estilo
                                </button>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Estilo / Trabajo</th>
                                            <th>Categoría</th>
                                            <th>Servicio vinculado</th>
                                            <th>Visibilidad</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-lookbook-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </section>

                    <!-- 6. USUARIOS Y BITÁCORA -->
                    <section class="admin-section" id="sec-usuarios">
                        <div class="panel-card">
                            <div class="card-header">
                                <div>
                                    <h3>Directorio de usuarios y roles</h3>
                                    <p>Administra los permisos de clientes, empleados y administradores</p>
                                </div>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Nombre</th>
                                            <th>Correo</th>
                                            <th>Teléfono</th>
                                            <th>Rol</th>
                                            <th>Estado</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-usuarios-body"></tbody>
                                </table>
                            </div>
                        </div>

                        <div class="panel-card mt-gap">
                            <div class="card-header">
                                <div>
                                    <h3>Bitácora de inicios de sesión</h3>
                                    <p>Últimos 30 accesos registrados en el sistema</p>
                                </div>
                            </div>

                            <div class="table-wrap">
                                <table class="admin-table">
                                    <thead>
                                        <tr>
                                            <th>Usuario</th>
                                            <th>Rol</th>
                                            <th>Fecha y hora</th>
                                            <th>Dirección IP</th>
                                        </tr>
                                    </thead>
                                    <tbody id="tabla-sesiones-body"></tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                <!-- 7. AJUSTES Y PERFIL -->
                <section class="admin-section" id="sec-ajustes">
                    <div class="adj-grid">
        <!-- Tarjeta 1: Perfil y foto -->
        <div class="panel-card">
            <div class="card-header">
                <div>
                    <h3>Perfil de administradora</h3>
                    <p>Actualiza tu fotografía y datos principales de la cuenta</p>
                </div>
            </div>

            <form id="form-admin-perfil" class="adj-form" enctype="multipart/form-data">
                <div class="adj-avatar-row">
                    <div class="adj-avatar-circle">
                        <?php if ($adminAvatar !== ''): ?>
                            <img id="adj-avatar-preview" src="../<?= $adminAvatar ?>" alt="Foto de perfil">
                        <?php else: ?>
                            <img id="adj-avatar-preview" src="../img/logo2.png" alt="Foto de perfil">
                        <?php endif; ?>
                    </div>
                    <div class="adj-avatar-actions">
                        <label for="adj-avatar-archivo" class="btn-outline-sm" style="cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem;">
                            <i class="fa-solid fa-camera"></i> Cambiar foto de perfil
                        </label>
                        <input type="file" id="adj-avatar-archivo" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
                        <small id="adj-avatar-nombre-archivo" class="cell-sub">Formatos JPG, PNG o WEBP.</small>
                    </div>
                </div>

                <div class="form-row-2">
                    <div class="field">
                        <label for="adj-nombre">Nombre visible *</label>
                        <input type="text" id="adj-nombre" value="<?= $adminNombre ?>" required>
                    </div>
                    <div class="field">
                        <label for="adj-telefono">Teléfono de contacto</label>
                        <input type="tel" id="adj-telefono" maxlength="10" placeholder="7153050047">
                    </div>
                </div>

                <div class="modal-actions">
                    <button type="submit" class="btn-primary-sm">
                        <i class="fa-solid fa-check"></i> Guardar perfil
                    </button>
                </div>
            </form>
        </div>

        <!-- Tarjeta 2: Apariencia y colores del panel -->
        <div class="panel-card">
            <div class="card-header">
                <div>
                    <h3>Apariencia del panel</h3>
                    <p>Personaliza la combinación de colores y vista de navegación</p>
                </div>
            </div>

            <div class="adj-themes-grid">
                <button type="button" class="adj-theme-card js-theme-option is-active" data-theme="classic">
                    <span class="adj-swatches">
                        <i style="background:#1C1B19"></i>
                        <i style="background:#B6985C"></i>
                        <i style="background:#FAF8F5"></i>
                    </span>
                    <strong>Noir &amp; Oro</strong>
                    <small>Clásico editorial</small>
                </button>

                <button type="button" class="adj-theme-card js-theme-option" data-theme="rose">
                    <span class="adj-swatches">
                        <i style="background:#3D2329"></i>
                        <i style="background:#C47D8B"></i>
                        <i style="background:#FDF8F9"></i>
                    </span>
                    <strong>Rosa Champagne</strong>
                    <small>Suave y luminoso</small>
                </button>

                <button type="button" class="adj-theme-card js-theme-option" data-theme="emerald">
                    <span class="adj-swatches">
                        <i style="background:#1B322B"></i>
                        <i style="background:#3E7B67"></i>
                        <i style="background:#F5F8F6"></i>
                    </span>
                    <strong>Esmeralda Spa</strong>
                    <small>Botánico natural</small>
                </button>

                <button type="button" class="adj-theme-card js-theme-option" data-theme="dark">
                    <span class="adj-swatches">
                        <i style="background:#121211"></i>
                        <i style="background:#D4B87A"></i>
                        <i style="background:#242320"></i>
                    </span>
                    <strong>Modo Nocturno</strong>
                    <small>Descanso visual</small>
                </button>
            </div>

            <div class="adj-pref-row">
                <div>
                    <strong>Ocultar barra lateral izquierda</strong>
                    <span class="cell-sub">Amplía el espacio horizontal para ver tablas completas</span>
                </div>
                <label class="srv-toggle-card" style="padding:0.45rem 0.7rem;">
                    <input type="checkbox" id="adj-sidebar-contraida">
                    <span class="srv-toggle-slider"></span>
                </label>
            </div>
        </div>

        <!-- Tarjeta 3: Seguridad y contraseña -->
        <div class="panel-card">
            <div class="card-header">
                <div>
                    <h3>Seguridad de acceso</h3>
                    <p>Cambia la contraseña con la que ingresas al panel</p>
                </div>
            </div>

            <form id="form-admin-password" class="adj-form">
                <div class="field">
                    <label for="adj-pass-actual">Contraseña actual *</label>
                    <input type="password" id="adj-pass-actual" required placeholder="••••••••">
                </div>
                <div class="form-row-2">
                    <div class="field">
                        <label for="adj-pass-nueva">Nueva contraseña *</label>
                        <input type="password" id="adj-pass-nueva" minlength="6" required placeholder="Mínimo 6 caracteres">
                    </div>
                    <div class="field">
                        <label for="adj-pass-confirmar">Confirmar contraseña *</label>
                        <input type="password" id="adj-pass-confirmar" minlength="6" required placeholder="Repite la contraseña">
                    </div>
                </div>
                <div class="modal-actions">
                    <button type="submit" class="btn-primary-sm">
                        <i class="fa-solid fa-lock"></i> Actualizar contraseña
                    </button>
                </div>
            </form>
        </div>

        <!-- Tarjeta 4: Preferencias del salón y respaldos CSV -->
        <div class="panel-card">
            <div class="card-header">
                <div>
                    <h3>Inventario y respaldos rápidos</h3>
                    <p>Control de alertas de boutique y exportación a Excel (CSV)</p>
                </div>
            </div>

            <div class="adj-form">
                <div class="field">
                    <label for="adj-stock-minimo">Avisar stock bajo cuando queden menos o igual a (piezas):</label>
                    <div style="display:flex; gap:0.65rem; align-items:center;">
                        <input type="number" id="adj-stock-minimo" min="1" max="50" value="5" style="max-width:110px;">
                        <button type="button" class="btn-outline-sm" id="btn-guardar-stock-min">Aplicar</button>
                    </div>
                </div>

                <div class="adj-export-box">
                    <span class="srv-label">Descargar reportes para Excel</span>
                    <div style="display:flex; flex-wrap:wrap; gap:0.65rem; margin-top:0.5rem;">
                        <button type="button" class="btn-outline-sm" id="btn-exportar-citas">
                            <i class="fa-solid fa-file-csv"></i> Exportar citas (.csv)
                        </button>
                        <button type="button" class="btn-outline-sm" id="btn-exportar-productos">
                            <i class="fa-solid fa-file-csv"></i> Exportar inventario (.csv)
                        </button>
                    </div>
                </div>
                </div>
            </div>
        </div>
    </section>
</main>
</div>
</div>

        <!-- MODAL: NUEVA CITA MANUAL -->
        <div class="modal-backdrop" id="modal-cita" hidden>
            <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-cita-titulo">
                <div class="modal-head">
                    <h3 id="modal-cita-titulo">Agendar cita manual</h3>
                    <button type="button" class="modal-close" data-close-modal="modal-cita"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <form id="form-admin-cita" class="modal-form">
                    <div class="form-row-2">
                        <div class="field">
                            <label for="ac-nombre">Nombre de la clienta *</label>
                            <input type="text" id="ac-nombre" required placeholder="Ej. Mariana López">
                        </div>
                        <div class="field">
                            <label for="ac-telefono">Teléfono (10 dígitos) *</label>
                            <input type="tel" id="ac-telefono" maxlength="10" required placeholder="7150000000">
                        </div>
                    </div>

                    <div class="field">
                        <label for="ac-servicio">Servicio *</label>
                        <select id="ac-servicio" required></select>
                    </div>

                    <div class="form-row-2">
                        <div class="field">
                            <label for="ac-estilista">Especialista</label>
                            <select id="ac-estilista">
                                <option value="Yadira Darío">Yadira Darío</option>
                                <option value="Carlos Mendoza">Carlos Mendoza</option>
                                <option value="Sin preferencia">Sin preferencia</option>
                            </select>
                        </div>
                        <div class="field">
                            <label for="ac-modalidad">Modalidad</label>
                            <select id="ac-modalidad">
                                <option value="En sucursal (Centro)">En sucursal (Centro)</option>
                                <option value="Servicio a domicilio">Servicio a domicilio</option>
                            </select>
                        </div>
                    </div>

                    <div class="form-row-2">
                        <div class="field">
                            <label for="ac-fecha">Fecha *</label>
                            <input type="date" id="ac-fecha" required>
                        </div>
                        <div class="field">
                            <label for="ac-hora">Hora *</label>
                            <select id="ac-hora" required>
                                <option value="10:00 AM">10:00 AM</option>
                                <option value="11:00 AM">11:00 AM</option>
                                <option value="12:00 PM">12:00 PM</option>
                                <option value="01:00 PM">01:00 PM</option>
                                <option value="02:00 PM">02:00 PM</option>
                                <option value="03:00 PM">03:00 PM</option>
                                <option value="04:00 PM">04:00 PM</option>
                                <option value="05:00 PM">05:00 PM</option>
                                <option value="06:00 PM">06:00 PM</option>
                                <option value="07:00 PM">07:00 PM</option>
                            </select>
                        </div>
                    </div>

                    <div class="field">
                        <label for="ac-notas">Notas</label>
                        <input type="text" id="ac-notas" placeholder="Observaciones opcionales...">
                    </div>

                    <div class="modal-actions">
                        <button type="button" class="btn-outline-sm" data-close-modal="modal-cita">Cancelar</button>
                        <button type="submit" class="btn-primary-sm">Guardar cita</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- MODAL: SERVICIO -->

<div class="modal-backdrop" id="modal-servicio" hidden>
    <div class="modal-box modal-box--servicio">
        <div class="srv-modal-header">
            <div>
                <span class="srv-modal-kicker">Catálogo de servicios &bull; Yady Estudio</span>
                <h3 id="modal-servicio-titulo">Nuevo servicio</h3>
            </div>
            <button type="button" class="srv-modal-close" data-close-modal="modal-servicio" aria-label="Cerrar">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>

        <form id="form-admin-servicio" class="srv-modal-form">
            <input type="hidden" id="as-id" value="0">

            <!-- Zona de fotografía del servicio -->
            <div class="srv-upload-panel">
                <div class="srv-preview-box" id="as-preview-wrap">
                    <img id="as-preview-img" src="../img/salon.jpg" alt="Vista previa del servicio">
                    <span class="srv-preview-badge">Vista previa</span>
                </div>

                <div class="srv-upload-controls">
                    <label class="srv-label">Fotografía del servicio</label>
                    <label for="as-archivo" class="srv-dropzone">
                        <i class="fa-solid fa-cloud-arrow-up"></i>
                        <span id="as-archivo-nombre">Seleccionar imagen desde tu equipo (JPG, PNG, WEBP)</span>
                    </label>
                    <input type="file" id="as-archivo" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
                    <input type="text" id="as-imagen" class="srv-url-input" placeholder="O pega una ruta/URL (ej. img/corte-dama.jpg)">
                </div>
            </div>

            <div class="field">
                <label for="as-nombre">Nombre del servicio *</label>
                <input type="text" id="as-nombre" placeholder="Ej. Balayage Iluminado, Diseño de Cejas..." required>
            </div>

            <div class="form-row-2">
                <div class="field">
                    <label for="as-categoria">Categoría *</label>
                    <select id="as-categoria">
                        <option value="Corte, color y tratamientos">Corte, color y tratamientos</option>
                        <option value="Peinados y maquillaje">Peinados y maquillaje</option>
                        <option value="Uñas y cuidado de manos">Uñas y cuidado de manos</option>
                        <option value="Novias y eventos">Novias y eventos</option>
                        <option value="__OTRA__">+ Agregar otra categoría...</option>
                    </select>
                    <input type="text" id="as-categoria-nueva" placeholder="Escribe la nueva categoría..." style="display:none; margin-top:0.45rem;">
                </div>

                <div class="field">
                    <label for="as-precio">Precio desde (MXN)</label>
                    <div class="srv-price-input-wrap">
                        <span class="srv-currency">$</span>
                        <input type="number" id="as-precio" min="0" step="1" value="350">
                    </div>
                </div>
            </div>

            <div class="srv-toggles-grid">
                <label class="srv-toggle-card" for="as-valoracion">
                    <input type="checkbox" id="as-valoracion">
                    <span class="srv-toggle-slider"></span>
                    <span class="srv-toggle-text">
                        <strong>Previa valoración</strong>
                        <small>Oculta el precio fijo en el menú</small>
                    </span>
                </label>

                <label class="srv-toggle-card" for="as-activo">
                    <input type="checkbox" id="as-activo" checked>
                    <span class="srv-toggle-slider"></span>
                    <span class="srv-toggle-text">
                        <strong>Visible en el menú</strong>
                        <small>Disponible para agendar en línea</small>
                    </span>
                </label>
            </div>

            <div class="field">
                <label for="as-descripcion">Descripción del servicio</label>
                <textarea id="as-descripcion" rows="3" placeholder="Describe qué incluye el servicio, duración aproximada o productos utilizados..."></textarea>
            </div>

            <div class="srv-modal-footer">
                <button type="button" class="btn-outline-sm" data-close-modal="modal-servicio">Cancelar</button>
                <button type="submit" class="btn-primary-sm">
                    <i class="fa-solid fa-check"></i> Guardar servicio
                </button>
            </div>
        </form>
    </div>
</div>

        <!-- MODAL: PRODUCTO BOUTIQUE -->
        <div class="modal-backdrop" id="modal-producto" hidden>
            <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-producto-titulo">
                <div class="modal-head">
                    <h3 id="modal-producto-titulo">Producto de boutique</h3>
                    <button type="button" class="modal-close" data-close-modal="modal-producto"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <form id="form-admin-producto" class="modal-form" enctype="multipart/form-data">
                    <input type="hidden" id="ap-id" value="0">
                    <div class="field">
                        <label for="ap-nombre">Nombre del producto *</label>
                        <input type="text" id="ap-nombre" required placeholder="Ej. Shampoo Hidratante Garnier">
                    </div>
                    <div class="form-row-2">
                        <div class="field">
                            <label for="ap-marca">Marca *</label>
                            <select id="ap-marca">
                                <option value="A.V.Y.N.A">A.V.Y.N.A</option>
                                <option value="Marcel Carré París">Marcel Carré París</option>
                                <option value="__OTRA__">+ Agregar otra marca...</option>
                            </select>
                            <input type="text" id="ap-marca-nueva" placeholder="Escribe el nombre de la nueva marca..." style="display:none; margin-top:0.45rem;">
                        </div>
                        <div class="field">
                            <label for="ap-categoria">Categoría *</label>
                                <select id="ap-categoria">
                                    <option value="shampoo">Shampoo y limpieza</option>
                                    <option value="tratamientos">Mascarillas y ampolletas</option>
                                    <option value="estilizado">Sérums y termoprotectores</option>
                                    <option value="color">Mantenimiento de color</option>
                                    <option value="__OTRA__">+ Agregar otra categoría...</option>
                                </select>
                                <input type="text" id="ap-categoria-nueva" placeholder="Ej. Maquillaje, Labiales, Uñas..." style="display:none; margin-top:0.45rem;">
                            </div>
                    </div>
                    <div class="form-row-3">
                        <div class="field">
                            <label for="ap-presentacion">Presentación</label>
                            <input type="text" id="ap-presentacion" placeholder="300 ml">
                        </div>
                        <div class="field">
                            <label for="ap-precio">Precio (MXN) *</label>
                            <input type="number" id="ap-precio" min="1" step="0.01" required>
                        </div>
                        <div class="field">
                            <label for="ap-stock">Stock inicial *</label>
                            <input type="number" id="ap-stock" min="0" value="10" required>
                        </div>
                    </div>
                    <div class="field">
                        <label for="ap-archivo">Fotografía del producto (desde tus archivos)</label>
                        <input type="file" id="ap-archivo" accept="image/jpeg,image/png,image/webp,image/gif">
                        <input type="text" id="ap-imagen" placeholder="O pega una URL externa (https://...)" style="margin-top:0.45rem;">
                        <div id="ap-preview-wrap" style="display:none; margin-top:0.55rem;">
                            <img id="ap-preview-img" src="" alt="Vista previa" style="width:84px; height:84px; object-fit:cover; border-radius:4px; border:1px solid #E5E0D3;">
                        </div>
                    </div>
                    <div class="field">
                        <label for="ap-descripcion">Descripción</label>
                        <textarea id="ap-descripcion" rows="2"></textarea>
                    </div>
                    <div class="modal-actions">
                        <button type="button" class="btn-outline-sm" data-close-modal="modal-producto">Cancelar</button>
                        <button type="submit" class="btn-primary-sm">Guardar producto</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- MODAL: ESTILO LOOKBOOK -->
<div class="modal-backdrop" id="modal-lookbook" hidden>
    <div class="modal-box modal-box--servicio">
        <div class="srv-modal-header">
            <div>
                <span class="srv-modal-kicker">Galería de inspiración &bull; Yady Estudio</span>
                <h3 id="modal-lookbook-titulo">Nuevo estilo en Lookbook</h3>
            </div>
            <button type="button" class="srv-modal-close" data-close-modal="modal-lookbook" aria-label="Cerrar">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>

        <form id="form-admin-lookbook" class="srv-modal-form" enctype="multipart/form-data">
            <input type="hidden" id="al-id" value="0">

            <div class="srv-upload-panel">
                <div class="srv-preview-box">
                    <img id="al-preview-img" src="../img/salon.jpg" alt="Vista previa del estilo">
                    <span class="srv-preview-badge">Vista previa</span>
                </div>

                <div class="srv-upload-controls">
                    <label class="srv-label">Fotografía del trabajo *</label>
                    <label for="al-archivo" class="srv-dropzone">
                        <i class="fa-solid fa-cloud-arrow-up"></i>
                        <span id="al-archivo-nombre">Seleccionar foto desde tu equipo (JPG, PNG, WEBP)</span>
                    </label>
                    <input type="file" id="al-archivo" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
                    <input type="text" id="al-imagen" class="srv-url-input" placeholder="O pega una ruta/URL (ej. img/Balayage.jpg)">
                </div>
            </div>

            <div class="field">
                <label for="al-titulo">Nombre del estilo *</label>
                <input type="text" id="al-titulo" placeholder="Ej. Balayage Vainilla Perlado, Ondas Glam..." required>
            </div>

            <div class="form-row-2">
                <div class="field">
                    <label for="al-categoria">Categoría *</label>
                    <select id="al-categoria">
                        <option value="Colorimetría y balayage">Colorimetría y balayage</option>
                        <option value="Corte y diseño de imagen">Corte y diseño de imagen</option>
                        <option value="Peinados y eventos">Peinados y eventos</option>
                        <option value="Maquillaje profesional">Maquillaje profesional</option>
                        <option value="Tratamientos capilares">Tratamientos capilares</option>
                        <option value="__OTRA__">+ Agregar otra categoría...</option>
                    </select>
                    <input type="text" id="al-categoria-nueva" placeholder="Escribe la nueva categoría..." style="display:none; margin-top:0.45rem;">
                </div>

                <div class="field">
                    <label for="al-servicio">Servicio que agendará la clienta</label>
                    <select id="al-servicio"></select>
                </div>
            </div>

            <label class="srv-toggle-card" for="al-activo">
                <input type="checkbox" id="al-activo" checked>
                <span class="srv-toggle-slider"></span>
                <span class="srv-toggle-text">
                    <strong>Visible en el Lookbook público</strong>
                    <small>Aparecerá con el botón "Quiero este estilo"</small>
                </span>
            </label>

            <div class="field">
                <label for="al-descripcion">Detalles técnicos o descripción</label>
                <textarea id="al-descripcion" rows="3" placeholder="Ej. Técnica de iluminación suave con matiz frío y tratamiento sellador..."></textarea>
            </div>

            <div class="srv-modal-footer">
                <button type="button" class="btn-outline-sm" data-close-modal="modal-lookbook">Cancelar</button>
                <button type="submit" class="btn-primary-sm">
                    <i class="fa-solid fa-check"></i> Guardar en Lookbook
                </button>
            </div>
        </form>
    </div>
</div>

        <div class="admin-toast" id="admin-toast" role="status" aria-live="polite"></div>

        <script src="../js/admin.js" defer></script>
    </body>
    </html>