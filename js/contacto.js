import {
    supabase,
    WHATSAPP_NUM,
    HORAS_DOMINGO,
    hoyISO,
    obtenerSesionYPerfil,
    obtenerServiciosActivos,
    obtenerHorasOcupadas,
    poblarOpcionesHora,
} from './supabase.js';

const formCita = document.getElementById('form-cita');
if (formCita) {
    const inputNombre = document.getElementById('cita-nombre');
    const inputTelefono = document.getElementById('cita-telefono');
    const inputCorreo = document.getElementById('cita-correo');
    const selectServicio = document.getElementById('cita-servicio');
    const selectEstilista = document.getElementById('cita-estilista');
    const selectModalidad = document.getElementById('cita-modalidad');
    const inputFecha = document.getElementById('cita-fecha');
    const selectHora = document.getElementById('cita-hora');
    const inputNotas = document.getElementById('cita-notas');
    const feedbackBox = document.getElementById('cita-mensaje');

    let usuarioIdActual = null;

    const mostrarMensaje = (texto, tipo = 'exito') => {
        if (!feedbackBox) return;
        feedbackBox.hidden = false;
        feedbackBox.textContent = texto;
        feedbackBox.className =
            tipo === 'error'
                ? 'mb-4 p-3.5 rounded text-sm border bg-red-50 text-red-800 border-red-200'
                : 'mb-4 p-3.5 rounded text-sm border bg-emerald-50 text-emerald-800 border-emerald-200';
    };

    const cargarServiciosBD = async () => {
        if (!selectServicio) return;
        try {
            const servicios = await obtenerServiciosActivos();
            if (!servicios.length) return;
            selectServicio.innerHTML =
                '<option value="">Selecciona un servicio...</option>' +
                servicios
                    .map((s) => {
                        const tarifa = Number(s.es_valoracion)
                            ? 'Previa valoración'
                            : `Desde $${Number(s.precio).toLocaleString('es-MX')} MXN`;
                        return `<option value="${s.clave}" data-nombre="${s.nombre} — ${tarifa}">${s.nombre} — ${tarifa}</option>`;
                    })
                    .join('');
        } catch {}
    };

    const actualizarDisponibilidad = () =>
        poblarOpcionesHora(selectHora, inputFecha?.value, selectEstilista?.value || 'Sin preferencia');

    const autocompletarSesion = async () => {
        try {
            const auth = await obtenerSesionYPerfil();
            if (!auth?.perfil) return;
            const p = auth.perfil;
            usuarioIdActual = p.id;
            if (inputNombre && !inputNombre.value) {
                inputNombre.value = `${p.nombre || ''} ${p.apellido_paterno || ''} ${p.apellido_materno || ''}`.trim();
            }
            if (inputTelefono && !inputTelefono.value && p.numero_telefono) {
                inputTelefono.value = p.numero_telefono;
            }
            if (inputCorreo && !inputCorreo.value && p.correo_electronico) {
                inputCorreo.value = p.correo_electronico;
            }
        } catch {}
    };

    inputNombre?.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\d/g, '');
    });
    inputTelefono?.addEventListener('input', (e) => {
        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
    });
    inputFecha?.addEventListener('change', actualizarDisponibilidad);
    selectEstilista?.addEventListener('change', actualizarDisponibilidad);

    formCita.addEventListener('submit', async (e) => {
        e.preventDefault();
        const optServ = selectServicio?.options[selectServicio.selectedIndex];
        const nombre_cliente = inputNombre?.value.trim() || '';
        const telefono = inputTelefono?.value.replace(/\D/g, '') || '';
        const correo = inputCorreo?.value.trim() || '';
        const servicio_clave = selectServicio?.value || '';
        const servicio_nombre = optServ?.dataset.nombre || optServ?.textContent || servicio_clave;
        const estilista = selectEstilista?.value || 'Sin preferencia';
        const modalidad = selectModalidad?.value || 'En sucursal (Centro)';
        const fecha = inputFecha?.value || '';
        const hora = selectHora?.value || '';
        const notas = inputNotas?.value.trim() || '';

        if (!nombre_cliente || telefono.length !== 10 || !servicio_clave || !fecha || !hora) {
            mostrarMensaje('Completa nombre, teléfono de 10 dígitos, servicio, fecha y hora.', 'error');
            return;
        }
        if (fecha < hoyISO()) {
            mostrarMensaje('No puedes agendar en una fecha pasada.', 'error');
            return;
        }

        const [anio, mes, dia] = fecha.split('-').map(Number);
        if (new Date(anio, mes - 1, dia).getDay() === 0 && !HORAS_DOMINGO.includes(hora)) {
            mostrarMensaje('Los domingos nuestro horario de atención es de 11:00 AM a 5:00 PM.', 'error');
            return;
        }

        try {
            const ocupadas = await obtenerHorasOcupadas(fecha, estilista);
            if (ocupadas.includes(hora)) {
                mostrarMensaje('Ese horario acaba de ser reservado. Selecciona otra hora disponible.', 'error');
                await actualizarDisponibilidad();
                return;
            }

            const { error } = await supabase.from('citas').insert({
                usuario_id: usuarioIdActual,
                nombre_cliente,
                telefono,
                correo,
                servicio_clave,
                servicio_nombre,
                estilista,
                modalidad,
                fecha,
                hora,
                notas,
                estado: 'PENDIENTE',
            });
            if (error) throw error;

            mostrarMensaje(
                `¡Reservación registrada para el ${fecha} a las ${hora}! Te esperamos en YADY ESTUDIO.`,
                'exito'
            );
            if (selectHora) selectHora.value = '';
            if (inputNotas) inputNotas.value = '';
            await actualizarDisponibilidad();
        } catch (err) {
            mostrarMensaje(err.message || 'No se pudo registrar la cita en Supabase.', 'error');
        }
    });

    document.getElementById('btn-cita-whatsapp')?.addEventListener('click', () => {
        const nombre = inputNombre?.value.trim() || 'Clienta';
        const optServ = selectServicio?.options[selectServicio.selectedIndex];
        const servicio = optServ?.value ? optServ.textContent : 'Asesoría de servicio';
        const fecha = inputFecha?.value || 'Por definir';
        const hora = selectHora?.value || 'Por definir';
        const estilista = selectEstilista?.value || 'Sin preferencia';
        const modalidad = selectModalidad?.value || 'En sucursal (Centro)';
        const notas = inputNotas?.value.trim();

        const mensaje = [
            `Hola YADY ESTUDIO, soy ${nombre} y me gustaría solicitar una cita:`,
            `• Servicio: ${servicio}`,
            `• Especialista: ${estilista}`,
            `• Modalidad: ${modalidad}`,
            `• Fecha y hora: ${fecha} (${hora})`,
            notas ? `• Notas: ${notas}` : '',
        ]
            .filter(Boolean)
            .join('\n');

        window.open(`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener,noreferrer');
    });

    (async () => {
        await cargarServiciosBD();
        await autocompletarSesion();

        const params = new URLSearchParams(window.location.search);
        const servUrl = params.get('servicio');
        if (servUrl && selectServicio) {
            selectServicio.value = servUrl;
            const estiloElegido = params.get('estilo');
            if (estiloElegido && inputNotas && !inputNotas.value) {
                inputNotas.value = `Estilo de referencia del Lookbook: ${estiloElegido}`;
            }
        }

        if (inputFecha) {
            const hoy = hoyISO();
            inputFecha.min = hoy;
            if (!inputFecha.value) inputFecha.value = hoy;
            await actualizarDisponibilidad();
        }
    })();
}
