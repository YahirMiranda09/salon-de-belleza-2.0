(() => {
    "use strict";

    const formCita = document.querySelector("#form-cita, .booking-form, form");
    if (!formCita) return;

    const inputNombre    = formCita.querySelector('#cita-nombre, #nombre, [name="nombre"]');
    const inputTelefono  = formCita.querySelector('#cita-telefono, #telefono, [name="telefono"]');
    const inputCorreo    = formCita.querySelector('#cita-correo, #correo, [name="correo"]');
    const selectServicio = formCita.querySelector('#cita-servicio, #servicio, [name="servicio"]');
    const selectEstilista= formCita.querySelector('#cita-estilista, #estilista, [name="estilista"]');
    const selectModalidad= formCita.querySelector('#cita-modalidad, #modalidad, [name="modalidad"]');
    const inputFecha     = formCita.querySelector('#cita-fecha, #fecha, [name="fecha"]');
    const selectHora     = formCita.querySelector('#cita-hora, #hora, [name="hora"]');
    const inputNotas     = formCita.querySelector('#cita-notas, #notas, [name="notas"]');
    const feedbackBox    = document.getElementById("cita-feedback") || document.getElementById("form-mensaje");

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

    const mostrarMensaje = (texto, tipo = "exito") => {
        if (!feedbackBox) {
            alert(texto);
            return;
        }
        feedbackBox.hidden = false;
        feedbackBox.textContent = texto;
        feedbackBox.style.padding = "0.9rem 1.1rem";
        feedbackBox.style.marginTop = "1rem";
        feedbackBox.style.borderRadius = "4px";
        feedbackBox.style.fontSize = "0.88rem";
        if (tipo === "error") {
            feedbackBox.style.backgroundColor = "#FEE2E2";
            feedbackBox.style.color = "#991B1B";
            feedbackBox.style.border = "1px solid #FCA5A5";
        } else {
            feedbackBox.style.backgroundColor = "#DCFCE7";
            feedbackBox.style.color = "#166534";
            feedbackBox.style.border = "1px solid #86EFAC";
        }
    };

    // 1. Cargar servicios reales desde MySQL
    const cargarServiciosBD = async () => {
        if (!selectServicio) return;
        try {
            const res = await fetch("api/catalogo.php");
            if (!res.ok) return;
            const data = await res.json();
            if (!data.ok || !Array.isArray(data.servicios) || !data.servicios.length) return;

            selectServicio.innerHTML =
                `<option value="">Selecciona un servicio...</option>` +
                data.servicios
                    .map((s) => {
                        const tarifa = Number(s.es_valoracion)
                            ? "Previa valoración"
                            : `Desde $${Number(s.precio).toLocaleString("es-MX")} MXN`;
                        return `<option value="${s.clave}" data-nombre="${s.nombre} — ${tarifa}">${s.nombre} — ${tarifa}</option>`;
                    })
                    .join("");
        } catch {}
    };

    // 2. Consultar horarios ocupados en vivo
    const actualizarHorariosDisponibles = async () => {
        if (!inputFecha || !selectHora) return;

        const fecha = inputFecha.value;
        const estilista = selectEstilista?.value || "Sin preferencia";
        const horaPrevia = selectHora.value;

        if (!fecha) {
            selectHora.innerHTML = `<option value="">Selecciona primero una fecha...</option>`;
            return;
        }

        selectHora.disabled = true;
        selectHora.innerHTML = `<option value="">Verificando disponibilidad...</option>`;

        const [anio, mes, dia] = fecha.split("-").map(Number);
        const esDomingo = new Date(anio, mes - 1, dia).getDay() === 0;
        const listaHoras = esDomingo ? HORAS_DOMINGO : HORAS_SEMANA;

        let ocupadas = [];
        try {
            const res = await fetch(
                `api/citas.php?accion=disponibilidad&fecha=${encodeURIComponent(fecha)}&estilista=${encodeURIComponent(estilista)}`
            );
            const data = await res.json();
            if (data.ok && Array.isArray(data.horas_ocupadas)) {
                ocupadas = data.horas_ocupadas;
            }
        } catch {}

        const ahora = new Date();
        const hoyStr = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, "0")}-${String(ahora.getDate()).padStart(2, "0")}`;
        const minutosActuales = ahora.getHours() * 60 + ahora.getMinutes();

        const encabezado = esDomingo
            ? "Selecciona hora (Domingo: 11:00 AM - 5:00 PM)..."
            : "Selecciona horario preferido...";

        selectHora.innerHTML =
            `<option value="">${encabezado}</option>` +
            listaHoras
                .map((h) => {
                    const yaPaso = fecha === hoyStr && convertirHora24(h) <= minutosActuales;
                    const estaOcupada = ocupadas.includes(h);
                    const bloqueada = yaPaso || estaOcupada;
                    const etiqueta = estaOcupada ? `${h} — Ocupado` : yaPaso ? `${h} — No disponible` : h;
                    return `<option value="${h}" ${bloqueada ? "disabled" : ""}>${etiqueta}</option>`;
                })
                .join("");

        selectHora.disabled = false;

        if (horaPrevia && !ocupadas.includes(horaPrevia)) {
            const opt = Array.from(selectHora.options).find((o) => o.value === horaPrevia && !o.disabled);
            if (opt) selectHora.value = horaPrevia;
        }
    };

    // 3. Autocompletar datos si hay sesión iniciada
    const autocompletarSesion = async () => {
        try {
            const res = await fetch("api/auth.php?accion=sesion");
            const data = await res.json();
            if (data.usuario) {
                const u = data.usuario;
                if (inputNombre && !inputNombre.value) {
                    inputNombre.value = `${u.nombre || ""} ${u.apellidos || ""}`.trim();
                }
                if (inputTelefono && !inputTelefono.value && u.telefono) {
                    inputTelefono.value = u.telefono;
                }
                if (inputCorreo && !inputCorreo.value && u.correo) {
                    inputCorreo.value = u.correo;
                }
            }
        } catch {}
    };

    // 4. Validaciones de entrada y envío al servidor
    inputNombre?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\d/g, "");
    });

    inputTelefono?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    inputFecha?.addEventListener("change", actualizarHorariosDisponibles);
    selectEstilista?.addEventListener("change", actualizarHorariosDisponibles);

    formCita.addEventListener("submit", async (e) => {
        e.preventDefault();

        const optServ = selectServicio?.options[selectServicio.selectedIndex];
        const payload = {
            nombre_cliente: inputNombre?.value.trim() || "",
            telefono: inputTelefono?.value.trim() || "",
            correo: inputCorreo?.value.trim() || "",
            servicio_clave: selectServicio?.value || "",
            servicio_nombre: optServ?.dataset.nombre || optServ?.textContent || "",
            estilista: selectEstilista?.value || "Sin preferencia",
            modalidad: selectModalidad?.value || "En sucursal (Centro)",
            fecha: inputFecha?.value || "",
            hora: selectHora?.value || "",
            notas: inputNotas?.value.trim() || ""
        };

        try {
            const res = await fetch("api/citas.php?accion=crear", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (!res.ok || data.ok === false) {
                mostrarMensaje(data.error || "No se pudo registrar la cita.", "error");
                await actualizarHorariosDisponibles();
                return;
            }

            mostrarMensaje(
                `¡Reservación registrada para el ${payload.fecha} a las ${payload.hora}! Te esperamos en YADY ESTUDIO.`,
                "exito"
            );
            if (selectHora) selectHora.value = "";
            if (inputNotas) inputNotas.value = "";
            await actualizarHorariosDisponibles();
        } catch {
            mostrarMensaje("Error de conexión con el servidor. Verifica que WAMP esté activo.", "error");
        }
    });

    // Arranque inicial
    (async () => {
        await cargarServiciosBD();
        await autocompletarSesion();

        const params = new URLSearchParams(window.location.search);
        const servUrl = params.get("servicio");
        if (servUrl && selectServicio) {
            selectServicio.value = servUrl;
            const estiloElegido = params.get("estilo");
            const inputNotas = document.getElementById("notas");
            if (estiloElegido && inputNotas && !inputNotas.value) {
                inputNotas.value = `Estilo de referencia del Lookbook: ${estiloElegido}`;
            }
        }

        if (inputFecha) {
            const hoy = new Date().toISOString().split("T")[0];
            inputFecha.min = hoy;
            if (!inputFecha.value) inputFecha.value = hoy;
            await actualizarHorariosDisponibles();
        }
    })();
})();