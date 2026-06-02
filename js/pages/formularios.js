/* ══════════════════════════════════════════
   PAGE: FORMULARIOS GUARDADOS
   – Carga datos reales desde la API
   – Ver detalle en modal
   – Navegar a editar (carga datos en formulario)
   – Sin columna Estado
   – Eliminar con confirmación
══════════════════════════════════════════ */

const PageFormularios = (() => {

    let _allForms = [];

    const _tipos = [
        { label: 'Entrenamiento',         apiKey: 'entrenamiento',      fetch: () => Api.entrenamiento.listar()      },
        { label: 'Control de Acceso',     apiKey: 'control_acceso',     fetch: () => Api.controlAcceso.listar()      },
        { label: 'Control de Asistencia', apiKey: 'control_asistencia', fetch: () => Api.controlAsistencia.listar()  },
        { label: 'Préstamos',             apiKey: 'prestamos',          fetch: () => Api.prestamos.listar()          },
    ];

    /* ── Render estructura ── */
    function render() {
        return `
            <!-- Stats -->
            <div class="grid grid--5 mb-6">
                ${_statCard('stat-total',       'Total',                'icon--blue'  )}
                ${_statCard('stat-entren',      'Entrenamiento',        'icon--green' )}
                ${_statCard('stat-acceso',      'Control de Acceso',    'icon--purple')}
                ${_statCard('stat-asistencia',  'Control Asistencia',   'icon--orange')}
                ${_statCard('stat-prestamos',   'Préstamos',            'icon--red'   )}
            </div>

            <!-- Filtros -->
            <div class="actions-row">
                <div class="actions-row__left search-wrap">
                    ${Icons.get('search')}
                    <input
                        type="text"
                        class="input"
                        id="form-search"
                        placeholder="Buscar por título o laboratorio..."
                        oninput="PageFormularios.applyFilters()"
                        aria-label="Buscar formulario"
                    />
                </div>
                <div class="actions-row__right">
                    <select class="input" id="form-filter" onchange="PageFormularios.applyFilters()">
                        <option value="todos">Todos los tipos</option>
                        <option value="Entrenamiento">Entrenamiento</option>
                        <option value="Control de Acceso">Control de Acceso</option>
                        <option value="Control de Asistencia">Control de Asistencia</option>
                        <option value="Préstamos">Préstamos</option>
                    </select>
                    <button class="btn btn--outline" onclick="PageFormularios.reload()">
                        🔄 Actualizar
                    </button>
                </div>
            </div>

            <!-- Tabla -->
            <div class="card" style="padding:var(--space-6)">
                <h2 class="section-title">Formularios Guardados</h2>
                <div id="form-loading" class="empty-state">
                    <p>Cargando formularios...</p>
                </div>
                <div class="table-wrap hidden" id="form-table-wrap">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Tipo</th>
                                <th>Título / Detalle</th>
                                <th>Laboratorio</th>
                                <th>Fecha guardado</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="forms-tbody"></tbody>
                    </table>
                </div>
                <div id="forms-empty" class="empty-state hidden">
                    ${Icons.get('fileText')}
                    <p>No se encontraron formularios.</p>
                </div>
            </div>

            <!-- Modal Ver -->
            <div id="ver-modal" class="modal-overlay hidden" role="dialog" aria-modal="true">
                <div class="modal-box" style="max-width:56rem">
                    <div class="modal-header">
                        <h2 id="ver-modal-title" class="modal-title">Detalle del formulario</h2>
                        <button class="icon-btn" onclick="PageFormularios.cerrarModal()" aria-label="Cerrar">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                        </button>
                    </div>
                    <div id="ver-modal-body" style="max-height:70vh;overflow-y:auto">
                        <p class="text-sm color-gray-400">Cargando...</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn--outline" onclick="PageFormularios.cerrarModal()">Cerrar</button>
                        <button class="btn btn--outline" id="ver-modal-pdf-btn">
                            ${Icons.get('download')} Exportar PDF
                        </button>
                        <button class="btn btn--primary" id="ver-modal-edit-btn">
                            ${Icons.get('edit')} Editar formulario
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    function _statCard(id, label, color) {
        return `
            <div class="card">
                <div class="stat-card">
                    <div>
                        <p class="stat-card__label">${label}</p>
                        <h3 class="stat-card__value" id="${id}">–</h3>
                    </div>
                    <div class="stat-card__icon ${color}">${Icons.get('fileText')}</div>
                </div>
            </div>`;
    }

    /* ── Carga datos desde la API ── */
    async function loadData() {
        _allForms = [];
        const results = await Promise.allSettled(_tipos.map(t => t.fetch()));

        results.forEach((result, i) => {
            const tipo = _tipos[i];
            if (result.status === 'fulfilled' && result.value?.success) {
                const data = result.value.data;
                const list = data.formularios || data.planes || data.solicitudes || [];
                list.forEach(item => _allForms.push(_normalizar(item, tipo.label, tipo.apiKey)));
            }
        });

        _allForms.sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
        _updateStats();
        _renderTable(_allForms);

        document.getElementById('form-loading')?.classList.add('hidden');
        document.getElementById('form-table-wrap')?.classList.remove('hidden');
    }

    function _normalizar(item, tipo, apiKey) {
        let titulo = '', detalle = '';
        switch (tipo) {
            case 'Entrenamiento':
                titulo  = `Plan – ${item.nombre_persona || ''}`;
                detalle = item.rol_persona || '';
                break;
            case 'Control de Acceso':
                titulo  = 'Control de Acceso';
                detalle = `${item.total_registros || 0} registro(s)`;
                break;
            case 'Control de Asistencia':
                titulo  = 'Control de Asistencia';
                detalle = `${item.total_registros || 0} asistente(s)`;
                break;
            case 'Préstamos':
                titulo  = 'Solicitud de Préstamo';
                detalle = `${item.num_items || 0} equipo(s) · ${item.num_solicitantes || 0} solicitante(s)`;
                break;
        }
        return {
            id:          item.id,
            tipo,
            apiKey,
            titulo,
            detalle,
            laboratorio: item.nombre_laboratorio || '',
            rawDate:     item.created_at         || '',
            fecha:       item.created_at ? new Date(item.created_at).toLocaleString('es-CO', { dateStyle:'short', timeStyle:'short' }) : '–',
            search:      (titulo + ' ' + (item.nombre_laboratorio || '') + ' ' + (item.nombre_persona || '')).toLowerCase(),
        };
    }

    function _updateStats() {
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        set('stat-total',      _allForms.length);
        set('stat-entren',     _allForms.filter(f => f.tipo === 'Entrenamiento').length);
        set('stat-acceso',     _allForms.filter(f => f.tipo === 'Control de Acceso').length);
        set('stat-asistencia', _allForms.filter(f => f.tipo === 'Control de Asistencia').length);
        set('stat-prestamos',  _allForms.filter(f => f.tipo === 'Préstamos').length);
    }

    function _renderTable(forms) {
        const tbody = document.getElementById('forms-tbody');
        if (!tbody) return;

        const wrap  = document.getElementById('form-table-wrap');
        const empty = document.getElementById('forms-empty');

        if (forms.length === 0) {
            if (tbody) tbody.innerHTML = '';
            wrap?.classList.add('hidden');
            empty?.classList.remove('hidden');
            return;
        }
        wrap?.classList.remove('hidden');
        empty?.classList.add('hidden');

        tbody.innerHTML = forms.map(f => `
            <tr data-id="${f.id}" data-tipo="${Utils.escapeHtml(f.tipo)}" data-search="${Utils.escapeHtml(f.search)}">
                <td>
                    <span class="badge ${Utils.typeBadgeClass(f.tipo)}">${Utils.escapeHtml(f.tipo)}</span>
                </td>
                <td>
                    <p class="font-medium">${Utils.escapeHtml(f.titulo)}</p>
                    <p class="text-xs color-gray-500 mt-2">${Utils.escapeHtml(f.detalle)}</p>
                </td>
                <td class="text-sm color-gray-500">${Utils.escapeHtml(f.laboratorio)}</td>
                <td class="text-sm color-gray-500">${Utils.escapeHtml(f.fecha)}</td>
                <td>
                    <div class="flex gap-2">
                        <button
                            class="btn btn--sm btn--outline"
                            title="Ver detalles"
                            onclick="PageFormularios.ver(${f.id}, '${f.apiKey}', '${Utils.escapeHtml(f.tipo)}')"
                        >${Icons.get('eye')}</button>
                        <button
                            class="btn btn--sm btn--outline"
                            title="Exportar PDF"
                            onclick="PageFormularios.exportarPdf(${f.id}, '${f.apiKey}')"
                        >${Icons.get('download')}</button>
                        <button
                            class="btn btn--sm btn--danger-outline"
                            title="Eliminar"
                            onclick="PageFormularios.eliminar(${f.id}, '${Utils.escapeHtml(f.tipo)}')"
                        >${Icons.get('trash')}</button>
                    </div>
                </td>
            </tr>`).join('');
    }

    /* ── Filtros ── */
    function applyFilters() {
        const q = (document.getElementById('form-search')?.value || '').toLowerCase().trim();
        const t = document.getElementById('form-filter')?.value || 'todos';
        const filtered = _allForms.filter(f =>
            (t === 'todos' || f.tipo === t) && (!q || f.search.includes(q))
        );
        _renderTable(filtered);
        _updateStats();
    }

    async function reload() {
        document.getElementById('form-loading')?.classList.remove('hidden');
        document.getElementById('form-table-wrap')?.classList.add('hidden');
        await loadData();
    }


    /* ════════════════════════════════════
       VER DETALLE EN MODAL
    ════════════════════════════════════ */
    async function ver(id, apiKey, tipo) {
        // Abrir modal con spinner
        const modal = document.getElementById('ver-modal');
        const body  = document.getElementById('ver-modal-body');
        const title = document.getElementById('ver-modal-title');
        if (!modal) return;

        title.textContent = `${tipo} – ID ${id}`;
        body.innerHTML = '<p class="text-sm color-gray-400">Cargando...</p>';
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // Configurar botones del modal
        document.getElementById('ver-modal-pdf-btn').onclick  = () => exportarPdf(id, apiKey);
        document.getElementById('ver-modal-edit-btn').onclick = () => { cerrarModal(); editarFormulario(id, apiKey, tipo); };

        // Cargar datos
        const apiMap = {
            control_acceso:     () => Api.controlAcceso.ver(id),
            control_asistencia: () => Api.controlAsistencia.ver(id),
            entrenamiento:      () => Api.entrenamiento.ver(id),
            prestamos:          () => Api.prestamos.ver(id),
        };

        let res;
        try { res = await apiMap[apiKey](); }
        catch { res = { success: false, error: 'Error de red.' }; }

        if (!res?.success) {
            body.innerHTML = `<p class="text-sm" style="color:var(--color-primary)">${res?.error || 'Error al cargar.'}</p>`;
            return;
        }

        body.innerHTML = _renderDetalle(res.data, apiKey, tipo);
    }

    function cerrarModal() {
        document.getElementById('ver-modal')?.classList.add('hidden');
        document.body.style.overflow = '';
    }

    /* ── Cierra modal con Escape ── */
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') cerrarModal();
    });

    /* ── Renderiza el contenido del modal según tipo ── */
    function _renderDetalle(data, apiKey, tipo) {
        switch (apiKey) {
            case 'control_acceso':     return _detalleAcceso(data);
            case 'control_asistencia': return _detalleAsistencia(data);
            case 'entrenamiento':      return _detalleEntrenamiento(data);
            case 'prestamos':          return _detallePrestamo(data);
            default:                   return '<p>Sin vista disponible.</p>';
        }
    }

    function _field(label, value) {
        if (!value) return '';
        return `<div style="margin-bottom:.5rem"><span class="text-sm font-semibold color-gray-600">${label}:</span> <span class="text-sm">${Utils.escapeHtml(String(value))}</span></div>`;
    }

    function _tableHeader(cols, widths = []) {
        return '<thead><tr style="background:var(--color-primary);color:#fff">' +
            cols.map((c, i) => `<th style="padding:.4rem .6rem;font-size:.75rem;${widths[i] ? `width:${widths[i]}` : ''}">${c}</th>`).join('') +
            '</tr></thead>';
    }

    function _detalleAcceso(data) {
        const rows = (data.registros || []).map(r => {
            const firmaCell = r.firma_img
                ? `<img src="${r.firma_img}" style="height:1.5rem;max-width:4rem;object-fit:contain;cursor:pointer" onclick="Firma.verFirma('${r.firma_img}')" title="Ver firma" />`
                : (r.firma || '');
            return `
            <tr style="border-bottom:1px solid var(--color-gray-100)">
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.fecha || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.nombre_usuario || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.cargo || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.motivo || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.hora_ingreso || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.hora_salida || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${firmaCell}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.observaciones || '')}</td>
            </tr>`;
        }).join('');
        return `
            <div class="mb-4">
                ${_field('Laboratorio', data.nombre_laboratorio)}
                ${_field('Guardado', data.created_at ? new Date(data.created_at).toLocaleString('es-CO') : '')}
            </div>
            <div class="table-wrap">
                <table style="width:100%;border-collapse:collapse">
                    ${_tableHeader(['Fecha','Usuario','Cargo','Motivo','H.Ingreso','H.Salida','Firma','Observaciones'])}
                    <tbody>${rows || '<tr><td colspan="8" style="padding:.75rem;text-align:center;color:var(--color-gray-400)">Sin registros</td></tr>'}</tbody>
                </table>
            </div>`;
    }

    function _detalleAsistencia(data) {
        const tipoLabels = {
            estudiante: 'Estudiante',
            docente: 'Docente',
            egresado: 'Egresado',
            servidor_publico: 'Servidor pÃºblico',
            contratista: 'Contratista',
            externo: 'Externo',
        };
        const rows = (data.registros || []).map(r => {
            const tipoLabel = tipoLabels[r.tipo_publico] || r.tipo_publico || '';
            const firmaCell = r.firma_img
                ? `<img src="${r.firma_img}" style="height:1.5rem;max-width:4rem;object-fit:contain;cursor:pointer" onclick="Firma.verFirma('${r.firma_img}')" title="Ver firma" />`
                : (r.firma || '');
            return `
            <tr style="border-bottom:1px solid var(--color-gray-100)">
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.fecha || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.nombres_apellidos || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.programa_empresa || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${tipoLabel}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.correo || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${firmaCell}</td>
            </tr>`;
        }).join('');
        return `
            <div class="mb-4">
                ${_field('Laboratorio', data.nombre_laboratorio)}
                ${_field('Guardado', data.created_at ? new Date(data.created_at).toLocaleString('es-CO') : '')}
            </div>
            <div class="table-wrap">
                <table style="width:100%;border-collapse:collapse">
                    ${_tableHeader(['Fecha','Nombres y Apellidos','Programa/Empresa','Tipo','Correo','Firma'])}
                    <tbody>${rows || '<tr><td colspan="6" style="padding:.75rem;text-align:center;color:var(--color-gray-400)">Sin registros</td></tr>'}</tbody>
                </table>
            </div>`;
    }

    function _detalleEntrenamiento(data) {
        const calLabels = ['','1-Deficiente','2-Aceptable','3-Bueno','4-Sobresaliente','5-Excelente'];
        const renderSec = (rows, titulo) => {
            if (!rows || rows.length === 0) return '';
            const trs = rows.map(r => `
                <tr style="border-bottom:1px solid var(--color-gray-100)">
                    <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.tema || '')}</td>
                    <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.subtemas || '')}</td>
                    <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(r.responsable || '')}</td>
                    <td style="padding:.4rem .6rem;font-size:.8rem;text-align:center">${r.calificacion ? (calLabels[r.calificacion] || r.calificacion) : '–'}</td>
                </tr>`).join('');
            return `
                <p style="font-weight:600;margin:1rem 0 .4rem;font-size:.875rem">${titulo}</p>
                <div class="table-wrap">
                    <table style="width:100%;border-collapse:collapse">
                        ${_tableHeader(['Tema','Subtemas','Responsable','Calificación'],['30%','35%','20%','15%'])}
                        <tbody>${trs}</tbody>
                    </table>
                </div>`;
        };
        const pct = data.porcentaje ?? 0;
        const resultado = pct >= 80 ? 'APROBADO' : pct >= 40 ? 'REQUIERE CAPACITACIÓN' : 'REQUIERE SUPERVISIÓN';
        const col = pct >= 80 ? '#16a34a' : pct >= 40 ? '#d97706' : 'var(--color-primary)';
        return `
            <div class="grid grid--2 mb-4">
                <div>
                    ${_field('Laboratorio', data.nombre_laboratorio)}
                    ${_field('Persona', data.nombre_persona)}
                    ${_field('Rol', data.rol_persona)}
                </div>
                <div>
                    ${_field('Fecha inicio', data.fecha_inicio)}
                    ${_field('Fecha fin', data.fecha_fin)}
                    <div style="margin-top:.75rem;padding:.75rem;background:var(--color-gray-50);border-radius:.5rem">
                        <p class="text-sm font-semibold">Total: ${data.total ?? 0} &nbsp;|&nbsp; Porcentaje: ${pct}%</p>
                        <p class="text-sm font-bold mt-2" style="color:${col}">${resultado}</p>
                    </div>
                </div>
            </div>
            ${renderSec(data.induccion, 'INDUCCIÓN')}
            ${renderSec(data.entrenamiento_tecnico, 'ENTRENAMIENTO TÉCNICO')}`;
    }

    function _detallePrestamo(data) {
        const solRows = (data.solicitantes || []).map(s => `
            <tr style="border-bottom:1px solid var(--color-gray-100)">
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(s.cedula_codigo || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(s.nombres_apellidos || '')}</td>
            </tr>`).join('');
        const itemRows = (data.items || []).map(it => `
            <tr style="border-bottom:1px solid var(--color-gray-100)">
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(it.descripcion || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(it.marca || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(it.modelo_version || '')}</td>
                <td style="padding:.4rem .6rem;font-size:.8rem">${Utils.escapeHtml(it.numero_inventario || '')}</td>
            </tr>`).join('');
        const firmaImgCell = data.firma_img
            ? `<img src="${data.firma_img}" style="height:2rem;max-width:6rem;object-fit:contain;cursor:pointer;vertical-align:middle" onclick="Firma.verFirma('${data.firma_img}')" title="Ver firma" />`
            : Utils.escapeHtml(data.firma_solicitante || '–');

        return `
            <div class="grid grid--2 mb-4">
                <div>
                    ${_field('Laboratorio', data.nombre_laboratorio)}
                    ${_field('Tipo responsable', data.tipo_responsable)}
                    ${_field('Estado', data.estado)}
                    <div style="margin-bottom:.5rem">
                        <span class="text-sm font-semibold color-gray-600">Firma solicitante:</span>
                        <span style="margin-left:.5rem">${firmaImgCell}</span>
                    </div>
                </div>
                <div>
                    ${_field('Fecha desde', data.fecha_desde)}
                    ${_field('Fecha hasta', data.fecha_hasta)}
                    ${_field('Observaciones', data.observaciones)}
                </div>
            </div>
            <p style="font-weight:600;margin-bottom:.4rem;font-size:.875rem">SOLICITANTES</p>
            <div class="table-wrap mb-4">
                <table style="width:100%;border-collapse:collapse">
                    ${_tableHeader(['Cédula/Código','Nombres y Apellidos'],['30%','70%'])}
                    <tbody>${solRows}</tbody>
                </table>
            </div>
            <p style="font-weight:600;margin-bottom:.4rem;font-size:.875rem">MATERIALES / EQUIPOS</p>
            <div class="table-wrap">
                <table style="width:100%;border-collapse:collapse">
                    ${_tableHeader(['Descripción','Marca','Modelo/Versión','N° Inventario'],['40%','20%','20%','20%'])}
                    <tbody>${itemRows}</tbody>
                </table>
            </div>`;
    }


    /* ════════════════════════════════════
       EDITAR – carga datos en el formulario
    ════════════════════════════════════ */
    async function editarFormulario(id, apiKey, tipo) {
        Toast.show('Cargando formulario para editar...', 'info', 2000);

        const apiVer = {
            control_acceso:     () => Api.controlAcceso.ver(id),
            control_asistencia: () => Api.controlAsistencia.ver(id),
            entrenamiento:      () => Api.entrenamiento.ver(id),
            prestamos:          () => Api.prestamos.ver(id),
        };

        const pageMap = {
            control_acceso:     'control-acceso',
            control_asistencia: 'control-asistencia',
            entrenamiento:      'entrenamiento',
            prestamos:          'prestamos',
        };

        let res;
        try { res = await apiVer[apiKey](); }
        catch { Toast.show('Error al cargar el formulario.', 'error'); return; }

        if (!res?.success) { Toast.show(res?.error || 'Error al cargar.', 'error'); return; }

        // Guardar datos ANTES de navegar usando la API pública del Router
        Router.setPendingEdit({
            data:       res.data,
            apiKey,
            id,
            tipo,
            targetPage: pageMap[apiKey],
        });

        Router.navigate(pageMap[apiKey]);
    }

    // Público para que el Router lo llame desde _postRenderHooks
    function _cargarDatosEnFormulario(data, apiKey, id, tipo) {
        switch (apiKey) {
            case 'control_acceso':     _cargarAcceso(data, id); break;
            case 'control_asistencia': _cargarAsistencia(data, id); break;
            case 'entrenamiento':      _cargarEntrenamiento(data, id); break;
            case 'prestamos':          _cargarPrestamo(data, id); break;
        }
        Toast.show(`Editando ${tipo} ID: ${id}. Modifica y pulsa Guardar.`, 'info', 5000);
    }

    function _cargarAcceso(data, id) {
        const labEl = document.getElementById('acceso-lab-name');
        if (labEl) labEl.value = data.nombre_laboratorio || '';

        // Resetear state en una sola operación (sin loops)
        const regs = (data.registros || []);
        State.resetAccessRows(Math.max(regs.length, 10));

        regs.forEach((r, i) => {
            State.updateAccessRow(i, 'fecha',          r.fecha          || '');
            State.updateAccessRow(i, 'usuario',        r.nombre_usuario || '');
            State.updateAccessRow(i, 'cargo',          r.cargo          || '');
            State.updateAccessRow(i, 'motivo',         r.motivo         || '');
            State.updateAccessRow(i, 'horaIngreso',    r.hora_ingreso   || '');
            State.updateAccessRow(i, 'horaSalida',     r.hora_salida    || '');
            State.updateAccessRow(i, 'firma',          r.firma          || '');
            State.updateAccessRow(i, 'firmaImgBase64', r.firma_img      || '');
            State.updateAccessRow(i, 'observaciones',  r.observaciones  || '');
        });

        PageControlAcceso.renderTable();
        PageControlAcceso._editingId = id;

        const btnGuardar = document.getElementById('btn-guardar-acceso');
        if (btnGuardar) btnGuardar.innerHTML = `${Icons.get('save')} Guardar Cambios`;
    }

    function _cargarAsistencia(data, id) {
        const labEl = document.getElementById('asistencia-lab-name');
        if (labEl) labEl.value = data.nombre_laboratorio || '';

        const tipoInverse = {
            estudiante: 'estudiante', docente: 'docente', egresado: 'egresado',
            servidor_publico: 'servidorPublico', contratista: 'contratista', externo: 'externo',
        };

        const regs = (data.registros || []);
        State.resetAttendanceRows(Math.max(regs.length, 10));

        regs.forEach((r, i) => {
            State.updateAttendanceRow(i, 'fecha',            r.fecha             || '');
            State.updateAttendanceRow(i, 'nombresApellidos', r.nombres_apellidos || '');
            State.updateAttendanceRow(i, 'programaEmpresa',  r.programa_empresa  || '');
            State.updateAttendanceRow(i, 'correo',           r.correo            || '');
            State.updateAttendanceRow(i, 'firma',            r.firma             || '');
            State.updateAttendanceRow(i, 'firmaImgBase64',   r.firma_img         || '');
            if (r.tipo_publico) {
                const field = tipoInverse[r.tipo_publico];
                if (field) State.updateAttendanceRow(i, field, true);
            }
        });

        PageControlAsistencia.renderTable();
        PageControlAsistencia._editingId = id;
    }

    function _cargarEntrenamiento(data, id) {
        const fieldMap = {
            'et-nombre':       'nombre_persona',
            'et-laboratorio':  'nombre_laboratorio',
            'et-rol':          'rol_persona',
            'et-fecha-inicio': 'fecha_inicio',
            'et-fecha-fin':    'fecha_fin',
            'et-firmado-por':  'firmado_por',
        };
        Object.entries(fieldMap).forEach(([elId, key]) => {
            const el = document.getElementById(elId);
            if (el) el.value = data[key] || '';
        });
        const firmaEl = document.getElementById('et-firma-img-data');
        if (firmaEl) firmaEl.value = data.firma_img || '';

        // Reset en una operación, luego poblar
        const indRows = data.induccion            || [];
        const tecRows = data.entrenamiento_tecnico || [];

        State.resetInduccionRows();
        // Agregar filas necesarias
        for (let i = 1; i < indRows.length; i++) State.addInduccionRow();
        indRows.forEach((item, i) => {
            State.updateInduccionRow(i, 'tema',         item.tema           || '');
            State.updateInduccionRow(i, 'subtemas',     item.subtemas       || '');
            State.updateInduccionRow(i, 'fechaHora',    item.fecha_hora     || '');
            State.updateInduccionRow(i, 'duracion',     item.duracion_horas != null ? String(item.duracion_horas) : '');
            State.updateInduccionRow(i, 'responsable',  item.responsable    || '');
            State.updateInduccionRow(i, 'calificacion', item.calificacion   != null ? String(item.calificacion) : '');
        });

        State.resetEntrenamientoRows();
        for (let i = 1; i < tecRows.length; i++) State.addEntrenamientoRow();
        tecRows.forEach((item, i) => {
            State.updateEntrenamientoRow(i, 'tema',         item.tema           || '');
            State.updateEntrenamientoRow(i, 'subtemas',     item.subtemas       || '');
            State.updateEntrenamientoRow(i, 'fechaHora',    item.fecha_hora     || '');
            State.updateEntrenamientoRow(i, 'duracion',     item.duracion_horas != null ? String(item.duracion_horas) : '');
            State.updateEntrenamientoRow(i, 'responsable',  item.responsable    || '');
            State.updateEntrenamientoRow(i, 'calificacion', item.calificacion   != null ? String(item.calificacion) : '');
        });

        PageEntrenamiento.renderInduccionTable();
        PageEntrenamiento.renderEntrenamientoTable();
        PageEntrenamiento.updateTotals();
        PageEntrenamiento._editingId = id;
    }

    function _cargarPrestamo(data, id) {
        const labEl = document.getElementById('prestamo-lab-name');
        if (labEl) labEl.value = data.nombre_laboratorio || '';

        // Tipo responsable
        if (data.tipo_responsable) {
            const radio = document.querySelector(`input[name="tipo-solicitante"][value="${data.tipo_responsable}"]`);
            if (radio) radio.checked = true;
        }

        // Fechas y firma texto
        const fd = document.querySelector('input.prestamo-fecha-desde');
        const fh = document.querySelector('input.prestamo-fecha-hasta');
        const fi = document.querySelector('input.prestamo-firma');
        const ob = document.querySelector('textarea.prestamo-obs');
        const entregadoPor = document.querySelector('input.prestamo-entregado-por');
        const firmaEntrega = document.querySelector('input.prestamo-firma-entrega');
        const firmaEntregaImg = document.getElementById('prestamo-firma-entrega-img-data');
        const fechaEntrega = document.querySelector('input.prestamo-fecha-entrega');
        const horaEntrega = document.querySelector('input.prestamo-hora-entrega');
        const devueltoA = document.querySelector('input.prestamo-devuelto-a');
        const firmaDevolucion = document.querySelector('input.prestamo-firma-devolucion');
        const firmaDevolucionImg = document.getElementById('prestamo-firma-devolucion-img-data');
        const fechaDevolucion = document.querySelector('input.prestamo-fecha-devolucion');
        const horaDevolucion = document.querySelector('input.prestamo-hora-devolucion');
        if (fd) fd.value = data.fecha_desde       || '';
        if (fh) fh.value = data.fecha_hasta       || '';
        if (fi) fi.value = data.firma_solicitante || '';
        if (ob) ob.value = data.observaciones     || '';
        if (entregadoPor) entregadoPor.value = data.entregado_por || '';
        if (firmaEntrega) firmaEntrega.value = data.firma_entrega || '';
        if (firmaEntregaImg) firmaEntregaImg.value = data.firma_entrega_img || '';
        if (fechaEntrega) fechaEntrega.value = data.fecha_entrega || '';
        if (horaEntrega) horaEntrega.value = data.hora_entrega || '';
        if (devueltoA) devueltoA.value = data.devuelto_a || '';
        if (firmaDevolucion) firmaDevolucion.value = data.firma_devolucion || '';
        if (firmaDevolucionImg) firmaDevolucionImg.value = data.firma_devolucion_img || '';
        if (fechaDevolucion) fechaDevolucion.value = data.fecha_devolucion || '';
        if (horaDevolucion) horaDevolucion.value = data.hora_devolucion || '';

        // Firma imagen del solicitante
        const firmaImgHidden = document.getElementById('prestamo-firma-img-data');
        if (firmaImgHidden) firmaImgHidden.value = data.firma_img || '';

        // Actualizar preview de firma img si existe
        if (data.firma_img) {
            const wrap = firmaImgHidden?.closest('div[style]');
            if (wrap) {
                let preview = wrap.querySelector('img');
                if (!preview) {
                    preview = document.createElement('img');
                    preview.style.cssText = 'height:3rem;max-width:10rem;object-fit:contain;border:1px solid var(--color-gray-200);border-radius:.375rem;cursor:pointer';
                    preview.onclick = () => Firma.verFirma(data.firma_img);
                    wrap.querySelectorAll('span').forEach(s => s.remove());
                    wrap.insertBefore(preview, wrap.firstChild);
                }
                preview.src = data.firma_img;
            }
        }

        // Solicitantes en inputs del DOM
        const cedulas = document.querySelectorAll('input.sol-cedula');
        const nombres = document.querySelectorAll('input.sol-nombre');
        (data.solicitantes || []).forEach((s, i) => {
            if (cedulas[i]) cedulas[i].value = s.cedula_codigo     || '';
            if (nombres[i]) nombres[i].value = s.nombres_apellidos || '';
        });

        // Materiales en State — reset en una operación
        const mats = data.items || [];
        State.resetMaterialRows(Math.max(mats.length, 4));
        mats.forEach((it, i) => {
            State.updateMaterialRow(i, 'descripcion',      it.descripcion       || '');
            State.updateMaterialRow(i, 'marca',            it.marca             || '');
            State.updateMaterialRow(i, 'modeloVersion',    it.modelo_version    || '');
            State.updateMaterialRow(i, 'numeroInventario', it.numero_inventario || '');
        });

        PagePrestamos.renderMaterialTable();
        PagePrestamos._editingId = id;
    }


    /* ── Exportar PDF ── */
    function exportarPdf(id, apiKey) {
        Api.pdf.exportar(apiKey, id);
    }

    /* ── Eliminar ── */
    async function eliminar(id, tipo) {
        if (!window.confirm(`¿Eliminar este formulario de ${tipo}?\nEsta acción no se puede deshacer.`)) return;

        const apiMap = {
            'Entrenamiento':         id => Api.entrenamiento.eliminar(id),
            'Control de Acceso':     id => Api.controlAcceso.eliminar(id),
            'Control de Asistencia': id => Api.controlAsistencia.eliminar(id),
            'Préstamos':             id => Api.prestamos.eliminar(id),
        };

        let res;
        try { res = await apiMap[tipo]?.(id); }
        catch { res = { success: false, error: 'Error de red.' }; }

        if (res?.success) {
            Toast.show('Formulario eliminado.', 'success');
            _allForms = _allForms.filter(f => !(f.id === id && f.tipo === tipo));
            applyFilters();
            _updateStats();
        } else {
            Toast.show(res?.error || 'No se pudo eliminar.', 'error');
        }
    }

    function bindFilters() { loadData(); }

    return {
        render,
        applyFilters,
        bindFilters,
        reload,
        ver,
        cerrarModal,
        exportarPdf,
        eliminar,
        cargarDatosEnFormulario: _cargarDatosEnFormulario,   // llamado por el Router post-render
    };

})();
