<?php
/**
 * API - OCR de formularios escaneados.
 * Requiere Tesseract OCR instalado en el servidor y disponible en PATH.
 */
require_once __DIR__ . '/../helpers/response.php';

initApi();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respondError('Metodo no permitido. Se esperaba POST.', 405);
}

$tipo = $_POST['tipo'] ?? '';
$tiposPermitidos = ['control_acceso', 'control_asistencia', 'entrenamiento', 'prestamos'];
if (!in_array($tipo, $tiposPermitidos, true)) {
    respondError('Tipo de formulario no soportado.', 422, ['tipo' => implode(', ', $tiposPermitidos)]);
}

if (empty($_FILES['documento']) || $_FILES['documento']['error'] !== UPLOAD_ERR_OK) {
    respondError('No se recibio un archivo valido.', 422);
}

$file = $_FILES['documento'];
if ($file['size'] > 8 * 1024 * 1024) {
    respondError('El archivo no debe superar 8MB.', 422);
}

$mime = mime_content_type($file['tmp_name']) ?: '';
$allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/tiff'];
if (!in_array($mime, $allowed, true)) {
    respondError('Por ahora el OCR acepta imagenes PNG, JPG, WEBP o TIFF. Convierte el PDF escaneado a imagen antes de subirlo.', 422);
}

$ext = match ($mime) {
    'image/png' => '.png',
    'image/jpeg', 'image/jpg' => '.jpg',
    'image/webp' => '.webp',
    'image/tiff' => '.tif',
    default => '.img',
};

$tmpBase = tempnam(sys_get_temp_dir(), 'lab_ocr_');
$tmpImg = $tmpBase . $ext;
@unlink($tmpBase);

if (!move_uploaded_file($file['tmp_name'], $tmpImg)) {
    respondError('No se pudo preparar el archivo para OCR.', 500);
}

try {
    $text = runTesseract($tmpImg);
    $mapped = mapOcrText($tipo, $text);
    $warnings = [];
    if (mb_strlen(trim($text)) < 30) {
        $warnings[] = 'El texto extraido es muy corto. Revisa iluminacion, enfoque y contraste del documento.';
    }
    respondOk([
        'tipo' => $tipo,
        'raw_text' => $text,
        'data' => $mapped,
        'warnings' => $warnings,
    ], 'OCR procesado correctamente.');
} finally {
    if (file_exists($tmpImg)) @unlink($tmpImg);
}

function runTesseract(string $imagePath): string
{
    $cmd = 'tesseract ' . escapeshellarg($imagePath) . ' stdout -l spa+eng --psm 6 2>&1';
    $lines = [];
    $code = 0;
    exec($cmd, $lines, $code);
    $output = trim(implode("\n", $lines));
    if ($code !== 0) {
        respondError('No fue posible ejecutar Tesseract. Instala Tesseract OCR y verifica que este en PATH.', 500);
    }
    if (str_contains($output, 'Error opening data file')) {
        respondError('Tesseract no esta disponible o no tiene los idiomas spa/eng instalados.', 500, ['detail' => trim($output)]);
    }
    return $output;
}

function mapOcrText(string $tipo, string $text): array
{
    return match ($tipo) {
        'control_acceso' => mapControlAcceso($text),
        'control_asistencia' => mapControlAsistencia($text),
        'entrenamiento' => mapEntrenamiento($text),
        'prestamos' => mapPrestamos($text),
        default => [],
    };
}

function matchField(string $text, array $labels): string
{
    foreach ($labels as $label) {
        $pattern = '/'.preg_quote($label, '/').'\s*:?\s*(.+)/iu';
        if (preg_match($pattern, $text, $m)) {
            return trim($m[1]);
        }
    }
    return '';
}

function firstDate(string $text): ?string
{
    if (preg_match('/(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/', $text, $m)) {
        return sprintf('%04d-%02d-%02d', $m[1], $m[2], $m[3]);
    }
    if (preg_match('/(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/', $text, $m)) {
        return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    }
    return null;
}

function dataRows(string $text): array
{
    $rows = preg_split('/\R+/', $text) ?: [];
    return array_values(array_filter(array_map('trim', $rows), fn($r) => mb_strlen($r) > 8));
}

function mapControlAcceso(string $text): array
{
    $lab = matchField($text, ['Nombre del Laboratorio', 'Laboratorio']);
    $rows = [];
    foreach (dataRows($text) as $line) {
        if (!preg_match('/\d{4}[-\/]\d{1,2}[-\/]\d{1,2}|\d{1,2}[-\/]\d{1,2}[-\/]\d{4}/', $line)) continue;
        $parts = preg_split('/\s{2,}|\t+/', $line) ?: [];
        $rows[] = [
            'fecha' => firstDate($line),
            'nombre_usuario' => $parts[1] ?? '',
            'cargo' => $parts[2] ?? '',
            'motivo' => $parts[3] ?? '',
            'hora_ingreso' => '',
            'hora_salida' => '',
            'firma' => '',
            'firma_img' => '',
            'observaciones' => '',
        ];
    }
    return ['nombre_laboratorio' => $lab, 'registros' => $rows ?: [emptyAccessRow()]];
}

function mapControlAsistencia(string $text): array
{
    $lab = matchField($text, ['Nombre del Laboratorio', 'Laboratorio']);
    $rows = [];
    foreach (dataRows($text) as $line) {
        if (!str_contains($line, '@') && !preg_match('/\d{4}[-\/]\d{1,2}[-\/]\d{1,2}|\d{1,2}[-\/]\d{1,2}[-\/]\d{4}/', $line)) continue;
        $parts = preg_split('/\s{2,}|\t+/', $line) ?: [];
        $rows[] = [
            'fecha' => firstDate($line),
            'nombres_apellidos' => $parts[1] ?? ($parts[0] ?? ''),
            'programa_empresa' => $parts[2] ?? '',
            'tipo_publico' => 'externo',
            'correo' => preg_match('/[\w.+-]+@[\w.-]+\.\w+/', $line, $m) ? $m[0] : '',
            'firma' => '',
            'firma_img' => '',
        ];
    }
    return ['nombre_laboratorio' => $lab, 'registros' => $rows ?: [emptyAttendanceRow()]];
}

function mapEntrenamiento(string $text): array
{
    return [
        'nombre_laboratorio' => matchField($text, ['Nombre del laboratorio', 'Laboratorio']),
        'nombre_persona' => matchField($text, ['Nombre']),
        'rol_persona' => matchField($text, ['Rol']),
        'fecha_inicio' => firstDate($text),
        'fecha_fin' => null,
        'firmado_por' => matchField($text, ['Responsable', 'Firmado por']),
        'firma_img' => '',
        'induccion' => [],
        'entrenamiento_tecnico' => [],
    ];
}

function mapPrestamos(string $text): array
{
    return [
        'nombre_laboratorio' => matchField($text, ['Nombre del Laboratorio', 'Laboratorio']),
        'tipo_responsable' => '',
        'fecha_desde' => firstDate($text),
        'fecha_hasta' => null,
        'firma_solicitante' => '',
        'firma_img' => '',
        'observaciones' => matchField($text, ['Observaciones']),
        'solicitantes' => [['cedula_codigo' => '', 'nombres_apellidos' => matchField($text, ['Solicitante', 'Nombre'])]],
        'items' => [['descripcion' => matchField($text, ['Descripcion', 'Descripción', 'Material']), 'marca' => '', 'modelo_version' => '', 'numero_inventario' => '']],
        'entregado_por' => matchField($text, ['Entregado por']),
        'firma_entrega' => '',
        'firma_entrega_img' => '',
        'fecha_entrega' => null,
        'hora_entrega' => null,
        'devuelto_a' => matchField($text, ['Devuelto a']),
        'firma_devolucion' => '',
        'firma_devolucion_img' => '',
        'fecha_devolucion' => null,
        'hora_devolucion' => null,
    ];
}

function emptyAccessRow(): array
{
    return ['fecha' => null, 'nombre_usuario' => '', 'cargo' => '', 'motivo' => '', 'hora_ingreso' => '', 'hora_salida' => '', 'firma' => '', 'firma_img' => '', 'observaciones' => ''];
}

function emptyAttendanceRow(): array
{
    return ['fecha' => null, 'nombres_apellidos' => '', 'programa_empresa' => '', 'tipo_publico' => 'externo', 'correo' => '', 'firma' => '', 'firma_img' => ''];
}
