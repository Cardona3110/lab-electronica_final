const PageOcr = (() => {

    let _lastResult = null;

    const _labels = {
        control_acceso: 'Control de Acceso',
        control_asistencia: 'Control de Asistencia',
        entrenamiento: 'Entrenamiento',
        prestamos: 'PrÃ©stamos',
    };

    function render() {
        return `
            <div class="card lab-form" style="max-width:56rem;margin:0 auto">
                <div class="form-section mb-4">
                    <div class="form-section__header">DIGITALIZAR FORMULARIO</div>
                    <div style="padding:var(--space-4)">
                        <div class="grid grid--2 mb-4">
                            <div class="form-group">
                                <label class="form-label" for="ocr-tipo">Tipo de formulario</label>
                                <select id="ocr-tipo" class="input">
                                    <option value="control_asistencia">Control de Asistencia</option>
                                    <option value="control_acceso">Control de Acceso</option>
                                    <option value="entrenamiento">Entrenamiento</option>
                                    <option value="prestamos">Solicitud de PrÃ©stamo</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="ocr-file">Imagen escaneada o fotografiada</label>
                                <input id="ocr-file" type="file" class="input" accept="image/png,image/jpeg,image/jpg,image/webp,image/tiff,application/pdf,.pdf" />
                            </div>
                        </div>
                        <div class="flex justify-end gap-3">
                            <button class="btn btn--primary" onclick="PageOcr.procesar(this)">
                                ${Icons.get('fileText')} Procesar OCR
                            </button>
                        </div>
                    </div>
                </div>

                <div id="ocr-result" class="hidden">
                    <div class="form-section mb-4">
                        <div class="form-section__header">DATOS EXTRAIDOS</div>
                        <div style="padding:var(--space-4)">
                            <div id="ocr-warnings" class="text-sm mb-3" style="color:#b45309"></div>
                            <label class="form-label" for="ocr-json">Datos editables antes de cargar al formulario</label>
                            <textarea id="ocr-json" class="input" style="min-height:18rem;font-family:monospace"></textarea>
                            <label class="form-label mt-4" for="ocr-raw">Texto OCR original</label>
                            <textarea id="ocr-raw" class="input" style="min-height:10rem;font-family:monospace" readonly></textarea>
                            <div class="flex justify-end gap-3 mt-4">
                                <button class="btn btn--outline" onclick="PageOcr.cargarFormulario()">
                                    ${Icons.get('edit')} Cargar en formulario
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    async function procesar(btnEl) {
        const tipo = document.getElementById('ocr-tipo')?.value || '';
        const file = document.getElementById('ocr-file')?.files?.[0];
        if (!file) {
            Toast.show('Selecciona una imagen del formulario.', 'warning');
            return;
        }

        btnEl.disabled = true;
        const old = btnEl.innerHTML;
        btnEl.innerHTML = 'Procesando...';

        const form = new FormData();
        form.append('tipo', tipo);
        form.append('documento', file);

        let res;
        try {
            res = await Api.ocr.procesar(form);
        } catch {
            res = { success: false, error: 'Error de red al procesar OCR.' };
        }

        btnEl.disabled = false;
        btnEl.innerHTML = old;

        if (!res?.success) {
            Toast.show(res?.error || 'No se pudo procesar OCR.', 'error');
            return;
        }

        _lastResult = res.data;
        document.getElementById('ocr-result')?.classList.remove('hidden');
        document.getElementById('ocr-json').value = JSON.stringify(res.data.data, null, 2);
        document.getElementById('ocr-raw').value = res.data.raw_text || '';
        document.getElementById('ocr-warnings').textContent = (res.data.warnings || []).join(' ');
        Toast.show('OCR procesado. Revisa y ajusta los datos antes de guardar.', 'success');
    }

    function cargarFormulario() {
        if (!_lastResult) return;
        let data;
        try {
            data = JSON.parse(document.getElementById('ocr-json')?.value || '{}');
        } catch {
            Toast.show('El JSON editado no es valido.', 'error');
            return;
        }

        const pageMap = {
            control_acceso: 'control-acceso',
            control_asistencia: 'control-asistencia',
            entrenamiento: 'entrenamiento',
            prestamos: 'prestamos',
        };

        Router.setPendingEdit({
            data,
            apiKey: _lastResult.tipo,
            id: null,
            tipo: _labels[_lastResult.tipo] || _lastResult.tipo,
            targetPage: pageMap[_lastResult.tipo],
        });
        Router.navigate(pageMap[_lastResult.tipo]);
    }

    return { render, procesar, cargarFormulario };
})();
