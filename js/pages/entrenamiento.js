/* ══════════════════════════════════════════
   PAGE: PLAN DE INDUCCIÓN Y ENTRENAMIENTO
══════════════════════════════════════════ */

const PageEntrenamiento = (() => {

    const _CALIFICACIONES = [
        { value: '',  label: '– Seleccione –'    },
        { value: '1', label: '1 – Deficiente'    },
        { value: '2', label: '2 – Aceptable'     },
        { value: '3', label: '3 – Bueno'         },
        { value: '4', label: '4 – Sobresaliente' },
        { value: '5', label: '5 – Excelente'     },
    ];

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
                    <div class="form-header-official__title">
                        <p>PLAN DE INDUCCIÓN Y ENTRENAMIENTO EN</p>
                        <p>EL LABORATORIO</p>
                    </div>
                </div>

                <!-- Datos del solicitante -->
                <div class="grid grid--2 mb-6">
                    <div class="form-group">
                        <label class="form-label" for="et-nombre">Nombre</label>
                        <input type="text" id="et-nombre" class="input input--underline" maxlength="150" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="et-laboratorio">Nombre del laboratorio</label>
                        <input type="text" id="et-laboratorio" class="input input--underline" maxlength="200" />
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="et-rol">Rol</label>
                        <input type="text" id="et-rol" class="input input--underline" maxlength="100" />
                    </div>
                    <div class="grid grid--2">
                        <div class="form-group">
                            <label class="form-label" for="et-fecha-inicio">Fecha de inicio</label>
                            <input type="date" id="et-fecha-inicio" class="input input--underline" />
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="et-fecha-fin">Fecha de fin</label>
                            <input type="date" id="et-fecha-fin" class="input input--underline" />
                        </div>
                    </div>
                </div>

                <!-- ── Sección INDUCCIÓN ── -->
                <div class="mb-6">
                    <div style="background:var(--color-gray-200); padding:var(--space-2); margin-bottom:var(--space-2)">
                        <h3 class="font-bold text-center">INDUCCIÓN</h3>
                    </div>
                    <p class="text-xs italic mb-4 color-gray-500">
                        La calificación va de 1 a 5 según la lista desplegable.
                        1 = Deficiente &nbsp;|&nbsp; 2 = Aceptable &nbsp;|&nbsp;
                        3 = Bueno &nbsp;|&nbsp; 4 = Sobresaliente &nbsp;|&nbsp; 5 = Excelente
                    </p>
                    <div class="form-table-wrap">
                        <table class="table table--bordered table--red-header" id="induccion-table">
                            <thead>
                                <tr>
                                    <th>Tema</th>
                                    <th>Subtemas</th>
                                    <th class="whitespace-nowrap">Fecha y hora</th>
                                    <th class="whitespace-nowrap">Duración [h]</th>
                                    <th>Responsable</th>
                                    <th>Calificación</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="induccion-tbody"></tbody>
                        </table>
                    </div>
                    <button
                        class="btn btn--primary mt-2"
                        onclick="PageEntrenamiento.addInduccionRow()"
                    >
                        ${Icons.get('plus')} Agregar fila
                    </button>
                </div>

                <!-- ── Sección ENTRENAMIENTO TÉCNICO ── -->
                <div class="mb-6">
                    <div style="background:var(--color-gray-200); padding:var(--space-2); margin-bottom:var(--space-2)">
                        <h3 class="font-bold text-center">ENTRENAMIENTO TÉCNICO</h3>
                    </div>
                    <p class="text-xs italic mb-4 color-gray-500">
                        Indique los temas más importantes a desarrollar en el entrenamiento.
                        La calificación va de 1 a 5 según la lista desplegable.
                    </p>
                    <div class="form-table-wrap">
                        <table class="table table--bordered table--red-header" id="entrenamiento-table">
                            <thead>
                                <tr>
                                    <th>Tema</th>
                                    <th>Subtemas</th>
                                    <th class="whitespace-nowrap">Fecha y hora</th>
                                    <th class="whitespace-nowrap">Duración [h]</th>
                                    <th>Responsable</th>
                                    <th>Calificación</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody id="entrenamiento-tbody"></tbody>
                        </table>
                    </div>
                    <button
                        class="btn btn--primary mt-2"
                        onclick="PageEntrenamiento.addEntrenamientoRow()"
                    >
                        ${Icons.get('plus')} Agregar fila
                    </button>
                </div>

                <!-- Totales -->
                <div class="training-totals">
                    <div class="training-totals__grid">
                        <div class="training-totals__cell training-totals__cell--label">Total</div>
                        <div class="training-totals__cell training-totals__cell--value" id="total-value">0</div>
                        <div class="training-totals__cell training-totals__cell--label">Porcentaje</div>
                        <div class="training-totals__cell training-totals__cell--value" id="pct-value">0%</div>
                    </div>
                </div>

                <!-- Resultados -->
                <div class="training-results">
                    <p class="training-results__title">Resultados</p>
                    <p class="training-results__item" id="res-low">
                        Puntaje inferior a 40%: requiere supervisión continua para el desarrollo de sus actividades.
                    </p>
                    <p class="training-results__item" id="res-mid">
                        Puntaje ≥ 40% e &lt; 80%: requiere mayor capacitación y/o entrenamiento.
                    </p>
                    <p class="training-results__item" id="res-high">
                        Puntaje ≥ 80%: se aprueba para la ejecución de actividades según su rol.
                    </p>
                </div>

                <!-- Firma del responsable -->
                <div class="signature-area">
                    <p class="signature-area__label">Responsable de asegurar la ejecución del plan:</p>
                    <div class="form-group" style="max-width:24rem;margin-top:.75rem">
                        <label for="et-firmado-por" class="form-label">Nombre del responsable</label>
                        <input type="text" id="et-firmado-por" class="input" maxlength="150" placeholder="Nombre completo" />
                    </div>
                    <div style="margin-top:.75rem">
                        ${Firma.renderField('et-firma-img-data', 'Imagen de firma del responsable (opcional)')}
                    </div>
                    </div>
                </div>

                <!-- Información del documento -->
                <div class="doc-info">
                    <div>
                        <p>F-03-MP-17-01-01</p>
                        <p>V-01-2025</p>
                    </div>
                    <p>Elaborado por: Dirección de Laboratorios</p>
                </div>

                <!-- Botones de acción -->
                <div class="flex justify-end gap-3">
                    <button
                        class="btn btn--outline"
                        id="btn-exportar-entrenamiento"
                        onclick="SaveButton.exportarPdf('entrenamiento', PageEntrenamiento._lastSavedId)"
                    >
                        ${Icons.get('download')} Exportar PDF
                    </button>
                    <button
                        class="btn btn--primary"
                        onclick="SaveButton.guardarEntrenamiento(this)"
                    >
                        ${Icons.get('save')} Guardar Formulario
                    </button>
                </div>

            </div>
        `;
    }

    /* ── Genera las opciones del select de calificación ── */
    function _calificacionOptions(selected) {
        return _CALIFICACIONES.map(opt => `
            <option value="${opt.value}" ${opt.value === selected ? 'selected' : ''}>
                ${opt.label}
            </option>
        `).join('');
    }

    /* ── Genera filas de una sección (induccion / entrenamiento) ── */
    function _renderRows(rows, section) {
        const subtotalValue = Utils.sumCalificaciones(rows);

        const dataRows = rows.map((row, i) => `
            <tr>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:8rem"
                        value="${Utils.escapeHtml(row.tema)}"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'tema', this.value)"
                        maxlength="200"
                    />
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:8rem"
                        value="${Utils.escapeHtml(row.subtemas)}"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'subtemas', this.value)"
                        maxlength="300"
                    />
                </td>
                <td>
                    <input
                        type="datetime-local"
                        class="input input--table"
                        style="min-width:11rem"
                        value="${Utils.escapeHtml(row.fechaHora)}"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'fechaHora', this.value)"
                    />
                </td>
                <td>
                    <input
                        type="number"
                        class="input input--table"
                        style="min-width:5rem"
                        min="0"
                        step="0.5"
                        value="${Utils.escapeHtml(row.duracion)}"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'duracion', this.value)"
                    />
                </td>
                <td>
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:8rem"
                        value="${Utils.escapeHtml(row.responsable)}"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'responsable', this.value)"
                        maxlength="150"
                    />
                </td>
                <td>
                    <select
                        class="input input--table"
                        onchange="PageEntrenamiento.updateField('${section}', ${i}, 'calificacion', this.value)"
                    >
                        ${_calificacionOptions(row.calificacion)}
                    </select>
                </td>
                <td style="text-align:center">
                    <button
                        class="btn btn--sm btn--ghost"
                        style="color:var(--color-primary)"
                        onclick="PageEntrenamiento.removeRow('${section}', ${i})"
                        aria-label="Eliminar fila ${i + 1}"
                        title="Eliminar fila"
                    >
                        ${Icons.get('trash')}
                    </button>
                </td>
            </tr>
        `).join('');

        const subtotalRow = `
            <tr class="table__subtotal-row">
                <td colspan="5" style="text-align:right; border:2px solid var(--color-gray-800); padding:var(--space-2)">
                    Sub Total
                </td>
                <td style="text-align:center; border:2px solid var(--color-gray-800); padding:var(--space-2)">
                    ${subtotalValue}
                </td>
                <td style="border:2px solid var(--color-gray-800)"></td>
            </tr>
        `;

        return dataRows + subtotalRow;
    }

    function renderInduccionTable() {
        const tbody = document.getElementById('induccion-tbody');
        if (!tbody) return;
        tbody.innerHTML = _renderRows(State.getInduccionRows(), 'induccion');
    }

    function renderEntrenamientoTable() {
        const tbody = document.getElementById('entrenamiento-tbody');
        if (!tbody) return;
        tbody.innerHTML = _renderRows(State.getEntrenamientoRows(), 'entrenamiento');
    }

    /* ── Actualiza totales y estado de resultados ── */
    function updateTotals() {
        const allRows  = [...State.getInduccionRows(), ...State.getEntrenamientoRows()];
        const total    = Utils.sumCalificaciones(allRows);
        const maxScore = allRows.length * 5;
        const pct      = maxScore > 0 ? Math.round((total / maxScore) * 100) : 0;

        const tvEl = document.getElementById('total-value');
        const pvEl = document.getElementById('pct-value');
        if (tvEl) tvEl.textContent = total;
        if (pvEl) pvEl.textContent = pct + '%';

        // Resaltar el resultado correspondiente
        const resLow  = document.getElementById('res-low');
        const resMid  = document.getElementById('res-mid');
        const resHigh = document.getElementById('res-high');

        if (resLow && resMid && resHigh) {
            resLow.className  = 'training-results__item';
            resMid.className  = 'training-results__item';
            resHigh.className = 'training-results__item';

            if (maxScore === 0) return;

            if (pct < 40)       resLow.classList.add('result--active-low');
            else if (pct < 80)  resMid.classList.add('result--active-mid');
            else                resHigh.classList.add('result--active-high');
        }
    }

    /* ── Handlers públicos ── */
    function addInduccionRow() {
        State.addInduccionRow();
        renderInduccionTable();
        updateTotals();
    }

    function addEntrenamientoRow() {
        State.addEntrenamientoRow();
        renderEntrenamientoTable();
        updateTotals();
    }

    function removeRow(section, index) {
        if (section === 'induccion') {
            State.removeInduccionRow(index);
            renderInduccionTable();
        } else {
            State.removeEntrenamientoRow(index);
            renderEntrenamientoTable();
        }
        updateTotals();
    }

    function updateField(section, index, key, value) {
        if (section === 'induccion') {
            State.updateInduccionRow(index, key, value);
            renderInduccionTable();
        } else {
            State.updateEntrenamientoRow(index, key, value);
            renderEntrenamientoTable();
        }
        updateTotals();
    }

    const pub = {
        render,
        renderInduccionTable,
        renderEntrenamientoTable,
        updateTotals,
        addInduccionRow,
        addEntrenamientoRow,
        removeRow,
        updateField,
    };
    pub._lastSavedId = null;
    pub._editingId   = null;
    return pub;

})();
