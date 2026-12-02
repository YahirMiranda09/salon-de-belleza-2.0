import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { Rol } from '../enum/Rol.js';

const supabaseUrl = 'https://hmyhfcaqvywhnrmhedmf.supabase.co';
const supabaseKey = 'sb_publishable_GVevVxl-ieOa5GI-AO6JjA_ZfWfNJS8';

export const supabase = createClient(supabaseUrl, supabaseKey);
export { Rol };

export const WHATSAPP_NUM = '527153050047';
export const STORAGE_BUCKET = 'estudio-media';

export const HORAS_SEMANA = [
    '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM',
    '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'
];

export const HORAS_DOMINGO = [
    '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'
];

export const IMAGENES_SERVICIO_DEFAULT = {
    'corte-dama': 'img/corte-dama.jpg',
    mechas: 'img/mechas.jpg',
    rayos: 'img/rayos.jpg',
    tintes: 'img/tintes.jpg',
    tratamientos: 'img/tratamientos.jpg',
    maquillaje: 'img/maquillaje-pro.jpg',
    peinados: 'img/especiales.jpg',
    pedicure: 'img/pedicure.jpg',
    depilaciones: 'img/depilacion.jpg'
};

export const PLACEHOLDER_IMG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">' +
        '<rect width="300" height="300" fill="#EAE5D9"/>' +
        '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
        'font-family="Georgia, serif" font-size="18" fill="#8C7A5B">YADY ESTUDIO</text></svg>'
    );

export const esc = (str) =>
    String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

export const normalizar = (str) =>
    String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();

export const formatoMXN = (valor) => `$${Number(valor || 0).toLocaleString('es-MX')} MXN`;

export const resolverImg = (src, prefix = '', fallback = 'img/salon.jpg') => {
    const raw = String(src || '').trim();
    if (!raw) return fallback.startsWith('data:') ? fallback : `${prefix}${fallback}`;
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (prefix && raw.startsWith(prefix)) return raw;
    return `${prefix}${raw.replace(/^\.\//, '')}`;
};

export const hoyISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const convertirHora24 = (etiqueta) => {
    const [tiempo, periodo] = String(etiqueta || '').split(' ');
    let [h, m] = (tiempo || '0:0').split(':').map(Number);
    if (periodo === 'PM' && h !== 12) h += 12;
    if (periodo === 'AM' && h === 12) h = 0;
    return h * 60 + (m || 0);
};

let toastTimer = null;
export const mostrarToast = (elOrId, mensaje) => {
    const toast = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-3');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-3');
        toast.classList.remove('opacity-100', 'translate-y-0');
    }, 2600);
};

export const rutaPorRol = (rol, prefix = '') => {
    if (rol === Rol.ADMIN) return `${prefix}admin/dashboard.html`;
    if (rol === Rol.EMPLEADO) return `${prefix}empleado/panel.html`;
    return `${prefix}cliente/panel.html`;
};

export const obtenerSesionYPerfil = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const { data: perfil } = await supabase
        .from('usuario')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

    return { session, user: session.user, perfil };
};

export const requerirRol = async (rolesPermitidos, prefix = '../') => {
    const auth = await obtenerSesionYPerfil();
    if (!auth || !auth.perfil) {
        window.location.replace(`${prefix}login.html`);
        return null;
    }

    if (auth.perfil.activo !== null && Number(auth.perfil.activo) !== 1) {
        await supabase.auth.signOut();
        window.location.replace(`${prefix}login.html`);
        return null;
    }

    if (!rolesPermitidos.includes(auth.perfil.rol)) {
        window.location.replace(rutaPorRol(auth.perfil.rol, prefix));
        return null;
    }

    return auth;
};

export const cerrarSesion = async (nombre = '', prefix = '') => {
    if (nombre) sessionStorage.setItem('yadi_despedida', nombre);
    localStorage.removeItem('yadi_sesion_activa');
    try {
        await supabase.auth.signOut();
    } catch {}
    window.location.replace(`${prefix}login.html`);
};

export const obtenerServiciosActivos = async () => {
    const { data, error } = await supabase
        .from('servicios')
        .select('id, clave, nombre, categoria, descripcion, imagen_url, precio, es_valoracion, activo')
        .eq('activo', 1)
        .order('id', { ascending: true });
    if (error) throw error;
    return data || [];
};

export const obtenerHorasOcupadas = async (fecha, estilista = 'Sin preferencia') => {
    if (!fecha) return [];
    let registros = [];

    const { data: rpcData, error: rpcErr } = await supabase.rpc('horas_ocupadas', { p_fecha: fecha });
    if (!rpcErr && Array.isArray(rpcData)) {
        registros = rpcData;
    } else {
        const { data } = await supabase
            .from('citas')
            .select('hora, estilista')
            .eq('fecha', fecha)
            .in('estado', ['PENDIENTE', 'CONFIRMADA']);
        registros = data || [];
    }

    const totalPorHora = {};
    const ocupadasEstilista = {};

    registros.forEach((fila) => {
        const h = String(fila.hora || '').trim();
        const est = String(fila.estilista || '').trim();
        totalPorHora[h] = (totalPorHora[h] || 0) + 1;
        if (estilista && estilista !== 'Sin preferencia' && est.toLowerCase() === estilista.toLowerCase()) {
            ocupadasEstilista[h] = true;
        }
    });

    const bloqueadas = [];
    Object.entries(totalPorHora).forEach(([hora, cantidad]) => {
        if (!estilista || estilista === 'Sin preferencia') {
            if (cantidad >= 2) bloqueadas.push(hora);
        } else if (ocupadasEstilista[hora] || cantidad >= 2) {
            bloqueadas.push(hora);
        }
    });

    return bloqueadas;
};

export const poblarOpcionesHora = async (selectHora, fecha, estilista = 'Sin preferencia') => {
    if (!selectHora) return;
    const horaPrevia = selectHora.value;

    if (!fecha) {
        selectHora.innerHTML = '<option value="">Selecciona primero una fecha...</option>';
        return;
    }

    selectHora.disabled = true;
    selectHora.innerHTML = '<option value="">Verificando disponibilidad...</option>';

    const [anio, mes, dia] = fecha.split('-').map(Number);
    const esDomingo = new Date(anio, mes - 1, dia).getDay() === 0;
    const listaHoras = esDomingo ? HORAS_DOMINGO : HORAS_SEMANA;

    let ocupadas = [];
    try {
        ocupadas = await obtenerHorasOcupadas(fecha, estilista);
    } catch {}

    const ahora = new Date();
    const hoyStr = hoyISO();
    const minutosActuales = ahora.getHours() * 60 + ahora.getMinutes();
    const encabezado = esDomingo
        ? 'Selecciona hora (Domingo: 11:00 AM - 5:00 PM)...'
        : 'Selecciona horario preferido...';

    selectHora.innerHTML =
        `<option value="">${encabezado}</option>` +
        listaHoras
            .map((h) => {
                const yaPaso = fecha === hoyStr && convertirHora24(h) <= minutosActuales;
                const estaOcupada = ocupadas.includes(h);
                const bloqueada = yaPaso || estaOcupada;
                const etiqueta = estaOcupada ? `${h} — Ocupado` : yaPaso ? `${h} — No disponible` : h;
                return `<option value="${h}" ${bloqueada ? 'disabled' : ''}>${etiqueta}</option>`;
            })
            .join('');

    selectHora.disabled = false;

    if (horaPrevia && !ocupadas.includes(horaPrevia)) {
        const opt = Array.from(selectHora.options).find((o) => o.value === horaPrevia && !o.disabled);
        if (opt) selectHora.value = horaPrevia;
    }
};

export const subirImagenStorage = async (file, carpeta = 'general') => {
    if (!file) return null;
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const nombreArchivo = `${carpeta}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;

    const { error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(nombreArchivo, file, { upsert: true, contentType: file.type || 'image/jpeg' });

    if (error) {
        throw new Error(
            `No se pudo subir la imagen al bucket "${STORAGE_BUCKET}" de Supabase Storage (${error.message}). Verifica que el bucket exista y sea público, o pega una URL directa.`
        );
    }

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(nombreArchivo);
    return data.publicUrl;
};
