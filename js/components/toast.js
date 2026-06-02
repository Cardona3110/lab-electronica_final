/* ══════════════════════════════════════════
   TOAST – Notificaciones no bloqueantes
   Uso: Toast.show('Guardado correctamente', 'success')
        Toast.show('Error al guardar', 'error')
        Toast.show('Cargando...', 'info')
══════════════════════════════════════════ */

const Toast = (() => {

    let _container = null;

    /* Crea el contenedor de toasts si no existe */
    function _ensureContainer() {
        if (_container) return;

        _container = document.createElement('div');
        _container.id = 'toast-container';
        _container.setAttribute('role', 'status');
        _container.setAttribute('aria-live', 'polite');
        _container.style.cssText = `
            position: fixed;
            bottom: 1.5rem;
            right: 1.5rem;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
            max-width: 22rem;
            pointer-events: none;
        `;
        document.body.appendChild(_container);
    }

    const _colors = {
        success: { bg: '#16a34a', icon: '✓' },
        error:   { bg: '#dc2626', icon: '✕' },
        info:    { bg: '#2563eb', icon: 'ℹ' },
        warning: { bg: '#d97706', icon: '⚠' },
    };

    /**
     * Muestra una notificación tipo toast
     * @param {string} message  - Texto del mensaje
     * @param {'success'|'error'|'info'|'warning'} type - Tipo de notificación
     * @param {number} duration - Duración en ms (default 4000)
     */
    function show(message, type = 'info', duration = 4000) {
        _ensureContainer();

        const config = _colors[type] || _colors.info;

        const toast = document.createElement('div');
        toast.setAttribute('role', 'alert');
        toast.style.cssText = `
            display: flex;
            align-items: flex-start;
            gap: 0.75rem;
            background: ${config.bg};
            color: #ffffff;
            padding: 0.875rem 1rem;
            border-radius: 0.5rem;
            box-shadow: 0 10px 25px rgba(0,0,0,0.20);
            font-size: 0.875rem;
            font-family: system-ui, sans-serif;
            line-height: 1.4;
            pointer-events: all;
            animation: toastIn 0.3s ease forwards;
            max-width: 22rem;
            word-break: break-word;
        `;

        toast.innerHTML = `
            <span style="font-size:1.1rem; flex-shrink:0; margin-top:1px">${config.icon}</span>
            <span style="flex:1">${Utils.escapeHtml(message)}</span>
            <button
                style="background:none; border:none; color:rgba(255,255,255,0.8); cursor:pointer; font-size:1rem; padding:0; flex-shrink:0; line-height:1"
                aria-label="Cerrar notificación"
                onclick="this.parentElement.remove()"
            >✕</button>
        `;

        // Inyectar animación CSS solo una vez
        if (!document.getElementById('toast-styles')) {
            const style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent = `
                @keyframes toastIn  { from { opacity:0; transform:translateY(1rem); } to { opacity:1; transform:translateY(0); } }
                @keyframes toastOut { from { opacity:1; transform:translateY(0);    } to { opacity:0; transform:translateY(1rem); } }
            `;
            document.head.appendChild(style);
        }

        _container.appendChild(toast);

        // Auto-dismiss
        const timer = setTimeout(() => {
            toast.style.animation = 'toastOut 0.3s ease forwards';
            toast.addEventListener('animationend', () => toast.remove(), { once: true });
        }, duration);

        // Cancelar auto-dismiss si el usuario hace hover
        toast.addEventListener('mouseenter', () => clearTimeout(timer));
        toast.addEventListener('mouseleave', () => {
            setTimeout(() => {
                toast.style.animation = 'toastOut 0.3s ease forwards';
                toast.addEventListener('animationend', () => toast.remove(), { once: true });
            }, 1500);
        });
    }

    return { show };

})();
