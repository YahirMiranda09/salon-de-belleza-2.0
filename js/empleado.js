import {
    supabase,
    Rol,
    esc,
    formatoMXN,
    hoyISO,
    mostrarToast,
    requerirRol,
    cerrarSesion,
    obtenerServiciosActivos,
} from './supabase.js';

let datos = {
    nombre_estilista: '',
    citas: [],
    servicios: [],
    productos: [],
    perfil: null,
};

// Navegación lateral
const sidebar = document.getElementById('emp-sidebar');
const backdrop = document.getElementById('emp-backdrop');
const topbarTitulo = document.getElementById('topbar-titulo');
const navTabs = Array.from(document.querySelectorAll('.nav-tab'));
const secciones = Array.from(document.querySelectorAll('.emp-section'));

navTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
        const target = tab.dataset.section;
        secciones.forEach((s) => s.classList.toggle('hidden', s.id !== target));
        navTabs.forEach((t) => {
            const act = t === tab;
            t.classList.toggle('bg-white/10', act);
            t.classList.toggle('text-gold-light', act);
            t.classList.toggle('text-white/75', !act);
            if (act && topbarTitulo) {
                topbarTitulo.textContent = t.querySelector('span')?.textContent || 'Panel';
            }
        });
        sidebar?.classList.add('-translate-x-full');
        if (backdrop) backdrop.hidden = true;
    });
});

document.getElementById('btn-sidebar-toggle')?.addEventListener('click', () => {
    sidebar?.classList.remove('-translate-x-full');
    if (backdrop) backdrop.hidden = false;
});
backdrop?.addEventListener('click', () => {
    sidebar?.classList.add('-translate-x-full');
    backdrop.hidden = true;
});
document.getElementById('btn-emp-logout')?.addEventListener('click', () => {
    cerrarSesion(datos.perfil?.nombre || 'Especialista', '../');
});

const renderizarKPIs = () => {
    const hoy = hoyISO();
    const citasHoy = datos.citas.filter((c) => c.fecha === hoy && c.estado !== 'CANCELADA').length;
    const pendientes = datos.citas.filter((c) => c.estado === 'PENDIENTE').length;
    const completadas = datos.citas.filter(
        (c) => c.estado === 'COMPLETADA' && String(c.estilista).toLowerCase().startsWith(datos.nombre_estilista.toLowerCase())
    ).length;
    const productosDisp = datos.productos.filter((p) => Number(p.stock) > 0).length;

    document.getElementById('kpi-emp-hoy').textContent = citasHoy;
    document.getElementById('kpi-emp-pendientes').textContent = pendientes;
    document.getElementById('kpi-emp-completadas').textContent = completadas;
    document.getElementById('kpi-emp-stock').textContent = productosDisp;
    document.getElementById('badge-emp-pendientes').textContent = pendientes;
};

const renderizarCitas = () => {
    const texto = (document.getElementById('filtro-emp-texto')?.value || '').toLowerCase().trim();
    const asig = document.getElementById('filtro-emp-asignacion')?.value || 'TODAS';
    const est = document.getElementById('filtro-emp-estado')?.value || 'TODOS';

    const filtradas = datos.citas.filter((c) => {
        const esLibre = c.estilista === 'Sin preferencia';
        const okAsig =
            asig === 'TODAS' ||
            (asig === 'DISPONIBLES' && esLibre) ||
            (asig === 'MIAS' && !esLibre);
        const okEst = est === 'TODOS' || c.estado === est;
        const okTxt =
            !texto ||
            String(c.nombre_cliente).toLowerCase().includes(texto) ||
            String(c.servicio_nombre).toLowerCase().includes(texto) ||
            String(c.telefono).includes(texto);
        return okAsig && okEst && okTxt;
    });

    const tbody = document.getElementById('tabla-emp-citas');
    tbody.innerHTML = filtradas.length
        ? filtradas
              .map((c) => {
                  const esLibre = c.estilista === 'Sin preferencia';
                  return `
                  <tr data-cita-id="${c.id}" class="border-b border-line/70 hover:bg-alabaster/60">
                      <td class="px-4 py-3.5">
                          <strong class="block text-sm text-noir">${esc(c.nombre_cliente)}</strong>
                          <span class="block text-xs text-muted">${esc(c.telefono)}</span>
                      </td>
                      <td class="px-4 py-3.5">
                          <strong class="block text-sm text-noir">${esc(c.servicio_nombre)}</strong>
                          ${c.notas ? `<span class="block text-xs text-muted mt-0.5">Nota: ${esc(c.notas)}</span>` : ''}
                      </td>
                      <td class="px-4 py-3.5">
                          <strong class="block text-sm text-noir">${esc(c.fecha)}</strong>
                          <span class="block text-xs text-muted">${esc(c.hora)}</span>
                      </td>
                      <td class="px-4 py-3.5 text-sm">${esc(c.modalidad)}</td>
                      <td class="px-4 py-3.5">
                          ${
                              esLibre
                                  ? `<button type="button" class="js-tomar-cita px-3 py-1.5 bg-noir text-white text-xs font-semibold rounded-sm hover:bg-gold-dark">Tomar cita</button>`
                                  : `<span class="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">${esc(c.estilista)}</span>`
                          }
                      </td>
                      <td class="px-4 py-3.5">
                          <select class="js-emp-estado px-2.5 py-1.5 bg-white border border-line rounded text-xs font-medium">
                              ${['PENDIENTE', 'CONFIRMADA', 'COMPLETADA', 'CANCELADA']
                                  .map((st) => `<option value="${st}" ${c.estado === st ? 'selected' : ''}>${st}</option>`)
                                  .join('')}
                          </select>
                      </td>
                      <td class="px-4 py-3.5">
                          <div class="flex items-center gap-2">
                              <button type="button" class="js-abrir-notas w-8 h-8 rounded border border-line flex items-center justify-center text-noir hover:border-gold" title="Agregar nota técnica">
                                  <i class="fa-solid fa-file-pen text-xs"></i>
                              </button>
                              <a class="w-8 h-8 rounded border border-line flex items-center justify-center text-emerald-700 hover:bg-emerald-50" target="_blank" rel="noopener noreferrer"
                                 href="https://wa.me/52${esc(c.telefono)}?text=${encodeURIComponent(
                                     `Hola ${c.nombre_cliente}, te saluda ${datos.nombre_estilista} de YADY ESTUDIO respecto a tu cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                                 )}" title="WhatsApp a clienta">
                                  <i class="fab fa-whatsapp"></i>
                              </a>
                          </div>
                      </td>
                  </tr>`;
              })
              .join('')
        : `<tr><td colspan="7" class="px-4 py-10 text-center text-sm text-muted">No hay citas con los filtros seleccionados.</td></tr>`;
};

const renderizarServicios = () => {
    document.getElementById('tabla-emp-servicios').innerHTML = datos.servicios
        .map(
            (s) => `
        <tr class="border-b border-line/70">
            <td class="px-4 py-3 font-semibold text-sm text-noir">${esc(s.nombre)}</td>
            <td class="px-4 py-3 text-sm text-muted">${esc(s.categoria)}</td>
            <td class="px-4 py-3 text-sm text-muted">${esc(s.descripcion)}</td>
            <td class="px-4 py-3 font-semibold text-sm text-noir">${
                Number(s.es_valoracion) ? 'Previa valoración' : formatoMXN(s.precio)
            }</td>
        </tr>`
        )
        .join('');
};

const renderizarProductos = () => {
    document.getElementById('tabla-emp-productos').innerHTML = datos.productos
        .map((p) => {
            const stock = Number(p.stock);
            const badge =
                stock > 5
                    ? `<span class="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">Disponible (${stock})</span>`
                    : stock > 0
                    ? `<span class="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">Pocas piezas (${stock})</span>`
                    : `<span class="inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-100 text-red-800">Agotado</span>`;

            return `
            <tr class="border-b border-line/70">
                <td class="px-4 py-3 font-semibold text-sm text-noir">${esc(p.nombre)}</td>
                <td class="px-4 py-3 text-sm">${esc(p.marca)}</td>
                <td class="px-4 py-3 text-sm text-muted">${esc(p.presentacion)}</td>
                <td class="px-4 py-3 font-semibold text-sm text-noir">${formatoMXN(p.precio)}</td>
                <td class="px-4 py-3">${badge}</td>
            </tr>`;
        })
        .join('');
};

const renderizarPerfil = () => {
    const p = datos.perfil;
    if (!p) return;
    document.getElementById('topbar-emp-nombre').textContent = p.nombre || 'Especialista';
    document.getElementById('topbar-emp-correo').textContent = p.correo_electronico || '';
    document.getElementById('topbar-emp-avatar').textContent = (p.nombre || 'E').charAt(0).toUpperCase();
    document.getElementById('ep-nombre').value = `${p.nombre} ${p.apellido_paterno || ''} ${p.apellido_materno || ''}`.trim();
    document.getElementById('ep-correo').value = p.correo_electronico || '';
    document.getElementById('ep-telefono').value = p.numero_telefono || '';
};

const cargarTodo = async () => {
    try {
        const auth = await requerirRol([Rol.EMPLEADO, Rol.ADMIN], '../');
        if (!auth) return;
        datos.perfil = auth.perfil;

        const primerApellido = (auth.perfil.apellido_paterno || '').split(' ')[0] || '';
        datos.nombre_estilista = `${auth.perfil.nombre || ''} ${primerApellido}`.trim();

        const [{ data: citas, error: cErr }, servicios, { data: productos, error: pErr }] = await Promise.all([
            supabase
                .from('citas')
                .select('*')
                .or(`estilista.ilike.${datos.nombre_estilista}%,estilista.eq.Sin preferencia`)
                .order('fecha', { ascending: true })
                .order('id', { ascending: false }),
            obtenerServiciosActivos(),
            supabase.from('productos').select('*').eq('activo', 1).order('marca').order('nombre'),
        ]);
        if (cErr) throw cErr;
        if (pErr) throw pErr;

        datos.citas = citas || [];
        datos.servicios = servicios;
        datos.productos = productos || [];

        renderizarKPIs();
        renderizarCitas();
        renderizarServicios();
        renderizarProductos();
        renderizarPerfil();
    } catch (err) {
        mostrarToast('emp-toast', err.message || 'Error al cargar el panel.');
    }
};

const actualizarCita = async (id, estado, notas, tomarCita = false) => {
    const actual = datos.citas.find((c) => Number(c.id) === Number(id));
    if (!actual) return;
    const estilistaFinal = tomarCita || actual.estilista === 'Sin preferencia' ? datos.nombre_estilista : actual.estilista;
    const { error } = await supabase
        .from('citas')
        .update({ estado, notas, estilista: estilistaFinal })
        .eq('id', id);
    if (error) throw error;
};

document.getElementById('filtro-emp-texto')?.addEventListener('input', renderizarCitas);
document.getElementById('filtro-emp-asignacion')?.addEventListener('change', renderizarCitas);
document.getElementById('filtro-emp-estado')?.addEventListener('change', renderizarCitas);

const modalNotas = document.getElementById('modal-notas');

document.getElementById('tabla-emp-citas')?.addEventListener('change', async (e) => {
    if (!e.target.classList.contains('js-emp-estado')) return;
    const tr = e.target.closest('tr[data-cita-id]');
    const id = Number(tr.dataset.citaId);
    const cita = datos.citas.find((c) => Number(c.id) === id);
    if (!cita) return;
    try {
        await actualizarCita(id, e.target.value, cita.notas || '', cita.estilista === 'Sin preferencia');
        mostrarToast('emp-toast', 'Estado de cita actualizado.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('emp-toast', err.message);
    }
});

document.getElementById('tabla-emp-citas')?.addEventListener('click', async (e) => {
    const tr = e.target.closest('tr[data-cita-id]');
    if (!tr) return;
    const id = Number(tr.dataset.citaId);
    const cita = datos.citas.find((c) => Number(c.id) === id);
    if (!cita) return;

    if (e.target.closest('.js-tomar-cita')) {
        try {
            await actualizarCita(
                id,
                cita.estado === 'PENDIENTE' ? 'CONFIRMADA' : cita.estado,
                cita.notas || '',
                true
            );
            mostrarToast('emp-toast', 'Cita asignada a tu agenda.');
            await cargarTodo();
        } catch (err) {
            mostrarToast('emp-toast', err.message);
        }
        return;
    }

    if (e.target.closest('.js-abrir-notas')) {
        document.getElementById('en-cita-id').value = cita.id;
        document.getElementById('en-cita-resumen').textContent =
            `${cita.nombre_cliente} — ${cita.servicio_nombre} (${cita.fecha}, ${cita.hora})`;
        document.getElementById('en-estado').value = cita.estado;
        document.getElementById('en-notas').value = cita.notas || '';
        modalNotas.hidden = false;
    }
});

document.getElementById('btn-cerrar-modal-notas')?.addEventListener('click', () => (modalNotas.hidden = true));
document.getElementById('btn-cancelar-notas')?.addEventListener('click', () => (modalNotas.hidden = true));

document.getElementById('form-emp-notas')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = Number(document.getElementById('en-cita-id').value);
    try {
        await actualizarCita(
            id,
            document.getElementById('en-estado').value,
            document.getElementById('en-notas').value.trim(),
            true
        );
        modalNotas.hidden = true;
        mostrarToast('emp-toast', 'Ficha técnica guardada.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('emp-toast', err.message);
    }
});

document.getElementById('ep-telefono')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});

document.getElementById('form-emp-perfil')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const numero_telefono = document.getElementById('ep-telefono').value.replace(/\D/g, '');
    const passActual = document.getElementById('ep-pass-actual').value;
    const passNueva = document.getElementById('ep-pass-nueva').value;

    if (numero_telefono.length !== 10) {
        mostrarToast('emp-toast', 'El teléfono debe tener exactamente 10 dígitos.');
        return;
    }

    try {
        if (passNueva) {
            if (passNueva.length < 6) throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
            if (!passActual) throw new Error('Ingresa tu contraseña actual.');
            const { error: authErr } = await supabase.auth.signInWithPassword({
                email: datos.perfil.correo_electronico,
                password: passActual,
            });
            if (authErr) throw new Error('Tu contraseña actual no es correcta.');
            const { error: updErr } = await supabase.auth.updateUser({ password: passNueva });
            if (updErr) throw updErr;
        }

        const { error } = await supabase
            .from('usuario')
            .update({ numero_telefono })
            .eq('id', datos.perfil.id);
        if (error) throw error;

        document.getElementById('ep-pass-actual').value = '';
        document.getElementById('ep-pass-nueva').value = '';
        mostrarToast('emp-toast', 'Datos de perfil actualizados.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('emp-toast', err.message || 'No se pudo actualizar.');
    }
});

cargarTodo();
