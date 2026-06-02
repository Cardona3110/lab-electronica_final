/* ══════════════════════════════════════════
   SAVE BUTTON – Guardado, limpieza y PDF
   v4 – sin congelamiento, con firmas como archivo
══════════════════════════════════════════ */

const SaveButton = (() => {

    /* ── Spinner en el botón mientras guarda ── */
    function _setLoading(btn, loading) {
        if (loading) {
            btn.disabled = true;
            btn.dataset.originalHtml = btn.innerHTML;
            btn.innerHTML = `<svg style="animation:spin 1s linear infinite;width:1.25rem;height:1.25rem"
                xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle style="opacity:.25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path style="opacity:.75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg> Guardando...`;
            if (!document.getElementById('spin-style')) {
                const s = document.createElement('style');
                s.id = 'spin-style';
                s.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
                document.head.appendChild(s);
            }
        } else {
            btn.disabled = false;
            btn.innerHTML = btn.dataset.originalHtml || 'Guardar';
        }
    }

    /* ── Habilita botón exportar con ID real ── */
    function _habilitarExportar(btnId, tipo, id) {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        btn.onclick = () => exportarPdf(tipo, id);
        btn.title = `Exportar PDF (ID: ${id})`;
    }

    /* ── Limpiar formularios (sin setTimeout para evitar congelamiento) ── */
    function _limpiarAcceso() {
        const el = document.getElementById('acceso-lab-name');
        if (el) el.value = '';
        State.resetAccessRows();
        PageControlAcceso.renderTable();
    }

    function _limpiarAsistencia() {
        const el = document.getElementById('asistencia-lab-name');
        if (el) el.value = '';
        State.resetAttendanceRows();
        PageControlAsistencia.renderTable();
    }

    function _limpiarEntrenamiento() {
        ['et-nombre','et-laboratorio','et-rol','et-fecha-inicio','et-fecha-fin','et-firmado-por','et-firma-img-data'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        State.resetInduccionRows();
        State.resetEntrenamientoRows();
        PageEntrenamiento.renderInduccionTable();
        PageEntrenamiento.renderEntrenamientoTable();
        PageEntrenamiento.updateTotals();
    }

    function _limpiarPrestamo() {
        const labInput = document.getElementById('prestamo-lab-name');
        if (labInput) labInput.value = '';
        document.querySelectorAll('input.sol-cedula, input.sol-nombre').forEach(el => { el.value = ''; });
        document.querySelectorAll('input[name="tipo-solicitante"]').forEach(el => { el.checked = false; });
        [
            'input.prestamo-fecha-desde',
            'input.prestamo-fecha-hasta',
            'input.prestamo-firma',
            'input.prestamo-entregado-por',
            'input.prestamo-firma-entrega',
            'input.prestamo-fecha-entrega',
            'input.prestamo-hora-entrega',
            'input.prestamo-devuelto-a',
            'input.prestamo-firma-devolucion',
            'input.prestamo-fecha-devolucion',
            'input.prestamo-hora-devolucion',
        ].forEach(sel => {
            const el = document.querySelector(sel);
            if (el) el.value = '';
        });
        const obs = document.querySelector('textarea.prestamo-obs');
        if (obs) obs.value = '';
        const firmaImgHidden = document.getElementById('prestamo-firma-img-data');
        if (firmaImgHidden) firmaImgHidden.value = '';
        const firmaEntregaImg = document.getElementById('prestamo-firma-entrega-img-data');
        if (firmaEntregaImg) firmaEntregaImg.value = '';
        const firmaDevolucionImg = document.getElementById('prestamo-firma-devolucion-img-data');
        if (firmaDevolucionImg) firmaDevolucionImg.value = '';
        State.resetMaterialRows();
        PagePrestamos.renderMaterialTable();
    }


    /* ════════════════════════════════════
       GUARDAR CONTROL DE ACCESO
    ════════════════════════════════════ */
    async function guardarControlAcceso(btnEl) {
        _setLoading(btnEl, true);

        const labNombre = document.getElementById('acceso-lab-name')?.value?.trim() || '';
        if (!labNombre) {
            Toast.show('Ingresa el nombre del laboratorio antes de guardar.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        // Recolectar filas incluyendo firma como base64 si existe
        const registros = State.getAccessRows()
            .filter(r => r.usuario.trim() !== '')
            .map(r => ({
                fecha:          r.fecha             || null,
                nombre_usuario: r.usuario,
                cargo:          r.cargo             || '',
                motivo:         r.motivo            || '',
                hora_ingreso:   r.horaIngreso       || null,
                hora_salida:    r.horaSalida        || null,
                firma:          r.firma             || '',
                firma_img:      r.firmaImgBase64    || '',   // base64 de imagen de firma
                observaciones:  r.observaciones     || '',
            }));

        if (registros.length === 0) {
            Toast.show('Agrega al menos un registro con nombre de usuario.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const payload  = { nombre_laboratorio: labNombre, registros };
        const editingId = PageControlAcceso._editingId || null;

        let res;
        try {
            res = editingId
                ? await Api.controlAcceso.editar(editingId, payload)
                : await Api.controlAcceso.guardar(payload);
        } catch(e) {
            Toast.show('Error de red al guardar.', 'error');
            _setLoading(btnEl, false);
            return;
        }

        _setLoading(btnEl, false);

        if (res.success) {
            const id = editingId || res.data.id;
            PageControlAcceso._lastSavedId = id;
            PageControlAcceso._editingId   = null;
            _habilitarExportar('btn-exportar-acceso', 'control_acceso', id);
            Toast.show(editingId ? `Actualizado correctamente. ID: ${id}` : `Guardado correctamente. ID: ${id}`, 'success');
            _limpiarAcceso();
        } else {
            Toast.show(res.error || 'Error al guardar.', 'error');
        }
    }


    /* ════════════════════════════════════
       GUARDAR CONTROL DE ASISTENCIA
    ════════════════════════════════════ */
    async function guardarControlAsistencia(btnEl) {
        _setLoading(btnEl, true);

        const labNombre = document.getElementById('asistencia-lab-name')?.value?.trim() || '';
        if (!labNombre) {
            Toast.show('Ingresa el nombre del laboratorio antes de guardar.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const tipoMap = {
            estudiante: 'estudiante', docente: 'docente', egresado: 'egresado',
            servidorPublico: 'servidor_publico', contratista: 'contratista', externo: 'externo',
        };

        const registros = State.getAttendanceRows()
            .filter(r => r.nombresApellidos.trim() !== '')
            .map(r => {
                let tipo_publico = '';
                for (const [key, val] of Object.entries(tipoMap)) {
                    if (r[key]) { tipo_publico = val; break; }
                }
                return {
                    fecha:             r.fecha           || null,
                    nombres_apellidos: r.nombresApellidos,
                    programa_empresa:  r.programaEmpresa || '',
                    tipo_publico,
                    correo:    r.correo          || '',
                    firma:     r.firma           || '',
                    firma_img: r.firmaImgBase64  || '',
                };
            });

        if (registros.length === 0) {
            Toast.show('Agrega al menos un asistente.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const sinTipo = registros.filter(r => !r.tipo_publico);
        if (sinTipo.length > 0) {
            Toast.show(`${sinTipo.length} fila(s) sin tipo de público seleccionado.`, 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const payload   = { nombre_laboratorio: labNombre, registros };
        const editingId = PageControlAsistencia._editingId || null;

        let res;
        try {
            res = editingId
                ? await Api.controlAsistencia.editar(editingId, payload)
                : await Api.controlAsistencia.guardar(payload);
        } catch(e) {
            Toast.show('Error de red al guardar.', 'error');
            _setLoading(btnEl, false);
            return;
        }

        _setLoading(btnEl, false);

        if (res.success) {
            const id = editingId || res.data.id;
            PageControlAsistencia._lastSavedId = id;
            PageControlAsistencia._editingId   = null;
            _habilitarExportar('btn-exportar-asistencia', 'control_asistencia', id);
            Toast.show(editingId ? `Actualizado correctamente. ID: ${id}` : `Guardado correctamente. ID: ${id}`, 'success');
            _limpiarAsistencia();
        } else {
            Toast.show(res.error || 'Error al guardar.', 'error');
        }
    }


    /* ════════════════════════════════════
       GUARDAR ENTRENAMIENTO
    ════════════════════════════════════ */
    async function guardarEntrenamiento(btnEl) {
        _setLoading(btnEl, true);

        const labNombre = document.getElementById('et-laboratorio')?.value?.trim() || '';
        const nombre    = document.getElementById('et-nombre')?.value?.trim()       || '';

        if (!labNombre) { Toast.show('Ingresa el nombre del laboratorio.', 'warning'); _setLoading(btnEl, false); return; }
        if (!nombre)    { Toast.show('Ingresa el nombre de la persona.',   'warning'); _setLoading(btnEl, false); return; }

        const mapRow = r => ({
            tema:           r.tema        || '',
            subtemas:       r.subtemas    || '',
            fecha_hora:     r.fechaHora   || null,
            duracion_horas: r.duracion !== '' ? r.duracion : null,
            responsable:    r.responsable || '',
            calificacion:   r.calificacion !== '' ? parseInt(r.calificacion, 10) : null,
        });

        const induccion = State.getInduccionRows().filter(r => r.tema.trim() !== '').map(mapRow);
        const tecnico   = State.getEntrenamientoRows().filter(r => r.tema.trim() !== '').map(mapRow);

        if (induccion.length === 0 && tecnico.length === 0) {
            Toast.show('Agrega al menos un ítem de inducción o entrenamiento.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const payload = {
            nombre_laboratorio:    labNombre,
            nombre_persona:        nombre,
            rol_persona:           document.getElementById('et-rol')?.value?.trim()    || '',
            fecha_inicio:          document.getElementById('et-fecha-inicio')?.value   || null,
            fecha_fin:             document.getElementById('et-fecha-fin')?.value      || null,
            firmado_por:           document.getElementById('et-firmado-por')?.value?.trim() || '',
            firma_img:             document.getElementById('et-firma-img-data')?.value || '',
            induccion,
            entrenamiento_tecnico: tecnico,
        };

        const editingId = PageEntrenamiento._editingId || null;

        let res;
        try {
            res = editingId
                ? await Api.entrenamiento.editar(editingId, payload)
                : await Api.entrenamiento.guardar(payload);
        } catch(e) {
            Toast.show('Error de red al guardar.', 'error');
            _setLoading(btnEl, false);
            return;
        }

        _setLoading(btnEl, false);

        if (res.success) {
            const id = editingId || res.data.id;
            PageEntrenamiento._lastSavedId = id;
            PageEntrenamiento._editingId   = null;
            _habilitarExportar('btn-exportar-entrenamiento', 'entrenamiento', id);
            Toast.show(editingId ? `Plan actualizado. ID: ${id}` : `Plan guardado. ID: ${id}`, 'success');
            _limpiarEntrenamiento();
        } else {
            Toast.show(res.error || 'Error al guardar.', 'error');
        }
    }


    /* ════════════════════════════════════
       GUARDAR PRÉSTAMO
    ════════════════════════════════════ */
    async function guardarPrestamo(btnEl) {
        _setLoading(btnEl, true);

        const labNombre = document.getElementById('prestamo-lab-name')?.value?.trim() || '';
        if (!labNombre) {
            Toast.show('Ingresa el nombre del laboratorio.', 'warning');
            _setLoading(btnEl, false);
            return;
        }

        const cedulas      = document.querySelectorAll('input.sol-cedula');
        const nombres      = document.querySelectorAll('input.sol-nombre');
        const solicitantes = [];
        cedulas.forEach((cel, i) => {
            const nom = nombres[i]?.value?.trim() || '';
            if (nom) solicitantes.push({ cedula_codigo: cel.value.trim(), nombres_apellidos: nom });
        });

        const items = State.getMaterialRows()
            .filter(r => r.descripcion.trim() !== '')
            .map(r => ({
                descripcion:       r.descripcion,
                marca:             r.marca            || '',
                modelo_version:    r.modeloVersion    || '',
                numero_inventario: r.numeroInventario || '',
            }));

        if (solicitantes.length === 0) { Toast.show('Agrega al menos un solicitante.', 'warning'); _setLoading(btnEl, false); return; }
        if (items.length === 0)        { Toast.show('Agrega al menos un material.',    'warning'); _setLoading(btnEl, false); return; }

        // Recolectar firma img del solicitante si existe
        const firmaImgEl = document.getElementById('prestamo-firma-img-data');

        const payload = {
            nombre_laboratorio: labNombre,
            tipo_responsable:   document.querySelector('input[name="tipo-solicitante"]:checked')?.value || '',
            fecha_desde:        document.querySelector('input.prestamo-fecha-desde')?.value || null,
            fecha_hasta:        document.querySelector('input.prestamo-fecha-hasta')?.value || null,
            firma_solicitante:  document.querySelector('input.prestamo-firma')?.value?.trim() || '',
            firma_img:          firmaImgEl?.value || '',
            observaciones:      document.querySelector('textarea.prestamo-obs')?.value?.trim() || '',
            entregado_por:      document.querySelector('input.prestamo-entregado-por')?.value?.trim() || '',
            firma_entrega:      document.querySelector('input.prestamo-firma-entrega')?.value?.trim() || '',
            firma_entrega_img:  document.getElementById('prestamo-firma-entrega-img-data')?.value || '',
            fecha_entrega:      document.querySelector('input.prestamo-fecha-entrega')?.value || null,
            hora_entrega:       document.querySelector('input.prestamo-hora-entrega')?.value || null,
            devuelto_a:         document.querySelector('input.prestamo-devuelto-a')?.value?.trim() || '',
            firma_devolucion:   document.querySelector('input.prestamo-firma-devolucion')?.value?.trim() || '',
            firma_devolucion_img: document.getElementById('prestamo-firma-devolucion-img-data')?.value || '',
            fecha_devolucion:   document.querySelector('input.prestamo-fecha-devolucion')?.value || null,
            hora_devolucion:    document.querySelector('input.prestamo-hora-devolucion')?.value || null,
            solicitantes,
            items,
        };

        const editingId = PagePrestamos._editingId || null;

        let res;
        try {
            res = editingId
                ? await Api.prestamos.editar(editingId, payload)
                : await Api.prestamos.guardar(payload);
        } catch(e) {
            Toast.show('Error de red al guardar.', 'error');
            _setLoading(btnEl, false);
            return;
        }

        _setLoading(btnEl, false);

        if (res.success) {
            const id = editingId || res.data.id;
            PagePrestamos._lastSavedId = id;
            PagePrestamos._editingId   = null;
            _habilitarExportar('btn-exportar-prestamo', 'prestamos', id);
            Toast.show(editingId ? `Solicitud actualizada. ID: ${id}` : `Solicitud guardada. ID: ${id}`, 'success');
            _limpiarPrestamo();
        } else {
            Toast.show(res.error || 'Error al guardar.', 'error');
        }
    }


    /* ════════════════════════════════════
       EXPORTAR PDF
    ════════════════════════════════════ */
    function exportarPdf(tipo, id) {
        if (!id) {
            Toast.show('Primero guarda el formulario para exportarlo a PDF.', 'warning');
            return;
        }
        Api.pdf.exportar(tipo, id);
    }

    return {
        guardarControlAcceso,
        guardarControlAsistencia,
        guardarEntrenamiento,
        guardarPrestamo,
        exportarPdf,
    };

})();
