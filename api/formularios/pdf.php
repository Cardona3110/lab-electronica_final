<?php
/**
 * API – Exportar formulario a PDF
 *
 * GET /api/formularios/pdf.php?tipo=control_acceso&id=N
 * GET /api/formularios/pdf.php?tipo=control_asistencia&id=N
 * GET /api/formularios/pdf.php?tipo=entrenamiento&id=N
 * GET /api/formularios/pdf.php?tipo=prestamos&id=N
 *
 * Tablas usadas (schema simplificado):
 *   control_acceso, control_acceso_registros
 *   control_asistencia, control_asistencia_registros
 *   entrenamiento_planes, entrenamiento_items
 *   prestamo_solicitudes, prestamo_solicitantes, prestamo_items
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/response.php';

// Buscar TCPDF en vendor/ (instalado con composer)
$tcpdfPath = __DIR__ . '/../../vendor/tcpdf/tcpdf.php';

if (!file_exists($tcpdfPath)) {
    htmlFallback();
}

require_once $tcpdfPath;

$tipo = $_GET['tipo'] ?? '';
$id   = (int)($_GET['id'] ?? 0);

if ($id <= 0) { http_response_code(400); die('ID inválido.'); }

$db = Database::get();

match ($tipo) {
    'control_acceso'     => pdfControlAcceso($db, $id),
    'control_asistencia' => pdfControlAsistencia($db, $id),
    'entrenamiento'      => pdfEntrenamiento($db, $id),
    'prestamos'          => pdfPrestamos($db, $id),
    default              => errHtml("Tipo desconocido: {$tipo}"),
};


/* ══════════════════════════════════════════
   HELPERS
══════════════════════════════════════════ */

function crearPdf(string $titulo): TCPDF
{
    $pdf = new TCPDF('L', 'mm', 'A4', true, 'UTF-8', false);
    $pdf->SetCreator('Lab Electrónica – Universidad del Valle');
    $pdf->SetTitle($titulo);
    $pdf->setPrintHeader(false);
    $pdf->setPrintFooter(false);
    $pdf->SetMargins(10, 10, 10);
    $pdf->SetAutoPageBreak(true, 15);
    $pdf->SetFont('helvetica', '', 9);
    return $pdf;
}

function headerHtml(string $titulo): string
{
    $logoPath = __DIR__ . '/../../assets/img/logo-univalle.png';
    $logo = file_exists($logoPath)
        ? '<img src="' . $logoPath . '" style="height:35px"/>'
        : '<strong>UNIVALLE</strong>';

    return '
    <table border="1" cellpadding="3" style="font-size:8px; border-collapse:collapse; width:100%; margin-bottom:8px">
        <tr>
            <td width="12%" style="text-align:center">' . $logo . '</td>
            <td width="35%">
                <strong>VICERRECTORÍA DE INVESTIGACIONES</strong><br>
                Dirección de Laboratorios
            </td>
            <td width="53%" style="text-align:center; font-size:10px">
                <strong>' . htmlspecialchars($titulo) . '</strong>
            </td>
        </tr>
    </table>';
}

function firmaImgHtml(?string $base64): string
{
    if (empty($base64) || !str_starts_with($base64, 'data:image')) {
        return '';
    }
    // Incrustar como img inline – TCPDF soporta data URIs en writeHTML
    return '<img src="' . htmlspecialchars($base64) . '" style="height:20px;max-width:60px;object-fit:contain" />';
}


function htmlFallback(): never
{
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
    <title>Exportar PDF</title>
    <style>
        body{font-family:Arial,sans-serif;padding:2rem;max-width:700px;margin:0 auto}
        .alert{background:#fef3cd;border:1px solid #ffc107;padding:1rem;border-radius:.5rem;margin-bottom:1rem}
        pre{background:#f8f9fa;padding:1rem;border-radius:.5rem;overflow-x:auto}
        .btn{display:inline-block;padding:.5rem 1rem;background:#dc2626;color:#fff;
             text-decoration:none;border-radius:.5rem;margin-top:.5rem;cursor:pointer;border:none;font-size:1rem}
    </style></head><body>
    <div class="alert">
        <h3>⚠️ TCPDF no instalado</h3>
        <p>Para exportar PDF reales, ejecuta en la carpeta del proyecto:</p>
        <pre>composer install</pre>
        <p>Descarga Composer en <a href="https://getcomposer.org" target="_blank">getcomposer.org</a></p>
    </div>
    <p>Alternativa: usa <strong>Ctrl+P</strong> para imprimir esta página.</p>
    <button class="btn" onclick="window.print()">🖨️ Imprimir página</button>
    </body></html>';
    exit;
}

function errHtml(string $msg): never
{
    http_response_code(400);
    header('Content-Type: text/plain');
    die($msg);
}


/* ══════════════════════════════════════════
   PDF: CONTROL DE ACCESO
   Tablas: control_acceso + control_acceso_registros
══════════════════════════════════════════ */
function pdfControlAcceso(PDO $db, int $id): never
{
    // Cabecera
    $stmt = $db->prepare("SELECT * FROM control_acceso WHERE id = ?");
    $stmt->execute([$id]);
    $form = $stmt->fetch();
    if (!$form) errHtml('Formulario no encontrado.');

    // Registros
    $stmtR = $db->prepare("
        SELECT fecha, nombre_usuario, cargo, motivo,
               hora_ingreso, hora_salida, firma, firma_img, observaciones
        FROM control_acceso_registros
        WHERE formulario_id = ?
        ORDER BY orden ASC
    ");
    $stmtR->execute([$id]);
    $registros = $stmtR->fetchAll();

    $pdf = crearPdf('Control de Acceso al Laboratorio');
    $pdf->AddPage();

    $html = headerHtml('CONTROL DE ACCESO AL LABORATORIO');
    $html .= '<p style="font-size:9px; margin-bottom:6px">
        <strong>Laboratorio:</strong> ' . htmlspecialchars($form['nombre_laboratorio']) . '
        &nbsp;&nbsp; <strong>Fecha generación:</strong> ' . date('d/m/Y H:i') . '
    </p>';

    $html .= '
    <table border="1" cellpadding="2" style="font-size:7.5px; border-collapse:collapse; width:100%">
        <thead>
            <tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
                <th width="9%">Fecha</th>
                <th width="16%">Usuario</th>
                <th width="16%">Cargo / Dependencia</th>
                <th width="18%">Motivo de la visita</th>
                <th width="8%">H. Ingreso</th>
                <th width="8%">H. Salida</th>
                <th width="12%">Firma</th>
                <th width="13%">Observaciones</th>
            </tr>
        </thead>
        <tbody>';

    foreach ($registros as $reg) {
        $firmaCell = firmaImgHtml($reg['firma_img'] ?? '')
                   ?: htmlspecialchars($reg['firma'] ?? '');
        $html .= '<tr>
            <td width="9%">'  . htmlspecialchars($reg['fecha']          ?? '') . '</td>
            <td width="16%">' . htmlspecialchars($reg['nombre_usuario'] ?? '') . '</td>
            <td width="16%">' . htmlspecialchars($reg['cargo']          ?? '') . '</td>
            <td width="18%">' . htmlspecialchars($reg['motivo']         ?? '') . '</td>
            <td width="8%">'  . htmlspecialchars($reg['hora_ingreso']   ?? '') . '</td>
            <td width="8%">'  . htmlspecialchars($reg['hora_salida']    ?? '') . '</td>
            <td width="12%">' . $firmaCell                                     . '</td>
            <td width="13%">' . htmlspecialchars($reg['observaciones']  ?? '') . '</td>
        </tr>';
    }
    $html .= '</tbody></table>';

    $pdf->writeHTML($html, true, false, true, false, '');
    $pdf->Output("control_acceso_{$id}.pdf", 'D');
    exit;
}


/* ══════════════════════════════════════════
   PDF: CONTROL DE ASISTENCIA
   Tablas: control_asistencia + control_asistencia_registros
══════════════════════════════════════════ */
function pdfControlAsistencia(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM control_asistencia WHERE id = ?");
    $stmt->execute([$id]);
    $form = $stmt->fetch();
    if (!$form) errHtml('Formulario no encontrado.');

    $stmtR = $db->prepare("
        SELECT fecha, nombres_apellidos, programa_empresa,
               tipo_publico, correo, firma, firma_img
        FROM control_asistencia_registros
        WHERE formulario_id = ?
        ORDER BY orden ASC
    ");
    $stmtR->execute([$id]);
    $registros = $stmtR->fetchAll();

    $tipoLabels = [
        'estudiante'       => 'Estudiante',
        'docente'          => 'Docente',
        'egresado'         => 'Egresado',
        'servidor_publico' => 'Servidor público',
        'contratista'      => 'Contratista',
        'externo'          => 'Externo',
    ];

    $pdf = crearPdf('Control de Asistencia a la Inducción');
    $pdf->AddPage();

    $html = headerHtml('CONTROL DE ASISTENCIA A LA INDUCCIÓN A USUARIOS PARA EL INGRESO AL LABORATORIO');
    $html .= '<p style="font-size:9px; margin-bottom:6px">
        <strong>Laboratorio:</strong> ' . htmlspecialchars($form['nombre_laboratorio']) . '
        &nbsp;&nbsp; <strong>Generado:</strong> ' . date('d/m/Y H:i') . '
    </p>';

    $html .= '
    <table border="1" cellpadding="2" style="font-size:7.5px; border-collapse:collapse; width:100%">
        <thead>
            <tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
                <th width="9%">Fecha</th>
                <th width="22%">Nombres y Apellidos</th>
                <th width="20%">Programa / Empresa</th>
                <th width="14%">Tipo de público</th>
                <th width="22%">Correo electrónico</th>
                <th width="13%">Firma</th>
            </tr>
        </thead>
        <tbody>';

    foreach ($registros as $reg) {
        $tipo      = $tipoLabels[$reg['tipo_publico']] ?? $reg['tipo_publico'];
        $firmaCell = firmaImgHtml($reg['firma_img'] ?? '')
                   ?: htmlspecialchars($reg['firma'] ?? '');
        $html .= '<tr>
            <td width="9%">'  . htmlspecialchars($reg['fecha']             ?? '') . '</td>
            <td width="22%">' . htmlspecialchars($reg['nombres_apellidos'] ?? '') . '</td>
            <td width="20%">' . htmlspecialchars($reg['programa_empresa']  ?? '') . '</td>
            <td width="14%">' . htmlspecialchars($tipo)                           . '</td>
            <td width="22%">' . htmlspecialchars($reg['correo']            ?? '') . '</td>
            <td width="13%">' . $firmaCell                                        . '</td>
        </tr>';
    }

    $html .= '</tbody></table>';
    $html .= '<p style="font-size:7px; color:#6b7280; margin-top:6px; font-style:italic">
        Los datos contenidos en este listado serán tratados con confidencialidad.
        F-07-MP-17-01-01 | V-01-2025 | Elaborado por: Dirección de Laboratorios
    </p>';

    $pdf->writeHTML($html, true, false, true, false, '');
    $pdf->Output("control_asistencia_{$id}.pdf", 'D');
    exit;
}


/* ══════════════════════════════════════════
   PDF: PLAN DE ENTRENAMIENTO
   Tablas: entrenamiento_planes + entrenamiento_items
══════════════════════════════════════════ */
function pdfEntrenamiento(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM entrenamiento_planes WHERE id = ?");
    $stmt->execute([$id]);
    $plan = $stmt->fetch();
    if (!$plan) errHtml('Plan no encontrado.');

    $stmtI = $db->prepare("
        SELECT seccion, tema, subtemas, fecha_hora,
               duracion_horas, responsable, calificacion
        FROM entrenamiento_items
        WHERE plan_id = ?
        ORDER BY seccion ASC, orden ASC
    ");
    $stmtI->execute([$id]);
    $items = $stmtI->fetchAll();

    $induccion = array_values(array_filter($items, fn($i) => $i['seccion'] === 'induccion'));
    $tecnico   = array_values(array_filter($items, fn($i) => $i['seccion'] === 'entrenamiento_tecnico'));
    $total     = array_sum(array_column($items, 'calificacion'));
    $maxScore  = count($items) * 5;
    $pct       = $maxScore > 0 ? round(($total / $maxScore) * 100, 1) : 0;

    $calLabels = ['', '1-Deficiente', '2-Aceptable', '3-Bueno', '4-Sobresaliente', '5-Excelente'];

    $renderSeccion = function(array $rows, string $titulo) use ($calLabels): string {
        $sub = array_sum(array_column($rows, 'calificacion'));
        $out = '<p style="background:#e5e7eb; padding:2px 4px; font-weight:bold; font-size:8px; margin-top:6px">'
             . htmlspecialchars($titulo) . '</p>';
        $out .= '
        <table border="1" cellpadding="2" style="font-size:7.5px; border-collapse:collapse; width:100%">
            <thead>
                <tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
                    <th width="20%">Tema</th>
                    <th width="25%">Subtemas</th>
                    <th width="15%">Fecha y hora</th>
                    <th width="8%">Dur.[h]</th>
                    <th width="17%">Responsable</th>
                    <th width="15%">Calificación</th>
                </tr>
            </thead><tbody>';
        foreach ($rows as $item) {
            $cal = isset($item['calificacion']) && $item['calificacion'] !== null
                ? ($calLabels[(int)$item['calificacion']] ?? '')
                : '';
            $out .= '<tr>
                <td width="20%">' . htmlspecialchars($item['tema']          ?? '') . '</td>
                <td width="25%">' . htmlspecialchars($item['subtemas']       ?? '') . '</td>
                <td width="15%">' . htmlspecialchars($item['fecha_hora']     ?? '') . '</td>
                <td width="8%" style="text-align:center">' . htmlspecialchars((string)($item['duracion_horas'] ?? '')) . '</td>
                <td width="17%">' . htmlspecialchars($item['responsable']    ?? '') . '</td>
                <td width="15%" style="text-align:center">' . htmlspecialchars($cal) . '</td>
            </tr>';
        }
        $out .= '<tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
            <td colspan="5" style="text-align:right">Sub Total</td>
            <td style="text-align:center">' . $sub . '</td>
        </tr></tbody></table>';
        return $out;
    };

    $resultado = $pct >= 80
        ? 'APROBADO – puede ejecutar actividades según su rol.'
        : ($pct >= 40 ? 'REQUIERE MAYOR CAPACITACIÓN.' : 'REQUIERE SUPERVISIÓN CONTINUA.');

    $pdf = crearPdf('Plan de Inducción y Entrenamiento');
    $pdf->AddPage();

    $html = headerHtml('PLAN DE INDUCCIÓN Y ENTRENAMIENTO EN EL LABORATORIO');
    $html .= '
    <table border="0" cellpadding="2" style="font-size:8px; width:100%; margin-bottom:6px">
        <tr>
            <td width="30%"><strong>Nombre:</strong> ' . htmlspecialchars($plan['nombre_persona'] ?? '') . '</td>
            <td width="35%"><strong>Laboratorio:</strong> ' . htmlspecialchars($plan['nombre_laboratorio'] ?? '') . '</td>
            <td width="15%"><strong>Rol:</strong> ' . htmlspecialchars($plan['rol_persona'] ?? '') . '</td>
            <td width="10%"><strong>Desde:</strong> ' . htmlspecialchars($plan['fecha_inicio'] ?? '') . '</td>
            <td width="10%"><strong>Hasta:</strong> ' . htmlspecialchars($plan['fecha_fin']   ?? '') . '</td>
        </tr>
    </table>';

    $html .= $renderSeccion($induccion, 'INDUCCIÓN');
    $html .= $renderSeccion($tecnico,   'ENTRENAMIENTO TÉCNICO');

    $html .= '
    <table border="0" cellpadding="3" style="font-size:8px; width:100%; margin-top:6px">
        <tr>
            <td width="65%"><strong>Resultado:</strong> ' . htmlspecialchars($resultado) . '</td>
            <td width="17%" bgcolor="#fee2e2" style="color:#111827; text-align:center; font-weight:bold">Total: ' . $total . '</td>
            <td width="18%" bgcolor="#fee2e2" style="color:#111827; text-align:center; font-weight:bold">' . $pct . '%</td>
        </tr>
    </table>';

    $firmaPlan = firmaImgHtml($plan['firma_img'] ?? '')
               ?: htmlspecialchars($plan['firmado_por'] ?? '__________');
    $html .= '
    <table border="1" cellpadding="4" style="font-size:8px; width:45%; margin-top:6px">
        <tr>
            <td><strong>Responsable:</strong> ' . htmlspecialchars($plan['firmado_por'] ?? '') . '<br>
                <strong>Firma:</strong> ' . $firmaPlan . '</td>
        </tr>
    </table>';

    $html .= '<p style="font-size:7px; color:#6b7280; margin-top:8px">
        F-03-MP-17-01-01 | V-01-2025 | Elaborado por: Dirección de Laboratorios | Generado: ' . date('d/m/Y H:i') . '
    </p>';

    $pdf->writeHTML($html, true, false, true, false, '');
    $pdf->Output("entrenamiento_{$id}.pdf", 'D');
    exit;
}


/* ══════════════════════════════════════════
   PDF: SOLICITUD DE PRÉSTAMO
   Tablas: prestamo_solicitudes + prestamo_solicitantes + prestamo_items
══════════════════════════════════════════ */
function pdfPrestamos(PDO $db, int $id): never
{
    $stmt = $db->prepare("SELECT * FROM prestamo_solicitudes WHERE id = ?");
    $stmt->execute([$id]);
    $sol = $stmt->fetch();
    if (!$sol) errHtml('Solicitud no encontrada.');

    $stmtS = $db->prepare("SELECT cedula_codigo, nombres_apellidos FROM prestamo_solicitantes WHERE solicitud_id = ? ORDER BY orden");
    $stmtS->execute([$id]);
    $solicitantes = $stmtS->fetchAll();

    $stmtI = $db->prepare("SELECT descripcion, marca, modelo_version, numero_inventario FROM prestamo_items WHERE solicitud_id = ? ORDER BY orden");
    $stmtI->execute([$id]);
    $items = $stmtI->fetchAll();

    $pdf = crearPdf('Solicitud de Materiales y Préstamo de Equipamiento');
    $pdf->AddPage();

    $html = headerHtml('SOLICITUD DE MATERIALES Y/O PRÉSTAMO DE EQUIPAMIENTO DE LABORATORIO');
    $html .= '<p style="font-size:8px; margin-bottom:4px">
        <strong>Laboratorio:</strong> ' . htmlspecialchars($sol['nombre_laboratorio'] ?? '') . '
        &nbsp;&nbsp; <strong>Fecha:</strong> ' . htmlspecialchars($sol['fecha_solicitud'] ?? date('Y-m-d')) . '
        &nbsp;&nbsp; <strong>Estado:</strong> ' . htmlspecialchars($sol['estado'] ?? '') . '
        &nbsp;&nbsp; <strong>Tipo responsable:</strong> ' . htmlspecialchars($sol['tipo_responsable'] ?? '') . '
    </p>';

    // Solicitantes
    $html .= '<p style="font-size:8px; font-weight:bold; background:#e5e7eb; padding:2px 4px; margin-top:4px">SOLICITANTES</p>';
    $html .= '
    <table border="1" cellpadding="2" style="font-size:8px; border-collapse:collapse; width:100%; margin-bottom:6px">
        <thead>
            <tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
                <th width="30%">N° Cédula o Código</th>
                <th width="70%">Nombres y Apellidos</th>
            </tr>
        </thead><tbody>';
    foreach ($solicitantes as $s) {
        $html .= '<tr>
            <td width="30%">' . htmlspecialchars($s['cedula_codigo']     ?? '') . '</td>
            <td width="70%">' . htmlspecialchars($s['nombres_apellidos'] ?? '') . '</td>
        </tr>';
    }
    $html .= '</tbody></table>';

    // Materiales
    $html .= '<p style="font-size:8px; font-weight:bold; background:#e5e7eb; padding:2px 4px">MATERIALES Y/O EQUIPOS</p>';
    $html .= '
    <table border="1" cellpadding="2" style="font-size:8px; border-collapse:collapse; width:100%; margin-bottom:6px">
        <thead>
            <tr bgcolor="#fee2e2" style="color:#111827; font-weight:bold">
                <th width="40%">Descripción</th>
                <th width="20%">Marca</th>
                <th width="20%">Modelo / Versión</th>
                <th width="20%">N° Inventario</th>
            </tr>
        </thead><tbody>';
    foreach ($items as $item) {
        $html .= '<tr>
            <td width="40%">' . htmlspecialchars($item['descripcion']       ?? '') . '</td>
            <td width="20%">' . htmlspecialchars($item['marca']             ?? '') . '</td>
            <td width="20%">' . htmlspecialchars($item['modelo_version']    ?? '') . '</td>
            <td width="20%">' . htmlspecialchars($item['numero_inventario'] ?? '') . '</td>
        </tr>';
    }
    $html .= '</tbody></table>';

    // Fechas y firmas
    $firmaCell = firmaImgHtml($sol['firma_img'] ?? '')
               ?: htmlspecialchars($sol['firma_solicitante'] ?? '__________');
    $html .= '
    <table border="0" cellpadding="3" style="font-size:8px; width:100%; margin-bottom:6px">
        <tr>
            <td><strong>Fecha desde:</strong> ' . htmlspecialchars($sol['fecha_desde'] ?? '__________') . '</td>
            <td><strong>Fecha hasta:</strong> ' . htmlspecialchars($sol['fecha_hasta'] ?? '__________') . '</td>
            <td><strong>Firma solicitante:</strong> ' . $firmaCell . '</td>
        </tr>
    </table>';

    $html .= '<p style="font-size:8px; font-weight:bold; background:#e5e7eb; padding:2px 4px">LABORATORIO</p>';
    $firmaEntrega = firmaImgHtml($sol['firma_entrega_img'] ?? '')
                  ?: htmlspecialchars($sol['firma_entrega'] ?? '__________');
    $firmaDevolucion = firmaImgHtml($sol['firma_devolucion_img'] ?? '')
                     ?: htmlspecialchars($sol['firma_devolucion'] ?? '__________');
    $html .= '
    <table border="0" cellpadding="3" style="font-size:8px; width:100%; margin-bottom:6px">
        <tr>
            <td><strong>Entregado por:</strong> ' . htmlspecialchars($sol['entregado_por'] ?? '__________') . '</td>
            <td><strong>Firma:</strong> ' . $firmaEntrega . '</td>
        </tr>
        <tr>
            <td><strong>Fecha entrega:</strong> ' . htmlspecialchars($sol['fecha_entrega'] ?? '__________') . '
                &nbsp; <strong>Hora:</strong> ' . htmlspecialchars($sol['hora_entrega'] ?? '__________') . '</td>
            <td>&nbsp;</td>
        </tr>
        <tr>
            <td><strong>Devuelto a:</strong> ' . htmlspecialchars($sol['devuelto_a'] ?? '__________') . '</td>
            <td><strong>Firma:</strong> ' . $firmaDevolucion . '</td>
        </tr>
        <tr>
            <td><strong>Fecha devolución:</strong> ' . htmlspecialchars($sol['fecha_devolucion'] ?? '__________') . '
                &nbsp; <strong>Hora:</strong> ' . htmlspecialchars($sol['hora_devolucion'] ?? '__________') . '</td>
            <td>&nbsp;</td>
        </tr>
    </table>';

    if (!empty($sol['observaciones'])) {
        $html .= '<p style="font-size:8px; font-weight:bold; background:#e5e7eb; padding:2px 4px">OBSERVACIONES</p>';
        $html .= '<p style="font-size:8px">' . nl2br(htmlspecialchars($sol['observaciones'])) . '</p>';
    }

    $html .= '<p style="font-size:7px; color:#6b7280; margin-top:6px">
        F-05-MP-17-01-01 | V-01-2024 | Elaborado por: Dirección de Laboratorios | Generado: ' . date('d/m/Y H:i') . '
    </p>';

    $pdf->writeHTML($html, true, false, true, false, '');
    $pdf->Output("prestamo_{$id}.pdf", 'D');
    exit;
}
