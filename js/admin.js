import {
    supabase,
    Rol,
    IMAGENES_SERVICIO_DEFAULT,
    esc,
    formatoMXN,
    resolverImg,
    hoyISO,
    mostrarToast,
    requerirRol,
    cerrarSesion,
    subirImagenStorage,
} from './supabase.js';

const CATEGORIAS_PRODUCTO = {
    shampoo: 'Shampoo y limpieza',
    tratamientos: 'Mascarillas y ampolletas',
    estilizado: 'Sérums y termoprotectores',
    color: 'Mantenimiento de color',
};

const BADGE_ESTADO = {
    PENDIENTE: 'bg-amber-100 text-amber-800 border-amber-200',
    CONFIRMADA: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    COMPLETADA: 'bg-sky-100 text-sky-800 border-sky-200',
    CANCELADA: 'bg-red-100 text-red-800 border-red-200',
};

let estado = {
    admin: null,
    citas: [],
    servicios: [],
    productos: [],
    lookbook: [],
    usuarios: [],
    sesiones: [],
};

const stockMinimoUmbral = () => Math.max(1, Number(localStorage.getItem('yadi_stock_minimo') || 5));

// Reutilizable para selects con opción "+ Agregar otra..."
function poblarSelectConOtra(selectId, inputNuevaId, baseLista, extraLista, valorSeleccionado, textoOtra, mapaEtiquetas = null) {
    const sel = document.getElementById(selectId);
    const inputNueva = document.getElementById(inputNuevaId);
    if (!sel) return;

    const unicas = Array.from(new Set([...baseLista, ...extraLista.map((v) => String(v || '').trim()).filter(Boolean)]));
    sel.innerHTML =
        unicas.map((v) => `<option value="${esc(v)}">${esc(mapaEtiquetas?.[v] || v)}</option>`).join('') +
        `<option value="__OTRA__">${textoOtra}</option>`;

    if (unicas.includes(valorSeleccionado)) {
        sel.value = valorSeleccionado;
        if (inputNueva) {
            inputNueva.classList.add('hidden');
            inputNueva.value = '';
        }
    } else {
        sel.value = '__OTRA__';
        if (inputNueva) {
            inputNueva.classList.remove('hidden');
            inputNueva.value = valorSeleccionado;
        }
    }
}

function enlazarSelectOtra(selectId, inputNuevaId) {
    document.getElementById(selectId)?.addEventListener('change', (e) => {
        const inputNueva = document.getElementById(inputNuevaId);
        if (!inputNueva) return;
        const esOtra = e.target.value === '__OTRA__';
        inputNueva.classList.toggle('hidden', !esOtra);
        if (esOtra) inputNueva.focus();
        else inputNueva.value = '';
    });
}

// 1. Navegación, tema y sidebar
const sidebar = document.getElementById('admin-sidebar');
const backdrop = document.getElementById('admin-backdrop');
const topbarTitulo = document.getElementById('topbar-titulo');
const navTabs = Array.from(document.querySelectorAll('.nav-tab'));
const secciones = Array.from(document.querySelectorAll('.admin-section'));

const cambiarSeccion = (idSeccion) => {
    secciones.forEach((sec) => sec.classList.toggle('hidden', sec.id !== idSeccion));
    navTabs.forEach((tab) => {
        const activa = tab.dataset.section === idSeccion;
        tab.classList.toggle('bg-white/10', activa);
        tab.classList.toggle('text-[var(--adm-accent)]', activa);
        tab.classList.toggle('text-white/75', !activa);
        if (activa && topbarTitulo) {
            topbarTitulo.textContent = tab.querySelector('span')?.textContent || 'Panel';
        }
    });
    sidebar?.classList.add('-translate-x-full');
    if (backdrop) backdrop.hidden = true;
};

navTabs.forEach((tab) => tab.addEventListener('click', () => cambiarSeccion(tab.dataset.section)));
document.querySelectorAll('[data-goto]').forEach((btn) => btn.addEventListener('click', () => cambiarSeccion(btn.dataset.goto)));

const aplicarEstadoSidebar = (colapsada) => {
    document.body.dataset.sidebarCollapsed = colapsada ? '1' : '0';
    if (sidebar) sidebar.classList.toggle('lg:hidden', colapsada);
    const chk = document.getElementById('adj-sidebar-contraida');
    if (chk) chk.checked = colapsada;
    localStorage.setItem('yadi_sidebar_collapsed', colapsada ? '1' : '0');
};
if (localStorage.getItem('yadi_sidebar_collapsed') === '1') aplicarEstadoSidebar(true);

document.getElementById('btn-sidebar-toggle')?.addEventListener('click', () => {
    if (window.innerWidth < 1024) {
        const abierto = !sidebar.classList.contains('-translate-x-full');
        sidebar.classList.toggle('-translate-x-full', abierto);
        if (backdrop) backdrop.hidden = abierto;
    } else {
        aplicarEstadoSidebar(document.body.dataset.sidebarCollapsed !== '1');
    }
});

document.getElementById('topbar-user-btn')?.addEventListener('click', () => cambiarSeccion('sec-ajustes'));
backdrop?.addEventListener('click', () => {
    sidebar?.classList.add('-translate-x-full');
    backdrop.hidden = true;
});

document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
    cerrarSesion(estado.admin?.nombre || 'Administradora', '../');
});

const aplicarTemaAdmin = (tema) => {
    document.body.dataset.adminTheme = tema;
    localStorage.setItem('yadi_admin_theme', tema);
    document.querySelectorAll('.js-theme-option').forEach((btn) => {
        const activo = btn.dataset.theme === tema;
        btn.classList.toggle('border-gold', activo);
        btn.classList.toggle('ring-2', activo);
        btn.classList.toggle('ring-gold/30', activo);
    });
};
aplicarTemaAdmin(localStorage.getItem('yadi_admin_theme') || 'classic');
document.querySelectorAll('.js-theme-option').forEach((btn) => {
    btn.addEventListener('click', () => {
        aplicarTemaAdmin(btn.dataset.theme || 'classic');
        mostrarToast('admin-toast', 'Tema visual aplicado.');
    });
});
document.getElementById('adj-sidebar-contraida')?.addEventListener('change', (e) => aplicarEstadoSidebar(e.target.checked));

// 2. Renderizadores
const renderizarKPIs = () => {
    const hoy = hoyISO();
    const umbral = stockMinimoUmbral();
    const citasHoy = estado.citas.filter((c) => c.fecha === hoy && c.estado !== 'CANCELADA').length;
    const pendientes = estado.citas.filter((c) => c.estado === 'PENDIENTE').length;
    const clientes = estado.usuarios.filter((u) => u.rol === Rol.CLIENTE).length;
    const bajoStock = estado.productos.filter((p) => Number(p.activo) === 1 && Number(p.stock) <= umbral).length;

    document.getElementById('kpi-hoy').textContent = citasHoy;
    document.getElementById('kpi-pendientes').textContent = pendientes;
    document.getElementById('kpi-clientes').textContent = clientes;
    document.getElementById('kpi-stock').textContent = bajoStock;
    document.getElementById('badge-pendientes').textContent = pendientes;
};

const renderizarResumen = () => {
    const umbral = stockMinimoUmbral();
    const proximas = estado.citas.filter((c) => c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA').slice(0, 5);
    document.getElementById('resumen-citas-body').innerHTML = proximas.length
        ? proximas
              .map(
                  (c) => `
            <tr class="border-b border-[var(--adm-line)]">
                <td class="px-4 py-3"><strong class="block text-sm">${esc(c.nombre_cliente)}</strong><span class="text-xs opacity-70">${esc(c.telefono)}</span></td>
                <td class="px-4 py-3 text-sm">${esc(c.servicio_nombre)}</td>
                <td class="px-4 py-3 text-sm">${esc(c.fecha)} <span class="block text-xs opacity-70">${esc(c.hora)}</span></td>
                <td class="px-4 py-3"><span class="inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${BADGE_ESTADO[c.estado] || ''}">${esc(c.estado)}</span></td>
            </tr>`
              )
              .join('')
        : `<tr><td colspan="4" class="px-4 py-8 text-center text-sm opacity-65">No hay citas próximas pendientes o confirmadas.</td></tr>`;

    const bajos = estado.productos.filter((p) => Number(p.stock) <= umbral);
    document.getElementById('resumen-stock-list').innerHTML = bajos.length
        ? bajos
              .map(
                  (p) => `
            <li class="flex items-center justify-between py-2.5 border-b border-[var(--adm-line)] last:border-0">
                <div>
                    <strong class="block text-sm">${esc(p.nombre)}</strong>
                    <span class="text-xs opacity-70">${esc(p.marca)} &bull; ${esc(p.presentacion)}</span>
                </div>
                <strong class="text-sm text-red-600">${Number(p.stock)} pzas</strong>
            </li>`
              )
              .join('')
        : `<li class="py-6 text-center text-sm opacity-65">Todo el inventario tiene existencias suficientes.</li>`;
};

const renderizarCitas = () => {
    const texto = (document.getElementById('filtro-citas-texto')?.value || '').toLowerCase().trim();
    const estFiltro = document.getElementById('filtro-citas-estado')?.value || 'TODOS';

    const filtradas = estado.citas.filter((c) => {
        const okEstado = estFiltro === 'TODOS' || c.estado === estFiltro;
        const okTexto =
            !texto ||
            String(c.nombre_cliente).toLowerCase().includes(texto) ||
            String(c.telefono).includes(texto) ||
            String(c.servicio_nombre).toLowerCase().includes(texto);
        return okEstado && okTexto;
    });

    document.getElementById('tabla-citas-body').innerHTML = filtradas.length
        ? filtradas
              .map(
                  (c) => `
            <tr data-cita-id="${c.id}" class="border-b border-[var(--adm-line)]">
                <td class="px-4 py-3"><strong class="block text-sm">${esc(c.nombre_cliente)}</strong><span class="text-xs opacity-70">${esc(c.telefono)} ${c.correo ? '• ' + esc(c.correo) : ''}</span></td>
                <td class="px-4 py-3 text-sm">${esc(c.servicio_nombre)}${c.notas ? `<span class="block text-xs opacity-70 mt-0.5">Nota: ${esc(c.notas)}</span>` : ''}</td>
                <td class="px-4 py-3"><strong class="block text-sm">${esc(c.fecha)}</strong><span class="text-xs opacity-70">${esc(c.hora)}</span></td>
                <td class="px-4 py-3 text-sm">${esc(c.modalidad)}</td>
                <td class="px-4 py-3">
                    <select class="js-cita-estilista px-2 py-1 rounded border border-[var(--adm-line)] bg-[var(--adm-card)] text-xs">
                        ${['Sin preferencia', 'Yadira Darío', 'Carlos Mendoza'].map((esp) => `<option value="${esp}" ${c.estilista === esp ? 'selected' : ''}>${esp}</option>`).join('')}
                    </select>
                </td>
                <td class="px-4 py-3">
                    <select class="js-cita-estado px-2 py-1 rounded border border-[var(--adm-line)] bg-[var(--adm-card)] text-xs font-medium">
                        ${['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA'].map((st) => `<option value="${st}" ${c.estado === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                </td>
                <td class="px-4 py-3">
                    <a class="w-8 h-8 rounded border border-[var(--adm-line)] inline-flex items-center justify-center text-emerald-600 hover:bg-emerald-50" target="_blank" rel="noopener noreferrer"
                       href="https://wa.me/52${esc(c.telefono)}?text=${encodeURIComponent(
                           `Hola ${c.nombre_cliente}, te escribimos de YADY ESTUDIO respecto a tu cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                       )}" title="Contactar por WhatsApp"><i class="fab fa-whatsapp"></i></a>
                </td>
            </tr>`
              )
              .join('')
        : `<tr><td colspan="7" class="px-4 py-8 text-center text-sm opacity-65">No se encontraron citas con ese filtro.</td></tr>`;
};

const obtenerImgServicio = (s) => resolverImg(s.imagen_url || IMAGENES_SERVICIO_DEFAULT[s.clave] || 'img/salon.jpg', '../');

const renderizarServicios = () => {
    poblarSelectConOtra(
        'as-categoria',
        'as-categoria-nueva',
        ['Corte, color y tratamientos', 'Peinados y maquillaje', 'Uñas y cuidado de manos', 'Novias y eventos'],
        estado.servicios.map((s) => s.categoria),
        'Corte, color y tratamientos',
        '+ Agregar otra categoría...'
    );

    document.getElementById('tabla-servicios-body').innerHTML = estado.servicios
        .map(
            (s) => `
        <tr class="border-b border-[var(--adm-line)]">
            <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                    <img src="${esc(obtenerImgServicio(s))}" onerror="this.src='../img/salon.jpg'" alt="${esc(s.nombre)}" class="w-12 h-12 rounded object-cover border border-[var(--adm-line)] shrink-0">
                    <div>
                        <strong class="block text-sm">${esc(s.nombre)}</strong>
                        <span class="block text-xs opacity-70 line-clamp-1">${esc(s.descripcion)}</span>
                    </div>
                </div>
            </td>
            <td class="px-4 py-3 text-sm">${esc(s.categoria)}</td>
            <td class="px-4 py-3 font-semibold text-sm">${Number(s.es_valoracion) ? 'Previa valoración' : formatoMXN(s.precio)}</td>
            <td class="px-4 py-3">${
                Number(s.activo)
                    ? '<span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-800">Visible</span>'
                    : '<span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-red-100 text-red-800">Oculto</span>'
            }</td>
            <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                    <button type="button" class="js-edit-servicio px-2.5 py-1 rounded border border-[var(--adm-line)] text-xs hover:border-gold" data-id="${s.id}"><i class="fa-solid fa-pen mr-1"></i>Editar</button>
                    <button type="button" class="js-delete-servicio px-2.5 py-1 rounded bg-red-50 text-red-700 border border-red-200 text-xs hover:bg-red-100" data-id="${s.id}" data-nombre="${esc(s.nombre)}"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </td>
        </tr>`
        )
        .join('');

    const selCita = document.getElementById('ac-servicio');
    if (selCita) {
        selCita.innerHTML = estado.servicios
            .filter((s) => Number(s.activo) === 1)
            .map((s) => `<option value="${esc(s.clave)}" data-nombre="${esc(s.nombre)}">${esc(s.nombre)} (${Number(s.es_valoracion) ? 'Previa valoración' : '$' + Number(s.precio) + ' MXN'})</option>`)
            .join('');
    }
};

const renderizarProductos = () => {
    poblarSelectConOtra('ap-marca', 'ap-marca-nueva', ['A.V.Y.N.A', 'Marcel Carré París'], estado.productos.map((p) => p.marca), 'A.V.Y.N.A', '+ Agregar otra marca...');
    poblarSelectConOtra('ap-categoria', 'ap-categoria-nueva', Object.keys(CATEGORIAS_PRODUCTO), estado.productos.map((p) => p.categoria), 'shampoo', '+ Agregar otra categoría...', CATEGORIAS_PRODUCTO);

    const umbral = stockMinimoUmbral();
    document.getElementById('tabla-productos-body').innerHTML = estado.productos
        .map((p) => {
            const stock = Number(p.stock);
            return `
            <tr class="border-b border-[var(--adm-line)]">
                <td class="px-4 py-3"><strong class="block text-sm">${esc(p.nombre)}</strong><span class="text-xs opacity-70">${esc(p.presentacion)}</span></td>
                <td class="px-4 py-3 text-sm">${esc(p.marca)}</td>
                <td class="px-4 py-3 text-sm">${esc(CATEGORIAS_PRODUCTO[p.categoria] || p.categoria)}</td>
                <td class="px-4 py-3 font-semibold text-sm">${formatoMXN(p.precio)}</td>
                <td class="px-4 py-3">
                    <div class="inline-flex items-center gap-2 border border-[var(--adm-line)] rounded px-1.5 py-0.5">
                        <button type="button" class="js-stock-delta w-6 h-6 text-sm hover:opacity-70" data-id="${p.id}" data-delta="-1">−</button>
                        <span class="text-xs font-bold min-w-[20px] text-center ${stock <= umbral ? 'text-red-600' : ''}">${stock}</span>
                        <button type="button" class="js-stock-delta w-6 h-6 text-sm hover:opacity-70" data-id="${p.id}" data-delta="1">+</button>
                    </div>
                </td>
                <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                        <button type="button" class="js-edit-producto px-2.5 py-1 rounded border border-[var(--adm-line)] text-xs hover:border-gold" data-id="${p.id}"><i class="fa-solid fa-pen mr-1"></i>Editar</button>
                        <button type="button" class="js-delete-producto px-2.5 py-1 rounded bg-red-50 text-red-700 border border-red-200 text-xs hover:bg-red-100" data-id="${p.id}" data-nombre="${esc(p.nombre)}"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </td>
            </tr>`;
        })
        .join('');
};

const renderizarLookbook = () => {
    poblarSelectConOtra(
        'al-categoria',
        'al-categoria-nueva',
        ['Colorimetría y balayage', 'Corte y diseño de imagen', 'Peinados y eventos', 'Maquillaje profesional', 'Tratamientos capilares'],
        estado.lookbook.map((l) => l.categoria),
        'Colorimetría y balayage',
        '+ Agregar otra categoría...'
    );

    const selServ = document.getElementById('al-servicio');
    if (selServ) {
        selServ.innerHTML =
            '<option value="">-- Seleccionar automáticamente --</option>' +
            estado.servicios.filter((s) => Number(s.activo) === 1).map((s) => `<option value="${esc(s.clave)}">${esc(s.nombre)}</option>`).join('');
    }

    document.getElementById('tabla-lookbook-body').innerHTML = estado.lookbook.length
        ? estado.lookbook
              .map((l) => {
                  const servObj = estado.servicios.find((s) => s.clave === l.servicio_clave);
                  const nomServ = servObj ? servObj.nombre : l.servicio_clave || 'Consulta general';
                  return `
                  <tr class="border-b border-[var(--adm-line)]">
                      <td class="px-4 py-3">
                          <div class="flex items-center gap-3">
                              <img src="${esc(resolverImg(l.imagen_url, '../'))}" onerror="this.src='../img/salon.jpg'" alt="${esc(l.titulo)}" class="w-12 h-12 rounded object-cover border border-[var(--adm-line)] shrink-0">
                              <div>
                                  <strong class="block text-sm">${esc(l.titulo)}</strong>
                                  <span class="block text-xs opacity-70 line-clamp-1">${esc(l.descripcion)}</span>
                              </div>
                          </div>
                      </td>
                      <td class="px-4 py-3 text-sm">${esc(l.categoria)}</td>
                      <td class="px-4 py-3 text-sm font-medium">${esc(nomServ)}</td>
                      <td class="px-4 py-3">${
                          Number(l.activo)
                              ? '<span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 text-emerald-800">Visible</span>'
                              : '<span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-red-100 text-red-800">Oculto</span>'
                      }</td>
                      <td class="px-4 py-3">
                          <div class="flex items-center gap-2">
                              <button type="button" class="js-edit-look px-2.5 py-1 rounded border border-[var(--adm-line)] text-xs hover:border-gold" data-id="${l.id}"><i class="fa-solid fa-pen mr-1"></i>Editar</button>
                              <button type="button" class="js-delete-look px-2.5 py-1 rounded bg-red-50 text-red-700 border border-red-200 text-xs hover:bg-red-100" data-id="${l.id}" data-titulo="${esc(l.titulo)}"><i class="fa-solid fa-trash-can"></i></button>
                          </div>
                      </td>
                  </tr>`;
              })
              .join('')
        : `<tr><td colspan="5" class="px-4 py-8 text-center text-sm opacity-65">Aún no hay estilos publicados en el Lookbook.</td></tr>`;
};

const renderizarUsuariosYSesiones = () => {
    document.getElementById('tabla-usuarios-body').innerHTML = estado.usuarios
        .map(
            (u) => `
        <tr data-user-id="${u.id}" class="border-b border-[var(--adm-line)]">
            <td class="px-4 py-3 font-semibold text-sm">${esc(u.nombre)} ${esc(u.apellido_paterno)} ${esc(u.apellido_materno)}</td>
            <td class="px-4 py-3 text-sm">${esc(u.correo_electronico)}</td>
            <td class="px-4 py-3 text-sm">${esc(u.numero_telefono)}</td>
            <td class="px-4 py-3">
                <select class="js-user-rol px-2 py-1 rounded border border-[var(--adm-line)] bg-[var(--adm-card)] text-xs font-medium">
                    ${['CLIENTE', 'EMPLEADO', 'ADMIN'].map((r) => `<option value="${r}" ${u.rol === r ? 'selected' : ''}>${r}</option>`).join('')}
                </select>
            </td>
            <td class="px-4 py-3">
                <select class="js-user-activo px-2 py-1 rounded border border-[var(--adm-line)] bg-[var(--adm-card)] text-xs">
                    <option value="1" ${Number(u.activo) === 1 ? 'selected' : ''}>Activo</option>
                    <option value="0" ${Number(u.activo) === 0 ? 'selected' : ''}>Suspendido</option>
                </select>
            </td>
        </tr>`
        )
        .join('');

    document.getElementById('tabla-sesiones-body').innerHTML = estado.sesiones.length
        ? estado.sesiones
              .map(
                  (s) => `
            <tr class="border-b border-[var(--adm-line)]">
                <td class="px-4 py-2.5 font-semibold text-sm">${esc(s.nombre)}</td>
                <td class="px-4 py-2.5"><span class="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-sky-100 text-sky-800">${esc(s.rol)}</span></td>
                <td class="px-4 py-2.5 text-xs">${s.fecha_inicio ? new Date(s.fecha_inicio).toLocaleString('es-MX') : ''}</td>
                <td class="px-4 py-2.5 text-xs opacity-75">${esc(s.ip_address || 'Web')}</td>
            </tr>`
              )
              .join('')
        : `<tr><td colspan="4" class="px-4 py-8 text-center text-sm opacity-65">Sin accesos registrados aún.</td></tr>`;
};

const sincronizarPerfilAdmin = () => {
    const admin = estado.admin;
    if (!admin) return;
    document.getElementById('topbar-admin-nombre').textContent = admin.nombre || 'Administradora';
    document.getElementById('topbar-admin-correo').textContent = admin.correo_electronico || '';
    document.getElementById('adj-nombre').value = admin.nombre || '';
    document.getElementById('adj-telefono').value = admin.numero_telefono || '';

    const topAvatar = document.getElementById('topbar-user-avatar');
    const prevAvatar = document.getElementById('adj-avatar-preview');
    if (admin.avatar_url) {
        const ruta = resolverImg(admin.avatar_url, '../');
        if (topAvatar) topAvatar.innerHTML = `<img src="${esc(ruta)}" onerror="this.src='../img/logo2.jpg'" alt="${esc(admin.nombre)}" class="w-full h-full object-cover">`;
        if (prevAvatar) prevAvatar.src = ruta;
    } else if (topAvatar) {
        topAvatar.textContent = (admin.nombre || 'A').charAt(0).toUpperCase();
    }
};

// 3. Cargar todo desde Supabase
const cargarTodo = async () => {
    try {
        const auth = await requerirRol([Rol.ADMIN], '../');
        if (!auth) return;
        estado.admin = auth.perfil;

        const [citasRes, servRes, prodRes, lookRes, usrRes, sesRes] = await Promise.all([
            supabase.from('citas').select('*').order('fecha', { ascending: false }).order('id', { ascending: false }),
            supabase.from('servicios').select('*').order('categoria').order('id'),
            supabase.from('productos').select('*').order('id', { ascending: false }),
            supabase.from('lookbook').select('*').order('id', { ascending: false }),
            supabase.from('usuario').select('*').order('creado_en', { ascending: true }),
            supabase.from('sesiones_log').select('*').order('id', { ascending: false }).limit(30),
        ]);

        if (citasRes.error) throw citasRes.error;
        estado.citas = citasRes.data || [];
        estado.servicios = servRes.data || [];
        estado.productos = prodRes.data || [];
        estado.lookbook = lookRes.data || [];
        estado.usuarios = usrRes.data || [];
        estado.sesiones = sesRes.data || [];

        sincronizarPerfilAdmin();
        renderizarKPIs();
        renderizarResumen();
        renderizarCitas();
        renderizarServicios();
        renderizarProductos();
        renderizarUsuariosYSesiones();
        renderizarLookbook();
    } catch (err) {
        mostrarToast('admin-toast', err.message || 'Error al cargar datos de Supabase.');
    }
};

// 4. Eventos de Citas
document.getElementById('filtro-citas-texto')?.addEventListener('input', renderizarCitas);
document.getElementById('filtro-citas-estado')?.addEventListener('change', renderizarCitas);

document.getElementById('tabla-citas-body')?.addEventListener('change', async (e) => {
    const tr = e.target.closest('tr[data-cita-id]');
    if (!tr) return;
    try {
        const { error } = await supabase
            .from('citas')
            .update({
                estado: tr.querySelector('.js-cita-estado').value,
                estilista: tr.querySelector('.js-cita-estilista').value || 'Sin preferencia',
            })
            .eq('id', Number(tr.dataset.citaId));
        if (error) throw error;
        mostrarToast('admin-toast', 'Cita actualizada correctamente.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

document.getElementById('btn-nueva-cita')?.addEventListener('click', () => {
    document.getElementById('form-admin-cita').reset();
    const hoy = hoyISO();
    const fInput = document.getElementById('ac-fecha');
    fInput.min = hoy;
    fInput.value = hoy;
    document.getElementById('modal-cita').hidden = false;
});
document.getElementById('ac-telefono')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});
document.getElementById('form-admin-cita')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const sel = document.getElementById('ac-servicio');
    const opt = sel.options[sel.selectedIndex];
    try {
        const { error } = await supabase.from('citas').insert({
            nombre_cliente: document.getElementById('ac-nombre').value.trim(),
            telefono: document.getElementById('ac-telefono').value.trim(),
            servicio_clave: sel.value,
            servicio_nombre: opt?.dataset.nombre || opt?.text || sel.value,
            estilista: document.getElementById('ac-estilista').value,
            modalidad: document.getElementById('ac-modalidad').value,
            fecha: document.getElementById('ac-fecha').value,
            hora: document.getElementById('ac-hora').value,
            notas: document.getElementById('ac-notas').value.trim(),
            estado: 'CONFIRMADA',
        });
        if (error) throw error;
        document.getElementById('modal-cita').hidden = true;
        mostrarToast('admin-toast', 'Cita agendada y confirmada.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

// 5. Eventos de Servicios
enlazarSelectOtra('as-categoria', 'as-categoria-nueva');
document.getElementById('as-archivo')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('as-archivo-nombre').textContent = file.name;
    document.getElementById('as-preview-img').src = URL.createObjectURL(file);
});
document.getElementById('as-imagen')?.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (val) document.getElementById('as-preview-img').src = resolverImg(val, '../');
});
document.getElementById('as-valoracion')?.addEventListener('change', (e) => {
    document.getElementById('as-precio').disabled = e.target.checked;
});
document.getElementById('btn-nuevo-servicio')?.addEventListener('click', () => {
    document.getElementById('modal-servicio-titulo').textContent = 'Nuevo servicio';
    document.getElementById('form-admin-servicio').reset();
    document.getElementById('as-id').value = '0';
    document.getElementById('as-precio').disabled = false;
    document.getElementById('as-activo').checked = true;
    document.getElementById('as-archivo-nombre').textContent = 'Seleccionar imagen desde tu equipo (JPG, PNG, WEBP)';
    document.getElementById('as-preview-img').src = '../img/salon.jpg';
    renderizarServicios();
    document.getElementById('modal-servicio').hidden = false;
});

document.getElementById('tabla-servicios-body')?.addEventListener('click', async (e) => {
    const btnEdit = e.target.closest('.js-edit-servicio');
    if (btnEdit) {
        const serv = estado.servicios.find((s) => Number(s.id) === Number(btnEdit.dataset.id));
        if (!serv) return;
        document.getElementById('modal-servicio-titulo').textContent = 'Editar servicio';
        document.getElementById('as-id').value = serv.id;
        document.getElementById('as-nombre').value = serv.nombre;
        poblarSelectConOtra(
            'as-categoria',
            'as-categoria-nueva',
            ['Corte, color y tratamientos', 'Peinados y maquillaje', 'Uñas y cuidado de manos', 'Novias y eventos'],
            estado.servicios.map((s) => s.categoria),
            serv.categoria || 'Corte, color y tratamientos',
            '+ Agregar otra categoría...'
        );
        document.getElementById('as-precio').value = serv.precio;
        document.getElementById('as-precio').disabled = Number(serv.es_valoracion) === 1;
        document.getElementById('as-valoracion').checked = Number(serv.es_valoracion) === 1;
        document.getElementById('as-activo').checked = Number(serv.activo) === 1;
        document.getElementById('as-descripcion').value = serv.descripcion || '';
        document.getElementById('as-imagen').value = serv.imagen_url || '';
        document.getElementById('as-archivo').value = '';
        document.getElementById('as-archivo-nombre').textContent = 'Seleccionar imagen desde tu equipo (JPG, PNG, WEBP)';
        document.getElementById('as-preview-img').src = obtenerImgServicio(serv);
        document.getElementById('modal-servicio').hidden = false;
        return;
    }

    const btnDel = e.target.closest('.js-delete-servicio');
    if (btnDel && confirm(`¿Seguro que deseas eliminar "${btnDel.dataset.nombre}"?`)) {
        try {
            const { error } = await supabase.from('servicios').delete().eq('id', Number(btnDel.dataset.id));
            if (error) throw error;
            mostrarToast('admin-toast', 'Servicio eliminado correctamente.');
            await cargarTodo();
        } catch (err) {
            mostrarToast('admin-toast', err.message);
        }
    }
});

document.getElementById('form-admin-servicio')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selCat = document.getElementById('as-categoria').value;
    const catFinal = selCat === '__OTRA__' ? document.getElementById('as-categoria-nueva').value.trim() : selCat;
    if (!catFinal) return mostrarToast('admin-toast', 'Escribe el nombre de la nueva categoría.');

    const id = Number(document.getElementById('as-id').value);
    const nombre = document.getElementById('as-nombre').value.trim();
    const es_valoracion = document.getElementById('as-valoracion').checked ? 1 : 0;
    const precio = es_valoracion ? 0 : Number(document.getElementById('as-precio').value || 0);
    const activo = document.getElementById('as-activo').checked ? 1 : 0;
    const descripcion = document.getElementById('as-descripcion').value.trim();
    let imagen_url = document.getElementById('as-imagen').value.trim() || null;

    try {
        const archivo = document.getElementById('as-archivo')?.files?.[0];
        if (archivo) imagen_url = await subirImagenStorage(archivo, 'servicios');

        if (id > 0) {
            const { error } = await supabase
                .from('servicios')
                .update({ nombre, categoria: catFinal, descripcion, imagen_url, precio, es_valoracion, activo })
                .eq('id', id);
            if (error) throw error;
        } else {
            const clave = `${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Math.floor(10 + Math.random() * 89)}`;
            const { error } = await supabase
                .from('servicios')
                .insert({ clave, nombre, categoria: catFinal, descripcion, imagen_url, precio, es_valoracion, activo });
            if (error) throw error;
        }
        document.getElementById('modal-servicio').hidden = true;
        mostrarToast('admin-toast', 'Servicio guardado correctamente.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

// 6. Eventos de Productos
enlazarSelectOtra('ap-marca', 'ap-marca-nueva');
enlazarSelectOtra('ap-categoria', 'ap-categoria-nueva');
document.getElementById('ap-archivo')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('ap-preview-img').src = URL.createObjectURL(file);
    document.getElementById('ap-preview-wrap').classList.remove('hidden');
});
document.getElementById('btn-nuevo-producto')?.addEventListener('click', () => {
    document.getElementById('modal-producto-titulo').textContent = 'Nuevo producto';
    document.getElementById('form-admin-producto').reset();
    document.getElementById('ap-id').value = '0';
    document.getElementById('ap-preview-wrap').classList.add('hidden');
    renderizarProductos();
    document.getElementById('modal-producto').hidden = false;
});

document.getElementById('tabla-productos-body')?.addEventListener('click', async (e) => {
    const btnStock = e.target.closest('.js-stock-delta');
    if (btnStock) {
        const id = Number(btnStock.dataset.id);
        const prod = estado.productos.find((p) => Number(p.id) === id);
        if (!prod) return;
        const nuevoStock = Math.max(0, Number(prod.stock) + Number(btnStock.dataset.delta));
        try {
            const { error } = await supabase.from('productos').update({ stock: nuevoStock }).eq('id', id);
            if (error) throw error;
            mostrarToast('admin-toast', 'Inventario actualizado.');
            await cargarTodo();
        } catch (err) {
            mostrarToast('admin-toast', err.message);
        }
        return;
    }

    const btnEdit = e.target.closest('.js-edit-producto');
    if (btnEdit) {
        const prod = estado.productos.find((p) => Number(p.id) === Number(btnEdit.dataset.id));
        if (!prod) return;
        document.getElementById('modal-producto-titulo').textContent = 'Editar producto';
        document.getElementById('ap-id').value = prod.id;
        document.getElementById('ap-nombre').value = prod.nombre;
        poblarSelectConOtra('ap-marca', 'ap-marca-nueva', ['A.V.Y.N.A', 'Marcel Carré París'], estado.productos.map((p) => p.marca), prod.marca, '+ Agregar otra marca...');
        poblarSelectConOtra('ap-categoria', 'ap-categoria-nueva', Object.keys(CATEGORIAS_PRODUCTO), estado.productos.map((p) => p.categoria), prod.categoria || 'shampoo', '+ Agregar otra categoría...', CATEGORIAS_PRODUCTO);
        document.getElementById('ap-presentacion').value = prod.presentacion || '';
        document.getElementById('ap-precio').value = prod.precio;
        document.getElementById('ap-stock').value = prod.stock;
        document.getElementById('ap-imagen').value = prod.imagen_url || '';
        document.getElementById('ap-descripcion').value = prod.descripcion || '';
        document.getElementById('ap-archivo').value = '';

        const wrap = document.getElementById('ap-preview-wrap');
        if (prod.imagen_url) {
            document.getElementById('ap-preview-img').src = resolverImg(prod.imagen_url, '../');
            wrap.classList.remove('hidden');
        } else {
            wrap.classList.add('hidden');
        }
        document.getElementById('modal-producto').hidden = false;
        return;
    }

    const btnDel = e.target.closest('.js-delete-producto');
    if (btnDel && confirm(`¿Seguro que deseas eliminar "${btnDel.dataset.nombre}"?`)) {
        try {
            const { error } = await supabase.from('productos').delete().eq('id', Number(btnDel.dataset.id));
            if (error) throw error;
            mostrarToast('admin-toast', 'Producto eliminado correctamente.');
            await cargarTodo();
        } catch (err) {
            mostrarToast('admin-toast', err.message);
        }
    }
});

document.getElementById('form-admin-producto')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selMarca = document.getElementById('ap-marca').value;
    const marca = selMarca === '__OTRA__' ? document.getElementById('ap-marca-nueva').value.trim() : selMarca;
    const selCat = document.getElementById('ap-categoria').value;
    const categoria = selCat === '__OTRA__' ? document.getElementById('ap-categoria-nueva').value.trim() : selCat;
    if (!marca || !categoria) return mostrarToast('admin-toast', 'Completa marca y categoría.');

    const id = Number(document.getElementById('ap-id').value);
    const payload = {
        nombre: document.getElementById('ap-nombre').value.trim(),
        marca,
        categoria,
        presentacion: document.getElementById('ap-presentacion').value.trim(),
        precio: Number(document.getElementById('ap-precio').value || 0),
        stock: Math.max(0, Number(document.getElementById('ap-stock').value || 0)),
        descripcion: document.getElementById('ap-descripcion').value.trim(),
        imagen_url: document.getElementById('ap-imagen').value.trim() || 'img/logo2.jpg',
        activo: 1,
    };

    try {
        const archivo = document.getElementById('ap-archivo')?.files?.[0];
        if (archivo) payload.imagen_url = await subirImagenStorage(archivo, 'productos');

        const { error } = id > 0
            ? await supabase.from('productos').update(payload).eq('id', id)
            : await supabase.from('productos').insert(payload);
        if (error) throw error;

        document.getElementById('modal-producto').hidden = true;
        mostrarToast('admin-toast', 'Producto guardado en inventario y boutique.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

// 7. Eventos de Lookbook
enlazarSelectOtra('al-categoria', 'al-categoria-nueva');
document.getElementById('al-archivo')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('al-archivo-nombre').textContent = file.name;
    document.getElementById('al-preview-img').src = URL.createObjectURL(file);
});
document.getElementById('al-imagen')?.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (val) document.getElementById('al-preview-img').src = resolverImg(val, '../');
});
document.getElementById('btn-nuevo-look')?.addEventListener('click', () => {
    document.getElementById('modal-lookbook-titulo').textContent = 'Nuevo estilo en Lookbook';
    document.getElementById('form-admin-lookbook').reset();
    document.getElementById('al-id').value = '0';
    document.getElementById('al-activo').checked = true;
    document.getElementById('al-archivo-nombre').textContent = 'Seleccionar foto desde tu equipo (JPG, PNG, WEBP)';
    document.getElementById('al-preview-img').src = '../img/salon.jpg';
    renderizarLookbook();
    document.getElementById('modal-lookbook').hidden = false;
});

document.getElementById('tabla-lookbook-body')?.addEventListener('click', async (e) => {
    const btnEdit = e.target.closest('.js-edit-look');
    if (btnEdit) {
        const look = estado.lookbook.find((l) => Number(l.id) === Number(btnEdit.dataset.id));
        if (!look) return;
        document.getElementById('modal-lookbook-titulo').textContent = 'Editar estilo del Lookbook';
        document.getElementById('al-id').value = look.id;
        document.getElementById('al-titulo').value = look.titulo;
        poblarSelectConOtra(
            'al-categoria',
            'al-categoria-nueva',
            ['Colorimetría y balayage', 'Corte y diseño de imagen', 'Peinados y eventos', 'Maquillaje profesional', 'Tratamientos capilares'],
            estado.lookbook.map((l) => l.categoria),
            look.categoria || 'Colorimetría y balayage',
            '+ Agregar otra categoría...'
        );
        document.getElementById('al-servicio').value = look.servicio_clave || '';
        document.getElementById('al-activo').checked = Number(look.activo) === 1;
        document.getElementById('al-descripcion').value = look.descripcion || '';
        document.getElementById('al-imagen').value = look.imagen_url || '';
        document.getElementById('al-archivo').value = '';
        document.getElementById('al-archivo-nombre').textContent = 'Seleccionar foto desde tu equipo (JPG, PNG, WEBP)';
        document.getElementById('al-preview-img').src = resolverImg(look.imagen_url, '../');
        document.getElementById('modal-lookbook').hidden = false;
        return;
    }

    const btnDel = e.target.closest('.js-delete-look');
    if (btnDel && confirm(`¿Seguro que deseas eliminar "${btnDel.dataset.titulo}" del Lookbook?`)) {
        try {
            const { error } = await supabase.from('lookbook').delete().eq('id', Number(btnDel.dataset.id));
            if (error) throw error;
            mostrarToast('admin-toast', 'Estilo eliminado del Lookbook.');
            await cargarTodo();
        } catch (err) {
            mostrarToast('admin-toast', err.message);
        }
    }
});

document.getElementById('form-admin-lookbook')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const selCat = document.getElementById('al-categoria').value;
    const categoria = selCat === '__OTRA__' ? document.getElementById('al-categoria-nueva').value.trim() : selCat;
    if (!categoria) return mostrarToast('admin-toast', 'Escribe el nombre de la nueva categoría.');

    const id = Number(document.getElementById('al-id').value);
    const payload = {
        titulo: document.getElementById('al-titulo').value.trim(),
        categoria,
        servicio_clave: document.getElementById('al-servicio').value || null,
        activo: document.getElementById('al-activo').checked ? 1 : 0,
        descripcion: document.getElementById('al-descripcion').value.trim(),
        imagen_url: document.getElementById('al-imagen').value.trim() || 'img/salon.jpg',
    };

    try {
        const archivo = document.getElementById('al-archivo')?.files?.[0];
        if (archivo) payload.imagen_url = await subirImagenStorage(archivo, 'lookbook');

        const { error } = id > 0
            ? await supabase.from('lookbook').update(payload).eq('id', id)
            : await supabase.from('lookbook').insert(payload);
        if (error) throw error;

        document.getElementById('modal-lookbook').hidden = true;
        mostrarToast('admin-toast', 'Estilo guardado en el Lookbook.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

// 8. Usuarios, perfil, contraseña, umbral stock y CSV
document.getElementById('tabla-usuarios-body')?.addEventListener('change', async (e) => {
    const tr = e.target.closest('tr[data-user-id]');
    if (!tr) return;
    const id = tr.dataset.userId;
    if (id === estado.admin?.id) {
        mostrarToast('admin-toast', 'No puedes modificar tu propio rol o desactivar tu cuenta activa.');
        await cargarTodo();
        return;
    }

    try {
        const { error } = await supabase
            .from('usuario')
            .update({
                rol: tr.querySelector('.js-user-rol').value,
                activo: Number(tr.querySelector('.js-user-activo').value),
            })
            .eq('id', id);
        if (error) throw error;
        mostrarToast('admin-toast', 'Permisos de usuario actualizados.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
        await cargarTodo();
    }
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).hidden = true;
    });
});

document.getElementById('adj-avatar-archivo')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('adj-avatar-nombre-archivo').textContent = file.name;
    document.getElementById('adj-avatar-preview').src = URL.createObjectURL(file);
});

document.getElementById('form-admin-perfil')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('adj-nombre').value.trim();
    const numero_telefono = document.getElementById('adj-telefono').value.replace(/\D/g, '');
    if (!nombre) return mostrarToast('admin-toast', 'El nombre es obligatorio.');

    try {
        let avatar_url = estado.admin?.avatar_url || '';
        const archivo = document.getElementById('adj-avatar-archivo')?.files?.[0];
        if (archivo) avatar_url = await subirImagenStorage(archivo, 'avatares');

        const { error } = await supabase
            .from('usuario')
            .update({ nombre, numero_telefono, avatar_url })
            .eq('id', estado.admin.id);
        if (error) throw error;

        mostrarToast('admin-toast', 'Perfil y foto actualizados correctamente.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

document.getElementById('form-admin-password')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const actual = document.getElementById('adj-pass-actual').value;
    const nueva = document.getElementById('adj-pass-nueva').value;
    const confirmar = document.getElementById('adj-pass-confirmar').value;
    if (nueva.length < 6) return mostrarToast('admin-toast', 'La nueva contraseña debe tener al menos 6 caracteres.');
    if (nueva !== confirmar) return mostrarToast('admin-toast', 'La nueva contraseña y su confirmación no coinciden.');

    try {
        const { error: authErr } = await supabase.auth.signInWithPassword({
            email: estado.admin.correo_electronico,
            password: actual,
        });
        if (authErr) throw new Error('La contraseña actual no es correcta.');
        const { error } = await supabase.auth.updateUser({ password: nueva });
        if (error) throw error;

        document.getElementById('form-admin-password').reset();
        mostrarToast('admin-toast', 'Contraseña actualizada con éxito.');
    } catch (err) {
        mostrarToast('admin-toast', err.message);
    }
});

const inputStockMin = document.getElementById('adj-stock-minimo');
if (inputStockMin) inputStockMin.value = String(stockMinimoUmbral());
document.getElementById('btn-guardar-stock-min')?.addEventListener('click', () => {
    const val = Math.max(1, Number(inputStockMin?.value || 5));
    localStorage.setItem('yadi_stock_minimo', String(val));
    renderizarKPIs();
    renderizarResumen();
    renderizarProductos();
    mostrarToast('admin-toast', `Alerta de stock bajo configurada a ${val} piezas.`);
});

const descargarCSV = (nombreArchivo, filas) => {
    const csv = '\uFEFF' + filas.map((f) => f.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    a.click();
    URL.revokeObjectURL(url);
};

document.getElementById('btn-exportar-citas')?.addEventListener('click', () => {
    descargarCSV(`citas_yady_estudio_${hoyISO()}.csv`, [
        ['ID', 'Clienta', 'Teléfono', 'Servicio', 'Fecha', 'Hora', 'Modalidad', 'Especialista', 'Estado'],
        ...estado.citas.map((c) => [c.id, c.nombre_cliente, c.telefono, c.servicio_nombre, c.fecha, c.hora, c.modalidad, c.estilista, c.estado]),
    ]);
    mostrarToast('admin-toast', 'Reporte de citas descargado.');
});

document.getElementById('btn-exportar-productos')?.addEventListener('click', () => {
    descargarCSV(`inventario_yady_estudio_${hoyISO()}.csv`, [
        ['ID', 'Producto', 'Marca', 'Categoría', 'Presentación', 'Precio MXN', 'Stock'],
        ...estado.productos.map((p) => [p.id, p.nombre, p.marca, p.categoria, p.presentacion, p.precio, p.stock]),
    ]);
    mostrarToast('admin-toast', 'Inventario descargado.');
});

cargarTodo();
