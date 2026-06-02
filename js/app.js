/* ══════════════════════════════════════════
   APP – Punto de entrada de la aplicación
══════════════════════════════════════════ */

(function bootstrap() {

    /* ── 1. Inicializar componentes ── */
    Sidebar.init();

    /* ── 2. Login ── */
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const email    = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;
            let hasError   = false;

            if (!email || !Utils.isValidEmail(email)) {
                Utils.showFieldError('login-email', 'Ingrese un correo electrónico válido.');
                hasError = true;
            } else {
                Utils.showFieldError('login-email', '');
            }

            if (!password || password.length < 6) {
                Utils.showFieldError('login-password', 'La contraseña debe tener al menos 6 caracteres.');
                hasError = true;
            } else {
                Utils.showFieldError('login-password', '');
            }

            if (hasError) return;

            // En producción: POST a /api/auth/login
            Router.showDashboard();
        });
    }

    /* ── 3. Logout ── */
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (window.confirm('¿Está seguro de que desea cerrar sesión?')) {
                Router.logout();
            }
        });
    }

})();
