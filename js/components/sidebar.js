/* ══════════════════════════════════════════
   SIDEBAR – Lógica del menú lateral
══════════════════════════════════════════ */

const Sidebar = (() => {

    let _collapsed = false;

    function init() {
        const toggleBtn = document.getElementById('btn-toggle-sidebar');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', toggle);
        }

        // Navegación: delegar en todos los botones del sidebar
        const navButtons = document.querySelectorAll('.sidebar__nav-btn[data-page]');
        navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const page = btn.dataset.page;
                if (page) Router.navigate(page);
            });
        });
    }

    function toggle() {
        _collapsed = !_collapsed;
        const sidebar = document.getElementById('sidebar');
        if (sidebar) sidebar.classList.toggle('sidebar--collapsed', _collapsed);
    }

    function setActivePage(page) {
        document.querySelectorAll('.sidebar__nav-btn[data-page]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === page);
        });
    }

    return { init, toggle, setActivePage };

})();
