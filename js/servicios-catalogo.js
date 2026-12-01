(() => {
    "use strict";

    const WHATSAPP_NUM = "527153050047";
    const contenedor = document.getElementById("catalogo-servicios-dinamico");
    if (!contenedor) return;

    const esVistaInicio = contenedor.dataset.modo === "destacados";
    let servicios = [];
    let categoriaActual = "todos";
    let busqueda = "";

    const IMAGENES_DEFAULT = {
        "corte-dama": "img/corte-dama.jpg",
        mechas: "img/mechas.jpg",
        rayos: "img/rayos.jpg",
        tintes: "img/tintes.jpg",
        tratamientos: "img/tratamientos.jpg",
        maquillaje: "img/maquillaje-pro.jpg",
        peinados: "img/especiales.jpg",
        pedicure: "img/pedicure.jpg",
        depilaciones: "img/depilacion.jpg"
    };

    const esc = (str) =>
        String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    const normalizar = (str) =>
        String(str || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();

    const renderizar = () => {
        const categoriasUnicas = Array.from(
            new Set(servicios.map((s) => (s.categoria || "Servicios").trim()).filter(Boolean))
        );

        const term = normalizar(busqueda);
        const catNorm = normalizar(categoriaActual);

        let filtrados = servicios.filter((s) => {
            const okCat = catNorm === "todos" || normalizar(s.categoria) === catNorm;
            const okText =
                !term ||
                normalizar(s.nombre).includes(term) ||
                normalizar(s.categoria).includes(term) ||
                normalizar(s.descripcion).includes(term);
            return okCat && okText;
        });

        if (esVistaInicio && catNorm === "todos" && !term) {
            filtrados = filtrados.slice(0, 6);
        }

        const botonesCat = [
            `<button type="button" class="srv-filter-btn ${catNorm === "todos" ? "is-active" : ""}" data-cat="todos">Todos</button>`,
            ...categoriasUnicas.map(
                (c) =>
                    `<button type="button" class="srv-filter-btn ${
                        catNorm === normalizar(c) ? "is-active" : ""
                    }" data-cat="${esc(c)}">${esc(c)}</button>`
            )
        ].join("");

        const tarjetasHtml = filtrados.length
            ? filtrados
                  .map((s) => {
                      const esVal = Number(s.es_valoracion) === 1;
                      const precioHtml = esVal
                          ? `<span class="srv-price-label">Diagnóstico personalizado</span>
                             <span class="srv-price-val is-valoracion">Previa valoración</span>`
                          : `<span class="srv-price-label">Inversión desde</span>
                             <span class="srv-price-val">$${Number(s.precio).toLocaleString("es-MX")} <small>MXN</small></span>`;

                      const msgWa = `Hola YADY ESTUDIO, me gustaría pedir informes y disponibilidad para el servicio de ${s.nombre}.`;
                      const imgSrv = (s.imagen_url || IMAGENES_DEFAULT[s.clave] || "img/salon.jpg").trim();

                      return `
                      <article class="srv-card">
                          <div class="srv-card-media">
                              <img src="${esc(imgSrv)}" onerror="this.src='img/salon.jpg'" alt="${esc(s.nombre)}" loading="lazy">
                              <span class="srv-cat-badge">${esc(s.categoria || "Servicio")}</span>
                          </div>
                          <div class="srv-card-body">
                              <div>
                                  <h3 class="srv-title">${esc(s.nombre)}</h3>
                                  <p class="srv-desc">${esc(
                                      s.descripcion || "Atención personalizada con productos profesionales de alta gama."
                                  )}</p>
                              </div>
                              <div class="srv-card-footer">
                                  <div class="srv-price-wrap">${precioHtml}</div>
                                  <div class="srv-actions">
                                      <a href="contacto.html?servicio=${encodeURIComponent(s.clave)}" class="srv-btn-agendar">
                                          Agendar
                                      </a>
                                      <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
                                          msgWa
                                      )}" target="_blank" rel="noopener noreferrer" class="srv-btn-wa" title="Consultar por WhatsApp">
                                          <i class="fab fa-whatsapp"></i>
                                      </a>
                                  </div>
                              </div>
                          </div>
                      </article>`;
                  })
                  .join("")
            : `<div class="srv-empty">No se encontraron servicios con ese criterio. Prueba con otra categoría.</div>`;

        contenedor.innerHTML = `
            <div class="srv-catalogo-wrap">
                <div class="srv-toolbar">
                    <div class="srv-filtros">${botonesCat}</div>
                    ${
                        esVistaInicio
                            ? ""
                            : `<div class="srv-search-box">
                                   <i class="fa-solid fa-magnifying-glass"></i>
                                   <input type="search" id="srv-buscar-input" placeholder="Buscar servicio..." value="${esc(busqueda)}">
                               </div>`
                    }
                </div>
                <div class="srv-grid">${tarjetasHtml}</div>
            </div>
        `;

        contenedor.querySelectorAll(".srv-filter-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                categoriaActual = btn.dataset.cat || "todos";
                renderizar();
            });
        });

        const inputBusc = contenedor.querySelector("#srv-buscar-input");
        if (inputBusc) {
            inputBusc.addEventListener("input", (e) => {
                const pos = e.target.selectionStart;
                busqueda = e.target.value;
                renderizar();
                const nuevoInput = contenedor.querySelector("#srv-buscar-input");
                if (nuevoInput) {
                    nuevoInput.focus();
                    nuevoInput.setSelectionRange(pos, pos);
                }
            });
        }
    };

    (async () => {
        try {
            const res = await fetch("api/catalogo.php", { cache: "no-store" });
            const data = await res.json();
            if (data.ok && Array.isArray(data.servicios)) {
                servicios = data.servicios;
                renderizar();
            }
        } catch {
            contenedor.innerHTML = `<div class="srv-empty">No se pudo cargar el menú de servicios. Verifica la conexión con el servidor.</div>`;
        }
    })();
})();