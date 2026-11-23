(() => {
    "use strict";

    const STORAGE_KEY = "yadi_boutique_carrito";
    const WHATSAPP_NUM = "527153050047";

    const productos = Array.from(document.querySelectorAll(".producto-card"));
    const filterBtns = Array.from(document.querySelectorAll(".b-filter-btn"));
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

    // 1. Persistencia del carrito en localStorage
    const cargarCarrito = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    let carrito = cargarCarrito();

    const guardarCarrito = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
        } catch {
            // Ignorar si el almacenamiento local está bloqueado
        }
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

    // 2. Filtrado y búsqueda del catálogo
    const normalizarTexto = (str) =>
        (str || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");

    const filtrarCatalogo = () => {
        const termino = normalizarTexto(textoBusqueda.trim());
        let visibles = 0;

        productos.forEach((card) => {
            const cat = card.dataset.category || "";
            const nombre = normalizarTexto(card.dataset.name);
            const marca = normalizarTexto(card.dataset.brand);
            const desc = normalizarTexto(card.querySelector("p")?.textContent);

            const coincideCat = categoriaActual === "todos" || cat === categoriaActual;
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

    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            categoriaActual = btn.dataset.filter || "todos";
            filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
            filtrarCatalogo();
        });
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
            b.classList.toggle("is-active", b.dataset.filter === "todos")
        );
        filtrarCatalogo();
    });

    // 3. Renderizado y operaciones de la bolsa de compras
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
                <img src="${item.img}" alt="${item.nombre}" class="cart-item-img">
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

        const existente = carrito.find((item) => item.id === id);
        if (existente) {
            existente.cantidad += 1;
        } else {
            carrito.push({ id, nombre, marca, precio, img, cantidad: 1 });
        }

        guardarCarrito();
        renderizarCarrito();
        mostrarToast(`"${nombre}" agregado a tu bolsa`);
    };

    productos.forEach((card) => {
        const btnAgregar = card.querySelector(".btn-agregar");
        btnAgregar?.addEventListener("click", () => agregarProducto(card));
    });

    cartItemsList?.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action]");
        if (!btn) return;

        const { action, id } = btn.dataset;
        const idx = carrito.findIndex((item) => item.id === id);
        if (idx === -1) return;

        if (action === "inc") {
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

    // 4. Apertura y cierre de la bolsa lateral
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

    // Arranque inicial
    renderizarCarrito();
})();