/* ══════════════════════════════════════════
   STATE – Estado en memoria de la aplicación
   Incluye firmaImgBase64 en filas de tabla
   y métodos reset* de una sola operación
══════════════════════════════════════════ */

const State = (() => {

    /* ── Fábrica de filas vacías ── */
    const _emptyAccessRow     = () => ({ fecha:'', usuario:'', cargo:'', motivo:'', horaIngreso:'', horaSalida:'', firma:'', firmaImgBase64:'', observaciones:'' });
    const _emptyAttendanceRow = () => ({ fecha:'', nombresApellidos:'', programaEmpresa:'', estudiante:false, docente:false, egresado:false, servidorPublico:false, contratista:false, externo:false, correo:'', firma:'', firmaImgBase64:'' });
    const _emptyInduccionRow  = () => ({ tema:'', subtemas:'', fechaHora:'', duracion:'', responsable:'', calificacion:'' });
    const _emptyMaterialRow   = () => ({ descripcion:'', marca:'', modeloVersion:'', numeroInventario:'' });

    /* ── Arrays de datos ── */
    let _accessRows      = Array.from({ length: 10 }, _emptyAccessRow);
    let _attendanceRows  = Array.from({ length: 10 }, _emptyAttendanceRow);
    let _induccionRows   = [_emptyInduccionRow()];
    let _entrenamientoRows = [_emptyInduccionRow()];
    let _materialRows    = Array.from({ length: 4  }, _emptyMaterialRow);

    /* ══════════════════════════════════════
       API pública
    ══════════════════════════════════════ */
    return {

        /* ── Control de Acceso ── */
        getAccessRows()              { return _accessRows; },

        addAccessRow()               { _accessRows.push(_emptyAccessRow()); },

        removeAccessRow(i) {
            _accessRows.splice(i, 1);
            if (_accessRows.length === 0) _accessRows.push(_emptyAccessRow());
        },

        updateAccessRow(i, key, val) {
            if (_accessRows[i] !== undefined) _accessRows[i][key] = val;
        },

        // Reset a N filas vacías (una sola operación, sin loops de splice)
        resetAccessRows(n = 10) {
            _accessRows = Array.from({ length: Math.max(n, 1) }, _emptyAccessRow);
        },


        /* ── Control de Asistencia ── */
        getAttendanceRows()              { return _attendanceRows; },

        addAttendanceRow()               { _attendanceRows.push(_emptyAttendanceRow()); },

        removeAttendanceRow(i) {
            _attendanceRows.splice(i, 1);
            if (_attendanceRows.length === 0) _attendanceRows.push(_emptyAttendanceRow());
        },

        updateAttendanceRow(i, key, val) {
            if (_attendanceRows[i] !== undefined) _attendanceRows[i][key] = val;
        },

        resetAttendanceRows(n = 10) {
            _attendanceRows = Array.from({ length: Math.max(n, 1) }, _emptyAttendanceRow);
        },


        /* ── Entrenamiento – Inducción ── */
        getInduccionRows()              { return _induccionRows; },

        addInduccionRow()               { _induccionRows.push(_emptyInduccionRow()); },

        removeInduccionRow(i) {
            _induccionRows.splice(i, 1);
            if (_induccionRows.length === 0) _induccionRows.push(_emptyInduccionRow());
        },

        updateInduccionRow(i, key, val) {
            if (_induccionRows[i] !== undefined) _induccionRows[i][key] = val;
        },

        resetInduccionRows() {
            _induccionRows = [_emptyInduccionRow()];
        },


        /* ── Entrenamiento – Técnico ── */
        getEntrenamientoRows()              { return _entrenamientoRows; },

        addEntrenamientoRow()               { _entrenamientoRows.push(_emptyInduccionRow()); },

        removeEntrenamientoRow(i) {
            _entrenamientoRows.splice(i, 1);
            if (_entrenamientoRows.length === 0) _entrenamientoRows.push(_emptyInduccionRow());
        },

        updateEntrenamientoRow(i, key, val) {
            if (_entrenamientoRows[i] !== undefined) _entrenamientoRows[i][key] = val;
        },

        resetEntrenamientoRows() {
            _entrenamientoRows = [_emptyInduccionRow()];
        },


        /* ── Préstamos – Materiales ── */
        getMaterialRows()              { return _materialRows; },

        addMaterialRow()               { _materialRows.push(_emptyMaterialRow()); },

        removeMaterialRow(i) {
            _materialRows.splice(i, 1);
            if (_materialRows.length === 0) _materialRows.push(_emptyMaterialRow());
        },

        updateMaterialRow(i, key, val) {
            if (_materialRows[i] !== undefined) _materialRows[i][key] = val;
        },

        resetMaterialRows(n = 4) {
            _materialRows = Array.from({ length: Math.max(n, 1) }, _emptyMaterialRow);
        },
    };

})();
