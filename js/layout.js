import {
    obtenerSesionYPerfil,
    cerrarSesion,
    rutaPorRol,
    esc
} from './supabase.js';

const paginaActual = () => {
    const segmento = window.location.pathname.split('/').pop() || 'index.html';
    return segmento === '' ? 'index.html' : segmento;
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
            ? `
                <li>
                    <a href="${item.href}"
                       class="block border-b border-line px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-dark hover:bg-alabaster">
                        ${item.label}
                    </a>
                </li>
            `
            : `
                <li>
                    <a href="${item.href}"
                       class="block px-4 py-2 text-xs tracking-wide text-ink transition-colors hover:bg-alabaster hover:text-gold-dark">
                        ${item.label}
                    </a>
                </li>
            `
    ).join('');

    const navDesktop = NAV_ITEMS.map((item) => {
        if (!item.dropdown) {
            return `
                <li>
                    <a href="${item.href}"
                       class="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.10em] xl:text-xs xl:tracking-[0.16em] ${linkClass(item.href)}">
                        ${item.label}
                    </a>
                </li>
            `;
        }

        return `
            <li class="group relative">
                <a href="${item.href}"
                   class="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.10em] xl:gap-1.5 xl:text-xs xl:tracking-[0.16em] ${linkClass(item.href)}">
                    ${item.label}
                    <i class="fa-solid fa-chevron-down text-[9px] opacity-70"></i>
                </a>

                <ul class="invisible absolute left-0 top-full z-50 w-72 translate-y-2 pt-3 opacity-0 transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    <div class="overflow-hidden rounded border border-line bg-white py-1.5 shadow-xl">
                        ${dropdownHtml}
                    </div>
                </ul>
            </li>
        `;
    }).join('');

    const navMobile = NAV_ITEMS.map((item) => {
        if (!item.dropdown) {
            return `
                <a href="${item.href}"
                   class="block border-b border-line/60 py-3 text-sm uppercase tracking-[0.14em] ${actual === item.href ? 'font-semibold text-gold-dark' : 'text-ink'}">
                    ${item.label}
                </a>
            `;
        }

        return `
            <div class="border-b border-line/60 py-2">

                <div class="flex items-center justify-between gap-4">
                    <a href="${item.href}"
                       class="py-2 text-sm uppercase tracking-[0.14em] ${actual === item.href ? 'font-semibold text-gold-dark' : 'text-ink'}">
                        ${item.label}
                    </a>

                    <button
                        type="button"
                        id="mobile-srv-toggle"
                        class="flex h-9 w-9 shrink-0 items-center justify-center text-muted"
                        aria-label="Desplegar servicios"
                        aria-expanded="false"
                    >
                        <i class="fa-solid fa-chevron-down text-xs"></i>
                    </button>
                </div>

                <ul id="mobile-srv-menu" class="hidden space-y-1 border-l border-gold/40 pl-3">
                    ${SERVICIOS_MENU.map((servicio) => `
                        <li>
                            <a href="${servicio.href}"
                               class="block break-words py-2 text-xs text-muted hover:text-gold-dark">
                                ${servicio.label}
                            </a>
                        </li>
                    `).join('')}
                </ul>

            </div>
        `;
    }).join('');

    header.className = 'sticky top-0 z-40 w-full border-b border-line bg-white/95 backdrop-blur';

    header.innerHTML = `
        <div class="mx-auto flex min-h-20 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">

            <a href="index.html" class="group min-w-0 flex-1">

                <h1 class="whitespace-nowrap font-heading text-base font-bold tracking-[0.10em] text-noir transition-colors group-hover:text-gold-dark sm:text-2xl sm:tracking-[0.18em]">
                    YADY ESTUDIO
                </h1>

                <span class="block max-w-full truncate text-[9px] uppercase tracking-[0.06em] text-muted sm:text-[11px] sm:tracking-[0.12em]">
                    Tu salón exclusivo en el centro de la ciudad
                </span>

            </a>

            <nav class="hidden shrink-0 xl:block" aria-label="Navegación principal">
                <ul class="flex items-center gap-5 xl:gap-7">
                    ${navDesktop}
                </ul>
            </nav>

            <div class="flex shrink-0 items-center gap-1 sm:gap-3">

                <div id="nav-auth-slot" class="flex shrink-0 items-center gap-1">

                    <a
                        href="login.html"
                        id="nav-login-link"
                        class="flex h-10 w-9 items-center justify-center text-noir transition-colors hover:text-gold-dark sm:w-10"
                        aria-label="Iniciar sesión"
                        title="Iniciar sesión"
                    >
                        <i class="fa-regular fa-user text-lg"></i>
                    </a>

                </div>

                <a
                    href="contacto.html#reservar"
                    class="hidden shrink-0 rounded-sm bg-noir px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-gold-dark sm:inline-flex"
                >
                    Reservar Cita
                </a>

                <button
                    type="button"
                    id="menu-toggle"
                    class="flex h-10 w-9 shrink-0 items-center justify-center text-noir transition-colors hover:text-gold-dark sm:w-10 xl:hidden"
                    aria-label="Abrir menú"
                    aria-expanded="false"
                    aria-controls="nav-mobile-drawer"
                >
                    <i class="fa-solid fa-bars text-xl"></i>
                </button>

            </div>

        </div>

        <div
            id="nav-mobile-drawer"
            class="hidden w-full border-t border-line bg-white px-4 py-4 shadow-lg sm:px-6 xl:hidden"
        >

            <nav aria-label="Navegación móvil">
                ${navMobile}
            </nav>

            <div class="pt-4">
                <a
                    href="contacto.html#reservar"
                    class="block w-full rounded-sm bg-noir px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-gold-dark"
                >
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
        toggle.setAttribute(
            'aria-label',
            abierto ? 'Abrir menú' : 'Cerrar menú'
        );

        toggle.innerHTML = abierto
            ? '<i class="fa-solid fa-bars text-xl"></i>'
            : '<i class="fa-solid fa-xmark text-xl"></i>';
    });

    const serviciosToggle = document.getElementById('mobile-srv-toggle');
    const serviciosMenu = document.getElementById('mobile-srv-menu');

    serviciosToggle?.addEventListener('click', () => {
        const abierto = !serviciosMenu.classList.contains('hidden');

        serviciosMenu.classList.toggle('hidden', abierto);

        serviciosToggle.setAttribute('aria-expanded', String(!abierto));

        serviciosToggle.innerHTML = abierto
            ? '<i class="fa-solid fa-chevron-down text-xs"></i>'
            : '<i class="fa-solid fa-chevron-up text-xs"></i>';
    });

    drawer?.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            drawer.classList.add('hidden');
            toggle?.setAttribute('aria-expanded', 'false');
            toggle?.setAttribute('aria-label', 'Abrir menú');
            if (toggle) toggle.innerHTML = '<i class="fa-solid fa-bars text-xl"></i>';
        });
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !drawer || drawer.classList.contains('hidden')) return;
        drawer.classList.add('hidden');
        toggle?.setAttribute('aria-expanded', 'false');
        toggle?.setAttribute('aria-label', 'Abrir menú');
        if (toggle) toggle.innerHTML = '<i class="fa-solid fa-bars text-xl"></i>';
    });

    const breakpointDesktop = window.matchMedia('(min-width: 1280px)');
    breakpointDesktop.addEventListener('change', (event) => {
        if (!event.matches || !drawer) return;
        drawer.classList.add('hidden');
        toggle?.setAttribute('aria-expanded', 'false');
        toggle?.setAttribute('aria-label', 'Abrir menú');
        if (toggle) toggle.innerHTML = '<i class="fa-solid fa-bars text-xl"></i>';
    });
}

function renderFooter() {
    const footer = document.getElementById('site-footer');

    if (!footer) return;

    footer.className = 'w-full border-t border-gold/20 bg-noir pb-8 pt-14 text-white/90';

    footer.innerHTML = `
        <div class="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 border-b border-white/10 px-4 pb-10 sm:px-6 md:grid-cols-3 lg:px-8">

            <div class="min-w-0">
                <h4 class="mb-3 font-heading text-lg font-semibold tracking-[0.18em] text-gold-light">
                    YADY ESTUDIO
                </h4>

                <p class="text-sm leading-relaxed text-white/70">
                    Tu refugio de belleza en la ciudad. Alta peluquería, colorimetría y cuidado capilar profesional.
                </p>
            </div>

            <div class="min-w-0">
                <h4 class="mb-3 font-heading text-base font-semibold uppercase tracking-[0.14em] text-gold-light">
                    Horarios
                </h4>

                <div class="space-y-1.5 text-sm text-white/70">
                    <p>Lun - Sáb: 10:00 AM - 8:00 PM</p>
                    <p>Dom: 11:00 AM - 5:00 PM</p>
                    <p class="pt-1 text-xs text-white/55">
                        Contamos con servicio a domicilio y citas fuera de horario sujetas a disponibilidad.
                    </p>
                </div>
            </div>

            <div class="min-w-0">
                <h4 class="mb-3 font-heading text-base font-semibold uppercase tracking-[0.14em] text-gold-light">
                    Contacto
                </h4>

                <p class="mb-4 text-sm text-white/70">
                    WhatsApp: +52 715-305-00-47
                </p>

                <div class="flex items-center gap-3">

                    <a href="#" aria-label="Facebook"
                       class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold">
                        <i class="fab fa-facebook-f text-xs"></i>
                    </a>

                    <a href="#" aria-label="Instagram"
                       class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold">
                        <i class="fab fa-instagram text-sm"></i>
                    </a>

                    <a href="#" aria-label="TikTok"
                       class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold">
                        <i class="fab fa-tiktok text-xs"></i>
                    </a>

                    <a href="https://wa.me/527153050047"
                       target="_blank"
                       rel="noopener noreferrer"
                       aria-label="WhatsApp"
                       class="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-gold hover:text-gold">
                        <i class="fab fa-whatsapp text-sm"></i>
                    </a>

                </div>
            </div>

        </div>

        <div class="mx-auto max-w-7xl px-4 pt-6 text-center text-xs tracking-wider text-white/50 sm:px-6 lg:px-8">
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
            <a
                href="${destino}"
                title="Ir a mi panel (${esc(rol)})"
                class="inline-flex max-w-36 items-center gap-1.5 rounded-full border border-line bg-cream px-2 py-1.5 text-xs font-medium text-noir transition-colors hover:border-gold sm:px-3"
            >
                <i class="fa-solid fa-user-check shrink-0 text-gold-dark"></i>
                <span class="max-w-20 truncate sm:max-w-[110px]">${esc(nombre)}</span>
            </a>

            <button
                type="button"
                id="btn-logout-nav"
                class="shrink-0 px-1.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted transition-colors hover:text-red-700 sm:px-2.5 sm:text-[11px]"
            >
                Salir
            </button>
        `;

        document.getElementById('btn-logout-nav')?.addEventListener('click', () => {
            cerrarSesion(nombre || 'usuario');
        });

    } catch (error) {
        console.error('No se pudo sincronizar la sesión del encabezado:', error);
    }
}

renderHeader();
renderFooter();
sincronizarHeaderAuth();

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        sincronizarHeaderAuth();
    }
});
