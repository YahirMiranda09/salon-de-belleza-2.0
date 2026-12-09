import { supabase, rutaPorRol, obtenerSesionYPerfil } from './supabase.js';

const FRASES_EDITORIALES = [
    { texto: 'Un espacio pensado para realzar tu esencia con calma, técnica y detalle.', autor: 'A.V.Y.N.A • MARCEL CARRÉ PARÍS' },
    { texto: 'Tu cabello es la corona que nunca te quitas; cuidarlo es un ritual de amor propio.', autor: 'ALTA PELUQUERÍA • ZITÁCUARO' },
    { texto: 'La verdadera elegancia nace cuando la técnica profesional se encuentra con tu estilo natural.', autor: 'YADY ESTUDIO • ATELIER' },
    { texto: 'Cada matiz, cada corte y cada detalle están diseñados para iluminar tu mejor versión.', autor: 'COLORIMETRÍA & DISEÑO' },
    { texto: 'Regálate una pausa: deja que nuestras manos transformen tu imagen con productos de alta gama.', autor: 'EXPERIENCIA SPA & CABELLO' },
    { texto: 'El brillo de un cabello sano cuenta la historia del cuidado y la dedicación detrás de cada sesión.', autor: 'TRATAMIENTOS CAPILARES' },
    { texto: 'Más que un cambio de look, creamos armonía entre tus facciones, tu luz y tu personalidad.', autor: 'ASESORÍA DE IMAGEN' },
    { texto: 'Donde la precisión artística y la calidez humana se unen para consentirte.', autor: 'ZITÁCUARO • CENTRO' },
    { texto: 'Peinados y maquillaje pensados para acompañarte en tus momentos más inolvidables.', autor: 'NOVIAS & EVENTOS' },
    { texto: 'La belleza auténtica no sigue reglas rígidas; se esculpe a medida de quien eres.', autor: 'COLECCIÓN 2026' },
];

// 1. Frases dinámicas
const quoteCard = document.getElementById('quote-3d-card');
const quoteText = document.getElementById('dynamic-quote-text');
const quoteBrand = document.getElementById('dynamic-quote-brand');
let indiceFraseActual = -1;

const mostrarFraseAleatoria = (animar = false) => {
    if (!quoteText || !quoteBrand) return;
    const ultimo = Number(sessionStorage.getItem('yadi_ultima_frase') ?? -1);
    let nuevo = Math.floor(Math.random() * FRASES_EDITORIALES.length);
    while (FRASES_EDITORIALES.length > 1 && (nuevo === indiceFraseActual || nuevo === ultimo)) {
        nuevo = Math.floor(Math.random() * FRASES_EDITORIALES.length);
    }
    indiceFraseActual = nuevo;
    sessionStorage.setItem('yadi_ultima_frase', String(nuevo));
    const elegida = FRASES_EDITORIALES[nuevo];
    if (animar && quoteCard) {
        quoteCard.classList.add('opacity-60', 'scale-[0.98]');
        setTimeout(() => {
            quoteText.textContent = `“${elegida.texto}”`;
            quoteBrand.textContent = elegida.autor;
            quoteCard.classList.remove('opacity-60', 'scale-[0.98]');
        }, 200);
    } else {
        quoteText.textContent = `“${elegida.texto}”`;
        quoteBrand.textContent = elegida.autor;
    }
};
mostrarFraseAleatoria(false);
document.getElementById('btn-next-quote')?.addEventListener('click', () => mostrarFraseAleatoria(true));

// 2. Efecto 3D en tarjeta espejo
const stage3d = document.getElementById('stage-3d');
const mirrorCard = document.getElementById('mirror-3d-card');
const mirrorGlare = document.getElementById('mirror-glare');
let mouseNormX = 0;
let mouseNormY = 0;

if (stage3d && mirrorCard) {
    stage3d.addEventListener('mousemove', (e) => {
        if (window.innerWidth <= 960) return;
        const rect = stage3d.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const relY = (e.clientY - rect.top) / rect.height - 0.5;
        mouseNormX = relX;
        mouseNormY = relY;
        mirrorCard.style.transform = `rotateX(${(-relY * 12).toFixed(2)}deg) rotateY(${(relX * 14).toFixed(2)}deg)`;
        if (mirrorGlare) mirrorGlare.style.transform = `translate(${(-relX * 35).toFixed(1)}%, ${(-relY * 35).toFixed(1)}%)`;
    });
    stage3d.addEventListener('mouseleave', () => {
        mouseNormX = 0;
        mouseNormY = 0;
        mirrorCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
        if (mirrorGlare) mirrorGlare.style.transform = 'translate(0%, 0%)';
    });
}

// 3. Canvas dorado animado
const canvas = document.getElementById('bg-3d-canvas');
if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let tiempo = 0;
    const particulas = Array.from({ length: 28 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 2.1,
        speedY: 0.00025 + Math.random() * 0.00055,
        phase: Math.random() * Math.PI * 2,
    }));
    const redimensionar = () => {
        const rect = canvas.parentElement.getBoundingClientRect();
        w = canvas.width = Math.max(1, Math.floor(rect.width));
        h = canvas.height = Math.max(1, Math.floor(rect.height));
    };
    redimensionar();
    window.addEventListener('resize', redimensionar);

    const dibujarEscena = () => {
        tiempo += 0.012;
        ctx.clearRect(0, 0, w, h);
        for (let s = 0; s < 4; s++) {
            ctx.beginPath();
            const baseY = h * (0.28 + s * 0.14);
            const amplitud = 34 + s * 10;
            const frecuencia = 0.0042 + s * 0.0008;
            for (let x = 0; x <= w; x += 14) {
                const offsetMouse = mouseNormY * 28 * Math.sin(x * 0.005 + s);
                const y = baseY + Math.sin(x * frecuencia + tiempo + s * 1.1) * amplitud + Math.cos(x * 0.002 - tiempo * 0.7) * 16 + offsetMouse;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `rgba(226, 201, 146, ${0.11 - s * 0.018})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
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

// 4. Alertas, despedida y detección de recuperación
const params = new URLSearchParams(window.location.search);
const esRecuperacion = window.location.hash.includes('type=recovery') || params.get('type') === 'recovery';

const alertBox = document.getElementById('auth-alert');
const mostrarAlerta = (mensaje, tipo = 'error') => {
    if (!alertBox) return;
    alertBox.textContent = mensaje;
    alertBox.className =
        tipo === 'success'
            ? 'mb-5 p-3.5 rounded text-xs font-medium border bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'mb-5 p-3.5 rounded text-xs font-medium border bg-red-50 text-red-800 border-red-200';
    alertBox.hidden = false;
};
const ocultarAlerta = () => {
    if (alertBox) alertBox.hidden = true;
};

const despedida = sessionStorage.getItem('yadi_despedida');
if (despedida) {
    mostrarAlerta(`¡Hasta pronto, ${despedida}! Tu sesión se cerró de forma segura.`, 'success');
    sessionStorage.removeItem('yadi_despedida');
} else if (!esRecuperacion) {
    obtenerSesionYPerfil().then((auth) => {
        if (auth?.perfil && Number(auth.perfil.activo ?? 1) === 1) {
            window.location.replace(rutaPorRol(auth.perfil.rol));
        }
    }).catch(() => {});
}

// 5. Tabs y validaciones
const tabIndicator = document.getElementById('auth-tab-indicator');
const tabBtns = Array.from(document.querySelectorAll('.auth-tab'));
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');

const activarModo = (modo) => {
    ocultarAlerta();
    const esRegistro = modo === 'registro';
    if (tabIndicator) tabIndicator.style.transform = esRegistro ? 'translateX(100%)' : 'translateX(0%)';
    tabBtns.forEach((btn) => {
        const activo = btn.dataset.tab === modo;
        btn.classList.toggle('text-noir', activo);
        btn.classList.toggle('text-muted', !activo);
        btn.setAttribute('aria-selected', activo ? 'true' : 'false');
    });
    if (formLogin && formRegistro) {
        formLogin.hidden = esRegistro;
        formRegistro.hidden = !esRegistro;
    }
};

tabBtns.forEach((btn) => btn.addEventListener('click', () => activarModo(btn.dataset.tab)));
document.querySelectorAll('[data-switch]').forEach((btn) => btn.addEventListener('click', () => activarModo(btn.dataset.switch)));

if (params.get('modo') === 'registro' || window.location.hash === '#registro') activarModo('registro');

document.querySelectorAll('.btn-toggle-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.target);
        if (!input) return;
        const mostrar = input.type === 'password';
        input.type = mostrar ? 'text' : 'password';
        btn.innerHTML = mostrar ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
    });
});

['reg-nombre', 'reg-ap-paterno', 'reg-ap-materno'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\d/g, '');
    });
});
document.getElementById('reg-telefono')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});

// 6. Login con Supabase
formLogin?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarAlerta();
    const correo = document.getElementById('login-correo').value.trim();
    const contrasena = document.getElementById('login-pass').value;
    if (!correo || !contrasena) {
        mostrarAlerta('Ingresa tu correo electrónico y contraseña.');
        return;
    }

    const btn = document.getElementById('btn-submit-login');
    const txtSpan = btn.querySelector('.btn-text');
    const txtOrig = txtSpan.textContent;
    btn.disabled = true;
    txtSpan.textContent = 'VERIFICANDO...';

    try {
        const { data, error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena });
        if (error) {
            const msg = (error.message || '').toLowerCase();
            if (msg.includes('email not confirmed')) {
                throw new Error('Tu correo aún no está confirmado. Revisa tu bandeja de entrada o desactiva "Confirm email" en Supabase (Authentication → Providers → Email).');
            }
            if (msg.includes('invalid login credentials')) {
                throw new Error('Correo o contraseña incorrectos.');
            }
            throw new Error(error.message);
        }

        let { data: user, error: userErr } = await supabase
            .from('usuario')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();

        // Respaldo: si el usuario existe en auth.users pero faltaba su fila en public.usuario, créala
        if (!user && !userErr) {
            const meta = data.user.user_metadata || {};
            const { data: creado, error: insErr } = await supabase
                .from('usuario')
                .upsert({
                    id: data.user.id,
                    nombre: meta.nombre || correo.split('@')[0],
                    apellido_paterno: meta.apellido_paterno || '',
                    apellido_materno: meta.apellido_materno || '',
                    numero_telefono: meta.numero_telefono || '',
                    correo_electronico: data.user.email || correo,
                    rol: 'CLIENTE',
                    activo: 1,
                    avatar_url: '',
                })
                .select('*')
                .single();
            if (insErr) throw insErr;
            user = creado;
        }
        if (userErr) throw userErr;
        if (!user) throw new Error('No se encontró tu perfil en la tabla usuario.');

        if (user.activo !== null && Number(user.activo) !== 1) {
            await supabase.auth.signOut();
            throw new Error('Tu cuenta está desactivada. Contacta al administrador.');
        }

        // Registrar acceso en sesiones_log sin bloquear el inicio de sesión si falla
        try {
            await supabase.from('sesiones_log').insert({
                usuario_id: user.id,
                nombre: `${user.nombre} ${user.apellido_paterno || ''} ${user.apellido_materno || ''}`.trim(),
                rol: user.rol,
                ip_address: 'Web / Supabase',
            });
        } catch {}

        localStorage.setItem('yadi_sesion_activa', '1');
        mostrarAlerta(`¡Bienvenida, ${user.nombre}! Entrando al estudio...`, 'success');
        setTimeout(() => {
            window.location.href = rutaPorRol(user.rol);
        }, 450);
    } catch (err) {
        mostrarAlerta(err.message || 'Correo o contraseña incorrectos.');
        btn.disabled = false;
        txtSpan.textContent = txtOrig;
    }
});

// 7. Registro con Supabase
formRegistro?.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarAlerta();

    const nombre = document.getElementById('reg-nombre').value.trim();
    const apellido_paterno = document.getElementById('reg-ap-paterno').value.trim();
    const apellido_materno = document.getElementById('reg-ap-materno').value.trim();
    const numero_telefono = document.getElementById('reg-telefono').value.replace(/\D/g, '');
    const correo_electronico = document.getElementById('reg-correo').value.trim();
    const contrasena = document.getElementById('reg-pass').value;

    if (!nombre || !apellido_paterno) {
        mostrarAlerta('Ingresa tu nombre y apellido paterno.');
        return;
    }
    if (numero_telefono.length !== 10) {
        mostrarAlerta('Ingresa un número de teléfono válido a 10 dígitos.');
        return;
    }
    if (!correo_electronico || !correo_electronico.includes('@')) {
        mostrarAlerta('Ingresa un correo electrónico válido.');
        return;
    }
    if (contrasena.length < 6) {
        mostrarAlerta('La contraseña debe tener al menos 6 caracteres.');
        return;
    }

    const btn = document.getElementById('btn-submit-registro');
    const txtSpan = btn.querySelector('.btn-text');
    const txtOrig = txtSpan.textContent;
    btn.disabled = true;
    txtSpan.textContent = 'CREANDO CUENTA...';

    try {
        const { data, error } = await supabase.auth.signUp({
            email: correo_electronico,
            password: contrasena,
            options: {
                data: { nombre, apellido_paterno, apellido_materno, numero_telefono },
            },
        });
        if (error) throw new Error(error.message.includes('already') ? 'Este correo electrónico ya está registrado.' : error.message);
        if (!data.user) throw new Error('No se pudo crear el usuario.');

        if (data.session) {
            const { error: errPerfil } = await supabase.from('usuario').upsert({
                id: data.user.id,
                nombre,
                apellido_paterno,
                apellido_materno,
                numero_telefono,
                correo_electronico,
                rol: 'CLIENTE',
                activo: 1,
                avatar_url: '',
            });
            if (errPerfil) throw errPerfil;

            localStorage.setItem('yadi_sesion_activa', '1');
            mostrarAlerta(`¡Cuenta creada con éxito, ${nombre}! Redirigiendo...`, 'success');
            setTimeout(() => {
                window.location.href = rutaPorRol('CLIENTE');
            }, 500);
        } else {
            mostrarAlerta('¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión.', 'success');
            btn.disabled = false;
            txtSpan.textContent = txtOrig;
        }
    } catch (err) {
        mostrarAlerta(err.message || 'Error al registrar la cuenta.');
        btn.disabled = false;
        txtSpan.textContent = txtOrig;
    }
});

// 8. Recuperación de contraseña con Supabase
const activarVistaNuevaPassword = () => {
    activarModo('login');
    ocultarAlerta();
    if (!formLogin || document.getElementById('box-nueva-password')) return;

    const box = document.createElement('div');
    box.id = 'box-nueva-password';
    box.className = 'mb-6 p-4 rounded-lg bg-white border border-amber-400/50 shadow-sm space-y-3';
    box.innerHTML = `
        <p class="text-xs font-semibold uppercase tracking-wider text-stone-900">Restablecer contraseña</p>
        <p class="text-xs text-stone-500">Escribe tu nueva contraseña (mínimo 6 caracteres).</p>
        <input type="password" id="nueva-pass-input" minlength="6" placeholder="Nueva contraseña"
            class="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-md text-sm text-stone-900 focus:outline-none focus:border-amber-600">
        <button type="button" id="btn-guardar-nueva-pass"
            class="w-full py-2.5 bg-neutral-900 text-white text-xs font-semibold uppercase tracking-[0.16em] rounded-md hover:bg-amber-700 transition-colors cursor-pointer">
            GUARDAR NUEVA CONTRASEÑA
        </button>
    `;
    formLogin.prepend(box);

    document.getElementById('btn-guardar-nueva-pass')?.addEventListener('click', async () => {
        const nuevaPass = document.getElementById('nueva-pass-input')?.value || '';
        if (nuevaPass.length < 6) {
            mostrarAlerta('La nueva contraseña debe tener al menos 6 caracteres.');
            return;
        }
        const btnGuardar = document.getElementById('btn-guardar-nueva-pass');
        btnGuardar.disabled = true;
        btnGuardar.textContent = 'GUARDANDO...';

        const { error } = await supabase.auth.updateUser({ password: nuevaPass });
        if (error) {
            mostrarAlerta('No se pudo actualizar la contraseña: ' + error.message);
            btnGuardar.disabled = false;
            btnGuardar.textContent = 'GUARDAR NUEVA CONTRASEÑA';
        } else {
            box.remove();
            window.history.replaceState({}, document.title, window.location.pathname);
            mostrarAlerta('¡Contraseña actualizada con éxito! Ya puedes iniciar sesión.', 'success');
        }
    });
};

if (esRecuperacion) {
    activarVistaNuevaPassword();
}

supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
        activarVistaNuevaPassword();
    }
});

document.getElementById('btn-forgot-password')?.addEventListener('click', async () => {
    ocultarAlerta();
    const correoInput = document.getElementById('login-correo');
    const correo = correoInput?.value.trim();

    if (!correo || !correo.includes('@')) {
        mostrarAlerta('Escribe tu correo electrónico en el campo de arriba para enviarte el enlace de recuperación.');
        correoInput?.focus();
        return;
    }

    const btnForgot = document.getElementById('btn-forgot-password');
    const textoOriginal = btnForgot.textContent;
    btnForgot.disabled = true;
    btnForgot.textContent = 'Enviando enlace...';

    try {
        const { error } = await supabase.auth.resetPasswordForEmail(correo, {
            redirectTo: `${window.location.origin}/login.html`,
        });

        if (error) {
            mostrarAlerta('No se pudo enviar el correo de recuperación: ' + error.message);
        } else {
            mostrarAlerta('Te enviamos un enlace a tu correo para restablecer tu contraseña. Revisa tu bandeja o spam.', 'success');
        }
    } finally {
        btnForgot.disabled = false;
        btnForgot.textContent = textoOriginal;
    }
});