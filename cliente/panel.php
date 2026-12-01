<?php
declare(strict_types=1);
session_start();

if (!isset($_SESSION['usuario'])) {
    header('Location: ../login.html');
    exit;
}

$rol = $_SESSION['usuario']['rol'] ?? '';
if ($rol === 'ADMIN') {
    header('Location: ../admin/dashboard.php');
    exit;
}
if ($rol === 'EMPLEADO') {
    header('Location: ../empleado/panel.php');
    exit;
}

$cliNombre = htmlspecialchars($_SESSION['usuario']['nombre'] ?? 'Clienta', ENT_QUOTES, 'UTF-8');
$cliCorreo = htmlspecialchars($_SESSION['usuario']['correo'] ?? '', ENT_QUOTES, 'UTF-8');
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
    <link rel="stylesheet" href="../css/cliente.css">
    <link rel="icon" type="image/png" href="../img/logo2.png">
    <title>Mi Espacio | YADY ESTUDIO</title>
</head>
<body>
    <div class="cli-backdrop" id="cli-backdrop" hidden></div>

    <div class="cli-layout">
        <!-- BARRA LATERAL -->
        <aside class="cli-sidebar" id="cli-sidebar">
            <div class="sidebar-brand">
                <span class="brand-tag">Experiencia VIP</span>
                <h1>YADY ESTUDIO</h1>
                <p>Centro, Zitácuaro</p>
            </div>

            <nav class="sidebar-nav" aria-label="Menú de cliente">
                <button type="button" class="nav-tab is-active" data-section="sec-citas">
                    <i class="fa-regular fa-calendar-check"></i>
                    <span>Mis citas</span>
                    <span class="nav-pill" id="badge-cli-activas">0</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-favoritos">
                    <i class="fa-regular fa-heart"></i>
                    <span>Looks guardados</span>
                    <span class="nav-pill nav-pill--soft" id="badge-cli-favs">0</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-bolsa">
                    <i class="fa-solid fa-bag-shopping"></i>
                    <span>Mi bolsa boutique</span>
                    <span class="nav-pill nav-pill--soft" id="badge-cli-bolsa">0</span>
                </button>
                <button type="button" class="nav-tab" data-section="sec-perfil">
                    <i class="fa-regular fa-user"></i>
                    <span>Mi perfil</span>
                </button>
            </nav>

            <div class="sidebar-footer">
                <a href="../index.html" class="sidebar-link">
                    <i class="fa-solid fa-house"></i> Volver al inicio
                </a>
                <a href="../lookbook.html" class="sidebar-link">
                    <i class="fa-solid fa-wand-magic-sparkles"></i> Explorar Lookbook
                </a>
                <button type="button" class="sidebar-logout" id="btn-cli-logout">
                    <i class="fa-solid fa-right-from-bracket"></i> Cerrar sesión
                </button>
            </div>
        </aside>

        <!-- CONTENIDO PRINCIPAL -->
        <div class="cli-main">
            <header class="cli-topbar">
                <div class="topbar-left">
                    <button type="button" class="btn-sidebar-toggle" id="btn-sidebar-toggle" aria-label="Abrir menú">
                        <i class="fa-solid fa-bars"></i>
                    </button>
                    <div>
                        <span class="topbar-eyebrow">Bienvenida a tu espacio</span>
                        <h2 id="topbar-titulo">Mis citas</h2>
                    </div>
                </div>

                <div class="topbar-right">
                    <button type="button" class="btn-primary-sm" id="btn-abrir-nueva-cita">
                        <i class="fa-solid fa-plus"></i> Agendar cita
                    </button>

                    <div class="topbar-user">
                        <div class="user-meta">
                            <strong id="topbar-nombre"><?= $cliNombre ?></strong>
                            <span><?= $cliCorreo ?></span>
                        </div>
                        <div class="user-avatar" aria-hidden="true">
                            <?= strtoupper(substr($cliNombre, 0, 1)) ?>
                        </div>
                    </div>
                </div>
            </header>

            <main class="cli-content">
                <!-- TARJETA DESTACADA: PRÓXIMA CITA + KPIs -->
                <div class="welcome-grid">
                    <article class="proxima-cita-card" id="proxima-cita-box">
                        <span class="proxima-tag">Próxima reservación</span>
                        <h3 id="proxima-titulo">Sin citas próximas agendadas</h3>
                        <p id="proxima-detalle">Reserva tu próximo cambio de imagen o tratamiento capilar en segundos.</p>
                    </article>

                    <div class="mini-kpis">
                        <article class="kpi-card">
                            <span class="kpi-label">Citas realizadas</span>
                            <strong class="kpi-value" id="kpi-cli-completadas">0</strong>
                        </article>
                        <article class="kpi-card">
                            <span class="kpi-label">Looks favoritos</span>
                            <strong class="kpi-value" id="kpi-cli-favs">0</strong>
                        </article>
                        <article class="kpi-card">
                            <span class="kpi-label">En bolsa boutique</span>
                            <strong class="kpi-value" id="kpi-cli-bolsa">0</strong>
                        </article>
                    </div>
                </div>

                <!-- 1. MIS CITAS -->
                <section class="cli-section is-active" id="sec-citas">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Historial y reservaciones</h3>
                                <p>Consulta el estado de tus citas, confirma por WhatsApp o cancela con anticipación</p>
                            </div>
                            <button type="button" class="btn-primary-sm" id="btn-nueva-cita-sec">
                                <i class="fa-regular fa-calendar-plus"></i> Nueva reservación
                            </button>
                        </div>

                        <div class="table-wrap">
                            <table class="cli-table">
                                <thead>
                                    <tr>
                                        <th>Servicio</th>
                                        <th>Fecha y hora</th>
                                        <th>Especialista</th>
                                        <th>Modalidad</th>
                                        <th>Estado</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody id="tabla-cli-citas">
                                    <tr><td colspan="6" class="empty-cell">Cargando tus citas...</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                <!-- 2. LOOKS FAVORITOS -->
                <section class="cli-section" id="sec-favoritos">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Mis estilos guardados del Lookbook</h3>
                                <p>Inspírate con los trabajos que marcaste y agenda el tuyo con un clic</p>
                            </div>
                            <a href="../lookbook.html" class="btn-outline-sm">Ir al Lookbook</a>
                        </div>

                        <div class="favs-grid" id="cli-favs-grid"></div>
                    </div>
                </section>

                <!-- 3. MI BOLSA BOUTIQUE -->
                <section class="cli-section" id="sec-bolsa">
                    <div class="panel-card">
                        <div class="card-header">
                            <div>
                                <h3>Productos en tu bolsa de compras</h3>
                                <p>Aparta tus productos A.V.Y.N.A y Marcel Carré París para recoger en sucursal</p>
                            </div>
                            <a href="../boutique.html" class="btn-outline-sm">Seguir comprando</a>
                        </div>

                        <div id="cli-bolsa-contenido"></div>
                    </div>
                </section>

                <!-- 4. MI PERFIL -->
                <section class="cli-section" id="sec-perfil">
                    <div class="panel-card perfil-card">
                        <div class="card-header">
                            <div>
                                <h3>Mis datos personales</h3>
                                <p>Actualiza tu información de contacto para agilizar tus futuras reservaciones</p>
                            </div>
                        </div>

                        <form id="form-cli-perfil" class="perfil-form">
                            <div class="form-row-2">
                                <div class="field">
                                    <label for="cp-nombre">Nombre(s) *</label>
                                    <input type="text" id="cp-nombre" required>
                                </div>
                                <div class="field">
                                    <label for="cp-ap-paterno">Apellido paterno *</label>
                                    <input type="text" id="cp-ap-paterno" required>
                                </div>
                            </div>

                            <div class="form-row-2">
                                <div class="field">
                                    <label for="cp-ap-materno">Apellido materno</label>
                                    <input type="text" id="cp-ap-materno">
                                </div>
                                <div class="field">
                                    <label for="cp-telefono">Teléfono / WhatsApp (10 dígitos) *</label>
                                    <input type="tel" id="cp-telefono" maxlength="10" required>
                                </div>
                            </div>

                            <div class="field">
                                <label for="cp-correo">Correo electrónico (usuario de acceso)</label>
                                <input type="email" id="cp-correo" disabled>
                            </div>

                            <hr class="divider">
                            <p class="sub-legend">Cambiar contraseña (deja en blanco si no deseas modificarla)</p>

                            <div class="form-row-2">
                            <div class="field">
                                <label for="cp-pass-actual">Contraseña actual</label>
                                <div class="pass-field-wrap">
                                    <input type="password" id="cp-pass-actual" placeholder="••••••••" autocomplete="current-password">
                                    <button type="button" class="btn-toggle-pass" aria-label="Mostrar u ocultar contraseña actual">
                                        <i class="fa-regular fa-eye"></i>
                                    </button>
                                </div>
                            </div>
                            <div class="field">
                                <label for="cp-pass-nueva">Nueva contraseña (mín. 6 caracteres)</label>
                                <div class="pass-field-wrap">
                                    <input type="password" id="cp-pass-nueva" minlength="6" placeholder="••••••••" autocomplete="new-password">
                                    <button type="button" class="btn-toggle-pass" aria-label="Mostrar u ocultar nueva contraseña">
                                        <i class="fa-regular fa-eye"></i>
                                    </button>
                                </div>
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

    <!-- MODAL: AGENDAR CITA DESDE MI PANEL -->
    <div class="modal-backdrop" id="modal-cli-cita" hidden>
        <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-cli-cita-titulo">
            <div class="modal-head">
                <h3 id="modal-cli-cita-titulo">Reservar nueva cita</h3>
                <button type="button" class="modal-close" id="btn-cerrar-cli-cita"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <form id="form-cli-cita" class="modal-form">
                <div class="field">
                    <label for="cc-servicio">Servicio deseado *</label>
                    <select id="cc-servicio" required></select>
                </div>

                <div class="form-row-2">
                    <div class="field">
                        <label for="cc-estilista">Especialista</label>
                        <select id="cc-estilista">
                            <option value="Sin preferencia">Sin preferencia (primera disponible)</option>
                            <option value="Yadira Darío">Yadira Darío — Colorimetría y Corte</option>
                            <option value="Carlos Mendoza">Carlos Mendoza — Tratamientos y Estilizado</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="cc-modalidad">Modalidad</label>
                        <select id="cc-modalidad">
                            <option value="En sucursal (Centro)">En sucursal (Centro, Zitácuaro)</option>
                            <option value="Servicio a domicilio">Servicio a domicilio</option>
                        </select>
                    </div>
                </div>

                <div class="form-row-2">
                    <div class="field">
                        <label for="cc-fecha">Fecha preferida *</label>
                        <input type="date" id="cc-fecha" required>
                    </div>
                    <div class="field">
                        <label for="cc-hora">Horario preferido *</label>
                        <select id="cc-hora" required>
                            <option value="">Selecciona hora...</option>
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
                    <label for="cc-notas">Notas adicionales <span style="font-weight:400;text-transform:none;">(largo de cabello, domicilio...)</span></label>
                    <textarea id="cc-notas" rows="3" placeholder="Cuéntanos algún detalle para prepararnos para tu visita..."></textarea>
                </div>

                <div class="modal-actions">
                    <button type="button" class="btn-outline-sm" id="btn-cancelar-cli-cita">Cancelar</button>
                    <button type="submit" class="btn-primary-sm">Confirmar reservación</button>
                </div>
            </form>
        </div>
    </div>

    <div class="cli-toast" id="cli-toast" role="status" aria-live="polite"></div>

    <script src="../js/cliente.js" defer></script>
</body>
</html>