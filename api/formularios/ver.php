<?php
/**
 * API – Ver detalle completo de cualquier formulario (con firma_img)
 * GET /api/formularios/ver.php?tipo=T&id=N
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
requireMethod('GET');

$tipo = $_GET['tipo'] ?? '';
$id   = (int)($_GET['id'] ?? 0);

if ($id <= 0) respondError('ID inválido.', 400);

$db = Database::get();

match ($tipo) {
    'control_acceso'     => verControlAcceso($db, $id),
    'control_asistencia' => verControlAsistencia($db, $id),
    'entrenamiento'      => verEntrenamiento($db, $id),
    'prestamos'          => verPrestamos($db, $id),
    default              => respondError("Tipo desconocido: {$tipo}", 400),
};

function verControlAcceso(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM control_acceso WHERE id = ?");
    $stmt->execute([$id]);
    $form = $stmt->fetch();
    if (!$form) respondError('No encontrado.', 404);

    $stmtR = $db->prepare("
        SELECT id, fecha, nombre_usuario, cargo, motivo,
               hora_ingreso, hora_salida, firma, firma_img, observaciones, orden
        FROM control_acceso_registros
        WHERE formulario_id = ? ORDER BY orden ASC
    ");
    $stmtR->execute([$id]);
    $form['registros'] = $stmtR->fetchAll();
    respondOk($form);
}

function verControlAsistencia(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM control_asistencia WHERE id = ?");
    $stmt->execute([$id]);
    $form = $stmt->fetch();
    if (!$form) respondError('No encontrado.', 404);

    $stmtR = $db->prepare("
        SELECT id, fecha, nombres_apellidos, programa_empresa,
               tipo_publico, correo, firma, firma_img, orden
        FROM control_asistencia_registros
        WHERE formulario_id = ? ORDER BY orden ASC
    ");
    $stmtR->execute([$id]);
    $form['registros'] = $stmtR->fetchAll();
    respondOk($form);
}

function verEntrenamiento(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM entrenamiento_planes WHERE id = ?");
    $stmt->execute([$id]);
    $plan = $stmt->fetch();
    if (!$plan) respondError('No encontrado.', 404);

    $stmtI = $db->prepare("
        SELECT id, seccion, tema, subtemas, fecha_hora,
               duracion_horas, responsable, calificacion, orden
        FROM entrenamiento_items
        WHERE plan_id = ? ORDER BY seccion ASC, orden ASC
    ");
    $stmtI->execute([$id]);
    $items = $stmtI->fetchAll();

    $plan['induccion']             = array_values(array_filter($items, fn($i) => $i['seccion'] === 'induccion'));
    $plan['entrenamiento_tecnico'] = array_values(array_filter($items, fn($i) => $i['seccion'] === 'entrenamiento_tecnico'));

    $total              = array_sum(array_column($items, 'calificacion'));
    $maxScore           = count($items) * 5;
    $plan['total']      = $total;
    $plan['porcentaje'] = $maxScore > 0 ? round(($total / $maxScore) * 100, 1) : 0;

    respondOk($plan);
}

function verPrestamos(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM prestamo_solicitudes WHERE id = ?");
    $stmt->execute([$id]);
    $sol = $stmt->fetch();
    if (!$sol) respondError('No encontrado.', 404);

    $stmtS = $db->prepare("
        SELECT id, cedula_codigo, nombres_apellidos, orden
        FROM prestamo_solicitantes WHERE solicitud_id = ? ORDER BY orden
    ");
    $stmtS->execute([$id]);
    $sol['solicitantes'] = $stmtS->fetchAll();

    $stmtI = $db->prepare("
        SELECT id, descripcion, marca, modelo_version, numero_inventario, orden
        FROM prestamo_items WHERE solicitud_id = ? ORDER BY orden
    ");
    $stmtI->execute([$id]);
    $sol['items'] = $stmtI->fetchAll();

    respondOk($sol);
}
