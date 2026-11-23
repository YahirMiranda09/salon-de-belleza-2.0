(() => {
    "use strict";

    const STORAGE_KEY = "yadi_citas_demo";
    const WHATSAPP_NUM = "527153050047";

    const formCita = document.getElementById("form-cita");
    const msgBox = document.getElementById("cita-mensaje");
    const inputNombre = document.getElementById("cita-nombre");
    const inputTelefono = document.getElementById("cita-telefono");
    const inputCorreo = document.getElementById("cita-correo");
    const selectServicio = document.getElementById("cita-servicio");
    const selectEstilista = document.getElementById("cita-estilista");
    const selectModalidad = document.getElementById("cita-modalidad");
    const inputFecha = document.getElementById("cita-fecha");
    const selectHora = document.getElementById("cita-hora");
    const inputNotas = document.getElementById("cita-notas");
    const btnWhatsApp = document.getElementById("btn-cita-whatsapp");

    if (!formCita) return;

    const mostrarAviso = (texto, tipo = "error") => {
        if (!msgBox) return;
        msgBox.textContent = texto;
        msgBox.className = `cita-mensaje ${tipo}`;
        msgBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    const limpiarAviso = () => {
        if (!msgBox) return;
        msgBox.textContent = "";
        msgBox.className = "cita-mensaje";
    };

    // 1. Establecer fecha mínima (hoy) en el selector de fecha
    const configurarFechaMinima = () => {
        if (!inputFecha) return;
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, "0");
        const dd = String(hoy.getDate()).padStart(2, "0");
        inputFecha.min = `${yyyy}-${mm}-${dd}`;
    };

    // 2. Preseleccionar el servicio si viene desde servicios.html?servicio=...
    const preseleccionarServicioDesdeURL = () => {
        if (!selectServicio) return;
        const params = new URLSearchParams(window.location.search);
        const servicioParam = params.get("servicio");
        if (!servicioParam) return;

        const opcionExiste = Array.from(selectServicio.options).some(
            (opt) => opt.value === servicioParam
        );
        if (opcionExiste) {
            selectServicio.value = servicioParam;
        }
    };

    // 3. Autocompletar datos si hay una sesión activa
    const autocompletarSesion = async () => {
        try {
            let usuario = null;
            if (typeof window.apiFetch === "function") {
                const res = await window.apiFetch("api/auth.php?accion=sesion");
                usuario = res.usuario;
            } else {
                usuario = JSON.parse(localStorage.getItem("yadi_sesion_activa") || "null");
            }

            if (usuario) {
                if (inputNombre && !inputNombre.value) {
                    inputNombre.value = `${usuario.nombre || ""} ${usuario.apellidos || ""}`.trim();
                }
                if (inputCorreo && !inputCorreo.value && usuario.correo) {
                    inputCorreo.value = usuario.correo;
                }
            }
        } catch {
            // Continuar como invitado
        }
    };

    // 4. Obtener y validar los datos del formulario
    const obtenerDatosCita = () => {
        const nombre = inputNombre?.value.trim() || "";
        const telefono = inputTelefono?.value.trim() || "";
        const correo = inputCorreo?.value.trim() || "";
        const servicioValor = selectServicio?.value || "";
        const servicioTexto =
            selectServicio?.options[selectServicio.selectedIndex]?.text || "";
        const estilista = selectEstilista?.value || "Sin preferencia";
        const modalidad = selectModalidad?.value || "En sucursal (Centro)";
        const fecha = inputFecha?.value || "";
        const hora = selectHora?.value || "";
        const notas = inputNotas?.value.trim() || "";

        if (!nombre) {
            return { error: "Por favor ingresa tu nombre completo." };
        }
        if (!telefono || telefono.replace(/\D/g, "").length < 8) {
            return { error: "Ingresa un número de teléfono o WhatsApp válido (mínimo 8 dígitos)." };
        }
        if (!servicioValor) {
            return { error: "Selecciona el servicio que deseas agendar." };
        }
        if (!fecha) {
            return { error: "Elige una fecha preferida para tu cita." };
        }
        if (inputFecha?.min && fecha < inputFecha.min) {
            return { error: "La fecha seleccionada no puede ser anterior a hoy." };
        }
        if (!hora) {
            return { error: "Selecciona un horario disponible." };
        }

        return {
            datos: {
                id: Date.now(),
                nombre,
                telefono,
                correo,
                servicio: servicioValor,
                servicio_nombre: servicioTexto,
                estilista,
                modalidad,
                fecha,
                hora,
                notas,
                estado: "PENDIENTE",
                creada_en: new Date().toISOString()
            }
        };
    };

    // 5. Guardar cita localmente y enviar a backend si está activo
    const registrarCita = async (cita) => {
        const guardadas = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        guardadas.unshift(cita);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(guardadas));

        if (typeof window.apiFetch === "function") {
            await window.apiFetch("api/citas.php?accion=crear", {
                method: "POST",
                body: JSON.stringify(cita)
            });
        }
    };

    // 6. Construir enlace de WhatsApp con el resumen de la cita
    const construirUrlWhatsApp = (cita) => {
        const lineas = [
            "Hola YADY ESTUDIO, me gustaría solicitar una cita con los siguientes datos:",
            "",
            `• Nombre: ${cita.nombre}`,
            `• Teléfono: ${cita.telefono}`,
            `• Servicio: ${cita.servicio_nombre}`,
            `• Especialista: ${cita.estilista}`,
            `• Modalidad: ${cita.modalidad}`,
            `• Fecha: ${cita.fecha}`,
            `• Horario: ${cita.hora}`
        ];

        if (cita.notas) {
            lineas.push(`• Notas: ${cita.notas}`);
        }

        return `https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(lineas.join("\n"))}`;
    };

    // Evento: Envío tradicional del formulario
    formCita.addEventListener("submit", async (e) => {
        e.preventDefault();
        limpiarAviso();

        const { error, datos } = obtenerDatosCita();
        if (error) {
            mostrarAviso(error, "error");
            return;
        }

        try {
            await registrarCita(datos);
            mostrarAviso(
                `¡Solicitud recibida, ${datos.nombre}! Registramos tu cita de ${datos.servicio_nombre} para el ${datos.fecha} a las ${datos.hora}. Te confirmaremos a la brevedad.`,
                "exito"
            );
            formCita.reset();
            configurarFechaMinima();
        } catch (err) {
            mostrarAviso(err.message || "No se pudo registrar la cita. Intenta de nuevo.", "error");
        }
    });

    // Evento: Enviar solicitud directamente por WhatsApp
    btnWhatsApp?.addEventListener("click", async () => {
        limpiarAviso();

        const { error, datos } = obtenerDatosCita();
        if (error) {
            mostrarAviso(error, "error");
            return;
        }

        try {
            await registrarCita(datos);
        } catch {
            // Aunque falle el guardado local/remoto, permitir abrir WhatsApp
        }

        const url = construirUrlWhatsApp(datos);
        window.open(url, "_blank", "noopener,noreferrer");
        mostrarAviso(
            "Abriendo WhatsApp con los datos de tu cita para confirmación directa.",
            "exito"
        );
    });

    // Inicialización
    configurarFechaMinima();
    preseleccionarServicioDesdeURL();
    autocompletarSesion();
})();