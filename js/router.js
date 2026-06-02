/* ══════════════════════════════════════════
   ROUTER – Enrutador SPA
   Gestiona la navegación entre páginas sin
   recargar el documento
══════════════════════════════════════════ */

const Router = (() => {

    /* Metadatos de cada ruta */
    const _routes = {
        dashboard:            { title: 'Dashboard',               subtitle: 'Bienvenido al sistema de gestión',         render: () => PageDashboard.render()       },
        entrenamiento:        { title: 'Entrenamiento',            subtitle: 'Gestiona los entrenamientos del laboratorio', render: () => PageEntrenamiento.render()   },
        'control-acceso':     { title: 'Control de Acceso',        subtitle: 'Monitorea el acceso al laboratorio',       render: () => PageControlAcceso.render()   },
        'control-asistencia': { title: 'Control de Asistencia',    subtitle: 'Gestiona la asistencia de estudiantes',    render: () => PageControlAsistencia.render()},
        prestamos:            { title: 'Préstamos',                subtitle: 'Administra los préstamos de equipos',      render: () => PagePrestamos.render()       },
        formularios:          { title: 'Formularios',              subtitle: 'Crea y gestiona formularios',              render: () => PageFormularios.render()     },
        ocr:                  { title: 'OCR',                      subtitle: 'Digitaliza formularios físicos',           render: () => PageOcr.render()             },
    };

    let _currentPage = null;
    let _pendingEdit = null;  // datos precargados desde formularios.js editar

    /**
     * Navega a una página del dashboard
     * @param {string} page - clave de _routes
     */
    function navigate(page) {
        const route = _routes[page];
        if (!route) {
            console.warn(`[Router] Ruta desconocida: "${page}". Redirigiendo a dashboard.`);
            navigate('dashboard');
            return;
        }

        _currentPage = page;

        // Actualizar título y subtítulo del header
        const titleEl    = document.getElementById('header-title');
        const subtitleEl = document.getElementById('header-subtitle');
        if (titleEl)    titleEl.textContent    = route.title;
        if (subtitleEl) subtitleEl.textContent = route.subtitle;

        // Marcar botón activo en el sidebar
        Sidebar.setActivePage(page);

        // Renderizar contenido de la página
        const contentEl = document.getElementById('page-content');
        if (contentEl) {
            contentEl.innerHTML = route.render();
        }

        // Ejecutar hooks post-render si existen
        _postRenderHooks(page);

        // Actualizar hash de URL (opcional, sin recargar)
        window.location.hash = page;
    }

    /**
     * Hooks que deben ejecutarse después de insertar el HTML
     * (p.ej. renderizar tablas dinámicas)
     */
    function _postRenderHooks(page) {
        switch (page) {
            case 'dashboard':
                PageDashboard.loadData();
                break;
            case 'control-acceso':
                PageControlAcceso.renderTable();
                break;
            case 'control-asistencia':
                PageControlAsistencia.renderTable();
                break;
            case 'entrenamiento':
                PageEntrenamiento.renderInduccionTable();
                PageEntrenamiento.renderEntrenamientoTable();
                PageEntrenamiento.updateTotals();
                break;
            case 'prestamos':
                PagePrestamos.renderMaterialTable();
                break;
            case 'formularios':
                PageFormularios.bindFilters();
                break;
            case 'ocr':
                break;
        }

        // Si hay datos pendientes para edición, cargarlos DESPUÉS de que el DOM esté listo
        if (_pendingEdit && _pendingEdit.targetPage === page) {
            const { data, apiKey, id, tipo } = _pendingEdit;
            _pendingEdit = null;
            // Llamar función pública expuesta por PageFormularios
            if (typeof PageFormularios !== 'undefined' && PageFormularios.cargarDatosEnFormulario) {
                PageFormularios.cargarDatosEnFormulario(data, apiKey, id, tipo);
            }
        }
    }

    /**
     * Muestra el dashboard (oculta login)
     */
    function showDashboard() {
        document.getElementById('app-login').classList.add('hidden');
        document.getElementById('app-dashboard').classList.remove('hidden');
        navigate('dashboard');
    }

    /**
     * Cierra sesión y muestra el login
     */
    function logout() {
        document.getElementById('app-dashboard').classList.add('hidden');
        document.getElementById('app-login').classList.remove('hidden');
        _currentPage = null;
        window.location.hash = '';
    }

    function getCurrentPage() {
        return _currentPage;
    }

    function setPendingEdit(editObj) {
        _pendingEdit = editObj;
    }

    return { navigate, showDashboard, logout, getCurrentPage, setPendingEdit };

})();
