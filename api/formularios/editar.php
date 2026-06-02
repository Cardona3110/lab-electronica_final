<?php
/**
 * API – Editar formulario existente (con firma_img)
 * PUT /api/formularios/editar.php?tipo=T&id=N
 */
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

initApi();
requireMethod('PUT');

$tipo = $_GET['tipo'] ?? '';
$id   = (int)($_GET['id'] ?? 0);

if ($id <= 0) respondError('ID inválido.', 400);

$db   = Database::get();
$body = getJsonBody();

match ($tipo) {
    'control_acceso'     => editarControlAcceso($db, $id, $body),
    'control_asistencia' => editarControlAsistencia($db, $id, $body),
    'entrenamiento'      => editarEntrenamiento($db, $id, $body),
    'prestamos'          => editarPrestamos($db, $id, $body),
    default              => respondError("Tipo desconocido: {$tipo}", 400),
};


function editarControlAcceso(PDO $db, int $id, array $body): never
{
    $stmt = $db->prepare("SELECT id FROM control_acceso WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Formulario no encontrado.', 404);

    $labNombre = sanitizeString($body['nombre_laboratorio'] ?? '');
    $registros = $body['registros'] ?? [];

    $errors = [];
    if (empty($labNombre)) $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($registros)) $errors['registros']          = 'Debe incluir al menos un registro.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    try {
        $db->beginTransaction();

        $db->prepare("UPDATE control_acceso SET nombre_laboratorio = ?, updated_at = NOW() WHERE id = ?")
           ->execute([$labNombre, $id]);

        $db->prepare("DELETE FROM control_acceso_registros WHERE formulario_id = ?")->execute([$id]);

        $stmtR = $db->prepare("
            INSERT INTO control_acceso_registros
                (formulario_id, fecha, nombre_usuario, cargo, motivo,
                 hora_ingreso, hora_salida, firma, firma_img, observaciones, orden)
            VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ");
        foreach ($registros as $i => $r) {
            if (empty($r['nombre_usuario'])) continue;
            $stmtR->execute([
                $id,
                $r['fecha']        ?: null,
                sanitizeString($r['nombre_usuario']),
                sanitizeString($r['cargo']         ?? ''),
                sanitizeString($r['motivo']        ?? ''),
                $r['hora_ingreso'] ?: null,
                $r['hora_salida']  ?: null,
                sanitizeString($r['firma']         ?? ''),
                $r['firma_img']    ?? '',
                sanitizeString($r['observaciones'] ?? ''),
                $i + 1,
            ]);
        }

        $db->commit();
        respondOk(['id' => $id], 'Formulario actualizado correctamente.');
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al actualizar: ' . $e->getMessage(), 500);
    }
}


function editarControlAsistencia(PDO $db, int $id, array $body): never
{
    $stmt = $db->prepare("SELECT id FROM control_asistencia WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Formulario no encontrado.', 404);

    $labNombre    = sanitizeString($body['nombre_laboratorio'] ?? '');
    $registros    = $body['registros'] ?? [];
    $tiposValidos = ['estudiante','docente','egresado','servidor_publico','contratista','externo'];

    $errors = [];
    if (empty($labNombre)) $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($registros)) $errors['registros']          = 'Debe incluir al menos un asistente.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    try {
        $db->beginTransaction();

        $db->prepare("UPDATE control_asistencia SET nombre_laboratorio = ?, updated_at = NOW() WHERE id = ?")
           ->execute([$labNombre, $id]);

        $db->prepare("DELETE FROM control_asistencia_registros WHERE formulario_id = ?")->execute([$id]);

        $stmtR = $db->prepare("
            INSERT INTO control_asistencia_registros
                (formulario_id, fecha, nombres_apellidos, programa_empresa,
                 tipo_publico, correo, firma, firma_img, orden)
            VALUES (?,?,?,?,?,?,?,?,?)
        ");
        foreach ($registros as $i => $r) {
            if (empty($r['nombres_apellidos'])) continue;
            $tipo = in_array($r['tipo_publico'] ?? '', $tiposValidos, true)
                  ? $r['tipo_publico'] : 'externo';
            $stmtR->execute([
                $id,
                $r['fecha']             ?: null,
                sanitizeString($r['nombres_apellidos']),
                sanitizeString($r['programa_empresa'] ?? ''),
                $tipo,
                sanitizeString($r['correo']           ?? ''),
                sanitizeString($r['firma']            ?? ''),
                $r['firma_img']         ?? '',
                $i + 1,
            ]);
        }

        $db->commit();
        respondOk(['id' => $id], 'Formulario actualizado correctamente.');
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al actualizar: ' . $e->getMessage(), 500);
    }
}


function editarEntrenamiento(PDO $db, int $id, array $body): never
{
    $stmt = $db->prepare("SELECT id FROM entrenamiento_planes WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Plan no encontrado.', 404);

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
            UPDATE entrenamiento_planes
            SET nombre_laboratorio=?, nombre_persona=?, rol_persona=?,
                fecha_inicio=?, fecha_fin=?, firmado_por=?, firma_img=?, updated_at=NOW()
            WHERE id=?
        ")->execute([
            $labNombre,
            $nombre,
            sanitizeString($body['rol_persona']  ?? ''),
            $body['fecha_inicio'] ?: null,
            $body['fecha_fin']    ?: null,
            sanitizeString($body['firmado_por']  ?? ''),
            $body['firma_img'] ?? '',
            $id,
        ]);

        $db->prepare("DELETE FROM entrenamiento_items WHERE plan_id = ?")->execute([$id]);

        $stmtI = $db->prepare("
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
                $id, $sec,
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
        respondOk(['id' => $id], 'Plan actualizado correctamente.');
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al actualizar: ' . $e->getMessage(), 500);
    }
}


function editarPrestamos(PDO $db, int $id, array $body): never
{
    $stmt = $db->prepare("SELECT id FROM prestamo_solicitudes WHERE id = ?");
    $stmt->execute([$id]);
    if (!$stmt->fetch()) respondError('Solicitud no encontrada.', 404);

    $labNombre    = sanitizeString($body['nombre_laboratorio'] ?? '');
    $solicitantes = $body['solicitantes'] ?? [];
    $items        = $body['items']        ?? [];

    $errors = [];
    if (empty($labNombre))    $errors['nombre_laboratorio'] = 'El nombre del laboratorio es obligatorio.';
    if (empty($solicitantes)) $errors['solicitantes']       = 'Debe incluir al menos un solicitante.';
    if (empty($items))        $errors['items']              = 'Debe incluir al menos un material.';
    if (!empty($errors)) respondError('Datos inválidos.', 422, $errors);

    try {
        $db->beginTransaction();

        $db->prepare("
            UPDATE prestamo_solicitudes
            SET nombre_laboratorio=?, tipo_responsable=?,
                fecha_desde=?, fecha_hasta=?,
                firma_solicitante=?, firma_img=?,
                observaciones=?, entregado_por=?, firma_entrega=?, firma_entrega_img=?,
                fecha_entrega=?, hora_entrega=?, devuelto_a=?, firma_devolucion=?,
                firma_devolucion_img=?, fecha_devolucion=?, hora_devolucion=?,
                updated_at=NOW()
            WHERE id=?
        ")->execute([
            $labNombre,
            sanitizeString($body['tipo_responsable']  ?? '') ?: null,
            $body['fecha_desde'] ?: null,
            $body['fecha_hasta'] ?: null,
            sanitizeString($body['firma_solicitante'] ?? ''),
            $body['firma_img']                        ?? '',
            sanitizeString($body['observaciones']     ?? ''),
            sanitizeString($body['entregado_por']      ?? ''),
            sanitizeString($body['firma_entrega']      ?? ''),
            $body['firma_entrega_img']                 ?? '',
            $body['fecha_entrega'] ?: null,
            $body['hora_entrega']  ?: null,
            sanitizeString($body['devuelto_a']         ?? ''),
            sanitizeString($body['firma_devolucion']   ?? ''),
            $body['firma_devolucion_img']              ?? '',
            $body['fecha_devolucion'] ?: null,
            $body['hora_devolucion']  ?: null,
            $id,
        ]);

        $db->prepare("DELETE FROM prestamo_solicitantes WHERE solicitud_id = ?")->execute([$id]);
        $db->prepare("DELETE FROM prestamo_items       WHERE solicitud_id = ?")->execute([$id]);

        $stmtS = $db->prepare("
            INSERT INTO prestamo_solicitantes
                (solicitud_id, cedula_codigo, nombres_apellidos, orden)
            VALUES (?,?,?,?)
        ");
        foreach ($solicitantes as $i => $s) {
            if (empty($s['nombres_apellidos'])) continue;
            $stmtS->execute([
                $id,
                sanitizeString($s['cedula_codigo']     ?? ''),
                sanitizeString($s['nombres_apellidos']),
                $i + 1,
            ]);
        }

        $stmtI = $db->prepare("
            INSERT INTO prestamo_items
                (solicitud_id, descripcion, marca, modelo_version, numero_inventario, orden)
            VALUES (?,?,?,?,?,?)
        ");
        foreach ($items as $i => $it) {
            if (empty($it['descripcion'])) continue;
            $stmtI->execute([
                $id,
                sanitizeString($it['descripcion']),
                sanitizeString($it['marca']             ?? ''),
                sanitizeString($it['modelo_version']    ?? ''),
                sanitizeString($it['numero_inventario'] ?? ''),
                $i + 1,
            ]);
        }

        $db->commit();
        respondOk(['id' => $id], 'Solicitud actualizada correctamente.');
    } catch (PDOException $e) {
        $db->rollBack();
        respondError('Error al actualizar: ' . $e->getMessage(), 500);
    }
}
