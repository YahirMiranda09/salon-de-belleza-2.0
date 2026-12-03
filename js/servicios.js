import {
    WHATSAPP_NUM,
    IMAGENES_SERVICIO_DEFAULT,
    esc,
    normalizar,
    resolverImg,
    obtenerServiciosActivos,
} from './supabase.js';

const contenedor = document.getElementById('catalogo-servicios-dinamico');

if (contenedor) {
    const esVistaInicio = contenedor.dataset.modo === 'destacados';
    let servicios = [];
    let categoriaActual = 'todos';
    let busqueda = '';

    const renderizar = () => {
        const categorias = Array.from(
            new Set(servicios.map((s) => (s.categoria || 'Servicios').trim()).filter(Boolean))
        );
        const term = normalizar(busqueda);
        const catNorm = normalizar(categoriaActual);

        let filtrados = servicios.filter((s) => {
            const okCat = catNorm === 'todos' || normalizar(s.categoria) === catNorm;
            const okText =
                !term ||
                normalizar(s.nombre).includes(term) ||
                normalizar(s.categoria).includes(term) ||
                normalizar(s.descripcion).includes(term);
            return okCat && okText;
        });

        if (esVistaInicio && catNorm === 'todos' && !term) filtrados = filtrados.slice(0, 6);

        const btnBase = 'srv-filter-btn rounded-full border px-3 py-2 text-xs font-medium tracking-wide transition-all cursor-pointer sm:px-4';
        const btnActivo = 'bg-noir text-white border-noir shadow-sm';
        const btnInactivo = 'bg-white text-ink border-line hover:border-gold-dark';
        const botonesCat = [
            `<button type="button" class="${btnBase} ${catNorm === 'todos' ? btnActivo : btnInactivo}" data-cat="todos">Todos</button>`,
            ...categorias.map((c) =>
                `<button type="button" class="${btnBase} ${catNorm === normalizar(c) ? btnActivo : btnInactivo}" data-cat="${esc(c)}">${esc(c)}</button>`
            ),
        ].join('');

        const tarjetasHtml = filtrados.length
            ? filtrados.map((s) => {
                const esVal = Number(s.es_valoracion) === 1;
                const precioHtml = esVal
                    ? `<span class="block text-[10px] uppercase tracking-wider text-muted">Diagnóstico personalizado</span><span class="text-sm font-semibold text-gold-dark">Previa valoración</span>`
                    : `<span class="block text-[10px] uppercase tracking-wider text-muted">Inversión desde</span><span class="text-base font-bold text-noir">$${Number(s.precio).toLocaleString('es-MX')} <small class="text-xs font-normal text-muted">MXN</small></span>`;
                const msgWa = `Hola YADY ESTUDIO, me gustaría pedir informes y disponibilidad para el servicio de ${s.nombre}.`;
                const imgSrv = resolverImg(s.imagen_url || IMAGENES_SERVICIO_DEFAULT[s.clave] || 'img/salon.jpg');

                return `
                <article class="flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-sm transition-all hover:border-gold/60 hover:shadow-md">
                    <div class="relative aspect-[4/3] overflow-hidden bg-cream">
                        <img src="${esc(imgSrv)}" onerror="this.src='img/salon.jpg'" alt="${esc(s.nombre)}" loading="lazy" class="h-full w-full object-cover transition-transform duration-500 hover:scale-105">
                        <span class="absolute left-3 top-3 rounded-full bg-noir/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-light backdrop-blur-sm">${esc(s.categoria || 'Servicio')}</span>
                    </div>
                    <div class="flex flex-1 flex-col justify-between gap-5 p-4 sm:p-6">
                        <div class="min-w-0">
                            <h3 class="mb-2 break-words font-heading text-xl font-semibold text-noir">${esc(s.nombre)}</h3>
                            <p class="text-sm leading-relaxed text-muted">${esc(s.descripcion || 'Atención personalizada con productos profesionales de alta gama.')}</p>
                        </div>
                        <div class="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>${precioHtml}</div>
                            <div class="flex items-center gap-2">
                                <a href="contacto.html?servicio=${encodeURIComponent(s.clave)}#reservar" class="inline-flex flex-1 items-center justify-center rounded-sm bg-noir px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-gold-dark sm:flex-none">Agendar</a>
                                <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}" target="_blank" rel="noopener noreferrer" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-line text-emerald-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50" title="Consultar por WhatsApp" aria-label="Consultar ${esc(s.nombre)} por WhatsApp"><i class="fab fa-whatsapp text-base"></i></a>
                            </div>
                        </div>
                    </div>
                </article>`;
            }).join('')
            : `<div class="col-span-full rounded-lg border border-line bg-white py-12 text-center text-muted">No se encontraron servicios con ese criterio. Prueba con otra categoría.</div>`;

        contenedor.innerHTML = `
            <div class="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 lg:px-8">
                <div class="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div class="flex flex-wrap gap-2">${botonesCat}</div>
                    ${esVistaInicio ? '' : `
                        <div class="relative w-full xl:w-72 xl:shrink-0">
                            <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-muted"></i>
                            <input type="search" id="srv-buscar-input" placeholder="Buscar servicio..." value="${esc(busqueda)}" class="w-full rounded-full border border-line bg-white py-2.5 pl-9 pr-4 text-sm focus:border-gold focus:outline-none">
                        </div>`}
                </div>
                <div class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">${tarjetasHtml}</div>
            </div>`;

        contenedor.querySelectorAll('.srv-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                categoriaActual = btn.dataset.cat || 'todos';
                renderizar();
            });
        });

        const inputBusc = contenedor.querySelector('#srv-buscar-input');
        inputBusc?.addEventListener('input', (event) => {
            const pos = event.target.selectionStart;
            busqueda = event.target.value;
            renderizar();
            const nuevo = contenedor.querySelector('#srv-buscar-input');
            if (nuevo) {
                nuevo.focus();
                nuevo.setSelectionRange(pos, pos);
            }
        });
    };

    (async () => {
        contenedor.innerHTML = '<div class="py-12 text-center text-sm text-muted">Cargando catálogo de servicios...</div>';
        try {
            servicios = await obtenerServiciosActivos();
            renderizar();
        } catch (err) {
            contenedor.innerHTML = `<div class="mx-auto my-8 max-w-3xl rounded-lg border border-line bg-white p-6 text-center text-muted">No se pudo cargar el menú de servicios: ${esc(err?.message || 'Verifica la conexión y los permisos en Supabase.')}</div>`;
        }
    })();
}
