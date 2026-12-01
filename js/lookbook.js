(() => {
    "use strict";

    const BASE_FAVS_KEY = "yadi_lookbook_favoritos";
    let favsStorageKey = `${BASE_FAVS_KEY}_guest`;
    let favoritos = [];
    let filtroActual = "todos";

    const toast = document.getElementById("lookbook-toast") || document.getElementById("toast");
    let toastTimer = null;

    const mostrarToast = (mensaje) => {
        if (!toast) return;
        toast.textContent = mensaje;
        toast.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
    };

    const normalizar = (txt) =>
        String(txt || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    // 1. Obtener el ID del usuario activo desde PHP
    const detectarUsuarioSesion = async () => {
        try {
            const res = await fetch("api/cliente.php?accion=resumen", { cache: "no-store" });
            if (res.ok) {
                const data = await res.json();
                if (data.ok && data.perfil?.id) {
                    favsStorageKey = `${BASE_FAVS_KEY}_${data.perfil.id}`;
                    return;
                }
            }
        } catch {}

        favsStorageKey = `${BASE_FAVS_KEY}_guest`;
    };

    const sesionLista = detectarUsuarioSesion();

    const cargarFavoritos = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(favsStorageKey) || "[]");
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

    // 2. Detectar tarjetas y extraer sus datos para el panel de cliente
    const cards = Array.from(
        document.querySelectorAll(".look-card, .lookbook-card, .galeria-item, [data-look-id], [data-category]")
    ).filter((el) => el.querySelector("img"));

    const obtenerDatosCard = (card, index) => {
        const btn = card.querySelector(".btn-fav, .fav-btn, .look-fav, .btn-like, .js-fav-btn, [data-fav], button");
        const id = String(
            card.dataset.id ||
            card.dataset.lookId ||
            btn?.dataset.id ||
            btn?.dataset.lookId ||
            `look-${index + 1}`
        );

        const titulo =
            card.dataset.title ||
            card.dataset.titulo ||
            card.querySelector("h3, h4")?.textContent.trim() ||
            `Diseño #${index + 1}`;

        const categoria =
            card.dataset.category ||
            card.dataset.categoria ||
            card.querySelector(".look-cat, .look-tag, .badge, span")?.textContent.trim() ||
            "Lookbook";

        let servicio = card.dataset.servicio || card.dataset.service || "";
        if (!servicio) {
            const linkCita = card.querySelector('a[href*="servicio="]');
            if (linkCita) {
                try {
                    const u = new URL(linkCita.href, window.location.origin);
                    servicio = u.searchParams.get("servicio") || "";
                } catch {}
            }
        }

        const imgEl = card.querySelector("img");
        const imgAttr = card.dataset.img || imgEl?.getAttribute("src") || "img/salon.jpg";

        return {
            id,
            titulo,
            categoria,
            servicio: servicio || "corte-dama",
            img: imgAttr
        };
    };

    const esFavorito = (id) =>
        favoritos.some((item) => {
            const itemId = typeof item === "object" && item !== null ? String(item.id) : String(item);
            return itemId === String(id);
        });

    const aplicarFiltros = () => {
        const filtroNorm = normalizar(filtroActual);

        cards.forEach((card, index) => {
            const info = obtenerDatosCard(card, index);
            const catCard = normalizar(card.dataset.category || card.dataset.categoria || info.categoria);

            if (filtroNorm === "todos" || filtroNorm === "all") {
                card.hidden = false;
            } else if (filtroNorm.includes("guardado") || filtroNorm === "favoritos") {
                card.hidden = !esFavorito(info.id);
            } else {
                card.hidden = catCard !== filtroNorm;
            }
        });
    };

    const actualizarUI = () => {
        const total = favoritos.length;
        document.querySelectorAll(".js-fav-count, #fav-count, #lookbook-fav-count").forEach((el) => {
            el.textContent = String(total);
        });

        cards.forEach((card, index) => {
            const info = obtenerDatosCard(card, index);
            const activo = esFavorito(info.id);
            const btn = card.querySelector(".btn-fav, .fav-btn, .look-fav, .btn-like, .js-fav-btn, [data-fav], button");
            if (!btn) return;

            btn.classList.toggle("is-active", activo);
            btn.classList.toggle("is-liked", activo);
            btn.setAttribute("aria-pressed", activo ? "true" : "false");

            const icon = btn.querySelector("i");
            if (icon && icon.classList.contains("fa-heart")) {
                icon.classList.toggle("fa-solid", activo);
                icon.classList.toggle("fa-regular", !activo);
            }
        });

        aplicarFiltros();
    };

    // 3. Clic en el botón de corazón (espera a que la sesión esté lista)
    cards.forEach((card, index) => {
        const btnFav = card.querySelector(".btn-fav, .fav-btn, .look-fav, .btn-like, .js-fav-btn, [data-fav], button");
        if (!btnFav) return;

        btnFav.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            await sesionLista;
            favoritos = cargarFavoritos();

            const info = obtenerDatosCard(card, index);
            const idx = favoritos.findIndex((item) => {
                const itemId = typeof item === "object" && item !== null ? String(item.id) : String(item);
                return itemId === info.id;
            });

            if (idx >= 0) {
                favoritos.splice(idx, 1);
                mostrarToast(`"${info.titulo}" eliminado de tus favoritos`);
            } else {
                favoritos.push(info);
                mostrarToast(`"${info.titulo}" guardado en tus looks favoritos`);
            }

            guardarFavoritos();
            actualizarUI();
        });
    });

    // 4. Botones de filtro superiores (TODOS, CABELLO, COLORACIÓN, MAQUILLAJE, UÑAS, GUARDADOS)
    const filterBtns = Array.from(document.querySelectorAll(".filter-btn, .l-filter-btn, [data-filter]"));
    filterBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            filtroActual = btn.dataset.filter || btn.textContent || "todos";
            filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
            aplicarFiltros();
        });
    });

    // Arranque inicial
    (async () => {
        await sesionLista;
        favoritos = cargarFavoritos();
        actualizarUI();
    })();
})();