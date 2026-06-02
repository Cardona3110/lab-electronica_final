/* ══════════════════════════════════════════
   FIRMA – Componente de carga de imagen/PDF
   de firma para celdas de tabla
   
   Uso: Firma.renderCell(rowIndex, stateKey, pageModule)
   Genera un mini-botón en la celda que abre
   un input file. Al seleccionar la imagen,
   la convierte a Base64 y la guarda en el State.
══════════════════════════════════════════ */

const Firma = (() => {

    /**
     * Genera el HTML de una celda de firma completa.
     * Incluye: thumbnail de la firma si existe, botón cargar, botón limpiar.
     *
     * @param {number}  rowIndex   – índice de la fila en el array del State
     * @param {string}  stateKey   – 'access' | 'attendance'
     * @param {string}  firmaImg   – Base64 actual (puede ser '')
     * @returns {string} HTML de la celda
     */
    function renderCell(rowIndex, stateKey, firmaImg) {
        const hasImg = !!firmaImg;
        const inputId = `firma-file-${stateKey}-${rowIndex}`;

        return `
            <div style="display:flex;align-items:center;gap:.25rem;min-width:7rem">
                ${hasImg ? `
                    <img
                        src="${firmaImg}"
                        alt="Firma"
                        style="height:2rem;max-width:5rem;object-fit:contain;border:1px solid var(--color-gray-200);border-radius:.25rem;cursor:pointer"
                        onclick="Firma.verFirma('${firmaImg}')"
                        title="Ver firma"
                    />
                ` : `
                    <span style="font-size:.7rem;color:var(--color-gray-400)">Sin firma</span>
                `}
                <label
                    for="${inputId}"
                    title="Cargar firma (PNG o JPG)"
                    style="cursor:pointer;padding:.2rem .4rem;background:var(--color-gray-100);border:1px solid var(--color-gray-300);border-radius:.25rem;font-size:.7rem;white-space:nowrap"
                >
                    📎
                </label>
                <input
                    type="file"
                    id="${inputId}"
                    accept="image/png,image/jpeg,image/jpg"
                    style="display:none"
                    onchange="Firma.cargar(this, ${rowIndex}, '${stateKey}')"
                />
                ${hasImg ? `
                    <button
                        onclick="Firma.limpiar(${rowIndex}, '${stateKey}')"
                        title="Quitar firma"
                        style="background:none;border:none;cursor:pointer;font-size:.75rem;color:var(--color-primary);padding:.1rem"
                    >✕</button>
                ` : ''}
            </div>
        `;
    }

    /**
     * Lee el archivo seleccionado, lo convierte a Base64
     * y lo guarda en el State correspondiente.
     */
    function cargar(inputEl, rowIndex, stateKey) {
        const file = inputEl.files[0];
        if (!file) return;

        // Validar tamaño máximo 2MB
        if (file.size > 2 * 1024 * 1024) {
            Toast.show('El archivo no debe superar 2MB.', 'warning');
            inputEl.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result; // data:image/png;base64,...

            if (stateKey === 'access') {
                State.updateAccessRow(rowIndex, 'firmaImgBase64', base64);
                PageControlAcceso.renderTable();
            } else if (stateKey === 'attendance') {
                State.updateAttendanceRow(rowIndex, 'firmaImgBase64', base64);
                PageControlAsistencia.renderTable();
            }
        };
        reader.readAsDataURL(file);
    }

    /**
     * Limpia la firma de una fila.
     */
    function limpiar(rowIndex, stateKey) {
        if (stateKey === 'access') {
            State.updateAccessRow(rowIndex, 'firmaImgBase64', '');
            PageControlAcceso.renderTable();
        } else if (stateKey === 'attendance') {
            State.updateAttendanceRow(rowIndex, 'firmaImgBase64', '');
            PageControlAsistencia.renderTable();
        }
    }

    /**
     * Muestra la firma en un modal simple.
     */
    function verFirma(src) {
        // Crear modal temporal
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position:fixed;inset:0;background:rgba(0,0,0,.7);
            display:flex;align-items:center;justify-content:center;
            z-index:9999;cursor:pointer
        `;
        overlay.onclick = () => overlay.remove();

        const img = document.createElement('img');
        img.src   = src;
        img.style.cssText = 'max-width:90vw;max-height:85vh;object-fit:contain;border-radius:.5rem;box-shadow:0 20px 40px rgba(0,0,0,.5)';
        img.onclick = e => e.stopPropagation();

        overlay.appendChild(img);
        document.body.appendChild(overlay);
    }

    /**
     * Genera el HTML del uploader de firma para campos fuera de tabla
     * (firma del responsable en préstamos, etc.)
     *
     * @param {string} inputId       – ID del input hidden que guardará el base64
     * @param {string} labelText     – texto del label
     * @param {string} currentBase64 – valor actual si hay
     */
    function renderField(inputId, labelText, currentBase64 = '') {
        const fileInputId = `${inputId}-file`;
        const hasImg = !!currentBase64;

        return `
            <div style="display:flex;flex-direction:column;gap:.5rem">
                <label class="form-label">${labelText}</label>
                <div style="display:flex;align-items:center;gap:.75rem;flex-wrap:wrap">
                    ${hasImg ? `
                        <img
                            src="${currentBase64}"
                            alt="Firma"
                            style="height:3rem;max-width:10rem;object-fit:contain;border:1px solid var(--color-gray-200);border-radius:.375rem;cursor:pointer"
                            onclick="Firma.verFirma('${currentBase64}')"
                            title="Click para ampliar"
                        />
                    ` : `
                        <span style="font-size:.8rem;color:var(--color-gray-400)">Sin firma cargada</span>
                    `}
                    <label
                        for="${fileInputId}"
                        class="btn btn--outline"
                        style="cursor:pointer;font-size:.8rem"
                    >
                        📎 Cargar firma (PNG, JPG)
                    </label>
                    <input
                        type="file"
                        id="${fileInputId}"
                        accept="image/png,image/jpeg,image/jpg"
                        style="display:none"
                        onchange="Firma.cargarField(this, '${inputId}')"
                    />
                    ${hasImg ? `
                        <button
                            onclick="Firma.limpiarField('${inputId}')"
                            class="btn btn--sm btn--danger-outline"
                        >✕ Quitar</button>
                    ` : ''}
                </div>
                <input type="hidden" id="${inputId}" value="${hasImg ? Utils.escapeHtml(currentBase64) : ''}" />
            </div>
        `;
    }

    /**
     * Carga firma para un campo suelto (fuera de tabla).
     */
    function cargarField(inputEl, hiddenId) {
        const file = inputEl.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            Toast.show('El archivo no debe superar 2MB.', 'warning');
            inputEl.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const base64 = e.target.result;
            const hidden = document.getElementById(hiddenId);
            if (hidden) hidden.value = base64;

            // Actualizar preview sin re-renderizar toda la página
            const wrap = inputEl.closest('div[style]');
            if (wrap) {
                // Insertar o reemplazar imagen preview
                let preview = wrap.querySelector('img');
                if (!preview) {
                    preview = document.createElement('img');
                    preview.style.cssText = 'height:3rem;max-width:10rem;object-fit:contain;border:1px solid var(--color-gray-200);border-radius:.375rem;cursor:pointer';
                    preview.title = 'Click para ampliar';
                    preview.onclick = () => Firma.verFirma(base64);
                    wrap.insertBefore(preview, wrap.firstChild);
                    // Quitar texto "Sin firma"
                    wrap.querySelectorAll('span').forEach(s => s.remove());
                }
                preview.src = base64;
                Toast.show('Firma cargada correctamente.', 'success');
            }
        };
        reader.readAsDataURL(file);
    }

    /**
     * Limpia un campo de firma suelto.
     */
    function limpiarField(hiddenId) {
        const hidden = document.getElementById(hiddenId);
        if (hidden) hidden.value = '';
        // Limpiar preview: recargar sección
        const wrap = hidden?.closest('div[style]');
        if (wrap) {
            wrap.querySelector('img')?.remove();
            const noFirma = document.createElement('span');
            noFirma.style.cssText = 'font-size:.8rem;color:var(--color-gray-400)';
            noFirma.textContent = 'Sin firma cargada';
            wrap.insertBefore(noFirma, wrap.firstChild);
            // Quitar botón quitar
            wrap.querySelectorAll('.btn--danger-outline').forEach(b => b.remove());
        }
    }

    return { renderCell, cargar, limpiar, verFirma, renderField, cargarField, limpiarField };

})();
