/* ══════════════════════════════════════════
   PAGE: CONTROL DE ACCESO
══════════════════════════════════════════ */

const PageControlAcceso = (() => {

    /* ── Render HTML estático de la página ── */
    function render() {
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
                    <p class="form-header-official__title">CONTROL DE ACCESO AL LABORATORIO</p>
                </div>

                <!-- Nombre del laboratorio -->
                <div class="inline-field-group">
                    <label for="acceso-lab-name">NOMBRE DEL LABORATORIO:</label>
                    <input
                        type="text"
                        id="acceso-lab-name"
                        class="input input--underline"
                        placeholder="Ingrese el nombre del laboratorio"
                        maxlength="200"
                    />
                </div>

                <!-- Tabla dinámica -->
                <div class="form-table-wrap">
                    <table class="table table--bordered" id="access-table">
                        <thead>
                            <tr>
                                <th class="whitespace-nowrap">Fecha<br>(dd/MM/aa)</th>
                                <th>Usuario</th>
                                <th class="whitespace-nowrap">Cargo / Dependencia / Empresa</th>
                                <th class="whitespace-nowrap">Motivo de la visita</th>
                                <th class="whitespace-nowrap">Hora de<br>Ingreso</th>
                                <th class="whitespace-nowrap">Hora de<br>Salida</th>
                                <th>Firma</th>
                                <th>Observaciones</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="access-tbody"></tbody>
                    </table>
                </div>

                <!-- Agregar fila -->
                <button
                    class="btn btn--primary mb-6"
                    onclick="PageControlAcceso.addRow()"
                >
                    ${Icons.get('plus')} Agregar fila
                </button>

                <!-- Botones de acción -->
                <div class="flex justify-end gap-3">
                    <button
                        class="btn btn--outline"
                        id="btn-exportar-acceso"
                        onclick="SaveButton.exportarPdf('control_acceso', PageControlAcceso._lastSavedId)"
                    >
                        ${Icons.get('download')} Exportar PDF
                    </button>
                    <button
                        class="btn btn--primary"
                        id="btn-guardar-acceso"
                        onclick="SaveButton.guardarControlAcceso(this)"
                    >
                        ${Icons.get('save')} Guardar Formulario
                    </button>
                </div>

            </div>
        `;
    }

    /* ── Renderiza las filas de la tabla ── */
    function renderTable() {
        const tbody = document.getElementById('access-tbody');
        if (!tbody) return;

        const rows = State.getAccessRows();

        tbody.innerHTML = rows.map((row, i) => `
            <tr>
                <td>
                    <input
                        type="date"
                        class="input input--table"
                        style="min-width:9rem"
                        value="${Utils.escapeHtml(row.fecha)}"
                        onchange="PageControlAcceso.updateField(${i}, 'fecha', this.value)"
                    />
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:9rem"
                        value="${Utils.escapeHtml(row.usuario)}"
                        onchange="PageControlAcceso.updateField(${i}, 'usuario', this.value)"
                        maxlength="150"
                    />
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:11rem"
                        value="${Utils.escapeHtml(row.cargo)}"
                        onchange="PageControlAcceso.updateField(${i}, 'cargo', this.value)"
                        maxlength="200"
                    />
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:11rem"
                        value="${Utils.escapeHtml(row.motivo)}"
                        onchange="PageControlAcceso.updateField(${i}, 'motivo', this.value)"
                        maxlength="300"
                    />
                </td>
                <td>
                    <input
                        type="time"
                        class="input input--table"
                        style="min-width:7rem"
                        value="${Utils.escapeHtml(row.horaIngreso)}"
                        onchange="PageControlAcceso.updateField(${i}, 'horaIngreso', this.value)"
                    />
                </td>
                <td>
                    <input
                        type="time"
                        class="input input--table"
                        style="min-width:7rem"
                        value="${Utils.escapeHtml(row.horaSalida)}"
                        onchange="PageControlAcceso.updateField(${i}, 'horaSalida', this.value)"
                    />
                </td>
                <td>
                    ${Firma.renderCell(i, 'access', row.firmaImgBase64 || '')}
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:9rem"
                        value="${Utils.escapeHtml(row.observaciones)}"
                        onchange="PageControlAcceso.updateField(${i}, 'observaciones', this.value)"
                        maxlength="500"
                    />
                </td>
                <td style="text-align:center">
                    <button
                        class="btn btn--sm btn--ghost"
                        style="color:var(--color-primary)"
                        onclick="PageControlAcceso.removeRow(${i})"
                        aria-label="Eliminar fila ${i + 1}"
                        title="Eliminar fila"
                    >
                        ${Icons.get('trash')}
                    </button>
                </td>
            </tr>
        `).join('');
    }

    /* ── Handlers públicos (llamados desde el HTML inline) ── */
    function addRow() {
        State.addAccessRow();
        renderTable();
    }

    function removeRow(index) {
        State.removeAccessRow(index);
        renderTable();
    }

    function updateField(index, key, value) {
        State.updateAccessRow(index, key, value);
    }

    const pub = { render, renderTable, addRow, removeRow, updateField };
    pub._lastSavedId = null;
    pub._editingId   = null;
    return pub;

})();
