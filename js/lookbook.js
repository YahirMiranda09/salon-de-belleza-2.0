import {
    supabase,
    WHATSAPP_NUM,
    esc,
    normalizar,
    resolverImg,
    mostrarToast,
    obtenerSesionYPerfil,
} from './supabase.js';

const contenedor = document.getElementById('lookbook-dinamico');
if (contenedor) {
    const BASE_FAVS_KEY = 'yadi_lookbook_favoritos';
    let favsStorageKey = `${BASE_FAVS_KEY}_guest`;
    let estilos = [];
    let filtrados = [];
    let favoritos = [];
    let categoriaActual = 'todos';
    let modalIdx = 0;

    const leerFavoritos = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(favsStorageKey) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    const guardarFavoritos = () => {
        try {
            localStorage.setItem(favsStorageKey, JSON.stringify(favoritos));
        } catch {}
    };

    const esFavorito = (id) => favoritos.some((f) => String(f.id) === String(id));

    const toggleFavorito = (item) => {
        const idx = favoritos.findIndex((f) => String(f.id) === String(item.id));
        if (idx >= 0) {
            favoritos.splice(idx, 1);
            mostrarToast('lookbook-toast', `"${item.titulo}" eliminado de tus favoritos`);
        } else {
            favoritos.push({
                id: String(item.id),
                titulo: item.titulo,
                categoria: item.categoria || 'Lookbook',
                servicio: item.servicio_clave || 'corte-dama',
                img: item.imagen_url || 'img/salon.jpg',
            });
            mostrarToast('lookbook-toast', `"${item.titulo}" guardado en tus looks favoritos`);
        }
        guardarFavoritos();
        renderizar();
        if (!document.getElementById('lb-lightbox')?.hidden && filtrados[modalIdx]) {
            actualizarModal(modalIdx);
        }
    };

    const construirUrlCita = (item) => {
        const params = new URLSearchParams();
        if (item.servicio_clave) params.set('servicio', item.servicio_clave);
        params.set('estilo', item.titulo);
        return `contacto.html?${params.toString()}#reservar`;
    };

    const actualizarModal = (idx) => {
        const item = filtrados[idx];
        if (!item) return;
        modalIdx = idx;

        document.getElementById('lb-modal-img').src = resolverImg(item.imagen_url);
        document.getElementById('lb-modal-cat').textContent = item.categoria || 'Lookbook';
        document.getElementById('lb-modal-titulo').textContent = item.titulo;
        document.getElementById('lb-modal-desc').textContent =
            item.descripcion || 'Diseño personalizado realizado por nuestros especialistas en YADY ESTUDIO.';
        document.getElementById('lb-modal-cta').href = construirUrlCita(item);
        document.getElementById('lb-modal-counter').textContent = `${idx + 1} / ${filtrados.length}`;

        const msgWa = `Hola YADY ESTUDIO, vi el estilo "${item.titulo}" en su Lookbook y me gustaría agendar una cita.`;
        document.getElementById('lb-modal-wa').href = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}`;

        const favBtn = document.getElementById('lb-modal-fav');
        const fav = esFavorito(item.id);
        favBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
        favBtn.innerHTML = fav
            ? '<i class="fa-solid fa-heart text-rose-500"></i> <span>Guardado</span>'
            : '<i class="fa-regular fa-heart"></i> <span>Guardar</span>';
    };

    const abrirLightbox = (id) => {
        const idx = filtrados.findIndex((x) => Number(x.id) === Number(id));
        if (idx === -1) return;
        actualizarModal(idx);
        document.getElementById('lb-lightbox').hidden = false;
        document.body.style.overflow = 'hidden';
    };

    const cerrarLightbox = () => {
        document.getElementById('lb-lightbox').hidden = true;
        document.body.style.overflow = '';
    };

    const renderizar = () => {
        const categorias = Array.from(
            new Set(estilos.map((e) => (e.categoria || 'Estilos').trim()).filter(Boolean))
        );
        const catNorm = normalizar(categoriaActual);

        filtrados = estilos.filter((e) => {
            if (catNorm === 'todos') return true;
            if (catNorm === 'guardados') return esFavorito(e.id);
            return normalizar(e.categoria) === catNorm;
        });

        const btnBase = 'px-3 sm:px-4 py-2 rounded-full text-xs font-medium tracking-wide border transition-all cursor-pointer';
        const btnAct = 'bg-noir text-white border-noir shadow-sm';
        const btnInact = 'bg-white text-ink border-line hover:border-gold-dark';

        const filtrosHtml = [
            `<button type="button" class="lb-filter-btn ${btnBase} ${catNorm === 'todos' ? btnAct : btnInact}" data-cat="todos">Todos los estilos</button>`,
            ...categorias.map(
                (c) =>
                    `<button type="button" class="lb-filter-btn ${btnBase} ${catNorm === normalizar(c) ? btnAct : btnInact}" data-cat="${esc(c)}">${esc(c)}</button>`
            ),
            `<button type="button" class="lb-filter-btn ${btnBase} ${catNorm === 'guardados' ? btnAct : btnInact}" data-cat="guardados"><i class="fa-regular fa-heart mr-1"></i> Guardados (${favoritos.length})</button>`,
        ].join('');

        const cardsHtml = filtrados.length
            ? filtrados
                  .map((item) => {
                      const img = resolverImg(item.imagen_url);
                      const msgWa = `Hola YADY ESTUDIO, vi el estilo "${item.titulo}" en su Lookbook y me gustaría agendar una cita.`;
                      const fav = esFavorito(item.id);
                      return `
                      <article class="bg-white border border-line rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-gold/60 transition-all flex flex-col">
                          <div class="relative aspect-[4/5] overflow-hidden bg-cream cursor-zoom-in js-zoom-look" data-id="${item.id}" title="Ampliar fotografía">
                              <img src="${esc(img)}" onerror="this.src='img/salon.jpg'" alt="${esc(item.titulo)}" loading="lazy" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500">
                              <span class="absolute top-3 left-3 px-3 py-1 bg-noir/85 text-gold-light text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full">${esc(item.categoria || 'Estilo')}</span>
                              <button type="button" class="js-fav-look absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow hover:scale-110 transition-transform" data-id="${item.id}" aria-pressed="${fav}" title="Guardar en favoritos">
                                  <i class="${fav ? 'fa-solid fa-heart text-rose-500' : 'fa-regular fa-heart text-noir'}"></i>
                              </button>
                          </div>
                          <div class="p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                              <div>
                                  <h3 class="font-heading text-xl font-semibold text-noir mb-2">${esc(item.titulo)}</h3>
                                  <p class="text-sm text-muted leading-relaxed mb-3">${esc(
                                      item.descripcion || 'Trabajo realizado en YADY ESTUDIO con productos de alta gama.'
                                  )}</p>
                                  ${
                                      item.servicio_nombre
                                          ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream border border-line text-xs text-gold-dark font-medium"><i class="fa-solid fa-scissors text-[10px]"></i> ${esc(item.servicio_nombre)}</span>`
                                          : ''
                                  }
                              </div>
                              <div class="pt-4 border-t border-line flex items-center gap-2">
                                  <a href="${esc(construirUrlCita(item))}" class="min-w-0 flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 sm:px-4 bg-noir text-white text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] rounded-sm hover:bg-gold-dark transition-colors">
                                      <i class="fa-regular fa-calendar-check"></i> Quiero este estilo
                                  </a>
                                  <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}" target="_blank" rel="noopener noreferrer" class="w-10 h-10 rounded-sm border border-line flex items-center justify-center text-emerald-700 hover:bg-emerald-50 transition-colors" title="Preguntar por WhatsApp">
                                      <i class="fab fa-whatsapp text-base"></i>
                                  </a>
                              </div>
                          </div>
                      </article>`;
                  })
                  .join('')
            : `<p class="col-span-full text-center py-12 text-muted bg-white border border-line rounded-lg">No hay estilos disponibles en esta categoría por el momento.</p>`;

        contenedor.innerHTML = `
            <div class="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 lg:px-8 sm:py-8">
                <div class="mb-8 flex flex-wrap justify-center gap-2 sm:mb-10">${filtrosHtml}</div>
                <div class="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">${cardsHtml}</div>
            </div>
        `;

        contenedor.querySelectorAll('.lb-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                categoriaActual = btn.dataset.cat || 'todos';
                renderizar();
            });
        });

        contenedor.querySelectorAll('.js-fav-look').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const item = estilos.find((x) => Number(x.id) === Number(btn.dataset.id));
                if (item) toggleFavorito(item);
            });
        });

        contenedor.querySelectorAll('.js-zoom-look').forEach((box) => {
            box.addEventListener('click', () => abrirLightbox(box.dataset.id));
        });
    };

    document.getElementById('lb-lightbox-close')?.addEventListener('click', cerrarLightbox);
    document.getElementById('lb-lightbox')?.addEventListener('click', (e) => {
        if (e.target.id === 'lb-lightbox') cerrarLightbox();
    });
    document.getElementById('lb-modal-prev')?.addEventListener('click', () => {
        if (filtrados.length) actualizarModal((modalIdx - 1 + filtrados.length) % filtrados.length);
    });
    document.getElementById('lb-modal-next')?.addEventListener('click', () => {
        if (filtrados.length) actualizarModal((modalIdx + 1) % filtrados.length);
    });
    document.getElementById('lb-modal-fav')?.addEventListener('click', () => {
        if (filtrados[modalIdx]) toggleFavorito(filtrados[modalIdx]);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('lb-lightbox')?.hidden) cerrarLightbox();
    });

    (async () => {
        contenedor.innerHTML = `<div class="text-center py-12 text-muted text-sm">Cargando estilos del Lookbook...</div>`;
        try {
            const auth = await obtenerSesionYPerfil();
            if (auth?.perfil?.id) favsStorageKey = `${BASE_FAVS_KEY}_${auth.perfil.id}`;
            favoritos = leerFavoritos();

            const [{ data: lookData, error: lookErr }, { data: srvData }] = await Promise.all([
                supabase.from('lookbook').select('*').eq('activo', 1).order('id', { ascending: false }),
                supabase.from('servicios').select('clave, nombre').eq('activo', 1),
            ]);
            if (lookErr) throw lookErr;

            const mapaServ = new Map((srvData || []).map((s) => [s.clave, s.nombre]));
            estilos = (lookData || []).map((item) => ({
                ...item,
                servicio_nombre: mapaServ.get(item.servicio_clave) || '',
            }));
            renderizar();
        } catch (err) {
            contenedor.innerHTML = `<p class="max-w-3xl mx-auto my-8 p-6 text-center text-muted bg-white border border-line rounded-lg">${esc(err.message || 'No se pudo cargar el Lookbook.')}</p>`;
        }
    })();
}
