<?php
/**
 * API – Control de Acceso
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
        $stmt = $db->prepare("SELECT * FROM control_acceso WHERE id = ?");
        $stmt->execute([$id]);
        $form = $stmt->fetch();
        if (!$form) respondError('Formulario no encontrado.', 404);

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

    $page   = max(1, (int)($_GET['page'] ?? 1));
    $limit  = min(100, (int)($_GET['limit'] ?? 20));
    $offset = ($page - 1) * $limit;
    $total  = (int)$db->query("SELECT COUNT(*) FROM control_acceso")->fetchColumn();

    $stmt = $db->prepare("
        SELECT ca.id, ca.nombre_laboratorio, ca.estado, ca.created_at,
               COUNT(r.id) AS total_registros
        FROM control_acceso ca
        LEFT JOIN control_acceso_registros r ON r.formulario_id = ca.id
        GROUP BY ca.id ORDER BY ca.created_at DESC
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute();
    respondOk(['formularios' => $stmt->fetchAll(), 'total' => $total, 'page' => $page,
               'pages' => (int)ceil($total/$limit)]);
}

function post(PDO $db): never
{
    $body      = getJsonBody();
    $errors    = [];
    $labNombre = sanitizeString($body['nombre_laboratorio'] ?? '');
    $registros = $body['registros'] ?? [];

    if (empty($labNombre)) $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($registros)) $errors['registros']          = 'Debe incluir al menos un registro.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    $regErrors = [];
    foreach ($registros as $i => $r) {
        if (empty($r['nombre_usuario']))
            $regErrors["fila_{$i}"]['nombre_usuario'] = 'El nombre es obligatorio.';
        if (!empty($r['fecha']) && !isValidDate($r['fecha']))
            $regErrors["fila_{$i}"]['fecha'] = 'Fecha inválida.';
    }
    if (!empty($regErrors)) respondError('Errores en registros.', 422, $regErrors);

    try {
        $db->beginTransaction();
        $db->prepare("INSERT INTO control_acceso (nombre_laboratorio) VALUES (?)")
           ->execute([$labNombre]);
        $fid   = (int)$db->lastInsertId();

        $stmtR = $db->prepare("
            INSERT INTO control_acceso_registros
                (formulario_id, fecha, nombre_usuario, cargo, motivo,
                 hora_ingreso, hora_salida, firma, firma_img, observaciones, orden)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ");
        foreach ($registros as $i => $r) {
            if (empty($r['nombre_usuario'])) continue;
            $stmtR->execute([
                $fid,
                $r['fecha']         ?: null,
                sanitizeString($r['nombre_usuario']),
                sanitizeString($r['cargo']          ?? ''),
                sanitizeString($r['motivo']         ?? ''),
                $r['hora_ingreso']  ?: null,
                $r['hora_salida']   ?: null,
                sanitizeString($r['firma']          ?? ''),
                $r['firma_img']     ?? '',            // Base64 de imagen – no sanitizar
                sanitizeString($r['observaciones']  ?? ''),
                $i + 1,
            ]);
        }
        $db->commit();
        respondOk(['id' => $fid], 'Formulario guardado correctamente.', 201);
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al guardar: ' . $e->getMessage(), 500);
    }
}

function del(PDO $db): never
{
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) respondError('ID inválido.', 400);
    $stmt = $db->prepare("SELECT id FROM control_acceso WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Formulario no encontrado.', 404);
    $db->prepare("DELETE FROM control_acceso WHERE id = ?")->execute([$id]);
    respondOk(null, 'Formulario eliminado.');
}
