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

        if (esVistaInicio && catNorm === 'todos' && !term) {
            filtrados = filtrados.slice(0, 6);
        }

        const btnBase =
            'px-4 py-2 rounded-full text-xs font-medium tracking-wide border transition-all cursor-pointer';
        const btnActivo = 'bg-noir text-white border-noir shadow-sm';
        const btnInactivo = 'bg-white text-ink border-line hover:border-gold-dark';

        const botonesCat = [
            `<button type="button" class="srv-filter-btn ${btnBase} ${catNorm === 'todos' ? btnActivo : btnInactivo}" data-cat="todos">Todos</button>`,
            ...categorias.map(
                (c) =>
                    `<button type="button" class="srv-filter-btn ${btnBase} ${catNorm === normalizar(c) ? btnActivo : btnInactivo}" data-cat="${esc(c)}">${esc(c)}</button>`
            ),
        ].join('');

        const tarjetasHtml = filtrados.length
            ? filtrados
                  .map((s) => {
                      const esVal = Number(s.es_valoracion) === 1;
                      const precioHtml = esVal
                          ? `<span class="block text-[10px] uppercase tracking-wider text-muted">Diagnóstico personalizado</span>
                             <span class="text-sm font-semibold text-gold-dark">Previa valoración</span>`
                          : `<span class="block text-[10px] uppercase tracking-wider text-muted">Inversión desde</span>
                             <span class="text-base font-bold text-noir">$${Number(s.precio).toLocaleString('es-MX')} <small class="text-xs font-normal text-muted">MXN</small></span>`;

                      const msgWa = `Hola YADY ESTUDIO, me gustaría pedir informes y disponibilidad para el servicio de ${s.nombre}.`;
                      const imgSrv = resolverImg(
                          s.imagen_url || IMAGENES_SERVICIO_DEFAULT[s.clave] || 'img/salon.jpg'
                      );

                      return `
                      <article class="bg-white border border-line rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-gold/60 transition-all flex flex-col">
                          <div class="relative aspect-[4/3] overflow-hidden bg-cream">
                              <img src="${esc(imgSrv)}" onerror="this.src='img/salon.jpg'" alt="${esc(s.nombre)}" loading="lazy" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500">
                              <span class="absolute top-3 left-3 px-3 py-1 bg-noir/85 text-gold-light text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full backdrop-blur-sm">${esc(s.categoria || 'Servicio')}</span>
                          </div>
                          <div class="p-6 flex-1 flex flex-col justify-between gap-5">
                              <div>
                                  <h3 class="font-heading text-xl font-semibold text-noir mb-2">${esc(s.nombre)}</h3>
                                  <p class="text-sm text-muted leading-relaxed">${esc(
                                      s.descripcion || 'Atención personalizada con productos profesionales de alta gama.'
                                  )}</p>
                              </div>
                              <div class="pt-4 border-t border-line flex items-center justify-between gap-3">
                                  <div>${precioHtml}</div>
                                  <div class="flex items-center gap-2">
                                      <a href="contacto.html?servicio=${encodeURIComponent(s.clave)}#reservar" class="px-4 py-2 bg-noir text-white text-xs font-semibold uppercase tracking-[0.12em] rounded-sm hover:bg-gold-dark transition-colors">
                                          Agendar
                                      </a>
                                      <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}" target="_blank" rel="noopener noreferrer" class="w-9 h-9 rounded-sm border border-line flex items-center justify-center text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 transition-colors" title="Consultar por WhatsApp">
                                          <i class="fab fa-whatsapp text-base"></i>
                                      </a>
                                  </div>
                              </div>
                          </div>
                      </article>`;
                  })
                  .join('')
            : `<div class="col-span-full text-center py-12 text-muted bg-white border border-line rounded-lg">No se encontraron servicios con ese criterio. Prueba con otra categoría.</div>`;

        contenedor.innerHTML = `
            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
                    <div class="flex flex-wrap gap-2">${botonesCat}</div>
                    ${
                        esVistaInicio
                            ? ''
                            : `<div class="relative w-full md:w-72 shrink-0">
                                   <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-xs"></i>
                                   <input type="search" id="srv-buscar-input" placeholder="Buscar servicio..." value="${esc(busqueda)}" class="w-full pl-9 pr-4 py-2.5 bg-white border border-line rounded-full text-sm focus:outline-none focus:border-gold">
                               </div>`
                    }
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">${tarjetasHtml}</div>
            </div>
        `;

        contenedor.querySelectorAll('.srv-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                categoriaActual = btn.dataset.cat || 'todos';
                renderizar();
            });
        });

        const inputBusc = contenedor.querySelector('#srv-buscar-input');
        if (inputBusc) {
            inputBusc.addEventListener('input', (e) => {
                const pos = e.target.selectionStart;
                busqueda = e.target.value;
                renderizar();
                const nuevo = contenedor.querySelector('#srv-buscar-input');
                if (nuevo) {
                    nuevo.focus();
                    nuevo.setSelectionRange(pos, pos);
                }
            });
        }
    };

    (async () => {
        contenedor.innerHTML = `<div class="text-center py-12 text-muted text-sm">Cargando catálogo de servicios...</div>`;
        try {
            servicios = await obtenerServiciosActivos();
            renderizar();
        } catch (err) {
            contenedor.innerHTML = `<div class="max-w-3xl mx-auto my-8 p-6 text-center text-muted bg-white border border-line rounded-lg">No se pudo cargar el menú de servicios: ${esc(err?.message || 'Verifica la conexión y los permisos en Supabase.')}</div>`;
        }
    })();
}
