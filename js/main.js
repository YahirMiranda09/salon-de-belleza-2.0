(() => {
    "use strict";

    // Cambia a true cuando ya tengas los archivos .php corriendo en WAMP
    const USAR_BACKEND_PHP = false;

    // Cuentas de prueba para modo local (contraseña para todas: 123456)
    const USUARIOS_DEMO = [
        { id: 1, nombre: "Yadira", apellidos: "Darío Martínez", rol: "ADMIN", correo: "admin@yadiestudio.com", pass: "123456" },
        { id: 2, nombre: "Carlos", apellidos: "Mendoza Ruiz", rol: "EMPLEADO", correo: "carlos@yadiestudio.com", pass: "123456" },
        { id: 3, nombre: "Ana", apellidos: "Torres Sánchez", rol: "CLIENTE", correo: "cliente@correo.com", pass: "123456" }
    ];

    const rutasPorRol = (rol) => {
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

            // Registrar bitácora de hora de entrada para la vista de administrador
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

    // 2. Avisos integrados y cambio de pestañas en login.html
    const msgBox = document.getElementById("auth-mensaje");
    const mostrarAviso = (texto, tipo = "error") => {
        if (!msgBox) return;
        msgBox.textContent = texto;
        msgBox.className = `auth-mensaje ${tipo}`;
    };

    window.mostrarRegistro = () => {
        const fLogin = document.getElementById("form-login");
        const fReg = document.getElementById("form-registro");
        const tLogin = document.getElementById("tab-login");
        const tReg = document.getElementById("tab-registro");
        if (msgBox) msgBox.className = "auth-mensaje";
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

    // 4. Botón Volver en login.html (regresa a la pestaña anterior del sitio)
    const btnVolver = document.getElementById("btn-volver");
    if (btnVolver) {
        btnVolver.addEventListener("click", (e) => {
            try {
                const vieneDelSitio =
                    document.referrer &&
                    new URL(document.referrer).origin === window.location.origin;

                if (vieneDelSitio && window.history.length > 1) {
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
        formLogin.addEventListener("submit", async (e) => {
            e.preventDefault();
            const correo = document.getElementById("login-email").value.trim();
            const contrasena = document.getElementById("login-password").value;

            if (!correo || !contrasena) {
                mostrarAviso("Ingresa tu correo electrónico y contraseña.", "error");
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
                mostrarAviso(err.message, "error");
            }
        });
    }

    // 6. Procesar Registro de Cliente
    const formRegistro = document.getElementById("form-registro");
    if (formRegistro) {
        formRegistro.addEventListener("submit", async (e) => {
            e.preventDefault();
            const nombre = document.getElementById("reg-nombre").value.trim();
            const apellido_paterno = document.getElementById("reg-apellido-p").value.trim();
            const apellido_materno = document.getElementById("reg-apellido-m").value.trim();
            const telefono = document.getElementById("reg-telefono").value.trim();
            const correo = document.getElementById("reg-email").value.trim();
            const contrasena = document.getElementById("reg-password").value;
            const confirm = document.getElementById("reg-password-confirm").value;

            if (!nombre || !apellido_paterno || !telefono || !correo || !contrasena) {
                mostrarAviso("Completa todos los campos obligatorios.", "error");
                return;
            }
            if (contrasena.length < 6) {
                mostrarAviso("La contraseña debe tener al menos 6 caracteres.", "error");
                return;
            }
            if (contrasena !== confirm) {
                mostrarAviso("Las contraseñas no coinciden.", "error");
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
                mostrarAviso(err.message, "error");
            }
        });
    }

    // 7. Verificar sesión activa para actualizar el header público
    async function verificarSesionHeader() {
        const navActions = document.querySelector(".nav-actions");
        if (!navActions) return;

        try {
            const data = await window.apiFetch("api/auth.php?accion=sesion");
            if (data.usuario) {
                const destino = rutasPorRol(data.usuario.rol);
                const loginIcon = navActions.querySelector(".icon-login");
                if (loginIcon) {
                    loginIcon.href = destino;
                    loginIcon.title = `Panel de ${data.usuario.nombre}`;
                    loginIcon.innerHTML = `<span class="nav-saludo"><i class="fa-solid fa-user-check"></i> ${data.usuario.nombre}</span>`;
                }
            }
        } catch {
            // Usuario invitado
        }
    }

    verificarSesionHeader();
})();