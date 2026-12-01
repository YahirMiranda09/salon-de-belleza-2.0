(() => {
    "use strict";

    const API_URL = "../api/admin.php";
    const AUTH_URL = "../api/auth.php";

    let estado = {
        kpis: {},
        citas: [],
        servicios: [],
        productos: [],
        lookbook: [],
        usuarios: [],
        sesiones: []
    };

    const toast = document.getElementById("admin-toast");
    let toastTimer = null;

    const mostrarToast = (mensaje) => {
        if (!toast) return;
        toast.textContent = mensaje;
        toast.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
    };

    const esc = (str) =>
        String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    const apiAdmin = async (accion, payload = null) => {
        const opts = payload
            ? {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload)
              }
            : {};

        const res = await fetch(`${API_URL}?accion=${accion}`, opts);
        const data = await res.json();
        if (!res.ok || data.ok === false) {
            throw new Error(data.error || "Error al comunicarse con el servidor.");
        }
        return data;
    };

    // 1. Navegación entre secciones y menú móvil
    const sidebar = document.getElementById("admin-sidebar");
    const backdrop = document.getElementById("admin-backdrop");
    const topbarTitulo = document.getElementById("topbar-titulo");
    const navTabs = Array.from(document.querySelectorAll(".nav-tab"));
    const secciones = Array.from(document.querySelectorAll(".admin-section"));

    const cambiarSeccion = (idSeccion) => {
        secciones.forEach((sec) => sec.classList.toggle("is-active", sec.id === idSeccion));
        navTabs.forEach((tab) => {
            const activa = tab.dataset.section === idSeccion;
            tab.classList.toggle("is-active", activa);
            if (activa && topbarTitulo) {
                topbarTitulo.textContent = tab.querySelector("span")?.textContent || "Panel";
            }
        });
        sidebar?.classList.remove("is-open");
        if (backdrop) backdrop.hidden = true;
    };

    navTabs.forEach((tab) => {
        tab.addEventListener("click", () => cambiarSeccion(tab.dataset.section));
    });

    document.querySelectorAll("[data-goto]").forEach((btn) => {
        btn.addEventListener("click", () => cambiarSeccion(btn.dataset.goto));
    });

    const aplicarEstadoSidebar = (colapsada) => {
        document.body.classList.toggle("sidebar-collapsed", colapsada);
        const chk = document.getElementById("adj-sidebar-contraida");
        if (chk) chk.checked = colapsada;
        localStorage.setItem("yadi_sidebar_collapsed", colapsada ? "1" : "0");
    };

    if (localStorage.getItem("yadi_sidebar_collapsed") === "1") {
        aplicarEstadoSidebar(true);
    }

    document.getElementById("btn-sidebar-toggle")?.addEventListener("click", () => {
        if (window.innerWidth <= 900) {
            sidebar?.classList.toggle("is-open");
            if (backdrop) backdrop.hidden = !sidebar?.classList.contains("is-open");
        } else {
            const nuevoEstado = !document.body.classList.contains("sidebar-collapsed");
            aplicarEstadoSidebar(nuevoEstado);
        }
    });

    document.getElementById("topbar-user-btn")?.addEventListener("click", () => {
        cambiarSeccion("sec-ajustes");
    });

    backdrop?.addEventListener("click", () => {
        sidebar?.classList.remove("is-open");
        backdrop.hidden = true;
    });

    // Cerrar sesión con mensaje de despedida
    document.getElementById("btn-admin-logout")?.addEventListener("click", async () => {
        const nombreAdmin =
            document.querySelector(".user-meta strong")?.textContent.trim() || "Administradora";
        sessionStorage.setItem("yadi_despedida", nombreAdmin);
        localStorage.removeItem("yadi_sesion_activa");

        mostrarToast(`¡Hasta pronto, ${nombreAdmin}! Cerrando sesión...`);

        try {
            await fetch(`${AUTH_URL}?accion=logout`);
        } catch {}

        setTimeout(() => {
            window.location.replace("../login.html");
        }, 650);
    });

    // 2. Renderizado de cada módulo
    const renderizarKPIs = () => {
        const { kpis } = estado;
        document.getElementById("kpi-hoy").textContent = kpis.citas_hoy ?? 0;
        document.getElementById("kpi-pendientes").textContent = kpis.citas_pendientes ?? 0;
        document.getElementById("kpi-clientes").textContent = kpis.total_clientes ?? 0;
        document.getElementById("kpi-stock").textContent = kpis.bajo_stock ?? 0;
        document.getElementById("badge-pendientes").textContent = kpis.citas_pendientes ?? 0;
    };

    const renderizarResumen = () => {
        const tbody = document.getElementById("resumen-citas-body");
        const proximas = estado.citas
            .filter((c) => c.estado === "PENDIENTE" || c.estado === "CONFIRMADA")
            .slice(0, 5);

        tbody.innerHTML = proximas.length
            ? proximas
                  .map(
                      (c) => `
                <tr>
                    <td><strong>${esc(c.nombre_cliente)}</strong><span class="cell-sub">${esc(c.telefono)}</span></td>
                    <td>${esc(c.servicio_nombre)}</td>
                    <td>${esc(c.fecha)} <span class="cell-sub">${esc(c.hora)}</span></td>
                    <td><span class="badge-estado badge-${esc(c.estado)}">${esc(c.estado)}</span></td>
                </tr>`
                  )
                  .join("")
            : `<tr><td colspan="4" class="empty-cell">No hay citas próximas pendientes o confirmadas.</td></tr>`;

        const stockList = document.getElementById("resumen-stock-list");
        const bajos = estado.productos.filter((p) => Number(p.stock) <= 5);
        stockList.innerHTML = bajos.length
            ? bajos
                  .map(
                      (p) => `
                <li class="stock-alert-item">
                    <div>
                        <strong>${esc(p.nombre)}</strong>
                        <span class="cell-sub">${esc(p.marca)} &bull; ${esc(p.presentacion)}</span>
                    </div>
                    <strong style="color:#C53030;">${Number(p.stock)} pzas</strong>
                </li>`
                  )
                  .join("")
            : `<li class="empty-cell">Todo el inventario tiene existencias suficientes.</li>`;
    };

    const renderizarCitas = () => {
        const texto = (document.getElementById("filtro-citas-texto")?.value || "").toLowerCase().trim();
        const estFiltro = document.getElementById("filtro-citas-estado")?.value || "TODOS";

        const filtradas = estado.citas.filter((c) => {
            const okEstado = estFiltro === "TODOS" || c.estado === estFiltro;
            const okTexto =
                !texto ||
                c.nombre_cliente.toLowerCase().includes(texto) ||
                c.telefono.includes(texto) ||
                c.servicio_nombre.toLowerCase().includes(texto);
            return okEstado && okTexto;
        });

        const tbody = document.getElementById("tabla-citas-body");
        tbody.innerHTML = filtradas.length
            ? filtradas
                  .map(
                      (c) => `
                <tr data-cita-id="${c.id}">
                    <td>
                        <strong>${esc(c.nombre_cliente)}</strong>
                        <span class="cell-sub">${esc(c.telefono)} ${c.correo ? "• " + esc(c.correo) : ""}</span>
                    </td>
                    <td>
                        ${esc(c.servicio_nombre)}
                        ${c.notas ? `<span class="cell-sub">Nota: ${esc(c.notas)}</span>` : ""}
                    </td>
                    <td><strong>${esc(c.fecha)}</strong><span class="cell-sub">${esc(c.hora)}</span></td>
                    <td>${esc(c.modalidad)}</td>
                    <td>
                        <select class="inline-select js-cita-estilista">
                            ${["Sin preferencia", "Yadira Darío", "Carlos Mendoza"]
                                .map(
                                    (esp) =>
                                        `<option value="${esp}" ${c.estilista === esp ? "selected" : ""}>${esp}</option>`
                                )
                                .join("")}
                        </select>
                    </td>
                    <td>
                        <select class="inline-select js-cita-estado">
                            ${["PENDIENTE", "CONFIRMADA", "COMPLETADA", "CANCELADA"]
                                .map(
                                    (st) =>
                                        `<option value="${st}" ${c.estado === st ? "selected" : ""}>${st}</option>`
                                )
                                .join("")}
                        </select>
                    </td>
                    <td>
                        <a class="btn-icon-sm" target="_blank" rel="noopener noreferrer"
                           href="https://wa.me/52${esc(c.telefono)}?text=${encodeURIComponent(
                               `Hola ${c.nombre_cliente}, te escribimos de YADY ESTUDIO respecto a tu cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                           )}" title="Contactar por WhatsApp">
                            <i class="fab fa-whatsapp"></i>
                        </a>
                    </td>
                </tr>`
                  )
                  .join("")
            : `<tr><td colspan="7" class="empty-cell">No se encontraron citas con ese filtro.</td></tr>`;
    };

    const actualizarSelectCategoriasServicios = (catSeleccionada = "Corte, color y tratamientos") => {
        const selCat = document.getElementById("as-categoria");
        const inputNueva = document.getElementById("as-categoria-nueva");
        if (!selCat) return;

        const base = [
            "Corte, color y tratamientos",
            "Peinados y maquillaje",
            "Uñas y cuidado de manos",
            "Novias y eventos"
        ];
        const deServicios = estado.servicios
            .map((s) => (s.categoria || "").trim())
            .filter(Boolean);
        const unicas = Array.from(new Set([...base, ...deServicios]));

        selCat.innerHTML =
            unicas.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("") +
            `<option value="__OTRA__">+ Agregar otra categoría...</option>`;

        if (unicas.includes(catSeleccionada)) {
            selCat.value = catSeleccionada;
            if (inputNueva) {
                inputNueva.style.display = "none";
                inputNueva.value = "";
            }
        } else {
            selCat.value = "__OTRA__";
            if (inputNueva) {
                inputNueva.style.display = "block";
                inputNueva.value = catSeleccionada;
            }
        }
    };

    const IMAGENES_SERVICIO_BASE = {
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

    const obtenerImgServicio = (s) => {
        const raw = (s.imagen_url || IMAGENES_SERVICIO_BASE[s.clave] || "img/salon.jpg").trim();
        return raw.startsWith("http") || raw.startsWith("../") ? raw : `../${raw}`;
    };

    const renderizarServicios = () => {
        actualizarSelectCategoriasServicios("Corte, color y tratamientos");

        const tbody = document.getElementById("tabla-servicios-body");
        if (tbody) {
            tbody.innerHTML = estado.servicios
                .map(
                    (s) => `
                <tr>
                    <td>
                        <div style="display:flex; align-items:center; gap:0.75rem;">
                            <img src="${esc(obtenerImgServicio(s))}" onerror="this.src='../img/salon.jpg'" alt="${esc(s.nombre)}" class="srv-table-thumb">
                            <div>
                                <strong>${esc(s.nombre)}</strong>
                                <span class="cell-sub">${esc(s.descripcion)}</span>
                            </div>
                        </div>
                    </td>
                    <td>${esc(s.categoria)}</td>
                    <td><strong>${Number(s.es_valoracion) ? "Previa valoración" : "$" + Number(s.precio).toLocaleString("es-MX") + " MXN"}</strong></td>
                    <td>${Number(s.activo) ? '<span class="badge-estado badge-CONFIRMADA">Visible</span>' : '<span class="badge-estado badge-CANCELADA">Oculto</span>'}</td>
                    <td>
                        <div class="acciones-cell">
                            <button type="button" class="btn-icon-sm js-edit-servicio" data-id="${s.id}" title="Editar servicio">
                                <i class="fa-solid fa-pen"></i> Editar
                            </button>
                            <button type="button" class="btn-danger-sm js-delete-servicio" data-id="${s.id}" data-nombre="${esc(s.nombre)}" title="Eliminar servicio">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>`
                )
                .join("");
        }

        const selCita = document.getElementById("ac-servicio");
        if (selCita) {
            selCita.innerHTML = estado.servicios
                .filter((s) => Number(s.activo) === 1)
                .map(
                    (s) =>
                        `<option value="${esc(s.clave)}" data-nombre="${esc(s.nombre)}">${esc(s.nombre)} (${
                            Number(s.es_valoracion) ? "Previa valoración" : "$" + Number(s.precio) + " MXN"
                        })</option>`
                )
                .join("");
        }
    };

    const actualizarSelectMarcas = (marcaSeleccionada = "A.V.Y.N.A") => {
        const selMarca = document.getElementById("ap-marca");
        const inputNueva = document.getElementById("ap-marca-nueva");
        if (!selMarca) return;

        const base = ["A.V.Y.N.A", "Marcel Carré París"];
        const deProductos = estado.productos.map((p) => (p.marca || "").trim()).filter(Boolean);
        const unicas = Array.from(new Set([...base, ...deProductos]));

        selMarca.innerHTML =
            unicas.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("") +
            `<option value="__OTRA__">+ Agregar otra marca...</option>`;

        if (unicas.includes(marcaSeleccionada)) {
            selMarca.value = marcaSeleccionada;
            if (inputNueva) {
                inputNueva.style.display = "none";
                inputNueva.value = "";
            }
        } else {
            selMarca.value = "__OTRA__";
            if (inputNueva) {
                inputNueva.style.display = "block";
                inputNueva.value = marcaSeleccionada;
            }
        }
    };

    const CATEGORIAS_BASE = {
        shampoo: "Shampoo y limpieza",
        tratamientos: "Mascarillas y ampolletas",
        estilizado: "Sérums y termoprotectores",
        color: "Mantenimiento de color"
    };

    const obtenerNombreCategoria = (clave) => CATEGORIAS_BASE[clave] || clave;

    const actualizarSelectCategorias = (catSeleccionada = "shampoo") => {
        const selCat = document.getElementById("ap-categoria");
        const inputNueva = document.getElementById("ap-categoria-nueva");
        if (!selCat) return;

        const clavesBase = Object.keys(CATEGORIAS_BASE);
        const deProductos = estado.productos
            .map((p) => (p.categoria || "").trim())
            .filter(Boolean);
        const unicas = Array.from(new Set([...clavesBase, ...deProductos]));

        selCat.innerHTML =
            unicas
                .map((c) => `<option value="${esc(c)}">${esc(obtenerNombreCategoria(c))}</option>`)
                .join("") +
            `<option value="__OTRA__">+ Agregar otra categoría...</option>`;

        if (unicas.includes(catSeleccionada)) {
            selCat.value = catSeleccionada;
            if (inputNueva) {
                inputNueva.style.display = "none";
                inputNueva.value = "";
            }
        } else {
            selCat.value = "__OTRA__";
            if (inputNueva) {
                inputNueva.style.display = "block";
                inputNueva.value = catSeleccionada;
            }
        }
    };

    const renderizarProductos = () => {
        actualizarSelectMarcas("A.V.Y.N.A");
        actualizarSelectCategorias("shampoo");

        const tbody = document.getElementById("tabla-productos-body");
        if (!tbody) return;
        tbody.innerHTML = estado.productos
            .map((p) => {
                const stock = Number(p.stock);
                return `
                <tr>
                    <td><strong>${esc(p.nombre)}</strong><span class="cell-sub">${esc(p.presentacion)}</span></td>
                    <td>${esc(p.marca)}</td>
                    <td>${esc(obtenerNombreCategoria(p.categoria))}</td>
                    <td><strong>$${Number(p.precio).toLocaleString("es-MX")} MXN</strong></td>
                    <td>
                        <div class="stock-control">
                            <button type="button" class="stock-btn js-stock-delta" data-id="${p.id}" data-delta="-1">−</button>
                            <span class="stock-num ${stock <= 5 ? "is-low" : ""}">${stock}</span>
                            <button type="button" class="stock-btn js-stock-delta" data-id="${p.id}" data-delta="1">+</button>
                        </div>
                    </td>
                    <td>
                        <div class="acciones-cell">
                            <button type="button" class="btn-icon-sm js-edit-producto" data-id="${p.id}" title="Editar producto">
                                <i class="fa-solid fa-pen"></i> Editar
                            </button>
                            <button type="button" class="btn-danger-sm js-delete-producto" data-id="${p.id}" data-nombre="${esc(p.nombre)}" title="Eliminar producto">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
            })
            .join("");
    };

    const renderizarUsuariosYSesiones = () => {
        const tbodyUsr = document.getElementById("tabla-usuarios-body");
        if (tbodyUsr) {
            tbodyUsr.innerHTML = estado.usuarios
                .map(
                    (u) => `
                <tr data-user-id="${u.id}">
                    <td><strong>${esc(u.nombre)} ${esc(u.apellido_paterno)} ${esc(u.apellido_materno)}</strong></td>
                    <td>${esc(u.correo)}</td>
                    <td>${esc(u.telefono)}</td>
                    <td>
                        <select class="inline-select js-user-rol">
                            ${["CLIENTE", "EMPLEADO", "ADMIN"]
                                .map((r) => `<option value="${r}" ${u.rol === r ? "selected" : ""}>${r}</option>`)
                                .join("")}
                        </select>
                    </td>
                    <td>
                        <select class="inline-select js-user-activo">
                            <option value="1" ${Number(u.activo) === 1 ? "selected" : ""}>Activo</option>
                            <option value="0" ${Number(u.activo) === 0 ? "selected" : ""}>Suspendido</option>
                        </select>
                    </td>
                </tr>`
                )
                .join("");
        }

        const tbodySes = document.getElementById("tabla-sesiones-body");
        if (tbodySes) {
            tbodySes.innerHTML = estado.sesiones.length
                ? estado.sesiones
                      .map(
                          (s) => `
                    <tr>
                        <td><strong>${esc(s.nombre)}</strong></td>
                        <td><span class="badge-estado badge-COMPLETADA">${esc(s.rol)}</span></td>
                        <td>${esc(s.fecha_inicio)}</td>
                        <td>${esc(s.ip_address)}</td>
                    </tr>`
                      )
                      .join("")
                : `<tr><td colspan="4" class="empty-cell">Sin accesos registrados aún.</td></tr>`;
        }
    };

    const sincronizarPerfilAdmin = () => {
        const adminActual = estado.usuarios.find((u) => Number(u.id) === Number(estado.admin_id));
        if (!adminActual) return;

        const inputNombre = document.getElementById("adj-nombre");
        const inputTel = document.getElementById("adj-telefono");
        const topNombre = document.getElementById("topbar-admin-nombre");
        const topAvatar = document.getElementById("topbar-user-avatar");
        const prevAvatar = document.getElementById("adj-avatar-preview");

        if (inputNombre && adminActual.nombre) inputNombre.value = adminActual.nombre;
        if (inputTel) inputTel.value = adminActual.telefono || "";
        if (topNombre && adminActual.nombre) topNombre.textContent = adminActual.nombre;

        if (adminActual.avatar_url) {
            const rutaImg = `../${esc(adminActual.avatar_url)}`;
            if (topAvatar) {
                topAvatar.innerHTML = `<img src="${rutaImg}" onerror="this.src='../img/logo2.png'" alt="${esc(adminActual.nombre)}">`;
            }
            if (prevAvatar) {
                prevAvatar.src = `../${adminActual.avatar_url}`;
            }
        }
    };

    const cargarTodo = async () => {
        try {
            const data = await apiAdmin("resumen");
            estado = { ...estado, ...data };
            sincronizarPerfilAdmin();
            renderizarKPIs();
            renderizarResumen();
            renderizarCitas();
            renderizarServicios();
            renderizarProductos();
            renderizarUsuariosYSesiones();
            renderizarLookbook();
        } catch (err) {
            mostrarToast(err.message);
        }
    };

    // 3. Eventos de tablas y filtros
    document.getElementById("filtro-citas-texto")?.addEventListener("input", renderizarCitas);
    document.getElementById("filtro-citas-estado")?.addEventListener("change", renderizarCitas);

    document.getElementById("tabla-citas-body")?.addEventListener("change", async (e) => {
        const tr = e.target.closest("tr[data-cita-id]");
        if (!tr) return;
        const id = Number(tr.dataset.citaId);
        const estadoVal = tr.querySelector(".js-cita-estado").value;
        const estilistaVal = tr.querySelector(".js-cita-estilista").value;

        try {
            await apiAdmin("cita_actualizar", { id, estado: estadoVal, estilista: estilistaVal });
            mostrarToast("Cita actualizada correctamente.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    document.getElementById("tabla-productos-body")?.addEventListener("click", async (e) => {
        const btnStock = e.target.closest(".js-stock-delta");
        if (btnStock) {
            try {
                await apiAdmin("producto_stock", {
                    id: Number(btnStock.dataset.id),
                    delta: Number(btnStock.dataset.delta)
                });
                mostrarToast("Inventario actualizado.");
                await cargarTodo();
            } catch (err) {
                mostrarToast(err.message);
            }
            return;
        }

        const btnEdit = e.target.closest(".js-edit-producto");
        if (btnEdit) {
            const prod = estado.productos.find((p) => Number(p.id) === Number(btnEdit.dataset.id));
            if (!prod) return;
            document.getElementById("modal-producto-titulo").textContent = "Editar producto";
            document.getElementById("ap-id").value = prod.id;
            document.getElementById("ap-nombre").value = prod.nombre;
            actualizarSelectMarcas(prod.marca);
            actualizarSelectCategorias(prod.categoria || "shampoo");
            document.getElementById("ap-presentacion").value = prod.presentacion || "";
            document.getElementById("ap-precio").value = prod.precio;
            document.getElementById("ap-stock").value = prod.stock;
            document.getElementById("ap-imagen").value = prod.imagen_url || "";
            document.getElementById("ap-descripcion").value = prod.descripcion || "";

            const wrap = document.getElementById("ap-preview-wrap");
            const img = document.getElementById("ap-preview-img");
            if (wrap && img && prod.imagen_url) {
                img.src = prod.imagen_url.startsWith("http") ? prod.imagen_url : `../${prod.imagen_url}`;
                wrap.style.display = "block";
            } else if (wrap) {
                wrap.style.display = "none";
            }

            document.getElementById("modal-producto").hidden = false;
            return;
        }

        const btnDelete = e.target.closest(".js-delete-producto");
        if (btnDelete) {
            const id = Number(btnDelete.dataset.id);
            const nombre = btnDelete.dataset.nombre || "este producto";

            if (!confirm(`¿Seguro que deseas eliminar "${nombre}" del inventario y de la boutique?`)) {
                return;
            }

            try {
                await apiAdmin("producto_eliminar", { id });
                mostrarToast(`"${nombre}" eliminado correctamente.`);
                await cargarTodo();
            } catch (err) {
                mostrarToast(err.message);
            }
            return;
        }
    });

    document.getElementById("tabla-servicios-body")?.addEventListener("click", async (e) => {
        const btnEdit = e.target.closest(".js-edit-servicio");
        if (btnEdit) {
            const serv = estado.servicios.find((s) => Number(s.id) === Number(btnEdit.dataset.id));
            if (!serv) return;

            document.getElementById("modal-servicio-titulo").textContent = "Editar servicio";
            document.getElementById("as-id").value = serv.id;
            document.getElementById("as-nombre").value = serv.nombre;
            actualizarSelectCategoriasServicios(serv.categoria || "Corte, color y tratamientos");
            document.getElementById("as-precio").value = serv.precio;
            document.getElementById("as-precio").disabled = Number(serv.es_valoracion) === 1;
            document.getElementById("as-valoracion").checked = Number(serv.es_valoracion) === 1;
            document.getElementById("as-activo").checked = Number(serv.activo) === 1;
            document.getElementById("as-descripcion").value = serv.descripcion || "";
            document.getElementById("as-imagen").value = serv.imagen_url || "";
            document.getElementById("as-archivo").value = "";
            document.getElementById("as-archivo-nombre").textContent = "Seleccionar imagen desde tu equipo (JPG, PNG, WEBP)";
            document.getElementById("as-preview-img").src = obtenerImgServicio(serv);
            document.getElementById("modal-servicio").hidden = false;
            return;
        }

        const btnDelete = e.target.closest(".js-delete-servicio");
        if (btnDelete) {
            const id = Number(btnDelete.dataset.id);
            const nombre = btnDelete.dataset.nombre || "este servicio";

            if (!confirm(`¿Seguro que deseas eliminar "${nombre}" de la base de datos y del menú de clientes?`)) {
                return;
            }

            try {
                await apiAdmin("servicio_eliminar", { id });
                mostrarToast(`"${nombre}" eliminado correctamente.`);
                await cargarTodo();
            } catch (err) {
                mostrarToast(err.message);
            }
        }
    });

    document.getElementById("tabla-usuarios-body")?.addEventListener("change", async (e) => {
        const tr = e.target.closest("tr[data-user-id]");
        if (!tr) return;
        const id = Number(tr.dataset.userId);
        const rol = tr.querySelector(".js-user-rol").value;
        const activo = Number(tr.querySelector(".js-user-activo").value);

        try {
            await apiAdmin("usuario_actualizar", { id, rol, activo });
            mostrarToast("Permisos de usuario actualizados.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
            await cargarTodo();
        }
    });

    // 4. Modales y formularios
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.getElementById(btn.dataset.closeModal).hidden = true;
        });
    });

    document.getElementById("btn-nueva-cita")?.addEventListener("click", () => {
        document.getElementById("form-admin-cita").reset();
        const hoy = new Date().toISOString().split("T")[0];
        const fInput = document.getElementById("ac-fecha");
        fInput.min = hoy;
        fInput.value = hoy;
        document.getElementById("modal-cita").hidden = false;
    });

    document.getElementById("ac-telefono")?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    document.getElementById("form-admin-cita")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const sel = document.getElementById("ac-servicio");
        const opt = sel.options[sel.selectedIndex];

        try {
            await apiAdmin("cita_crear", {
                nombre_cliente: document.getElementById("ac-nombre").value.trim(),
                telefono: document.getElementById("ac-telefono").value.trim(),
                servicio_clave: sel.value,
                servicio_nombre: opt?.dataset.nombre || opt?.text || sel.value,
                estilista: document.getElementById("ac-estilista").value,
                modalidad: document.getElementById("ac-modalidad").value,
                fecha: document.getElementById("ac-fecha").value,
                hora: document.getElementById("ac-hora").value,
                notas: document.getElementById("ac-notas").value.trim()
            });
            document.getElementById("modal-cita").hidden = true;
            mostrarToast("Cita agendada y confirmada.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // Eventos del modal de servicios
    document.getElementById("as-archivo")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        document.getElementById("as-archivo-nombre").textContent = file.name;
        document.getElementById("as-preview-img").src = URL.createObjectURL(file);
    });

    document.getElementById("as-imagen")?.addEventListener("input", (e) => {
        const val = e.target.value.trim();
        if (!val) return;
        document.getElementById("as-preview-img").src =
            val.startsWith("http") || val.startsWith("../") ? val : `../${val}`;
    });

    document.getElementById("as-categoria")?.addEventListener("change", (e) => {
        const inputNueva = document.getElementById("as-categoria-nueva");
        if (!inputNueva) return;
        if (e.target.value === "__OTRA__") {
            inputNueva.style.display = "block";
            inputNueva.focus();
        } else {
            inputNueva.style.display = "none";
            inputNueva.value = "";
        }
    });

    document.getElementById("as-valoracion")?.addEventListener("change", (e) => {
        const inputPrecio = document.getElementById("as-precio");
        if (inputPrecio) {
            inputPrecio.disabled = e.target.checked;
        }
    });

    document.getElementById("btn-nuevo-servicio")?.addEventListener("click", () => {
        document.getElementById("modal-servicio-titulo").textContent = "Nuevo servicio";
        document.getElementById("form-admin-servicio").reset();
        document.getElementById("as-id").value = "0";
        document.getElementById("as-precio").disabled = false;
        document.getElementById("as-activo").checked = true;
        document.getElementById("as-archivo-nombre").textContent = "Seleccionar imagen desde tu equipo (JPG, PNG, WEBP)";
        document.getElementById("as-preview-img").src = "../img/salon.jpg";
        actualizarSelectCategoriasServicios("Corte, color y tratamientos");
        document.getElementById("modal-servicio").hidden = false;
    });

    document.getElementById("form-admin-servicio")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const selCat = document.getElementById("as-categoria").value;
        const catNueva = document.getElementById("as-categoria-nueva").value.trim();
        const catFinal = selCat === "__OTRA__" ? catNueva : selCat;

        if (!catFinal) {
            mostrarToast("Escribe el nombre de la nueva categoría.");
            document.getElementById("as-categoria-nueva").focus();
            return;
        }

        const fd = new FormData();
        fd.append("id", document.getElementById("as-id").value);
        fd.append("nombre", document.getElementById("as-nombre").value.trim());
        fd.append("categoria", catFinal);
        fd.append("precio", document.getElementById("as-precio").value);
        fd.append("es_valoracion", document.getElementById("as-valoracion").checked ? "1" : "0");
        fd.append("activo", document.getElementById("as-activo").checked ? "1" : "0");
        fd.append("descripcion", document.getElementById("as-descripcion").value.trim());
        fd.append("imagen_url", document.getElementById("as-imagen").value.trim());

        const archivo = document.getElementById("as-archivo")?.files?.[0];
        if (archivo) {
            fd.append("imagen_archivo", archivo);
        }

        try {
            const res = await fetch(`${API_URL}?accion=servicio_guardar`, {
                method: "POST",
                body: fd
            });
            const data = await res.json();
            if (!res.ok || data.ok === false) {
                throw new Error(data.error || "No se pudo guardar el servicio.");
            }
            document.getElementById("modal-servicio").hidden = true;
            mostrarToast("Servicio guardado con su fotografía.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // Eventos del modal de productos
    document.getElementById("ap-marca")?.addEventListener("change", (e) => {
        const inputNueva = document.getElementById("ap-marca-nueva");
        if (!inputNueva) return;
        if (e.target.value === "__OTRA__") {
            inputNueva.style.display = "block";
            inputNueva.focus();
        } else {
            inputNueva.style.display = "none";
            inputNueva.value = "";
        }
    });

    document.getElementById("ap-categoria")?.addEventListener("change", (e) => {
        const inputNueva = document.getElementById("ap-categoria-nueva");
        if (!inputNueva) return;
        if (e.target.value === "__OTRA__") {
            inputNueva.style.display = "block";
            inputNueva.focus();
        } else {
            inputNueva.style.display = "none";
            inputNueva.value = "";
        }
    });

    document.getElementById("ap-archivo")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        const wrap = document.getElementById("ap-preview-wrap");
        const img = document.getElementById("ap-preview-img");
        if (file && wrap && img) {
            img.src = URL.createObjectURL(file);
            wrap.style.display = "block";
        }
    });

    document.getElementById("btn-nuevo-producto")?.addEventListener("click", () => {
        document.getElementById("modal-producto-titulo").textContent = "Nuevo producto";
        document.getElementById("form-admin-producto").reset();
        document.getElementById("ap-id").value = "0";
        document.getElementById("ap-preview-wrap").style.display = "none";
        actualizarSelectMarcas("A.V.Y.N.A");
        actualizarSelectCategorias("shampoo");
        document.getElementById("modal-producto").hidden = false;
    });

    document.getElementById("form-admin-producto")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const selMarca = document.getElementById("ap-marca").value;
        const marcaNueva = document.getElementById("ap-marca-nueva").value.trim();
        const marcaFinal = selMarca === "__OTRA__" ? marcaNueva : selMarca;

        if (!marcaFinal) {
            mostrarToast("Escribe el nombre de la nueva marca.");
            document.getElementById("ap-marca-nueva").focus();
            return;
        }

        const selCat = document.getElementById("ap-categoria").value;
        const catNueva = document.getElementById("ap-categoria-nueva").value.trim();
        const catFinal = selCat === "__OTRA__" ? catNueva : selCat;

        if (!catFinal) {
            mostrarToast("Escribe el nombre de la nueva categoría.");
            document.getElementById("ap-categoria-nueva").focus();
            return;
        }

        const fd = new FormData();
        fd.append("id", document.getElementById("ap-id").value);
        fd.append("nombre", document.getElementById("ap-nombre").value.trim());
        fd.append("marca", marcaFinal);
        fd.append("categoria", catFinal);
        fd.append("presentacion", document.getElementById("ap-presentacion").value.trim());
        fd.append("precio", document.getElementById("ap-precio").value);
        fd.append("stock", document.getElementById("ap-stock").value);
        fd.append("imagen_url", document.getElementById("ap-imagen").value.trim());
        fd.append("descripcion", document.getElementById("ap-descripcion").value.trim());

        const archivo = document.getElementById("ap-archivo")?.files?.[0];
        if (archivo) {
            fd.append("imagen_archivo", archivo);
        }

        try {
            const res = await fetch(`${API_URL}?accion=producto_guardar`, {
                method: "POST",
                body: fd
            });
            const data = await res.json();
            if (!res.ok || data.ok === false) {
                throw new Error(data.error || "No se pudo guardar el producto.");
            }
            document.getElementById("modal-producto").hidden = true;
            mostrarToast("Producto guardado en inventario y boutique.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });
    
    // 5. Módulo de Ajustes y Configuración
    const aplicarTemaAdmin = (tema) => {
        document.body.dataset.adminTheme = tema;
        localStorage.setItem("yadi_admin_theme", tema);
        document.querySelectorAll(".js-theme-option").forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.theme === tema);
        });
    };

    aplicarTemaAdmin(localStorage.getItem("yadi_admin_theme") || "classic");

    document.querySelectorAll(".js-theme-option").forEach((btn) => {
        btn.addEventListener("click", () => {
            aplicarTemaAdmin(btn.dataset.theme || "classic");
            mostrarToast("Tema visual aplicado.");
        });
    });

    document.getElementById("adj-sidebar-contraida")?.addEventListener("change", (e) => {
        aplicarEstadoSidebar(e.target.checked);
    });

    document.getElementById("adj-avatar-archivo")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        document.getElementById("adj-avatar-nombre-archivo").textContent = file.name;
        document.getElementById("adj-avatar-preview").src = URL.createObjectURL(file);
    });

    document.getElementById("form-admin-perfil")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append("nombre", document.getElementById("adj-nombre").value.trim());
        fd.append("telefono", document.getElementById("adj-telefono").value.trim());

        const archivo = document.getElementById("adj-avatar-archivo")?.files?.[0];
        if (archivo) {
            fd.append("avatar_archivo", archivo);
        }

        try {
            const res = await fetch(`${API_URL}?accion=perfil_guardar`, {
                method: "POST",
                body: fd
            });
            const data = await res.json();
            if (!res.ok || data.ok === false) {
                throw new Error(data.error || "No se pudo actualizar el perfil.");
            }

            const topNombre = document.getElementById("topbar-admin-nombre");
            if (topNombre) topNombre.textContent = data.nombre;

            const topAvatar = document.getElementById("topbar-user-avatar");
            if (topAvatar && data.avatar_url) {
                topAvatar.innerHTML = `<img src="../${esc(data.avatar_url)}?t=${Date.now()}" alt="${esc(data.nombre)}">`;
            }

            mostrarToast("Perfil y foto actualizados correctamente.");
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    document.getElementById("form-admin-password")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const actual = document.getElementById("adj-pass-actual").value;
        const nueva = document.getElementById("adj-pass-nueva").value;
        const confirmar = document.getElementById("adj-pass-confirmar").value;

        if (nueva !== confirmar) {
            mostrarToast("La nueva contraseña y su confirmación no coinciden.");
            return;
        }

        try {
            await apiAdmin("password_cambiar", {
                password_actual: actual,
                password_nueva: nueva
            });
            document.getElementById("form-admin-password").reset();
            mostrarToast("Contraseña actualizada con éxito.");
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // Umbral de stock bajo
    const inputStockMin = document.getElementById("adj-stock-minimo");
    if (inputStockMin) {
        inputStockMin.value = localStorage.getItem("yadi_stock_minimo") || "5";
    }

    document.getElementById("btn-guardar-stock-min")?.addEventListener("click", () => {
        const val = Math.max(1, Number(inputStockMin?.value || 5));
        localStorage.setItem("yadi_stock_minimo", String(val));
        mostrarToast(`Alerta de stock bajo configurada a ${val} piezas.`);
    });

    // Descarga de reportes CSV para Excel
    const descargarCSV = (nombreArchivo, filas) => {
        const csv = "\uFEFF" + filas.map((f) => f.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = nombreArchivo;
        a.click();
        URL.revokeObjectURL(url);
    };

    document.getElementById("btn-exportar-citas")?.addEventListener("click", () => {
        const filas = [
            ["ID", "Clienta", "Teléfono", "Servicio", "Fecha", "Hora", "Modalidad", "Especialista", "Estado"],
            ...estado.citas.map((c) => [
                c.id,
                c.nombre_cliente,
                c.telefono,
                c.servicio_nombre,
                c.fecha,
                c.hora,
                c.modalidad,
                c.estilista,
                c.estado
            ])
        ];
        descargarCSV(`citas_yady_estudio_${new Date().toISOString().slice(0, 10)}.csv`, filas);
        mostrarToast("Reporte de citas descargado.");
    });

    document.getElementById("btn-exportar-productos")?.addEventListener("click", () => {
        const filas = [
            ["ID", "Producto", "Marca", "Categoría", "Presentación", "Precio MXN", "Stock"],
            ...estado.productos.map((p) => [
                p.id,
                p.nombre,
                p.marca,
                p.categoria,
                p.presentacion,
                p.precio,
                p.stock
            ])
        ];
        descargarCSV(`inventario_yady_estudio_${new Date().toISOString().slice(0, 10)}.csv`, filas);
        mostrarToast("Inventario descargado.");
    });

    // 6. Módulo de Lookbook / Galería
    const actualizarSelectCategoriasLookbook = (catSeleccionada = "Colorimetría y balayage") => {
        const selCat = document.getElementById("al-categoria");
        const inputNueva = document.getElementById("al-categoria-nueva");
        if (!selCat) return;

        const base = [
            "Colorimetría y balayage",
            "Corte y diseño de imagen",
            "Peinados y eventos",
            "Maquillaje profesional",
            "Tratamientos capilares"
        ];
        const deLooks = (estado.lookbook || [])
            .map((l) => (l.categoria || "").trim())
            .filter(Boolean);
        const unicas = Array.from(new Set([...base, ...deLooks]));

        selCat.innerHTML =
            unicas.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("") +
            `<option value="__OTRA__">+ Agregar otra categoría...</option>`;

        if (unicas.includes(catSeleccionada)) {
            selCat.value = catSeleccionada;
            if (inputNueva) {
                inputNueva.style.display = "none";
                inputNueva.value = "";
            }
        } else {
            selCat.value = "__OTRA__";
            if (inputNueva) {
                inputNueva.style.display = "block";
                inputNueva.value = catSeleccionada;
            }
        }
    };

    const obtenerImgLook = (l) => {
        const raw = (l.imagen_url || "img/salon.jpg").trim();
        return raw.startsWith("http") || raw.startsWith("../") ? raw : `../${raw}`;
    };

    const renderizarLookbook = () => {
        actualizarSelectCategoriasLookbook("Colorimetría y balayage");

        const selServ = document.getElementById("al-servicio");
        if (selServ) {
            selServ.innerHTML =
                `<option value="">-- Seleccionar automáticamente --</option>` +
                estado.servicios
                    .filter((s) => Number(s.activo) === 1)
                    .map((s) => `<option value="${esc(s.clave)}">${esc(s.nombre)}</option>`)
                    .join("");
        }

        const tbody = document.getElementById("tabla-lookbook-body");
        if (!tbody) return;

        const lista = estado.lookbook || [];
        tbody.innerHTML = lista.length
            ? lista
                  .map((l) => {
                      const servObj = estado.servicios.find((s) => s.clave === l.servicio_clave);
                      const nomServ = servObj ? servObj.nombre : l.servicio_clave || "Consulta general";
                      return `
                      <tr>
                          <td>
                              <div style="display:flex; align-items:center; gap:0.75rem;">
                                  <img src="${esc(obtenerImgLook(l))}" onerror="this.src='../img/salon.jpg'" alt="${esc(l.titulo)}" class="srv-table-thumb">
                                  <div>
                                      <strong>${esc(l.titulo)}</strong>
                                      <span class="cell-sub">${esc(l.descripcion)}</span>
                                  </div>
                              </div>
                          </td>
                          <td>${esc(l.categoria)}</td>
                          <td><strong>${esc(nomServ)}</strong></td>
                          <td>${Number(l.activo) ? '<span class="badge-estado badge-CONFIRMADA">Visible</span>' : '<span class="badge-estado badge-CANCELADA">Oculto</span>'}</td>
                          <td>
                              <div class="acciones-cell">
                                  <button type="button" class="btn-icon-sm js-edit-look" data-id="${l.id}" title="Editar estilo">
                                      <i class="fa-solid fa-pen"></i> Editar
                                  </button>
                                  <button type="button" class="btn-danger-sm js-delete-look" data-id="${l.id}" data-titulo="${esc(l.titulo)}" title="Eliminar estilo">
                                      <i class="fa-solid fa-trash-can"></i>
                                  </button>
                              </div>
                          </td>
                      </tr>`;
                  })
                  .join("")
            : `<tr><td colspan="5" class="empty-cell">Aún no hay estilos publicados en el Lookbook.</td></tr>`;
    };

    document.getElementById("tabla-lookbook-body")?.addEventListener("click", async (e) => {
        const btnEdit = e.target.closest(".js-edit-look");
        if (btnEdit) {
            const look = (estado.lookbook || []).find((l) => Number(l.id) === Number(btnEdit.dataset.id));
            if (!look) return;

            document.getElementById("modal-lookbook-titulo").textContent = "Editar estilo del Lookbook";
            document.getElementById("al-id").value = look.id;
            document.getElementById("al-titulo").value = look.titulo;
            actualizarSelectCategoriasLookbook(look.categoria || "Colorimetría y balayage");
            document.getElementById("al-servicio").value = look.servicio_clave || "";
            document.getElementById("al-activo").checked = Number(look.activo) === 1;
            document.getElementById("al-descripcion").value = look.descripcion || "";
            document.getElementById("al-imagen").value = look.imagen_url || "";
            document.getElementById("al-archivo").value = "";
            document.getElementById("al-archivo-nombre").textContent = "Seleccionar foto desde tu equipo (JPG, PNG, WEBP)";
            document.getElementById("al-preview-img").src = obtenerImgLook(look);
            document.getElementById("modal-lookbook").hidden = false;
            return;
        }

        const btnDelete = e.target.closest(".js-delete-look");
        if (btnDelete) {
            const id = Number(btnDelete.dataset.id);
            const titulo = btnDelete.dataset.titulo || "este estilo";

            if (!confirm(`¿Seguro que deseas eliminar "${titulo}" de la base de datos y del Lookbook público?`)) {
                return;
            }

            try {
                await apiAdmin("lookbook_eliminar", { id });
                mostrarToast(`"${titulo}" eliminado del Lookbook.`);
                await cargarTodo();
            } catch (err) {
                mostrarToast(err.message);
            }
        }
    });

    document.getElementById("al-archivo")?.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        document.getElementById("al-archivo-nombre").textContent = file.name;
        document.getElementById("al-preview-img").src = URL.createObjectURL(file);
    });

    document.getElementById("al-imagen")?.addEventListener("input", (e) => {
        const val = e.target.value.trim();
        if (!val) return;
        document.getElementById("al-preview-img").src =
            val.startsWith("http") || val.startsWith("../") ? val : `../${val}`;
    });

    document.getElementById("al-categoria")?.addEventListener("change", (e) => {
        const inputNueva = document.getElementById("al-categoria-nueva");
        if (!inputNueva) return;
        if (e.target.value === "__OTRA__") {
            inputNueva.style.display = "block";
            inputNueva.focus();
        } else {
            inputNueva.style.display = "none";
            inputNueva.value = "";
        }
    });

    document.getElementById("btn-nuevo-look")?.addEventListener("click", () => {
        document.getElementById("modal-lookbook-titulo").textContent = "Nuevo estilo en Lookbook";
        document.getElementById("form-admin-lookbook").reset();
        document.getElementById("al-id").value = "0";
        document.getElementById("al-activo").checked = true;
        document.getElementById("al-archivo-nombre").textContent = "Seleccionar foto desde tu equipo (JPG, PNG, WEBP)";
        document.getElementById("al-preview-img").src = "../img/salon.jpg";
        actualizarSelectCategoriasLookbook("Colorimetría y balayage");
        document.getElementById("modal-lookbook").hidden = false;
    });

    document.getElementById("form-admin-lookbook")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const selCat = document.getElementById("al-categoria").value;
        const catNueva = document.getElementById("al-categoria-nueva").value.trim();
        const catFinal = selCat === "__OTRA__" ? catNueva : selCat;

        if (!catFinal) {
            mostrarToast("Escribe el nombre de la nueva categoría.");
            document.getElementById("al-categoria-nueva").focus();
            return;
        }

        const fd = new FormData();
        fd.append("id", document.getElementById("al-id").value);
        fd.append("titulo", document.getElementById("al-titulo").value.trim());
        fd.append("categoria", catFinal);
        fd.append("servicio_clave", document.getElementById("al-servicio").value);
        fd.append("activo", document.getElementById("al-activo").checked ? "1" : "0");
        fd.append("descripcion", document.getElementById("al-descripcion").value.trim());
        fd.append("imagen_url", document.getElementById("al-imagen").value.trim());

        const archivo = document.getElementById("al-archivo")?.files?.[0];
        if (archivo) {
            fd.append("imagen_archivo", archivo);
        }

        try {
            const res = await fetch(`${API_URL}?accion=lookbook_guardar`, {
                method: "POST",
                body: fd
            });
            const data = await res.json();
            if (!res.ok || data.ok === false) {
                throw new Error(data.error || "No se pudo guardar el estilo.");
            }
            document.getElementById("modal-lookbook").hidden = true;
            mostrarToast("Estilo guardado en el Lookbook.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // Arranque
    cargarTodo();
})();