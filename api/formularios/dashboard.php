<?php
/**
 * API – Estadísticas del Dashboard
 * GET /api/formularios/dashboard.php
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
requireMethod('GET');

$db = Database::get();

// Total de cada tipo de formulario
$totalAcceso     = (int)$db->query("SELECT COUNT(*) FROM control_acceso")->fetchColumn();
$totalAsistencia = (int)$db->query("SELECT COUNT(*) FROM control_asistencia")->fetchColumn();
$totalEntren     = (int)$db->query("SELECT COUNT(*) FROM entrenamiento_planes")->fetchColumn();
$totalPrestamos  = (int)$db->query("SELECT COUNT(*) FROM prestamo_solicitudes")->fetchColumn();

// Registros de acceso de hoy
$accesosHoy = (int)$db->query(
    "SELECT COUNT(*) FROM control_acceso_registros WHERE fecha = CURDATE()"
)->fetchColumn();

// Asistentes este mes
$asistenteMes = (int)$db->query(
    "SELECT COUNT(*) FROM control_asistencia_registros
     WHERE MONTH(fecha) = MONTH(CURDATE()) AND YEAR(fecha) = YEAR(CURDATE())"
)->fetchColumn();

// Préstamos activos/pendientes
$prestamosActivos = (int)$db->query(
    "SELECT COUNT(*) FROM prestamo_solicitudes WHERE estado IN ('Pendiente','Aprobado','Activo')"
)->fetchColumn();

// Entrenamientos del mes
$entrenamientosMes = (int)$db->query(
    "SELECT COUNT(*) FROM entrenamiento_planes
     WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())"
)->fetchColumn();

// Últimos 5 formularios guardados (actividad reciente)
// Unimos los 4 tipos con UNION y tomamos los más recientes
$stmtRecent = $db->query("
    (SELECT 'Control de Acceso' AS tipo, id, nombre_laboratorio AS detalle, created_at FROM control_acceso ORDER BY created_at DESC LIMIT 5)
    UNION ALL
    (SELECT 'Control de Asistencia', id, nombre_laboratorio, created_at FROM control_asistencia ORDER BY created_at DESC LIMIT 5)
    UNION ALL
    (SELECT 'Entrenamiento', id, CONCAT(nombre_persona, ' – ', nombre_laboratorio), created_at FROM entrenamiento_planes ORDER BY created_at DESC LIMIT 5)
    UNION ALL
    (SELECT 'Préstamos', id, nombre_laboratorio, created_at FROM prestamo_solicitudes ORDER BY created_at DESC LIMIT 5)
    ORDER BY created_at DESC
    LIMIT 8
");
$recientes = $stmtRecent->fetchAll();

respondOk([
    'stats' => [
        'total_formularios' => $totalAcceso + $totalAsistencia + $totalEntren + $totalPrestamos,
        'prestamos_activos' => $prestamosActivos,
        'entrenamientos'    => $totalEntren,
        'accesos_hoy'       => $accesosHoy,
        'asistentes_mes'    => $asistenteMes,
        'prestamos_mes'     => $totalPrestamos,
        'entrenamientos_mes'=> $entrenamientosMes,
    ],
    'por_tipo' => [
        'control_acceso'     => $totalAcceso,
        'control_asistencia' => $totalAsistencia,
        'entrenamiento'      => $totalEntren,
        'prestamos'          => $totalPrestamos,
    ],
    'recientes' => $recientes,
]);
