/* ══════════════════════════════════════════
   PAGE: CONTROL DE ASISTENCIA
══════════════════════════════════════════ */

const PageControlAsistencia = (() => {

    const _TIPO_FIELDS = ['estudiante', 'docente', 'egresado', 'servidorPublico', 'contratista', 'externo'];
    const _TIPO_LABELS = ['Estudiante', 'Docente', 'Egresado', 'Servidor<br>público', 'Contratista', 'Externo'];

    /* ── Render HTML estático de la página ── */
    function render() {
        const verticalHeaders = _TIPO_LABELS.map(label => `
            <th class="writing-vertical text-xs" style="padding: var(--space-2) var(--space-1)">
                ${label}
            </th>
        `).join('');

        return `
            <div class="card lab-form">

                <!-- Encabezado institucional -->
                <div class="form-header-official">
                    <div class="flex items-center gap-4">
                        <img
                            src="assets/img/logo-univalle.png"
                            alt="Universidad del Valle"
                            class="form-header-official__logo"
                            onerror="this.outerHTML='<div class=\'logo-placeholder logo-placeholder--small\'>UV</div>'"
                        />
                        <div class="form-header-official__brand">
                            <p>VICERRECTORÍA DE INVESTIGACIONES</p>
                            <p>Dirección de Laboratorios</p>
                        </div>
                    </div>
                    <div class="form-header-official__title">
                        <p>CONTROL DE ASISTENCIA A LA INDUCCIÓN A</p>
                        <p>USUARIOS PARA EL INGRESO AL LABORATORIO</p>
                    </div>
                </div>

                <!-- Nombre del laboratorio -->
                <div class="inline-field-group">
                    <label for="asistencia-lab-name">Nombre del Laboratorio:</label>
                    <input
                        type="text"
                        id="asistencia-lab-name"
                        class="input input--underline"
                        placeholder="Ingrese el nombre del laboratorio"
                        maxlength="200"
                    />
                </div>

                <!-- Tabla dinámica -->
                <div class="form-table-wrap">
                    <table class="table table--bordered" id="attendance-table">
                        <thead>
                            <tr>
                                <th rowspan="2">Fecha<br>DD-MM-AAAA</th>
                                <th rowspan="2">Nombres y Apellidos</th>
                                <th rowspan="2">Programa académico /<br>Nombre empresa</th>
                                <th colspan="${_TIPO_FIELDS.length}" style="text-align:center">
                                    Tipo de público (marque con "X")
                                </th>
                                <th rowspan="2">Correo electrónico</th>
                                <th rowspan="2">Firma</th>
                                <th rowspan="2">Acciones</th>
                            </tr>
                            <tr>
                                ${verticalHeaders}
                            </tr>
                        </thead>
                        <tbody id="attendance-tbody"></tbody>
                    </table>
                </div>

                <!-- Nota de confidencialidad -->
                <p class="italic text-xs color-gray-500 mb-4">
                    Los datos contenidos en este listado serán tratados con confidencialidad
                    y únicamente serán usados como soporte de la actividad que convoca a los asistentes.
                </p>

                <!-- Agregar fila -->
                <button
                    class="btn btn--primary mb-6"
                    onclick="PageControlAsistencia.addRow()"
                >
                    ${Icons.get('plus')} Agregar fila
                </button>

                <!-- Información del documento -->
                <div class="doc-info">
                    <div>
                        <p>F-07-MP-17-01-01</p>
                        <p>V-01-2025</p>
                    </div>
                    <p>Elaborado por: Dirección de Laboratorios</p>
                </div>

                <!-- Botones de acción -->
                <div class="flex justify-end gap-3">
                    <button
                        class="btn btn--outline"
                        id="btn-exportar-asistencia"
                        onclick="SaveButton.exportarPdf('control_asistencia', PageControlAsistencia._lastSavedId)"
                    >
                        ${Icons.get('download')} Exportar PDF
                    </button>
                    <button
                        class="btn btn--primary"
                        onclick="SaveButton.guardarControlAsistencia(this)"
                    >
                        ${Icons.get('save')} Guardar Formulario
                    </button>
                </div>

            </div>
        `;
    }

    /* ── Renderiza las filas de la tabla ── */
    function renderTable() {
        const tbody = document.getElementById('attendance-tbody');
        if (!tbody) return;

        const rows = State.getAttendanceRows();

        tbody.innerHTML = rows.map((row, i) => {
            const checkboxCells = _TIPO_FIELDS.map(field => `
                <td style="text-align:center">
                    <input
                        type="checkbox"
                        ${row[field] ? 'checked' : ''}
                        aria-label="${field}"
                        onchange="PageControlAsistencia.toggleTipo(${i}, '${field}', this.checked)"
                    />
                </td>
            `).join('');

            return `
                <tr>
                    <td>
                        <input
                            type="date"
                            class="input input--table"
                            style="min-width:9rem"
                            value="${Utils.escapeHtml(row.fecha)}"
                            onchange="PageControlAsistencia.updateField(${i}, 'fecha', this.value)"
                        />
                    </td>
                    <td>
                        <input
                            type="text"
                            class="input input--table"
                            style="min-width:11rem"
                            value="${Utils.escapeHtml(row.nombresApellidos)}"
                            onchange="PageControlAsistencia.updateField(${i}, 'nombresApellidos', this.value)"
                            maxlength="200"
                        />
                    </td>
                    <td>
                        <input
                            type="text"
                            class="input input--table"
                            style="min-width:10rem"
                            value="${Utils.escapeHtml(row.programaEmpresa)}"
                            onchange="PageControlAsistencia.updateField(${i}, 'programaEmpresa', this.value)"
                            maxlength="200"
                        />
                    </td>
                    ${checkboxCells}
                    <td>
                        <input
                            type="email"
                            class="input input--table"
                            style="min-width:11rem"
                            value="${Utils.escapeHtml(row.correo)}"
                            onchange="PageControlAsistencia.updateField(${i}, 'correo', this.value)"
                            maxlength="254"
                        />
                    </td>
                    <td>
                        ${Firma.renderCell(i, 'attendance', row.firmaImgBase64 || '')}
                    </td>
                    <td style="text-align:center">
                        <button
                            class="btn btn--sm btn--ghost"
                            style="color:var(--color-primary)"
                            onclick="PageControlAsistencia.removeRow(${i})"
                            aria-label="Eliminar fila ${i + 1}"
                            title="Eliminar fila"
                        >
                            ${Icons.get('trash')}
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /* ── Handlers públicos ── */
    function addRow() {
        State.addAttendanceRow();
        renderTable();
    }

    function removeRow(index) {
        State.removeAttendanceRow(index);
        renderTable();
    }

    function updateField(index, key, value) {
        State.updateAttendanceRow(index, key, value);
    }

    /**
     * Al marcar un tipo de público, desmarca los demás (comportamiento radio)
     */
    function toggleTipo(index, field, value) {
        // Desmarcar todos los campos de tipo
        _TIPO_FIELDS.forEach(f => State.updateAttendanceRow(index, f, false));
        // Marcar solo el seleccionado
        if (value) State.updateAttendanceRow(index, field, true);
        // Re-renderizar para sincronizar checkboxes
        renderTable();
    }

    const pub = { render, renderTable, addRow, removeRow, updateField, toggleTipo };
    pub._lastSavedId = null;
    pub._editingId   = null;
    return pub;

})();
