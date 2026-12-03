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
        feedbackBox.className = tipo === 'error'
            ? 'mb-4 rounded border border-red-200 bg-red-50 p-3.5 text-sm text-red-800'
            : 'mb-4 rounded border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800';
    };

    const cargarServiciosBD = async () => {
        if (!selectServicio) return;
        try {
            const servicios = await obtenerServiciosActivos();
            if (!servicios.length) return;
            selectServicio.innerHTML = '<option value="">Selecciona un servicio...</option>' + servicios.map((s) => {
                const tarifa = Number(s.es_valoracion) ? 'Previa valoración' : `Desde $${Number(s.precio).toLocaleString('es-MX')} MXN`;
                return `<option value="${String(s.clave).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${String(s.nombre)} — ${tarifa}</option>`;
            }).join('');
        } catch (error) {
            console.error('No se pudieron cargar los servicios:', error);
        }
    };

    const actualizarDisponibilidad = () =>
        poblarOpcionesHora(selectHora, inputFecha?.value, selectEstilista?.value || 'Sin preferencia');

    const autocompletarSesion = async () => {
        try {
            const auth = await obtenerSesionYPerfil();
            if (!auth?.perfil) return;
            const perfil = auth.perfil;
            usuarioIdActual = perfil.id;
            if (inputNombre && !inputNombre.value) inputNombre.value = `${perfil.nombre || ''} ${perfil.apellido_paterno || ''} ${perfil.apellido_materno || ''}`.trim();
            if (inputTelefono && !inputTelefono.value && perfil.numero_telefono) inputTelefono.value = perfil.numero_telefono;
            if (inputCorreo && !inputCorreo.value && perfil.correo_electronico) inputCorreo.value = perfil.correo_electronico;
        } catch (error) {
            console.error('No se pudo recuperar la sesión:', error);
        }
    };

    inputNombre?.addEventListener('input', (event) => { event.target.value = event.target.value.replace(/\d/g, ''); });
    inputTelefono?.addEventListener('input', (event) => { event.target.value = event.target.value.replace(/\D/g, '').slice(0, 10); });
    inputFecha?.addEventListener('change', actualizarDisponibilidad);
    selectEstilista?.addEventListener('change', actualizarDisponibilidad);

    formCita.addEventListener('submit', async (event) => {
        event.preventDefault();
        const opcionServicio = selectServicio?.options[selectServicio.selectedIndex];
        const nombre_cliente = inputNombre?.value.trim() || '';
        const telefono = inputTelefono?.value.replace(/\D/g, '') || '';
        const correo = inputCorreo?.value.trim() || '';
        const servicio_clave = selectServicio?.value || '';
        const servicio_nombre = opcionServicio?.textContent || servicio_clave;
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

        const botonEnviar = formCita.querySelector('[type="submit"]');
        if (botonEnviar) botonEnviar.disabled = true;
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
            mostrarMensaje(`¡Reservación registrada para el ${fecha} a las ${hora}! Te esperamos en YADY ESTUDIO.`, 'exito');
            if (selectHora) selectHora.value = '';
            if (inputNotas) inputNotas.value = '';
            await actualizarDisponibilidad();
        } catch (error) {
            mostrarMensaje(error.message || 'No se pudo registrar la cita en Supabase.', 'error');
        } finally {
            if (botonEnviar) botonEnviar.disabled = false;
        }
    });

    document.getElementById('btn-cita-whatsapp')?.addEventListener('click', () => {
        const nombre = inputNombre?.value.trim() || 'Clienta';
        const opcionServicio = selectServicio?.options[selectServicio.selectedIndex];
        const servicio = opcionServicio?.value ? opcionServicio.textContent : 'Asesoría de servicio';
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
        ].filter(Boolean).join('\n');
        window.open(`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener,noreferrer');
    });

    (async () => {
        await cargarServiciosBD();
        await autocompletarSesion();
        const params = new URLSearchParams(window.location.search);
        const servicioUrl = params.get('servicio');
        if (servicioUrl && selectServicio) {
            selectServicio.value = servicioUrl;
            const estiloElegido = params.get('estilo');
            if (estiloElegido && inputNotas && !inputNotas.value) inputNotas.value = `Estilo de referencia del Lookbook: ${estiloElegido}`;
        }
        if (inputFecha) {
            inputFecha.min = hoyISO();
            if (!inputFecha.value) inputFecha.value = hoyISO();
            await actualizarDisponibilidad();
        }
    })();
}
