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
})();