(() => {
    "use strict";

    const subnavLinks = Array.from(document.querySelectorAll(".subnav-link"));
    const categorias = Array.from(document.querySelectorAll(".categoria"));

    // 1. Marcar la categoría activa en la barra secundaria
    const activarCategoria = (idCategoria) => {
        if (!idCategoria) return;

        subnavLinks.forEach((link) => {
            const coincide = link.getAttribute("href") === `#${idCategoria}`;
            link.classList.toggle("is-active", coincide);
            link.classList.toggle("active", coincide);

            if (coincide && window.matchMedia("(max-width: 820px)").matches) {
                link.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center"
                });
            }
        });
    };

    // Observar qué sección está visible al desplazarse
    if (categorias.length && subnavLinks.length) {
        activarCategoria(categorias[0].id);

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        activarCategoria(entry.target.id);
                    }
                });
            },
            {
                rootMargin: "-150px 0px -55% 0px",
                threshold: 0
            }
        );

        categorias.forEach((sec) => observer.observe(sec));

        subnavLinks.forEach((link) => {
            link.addEventListener("click", () => {
                const destinoId = link.getAttribute("href")?.replace("#", "");
                if (destinoId) activarCategoria(destinoId);
            });
        });
    }

    // 2. Resaltar el servicio cuando se llega desde un enlace directo (#pedicure, #mechas, etc.)
    const resaltarServicioDesdeHash = () => {
        const hash = window.location.hash;
        if (!hash || hash.length < 2) return;

        const objetivo = document.querySelector(hash);
        if (!objetivo) return;

        const categoriaPadre = objetivo.closest(".categoria");
        if (categoriaPadre) {
            activarCategoria(categoriaPadre.id);
        }

        if (objetivo.classList.contains("servicio")) {
            objetivo.animate(
                [
                    { backgroundColor: "#FCF9F2", borderColor: "#D4AF37" },
                    { backgroundColor: "#FFFFFF", borderColor: "#E5E0D3" }
                ],
                {
                    duration: 2200,
                    easing: "ease-out"
                }
            );
        }
    };

    window.addEventListener("hashchange", resaltarServicioDesdeHash);
    resaltarServicioDesdeHash();

    // Sincronizar precios y descripciones con MySQL (api/catalogo.php)
    const sincronizarServiciosBD = async () => {
        try {
            const res = await fetch("api/catalogo.php");
            if (!res.ok) return;
            const data = await res.json();
            if (!data.ok || !Array.isArray(data.servicios)) return;

            const mapa = new Map(data.servicios.map((s) => [s.clave, s]));

            document.querySelectorAll('a[href*="contacto.html?servicio="]').forEach((enlace) => {
                const url = new URL(enlace.href, window.location.origin);
                const clave = url.searchParams.get("servicio");
                const card = enlace.closest("article, .servicio-card, .service-card, .servicio-item");
                if (!clave || !card) return;

                const serv = mapa.get(clave);
                if (!serv) {
                    // Si el administrador lo marcó como "Oculto", esconder la tarjeta
                    card.style.display = "none";
                    return;
                }

                card.style.display = "";
                const tituloEl = card.querySelector("h3, h4");
                const descEl = card.querySelector("p:not(.servicio-precio):not(.precio)");
                const precioEl = card.querySelector(".servicio-precio, .precio, .tarifa, strong");

                if (tituloEl) tituloEl.textContent = serv.nombre;
                if (descEl && serv.descripcion) descEl.textContent = serv.descripcion;
                if (precioEl) {
                    precioEl.textContent = Number(serv.es_valoracion)
                        ? "Previa valoración"
                        : `Desde $${Number(serv.precio).toLocaleString("es-MX")} MXN`;
                }
            });
        } catch {
            // Si se abre en modo estático sin PHP, conserva el HTML original
        }
    };

    sincronizarServiciosBD();
})();

