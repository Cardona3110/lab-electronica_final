/* ══════════════════════════════════════════
   PAGE: SOLICITUD DE MATERIALES Y PRÉSTAMOS
══════════════════════════════════════════ */

const PagePrestamos = (() => {

    /* ── Render HTML estático de la página ── */
    function render() {
        const dateFields = [
            { label: 'Año', width: '4rem',  placeholder: '2026' },
            { label: 'Mes', width: '3rem',  placeholder: '03'   },
            { label: 'Día', width: '3rem',  placeholder: '19'   },
        ];

        const dateBoxes = dateFields.map(f => `
            <div style="border: 1px solid var(--color-gray-800)">
                <p style="font-size: 0.65rem; padding: var(--space-1) var(--space-2); background: var(--color-gray-200); text-align: center">
                    ${f.label}
                </p>
                <input
                    type="text"
                    class="input input--table"
                    style="width:${f.width}; text-align:center"
                    placeholder="${f.placeholder}"
                    maxlength="${f.label === 'Año' ? 4 : 2}"
                />
            </div>
        `).join('');

        const solicitanteRows = [1, 2, 3, 4].map(r => `
            <div style="display:grid; grid-template-columns:1fr 1fr; border-bottom: ${r < 4 ? '2px solid var(--color-gray-800)' : 'none'}">
                <div style="border-right: 2px solid var(--color-gray-800); padding: var(--space-3)">
                    ${r === 1 ? '<p class="text-sm font-bold mb-2">N° Cédula o Código</p>' : ''}
                    <input type="text" class="input input--underline sol-cedula" maxlength="20" />
                </div>
                <div style="padding: var(--space-3)">
                    ${r === 1 ? '<p class="text-sm font-bold mb-2">Nombres y Apellidos</p>' : ''}
                    <input type="text" class="input input--underline sol-nombre" maxlength="200" />
                </div>
            </div>
        `).join('');

        return `
            <div class="card lab-form" style="max-width:62rem; margin:0 auto">

                <!-- Encabezado institucional con fecha -->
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
                        <p>SOLICITUD DE MATERIALES Y/O PRÉSTAMO DE</p>
                        <p>EQUIPAMIENTO DE LABORATORIO</p>
                    </div>
                    <!-- Fecha en cajas -->
                    <div style="display:flex; gap:var(--space-1)">
                        ${dateBoxes}
                    </div>
                </div>

                <!-- Nombre del laboratorio -->
                <div class="inline-field-group">
                    <label for="prestamo-lab-name">NOMBRE DEL LABORATORIO:</label>
                    <input
                        type="text"
                        id="prestamo-lab-name"
                        class="input input--underline"
                        placeholder="Ingrese el nombre del laboratorio"
                        maxlength="200"
                    />
                </div>

                <!-- SOLICITANTE -->
                <div class="form-section mb-4">
                    <div class="form-section__header">SOLICITANTE</div>
                    <div style="border-bottom: 2px solid var(--color-gray-800); padding: var(--space-3)">
                        <span class="font-bold text-sm">Responsable(s) por el(los) elemento(s):</span>
                        <div style="display:inline-flex; gap:var(--space-6); margin-left:var(--space-4)">
                            ${['Profesor', 'Estudiante', 'Empleado'].map(tipo => `
                                <label style="display:inline-flex; align-items:center; gap:var(--space-2); font-size:var(--font-size-sm); cursor:pointer">
                                    <input type="radio" name="tipo-solicitante" value="${tipo}" />
                                    ${tipo}
                                </label>
                            `).join('')}
                        </div>
                    </div>
                    ${solicitanteRows}
                </div>

                <!-- MATERIALES SOLICITADOS -->
                <div class="form-section mb-4">
                    <table style="width:100%; border-collapse:collapse">
                        <thead>
                            <tr style="background:var(--color-gray-200)">
                                <th style="border-right:2px solid var(--color-gray-800); padding:var(--space-2); text-align:left; font-size:var(--font-size-sm)">
                                    Descripción del material y/o equipamiento solicitado
                                </th>
                                <th style="border-right:2px solid var(--color-gray-800); padding:var(--space-2); font-size:var(--font-size-sm)">
                                    Marca
                                </th>
                                <th style="border-right:2px solid var(--color-gray-800); padding:var(--space-2); font-size:var(--font-size-sm)">
                                    Modelo o versión
                                </th>
                                <th style="border-right:2px solid var(--color-gray-800); padding:var(--space-2); font-size:var(--font-size-sm)">
                                    N° de inventario
                                </th>
                                <th style="padding:var(--space-2); font-size:var(--font-size-sm)">
                                    Acciones
                                </th>
                            </tr>
                        </thead>
                        <tbody id="material-tbody"></tbody>
                    </table>
                </div>

                <button
                    class="btn btn--primary mb-6"
                    onclick="PagePrestamos.addMaterialRow()"
                >
                    ${Icons.get('plus')} Agregar material
                </button>

                <!-- FECHAS DEL PRÉSTAMO -->
                <div style="border:2px solid var(--color-gray-800); padding:var(--space-4); margin-bottom:var(--space-4)">
                    <p class="text-sm font-bold mb-3">Fecha solicitada para el préstamo:</p>
                    <div class="grid grid--2 mb-4">
                        <div class="flex items-center gap-2">
                            <label class="text-sm whitespace-nowrap">Desde (AAAA-MM-DD):</label>
                            <input type="date" class="input input--underline prestamo-fecha-desde" style="flex:1" />
                        </div>
                        <div class="flex items-center gap-2">
                            <label class="text-sm whitespace-nowrap">Hasta (AAAA-MM-DD):</label>
                            <input type="date" class="input input--underline prestamo-fecha-hasta" style="flex:1" />
                        </div>
                    </div>
                    <p class="text-sm font-bold mb-2">Firma del solicitante:</p>
                    <input type="text" class="input input--underline prestamo-firma" style="max-width:16rem" placeholder="Nombre o rúbrica" />
                    <div style="margin-top:.75rem">
                        ${Firma.renderField('prestamo-firma-img-data', 'Imagen de firma (opcional)')}
                    </div>
                </div>

                <!-- LABORATORIO -->
                <div class="form-section mb-4">
                    <div class="form-section__header">LABORATORIO</div>
                    <div style="padding:var(--space-4)">
                        <div class="grid grid--2 mb-4">
                            <div>
                                <label class="form-label text-sm">Elemento(s) entregado(s) por:</label>
                                <input type="text" class="input input--underline prestamo-entregado-por" maxlength="150" />
                            </div>
                            <div>
                                <label class="form-label text-sm">Firma:</label>
                                <input type="text" class="input input--underline prestamo-firma-entrega" maxlength="150" />
                                <div style="margin-top:.75rem">
                                    ${Firma.renderField('prestamo-firma-entrega-img-data', 'Imagen de firma de entrega')}
                                </div>
                            </div>
                        </div>
                        <div class="grid grid--2 mb-4">
                            <div>
                                <label class="form-label text-sm">Fecha de entrega (AAAA-MM-DD):</label>
                                <input type="date" class="input input--underline prestamo-fecha-entrega" />
                            </div>
                            <div>
                                <label class="form-label text-sm">Hora:</label>
                                <input type="time" class="input input--underline prestamo-hora-entrega" style="max-width:8rem" />
                            </div>
                        </div>
                        <div class="grid grid--2 mb-4">
                            <div>
                                <label class="form-label text-sm">Elemento(s) devuelto(s) a:</label>
                                <input type="text" class="input input--underline prestamo-devuelto-a" maxlength="150" />
                            </div>
                            <div>
                                <label class="form-label text-sm">Firma:</label>
                                <input type="text" class="input input--underline prestamo-firma-devolucion" maxlength="150" />
                                <div style="margin-top:.75rem">
                                    ${Firma.renderField('prestamo-firma-devolucion-img-data', 'Imagen de firma de devolución')}
                                </div>
                            </div>
                        </div>
                        <div class="grid grid--2">
                            <div>
                                <label class="form-label text-sm">Fecha devolución (AAAA-MM-DD):</label>
                                <input type="date" class="input input--underline prestamo-fecha-devolucion" />
                            </div>
                            <div>
                                <label class="form-label text-sm">Hora:</label>
                                <input type="time" class="input input--underline prestamo-hora-devolucion" style="max-width:8rem" />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- OBSERVACIONES -->
                <div class="form-section mb-4">
                    <div class="form-section__header">OBSERVACIONES</div>
                    <div style="padding:var(--space-3)">
                        <textarea
                            class="input prestamo-obs"
                            style="border:none; resize:vertical; min-height:6rem; outline:none; padding-left:0"
                            placeholder="Ingrese observaciones aquí..."
                            maxlength="1000"
                        ></textarea>
                    </div>
                </div>

                <!-- Información del documento -->
                <div class="doc-info">
                    <div>
                        <p>F-05-MP-17-01-01</p>
                        <p>V-01-2024</p>
                    </div>
                    <p>Elaborado por: Dirección de Laboratorios</p>
                </div>

                <!-- Botones de acción -->
                <div class="flex justify-end gap-3">
                    <button
                        class="btn btn--outline"
                        id="btn-exportar-prestamo"
                        onclick="SaveButton.exportarPdf('prestamos', PagePrestamos._lastSavedId)"
                    >
                        ${Icons.get('download')} Exportar PDF
                    </button>
                    <button
                        class="btn btn--primary"
                        onclick="SaveButton.guardarPrestamo(this)"
                    >
                        ${Icons.get('save')} Guardar Solicitud
                    </button>
                </div>

            </div>
        `;
    }

    /* ── Renderiza las filas de materiales ── */
    function renderMaterialTable() {
        const tbody = document.getElementById('material-tbody');
        if (!tbody) return;

        const rows = State.getMaterialRows();

        tbody.innerHTML = rows.map((row, i) => `
            <tr style="border-top: 2px solid var(--color-gray-800)">
                <td style="border-right: 2px solid var(--color-gray-800)">
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:14rem"
                        value="${Utils.escapeHtml(row.descripcion)}"
                        onchange="PagePrestamos.updateField(${i}, 'descripcion', this.value)"
                        maxlength="300"
                    />
                </td>
                <td style="border-right: 2px solid var(--color-gray-800)">
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:7rem"
                        value="${Utils.escapeHtml(row.marca)}"
                        onchange="PagePrestamos.updateField(${i}, 'marca', this.value)"
                        maxlength="100"
                    />
                </td>
                <td style="border-right: 2px solid var(--color-gray-800)">
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:8rem"
                        value="${Utils.escapeHtml(row.modeloVersion)}"
                        onchange="PagePrestamos.updateField(${i}, 'modeloVersion', this.value)"
                        maxlength="100"
                    />
                </td>
                <td style="border-right: 2px solid var(--color-gray-800)">
                    <input
                        type="text"
                        class="input input--table"
                        style="min-width:8rem"
                        value="${Utils.escapeHtml(row.numeroInventario)}"
                        onchange="PagePrestamos.updateField(${i}, 'numeroInventario', this.value)"
                        maxlength="50"
                    />
                </td>
                <td style="text-align:center">
                    <button
                        class="btn btn--sm btn--ghost"
                        style="color:var(--color-primary)"
                        onclick="PagePrestamos.removeMaterialRow(${i})"
                        aria-label="Eliminar material ${i + 1}"
                        title="Eliminar material"
                    >
                        ${Icons.get('trash')}
                    </button>
                </td>
            </tr>
        `).join('');
    }

    /* ── Handlers públicos ── */
    function addMaterialRow() {
        State.addMaterialRow();
        renderMaterialTable();
    }

    function removeMaterialRow(index) {
        State.removeMaterialRow(index);
        renderMaterialTable();
    }

    function updateField(index, key, value) {
        State.updateMaterialRow(index, key, value);
    }

    const pub = { render, renderMaterialTable, addMaterialRow, removeMaterialRow, updateField };
    pub._lastSavedId = null;
    pub._editingId   = null;
    return pub;

})();
