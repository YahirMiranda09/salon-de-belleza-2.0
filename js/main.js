(() => {
    "use strict";

    // Cambia a true cuando ya tengas los archivos .php corriendo en WAMP
    const USAR_BACKEND_PHP = true;
    // Cambia a true cuando ya tengas creadas las carpetas admin/, empleado/ y cliente/
    const PANELES_CREADOS = true;

    // Cuentas de prueba para modo local (contraseña para todas: 123456)
    const USUARIOS_DEMO = [
        { id: 1, nombre: "Yadira", apellidos: "Darío Martínez", rol: "ADMIN", correo: "admin@yadiestudio.com", pass: "123456" },
        { id: 2, nombre: "Carlos", apellidos: "Mendoza Ruiz", rol: "EMPLEADO", correo: "carlos@yadiestudio.com", pass: "123456" },
        { id: 3, nombre: "Ana", apellidos: "Torres Sánchez", rol: "CLIENTE", correo: "cliente@correo.com", pass: "123456" }
    ];

    const rutasPorRol = (rol) => {
        if (!PANELES_CREADOS) return "index.html";
        const ext = USAR_BACKEND_PHP ? "php" : "html";
        if (rol === "ADMIN") return `admin/dashboard.${ext}`;
        if (rol === "EMPLEADO") return `empleado/panel.${ext}`;
        return `cliente/panel.${ext}`;
    };

    // 1. Helper global para peticiones (usa PHP si está activo o simula con localStorage)
    window.apiFetch = async (url, options = {}) => {
        if (!USAR_BACKEND_PHP) {
            return simularBackendLocal(url, options);
        }

        const res = await fetch(url, {
            headers: { "Content-Type": "application/json", ...(options.headers || {}) },
            ...options
        });

        let data;
        try {
            data = await res.json();
        } catch {
            throw new Error("No se pudo conectar con el servidor PHP.");
        }

        if (!res.ok || data.ok === false) {
            throw new Error(data.error || "Error en la operación.");
        }
        return data;
    };

    function simularBackendLocal(url, options) {
        const body = options.body ? JSON.parse(options.body) : {};
        const registrados = JSON.parse(localStorage.getItem("yadi_usuarios_demo") || "[]");
        const todos = [...USUARIOS_DEMO, ...registrados];

        if (url.includes("accion=sesion")) {
            const sesion = JSON.parse(localStorage.getItem("yadi_sesion_activa") || "null");
            return Promise.resolve({ ok: true, usuario: sesion });
        }

        if (url.includes("accion=login")) {
            const user = todos.find(
                (u) => u.correo.toLowerCase() === body.correo.toLowerCase() && u.pass === body.contrasena
            );
            if (!user) {
                return Promise.reject(new Error("Correo o contraseña incorrectos."));
            }

            const sesion = {
                id: user.id,
                nombre: user.nombre,
                apellidos: user.apellidos,
                rol: user.rol,
                correo: user.correo
            };
            localStorage.setItem("yadi_sesion_activa", JSON.stringify(sesion));

            const logs = JSON.parse(localStorage.getItem("yadi_sesiones_log") || "[]");
            logs.unshift({
                nombre: user.nombre,
                apellido_paterno: user.apellidos,
                rol: user.rol,
                fecha_inicio: new Date().toLocaleString("es-MX"),
                ip_address: "127.0.0.1 (Local)"
            });
            localStorage.setItem("yadi_sesiones_log", JSON.stringify(logs));

            return Promise.resolve({ ok: true, usuario: sesion, redirect: rutasPorRol(user.rol) });
        }

        if (url.includes("accion=registro")) {
            if (todos.some((u) => u.correo.toLowerCase() === body.correo.toLowerCase())) {
                return Promise.reject(new Error("Este correo ya está registrado."));
            }

            const nuevo = {
                id: Date.now(),
                nombre: body.nombre,
                apellidos: `${body.apellido_paterno} ${body.apellido_materno || ""}`.trim(),
                rol: "CLIENTE",
                correo: body.correo,
                pass: body.contrasena
            };
            registrados.push(nuevo);
            localStorage.setItem("yadi_usuarios_demo", JSON.stringify(registrados));
            localStorage.setItem("yadi_sesion_activa", JSON.stringify(nuevo));

            return Promise.resolve({ ok: true, usuario: nuevo, redirect: rutasPorRol("CLIENTE") });
        }

        return Promise.resolve({ ok: true });
    }

    // 2. Avisos integrados, enfoque de errores y cambio de pestañas en login.html
    const msgBox = document.getElementById("auth-mensaje");

    const limpiarInvalidos = () => {
        document.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    };

    const enfocarCampoError = (campo) => {
        limpiarInvalidos();
        if (!campo) return;
        campo.classList.add("is-invalid");
        campo.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => {
            campo.focus({ preventScroll: true });
        }, 200);
    };

    const mostrarAviso = (texto, tipo = "error", campoError = null) => {
        if (msgBox) {
            msgBox.textContent = texto;
            msgBox.className = `auth-mensaje ${tipo}`;
        }
        if (tipo === "error" && campoError) {
            enfocarCampoError(campoError);
        } else {
            limpiarInvalidos();
        }
    };

    const validarCorreoDetallado = (correo, campoInput) => {
        if (!correo) {
            return { error: "Falta tu correo electrónico.", campo: campoInput };
        }
        if (!correo.includes("@")) {
            return {
                error: "Al correo electrónico le falta el símbolo '@' (ejemplo: nombre@correo.com).",
                campo: campoInput
            };
        }
        const partes = correo.split("@");
        if (
            partes.length !== 2 ||
            !partes[0] ||
            !partes[1].includes(".") ||
            partes[1].startsWith(".") ||
            partes[1].endsWith(".")
        ) {
            return {
                error: "El correo electrónico está incompleto; verifica el dominio después del '@' (ejemplo: @gmail.com).",
                campo: campoInput
            };
        }
        return null;
    };

    window.mostrarRegistro = () => {
        const fLogin = document.getElementById("form-login");
        const fReg = document.getElementById("form-registro");
        const tLogin = document.getElementById("tab-login");
        const tReg = document.getElementById("tab-registro");
        if (msgBox) msgBox.className = "auth-mensaje";
        limpiarInvalidos();
        if (fLogin && fReg) {
            fLogin.style.display = "none";
            fReg.style.display = "block";
            tLogin?.classList.remove("is-active");
            tReg?.classList.add("is-active");
        }
    };

    window.mostrarLogin = () => {
        const fLogin = document.getElementById("form-login");
        const fReg = document.getElementById("form-registro");
        const tLogin = document.getElementById("tab-login");
        const tReg = document.getElementById("tab-registro");
        if (msgBox) msgBox.className = "auth-mensaje";
        limpiarInvalidos();
        if (fLogin && fReg) {
            fReg.style.display = "none";
            fLogin.style.display = "block";
            tReg?.classList.remove("is-active");
            tLogin?.classList.add("is-active");
        }
    };

    // 3. Botón para mostrar u ocultar contraseña
    document.querySelectorAll(".toggle-pass").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = document.getElementById(btn.dataset.target);
            if (!input) return;
            const visible = input.type === "text";
            input.type = visible ? "password" : "text";
            btn.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
        });
    });

    // 4. Mostrar mensaje de despedida si acaba de cerrar sesión y configurar botón Volver
    const nombreDespedida = sessionStorage.getItem("yadi_despedida");
    if (nombreDespedida && msgBox) {
        sessionStorage.removeItem("yadi_despedida");
        mostrarAviso(
            `¡Hasta pronto, ${nombreDespedida}! Has cerrado sesión correctamente.`,
            "exito"
        );
    }

    const btnVolver = document.getElementById("btn-volver");
    if (btnVolver) {
        btnVolver.addEventListener("click", (e) => {
            // Si acaba de cerrar sesión o viene de un panel privado, ir limpio a index.html
            if (nombreDespedida) {
                e.preventDefault();
                window.location.href = "index.html";
                return;
            }

            try {
                const ref = document.referrer ? new URL(document.referrer) : null;
                const vieneDePanelPrivado =
                    ref && /\/(admin|empleado|cliente)\//.test(ref.pathname);

                if (
                    ref &&
                    ref.origin === window.location.origin &&
                    !vieneDePanelPrivado &&
                    window.history.length > 1
                ) {
                    e.preventDefault();
                    window.history.back();
                }
            } catch {
                // Si no hay historial válido, sigue el href="index.html"
            }
        });
    }
    

    // 5. Procesar Iniciar Sesión
    const formLogin = document.getElementById("form-login");
    if (formLogin) {
        const loginEmail = document.getElementById("login-email");
        const loginPass = document.getElementById("login-password");

        [loginEmail, loginPass].forEach((el) =>
            el?.addEventListener("input", () => el.classList.remove("is-invalid"))
        );

        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            const correo = loginEmail?.value.trim() || "";
            const contrasena = loginPass?.value || "";

            const errorCorreo = validarCorreoDetallado(correo, loginEmail);
            if (errorCorreo) {
                mostrarAviso(errorCorreo.error, "error", errorCorreo.campo);
                return;
            }
            if (!contrasena) {
                mostrarAviso("Ingresa tu contraseña para continuar.", "error", loginPass);
                return;
            }

            try {
                const res = await window.apiFetch("api/auth.php?accion=login", {
                    method: "POST",
                    body: JSON.stringify({ correo, contrasena })
                });
                mostrarAviso(`Bienvenida/o ${res.usuario.nombre} (${res.usuario.rol}). Redirigiendo...`, "exito");
                setTimeout(() => {
                    window.location.href = res.redirect;
                }, 700);
            } catch (err) {
                mostrarAviso(err.message, "error", loginEmail);
            }
        });
    }

    // 6. Procesar Registro de Cliente con bloqueos en tiempo real
    const formRegistro = document.getElementById("form-registro");
    if (formRegistro) {
        const regNombre = document.getElementById("reg-nombre");
        const regApellidoP = document.getElementById("reg-apellido-p");
        const regApellidoM = document.getElementById("reg-apellido-m");
        const regTelefono = document.getElementById("reg-telefono");
        const regEmail = document.getElementById("reg-email");
        const regPass = document.getElementById("reg-password");
        const regConfirm = document.getElementById("reg-password-confirm");

        // Bloquear números en nombre y apellidos mientras escribe
        const bloquearNumeros = (input, etiqueta) => {
            input?.addEventListener("input", () => {
                const crudo = input.value;
                const teniaNumeros = /\d/.test(crudo);
                input.value = crudo.replace(/\d/g, "");

                if (teniaNumeros) {
                    mostrarAviso(`${etiqueta} no debe contener números.`, "error", input);
                } else {
                    input.classList.remove("is-invalid");
                    if (msgBox?.classList.contains("error")) msgBox.className = "auth-mensaje";
                }
            });
        };

        bloquearNumeros(regNombre, "El nombre");
        bloquearNumeros(regApellidoP, "El apellido paterno");
        bloquearNumeros(regApellidoM, "El apellido materno");

        // Bloquear letras en teléfono mientras escribe (solo 10 dígitos)
        regTelefono?.addEventListener("input", () => {
            const crudo = regTelefono.value;
            const teniaLetras = /[a-zA-Z]/.test(crudo);
            regTelefono.value = crudo.replace(/\D/g, "").slice(0, 10);

            if (teniaLetras) {
                mostrarAviso("El teléfono no acepta letras; ingresa solo 10 dígitos.", "error", regTelefono);
            } else {
                regTelefono.classList.remove("is-invalid");
                if (msgBox?.classList.contains("error")) msgBox.className = "auth-mensaje";
            }
        });

        [regEmail, regPass, regConfirm].forEach((el) =>
            el?.addEventListener("input", () => el.classList.remove("is-invalid"))
        );

        formRegistro.addEventListener("submit", async (e) => {
            e.preventDefault();
            const nombre = regNombre?.value.trim() || "";
            const apellido_paterno = regApellidoP?.value.trim() || "";
            const apellido_materno = regApellidoM?.value.trim() || "";
            const telefono = regTelefono?.value.replace(/\D/g, "") || "";
            const correo = regEmail?.value.trim() || "";
            const contrasena = regPass?.value || "";
            const confirm = regConfirm?.value || "";

            if (!nombre || nombre.length < 2) {
                mostrarAviso("Falta tu nombre. Escribe al menos 2 letras.", "error", regNombre);
                return;
            }
            if (!apellido_paterno || apellido_paterno.length < 2) {
                mostrarAviso("Falta tu apellido paterno.", "error", regApellidoP);
                return;
            }
            if (!telefono) {
                mostrarAviso("Falta tu número de teléfono o WhatsApp.", "error", regTelefono);
                return;
            }
            if (telefono.length !== 10) {
                mostrarAviso(
                    `El teléfono debe tener exactamente 10 dígitos (llevas ${telefono.length}).`,
                    "error",
                    regTelefono
                );
                return;
            }

            const errorCorreo = validarCorreoDetallado(correo, regEmail);
            if (errorCorreo) {
                mostrarAviso(errorCorreo.error, "error", errorCorreo.campo);
                return;
            }

            if (!contrasena || contrasena.length < 6) {
                mostrarAviso("La contraseña debe tener al menos 6 caracteres.", "error", regPass);
                return;
            }
            if (contrasena !== confirm) {
                mostrarAviso("Las contraseñas no coinciden.", "error", regConfirm);
                return;
            }

            try {
                const res = await window.apiFetch("api/auth.php?accion=registro", {
                    method: "POST",
                    body: JSON.stringify({
                        nombre,
                        apellido_paterno,
                        apellido_materno,
                        telefono,
                        correo,
                        contrasena
                    })
                });
                mostrarAviso("Cuenta creada con éxito. Entrando...", "exito");
                setTimeout(() => {
                    window.location.href = res.redirect;
                }, 700);
            } catch (err) {
                mostrarAviso(err.message, "error", regEmail);
            }
        });
    }

    // 7. Verificar sesión activa para actualizar el header público
    async function verificarSesionHeader() {
        const navActions = document.querySelector(".nav-actions");
        if (!navActions) return;

        const loginIcon = navActions.querySelector(".icon-login");
        const btnLogoutExistente = document.getElementById("btn-logout-nav");

        try {
            const data = await window.apiFetch("api/auth.php?accion=sesion");
            if (data.usuario) {
                const destino = rutasPorRol(data.usuario.rol);
                if (loginIcon) {
                    loginIcon.href = destino;
                    loginIcon.title = `Sesión activa: ${data.usuario.nombre} (${data.usuario.rol})`;
                    loginIcon.innerHTML = `<span class="nav-saludo"><i class="fa-solid fa-user-check"></i> ${data.usuario.nombre}</span>`;

                    if (!btnLogoutExistente) {
                        const btnLogout = document.createElement("button");
                        btnLogout.type = "button";
                        btnLogout.id = "btn-logout-nav";
                        btnLogout.className = "btn-logout-nav";
                        btnLogout.textContent = "Salir";
                        btnLogout.setAttribute("aria-label", "Cerrar sesión");

                        btnLogout.addEventListener("click", async () => {
                            const nombreUsuario = data.usuario.nombre || "usuario";
                            sessionStorage.setItem("yadi_despedida", nombreUsuario);
                            localStorage.removeItem("yadi_sesion_activa");

                            try {
                                await window.apiFetch("api/auth.php?accion=logout");
                            } catch {}

                            window.location.replace("login.html");
                        });

                        loginIcon.insertAdjacentElement("afterend", btnLogout);
                    }
                }
            } else {
                // Si no hay sesión activa (ej. tras regresar con flecha Atrás), restaurar ícono normal
                btnLogoutExistente?.remove();
                if (loginIcon) {
                    loginIcon.href = "login.html";
                    loginIcon.title = "Iniciar Sesión";
                    loginIcon.innerHTML = `
                        <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                            <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                    `;
                }
            }
        } catch {
            // Usuario invitado
        }
    }

    verificarSesionHeader();

    // Evitar que el caché Atrás/Adelante del navegador muestre una sesión ya cerrada
    window.addEventListener("pageshow", (event) => {
        if (event.persisted) {
            verificarSesionHeader();
        }
    });
})();
   

    