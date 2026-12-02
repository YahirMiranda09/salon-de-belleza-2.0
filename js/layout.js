import { obtenerSesionYPerfil, cerrarSesion, rutaPorRol, esc } from './supabase.js';

const paginaActual = () => {
    const seg = window.location.pathname.split('/').pop() || 'index.html';
    return seg === '' ? 'index.html' : seg;
};

const SERVICIOS_MENU = [
    { href: 'servicios.html', label: 'VER TODOS LOS SERVICIOS', destacado: true },
    { href: 'contacto.html?servicio=corte-dama#reservar', label: 'Corte de dama' },
    { href: 'contacto.html?servicio=rayos#reservar', label: 'Rayos' },
    { href: 'contacto.html?servicio=mechas#reservar', label: 'Mechas' },
    { href: 'contacto.html?servicio=tratamientos#reservar', label: 'Tratamientos capilares' },
    { href: 'contacto.html?servicio=tintes#reservar', label: 'Tintes' },
    { href: 'contacto.html?servicio=depilaciones#reservar', label: 'Depilaciones' },
    { href: 'contacto.html?servicio=pedicure#reservar', label: 'Pedicure' },
    { href: 'contacto.html?servicio=maquillaje#reservar', label: 'Diseño de maquillaje' },
    { href: 'contacto.html?servicio=peinados#reservar', label: 'Peinados para ocasiones especiales' },
];

const NAV_ITEMS = [
    { href: 'index.html', label: 'Inicio' },
    { href: 'servicios.html', label: 'Servicios', dropdown: true },
    { href: 'lookbook.html', label: 'Lookbook' },
    { href: 'boutique.html', label: 'Boutique' },
    { href: 'contacto.html', label: 'Contacto' },
    { href: 'nosotros.html', label: 'Nosotros' },
];

function renderHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;

    const actual = paginaActual();
    const linkClass = (href) =>
        actual === href
            ? 'text-gold-dark font-semibold border-b-2 border-gold pb-1'
            : 'text-ink hover:text-gold-dark transition-colors';

    const dropdownHtml = SERVICIOS_MENU.map((item) =>
        item.destacado
            ? `<li><a href="${item.href}" class="block px-4 py-2.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-gold-dark border-b border-line hover:bg-alabaster">${item.label}</a></li>`
            : `<li><a href="${item.href}" class="block px-4 py-2 text-xs tracking-wide text-ink hover:bg-alabaster hover:text-gold-dark transition-colors">${item.label}</a></li>`
    ).join('');

    const navDesktop = NAV_ITEMS.map((item) => {
        if (!item.dropdown) {
            return `<li><a href="${item.href}" class="text-xs font-medium uppercase tracking-[0.16em] ${linkClass(item.href)}">${item.label}</a></li>`;
        }
        return `
        <li class="relative group">
            <a href="${item.href}" class="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] ${linkClass(item.href)}">
                ${item.label} <i class="fa-solid fa-chevron-down text-[9px] opacity-70"></i>
            </a>
            <ul class="invisible opacity-0 translate-y-2 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-0 top-full pt-3 w-72 z-50">
                <div class="bg-white border border-line rounded shadow-xl py-1.5 overflow-hidden">
                    ${dropdownHtml}
                </div>
            </ul>
        </li>`;
    }).join('');

    const navMobile = NAV_ITEMS.map((item) => {
        if (!item.dropdown) {
            return `<a href="${item.href}" class="block py-2.5 text-sm uppercase tracking-[0.14em] border-b border-line/60 ${actual === item.href ? 'text-gold-dark font-semibold' : 'text-ink'}">${item.label}</a>`;
        }
        return `
        <div class="border-b border-line/60 py-2">
            <div class="flex items-center justify-between">
                <a href="${item.href}" class="text-sm uppercase tracking-[0.14em] ${actual === item.href ? 'text-gold-dark font-semibold' : 'text-ink'}">${item.label}</a>
                <button type="button" id="mobile-srv-toggle" class="p-1.5 text-muted" aria-label="Desplegar servicios">
                    <i class="fa-solid fa-chevron-down text-xs"></i>
                </button>
            </div>
            <ul id="mobile-srv-menu" class="hidden pl-3 mt-2 space-y-1.5 border-l border-gold/40">
                ${SERVICIOS_MENU.map((s) => `<li><a href="${s.href}" class="block py-1 text-xs text-muted hover:text-gold-dark">${s.label}</a></li>`).join('')}
            </ul>
        </div>`;
    }).join('');

    header.className = 'sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-line';
    header.innerHTML = `
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
            <a href="index.html" class="shrink-0 group">
                <h1 class="font-heading text-xl sm:text-2xl font-bold tracking-[0.18em] text-noir group-hover:text-gold-dark transition-colors">YADY ESTUDIO</h1>
                <span class="block text-[10px] sm:text-[11px] tracking-[0.12em] uppercase text-muted">Tu salón exclusivo en el centro de la ciudad</span>
            </a>

            <nav class="hidden lg:block" aria-label="Navegación principal">
                <ul class="flex items-center gap-7">${navDesktop}</ul>
            </nav>

            <div class="flex items-center gap-3">
                <div id="nav-auth-slot" class="flex items-center gap-2">
                    <a href="login.html" id="nav-login-link" class="p-2 text-noir hover:text-gold-dark transition-colors" aria-label="Iniciar Sesión" title="Iniciar Sesión">
                        <i class="fa-regular fa-user text-lg"></i>
                    </a>
                </div>
                <a href="contacto.html#reservar" class="hidden sm:inline-flex items-center px-5 py-2.5 bg-noir text-white text-[11px] font-semibold uppercase tracking-[0.16em] hover:bg-gold-dark transition-colors rounded-sm">
                    Reservar Cita
                </a>
                <button type="button" id="menu-toggle" class="lg:hidden p-2 text-noir hover:text-gold-dark" aria-label="Abrir menú" aria-expanded="false">
                    <i class="fa-solid fa-bars text-xl"></i>
                </button>
            </div>
        </div>

        <div id="nav-mobile-drawer" class="hidden lg:hidden bg-white border-t border-line px-6 py-4 space-y-1 shadow-lg">
            ${navMobile}
            <div class="pt-3">
                <a href="contacto.html#reservar" class="block w-full text-center py-3 bg-noir text-white text-xs font-semibold uppercase tracking-[0.16em] rounded-sm">
                    Reservar Cita
                </a>
            </div>
        </div>
    `;

    const toggle = document.getElementById('menu-toggle');
    const drawer = document.getElementById('nav-mobile-drawer');
    toggle?.addEventListener('click', () => {
        const abierto = !drawer.classList.contains('hidden');
        drawer.classList.toggle('hidden', abierto);
        toggle.setAttribute('aria-expanded', String(!abierto));
    });

    document.getElementById('mobile-srv-toggle')?.addEventListener('click', () => {
        document.getElementById('mobile-srv-menu')?.classList.toggle('hidden');
    });
}

function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;

    footer.className = 'bg-noir text-white/90 pt-14 pb-8 border-t border-gold/20';
    footer.innerHTML = `
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
            <div>
                <h4 class="font-heading text-lg tracking-[0.18em] text-gold-light font-semibold mb-3">YADY ESTUDIO</h4>
                <p class="text-sm text-white/70 leading-relaxed">Tu refugio de belleza en la ciudad. Alta peluquería, colorimetría y cuidado capilar profesional.</p>
            </div>
            <div>
                <h4 class="font-heading text-base tracking-[0.14em] uppercase text-gold-light font-semibold mb-3">Horarios</h4>
                <div class="space-y-1.5 text-sm text-white/70">
                    <p>Lun - Sáb: 10:00 AM - 8:00 PM</p>
                    <p>Dom: 11:00 AM - 5:00 PM</p>
                    <p class="text-xs text-white/55 pt-1">Contamos con servicio a domicilio y citas fuera de horario sujetas a disponibilidad.</p>
                </div>
            </div>
            <div>
                <h4 class="font-heading text-base tracking-[0.14em] uppercase text-gold-light font-semibold mb-3">Contacto</h4>
                <p class="text-sm text-white/70 mb-4">WhatsApp: +52 715-305-00-47</p>
                <div class="flex items-center gap-3">
                    <a href="#" aria-label="Facebook" class="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:border-gold hover:text-gold transition-colors"><i class="fab fa-facebook-f text-xs"></i></a>
                    <a href="#" aria-label="Instagram" class="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:border-gold hover:text-gold transition-colors"><i class="fab fa-instagram text-sm"></i></a>
                    <a href="#" aria-label="TikTok" class="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:border-gold hover:text-gold transition-colors"><i class="fab fa-tiktok text-xs"></i></a>
                    <a href="https://wa.me/527153050047" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" class="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white/80 hover:border-gold hover:text-gold transition-colors"><i class="fab fa-whatsapp text-sm"></i></a>
                </div>
            </div>
        </div>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 text-center text-xs text-white/50 tracking-wider">
            &copy; 2026 YADY ESTUDIO. Todos los derechos reservados.
        </div>
    `;
}

async function sincronizarHeaderAuth() {
    const slot = document.getElementById('nav-auth-slot');
    if (!slot) return;

    try {
        const auth = await obtenerSesionYPerfil();
        if (!auth?.perfil) return;

        const { nombre, rol } = auth.perfil;
        const destino = rutaPorRol(rol);
        slot.innerHTML = `
            <a href="${destino}" title="Ir a mi panel (${esc(rol)})" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-line text-xs font-medium text-noir hover:border-gold transition-colors">
                <i class="fa-solid fa-user-check text-gold-dark"></i>
                <span class="max-w-[110px] truncate">${esc(nombre)}</span>
            </a>
            <button type="button" id="btn-logout-nav" class="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted hover:text-red-700 transition-colors">
                Salir
            </button>
        `;

        document.getElementById('btn-logout-nav')?.addEventListener('click', () => {
            cerrarSesion(nombre || 'usuario');
        });
    } catch {}
}

renderHeader();
renderFooter();
sincronizarHeaderAuth();

window.addEventListener('pageshow', (e) => {
    if (e.persisted) sincronizarHeaderAuth();
});
