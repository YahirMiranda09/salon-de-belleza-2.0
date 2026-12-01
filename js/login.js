(() => {
    "use strict";

    const AUTH_URL = "api/auth.php";

    // 1. Repertorio de frases editoriales (cambia en cada visita o recarga)
    const FRASES_EDITORIALES = [
        {
            texto: "Un espacio pensado para realzar tu esencia con calma, técnica y detalle.",
            autor: "A.V.Y.N.A • MARCEL CARRÉ PARÍS"
        },
        {
            texto: "Tu cabello es la corona que nunca te quitas; cuidarlo es un ritual de amor propio.",
            autor: "ALTA PELUQUERÍA • ZITÁCUARO"
        },
        {
            texto: "La verdadera elegancia nace cuando la técnica profesional se encuentra con tu estilo natural.",
            autor: "YADY ESTUDIO • ATELIER"
        },
        {
            texto: "Cada matiz, cada corte y cada detalle están diseñados para iluminar tu mejor versión.",
            autor: "COLORIMETRÍA & DISEÑO"
        },
        {
            texto: "Regálate una pausa: deja que nuestras manos transformen tu imagen con productos de alta gama.",
            autor: "EXPERIENCIA SPA & CABELLO"
        },
        {
            texto: "El brillo de un cabello sano cuenta la historia del cuidado y la dedicación detrás de cada sesión.",
            autor: "TRATAMIENTOS CAPILARES"
        },
        {
            texto: "Más que un cambio de look, creamos armonía entre tus facciones, tu luz y tu personalidad.",
            autor: "ASESORÍA DE IMAGEN"
        },
        {
            texto: "Donde la precisión artística y la calidez humana se unen para consentirte.",
            autor: "ZITÁCUARO • CENTRO"
        },
        {
            texto: "Peinados y maquillaje pensados para acompañarte en tus momentos más inolvidables.",
            autor: "NOVIAS & EVENTOS"
        },
        {
            texto: "La belleza auténtica no sigue reglas rígidas; se esculpe a medida de quien eres.",
            autor: "COLECCIÓN 2026"
        }
    ];

    const quoteCard = document.getElementById("quote-3d-card");
    const quoteText = document.getElementById("dynamic-quote-text");
    const quoteBrand = document.getElementById("dynamic-quote-brand");
    let indiceFraseActual = -1;

    const mostrarFraseAleatoria = (animar = false) => {
        if (!quoteText || !quoteBrand) return;

        const ultimoGuardado = Number(sessionStorage.getItem("yadi_ultima_frase") ?? -1);
        let nuevoIndice = Math.floor(Math.random() * FRASES_EDITORIALES.length);

        while (
            FRASES_EDITORIALES.length > 1 &&
            (nuevoIndice === indiceFraseActual || nuevoIndice === ultimoGuardado)
        ) {
            nuevoIndice = Math.floor(Math.random() * FRASES_EDITORIALES.length);
        }

        indiceFraseActual = nuevoIndice;
        sessionStorage.setItem("yadi_ultima_frase", String(nuevoIndice));
        const elegida = FRASES_EDITORIALES[nuevoIndice];

        if (animar && quoteCard) {
            quoteCard.classList.add("is-changing");
            setTimeout(() => {
                quoteText.textContent = `“${elegida.texto}”`;
                quoteBrand.textContent = elegida.autor;
                quoteCard.classList.remove("is-changing");
            }, 240);
        } else {
            quoteText.textContent = `“${elegida.texto}”`;
            quoteBrand.textContent = elegida.autor;
        }
    };

    mostrarFraseAleatoria(false);
    document.getElementById("btn-next-quote")?.addEventListener("click", () => {
        mostrarFraseAleatoria(true);
    });

    // 2. Efecto 3D interactivo sobre el espejo editorial
    const stage3d = document.getElementById("stage-3d");
    const mirrorCard = document.getElementById("mirror-3d-card");
    const mirrorGlare = document.getElementById("mirror-glare");
    let mouseNormX = 0;
    let mouseNormY = 0;

    if (stage3d && mirrorCard) {
        stage3d.addEventListener("mousemove", (e) => {
            if (window.innerWidth <= 960) return;
            const rect = stage3d.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / rect.width - 0.5;
            const relY = (e.clientY - rect.top) / rect.height - 0.5;

            mouseNormX = relX;
            mouseNormY = relY;

            const rotY = relX * 14;
            const rotX = -relY * 12;
            mirrorCard.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;

            if (mirrorGlare) {
                mirrorGlare.style.transform = `translate(${(-relX * 35).toFixed(1)}%, ${(-relY * 35).toFixed(1)}%)`;
            }
        });

        stage3d.addEventListener("mouseleave", () => {
            mouseNormX = 0;
            mouseNormY = 0;
            mirrorCard.style.transform = "rotateX(0deg) rotateY(0deg)";
            if (mirrorGlare) {
                mirrorGlare.style.transform = "translate(0%, 0%)";
            }
        });
    }

    // 3. Animación 3D de ondas de seda dorada y partículas en Canvas
    const canvas = document.getElementById("bg-3d-canvas");
    if (canvas) {
        const ctx = canvas.getContext("2d");
        let w = 0;
        let h = 0;
        let tiempo = 0;

        const particulas = Array.from({ length: 28 }, () => ({
            x: Math.random(),
            y: Math.random(),
            r: 0.8 + Math.random() * 2.1,
            speedY: 0.00025 + Math.random() * 0.00055,
            phase: Math.random() * Math.PI * 2
        }));

        const redimensionar = () => {
            const rect = canvas.parentElement.getBoundingClientRect();
            w = canvas.width = Math.max(1, Math.floor(rect.width));
            h = canvas.height = Math.max(1, Math.floor(rect.height));
        };

        redimensionar();
        window.addEventListener("resize", redimensionar);

        const dibujarEscena = () => {
            tiempo += 0.012;
            ctx.clearRect(0, 0, w, h);

            // Hebras de seda dorada ondulantes
            for (let s = 0; s < 4; s++) {
                ctx.beginPath();
                const baseY = h * (0.28 + s * 0.14);
                const amplitud = 34 + s * 10;
                const frecuencia = 0.0042 + s * 0.0008;

                for (let x = 0; x <= w; x += 14) {
                    const offsetMouse = mouseNormY * 28 * Math.sin(x * 0.005 + s);
                    const y =
                        baseY +
                        Math.sin(x * frecuencia + tiempo + s * 1.1) * amplitud +
                        Math.cos(x * 0.002 - tiempo * 0.7) * 16 +
                        offsetMouse;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }

                ctx.strokeStyle = `rgba(226, 201, 146, ${0.11 - s * 0.018})`;
                ctx.lineWidth = 1.4;
                ctx.stroke();
            }

            // Partículas luminosas flotantes
            particulas.forEach((p) => {
                p.y -= p.speedY;
                if (p.y < -0.05) p.y = 1.05;
                const px = p.x * w + Math.sin(tiempo + p.phase) * 18 + mouseNormX * 22;
                const py = p.y * h;
                const alpha = 0.25 + 0.35 * Math.sin(tiempo * 1.6 + p.phase);

                ctx.beginPath();
                ctx.arc(px, py, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(226, 201, 146, ${Math.max(0.05, alpha)})`;
                ctx.fill();
            });

            requestAnimationFrame(dibujarEscena);
        };

        dibujarEscena();
    }

    // 4. Alertas y mensaje de despedida al cerrar sesión
    const alertBox = document.getElementById("auth-alert");
    const mostrarAlerta = (mensaje, tipo = "error") => {
        if (!alertBox) return;
        alertBox.textContent = mensaje;
        alertBox.classList.toggle("is-success", tipo === "success");
        alertBox.hidden = false;
    };

    const ocultarAlerta = () => {
        if (alertBox) alertBox.hidden = true;
    };

    const despedida = sessionStorage.getItem("yadi_despedida");
    if (despedida) {
        mostrarAlerta(`¡Hasta pronto, ${despedida}! Tu sesión se cerró de forma segura.`, "success");
        sessionStorage.removeItem("yadi_despedida");
    }

    // 5. Cambio entre Iniciar Sesión y Crear Cuenta
    const tabsWrap = document.querySelector(".auth-tabs");
    const tabBtns = Array.from(document.querySelectorAll(".auth-tab"));
    const formLogin = document.getElementById("form-login");
    const formRegistro = document.getElementById("form-registro");

    const activarModo = (modo) => {
        ocultarAlerta();
        const esRegistro = modo === "registro";

        tabsWrap?.classList.toggle("is-registro", esRegistro);
        tabBtns.forEach((btn) => {
            const activo = btn.dataset.tab === modo;
            btn.classList.toggle("is-active", activo);
            btn.setAttribute("aria-selected", activo ? "true" : "false");
        });

        if (formLogin && formRegistro) {
            formLogin.hidden = esRegistro;
            formRegistro.hidden = !esRegistro;
        }
    };

    tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => activarModo(btn.dataset.tab));
    });

    document.querySelectorAll("[data-switch]").forEach((btn) => {
        btn.addEventListener("click", () => activarModo(btn.dataset.switch));
    });

    const params = new URLSearchParams(window.location.search);
    if (params.get("modo") === "registro" || window.location.hash === "#registro") {
        activarModo("registro");
    }

    // Mostrar / ocultar contraseñas
    document.querySelectorAll(".btn-toggle-pass").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = document.getElementById(btn.dataset.target);
            if (!input) return;
            const mostrar = input.type === "password";
            input.type = mostrar ? "text" : "password";
            btn.innerHTML = mostrar
                ? '<i class="fa-regular fa-eye-slash"></i>'
                : '<i class="fa-regular fa-eye"></i>';
        });
    });

    // Formato numérico de teléfono en registro
    document.getElementById("reg-telefono")?.addEventListener("input", (e) => {
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
    });

    // 6. Envío de formulario: Iniciar Sesión
    formLogin?.addEventListener("submit", async (e) => {
        e.preventDefault();
        ocultarAlerta();

        const correo = document.getElementById("login-correo").value.trim();
        const contrasena = document.getElementById("login-pass").value;

        if (!correo || !contrasena) {
            mostrarAlerta("Ingresa tu correo electrónico y contraseña.");
            return;
        }

        const btn = document.getElementById("btn-submit-login");
        const txtOrig = btn.querySelector(".btn-text").textContent;
        btn.disabled = true;
        btn.querySelector(".btn-text").textContent = "VERIFICANDO...";

        try {
            const res = await fetch(`${AUTH_URL}?accion=login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ correo, contrasena })
            });
            const data = await res.json();

            if (!res.ok || !data.ok) {
                throw new Error(data.error || "Correo o contraseña incorrectos.");
            }

            localStorage.setItem("yadi_sesion_activa", "1");
            mostrarAlerta(`¡Bienvenida, ${data.usuario.nombre}! Entrando al estudio...`, "success");
            setTimeout(() => {
                window.location.href = data.redirect || "index.html";
            }, 450);
        } catch (err) {
            mostrarAlerta(err.message || "No se pudo conectar con el servidor PHP.");
            btn.disabled = false;
            btn.querySelector(".btn-text").textContent = txtOrig;
        }
    });

    // 7. Envío de formulario: Crear Cuenta
    formRegistro?.addEventListener("submit", async (e) => {
        e.preventDefault();
        ocultarAlerta();

        const payload = {
            nombre: document.getElementById("reg-nombre").value.trim(),
            apellido_paterno: document.getElementById("reg-ap-paterno").value.trim(),
            apellido_materno: document.getElementById("reg-ap-materno").value.trim(),
            telefono: document.getElementById("reg-telefono").value.trim(),
            correo: document.getElementById("reg-correo").value.trim(),
            contrasena: document.getElementById("reg-pass").value
        };

        if (!payload.nombre || !payload.apellido_paterno) {
            mostrarAlerta("Ingresa tu nombre y apellido paterno.");
            return;
        }
        if (payload.telefono.length !== 10) {
            mostrarAlerta("Ingresa un número de teléfono válido a 10 dígitos.");
            return;
        }
        if (!payload.correo || !payload.correo.includes("@")) {
            mostrarAlerta("Ingresa un correo electrónico válido.");
            return;
        }
        if (payload.contrasena.length < 6) {
            mostrarAlerta("La contraseña debe tener al menos 6 caracteres.");
            return;
        }

        const btn = document.getElementById("btn-submit-registro");
        const txtOrig = btn.querySelector(".btn-text").textContent;
        btn.disabled = true;
        btn.querySelector(".btn-text").textContent = "CREANDO CUENTA...";

        try {
            const res = await fetch(`${AUTH_URL}?accion=registro`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (!res.ok || !data.ok) {
                throw new Error(data.error || "No se pudo completar el registro.");
            }

            localStorage.setItem("yadi_sesion_activa", "1");
            mostrarAlerta(`¡Cuenta creada con éxito, ${data.usuario.nombre}! Redirigiendo...`, "success");
            setTimeout(() => {
                window.location.href = data.redirect || "cliente/panel.php";
            }, 500);
        } catch (err) {
            mostrarAlerta(err.message || "Error al registrar la cuenta.");
            btn.disabled = false;
            btn.querySelector(".btn-text").textContent = txtOrig;
        }
    });
})();