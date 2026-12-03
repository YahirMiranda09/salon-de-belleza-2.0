import {
    supabase,
    WHATSAPP_NUM,
    PLACEHOLDER_IMG,
    esc,
    normalizar,
    formatoMXN,
    resolverImg,
    mostrarToast,
    obtenerSesionYPerfil,
} from './supabase.js';

const gridContainer = document.getElementById('productos-grid');
if (gridContainer) {
    const BASE_STORAGE_KEY = 'yadi_boutique_carrito';
    let storageKey = `${BASE_STORAGE_KEY}_guest`;

    const ETIQUETAS_CATEGORIA = {
        shampoo: 'Shampoo y limpieza',
        tratamientos: 'Mascarillas y ampolletas',
        estilizado: 'Sérums y termoprotectores',
        color: 'Mantenimiento de color',
    };

    let productosBD = [];
    let carrito = [];
    let categoriaActual = 'todos';
    let textoBusqueda = '';

    const filterContainer = document.getElementById('boutique-filtros');
    const inputBuscar = document.getElementById('boutique-buscar');
    const vacioBox = document.getElementById('boutique-vacio');
    const cartDrawer = document.getElementById('cart-drawer');
    const cartBackdrop = document.getElementById('cart-backdrop');
    const cartItemsList = document.getElementById('cart-items');
    const cartEmpty = document.getElementById('cart-empty');
    const cartFooter = document.getElementById('cart-footer');
    const cartSubtotal = document.getElementById('cart-subtotal');
    const cartWhatsApp = document.getElementById('cart-whatsapp');
    const contadoresBadge = Array.from(document.querySelectorAll('.js-cart-count'));

    const cargarCarrito = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    const guardarCarrito = () => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(carrito));
        } catch {}
    };

    const renderizarFiltros = () => {
        if (!filterContainer) return;
        const catsUnicas = Array.from(
            new Set([
                ...Object.keys(ETIQUETAS_CATEGORIA),
                ...productosBD.map((p) => (p.categoria || '').trim()).filter(Boolean),
            ])
        );
        const catNorm = normalizar(categoriaActual);
        const btnBase = 'b-filter-btn px-3 sm:px-4 py-2 rounded-full text-xs font-medium tracking-wide border transition-all cursor-pointer';
        const btnAct = 'bg-noir text-white border-noir';
        const btnInact = 'bg-white text-ink border-line hover:border-gold-dark';

        filterContainer.innerHTML = [
            `<button type="button" class="${btnBase} ${catNorm === 'todos' ? btnAct : btnInact}" data-filter="todos">Todos</button>`,
            ...catsUnicas.map(
                (c) =>
                    `<button type="button" class="${btnBase} ${catNorm === normalizar(c) ? btnAct : btnInact}" data-filter="${esc(c)}">${esc(
                        ETIQUETAS_CATEGORIA[c.toLowerCase()] || c
                    )}</button>`
            ),
        ].join('');
    };

    const renderizarProductos = () => {
        const termino = normalizar(textoBusqueda);
        const filtroNorm = normalizar(categoriaActual);

        const filtrados = productosBD.filter((p) => {
            const okCat = filtroNorm === 'todos' || normalizar(p.categoria) === filtroNorm;
            const okTxt =
                !termino ||
                normalizar(p.nombre).includes(termino) ||
                normalizar(p.marca).includes(termino) ||
                normalizar(p.descripcion).includes(termino);
            return okCat && okTxt;
        });

        if (vacioBox) vacioBox.hidden = filtrados.length > 0;

        gridContainer.innerHTML = filtrados
            .map((prod) => {
                const stock = Number(prod.stock ?? 0);
                const imgUrl =
                    prod.imagen_url && prod.imagen_url !== 'img/logo2.png' && prod.imagen_url !== 'img/logo2.jpg'
                        ? resolverImg(prod.imagen_url, '', PLACEHOLDER_IMG)
                        : PLACEHOLDER_IMG;
                const nombreCat = (ETIQUETAS_CATEGORIA[normalizar(prod.categoria)] || prod.categoria || 'Producto').toUpperCase();
                const pres = (prod.presentacion || '').trim().toUpperCase();
                const meta = pres ? `${nombreCat} • ${pres}` : nombreCat;

                return `
                <article class="bg-white border border-line rounded-lg overflow-hidden shadow-sm hover:shadow-md hover:border-gold/60 transition-all flex flex-col">
                    <div class="relative aspect-square overflow-hidden bg-cream">
                        <span class="absolute top-3 left-3 z-10 px-3 py-1 bg-noir/85 text-gold-light text-[10px] font-semibold uppercase tracking-[0.14em] rounded-full">${esc(prod.marca)}</span>
                        <img src="${esc(imgUrl)}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="${esc(prod.nombre)}" loading="lazy" class="w-full h-full object-cover hover:scale-105 transition-transform duration-500">
                    </div>
                    <div class="min-w-0 p-4 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                        <div>
                            <span class="block text-[11px] font-semibold tracking-[0.12em] text-gold-dark uppercase mb-1.5">${esc(meta)}</span>
                            <h4 class="font-heading text-lg font-semibold text-noir mb-2">${esc(prod.nombre)}</h4>
                            <p class="text-sm text-muted leading-relaxed">${esc(prod.descripcion || '')}</p>
                        </div>
                        <div class="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                            <span class="text-lg font-bold text-noir">$${Number(prod.precio).toLocaleString('es-MX')} <small class="text-xs font-normal text-muted">MXN</small></span>
                            <button type="button" data-id="${prod.id}" ${stock <= 0 ? 'disabled' : ''} class="btn-agregar px-4 py-2 rounded-sm text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                                stock <= 0
                                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                    : 'bg-noir text-white hover:bg-gold-dark cursor-pointer'
                            }">
                                ${stock <= 0 ? 'Agotado' : '<i class="fa-solid fa-plus mr-1"></i> Agregar'}
                            </button>
                        </div>
                    </div>
                </article>`;
            })
            .join('');
    };

    const renderizarCarrito = () => {
        const totalPiezas = carrito.reduce((acc, item) => acc + item.cantidad, 0);
        const subtotal = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

        contadoresBadge.forEach((b) => (b.textContent = String(totalPiezas)));
        if (!cartItemsList) return;
        cartItemsList.innerHTML = '';

        if (carrito.length === 0) {
            if (cartEmpty) cartEmpty.hidden = false;
            if (cartFooter) cartFooter.hidden = true;
            return;
        }

        if (cartEmpty) cartEmpty.hidden = true;
        if (cartFooter) cartFooter.hidden = false;

        cartItemsList.innerHTML = carrito
            .map(
                (item) => `
            <li class="flex min-w-0 items-center gap-2 sm:gap-3 p-3 bg-alabaster border border-line rounded-md">
                <img src="${esc(item.img || PLACEHOLDER_IMG)}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="${esc(item.nombre)}" class="w-16 h-16 rounded object-cover border border-line shrink-0">
                <div class="flex-1 min-w-0">
                    <h4 class="text-sm font-semibold text-noir truncate">${esc(item.nombre)}</h4>
                    <span class="block text-xs text-gold-dark font-semibold mb-1.5">${formatoMXN(item.precio)}</span>
                    <div class="inline-flex items-center border border-line bg-white rounded">
                        <button type="button" data-action="dec" data-id="${item.id}" class="w-7 h-7 text-sm hover:bg-cream" aria-label="Disminuir cantidad">−</button>
                        <span class="px-3 text-xs font-semibold">${item.cantidad}</span>
                        <button type="button" data-action="inc" data-id="${item.id}" class="w-7 h-7 text-sm hover:bg-cream" aria-label="Aumentar cantidad">+</button>
                    </div>
                </div>
                <button type="button" data-action="remove" data-id="${item.id}" class="p-2 text-muted hover:text-red-600 transition-colors" aria-label="Eliminar producto">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </li>`
            )
            .join('');

        if (cartSubtotal) cartSubtotal.textContent = formatoMXN(subtotal);
        if (cartWhatsApp) {
            const lineas = carrito.map(
                (i) => `• ${i.cantidad}x ${i.nombre} (${i.marca}) — $${(i.precio * i.cantidad).toLocaleString('es-MX')} MXN`
            );
            const msg = [
                'Hola YADY ESTUDIO, me gustaría apartar los siguientes productos de la Boutique:',
                '',
                ...lineas,
                '',
                `Subtotal estimado: ${formatoMXN(subtotal)}`,
            ].join('\n');
            cartWhatsApp.href = `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msg)}`;
        }
    };

    const agregarProducto = (id) => {
        const prod = productosBD.find((p) => String(p.id) === String(id));
        if (!prod) return;
        const maxStock = Number(prod.stock ?? 0);
        if (maxStock <= 0) {
            mostrarToast('boutique-toast', `"${prod.nombre}" está agotado por el momento`);
            return;
        }

        const existente = carrito.find((item) => String(item.id) === String(id));
        if (existente) {
            if (existente.cantidad >= maxStock) {
                mostrarToast('boutique-toast', `Solo hay ${maxStock} unidades disponibles`);
                return;
            }
            existente.cantidad += 1;
            existente.maxStock = maxStock;
        } else {
            const img =
                prod.imagen_url && prod.imagen_url !== 'img/logo2.png' && prod.imagen_url !== 'img/logo2.jpg'
                    ? resolverImg(prod.imagen_url, '', PLACEHOLDER_IMG)
                    : PLACEHOLDER_IMG;
            carrito.push({
                id: String(prod.id),
                nombre: prod.nombre,
                marca: prod.marca,
                precio: Number(prod.precio),
                img,
                cantidad: 1,
                maxStock,
            });
        }
        guardarCarrito();
        renderizarCarrito();
        mostrarToast('boutique-toast', `"${prod.nombre}" agregado a tu bolsa`);
    };

    const abrirCarrito = () => {
        if (!cartDrawer || !cartBackdrop) return;
        cartBackdrop.hidden = false;
        cartDrawer.hidden = false;
        document.body.style.overflow = 'hidden';
    };

    const cerrarCarrito = () => {
        if (!cartDrawer || !cartBackdrop) return;
        cartBackdrop.hidden = true;
        cartDrawer.hidden = true;
        document.body.style.overflow = '';
    };

    filterContainer?.addEventListener('click', (e) => {
        const btn = e.target.closest('.b-filter-btn');
        if (!btn) return;
        categoriaActual = btn.dataset.filter || 'todos';
        renderizarFiltros();
        renderizarProductos();
    });

    inputBuscar?.addEventListener('input', (e) => {
        textoBusqueda = e.target.value;
        renderizarProductos();
    });

    document.getElementById('btn-limpiar-boutique')?.addEventListener('click', () => {
        categoriaActual = 'todos';
        textoBusqueda = '';
        if (inputBuscar) inputBuscar.value = '';
        renderizarFiltros();
        renderizarProductos();
    });

    gridContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-agregar');
        if (btn && !btn.disabled) agregarProducto(btn.dataset.id);
    });

    cartItemsList?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const { action, id } = btn.dataset;
        const idx = carrito.findIndex((i) => String(i.id) === String(id));
        if (idx === -1) return;

        if (action === 'inc') {
            const lim = carrito[idx].maxStock ?? 99;
            if (carrito[idx].cantidad >= lim) {
                mostrarToast('boutique-toast', `Stock máximo disponible: ${lim} piezas`);
                return;
            }
            carrito[idx].cantidad += 1;
        } else if (action === 'dec') {
            carrito[idx].cantidad -= 1;
            if (carrito[idx].cantidad <= 0) carrito.splice(idx, 1);
        } else if (action === 'remove') {
            carrito.splice(idx, 1);
        }
        guardarCarrito();
        renderizarCarrito();
    });

    document.getElementById('cart-clear')?.addEventListener('click', () => {
        carrito = [];
        guardarCarrito();
        renderizarCarrito();
    });

    document.getElementById('btn-abrir-carrito')?.addEventListener('click', abrirCarrito);
    document.getElementById('btn-abrir-carrito-hero')?.addEventListener('click', abrirCarrito);
    document.getElementById('cart-close')?.addEventListener('click', cerrarCarrito);
    cartBackdrop?.addEventListener('click', cerrarCarrito);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && cartDrawer && !cartDrawer.hidden) cerrarCarrito();
    });

    (async () => {
        gridContainer.innerHTML = `<div class="col-span-full text-center py-12 text-muted text-sm">Cargando productos de la boutique...</div>`;
        try {
            const auth = await obtenerSesionYPerfil();
            if (auth?.perfil?.id) storageKey = `${BASE_STORAGE_KEY}_${auth.perfil.id}`;
            carrito = cargarCarrito();

            const { data, error } = await supabase
                .from('productos')
                .select('*')
                .eq('activo', 1)
                .order('id', { ascending: false });
            if (error) throw error;

            productosBD = data || [];
            renderizarFiltros();
            renderizarProductos();
            renderizarCarrito();
        } catch (err) {
            gridContainer.innerHTML = `<div class="col-span-full text-center py-12 text-muted bg-white border border-line rounded-lg">No se pudieron cargar los productos: ${esc(err?.message || 'Error de conexión con Supabase.')}</div>`;
        }
    })();
}
