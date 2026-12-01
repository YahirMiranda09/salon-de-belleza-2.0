(() => {
    "use strict";

    const API_URL = "../api/empleado.php";
    const AUTH_URL = "../api/auth.php";

    let datos = {
        nombre_estilista: "",
        kpis: {},
        citas: [],
        servicios: [],
        productos: [],
        perfil: null
    };

    const toast = document.getElementById("emp-toast");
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

    const apiEmp = async (accion, payload = null) => {
        const opts = payload
            ? {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload)
              }
            : {};

        const res = await fetch(`${API_URL}?accion=${accion}`, opts);
        const json = await res.json();
        if (!res.ok || json.ok === false) {
            throw new Error(json.error || "Error al conectar con el servidor.");
        }
        return json;
    };

    // 1. Navegación lateral y responsive
    const sidebar = document.getElementById("emp-sidebar");
    const backdrop = document.getElementById("emp-backdrop");
    const topbarTitulo = document.getElementById("topbar-titulo");
    const navTabs = Array.from(document.querySelectorAll(".nav-tab"));
    const secciones = Array.from(document.querySelectorAll(".emp-section"));

    navTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.section;
            secciones.forEach((s) => s.classList.toggle("is-active", s.id === target));
            navTabs.forEach((t) => {
                const act = t === tab;
                t.classList.toggle("is-active", act);
                if (act && topbarTitulo) {
                    topbarTitulo.textContent = t.querySelector("span")?.textContent || "Panel";
                }
            });
            sidebar?.classList.remove("is-open");
            if (backdrop) backdrop.hidden = true;
        });
    });

    document.getElementById("btn-sidebar-toggle")?.addEventListener("click", () => {
        sidebar?.classList.add("is-open");
        if (backdrop) backdrop.hidden = false;
    });

    backdrop?.addEventListener("click", () => {
        sidebar?.classList.remove("is-open");
        backdrop.hidden = true;
    });

    // Cerrar sesión con despedida
    document.getElementById("btn-emp-logout")?.addEventListener("click", async () => {
        const nombre =
            document.querySelector(".user-meta strong")?.textContent.trim() || "Especialista";
        sessionStorage.setItem("yadi_despedida", nombre);
        localStorage.removeItem("yadi_sesion_activa");

        try {
            await fetch(`${AUTH_URL}?accion=logout`);
        } catch {}

        window.location.replace("../login.html");
    });

    // 2. Renderizado de vistas
    const renderizarKPIs = () => {
        const { kpis } = datos;
        document.getElementById("kpi-emp-hoy").textContent = kpis.citas_hoy ?? 0;
        document.getElementById("kpi-emp-pendientes").textContent = kpis.pendientes ?? 0;
        document.getElementById("kpi-emp-completadas").textContent = kpis.completadas ?? 0;
        document.getElementById("kpi-emp-stock").textContent = kpis.productos_disponibles ?? 0;
        document.getElementById("badge-emp-pendientes").textContent = kpis.pendientes ?? 0;
    };

    const renderizarCitas = () => {
        const texto = (document.getElementById("filtro-emp-texto")?.value || "").toLowerCase().trim();
        const asig = document.getElementById("filtro-emp-asignacion")?.value || "TODAS";
        const est = document.getElementById("filtro-emp-estado")?.value || "TODOS";

        const filtradas = datos.citas.filter((c) => {
            const esLibre = c.estilista === "Sin preferencia";
            const okAsig =
                asig === "TODAS" ||
                (asig === "DISPONIBLES" && esLibre) ||
                (asig === "MIAS" && !esLibre);
            const okEst = est === "TODOS" || c.estado === est;
            const okTxt =
                !texto ||
                c.nombre_cliente.toLowerCase().includes(texto) ||
                c.servicio_nombre.toLowerCase().includes(texto) ||
                c.telefono.includes(texto);

            return okAsig && okEst && okTxt;
        });

        const tbody = document.getElementById("tabla-emp-citas");
        tbody.innerHTML = filtradas.length
            ? filtradas
                  .map((c) => {
                      const esLibre = c.estilista === "Sin preferencia";
                      return `
                    <tr data-cita-id="${c.id}">
                        <td>
                            <strong>${esc(c.nombre_cliente)}</strong>
                            <span class="cell-sub">${esc(c.telefono)}</span>
                        </td>
                        <td>
                            <strong>${esc(c.servicio_nombre)}</strong>
                            ${c.notas ? `<span class="cell-sub">Nota: ${esc(c.notas)}</span>` : ""}
                        </td>
                        <td>
                            <strong>${esc(c.fecha)}</strong>
                            <span class="cell-sub">${esc(c.hora)}</span>
                        </td>
                        <td>${esc(c.modalidad)}</td>
                        <td>
                            ${
                                esLibre
                                    ? `<button type="button" class="btn-primary-sm js-tomar-cita">Tomar cita</button>`
                                    : `<span class="badge-estado badge-CONFIRMADA">${esc(c.estilista)}</span>`
                            }
                        </td>
                        <td>
                            <select class="inline-select js-emp-estado">
                                ${["PENDIENTE", "CONFIRMADA", "COMPLETADA", "CANCELADA"]
                                    .map(
                                        (st) =>
                                            `<option value="${st}" ${c.estado === st ? "selected" : ""}>${st}</option>`
                                    )
                                    .join("")}
                            </select>
                        </td>
                        <td>
                            <div class="acciones-cell">
                                <button type="button" class="btn-icon-sm js-abrir-notas" title="Agregar nota técnica">
                                    <i class="fa-solid fa-file-pen"></i>
                                </button>
                                <a class="btn-icon-sm" target="_blank" rel="noopener noreferrer"
                                   href="https://wa.me/52${esc(c.telefono)}?text=${encodeURIComponent(
                                       `Hola ${c.nombre_cliente}, te saluda ${datos.nombre_estilista} de YADY ESTUDIO respecto a tu cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                                   )}" title="WhatsApp a clienta">
                                    <i class="fab fa-whatsapp"></i>
                                </a>
                            </div>
                        </td>
                    </tr>`;
                  })
                  .join("")
            : `<tr><td colspan="7" class="empty-cell">No hay citas con los filtros seleccionados.</td></tr>`;
    };

    const renderizarServicios = () => {
        const tbody = document.getElementById("tabla-emp-servicios");
        tbody.innerHTML = datos.servicios
            .map(
                (s) => `
            <tr>
                <td><strong>${esc(s.nombre)}</strong></td>
                <td>${esc(s.categoria)}</td>
                <td>${esc(s.descripcion)}</td>
                <td><strong>${
                    Number(s.es_valoracion)
                        ? "Previa valoración"
                        : "$" + Number(s.precio).toLocaleString("es-MX") + " MXN"
                }</strong></td>
            </tr>`
            )
            .join("");
    };

    const renderizarProductos = () => {
        const tbody = document.getElementById("tabla-emp-productos");
        tbody.innerHTML = datos.productos
            .map((p) => {
                const stock = Number(p.stock);
                const badge =
                    stock > 5
                        ? `<span class="badge-estado badge-CONFIRMADA">Disponible (${stock})</span>`
                        : stock > 0
                        ? `<span class="badge-estado badge-PENDIENTE">Pocas piezas (${stock})</span>`
                        : `<span class="badge-estado badge-CANCELADA">Agotado</span>`;

                return `
                <tr>
                    <td><strong>${esc(p.nombre)}</strong></td>
                    <td>${esc(p.marca)}</td>
                    <td>${esc(p.presentacion)}</td>
                    <td><strong>$${Number(p.precio).toLocaleString("es-MX")} MXN</strong></td>
                    <td>${badge}</td>
                </tr>`;
            })
            .join("");
    };

    const renderizarPerfil = () => {
        const p = datos.perfil;
        if (!p) return;
        document.getElementById("ep-nombre").value = `${p.nombre} ${p.apellido_paterno} ${p.apellido_materno || ""}`.trim();
        document.getElementById("ep-correo").value = p.correo || "";
        document.getElementById("ep-telefono").value = p.telefono || "";
    };

    const cargarTodo = async () => {
        try {
            const res = await apiEmp("resumen");
            datos = { ...datos, ...res };
            renderizarKPIs();
            renderizarCitas();
            renderizarServicios();
            renderizarProductos();
            renderizarPerfil();
        } catch (err) {
            mostrarToast(err.message);
        }
    };

    // 3. Eventos de citas y notas técnicas
    document.getElementById("filtro-emp-texto")?.addEventListener("input", renderizarCitas);
    document.getElementById("filtro-emp-asignacion")?.addEventListener("change", renderizarCitas);
    document.getElementById("filtro-emp-estado")?.addEventListener("change", renderizarCitas);

    const modalNotas = document.getElementById("modal-notas");

    document.getElementById("tabla-emp-citas")?.addEventListener("change", async (e) => {
        if (!e.target.classList.contains("js-emp-estado")) return;
        const tr = e.target.closest("tr[data-cita-id]");
        const id = Number(tr.dataset.citaId);
        const cita = datos.citas.find((c) => Number(c.id) === id);
        if (!cita) return;

        try {
            await apiEmp("cita_actualizar", {
                id,
                estado: e.target.value,
                notas: cita.notas || "",
                tomar_cita: cita.estilista === "Sin preferencia"
            });
            mostrarToast("Estado de cita actualizado.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    document.getElementById("tabla-emp-citas")?.addEventListener("click", async (e) => {
        const tr = e.target.closest("tr[data-cita-id]");
        if (!tr) return;
        const id = Number(tr.dataset.citaId);
        const cita = datos.citas.find((c) => Number(c.id) === id);
        if (!cita) return;

        if (e.target.closest(".js-tomar-cita")) {
            try {
                await apiEmp("cita_actualizar", {
                    id,
                    estado: cita.estado === "PENDIENTE" ? "CONFIRMADA" : cita.estado,
                    notas: cita.notas || "",
                    tomar_cita: true
                });
                mostrarToast("Cita asignada a tu agenda.");
                await cargarTodo();
            } catch (err) {
                mostrarToast(err.message);
            }
            return;
        }

        if (e.target.closest(".js-abrir-notas")) {
            document.getElementById("en-cita-id").value = cita.id;
            document.getElementById("en-cita-resumen").textContent =
                `${cita.nombre_cliente} — ${cita.servicio_nombre} (${cita.fecha}, ${cita.hora})`;
            document.getElementById("en-estado").value = cita.estado;
            document.getElementById("en-notas").value = cita.notas || "";
            modalNotas.hidden = false;
        }
    });

    document.getElementById("btn-cerrar-modal-notas")?.addEventListener("click", () => {
        modalNotas.hidden = true;
    });
    document.getElementById("btn-cancelar-notas")?.addEventListener("click", () => {
        modalNotas.hidden = true;
    });

    document.getElementById("form-emp-notas")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = Number(document.getElementById("en-cita-id").value);
        try {
            await apiEmp("cita_actualizar", {
                id,
                estado: document.getElementById("en-estado").value,
                notas: document.getElementById("en-notas").value.trim(),
                tomar_cita: true
            });
            modalNotas.hidden = true;
            mostrarToast("Ficha técnica guardada.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // 4. Actualizar perfil
    document.getElementById("ep-telefono")?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    document.getElementById("form-emp-perfil")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await apiEmp("perfil_actualizar", {
                telefono: document.getElementById("ep-telefono").value.trim(),
                pass_actual: document.getElementById("ep-pass-actual").value,
                pass_nueva: document.getElementById("ep-pass-nueva").value
            });
            document.getElementById("ep-pass-actual").value = "";
            document.getElementById("ep-pass-nueva").value = "";
            mostrarToast("Datos de perfil actualizados.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    cargarTodo();
})();