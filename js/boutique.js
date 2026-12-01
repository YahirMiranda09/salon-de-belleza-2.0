(() => {
    "use strict";

    const BASE_STORAGE_KEY = "yadi_boutique_carrito";
    const WHATSAPP_NUM = "527153050047";
    let storageKey = `${BASE_STORAGE_KEY}_guest`;

    const detectarUsuarioSesion = async () => {
        try {
            const res = await fetch("api/cliente.php?accion=resumen");
            if (res.ok) {
                const data = await res.json();
                if (data.ok && data.perfil?.id) {
                    storageKey = `${BASE_STORAGE_KEY}_${data.perfil.id}`;
                    return;
                }
            }
        } catch {}

        storageKey = `${BASE_STORAGE_KEY}_guest`;
    };

    const PLACEHOLDER_IMG =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">' +
            '<rect width="300" height="300" fill="#EAE5D9"/>' +
            '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
            'font-family="Georgia, serif" font-size="18" fill="#8C7A5B">YADY ESTUDIO</text></svg>'
        );

    let productos = Array.from(document.querySelectorAll(".producto-card"));
    const gridContainer = productos[0]?.parentElement || null;
    const templateCard = productos[0] ? productos[0].cloneNode(true) : null;

    let filterBtns = Array.from(document.querySelectorAll(".b-filter-btn"));
    const filterContainer = filterBtns[0]?.parentElement || null;
    const inputBuscar = document.getElementById("boutique-buscar");
    const vacioBox = document.getElementById("boutique-vacio");
    const btnLimpiarFiltros = document.getElementById("btn-limpiar-boutique");

    // Elementos de la bolsa lateral (Drawer)
    const cartDrawer = document.getElementById("cart-drawer");
    const cartBackdrop = document.getElementById("cart-backdrop");
    const btnAbrirCarrito = document.getElementById("btn-abrir-carrito");
    const btnAbrirCarritoHero = document.getElementById("btn-abrir-carrito-hero");
    const btnCerrarCarrito = document.getElementById("cart-close");
    const cartItemsList = document.getElementById("cart-items");
    const cartEmpty = document.getElementById("cart-empty");
    const cartFooter = document.getElementById("cart-footer");
    const cartSubtotal = document.getElementById("cart-subtotal");
    const cartWhatsApp = document.getElementById("cart-whatsapp");
    const cartClear = document.getElementById("cart-clear");
    const contadoresBadge = Array.from(document.querySelectorAll(".js-cart-count"));
    const toast = document.getElementById("boutique-toast");

    if (!productos.length) return;

    let categoriaActual = "todos";
    let textoBusqueda = "";
    let toastTimer = null;

    const normalizarTexto = (str) =>
        (str || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    // 1. Persistencia del carrito en localStorage por usuario
    const cargarCarrito = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(storageKey) || "[]");
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    let carrito = [];

    const guardarCarrito = () => {
        try {
            localStorage.setItem(storageKey, JSON.stringify(carrito));
        } catch {}
    };

    const formatearMXN = (valor) =>
        `$${Number(valor).toLocaleString("es-MX")} MXN`;

    const mostrarToast = (mensaje) => {
        if (!toast) return;
        toast.textContent = mensaje;
        toast.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("is-visible");
        }, 2400);
    };

    // 2. Sincronización en tiempo real con MySQL (api/catalogo.php)
    const ETIQUETAS_CATEGORIA = {
        shampoo: "Shampoo",
        tratamientos: "Tratamientos",
        estilizado: "Estilizado",
        color: "Color"
    };

    const construirTarjetaProducto = (prod) => {
        const card = templateCard.cloneNode(true);
        const stock = Number(prod.stock ?? 0);
        const imgUrl =
            prod.imagen_url && prod.imagen_url !== "img/logo2.png"
                ? prod.imagen_url
                : PLACEHOLDER_IMG;

        card.dataset.id = String(prod.id);
        card.dataset.category = prod.categoria || "shampoo";
        card.dataset.name = prod.nombre || "Producto";
        card.dataset.brand = prod.marca || "YADY ESTUDIO";
        card.dataset.price = String(prod.precio || 0);
        card.dataset.img = imgUrl;
        card.dataset.stock = String(stock);

        // 1. Imagen con respaldo
        const imgEl = card.querySelector("img");
        if (imgEl) {
            imgEl.src = imgUrl;
            imgEl.alt = prod.nombre || "Producto Boutique";
            imgEl.onerror = () => {
                imgEl.src = PLACEHOLDER_IMG;
            };
        }

        // 2. Título y descripción
        const tituloEl = card.querySelector("h3, h4");
        if (tituloEl) tituloEl.textContent = prod.nombre;

        const descEl = card.querySelector("p");
        if (descEl) descEl.textContent = prod.descripcion || "";

        // 3. Badge oscuro de marca
        const brandOriginal = (templateCard.dataset.brand || "").trim();
        const nodosHoja = Array.from(card.querySelectorAll("span, small, div, p, strong")).filter(
            (el) => el.children.length === 0
        );
        const marcaEl = nodosHoja.find(
            (el) => brandOriginal && el.textContent.trim() === brandOriginal
        );
        if (marcaEl) {
            marcaEl.textContent = prod.marca;
        }

        // 4. Línea dorada de categoría y presentación (soporta •, · o texto de categoría)
        const catOriginal = normalizarTexto(templateCard.dataset.category || "shampoo");
        const metaEl = Array.from(card.querySelectorAll("span, small, div, p, strong, h5, h6")).find(
            (el) =>
                el !== tituloEl &&
                el !== descEl &&
                el !== marcaEl &&
                !el.querySelector("h3, h4, p, button, img") &&
                (/[•·|]/.test(el.textContent) ||
                    (catOriginal && normalizarTexto(el.textContent).includes(catOriginal)))
        );

        if (metaEl) {
            const claveCat = (prod.categoria || "Producto").trim();
            const nombreCat = (ETIQUETAS_CATEGORIA[claveCat.toLowerCase()] || claveCat).toUpperCase();
            const pres = (prod.presentacion || "").trim().toUpperCase();
            metaEl.textContent = pres ? `${nombreCat} • ${pres}` : nombreCat;
        }

        // 5. Precio
        const candidatosPrecio = Array.from(card.querySelectorAll("span, div, p, strong")).filter(
            (el) => /\$\s*[\d,]+/.test(el.textContent)
        );
        const precioEl = candidatosPrecio[candidatosPrecio.length - 1];
        if (precioEl) {
            const precioFormateado = `$${Number(prod.precio).toLocaleString("es-MX")}`;
            precioEl.innerHTML = precioEl.innerHTML.replace(/\$\s*[\d,.]+/, precioFormateado);
        }

        // 6. Botón según existencias
        const btnAgregar = card.querySelector(".btn-agregar");
        if (btnAgregar) {
            if (stock <= 0) {
                btnAgregar.disabled = true;
                btnAgregar.textContent = "Agotado";
                btnAgregar.style.opacity = "0.55";
                btnAgregar.style.cursor = "not-allowed";
            } else {
                btnAgregar.disabled = false;
                btnAgregar.style.opacity = "";
                btnAgregar.style.cursor = "";
            }
        }

        return card;
    };
    
    const sincronizarBotonesCategorias = (productosBD) => {
        if (!filterContainer) return;

        const existentes = new Set(
            filterBtns.map((b) => normalizarTexto(b.dataset.filter || ""))
        );

        productosBD.forEach((prod) => {
            const catRaw = (prod.categoria || "").trim();
            const catNorm = normalizarTexto(catRaw);
            if (!catRaw || existentes.has(catNorm)) return;

            existentes.add(catNorm);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "b-filter-btn";
            btn.dataset.filter = catRaw;
            btn.textContent = catRaw.toUpperCase();
            filterContainer.appendChild(btn);
        });

        filterBtns = Array.from(filterContainer.querySelectorAll(".b-filter-btn"));
    };

    const cargarProductosDesdeBD = async () => {
        if (!gridContainer || !templateCard) return;

        try {
            const res = await fetch("api/catalogo.php");
            if (!res.ok) return;
            const data = await res.json();
            if (!data.ok || !Array.isArray(data.productos) || !data.productos.length) return;

            gridContainer.innerHTML = "";
            data.productos.forEach((prod) => {
                gridContainer.appendChild(construirTarjetaProducto(prod));
            });

            productos = Array.from(gridContainer.querySelectorAll(".producto-card"));
            sincronizarBotonesCategorias(data.productos);
        } catch {}
    };

    // 3. Filtrado y búsqueda del catálogo
    const filtrarCatalogo = () => {
        const termino = normalizarTexto(textoBusqueda);
        const filtroNorm = normalizarTexto(categoriaActual);
        let visibles = 0;

        productos.forEach((card) => {
            const cat = normalizarTexto(card.dataset.category || "");
            const nombre = normalizarTexto(card.dataset.name);
            const marca = normalizarTexto(card.dataset.brand);
            const desc = normalizarTexto(card.querySelector("p")?.textContent);

            const coincideCat = filtroNorm === "todos" || cat === filtroNorm;
            const coincideBusqueda =
                !termino ||
                nombre.includes(termino) ||
                marca.includes(termino) ||
                desc.includes(termino);

            const mostrar = coincideCat && coincideBusqueda;
            card.hidden = !mostrar;
            if (mostrar) visibles += 1;
        });

        if (vacioBox) {
            vacioBox.hidden = visibles > 0;
        }
    };

    filterContainer?.addEventListener("click", (e) => {
        const btn = e.target.closest(".b-filter-btn");
        if (!btn) return;
        categoriaActual = btn.dataset.filter || "todos";
        filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
        filtrarCatalogo();
    });

    inputBuscar?.addEventListener("input", (e) => {
        textoBusqueda = e.target.value;
        filtrarCatalogo();
    });

    btnLimpiarFiltros?.addEventListener("click", () => {
        categoriaActual = "todos";
        textoBusqueda = "";
        if (inputBuscar) inputBuscar.value = "";
        filterBtns.forEach((b) =>
            b.classList.toggle("is-active", normalizarTexto(b.dataset.filter) === "todos")
        );
        filtrarCatalogo();
    });

    // 4. Renderizado y operaciones de la bolsa de compras
    const construirUrlWhatsApp = (total) => {
        const lineas = carrito.map(
            (item) =>
                `• ${item.cantidad}x ${item.nombre} (${item.marca}) — $${(
                    item.precio * item.cantidad
                ).toLocaleString("es-MX")} MXN`
        );

        const mensaje = [
            "Hola YADY ESTUDIO, me gustaría apartar los siguientes productos de la Boutique:",
            "",
            ...lineas,
            "",
            `Subtotal estimado: ${formatearMXN(total)}`
        ].join("\n");

        return `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(mensaje)}`;
    };

    const renderizarCarrito = () => {
        const totalPiezas = carrito.reduce((acc, item) => acc + item.cantidad, 0);
        const subtotal = carrito.reduce(
            (acc, item) => acc + item.precio * item.cantidad,
            0
        );

        contadoresBadge.forEach((badge) => {
            badge.textContent = String(totalPiezas);
        });

        if (!cartItemsList) return;
        cartItemsList.innerHTML = "";

        if (carrito.length === 0) {
            if (cartEmpty) cartEmpty.hidden = false;
            if (cartFooter) cartFooter.hidden = true;
            return;
        }

        if (cartEmpty) cartEmpty.hidden = true;
        if (cartFooter) cartFooter.hidden = false;

        carrito.forEach((item) => {
            const li = document.createElement("li");
            li.className = "cart-item";
            li.innerHTML = `
                <img src="${item.img || PLACEHOLDER_IMG}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="${item.nombre}" class="cart-item-img">
                <div class="cart-item-info">
                    <h4>${item.nombre}</h4>
                    <span class="cart-item-price">${formatearMXN(item.precio)}</span>
                    <div class="cart-qty">
                        <button type="button" data-action="dec" data-id="${item.id}" aria-label="Disminuir cantidad">−</button>
                        <span>${item.cantidad}</span>
                        <button type="button" data-action="inc" data-id="${item.id}" aria-label="Aumentar cantidad">+</button>
                    </div>
                </div>
                <button type="button" class="cart-item-remove" data-action="remove" data-id="${item.id}" aria-label="Eliminar producto">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;
            cartItemsList.appendChild(li);
        });

        if (cartSubtotal) {
            cartSubtotal.textContent = formatearMXN(subtotal);
        }
        if (cartWhatsApp) {
            cartWhatsApp.href = construirUrlWhatsApp(subtotal);
        }
    };

    const agregarProducto = (card) => {
        const id = card.dataset.id;
        const nombre = card.dataset.name || "Producto";
        const marca = card.dataset.brand || "YADY ESTUDIO";
        const precio = Number(card.dataset.price) || 0;
        const img = card.dataset.img || card.querySelector("img")?.src || "";
        const maxStock = card.dataset.stock !== undefined ? Number(card.dataset.stock) : 99;

        if (maxStock <= 0) {
            mostrarToast(`"${nombre}" está agotado por el momento`);
            return;
        }

        const existente = carrito.find((item) => item.id === id);
        if (existente) {
            if (existente.cantidad >= maxStock) {
                mostrarToast(`Solo hay ${maxStock} unidades disponibles`);
                return;
            }
            existente.cantidad += 1;
            existente.maxStock = maxStock;
        } else {
            carrito.push({ id, nombre, marca, precio, img, cantidad: 1, maxStock });
        }

        guardarCarrito();
        renderizarCarrito();
        mostrarToast(`"${nombre}" agregado a tu bolsa`);
    };

    gridContainer?.addEventListener("click", (e) => {
        const btnAgregar = e.target.closest(".btn-agregar");
        if (!btnAgregar || btnAgregar.disabled) return;
        const card = btnAgregar.closest(".producto-card");
        if (card) agregarProducto(card);
    });

    cartItemsList?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const { action, id } = btn.dataset;
        const idx = carrito.findIndex((item) => item.id === id);
        if (idx === -1) return;

        if (action === "inc") {
            const limite = carrito[idx].maxStock ?? 99;
            if (carrito[idx].cantidad >= limite) {
                mostrarToast(`Stock máximo disponible: ${limite} piezas`);
                return;
            }
            carrito[idx].cantidad += 1;
        } else if (action === "dec") {
            carrito[idx].cantidad -= 1;
            if (carrito[idx].cantidad <= 0) carrito.splice(idx, 1);
        } else if (action === "remove") {
            carrito.splice(idx, 1);
        }

        guardarCarrito();
        renderizarCarrito();
    });

    cartClear?.addEventListener("click", () => {
        carrito = [];
        guardarCarrito();
        renderizarCarrito();
    });

    // 5. Apertura y cierre de la bolsa lateral
    const abrirCarrito = () => {
        if (!cartDrawer || !cartBackdrop) return;
        cartBackdrop.hidden = false;
        cartDrawer.hidden = false;
        document.body.style.overflow = "hidden";
        btnCerrarCarrito?.focus();
    };

    const cerrarCarrito = () => {
        if (!cartDrawer || !cartBackdrop) return;
        cartBackdrop.hidden = true;
        cartDrawer.hidden = true;
        document.body.style.overflow = "";
    };

    btnAbrirCarrito?.addEventListener("click", abrirCarrito);
    btnAbrirCarritoHero?.addEventListener("click", abrirCarrito);
    btnCerrarCarrito?.addEventListener("click", cerrarCarrito);
    cartBackdrop?.addEventListener("click", cerrarCarrito);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && cartDrawer && !cartDrawer.hidden) {
            cerrarCarrito();
        }
    });

    // Arranque inicial: detecta usuario, sincroniza con MySQL y renderiza
    (async () => {
        await detectarUsuarioSesion();
        carrito = cargarCarrito();
        await cargarProductosDesdeBD();
        filtrarCatalogo();
        renderizarCarrito();
    })();
})();