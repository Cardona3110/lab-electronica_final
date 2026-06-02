/* ══════════════════════════════════════════
   PAGE: DASHBOARD HOME – Datos reales de BD
══════════════════════════════════════════ */

const PageDashboard = (() => {

    /* ── Render: estructura vacía que se rellena con loadData() ── */
    function render() {
        return `
            <!-- Stats principales -->
            <div class="grid grid--4 mb-6" id="dash-stats-grid">
                ${_placeholderCard('total_formularios', 'Total Formularios', 'icon--blue',   'formularios',    'fileText')}
                ${_placeholderCard('prestamos_activos', 'Préstamos Activos', 'icon--red',    'prestamos',      'package')}
                ${_placeholderCard('entrenamientos',    'Entrenamientos',    'icon--purple', 'entrenamiento',  'userCheck')}
                ${_placeholderCard('accesos_hoy',       'Accesos Hoy',       'icon--green',  'control-acceso', 'door')}
            </div>

            <!-- Quick stats -->
            <div class="grid grid--4 mb-6" style="gap:var(--space-4)">
                ${_quickPlaceholder('asistentes_mes',    'Asistentes este mes',   '#16a34a')}
                ${_quickPlaceholder('prestamos_mes',     'Préstamos este mes',    '#9333ea')}
                ${_quickPlaceholder('entrenamientos_mes','Entrenamientos este mes','#f97316')}
                ${_quickPlaceholder('accesos_hoy',       'Accesos hoy',           '#2563eb')}
            </div>

            <!-- Actividad reciente + Acciones rápidas -->
            <div class="grid grid--2-1 mb-6">

                <div class="card">
                    <div class="flex items-center justify-between mb-4">
                        <h2 class="section-title" style="margin-bottom:0">Actividad Reciente</h2>
                        <button class="btn btn--ghost text-sm color-primary" onclick="Router.navigate('formularios')">
                            Ver todos →
                        </button>
                    </div>
                    <div id="dash-actividad">
                        <p class="text-sm color-gray-400">Cargando...</p>
                    </div>
                </div>

                <div class="card">
                    <h2 class="section-title">Acciones Rápidas</h2>
                    <button class="btn btn--purple quick-action-btn" onclick="Router.navigate('entrenamiento')">
                        ${Icons.get('clipboard')} Nuevo Plan de Entrenamiento
                    </button>
                    <button class="btn btn--blue quick-action-btn" onclick="Router.navigate('control-acceso')">
                        ${Icons.get('door')} Registrar Control de Acceso
                    </button>
                    <button class="btn btn--green quick-action-btn" onclick="Router.navigate('control-asistencia')">
                        ${Icons.get('userCheck')} Control de Asistencia
                    </button>
                    <button class="btn btn--primary quick-action-btn" onclick="Router.navigate('prestamos')">
                        ${Icons.get('package')} Nueva Solicitud de Préstamo
                    </button>
                    <button class="btn btn--outline quick-action-btn" onclick="Router.navigate('formularios')">
                        ${Icons.get('fileText')} Ver todos los Formularios
                    </button>
                </div>

            </div>
        `;
    }

    function _placeholderCard(key, titulo, color, page, icon) {
        return `
            <div class="card card--hover" onclick="Router.navigate('${page}')" role="button" tabindex="0">
                <div class="stat-card">
                    <div>
                        <p class="stat-card__label">${titulo}</p>
                        <h3 class="stat-card__value" id="dash-stat-${key}">–</h3>
                    </div>
                    <div class="stat-card__icon ${color}">
                        ${Icons.get(icon)}
                    </div>
                </div>
            </div>`;
    }

    function _quickPlaceholder(key, label, color) {
        return `
            <div class="card">
                <div class="flex items-center gap-4">
                    <p class="stat-card__value" id="dash-quick-${key}" style="color:${color}">–</p>
                    <p class="text-xs color-gray-500">${label}</p>
                </div>
            </div>`;
    }

    /* ── Carga datos reales desde la API ── */
    async function loadData() {
        let res;
        try {
            res = await Api.dashboard.stats();
        } catch {
            _mostrarSinConexion();
            return;
        }

        if (!res?.success) {
            _mostrarSinConexion();
            return;
        }

        const s = res.data.stats;

        // Actualizar tarjetas principales
        _setText('dash-stat-total_formularios', s.total_formularios);
        _setText('dash-stat-prestamos_activos', s.prestamos_activos);
        _setText('dash-stat-entrenamientos',    s.entrenamientos);
        _setText('dash-stat-accesos_hoy',       s.accesos_hoy);

        // Actualizar quick stats
        _setText('dash-quick-asistentes_mes',    s.asistentes_mes);
        _setText('dash-quick-prestamos_mes',     s.prestamos_mes);
        _setText('dash-quick-entrenamientos_mes',s.entrenamientos_mes);
        _setText('dash-quick-accesos_hoy',       s.accesos_hoy);

        // Actividad reciente
        _renderActividad(res.data.recientes || []);
    }

    function _setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value ?? '0';
    }

    function _renderActividad(recientes) {
        const cont = document.getElementById('dash-actividad');
        if (!cont) return;

        if (recientes.length === 0) {
            cont.innerHTML = `<p class="text-sm color-gray-400">No hay formularios guardados aún.</p>`;
            return;
        }

        const colorMap = {
            'Entrenamiento':         'act-entrenamiento',
            'Control de Acceso':     'act-acceso',
            'Control de Asistencia': 'act-asistencia',
            'Préstamos':             'act-prestamo',
        };

        cont.innerHTML = recientes.map(item => {
            const fecha = item.created_at
                ? new Date(item.created_at).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })
                : '–';
            return `
                <div class="activity-item">
                    <div class="activity-icon ${colorMap[item.tipo] || ''}">
                        ${Icons.get('clipboard')}
                    </div>
                    <div class="activity-item__body">
                        <p class="activity-item__user">${Utils.escapeHtml(item.tipo)}</p>
                        <p class="activity-item__action">${Utils.escapeHtml(item.detalle || '')}</p>
                    </div>
                    <p class="activity-item__time">${fecha}</p>
                </div>`;
        }).join('');
    }

    function _mostrarSinConexion() {
        // Poner 0 en todos los contadores
        ['total_formularios','prestamos_activos','entrenamientos','accesos_hoy'].forEach(k => _setText(`dash-stat-${k}`, 0));
        ['asistentes_mes','prestamos_mes','entrenamientos_mes','accesos_hoy'].forEach(k => _setText(`dash-quick-${k}`, 0));
        const cont = document.getElementById('dash-actividad');
        if (cont) cont.innerHTML = `<p class="text-sm color-gray-400">Sin conexión a la base de datos. Inicia XAMPP para ver datos reales.</p>`;
    }

    return { render, loadData };

})();
