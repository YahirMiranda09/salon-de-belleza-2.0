(() => {
    "use strict";

    const STORAGE_KEY = "yadi_lookbook_favoritos";
    const WHATSAPP_NUM = "527153050047";

    const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
    const indicator = document.querySelector(".filter-indicator");
    const looks = Array.from(document.querySelectorAll(".look"));
    const estadoLive = document.getElementById("lookbook-estado");
    const vacioBox = document.getElementById("lookbook-vacio");
    const vacioTexto = document.getElementById("lookbook-vacio-texto");
    const btnResetFilter = document.getElementById("btnResetFilter");

    // Elementos del Lightbox
    const modal = document.getElementById("lookModal");
    const modalClose = document.getElementById("modalClose");
    const modalImage = document.getElementById("modalImage");
    const modalCategory = document.getElementById("modalCategory");
    const modalTitle = document.getElementById("modalTitle");
    const modalDescription = document.getElementById("modalDescription");
    const modalWhatsApp = document.getElementById("modalWhatsApp");
    const modalFav = document.getElementById("modalFav");
    const modalPrev = document.getElementById("modalPrev");
    const modalNext = document.getElementById("modalNext");
    const modalCounter = document.getElementById("modalCounter");

    if (!looks.length) return;

    let filtroActual = "todos";
    let indiceModal = -1;
    let ultimoDisparador = null;

    // Cargar favoritos guardados
    const cargarFavoritos = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            return new Set(Array.isArray(raw) ? raw : []);
        } catch {
            return new Set();
        }
    };

    const favoritos = cargarFavoritos();

    const guardarFavoritos = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...favoritos]));
        } catch {
            // Ignorar si el almacenamiento está bloqueado
        }
    };

    const crearUrlWhatsApp = (titulo) => {
        const mensaje = `Hola, me interesa cotizar el look "${titulo}" del lookbook de YADY ESTUDIO.`;
        return `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(mensaje)}`;
    };

    // Sincronizar botones de favorito en cada tarjeta
    const actualizarUIContadorFavoritos = () => {
        looks.forEach((look) => {
            const id = look.dataset.id;
            const activo = favoritos.has(id);
            const btn = look.querySelector(".look-fav");
            const icon = btn?.querySelector("i");

            look.classList.toggle("is-favorite", activo);
            if (btn) {
                btn.classList.toggle("is-saved", activo);
                btn.setAttribute("aria-pressed", String(activo));
            }
            if (icon) {
                icon.classList.toggle("fa-solid", activo);
                icon.classList.toggle("fa-regular", !activo);
            }
        });
    };

    const alternarFavorito = (id) => {
        if (!id) return;
        if (favoritos.has(id)) {
            favoritos.delete(id);
        } else {
            favoritos.add(id);
        }
        guardarFavoritos();
        actualizarUIContadorFavoritos();

        if (modal && !modal.hidden) {
            sincronizarBotonFavModal(id);
        }

        if (filtroActual === "favoritos") {
            aplicarFiltro("favoritos");
        }
    };

    // Mover indicador deslizante del dock de filtros
    const moverIndicador = (btn) => {
        if (!indicator || !btn) return;
        indicator.style.width = `${btn.offsetWidth}px`;
        indicator.style.transform = `translateX(${btn.offsetLeft}px)`;
    };

    // Filtrar tarjetas de la galería
    const aplicarFiltro = (categoria) => {
        filtroActual = categoria;

        filterBtns.forEach((btn) => {
            const esActivo = btn.dataset.filter === categoria;
            btn.classList.toggle("is-active", esActivo);
            btn.setAttribute("aria-pressed", String(esActivo));
            if (esActivo) moverIndicador(btn);
        });

        let visibles = 0;
        looks.forEach((look) => {
            const catLook = look.dataset.category;
            const esFav = favoritos.has(look.dataset.id);
            const coincide =
                categoria === "todos" ||
                (categoria === "favoritos" ? esFav : catLook === categoria);

            look.hidden = !coincide;
            look.classList.toggle("is-hidden", !coincide);
            if (coincide) visibles += 1;
        });

        if (vacioBox) {
            const sinResultados = visibles === 0;
            vacioBox.hidden = !sinResultados;
            if (sinResultados && vacioTexto) {
                vacioTexto.textContent =
                    categoria === "favoritos"
                        ? "Aún no has guardado looks en tus favoritos. Toca el corazón en cualquier estilo para guardarlo aquí."
                        : "No hay estilos disponibles en esta categoría por el momento.";
            }
        }

        if (estadoLive) {
            estadoLive.textContent = `Mostrando ${visibles} ${visibles === 1 ? "estilo" : "estilos"}.`;
        }
    };

    // Lightbox Editorial
    const obtenerVisibles = () => looks.filter((look) => !look.hidden);

    const sincronizarBotonFavModal = (id) => {
        if (!modalFav) return;
        const activo = favoritos.has(id);
        const icon = modalFav.querySelector("i");
        const texto = modalFav.querySelector("span");

        modalFav.classList.toggle("is-saved", activo);
        modalFav.setAttribute("aria-pressed", String(activo));
        if (icon) {
            icon.classList.toggle("fa-solid", activo);
            icon.classList.toggle("fa-regular", !activo);
        }
        if (texto) {
            texto.textContent = activo ? "Guardado" : "Guardar";
        }
    };

    const renderizarModal = () => {
        const visibles = obtenerVisibles();
        if (!visibles.length || indiceModal < 0 || indiceModal >= visibles.length) return;

        const look = visibles[indiceModal];
        const img = look.querySelector(".look-media img");
        const badge = look.querySelector(".look-badge");
        const titulo = look.dataset.title || look.querySelector("h4")?.textContent || "";
        const detalle = look.dataset.detail || look.querySelector("p")?.textContent || "";

        if (modalImage && img) {
            modalImage.src = img.src;
            modalImage.alt = img.alt || titulo;
        }
        if (modalCategory) {
            modalCategory.textContent = badge ? badge.textContent : look.dataset.category || "";
        }
        if (modalTitle) {
            modalTitle.textContent = titulo;
        }
        if (modalDescription) {
            modalDescription.textContent = detalle;
        }
        if (modalWhatsApp) {
            modalWhatsApp.href = crearUrlWhatsApp(titulo);
        }
        if (modalCounter) {
            modalCounter.textContent = `${indiceModal + 1} / ${visibles.length}`;
        }

        sincronizarBotonFavModal(look.dataset.id);
    };

    const abrirModal = (lookEl, disparador = null) => {
        if (!modal) return;
        const visibles = obtenerVisibles();
        indiceModal = visibles.indexOf(lookEl);
        if (indiceModal === -1) return;

        ultimoDisparador = disparador || document.activeElement;
        renderizarModal();
        modal.hidden = false;
        document.body.style.overflow = "hidden";
        modalClose?.focus();
    };

    const cerrarModal = () => {
        if (!modal || modal.hidden) return;
        modal.hidden = true;
        document.body.style.overflow = "";
        indiceModal = -1;
        if (ultimoDisparador && typeof ultimoDisparador.focus === "function") {
            ultimoDisparador.focus();
        }
    };

    const navegarModal = (delta) => {
        const visibles = obtenerVisibles();
        if (!visibles.length) return;
        indiceModal = (indiceModal + delta + visibles.length) % visibles.length;
        renderizarModal();
    };

    // Inicializar eventos en tarjetas
    looks.forEach((look) => {
        const id = look.dataset.id;
        const titulo = look.dataset.title || look.querySelector("h4")?.textContent || "Look";

        const enlaceConsulta = look.querySelector(".look-consulta");
        if (enlaceConsulta) {
            enlaceConsulta.href = crearUrlWhatsApp(titulo);
        }

        const btnFav = look.querySelector(".look-fav");
        btnFav?.addEventListener("click", (e) => {
            e.stopPropagation();
            alternarFavorito(id);
        });

        const btnMedia = look.querySelector(".look-media");
        btnMedia?.addEventListener("click", () => {
            abrirModal(look, btnMedia);
        });
    });

    // Eventos de filtros
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            aplicarFiltro(btn.dataset.filter || "todos");
        });
    });

    btnResetFilter?.addEventListener("click", () => {
        aplicarFiltro("todos");
    });

    // Eventos del Lightbox
    modalClose?.addEventListener("click", cerrarModal);
    modalPrev?.addEventListener("click", () => navegarModal(-1));
    modalNext?.addEventListener("click", () => navegarModal(1));

    modalFav?.addEventListener("click", () => {
        const visibles = obtenerVisibles();
        const actual = visibles[indiceModal];
        if (actual) alternarFavorito(actual.dataset.id);
    });

    modal?.addEventListener("click", (e) => {
        if (e.target === modal) cerrarModal();
    });

    document.addEventListener("keydown", (e) => {
        if (!modal || modal.hidden) return;
        if (e.key === "Escape") cerrarModal();
        if (e.key === "ArrowLeft") navegarModal(-1);
        if (e.key === "ArrowRight") navegarModal(1);
    });

    window.addEventListener("resize", () => {
        const activo = filterBtns.find((b) => b.dataset.filter === filtroActual);
        if (activo) moverIndicador(activo);
    });

    // Arranque inicial
    actualizarUIContadorFavoritos();
    aplicarFiltro("todos");
})();