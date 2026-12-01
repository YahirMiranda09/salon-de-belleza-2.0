(() => {
    "use strict";

    const WHATSAPP_NUM = "527153050047";
    const contenedor = document.getElementById("lookbook-dinamico");
    if (!contenedor) return;

    let estilos = [];
    let categoriaActual = "todos";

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

    const construirUrlCita = (item) => {
        const params = new URLSearchParams();
        if (item.servicio_clave) params.set("servicio", item.servicio_clave);
        params.set("estilo", item.titulo);
        return `contacto.html?${params.toString()}#reservar`;
    };

    const abrirLightbox = (item) => {
        const modal = document.getElementById("lb-lightbox");
        if (!modal) return;
        document.getElementById("lb-modal-img").src = item.imagen_url || "img/salon.jpg";
        document.getElementById("lb-modal-cat").textContent = item.categoria || "Lookbook";
        document.getElementById("lb-modal-titulo").textContent = item.titulo;
        document.getElementById("lb-modal-desc").textContent =
            item.descripcion || "Diseño personalizado realizado por nuestros especialistas en YADY ESTUDIO.";
        document.getElementById("lb-modal-cta").href = construirUrlCita(item);
        modal.hidden = false;
    };

    const renderizar = () => {
        const categorias = Array.from(
            new Set(estilos.map((e) => (e.categoria || "Estilos").trim()).filter(Boolean))
        );
        const catNorm = normalizar(categoriaActual);

        const filtrados = estilos.filter(
            (e) => catNorm === "todos" || normalizar(e.categoria) === catNorm
        );

        const filtrosHtml = [
            `<button type="button" class="lb-filter-btn ${catNorm === "todos" ? "is-active" : ""}" data-cat="todos">Todos los estilos</button>`,
            ...categorias.map(
                (c) =>
                    `<button type="button" class="lb-filter-btn ${
                        catNorm === normalizar(c) ? "is-active" : ""
                    }" data-cat="${esc(c)}">${esc(c)}</button>`
            )
        ].join("");

        const cardsHtml = filtrados.length
            ? filtrados
                  .map((item) => {
                      const img = (item.imagen_url || "img/salon.jpg").trim();
                      const msgWa = `Hola YADY ESTUDIO, vi el estilo "${item.titulo}" en su Lookbook y me gustaría agendar una cita.`;
                      return `
                      <article class="lb-card">
                          <div class="lb-media js-zoom-look" data-id="${item.id}" title="Ampliar fotografía">
                              <img src="${esc(img)}" onerror="this.src='img/salon.jpg'" alt="${esc(item.titulo)}" loading="lazy">
                              <span class="lb-badge-cat">${esc(item.categoria || "Estilo")}</span>
                          </div>
                          <div class="lb-body">
                              <div>
                                  <h3 class="lb-title">${esc(item.titulo)}</h3>
                                  <p class="lb-desc">${esc(
                                      item.descripcion || "Trabajo realizado en YADY ESTUDIO con productos de alta gama."
                                  )}</p>
                                  ${
                                      item.servicio_nombre
                                          ? `<span class="lb-servicio-tag"><i class="fa-solid fa-scissors"></i> Servicio: ${esc(
                                                item.servicio_nombre
                                            )}</span>`
                                          : ""
                                  }
                              </div>
                              <div class="lb-footer">
                                  <a href="${esc(construirUrlCita(item))}" class="lb-btn-quiero">
                                      <i class="fa-regular fa-calendar-check"></i> Quiero este estilo
                                  </a>
                                  <a href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
                                      msgWa
                                  )}" target="_blank" rel="noopener noreferrer" class="lb-btn-wa" title="Preguntar por WhatsApp">
                                      <i class="fab fa-whatsapp"></i>
                                  </a>
                              </div>
                          </div>
                      </article>`;
                  })
                  .join("")
            : `<p style="text-align:center; color:#635C52;">No hay estilos publicados en esta categoría por el momento.</p>`;

        contenedor.innerHTML = `
            <div class="lb-wrap">
                <div class="lb-filtros">${filtrosHtml}</div>
                <div class="lb-grid">${cardsHtml}</div>
            </div>
        `;

        contenedor.querySelectorAll(".lb-filter-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                categoriaActual = btn.dataset.cat || "todos";
                renderizar();
            });
        });

        contenedor.querySelectorAll(".js-zoom-look").forEach((box) => {
            box.addEventListener("click", () => {
                const encontrado = estilos.find((x) => Number(x.id) === Number(box.dataset.id));
                if (encontrado) abrirLightbox(encontrado);
            });
        });
    };

    document.getElementById("lb-lightbox-close")?.addEventListener("click", () => {
        document.getElementById("lb-lightbox").hidden = true;
    });

    document.getElementById("lb-lightbox")?.addEventListener("click", (e) => {
        if (e.target.id === "lb-lightbox") {
            e.target.hidden = true;
        }
    });

    (async () => {
        try {
            const res = await fetch("api/catalogo.php", { cache: "no-store" });
            const data = await res.json();
            if (!res.ok || !data.ok || !Array.isArray(data.lookbook)) {
                throw new Error(data.error || "No se recibió la lista de estilos.");
            }
            estilos = data.lookbook;
            renderizar();
        } catch (err) {
            contenedor.innerHTML = `<p style="text-align:center; padding:3rem; color:#635C52;">${esc(err.message)}</p>`;
        }
    })();
})();