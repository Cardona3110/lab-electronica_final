/* ══════════════════════════════════════════
   UTILS – Funciones de utilidad compartidas
══════════════════════════════════════════ */

const Utils = (() => {

    /**
     * Escapa HTML para prevenir XSS
     * @param {string} str
     * @returns {string}
     */
    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    /**
     * Retorna la fecha actual en formato es-CO (DD/MM/YYYY)
     * @returns {string}
     */
    function today() {
        return new Date().toLocaleDateString('es-CO', {
            day:   '2-digit',
            month: '2-digit',
            year:  'numeric',
        });
    }

    /**
     * Genera las iniciales de un nombre completo (máx. 2 letras)
     * @param {string} fullName
     * @returns {string}
     */
    function initials(fullName) {
        return (fullName || '')
            .split(' ')
            .filter(Boolean)
            .map(w => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
    }

    /**
     * Suma las calificaciones numéricas de un array de filas
     * @param {Array<{calificacion: string}>} rows
     * @returns {number}
     */
    function sumCalificaciones(rows) {
        return rows.reduce((acc, row) => acc + (parseFloat(row.calificacion) || 0), 0);
    }

    /**
     * Muestra u oculta un elemento por su ID
     * @param {string} id
     * @param {boolean} visible
     */
    function toggleVisibility(id, visible) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('hidden', !visible);
    }

    /**
     * Muestra un mensaje de error debajo de un campo
     * @param {string} fieldId  - ID del input
     * @param {string} message  - Texto de error (vacío para limpiar)
     */
    function showFieldError(fieldId, message) {
        const errorEl = document.getElementById(`${fieldId}-error`);
        const inputEl = document.getElementById(fieldId);
        if (errorEl) errorEl.textContent = message;
        if (inputEl) inputEl.classList.toggle('input--error', !!message);
    }

    /**
     * Limpia todos los errores de un formulario
     * @param {HTMLFormElement} form
     */
    function clearFormErrors(form) {
        form.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; });
        form.querySelectorAll('.input--error').forEach(el => el.classList.remove('input--error'));
    }

    /**
     * Valida un email básico
     * @param {string} email
     * @returns {boolean}
     */
    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    /**
     * Clase de badge según el estado de un formulario
     * @param {string} estado
     * @returns {string}
     */
    function statusBadgeClass(estado) {
        const map = {
            'Completado': 'badge--green',
            'Aprobado':   'badge--green',
            'Devuelto':   'badge--green',
            'En Progreso':'badge--yellow',
            'Pendiente':  'badge--yellow',
        };
        return map[estado] || 'badge--gray';
    }

    /**
     * Clase de badge de tipo de formulario
     * @param {string} tipo
     * @returns {string}
     */
    function typeBadgeClass(tipo) {
        const map = {
            'Entrenamiento':         'badge--green-outline',
            'Control de Acceso':     'badge--purple-outline',
            'Control de Asistencia': 'badge--orange-outline',
            'Préstamos':             'badge--red-outline',
        };
        return map[tipo] || 'badge--gray-outline';
    }

    /**
     * Clase de badge de rol de usuario
     * @param {string} rol
     * @returns {string}
     */
    function roleBadgeClass(rol) {
        const map = {
            'Administrador': 'badge--red',
            'Coordinador':   'badge--purple',
            'Asistente':     'badge--blue',
            'Auxiliar':      'badge--green',
        };
        return map[rol] || 'badge--gray';
    }

    /**
     * Descripción de permisos por rol
     * @param {string} rol
     * @returns {string}
     */
    function rolePermissions(rol) {
        const map = {
            'Administrador': 'Acceso total al sistema',
            'Coordinador':   'Gestión de formularios y usuarios',
            'Asistente':     'Creación y edición de formularios',
            'Auxiliar':      'Solo visualización',
        };
        return map[rol] || '';
    }

    return {
        escapeHtml,
        today,
        initials,
        sumCalificaciones,
        toggleVisibility,
        showFieldError,
        clearFormErrors,
        isValidEmail,
        statusBadgeClass,
        typeBadgeClass,
        roleBadgeClass,
        rolePermissions,
    };

})();
