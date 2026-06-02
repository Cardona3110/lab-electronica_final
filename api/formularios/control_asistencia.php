<?php
/**
 * API – Control de Asistencia
 * GET ?id=N | GET | POST | DELETE ?id=N
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
$db    = Database::get();
$TIPOS = ['estudiante','docente','egresado','servidor_publico','contratista','externo'];

match ($_SERVER['REQUEST_METHOD']) {
    'GET'    => get($db),
    'POST'   => post($db, $TIPOS),
    'DELETE' => del($db),
    default  => respondError('Método no permitido.', 405),
};

function get(PDO $db): never
{
    if (!empty($_GET['id'])) {
        $id   = (int)$_GET['id'];
        $stmt = $db->prepare("SELECT * FROM control_asistencia WHERE id = ?");
        $stmt->execute([$id]);
        $form = $stmt->fetch();
        if (!$form) respondError('Formulario no encontrado.', 404);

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

    $page   = max(1, (int)($_GET['page'] ?? 1));
    $limit  = min(100, (int)($_GET['limit'] ?? 20));
    $offset = ($page - 1) * $limit;
    $total  = (int)$db->query("SELECT COUNT(*) FROM control_asistencia")->fetchColumn();

    $stmt = $db->prepare("
        SELECT ca.id, ca.nombre_laboratorio, ca.estado, ca.created_at,
               COUNT(r.id) AS total_registros
        FROM control_asistencia ca
        LEFT JOIN control_asistencia_registros r ON r.formulario_id = ca.id
        GROUP BY ca.id ORDER BY ca.created_at DESC
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute();
    respondOk(['formularios' => $stmt->fetchAll(), 'total' => $total, 'page' => $page,
               'pages' => (int)ceil($total/$limit)]);
}

function post(PDO $db, array $tipos): never
{
    $body      = getJsonBody();
    $errors    = [];
    $labNombre = sanitizeString($body['nombre_laboratorio'] ?? '');
    $registros = $body['registros'] ?? [];

    if (empty($labNombre)) $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($registros)) $errors['registros']          = 'Debe incluir al menos un asistente.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    $regErrors = [];
    foreach ($registros as $i => $r) {
        if (empty($r['nombres_apellidos']))
            $regErrors["fila_{$i}"]['nombres_apellidos'] = 'Nombre obligatorio.';
        if (empty($r['tipo_publico']) || !in_array($r['tipo_publico'], $tipos, true))
            $regErrors["fila_{$i}"]['tipo_publico'] = 'Tipo de público obligatorio.';
        if (!empty($r['correo']) && !filter_var($r['correo'], FILTER_VALIDATE_EMAIL))
            $regErrors["fila_{$i}"]['correo'] = 'Correo inválido.';
    }
    if (!empty($regErrors)) respondError('Errores en registros.', 422, $regErrors);

    try {
        $db->beginTransaction();
        $db->prepare("INSERT INTO control_asistencia (nombre_laboratorio) VALUES (?)")
           ->execute([$labNombre]);
        $fid   = (int)$db->lastInsertId();

        $stmtR = $db->prepare("
            INSERT INTO control_asistencia_registros
                (formulario_id, fecha, nombres_apellidos, programa_empresa,
                 tipo_publico, correo, firma, firma_img, orden)
            VALUES (?,?,?,?,?,?,?,?,?)
        ");
        foreach ($registros as $i => $r) {
            if (empty($r['nombres_apellidos'])) continue;
            $stmtR->execute([
                $fid,
                $r['fecha']             ?: null,
                sanitizeString($r['nombres_apellidos']),
                sanitizeString($r['programa_empresa'] ?? ''),
                $r['tipo_publico'],
                sanitizeString($r['correo']           ?? ''),
                sanitizeString($r['firma']            ?? ''),
                $r['firma_img']         ?? '',
                $i + 1,
            ]);
        }
        $db->commit();
        respondOk(['id' => $fid], 'Asistencia guardada correctamente.', 201);
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al guardar: ' . $e->getMessage(), 500);
    }
}

function del(PDO $db): never
{
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respondError('ID inválido.', 400);
    $stmt = $db->prepare("SELECT id FROM control_asistencia WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Formulario no encontrado.', 404);
    $db->prepare("DELETE FROM control_asistencia WHERE id = ?")->execute([$id]);
    respondOk(null, 'Formulario eliminado.');
}
