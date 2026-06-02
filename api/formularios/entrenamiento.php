<?php
/**
 * API – Plan de Entrenamiento
 * GET ?id=N | GET | POST | DELETE ?id=N
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
$db = Database::get();

match ($_SERVER['REQUEST_METHOD']) {
    'GET'    => get($db),
    'POST'   => post($db),
    'DELETE' => del($db),
    default  => respondError('Método no permitido.', 405),
};

function get(PDO $db): never
{
    if (!empty($_GET['id'])) {
        $id   = (int)$_GET['id'];
        $stmt = $db->prepare("SELECT * FROM entrenamiento_planes WHERE id = ?");
        $stmt->execute([$id]);
        $plan = $stmt->fetch();
        if (!$plan) respondError('Plan no encontrado.', 404);

        $stmtI = $db->prepare("
            SELECT * FROM entrenamiento_items
            WHERE plan_id = ? ORDER BY seccion ASC, orden ASC
        ");
        $stmtI->execute([$id]);
        $items = $stmtI->fetchAll();

        $plan['induccion']             = array_values(array_filter($items, fn($i) => $i['seccion'] === 'induccion'));
        $plan['entrenamiento_tecnico'] = array_values(array_filter($items, fn($i) => $i['seccion'] === 'entrenamiento_tecnico'));

        $total              = array_sum(array_column($items, 'calificacion'));
        $maxScore           = count($items) * 5;
        $plan['total_score'] = $total;
        $plan['porcentaje']  = $maxScore > 0 ? round(($total / $maxScore) * 100, 1) : 0;
        respondOk($plan);
    }

    $page   = max(1, (int)($_GET['page'] ?? 1));
    $limit  = min(100, (int)($_GET['limit'] ?? 20));
    $offset = ($page - 1) * $limit;
    $total  = (int)$db->query("SELECT COUNT(*) FROM entrenamiento_planes")->fetchColumn();

    $stmt = $db->prepare("
        SELECT ep.id, ep.nombre_laboratorio, ep.nombre_persona, ep.rol_persona,
               ep.estado, ep.created_at,
               COUNT(ei.id) AS total_items,
               COALESCE(SUM(ei.calificacion), 0) AS total_score
        FROM entrenamiento_planes ep
        LEFT JOIN entrenamiento_items ei ON ei.plan_id = ep.id
        GROUP BY ep.id ORDER BY ep.created_at DESC
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute();
    respondOk([
        'planes' => $stmt->fetchAll(),
        'total'  => $total,
        'page'   => $page,
        'pages'  => (int)ceil($total / $limit),
    ]);
}

function post(PDO $db): never
{
    $body      = getJsonBody();
    $labNombre = sanitizeString($body['nombre_laboratorio'] ?? '');
    $nombre    = sanitizeString($body['nombre_persona']     ?? '');
    $induccion = $body['induccion']             ?? [];
    $tecnico   = $body['entrenamiento_tecnico'] ?? [];
    $todos     = array_merge(
        array_map(fn($i) => $i + ['seccion' => 'induccion'],             $induccion),
        array_map(fn($i) => $i + ['seccion' => 'entrenamiento_tecnico'], $tecnico)
    );

    $errors = [];
    if (empty($labNombre)) $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($nombre))    $errors['nombre_persona']     = 'El nombre de la persona es obligatorio.';
    if (empty($todos))     $errors['items']              = 'Debe incluir al menos un ítem.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    try {
        $db->beginTransaction();

        $db->prepare("
            INSERT INTO entrenamiento_planes
                (nombre_laboratorio, nombre_persona, rol_persona,
                 fecha_inicio, fecha_fin, firmado_por, firma_img)
            VALUES (?,?,?,?,?,?,?)
        ")->execute([
            $labNombre,
            $nombre,
            sanitizeString($body['rol_persona']  ?? ''),
            $body['fecha_inicio'] ?: null,
            $body['fecha_fin']    ?: null,
            sanitizeString($body['firmado_por']  ?? ''),
            $body['firma_img'] ?? '',
        ]);
        $planId = (int)$db->lastInsertId();

        $stmtI   = $db->prepare("
            INSERT INTO entrenamiento_items
                (plan_id, seccion, tema, subtemas, fecha_hora,
                 duracion_horas, responsable, calificacion, orden)
            VALUES (?,?,?,?,?,?,?,?,?)
        ");
        $ordenes = ['induccion' => 1, 'entrenamiento_tecnico' => 1];
        foreach ($todos as $item) {
            if (empty($item['tema'])) continue;
            $sec = $item['seccion'];
            $cal = isset($item['calificacion']) && $item['calificacion'] !== ''
                 ? (int)$item['calificacion'] : null;
            $dur = isset($item['duracion_horas']) && $item['duracion_horas'] !== ''
                 ? (float)$item['duracion_horas'] : null;
            $stmtI->execute([
                $planId, $sec,
                sanitizeString($item['tema']        ?? ''),
                sanitizeString($item['subtemas']    ?? ''),
                $item['fecha_hora']   ?: null,
                $dur,
                sanitizeString($item['responsable'] ?? ''),
                $cal,
                $ordenes[$sec]++,
            ]);
        }

        $db->commit();
        respondOk(['id' => $planId], 'Plan guardado correctamente.', 201);
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al guardar: ' . $e->getMessage(), 500);
    }
}

function del(PDO $db): never
{
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respondError('ID inválido.', 400);
    $stmt = $db->prepare("SELECT id FROM entrenamiento_planes WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Plan no encontrado.', 404);
    $db->prepare("DELETE FROM entrenamiento_planes WHERE id = ?")->execute([$id]);
    respondOk(null, 'Plan eliminado.');
}
