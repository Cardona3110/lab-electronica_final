<?php
/**
 * API – Solicitud de Préstamo (con firma_img)
 * GET ?id=N | GET | POST | PUT ?id=N | DELETE ?id=N
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
$db     = Database::get();
$ESTADOS = ['Pendiente','Aprobado','Activo','Devuelto','Vencido','Rechazado'];

match ($_SERVER['REQUEST_METHOD']) {
    'GET'    => get($db),
    'POST'   => post($db),
    'PUT'    => put($db, $ESTADOS),
    'DELETE' => del($db),
    default  => respondError('Método no permitido.', 405),
};

function get(PDO $db): never
{
    if (!empty($_GET['id'])) {
        $id   = (int)$_GET['id'];
        $stmt = $db->prepare("SELECT * FROM prestamo_solicitudes WHERE id = ?");
        $stmt->execute([$id]);
        $sol  = $stmt->fetch();
        if (!$sol) respondError('Solicitud no encontrada.', 404);

        $stmtS = $db->prepare("SELECT * FROM prestamo_solicitantes WHERE solicitud_id = ? ORDER BY orden");
        $stmtS->execute([$id]);
        $sol['solicitantes'] = $stmtS->fetchAll();

        $stmtI = $db->prepare("SELECT * FROM prestamo_items WHERE solicitud_id = ? ORDER BY orden");
        $stmtI->execute([$id]);
        $sol['items'] = $stmtI->fetchAll();
        respondOk($sol);
    }

    $page   = max(1, (int)($_GET['page'] ?? 1));
    $limit  = min(100, (int)($_GET['limit'] ?? 20));
    $offset = ($page - 1) * $limit;

    $where = []; $params = [];
    if (!empty($_GET['estado'])) { $where[] = 'ps.estado = ?'; $params[] = $_GET['estado']; }
    $whereSQL = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    $stmtC = $db->prepare("SELECT COUNT(*) FROM prestamo_solicitudes ps {$whereSQL}");
    $stmtC->execute($params);
    $total = (int)$stmtC->fetchColumn();

    $stmtL = $db->prepare("
        SELECT ps.id, ps.nombre_laboratorio, ps.tipo_responsable, ps.fecha_solicitud,
               ps.fecha_desde, ps.fecha_hasta, ps.estado, ps.created_at,
               COUNT(DISTINCT pso.id) AS num_solicitantes,
               COUNT(DISTINCT pi.id)  AS num_items
        FROM prestamo_solicitudes ps
        LEFT JOIN prestamo_solicitantes pso ON pso.solicitud_id = ps.id
        LEFT JOIN prestamo_items pi ON pi.solicitud_id = ps.id
        {$whereSQL} GROUP BY ps.id ORDER BY ps.created_at DESC
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmtL->execute($params);
    respondOk(['solicitudes' => $stmtL->fetchAll(), 'total' => $total, 'page' => $page,
               'pages' => (int)ceil($total/$limit)]);
}

function post(PDO $db): never
{
    $body         = getJsonBody();
    $errors       = [];
    $labNombre    = sanitizeString($body['nombre_laboratorio'] ?? '');
    $solicitantes = $body['solicitantes'] ?? [];
    $items        = $body['items']        ?? [];

    if (empty($labNombre))    $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($solicitantes)) $errors['solicitantes']       = 'Debe incluir al menos un solicitante.';
    if (empty($items))        $errors['items']              = 'Debe incluir al menos un material.';

    $fechaDesde = $body['fecha_desde'] ?? null;
    $fechaHasta = $body['fecha_hasta'] ?? null;
    if (!empty($fechaDesde) && !isValidDate($fechaDesde)) $errors['fecha_desde'] = 'Fecha inválida.';
    if (!empty($fechaHasta) && !isValidDate($fechaHasta)) $errors['fecha_hasta'] = 'Fecha inválida.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    $solErrors = []; $itemErrors = [];
    foreach ($solicitantes as $i => $s) {
        if (empty($s['nombres_apellidos'])) $solErrors["sol_{$i}"] = 'Nombre obligatorio.';
    }
    foreach ($items as $i => $it) {
        if (empty($it['descripcion'])) $itemErrors["item_{$i}"] = 'Descripción obligatoria.';
    }
    if (!empty(array_merge($solErrors, $itemErrors)))
        respondError('Errores en solicitantes o materiales.', 422, array_merge($solErrors, $itemErrors));

    try {
        $db->beginTransaction();
        $db->prepare("
            INSERT INTO prestamo_solicitudes
                (nombre_laboratorio, tipo_responsable, fecha_desde, fecha_hasta,
                 firma_solicitante, firma_img, observaciones, entregado_por,
                 firma_entrega, firma_entrega_img, fecha_entrega, hora_entrega,
                 devuelto_a, firma_devolucion, firma_devolucion_img,
                 fecha_devolucion, hora_devolucion)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ")->execute([
            $labNombre,
            sanitizeString($body['tipo_responsable']  ?? '') ?: null,
            $fechaDesde ?: null,
            $fechaHasta ?: null,
            sanitizeString($body['firma_solicitante'] ?? ''),
            $body['firma_img']                        ?? '',
            sanitizeString($body['observaciones']     ?? ''),
            sanitizeString($body['entregado_por']     ?? ''),
            sanitizeString($body['firma_entrega']     ?? ''),
            $body['firma_entrega_img']                ?? '',
            $body['fecha_entrega'] ?: null,
            $body['hora_entrega']  ?: null,
            sanitizeString($body['devuelto_a']        ?? ''),
            sanitizeString($body['firma_devolucion']  ?? ''),
            $body['firma_devolucion_img']             ?? '',
            $body['fecha_devolucion'] ?: null,
            $body['hora_devolucion']  ?: null,
        ]);
        $solId = (int)$db->lastInsertId();

        $stmtS = $db->prepare("INSERT INTO prestamo_solicitantes (solicitud_id,cedula_codigo,nombres_apellidos,orden) VALUES (?,?,?,?)");
        foreach ($solicitantes as $i => $s) {
            if (empty($s['nombres_apellidos'])) continue;
            $stmtS->execute([$solId, sanitizeString($s['cedula_codigo'] ?? ''),
                             sanitizeString($s['nombres_apellidos']), $i+1]);
        }

        $stmtI = $db->prepare("INSERT INTO prestamo_items (solicitud_id,descripcion,marca,modelo_version,numero_inventario,orden) VALUES (?,?,?,?,?,?)");
        foreach ($items as $i => $it) {
            if (empty($it['descripcion'])) continue;
            $stmtI->execute([$solId, sanitizeString($it['descripcion']),
                             sanitizeString($it['marca'] ?? ''),
                             sanitizeString($it['modelo_version'] ?? ''),
                             sanitizeString($it['numero_inventario'] ?? ''), $i+1]);
        }
        $db->commit();
        respondOk(['id' => $solId], 'Solicitud guardada correctamente.', 201);
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al guardar: ' . $e->getMessage(), 500);
    }
}

function put(PDO $db, array $estados): never
{
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respondError('ID inválido.', 400);
    $stmt = $db->prepare("SELECT id FROM prestamo_solicitudes WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Solicitud no encontrada.', 404);

    $body        = getJsonBody();
    $nuevoEstado = $body['estado'] ?? null;
    if (!$nuevoEstado || !in_array($nuevoEstado, $estados, true))
        respondError('Estado inválido.', 422, ['estado' => 'Valores: ' . implode(', ', $estados)]);

    $db->prepare("
        UPDATE prestamo_solicitudes SET
            estado           = ?,
            entregado_por    = COALESCE(NULLIF(?,  ''), entregado_por),
            firma_entrega    = COALESCE(NULLIF(?,  ''), firma_entrega),
            firma_entrega_img = COALESCE(NULLIF(?,  ''), firma_entrega_img),
            fecha_entrega    = COALESCE(NULLIF(?,  ''), fecha_entrega),
            hora_entrega     = COALESCE(NULLIF(?,  ''), hora_entrega),
            devuelto_a       = COALESCE(NULLIF(?,  ''), devuelto_a),
            firma_devolucion = COALESCE(NULLIF(?,  ''), firma_devolucion),
            firma_devolucion_img = COALESCE(NULLIF(?,  ''), firma_devolucion_img),
            fecha_devolucion = COALESCE(NULLIF(?,  ''), fecha_devolucion),
            hora_devolucion  = COALESCE(NULLIF(?,  ''), hora_devolucion),
            updated_at       = NOW()
        WHERE id = ?
    ")->execute([
        $nuevoEstado,
        sanitizeString($body['entregado_por']    ?? ''),
        sanitizeString($body['firma_entrega']    ?? ''),
        $body['firma_entrega_img'] ?? '',
        $body['fecha_entrega']    ?: null,
        $body['hora_entrega']     ?: null,
        sanitizeString($body['devuelto_a']       ?? ''),
        sanitizeString($body['firma_devolucion'] ?? ''),
        $body['firma_devolucion_img'] ?? '',
        $body['fecha_devolucion'] ?: null,
        $body['hora_devolucion']  ?: null,
        $id,
    ]);
    respondOk(['id' => $id, 'estado' => $nuevoEstado], 'Solicitud actualizada.');
}

function del(PDO $db): never
{
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respondError('ID inválido.', 400);
    $stmt = $db->prepare("SELECT id FROM prestamo_solicitudes WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Solicitud no encontrada.', 404);
    $db->prepare("DELETE FROM prestamo_solicitudes WHERE id = ?")->execute([$id]);
    respondOk(null, 'Solicitud eliminada.');
}
