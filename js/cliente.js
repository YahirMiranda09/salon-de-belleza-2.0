import {
    supabase,
    Rol,
    WHATSAPP_NUM,
    HORAS_DOMINGO,
    PLACEHOLDER_IMG,
    esc,
    formatoMXN,
    resolverImg,
    hoyISO,
    mostrarToast,
    requerirRol,
    cerrarSesion,
    obtenerServiciosActivos,
    obtenerHorasOcupadas,
    poblarOpcionesHora,
} from './supabase.js';

const FAVS_KEY = 'yadi_lookbook_favoritos';
const CART_KEY = 'yadi_boutique_carrito';

const BADGE_CLASSES = {
    PENDIENTE: 'bg-amber-100 text-amber-800 border-amber-200',
    CONFIRMADA: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    COMPLETADA: 'bg-sky-100 text-sky-800 border-sky-200',
    CANCELADA: 'bg-red-100 text-red-800 border-red-200',
};

let estado = { perfil: null, citas: [], servicios: [] };

const obtenerClaveUsuario = (base) =>
    estado.perfil?.id ? `${base}_${estado.perfil.id}` : `${base}_guest`;

const leerListaLocal = (base) => {
    try {
        const raw = JSON.parse(localStorage.getItem(obtenerClaveUsuario(base)) || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
};

// Navegación sidebar
const sidebar = document.getElementById('cli-sidebar');
const backdrop = document.getElementById('cli-backdrop');
const topbarTitulo = document.getElementById('topbar-titulo');
const navTabs = Array.from(document.querySelectorAll('.nav-tab'));
const secciones = Array.from(document.querySelectorAll('.cli-section'));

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
                topbarTitulo.textContent = t.querySelector('span')?.textContent || 'Mi espacio';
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
document.getElementById('btn-cli-logout')?.addEventListener('click', () => {
    cerrarSesion(estado.perfil?.nombre || 'Clienta', '../');
});

const renderizarCitas = () => {
    const activas = estado.citas.filter((c) => c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA');
    const completadas = estado.citas.filter((c) => c.estado === 'COMPLETADA');

    document.getElementById('badge-cli-activas').textContent = activas.length;
    document.getElementById('kpi-cli-completadas').textContent = completadas.length;

    const proxTitulo = document.getElementById('proxima-titulo');
    const proxDetalle = document.getElementById('proxima-detalle');
    if (activas.length > 0) {
        const prox = [...activas].sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
        proxTitulo.textContent = `${prox.servicio_nombre.split('—')[0].trim()} · ${prox.fecha}`;
        proxDetalle.textContent = `Horario: ${prox.hora} • Especialista: ${prox.estilista} (${prox.estado})`;
    } else {
        proxTitulo.textContent = 'Sin citas próximas agendadas';
        proxDetalle.textContent = 'Reserva tu próximo cambio de imagen o tratamiento capilar en segundos.';
    }

    const tbody = document.getElementById('tabla-cli-citas');
    tbody.innerHTML = estado.citas.length
        ? estado.citas
              .map((c) => {
                  const puedeCancelar = c.estado === 'PENDIENTE' || c.estado === 'CONFIRMADA';
                  const badgeCls = BADGE_CLASSES[c.estado] || 'bg-gray-100 text-gray-700 border-gray-200';
                  return `
                  <tr class="border-b border-line/70 hover:bg-alabaster/60">
                      <td class="px-4 py-3.5">
                          <strong class="block text-sm text-noir">${esc(c.servicio_nombre)}</strong>
                          ${c.notas ? `<span class="block text-xs text-muted mt-0.5">Notas: ${esc(c.notas)}</span>` : ''}
                      </td>
                      <td class="px-4 py-3.5">
                          <strong class="block text-sm text-noir">${esc(c.fecha)}</strong>
                          <span class="block text-xs text-muted">${esc(c.hora)}</span>
                      </td>
                      <td class="px-4 py-3.5 text-sm">${esc(c.estilista)}</td>
                      <td class="px-4 py-3.5 text-sm">${esc(c.modalidad)}</td>
                      <td class="px-4 py-3.5"><span class="inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${badgeCls}">${esc(c.estado)}</span></td>
                      <td class="px-4 py-3.5">
                          <div class="flex items-center gap-2">
                              <a class="w-8 h-8 rounded border border-line flex items-center justify-center text-emerald-700 hover:bg-emerald-50" target="_blank" rel="noopener noreferrer"
                                 href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(
                                     `Hola YADY ESTUDIO, soy ${c.nombre_cliente}. Consulto sobre mi cita de ${c.servicio_nombre} el ${c.fecha} a las ${c.hora}.`
                                 )}" title="Consultar por WhatsApp">
                                  <i class="fab fa-whatsapp"></i>
                              </a>
                              ${
                                  puedeCancelar
                                      ? `<button type="button" class="js-cancelar-cita px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded hover:bg-red-100" data-id="${c.id}">Cancelar</button>`
                                      : ''
                              }
                          </div>
                      </td>
                  </tr>`;
              })
              .join('')
        : `<tr><td colspan="6" class="px-4 py-10 text-center text-sm text-muted">Aún no tienes citas registradas. Haz clic en "Agendar cita" para reservar.</td></tr>`;

    const selServ = document.getElementById('cc-servicio');
    if (selServ) {
        selServ.innerHTML =
            '<option value="">Selecciona un servicio...</option>' +
            estado.servicios
                .map(
                    (s) =>
                        `<option value="${esc(s.clave)}">${esc(s.nombre)} — ${
                            Number(s.es_valoracion) ? 'Previa valoración' : `Desde $${Number(s.precio).toLocaleString('es-MX')} MXN`
                        }</option>`
                )
                .join('');
    }
};

const renderizarFavoritos = () => {
    const favs = leerListaLocal(FAVS_KEY);
    document.getElementById('badge-cli-favs').textContent = favs.length;
    document.getElementById('kpi-cli-favs').textContent = favs.length;

    const grid = document.getElementById('cli-favs-grid');
    if (!favs.length) {
        grid.innerHTML = `
            <div class="col-span-full py-12 text-center text-muted">
                <i class="fa-regular fa-heart text-3xl mb-3 text-gold/60 block"></i>
                <p class="text-sm">Aún no has guardado estilos en tu Lookbook.</p>
            </div>`;
        return;
    }

    grid.innerHTML = favs
        .map((info, idx) => {
            const rawId = info?.id ?? idx;
            const imgSrc = resolverImg(info?.img, '../', PLACEHOLDER_IMG);
            return `
            <article class="bg-alabaster border border-line rounded-lg overflow-hidden flex flex-col">
                <img src="${esc(imgSrc)}" alt="${esc(info.titulo)}" onerror="this.src='${PLACEHOLDER_IMG}'" class="w-full aspect-[4/3] object-cover">
                <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                        <span class="text-[10px] font-semibold uppercase tracking-wider text-gold-dark">${esc(info.categoria || 'Lookbook')}</span>
                        <h4 class="font-heading text-base font-semibold text-noir mt-0.5">${esc(info.titulo || 'Estilo guardado')}</h4>
                    </div>
                    <div class="flex gap-2">
                        <button type="button" class="js-agendar-fav flex-1 py-1.5 px-3 bg-noir text-white text-xs font-semibold rounded-sm hover:bg-gold-dark" data-servicio="${esc(info.servicio || 'corte-dama')}">Agendar</button>
                        <button type="button" class="js-quitar-fav py-1.5 px-3 border border-line text-xs rounded-sm hover:bg-white" data-id="${esc(rawId)}">Quitar</button>
                    </div>
                </div>
            </article>`;
        })
        .join('');
};

const renderizarBolsa = () => {
    const bolsa = leerListaLocal(CART_KEY);
    const totalPiezas = bolsa.reduce((acc, p) => acc + (Number(p.cantidad) || 1), 0);
    const subtotal = bolsa.reduce((acc, p) => acc + (Number(p.precio) || 0) * (Number(p.cantidad) || 1), 0);

    document.getElementById('badge-cli-bolsa').textContent = totalPiezas;
    document.getElementById('kpi-cli-bolsa').textContent = totalPiezas;

    const cont = document.getElementById('cli-bolsa-contenido');
    if (!bolsa.length) {
        cont.innerHTML = `
            <div class="py-12 text-center text-muted">
                <i class="fa-solid fa-bag-shopping text-3xl mb-3 text-gold/60 block"></i>
                <p class="text-sm">Tu bolsa de boutique está vacía por el momento.</p>
            </div>`;
        return;
    }

    const nombreCliente = estado.perfil ? `${estado.perfil.nombre} ${estado.perfil.apellido_paterno}`.trim() : 'Clienta';
    const lineasWa = bolsa.map((p) => `• ${p.cantidad}x ${p.nombre} (${p.marca}) — $${(p.precio * p.cantidad).toLocaleString('es-MX')} MXN`);
    const msgWa = [
        `Hola YADY ESTUDIO, soy ${nombreCliente} y me gustaría apartar de la Boutique:`,
        '',
        ...lineasWa,
        '',
        `Subtotal estimado: ${formatoMXN(subtotal)}`,
    ].join('\n');

    cont.innerHTML = `
        <div class="divide-y divide-line mb-6">
            ${bolsa
                .map(
                    (p) => `
                <div class="py-3 flex items-center gap-4">
                    <img src="${esc(resolverImg(p.img, '../', PLACEHOLDER_IMG))}" onerror="this.src='${PLACEHOLDER_IMG}'" alt="${esc(p.nombre)}" class="w-14 h-14 rounded object-cover border border-line">
                    <div class="flex-1 min-w-0">
                        <strong class="block text-sm text-noir truncate">${esc(p.nombre)}</strong>
                        <span class="text-xs text-muted">${esc(p.marca)} &bull; Cantidad: ${Number(p.cantidad)}</span>
                    </div>
                    <strong class="text-sm text-noir">${formatoMXN(Number(p.precio) * Number(p.cantidad))}</strong>
                </div>`
                )
                .join('')}
        </div>
        <div class="p-4 bg-alabaster border border-line rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
                <span class="block text-xs text-muted">Total estimado (${totalPiezas} piezas)</span>
                <strong class="text-lg text-noir">${formatoMXN(subtotal)}</strong>
            </div>
            <a class="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-noir text-white text-xs font-semibold uppercase tracking-wider rounded-sm hover:bg-gold-dark" target="_blank" rel="noopener noreferrer"
               href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(msgWa)}">
                <i class="fab fa-whatsapp"></i> Apartar pedido por WhatsApp
            </a>
        </div>`;
};

const renderizarPerfil = () => {
    const p = estado.perfil;
    if (!p) return;
    document.getElementById('topbar-nombre').textContent = p.nombre;
    document.getElementById('topbar-correo').textContent = p.correo_electronico || '';
    document.getElementById('topbar-avatar').textContent = (p.nombre || 'C').charAt(0).toUpperCase();
    document.getElementById('cp-nombre').value = p.nombre || '';
    document.getElementById('cp-ap-paterno').value = p.apellido_paterno || '';
    document.getElementById('cp-ap-materno').value = p.apellido_materno || '';
    document.getElementById('cp-telefono').value = p.numero_telefono || '';
    document.getElementById('cp-correo').value = p.correo_electronico || '';
};

const cargarTodo = async () => {
    try {
        const auth = await requerirRol([Rol.CLIENTE], '../');
        if (!auth) return;
        estado.perfil = auth.perfil;

        const [{ data: citas, error: cErr }, servicios] = await Promise.all([
            supabase
                .from('citas')
                .select('*')
                .or(
                    [
                        `usuario_id.eq.${estado.perfil.id}`,
                        estado.perfil.correo_electronico ? `correo.eq.${estado.perfil.correo_electronico}` : null,
                        estado.perfil.numero_telefono ? `telefono.eq.${estado.perfil.numero_telefono}` : null,
                    ]
                        .filter(Boolean)
                        .join(',')
                )
                .order('fecha', { ascending: false })
                .order('id', { ascending: false }),
            obtenerServiciosActivos(),
        ]);
        if (cErr) throw cErr;

        estado.citas = citas || [];
        estado.servicios = servicios;

        renderizarPerfil();
        renderizarCitas();
        renderizarFavoritos();
        renderizarBolsa();
    } catch (err) {
        mostrarToast('cli-toast', err.message || 'Error al cargar tu panel.');
    }
};

// Modal Nueva Cita
const modalCita = document.getElementById('modal-cli-cita');
const actualizarDisponibilidadCliente = () =>
    poblarOpcionesHora(
        document.getElementById('cc-hora'),
        document.getElementById('cc-fecha')?.value,
        document.getElementById('cc-estilista')?.value || 'Sin preferencia'
    );

const abrirModalCita = async (servicioPreseleccionado = '') => {
    document.getElementById('form-cli-cita').reset();
    const hoy = hoyISO();
    const fInput = document.getElementById('cc-fecha');
    fInput.min = hoy;
    fInput.value = hoy;

    if (servicioPreseleccionado) {
        const sel = document.getElementById('cc-servicio');
        if (Array.from(sel.options).some((o) => o.value === servicioPreseleccionado)) {
            sel.value = servicioPreseleccionado;
        }
    }
    modalCita.hidden = false;
    await actualizarDisponibilidadCliente();
};

document.getElementById('cc-fecha')?.addEventListener('change', actualizarDisponibilidadCliente);
document.getElementById('cc-estilista')?.addEventListener('change', actualizarDisponibilidadCliente);
document.getElementById('btn-abrir-nueva-cita')?.addEventListener('click', () => abrirModalCita());
document.getElementById('btn-nueva-cita-sec')?.addEventListener('click', () => abrirModalCita());
document.getElementById('btn-cerrar-cli-cita')?.addEventListener('click', () => (modalCita.hidden = true));
document.getElementById('btn-cancelar-cli-cita')?.addEventListener('click', () => (modalCita.hidden = true));

document.getElementById('form-cli-cita')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const servClave = document.getElementById('cc-servicio').value;
    const estilista = document.getElementById('cc-estilista').value || 'Sin preferencia';
    const modalidad = document.getElementById('cc-modalidad').value || 'En sucursal (Centro)';
    const fecha = document.getElementById('cc-fecha').value;
    const hora = document.getElementById('cc-hora').value;
    const notas = document.getElementById('cc-notas').value.trim();

    if (!servClave || !fecha || !hora) {
        mostrarToast('cli-toast', 'Selecciona servicio, fecha y horario para tu cita.');
        return;
    }
    const [anio, mes, dia] = fecha.split('-').map(Number);
    if (new Date(anio, mes - 1, dia).getDay() === 0 && !HORAS_DOMINGO.includes(hora)) {
        mostrarToast('cli-toast', 'Los domingos atendemos de 11:00 AM a 5:00 PM.');
        return;
    }

    try {
        const ocupadas = await obtenerHorasOcupadas(fecha, estilista);
        if (ocupadas.includes(hora)) {
            mostrarToast('cli-toast', 'Ese horario ya está ocupado. Elige otra hora.');
            await actualizarDisponibilidadCliente();
            return;
        }

        const servRow = estado.servicios.find((s) => s.clave === servClave);
        const etiqueta = servRow
            ? Number(servRow.es_valoracion)
                ? 'Previa valoración'
                : `Desde $${Number(servRow.precio).toLocaleString('es-MX')} MXN`
            : '';
        const servicioNombre = servRow ? `${servRow.nombre} — ${etiqueta}` : servClave;
        const nombreCompleto = `${estado.perfil.nombre} ${estado.perfil.apellido_paterno || ''} ${estado.perfil.apellido_materno || ''}`.trim();

        const { error } = await supabase.from('citas').insert({
            usuario_id: estado.perfil.id,
            nombre_cliente: nombreCompleto,
            telefono: estado.perfil.numero_telefono || '',
            correo: estado.perfil.correo_electronico || '',
            servicio_clave: servClave,
            servicio_nombre: servicioNombre,
            estilista,
            modalidad,
            fecha,
            hora,
            notas,
            estado: 'PENDIENTE',
        });
        if (error) throw error;

        modalCita.hidden = true;
        mostrarToast('cli-toast', '¡Cita reservada con éxito!');
        await cargarTodo();
    } catch (err) {
        mostrarToast('cli-toast', err.message || 'No se pudo reservar la cita.');
    }
});

document.getElementById('tabla-cli-citas')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('.js-cancelar-cita');
    if (!btn || !confirm('¿Deseas cancelar esta reservación?')) return;
    try {
        const { error } = await supabase
            .from('citas')
            .update({ estado: 'CANCELADA' })
            .eq('id', Number(btn.dataset.id));
        if (error) throw error;
        mostrarToast('cli-toast', 'La cita ha sido cancelada.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('cli-toast', err.message);
    }
});

document.getElementById('cli-favs-grid')?.addEventListener('click', (e) => {
    const btnAgendar = e.target.closest('.js-agendar-fav');
    if (btnAgendar) {
        abrirModalCita(btnAgendar.dataset.servicio);
        return;
    }
    const btnQuitar = e.target.closest('.js-quitar-fav');
    if (btnQuitar) {
        const idQuitar = btnQuitar.dataset.id;
        const actuales = leerListaLocal(FAVS_KEY).filter((item) => String(item.id) !== idQuitar);
        localStorage.setItem(obtenerClaveUsuario(FAVS_KEY), JSON.stringify(actuales));
        renderizarFavoritos();
        mostrarToast('cli-toast', 'Estilo eliminado de tus favoritos.');
    }
});

['cp-nombre', 'cp-ap-paterno', 'cp-ap-materno'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\d/g, '');
    });
});
document.getElementById('cp-telefono')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
});

document.getElementById('form-cli-perfil')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('cp-nombre').value.trim();
    const apellido_paterno = document.getElementById('cp-ap-paterno').value.trim();
    const apellido_materno = document.getElementById('cp-ap-materno').value.trim();
    const numero_telefono = document.getElementById('cp-telefono').value.replace(/\D/g, '');
    const passActual = document.getElementById('cp-pass-actual').value;
    const passNueva = document.getElementById('cp-pass-nueva').value;

    if (!nombre || !apellido_paterno || numero_telefono.length !== 10) {
        mostrarToast('cli-toast', 'Nombre, apellido paterno y teléfono de 10 dígitos son obligatorios.');
        return;
    }

    try {
        if (passNueva) {
            if (passNueva.length < 6) throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
            if (!passActual) throw new Error('Ingresa tu contraseña actual para confirmarla.');
            const { error: authErr } = await supabase.auth.signInWithPassword({
                email: estado.perfil.correo_electronico,
                password: passActual,
            });
            if (authErr) throw new Error('Tu contraseña actual no es correcta.');
            const { error: updPassErr } = await supabase.auth.updateUser({ password: passNueva });
            if (updPassErr) throw updPassErr;
        }

        const { error } = await supabase
            .from('usuario')
            .update({ nombre, apellido_paterno, apellido_materno, numero_telefono })
            .eq('id', estado.perfil.id);
        if (error) throw error;

        document.getElementById('cp-pass-actual').value = '';
        document.getElementById('cp-pass-nueva').value = '';
        mostrarToast('cli-toast', 'Perfil actualizado correctamente.');
        await cargarTodo();
    } catch (err) {
        mostrarToast('cli-toast', err.message || 'No se pudo actualizar el perfil.');
    }
});

document.querySelectorAll('.btn-toggle-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
        const input = btn.closest('.pass-field-wrap')?.querySelector('input');
        if (!input) return;
        const mostrar = input.type === 'password';
        input.type = mostrar ? 'text' : 'password';
        btn.innerHTML = mostrar ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
    });
});

cargarTodo();
