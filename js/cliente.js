(() => {
    "use strict";

    const API_URL = "../api/cliente.php";
    const AUTH_URL = "../api/auth.php";
    const FAVS_KEY = "yadi_lookbook_favoritos";
    const CART_KEY = "yadi_boutique_carrito";
    const WHATSAPP_NUM = "527153050047";

    const PLACEHOLDER_CLI =
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">' +
            '<rect width="120" height="120" fill="#EAE5D9"/>' +
            '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
            'font-family="Georgia, serif" font-size="11" fill="#8C7A5B">YADY</text></svg>'
        );

    const LOOKS_CATALOGO = {
        "look-1": { titulo: "Balayage Miel Dorado", categoria: "Coloración", servicio: "mechas", img: "../img/balayage.jpg" },
        "look-2": { titulo: "Corte Bob Texturizado", categoria: "Cabello", servicio: "corte-dama", img: "../img/corte.jpg" },
        "look-3": { titulo: "Maquillaje Social Glam", categoria: "Maquillaje", servicio: "maquillaje", img: "../img/maquillaje.jpg" },
        "look-4": { titulo: "Ondas Hollywood & Brillo", categoria: "Peinados", servicio: "peinados", img: "../img/peinado.jpg" },
        "look-5": { titulo: "Babylights Rubio Platinado", categoria: "Coloración", servicio: "rayos", img: "../img/rayos.jpg" },
        "look-6": { titulo: "Hidratación Seda Capilar", categoria: "Tratamientos", servicio: "tratamientos", img: "../img/tratamiento.jpg" }
    };

    let estado = {
        perfil: null,
        citas: [],
        servicios: []
    };

    const toast = document.getElementById("cli-toast");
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

    const obtenerClaveUsuario = (base) =>
        estado.perfil?.id ? `${base}_${estado.perfil.id}` : `${base}_guest`;

    const resolverImgCliente = (src) => {
        if (!src || src === "img/logo2.png") return PLACEHOLDER_CLI;
        if (src.startsWith("data:") || src.startsWith("http") || src.startsWith("../")) {
            return src;
        }
        return `../${src}`;
    };

    const apiCli = async (accion, payload = null) => {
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
    const sidebar = document.getElementById("cli-sidebar");
    const backdrop = document.getElementById("cli-backdrop");
    const topbarTitulo = document.getElementById("topbar-titulo");
    const navTabs = Array.from(document.querySelectorAll(".nav-tab"));
    const secciones = Array.from(document.querySelectorAll(".cli-section"));

    navTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.section;
            secciones.forEach((s) => s.classList.toggle("is-active", s.id === target));
            navTabs.forEach((t) => {
                const act = t === tab;
                t.classList.toggle("is-active", act);
                if (act && topbarTitulo) {
                    topbarTitulo.textContent = t.querySelector("span")?.textContent || "Mi espacio";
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

    document.getElementById("btn-cli-logout")?.addEventListener("click", async () => {
        const nombre = estado.perfil?.nombre || "Clienta";
        sessionStorage.setItem("yadi_despedida", nombre);
        localStorage.removeItem("yadi_sesion_activa");

        try {
            await fetch(`${AUTH_URL}?accion=logout`);
        } catch {}

        window.location.replace("../login.html");
    });

    // 2. Renderizado de Citas y Resumen Superior
    const renderizarCitas = () => {
        const activas = estado.citas.filter(
            (c) => c.estado === "PENDIENTE" || c.estado === "CONFIRMADA"
        );
        const completadas = estado.citas.filter((c) => c.estado === "COMPLETADA");

        document.getElementById("badge-cli-activas").textContent = activas.length;
        document.getElementById("kpi-cli-completadas").textContent = completadas.length;

        const proxTitulo = document.getElementById("proxima-titulo");
        const proxDetalle = document.getElementById("proxima-detalle");
        if (activas.length > 0) {
            const prox = [...activas].sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
            proxTitulo.textContent = `${prox.servicio_nombre.split("—")[0].trim()} · ${prox.fecha}`;
            proxDetalle.textContent = `Horario: ${prox.hora} • Especialista: ${prox.estilista} (${prox.estado})`;
        } else {
            proxTitulo.textContent = "Sin citas próximas agendadas";
            proxDetalle.textContent = "Reserva tu próximo cambio de imagen o tratamiento capilar en segundos.";
        }

        const tbody = document.getElementById("tabla-cli-citas");
        tbody.innerHTML = estado.citas.length
            ? estado.citas
                  .map((c) => {
                      const puedeCancelar = c.estado === "PENDIENTE" || c.estado === "CONFIRMADA";
                      return `
                    <tr>
                        <td>
                            <strong>${esc(c.servicio_nombre)}</strong>
                            ${c.notas ? `<span class="cell-sub">Notas: ${esc(c.notas)}</span>` : ""}
                        </td>
                        <td><strong>${esc(c.fecha)}</strong><span class="cell-sub">${esc(c.hora)}</span></td>
                        <td>${esc(c.estilista)}</td>
                        <td>${esc(c.modalidad)}</td>
                        <td><span class="badge-estado badge-${esc(c.estado)}">${esc(c.estado)}</span></td>
                        <td>
                            <div class="acciones-cell">
                                <a class="btn-icon-sm" target="_blank" rel="noopener noreferrer"
                                   href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
                                       `Hola YADY ESTUDIO, soy ${c.nombre_cliente}. Consulto sobre mi cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                                   )}" title="Consultar por WhatsApp">
                                    <i class="fab fa-whatsapp"></i>
                                </a>
                                ${
                                    puedeCancelar
                                        ? `<button type="button" class="btn-danger-sm js-cancelar-cita" data-id="${c.id}">Cancelar</button>`
                                        : ""
                                }
                            </div>
                        </td>
                    </tr>`;
                  })
                  .join("")
            : `<tr><td colspan="6" class="empty-cell">Aún no tienes citas registradas. Haz clic en "Agendar cita" para reservar.</td></tr>`;

        const selServ = document.getElementById("cc-servicio");
        if (selServ) {
            selServ.innerHTML =
                `<option value="">Selecciona un servicio...</option>` +
                estado.servicios
                    .map(
                        (s) =>
                            `<option value="${esc(s.clave)}">${esc(s.nombre)} — ${
                                Number(s.es_valoracion)
                                    ? "Previa valoración"
                                    : "Desde $" + Number(s.precio).toLocaleString("es-MX") + " MXN"
                            }</option>`
                    )
                    .join("");
        }
    };

    // 3. Renderizado de Favoritos del Lookbook (aislado por usuario)
    const leerFavoritos = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(obtenerClaveUsuario(FAVS_KEY)) || "[]");
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    const renderizarFavoritos = () => {
        const favs = leerFavoritos();
        document.getElementById("badge-cli-favs").textContent = favs.length;
        document.getElementById("kpi-cli-favs").textContent = favs.length;

        const grid = document.getElementById("cli-favs-grid");
        if (!favs.length) {
            grid.innerHTML = `
                <div class="empty-box" style="grid-column: 1 / -1;">
                    <i class="fa-regular fa-heart"></i>
                    <p>Aún no has guardado estilos en tu Lookbook.</p>
                </div>`;
            return;
        }

        grid.innerHTML = favs
            .map((item, idx) => {
                const info =
                    typeof item === "object" && item !== null
                        ? item
                        : LOOKS_CATALOGO[item] || {
                              titulo: `Estilo guardado #${idx + 1}`,
                              categoria: "Lookbook",
                              servicio: "corte-dama",
                              img: "../img/salon.jpg"
                          };

                const rawId = typeof item === "object" ? item.id : item;
                const imgSrc = resolverImgCliente(info.img || "../img/salon.jpg");

                return `
                <article class="fav-card">
                    <img src="${esc(imgSrc)}" alt="${esc(info.titulo)}" onerror="this.src='${PLACEHOLDER_CLI}'">
                    <div class="fav-card-body">
                        <span class="fav-cat">${esc(info.categoria || "Lookbook")}</span>
                        <h4>${esc(info.titulo)}</h4>
                        <div class="fav-actions">
                            <button type="button" class="btn-primary-sm js-agendar-fav" data-servicio="${esc(info.servicio || "corte-dama")}">
                                Agendar
                            </button>
                            <button type="button" class="btn-outline-sm js-quitar-fav" data-id="${esc(rawId)}">
                                Quitar
                            </button>
                        </div>
                    </div>
                </article>`;
            })
            .join("");
    };

    // 4. Renderizado de Bolsa Boutique (aislado por usuario)
    const leerBolsa = () => {
        try {
            const raw = JSON.parse(localStorage.getItem(obtenerClaveUsuario(CART_KEY)) || "[]");
            return Array.isArray(raw) ? raw : [];
        } catch {
            return [];
        }
    };

    const renderizarBolsa = () => {
        const bolsa = leerBolsa();
        const totalPiezas = bolsa.reduce((acc, p) => acc + (Number(p.cantidad) || 1), 0);
        const subtotal = bolsa.reduce(
            (acc, p) => acc + (Number(p.precio) || 0) * (Number(p.cantidad) || 1),
            0
        );

        document.getElementById("badge-cli-bolsa").textContent = totalPiezas;
        document.getElementById("kpi-cli-bolsa").textContent = totalPiezas;

        const cont = document.getElementById("cli-bolsa-contenido");
        if (!bolsa.length) {
            cont.innerHTML = `
                <div class="empty-box">
                    <i class="fa-solid fa-bag-shopping"></i>
                    <p>Tu bolsa de boutique está vacía por el momento.</p>
                </div>`;
            return;
        }

        const nombreCliente = estado.perfil
            ? `${estado.perfil.nombre} ${estado.perfil.apellido_paterno}`.trim()
            : "Clienta";

        const lineasWa = bolsa.map(
            (p) =>
                `• ${p.cantidad}x ${p.nombre} (${p.marca}) — $${(
                    p.precio * p.cantidad
                ).toLocaleString("es-MX")} MXN`
        );
        const msgWa = [
            `Hola YADY ESTUDIO, soy ${nombreCliente} y me gustaría apartar de la Boutique:`,
            "",
            ...lineasWa,
            "",
            `Subtotal estimado: $${subtotal.toLocaleString("es-MX")} MXN`
        ].join("\n");

        cont.innerHTML = `
            <div class="bolsa-lista">
                ${bolsa
                    .map(
                        (p) => `
                    <div class="bolsa-row">
                        <img src="${esc(resolverImgCliente(p.img))}" onerror="this.src='${PLACEHOLDER_CLI}'" alt="${esc(p.nombre)}">
                        <div class="bolsa-info">
                            <strong>${esc(p.nombre)}</strong>
                            <span class="cell-sub">${esc(p.marca)} &bull; Cantidad: ${Number(p.cantidad)}</span>
                        </div>
                        <strong>$${(Number(p.precio) * Number(p.cantidad)).toLocaleString("es-MX")} MXN</strong>
                    </div>`
                    )
                    .join("")}
            </div>
            <div class="bolsa-resumen-bar">
                <div>
                    <span class="cell-sub">Total estimado (${totalPiezas} piezas)</span>
                    <strong style="font-size:1.2rem;">$${subtotal.toLocaleString("es-MX")} MXN</strong>
                </div>
                <a class="btn-primary-sm" target="_blank" rel="noopener noreferrer"
                   href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}">
                    <i class="fab fa-whatsapp"></i> Apartar pedido por WhatsApp
                </a>
            </div>`;
    };

    // 5. Renderizado de Perfil
    const renderizarPerfil = () => {
        const p = estado.perfil;
        if (!p) return;
        document.getElementById("topbar-nombre").textContent = p.nombre;
        document.getElementById("cp-nombre").value = p.nombre || "";
        document.getElementById("cp-ap-paterno").value = p.apellido_paterno || "";
        document.getElementById("cp-ap-materno").value = p.apellido_materno || "";
        document.getElementById("cp-telefono").value = p.telefono || "";
        document.getElementById("cp-correo").value = p.correo || "";
    };

    const cargarTodo = async () => {
        try {
            const res = await apiCli("resumen");
            estado.perfil = res.perfil;
            estado.citas = res.citas || [];
            estado.servicios = res.servicios || [];

            renderizarPerfil();
            renderizarCitas();
            renderizarFavoritos();
            renderizarBolsa();
        } catch (err) {
            mostrarToast(err.message);
        }
    };

    // 6. Eventos de Modal Nueva Cita (con bloqueo en vivo de horarios ocupados)
    const modalCita = document.getElementById("modal-cli-cita");

    const HORAS_SEMANA = [
        "10:00 AM", "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM",
        "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM", "07:00 PM"
    ];
    const HORAS_DOMINGO = [
        "11:00 AM", "12:00 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"
    ];

    const convertirHora24 = (etiqueta) => {
        const [tiempo, periodo] = etiqueta.split(" ");
        let [h, m] = tiempo.split(":").map(Number);
        if (periodo === "PM" && h !== 12) h += 12;
        if (periodo === "AM" && h === 12) h = 0;
        return h * 60 + m;
    };

    const actualizarDisponibilidadCliente = async () => {
        const inputFecha = document.getElementById("cc-fecha");
        const selEstilista = document.getElementById("cc-estilista");
        const selHora = document.getElementById("cc-hora");
        if (!inputFecha || !selHora) return;

        const fecha = inputFecha.value;
        const estilista = selEstilista?.value || "Sin preferencia";
        const horaPrevia = selHora.value;

        if (!fecha) {
            selHora.innerHTML = `<option value="">Selecciona primero una fecha...</option>`;
            return;
        }

        selHora.disabled = true;
        selHora.innerHTML = `<option value="">Consultando horarios disponibles...</option>`;

        const [anio, mes, dia] = fecha.split("-").map(Number);
        const esDomingo = new Date(anio, mes - 1, dia).getDay() === 0;
        const catalogoHoras = esDomingo ? HORAS_DOMINGO : HORAS_SEMANA;

        let ocupadas = [];
        try {
            const res = await fetch(
                `../api/citas.php?accion=disponibilidad&fecha=${encodeURIComponent(fecha)}&estilista=${encodeURIComponent(estilista)}`
            );
            const data = await res.json();
            if (data.ok && Array.isArray(data.horas_ocupadas)) {
                ocupadas = data.horas_ocupadas;
            }
        } catch {}

        const ahora = new Date();
        const hoyStr = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}`;
        const minutosActuales = ahora.getHours() * 60 + ahora.getMinutes();

        const primerTexto = esDomingo
            ? "Selecciona hora (Domingo: 11:00 AM - 5:00 PM)..."
            : "Selecciona hora...";

        selHora.innerHTML =
            `<option value="">${primerTexto}</option>` +
            catalogoHoras
                .map((h) => {
                    const yaPaso = fecha === hoyStr && convertirHora24(h) <= minutosActuales;
                    const estaOcupada = ocupadas.includes(h);
                    const bloqueada = yaPaso || estaOcupada;
                    const motivo = estaOcupada ? " — Ocupado" : yaPaso ? " — Hora pasada" : "";
                    return `<option value="${h}" ${bloqueada ? "disabled" : ""}>${h}${motivo}</option>`;
                })
                .join("");

        selHora.disabled = false;

        if (horaPrevia && !ocupadas.includes(horaPrevia)) {
            const opt = Array.from(selHora.options).find((o) => o.value === horaPrevia && !o.disabled);
            if (opt) selHora.value = horaPrevia;
        }
    };

    const abrirModalCita = async (servicioPreseleccionado = "") => {
        document.getElementById("form-cli-cita").reset();
        const hoy = new Date().toISOString().split("T")[0];
        const fInput = document.getElementById("cc-fecha");
        fInput.min = hoy;
        fInput.value = hoy;

        if (servicioPreseleccionado) {
            const sel = document.getElementById("cc-servicio");
            if (Array.from(sel.options).some((o) => o.value === servicioPreseleccionado)) {
                sel.value = servicioPreseleccionado;
            }
        }
        modalCita.hidden = false;
        await actualizarDisponibilidadCliente();
    };

    document.getElementById("cc-fecha")?.addEventListener("change", actualizarDisponibilidadCliente);
    document.getElementById("cc-estilista")?.addEventListener("change", actualizarDisponibilidadCliente);

    document.getElementById("btn-abrir-nueva-cita")?.addEventListener("click", () => abrirModalCita());
    document.getElementById("btn-nueva-cita-sec")?.addEventListener("click", () => abrirModalCita());
    document.getElementById("btn-cerrar-cli-cita")?.addEventListener("click", () => {
        modalCita.hidden = true;
    });
    document.getElementById("btn-cancelar-cli-cita")?.addEventListener("click", () => {
        modalCita.hidden = true;
    });

    document.getElementById("form-cli-cita")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await apiCli("cita_crear", {
                servicio_clave: document.getElementById("cc-servicio").value,
                estilista: document.getElementById("cc-estilista").value,
                modalidad: document.getElementById("cc-modalidad").value,
                fecha: document.getElementById("cc-fecha").value,
                hora: document.getElementById("cc-hora").value,
                notas: document.getElementById("cc-notas").value.trim()
            });
            modalCita.hidden = true;
            mostrarToast("¡Cita reservada con éxito!");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
            await actualizarDisponibilidadCliente();
        }
    });

    document.getElementById("tabla-cli-citas")?.addEventListener("click", async (e) => {
        const btnCancelar = e.target.closest(".js-cancelar-cita");
        if (!btnCancelar) return;

        if (!confirm("¿Deseas cancelar esta reservación?")) return;

        try {
            await apiCli("cita_cancelar", { id: Number(btnCancelar.dataset.id) });
            mostrarToast("La cita ha sido cancelada.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    document.getElementById("cli-favs-grid")?.addEventListener("click", (e) => {
        const btnAgendar = e.target.closest(".js-agendar-fav");
        if (btnAgendar) {
            abrirModalCita(btnAgendar.dataset.servicio);
            return;
        }

        const btnQuitar = e.target.closest(".js-quitar-fav");
        if (btnQuitar) {
            const idQuitar = btnQuitar.dataset.id;
            const actuales = leerFavoritos().filter((item) => {
                const idItem = typeof item === "object" ? String(item.id) : String(item);
                return idItem !== idQuitar;
            });
            localStorage.setItem(obtenerClaveUsuario(FAVS_KEY), JSON.stringify(actuales));
            renderizarFavoritos();
            mostrarToast("Estilo eliminado de tus favoritos.");
        }
    });

    // Validaciones en vivo en perfil
    ["cp-nombre", "cp-ap-paterno", "cp-ap-materno"].forEach((id) => {
        document.getElementById(id)?.addEventListener("input", (e) => {
            e.target.value = e.target.value.replace(/\d/g, "");
        });
    });

    document.getElementById("cp-telefono")?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    document.getElementById("form-cli-perfil")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await apiCli("perfil_actualizar", {
                nombre: document.getElementById("cp-nombre").value.trim(),
                apellido_paterno: document.getElementById("cp-ap-paterno").value.trim(),
                apellido_materno: document.getElementById("cp-ap-materno").value.trim(),
                telefono: document.getElementById("cp-telefono").value.trim(),
                pass_actual: document.getElementById("cp-pass-actual").value,
                pass_nueva: document.getElementById("cp-pass-nueva").value
            });
            document.getElementById("cp-pass-actual").value = "";
            document.getElementById("cp-pass-nueva").value = "";
            mostrarToast("Perfil actualizado correctamente.");
            await cargarTodo();
        } catch (err) {
            mostrarToast(err.message);
        }
    });

    // Mostrar / ocultar contraseña en los campos de perfil
    document.querySelectorAll(".btn-toggle-pass").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = btn.closest(".pass-field-wrap")?.querySelector("input");
            if (!input) return;

            const mostrar = input.type === "password";
            input.type = mostrar ? "text" : "password";
            btn.innerHTML = mostrar
                ? '<i class="fa-regular fa-eye-slash"></i>'
                : '<i class="fa-regular fa-eye"></i>';
        });
    });

    cargarTodo();
})();