/* ══════════════════════════════════════════
   API CLIENT – Wrapper centralizado
   Base URL relativa al index.html del proyecto
══════════════════════════════════════════ */

const Api = (() => {

    const BASE = './api/formularios/';

    async function _fetch(url, options = {}) {
        try {
            const res  = await fetch(url, {
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                ...options,
            });
            const json = await res.json();
            return json;
        } catch (err) {
            return {
                success: false,
                error: 'No se pudo conectar con el servidor. Verifica que XAMPP esté corriendo.',
                errors: {},
                data: null,
            };
        }
    }

    const controlAcceso = {
        guardar:  (payload) => _fetch(`${BASE}control_acceso.php`,     { method: 'POST',   body: JSON.stringify(payload) }),
        listar:   (p = {})  => _fetch(`${BASE}control_acceso.php?${new URLSearchParams(p)}`),
        detalle:  (id)      => _fetch(`${BASE}control_acceso.php?id=${id}`),
        eliminar: (id)      => _fetch(`${BASE}control_acceso.php?id=${id}`, { method: 'DELETE' }),
        ver:      (id)      => _fetch(`${BASE}ver.php?tipo=control_acceso&id=${id}`),
        editar:   (id, payload) => _fetch(`${BASE}editar.php?tipo=control_acceso&id=${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    };

    const controlAsistencia = {
        guardar:  (payload) => _fetch(`${BASE}control_asistencia.php`, { method: 'POST',   body: JSON.stringify(payload) }),
        listar:   (p = {})  => _fetch(`${BASE}control_asistencia.php?${new URLSearchParams(p)}`),
        detalle:  (id)      => _fetch(`${BASE}control_asistencia.php?id=${id}`),
        eliminar: (id)      => _fetch(`${BASE}control_asistencia.php?id=${id}`, { method: 'DELETE' }),
        ver:      (id)      => _fetch(`${BASE}ver.php?tipo=control_asistencia&id=${id}`),
        editar:   (id, payload) => _fetch(`${BASE}editar.php?tipo=control_asistencia&id=${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    };

    const entrenamiento = {
        guardar:  (payload) => _fetch(`${BASE}entrenamiento.php`,      { method: 'POST',   body: JSON.stringify(payload) }),
        listar:   (p = {})  => _fetch(`${BASE}entrenamiento.php?${new URLSearchParams(p)}`),
        detalle:  (id)      => _fetch(`${BASE}entrenamiento.php?id=${id}`),
        eliminar: (id)      => _fetch(`${BASE}entrenamiento.php?id=${id}`, { method: 'DELETE' }),
        ver:      (id)      => _fetch(`${BASE}ver.php?tipo=entrenamiento&id=${id}`),
        editar:   (id, payload) => _fetch(`${BASE}editar.php?tipo=entrenamiento&id=${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    };

    const prestamos = {
        guardar:          (payload)     => _fetch(`${BASE}prestamos.php`,      { method: 'POST',   body: JSON.stringify(payload) }),
        actualizarEstado: (id, payload) => _fetch(`${BASE}prestamos.php?id=${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
        listar:   (p = {})  => _fetch(`${BASE}prestamos.php?${new URLSearchParams(p)}`),
        detalle:  (id)      => _fetch(`${BASE}prestamos.php?id=${id}`),
        eliminar: (id)      => _fetch(`${BASE}prestamos.php?id=${id}`, { method: 'DELETE' }),
        ver:      (id)      => _fetch(`${BASE}ver.php?tipo=prestamos&id=${id}`),
        editar:   (id, payload) => _fetch(`${BASE}editar.php?tipo=prestamos&id=${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    };

    const pdf = {
        exportar(tipo, id) {
            window.open(`${BASE}pdf.php?tipo=${tipo}&id=${id}`, '_blank');
        },
    };

    const ocr = {
        async procesar(formData) {
            try {
                const res = await fetch(`${BASE}ocr.php`, {
                    method: 'POST',
                    body: formData,
                });
                return await res.json();
            } catch (err) {
                return {
                    success: false,
                    error: 'No se pudo conectar con el servidor OCR.',
                    data: null,
                };
            }
        },
    };

    const dashboard = {
        stats: () => _fetch(`${BASE}dashboard.php`),
    };

    return { controlAcceso, controlAsistencia, entrenamiento, prestamos, pdf, ocr, dashboard };

})();
