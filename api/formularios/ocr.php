<?php
/**
 * API - OCR de formularios escaneados.
 *
 * Estrategia:
 * 1. Genera variantes preprocesadas de la imagen cuando GD esta disponible.
 * 2. Ejecuta Tesseract con texto plano y TSV. El TSV conserva coordenadas.
 * 3. Elige la mejor lectura por confianza/cantidad de palabras.
 * 4. Mapea campos y tablas usando texto + geometria por columnas.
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
if ($file['size'] > 12 * 1024 * 1024) {
    respondError('El archivo no debe superar 12MB.', 422);
}

$mime = mime_content_type($file['tmp_name']) ?: '';
$allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/tiff', 'application/pdf'];
if (!in_array($mime, $allowed, true)) {
    respondError('El OCR acepta imagenes PNG, JPG, WEBP, TIFF o PDF.', 422);
}

$ext = match ($mime) {
    'image/png' => '.png',
    'image/jpeg', 'image/jpg' => '.jpg',
    'image/webp' => '.webp',
    'image/tiff' => '.tif',
    'application/pdf' => '.pdf',
    default => '.img',
};

$tmpBase = tempnam(sys_get_temp_dir(), 'lab_ocr_');
$tmpImg = $tmpBase . $ext;
@unlink($tmpBase);

if (!move_uploaded_file($file['tmp_name'], $tmpImg)) {
    respondError('No se pudo preparar el archivo para OCR.', 500);
}

$generatedFiles = [];
try {
    $ocrInput = $mime === 'application/pdf'
        ? convertPdfFirstPageToImage($tmpImg, $generatedFiles)
        : $tmpImg;
    $ocr = runBestOcr($ocrInput, $generatedFiles);
    $mapped = mapOcrDocument($tipo, $ocr);
    $warnings = buildWarnings($ocr, $mapped);

    respondOk([
        'tipo' => $tipo,
        'raw_text' => $ocr['text'],
        'data' => $mapped,
        'warnings' => $warnings,
        'ocr_quality' => [
            'avg_confidence' => $ocr['avg_confidence'],
            'words' => count($ocr['words']),
            'variant' => $ocr['variant'],
            'psm' => $ocr['psm'],
        ],
    ], 'OCR procesado correctamente.');
} finally {
    if (file_exists($tmpImg)) @unlink($tmpImg);
    foreach ($generatedFiles as $path) {
        if (is_string($path) && file_exists($path)) @unlink($path);
    }
}

function convertPdfFirstPageToImage(string $pdfPath, array &$generatedFiles): string
{
    $outputBase = tempnam(sys_get_temp_dir(), 'lab_ocr_pdf_');
    if ($outputBase === false) {
        respondError('No se pudo preparar el PDF para OCR.', 500);
    }
    @unlink($outputBase);

    $pdftoppm = findExecutable('pdftoppm');
    if ($pdftoppm !== null) {
        $cmd = escapeshellarg($pdftoppm)
            . ' -f 1 -l 1 -r 300 -png '
            . escapeshellarg($pdfPath) . ' '
            . escapeshellarg($outputBase) . ' 2>&1';
        exec($cmd, $lines, $code);
        $candidate = $outputBase . '-1.png';
        if ($code === 0 && file_exists($candidate)) {
            $generatedFiles[] = $candidate;
            return $candidate;
        }
    }

    $gs = findExecutable('gswin64c') ?? findExecutable('gswin32c') ?? findExecutable('gs');
    if ($gs !== null) {
        $out = $outputBase . '.png';
        $cmd = escapeshellarg($gs)
            . ' -dSAFER -dBATCH -dNOPAUSE -sDEVICE=png16m -r300 -dFirstPage=1 -dLastPage=1 '
            . '-sOutputFile=' . escapeshellarg($out) . ' '
            . escapeshellarg($pdfPath) . ' 2>&1';
        exec($cmd, $lines, $code);
        if ($code === 0 && file_exists($out)) {
            $generatedFiles[] = $out;
            return $out;
        }
    }

    $magick = findExecutable('magick');
    if ($magick !== null) {
        $out = $outputBase . '.png';
        $cmd = escapeshellarg($magick)
            . ' -density 300 ' . escapeshellarg($pdfPath . '[0]')
            . ' -alpha remove -background white -colorspace Gray '
            . escapeshellarg($out) . ' 2>&1';
        exec($cmd, $lines, $code);
        if ($code === 0 && file_exists($out)) {
            $generatedFiles[] = $out;
            return $out;
        }
    }

    respondError(
        'Para procesar PDF escaneados instala Poppler, Ghostscript o ImageMagick y agrega el ejecutable al PATH.',
        500,
        ['detail' => 'Recomendado en Windows: instalar Poppler y verificar que pdftoppm funcione en PowerShell.']
    );
}

function findExecutable(string $name): ?string
{
    $cmd = 'where ' . escapeshellarg($name) . ' 2>NUL';
    exec($cmd, $lines, $code);
    if ($code === 0 && !empty($lines[0])) {
        $path = trim($lines[0]);
        if ($path !== '' && file_exists($path)) return $path;
    }

    $local = getenv('LOCALAPPDATA') ?: '';
    if ($local !== '') {
        $matches = glob($local . '\\Microsoft\\WinGet\\Packages\\*Poppler*\\poppler-*\\Library\\bin\\' . $name . '.exe') ?: [];
        if (!empty($matches) && file_exists($matches[0])) return $matches[0];
    }

    return null;
}

function runBestOcr(string $imagePath, array &$generatedFiles): array
{
    $variants = buildImageVariants($imagePath, $generatedFiles);
    $best = null;

    foreach ($variants as $variant) {
        foreach ([4, 6, 11, 12] as $psm) {
            $text = runTesseractText($variant['path'], $psm);
            $tsv = runTesseractTsv($variant['path'], $psm);
            $words = parseTsvWords($tsv);
            $avgConf = averageConfidence($words);
            $score = ($avgConf * 2) + min(count($words), 350) + (mb_strlen($text) / 25);

            $candidate = [
                'text' => normalizeOcrText($text),
                'words' => $words,
                'lines' => buildLines($words),
                'avg_confidence' => round($avgConf, 2),
                'variant' => $variant['name'],
                'psm' => $psm,
                'score' => $score,
            ];
            if ($best === null || $candidate['score'] > $best['score']) {
                $best = $candidate;
            }
        }
    }

    if ($best === null) {
        respondError('No fue posible ejecutar OCR sobre la imagen.', 500);
    }

    return $best;
}

function buildImageVariants(string $imagePath, array &$generatedFiles): array
{
    $variants = [['name' => 'original', 'path' => $imagePath]];

    if (!extension_loaded('gd')) {
        return $variants;
    }

    $src = loadImageForGd($imagePath);
    if (!$src) {
        return $variants;
    }

    $w = imagesx($src);
    $h = imagesy($src);
    $scale = $w < 1800 ? 2 : 1;
    $dstW = max(1, $w * $scale);
    $dstH = max(1, $h * $scale);

    $scaled = imagecreatetruecolor($dstW, $dstH);
    imagefill($scaled, 0, 0, imagecolorallocate($scaled, 255, 255, 255));
    imagecopyresampled($scaled, $src, 0, 0, 0, 0, $dstW, $dstH, $w, $h);

    imagefilter($scaled, IMG_FILTER_GRAYSCALE);
    imagefilter($scaled, IMG_FILTER_CONTRAST, -18);
    $grayPath = tempnam(sys_get_temp_dir(), 'lab_ocr_gray_') . '.png';
    imagepng($scaled, $grayPath);
    $generatedFiles[] = $grayPath;
    $variants[] = ['name' => 'scaled_gray', 'path' => $grayPath];

    $threshold = imagecreatetruecolor($dstW, $dstH);
    imagecopy($threshold, $scaled, 0, 0, 0, 0, $dstW, $dstH);
    imagefilter($threshold, IMG_FILTER_CONTRAST, -35);
    imagefilter($threshold, IMG_FILTER_BRIGHTNESS, 8);
    applyBinaryThreshold($threshold, 170);
    $binPath = tempnam(sys_get_temp_dir(), 'lab_ocr_bin_') . '.png';
    imagepng($threshold, $binPath);
    $generatedFiles[] = $binPath;
    $variants[] = ['name' => 'scaled_binary', 'path' => $binPath];

    imagedestroy($src);
    imagedestroy($scaled);
    imagedestroy($threshold);

    return $variants;
}

function loadImageForGd(string $path)
{
    $info = @getimagesize($path);
    $mime = $info['mime'] ?? '';
    return match ($mime) {
        'image/png' => @imagecreatefrompng($path),
        'image/jpeg', 'image/jpg' => @imagecreatefromjpeg($path),
        'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
        default => false,
    };
}

function applyBinaryThreshold($img, int $threshold): void
{
    $w = imagesx($img);
    $h = imagesy($img);
    $black = imagecolorallocate($img, 0, 0, 0);
    $white = imagecolorallocate($img, 255, 255, 255);
    for ($y = 0; $y < $h; $y++) {
        for ($x = 0; $x < $w; $x++) {
            $rgb = imagecolorat($img, $x, $y);
            $r = ($rgb >> 16) & 0xFF;
            $g = ($rgb >> 8) & 0xFF;
            $b = $rgb & 0xFF;
            $lum = (int)(0.299 * $r + 0.587 * $g + 0.114 * $b);
            imagesetpixel($img, $x, $y, $lum < $threshold ? $black : $white);
        }
    }
}

function runTesseractText(string $imagePath, int $psm): string
{
    $cmd = tesseractCommand($imagePath, $psm, 'txt');
    exec($cmd, $lines, $code);
    $output = trim(implode("\n", $lines));
    ensureTesseractOk($code, $output);
    return $output;
}

function runTesseractTsv(string $imagePath, int $psm): string
{
    $cmd = tesseractCommand($imagePath, $psm, 'tsv');
    exec($cmd, $lines, $code);
    $output = trim(implode("\n", $lines));
    ensureTesseractOk($code, $output);
    return $output;
}

function tesseractCommand(string $imagePath, int $psm, string $format): string
{
    $config = [
        '--oem', '1',
        '--psm', (string)$psm,
        '-c', 'preserve_interword_spaces=1',
        '-c', 'tessedit_char_blacklist=|[]{}<>~',
    ];
    $parts = array_map('escapeshellarg', $config);
    $formatArg = $format === 'tsv' ? ' ' . escapeshellarg('tsv') : '';
    return 'tesseract ' . escapeshellarg($imagePath) . ' stdout -l spa+eng '
        . implode(' ', $parts) . $formatArg . ' 2>&1';
}

function ensureTesseractOk(int $code, string $output): void
{
    if ($code !== 0) {
        respondError('No fue posible ejecutar Tesseract. Instala Tesseract OCR y verifica que este en PATH.', 500, ['detail' => trim($output)]);
    }
    if (str_contains($output, 'Error opening data file')) {
        respondError('Tesseract no esta disponible o no tiene los idiomas spa/eng instalados.', 500, ['detail' => trim($output)]);
    }
}

function parseTsvWords(string $tsv): array
{
    $rows = preg_split('/\R/u', trim($tsv)) ?: [];
    $headerIndex = null;
    foreach ($rows as $i => $row) {
        if (str_starts_with($row, "level\tpage_num\tblock_num")) {
            $headerIndex = $i;
            break;
        }
    }
    if ($headerIndex === null || count($rows) <= $headerIndex + 1) return [];
    $words = [];

    foreach (array_slice($rows, $headerIndex + 1) as $row) {
        $cols = explode("\t", $row);
        if (count($cols) < 12 || (int)$cols[0] !== 5) continue;
        $text = trim($cols[11]);
        if ($text === '') continue;
        $conf = (float)$cols[10];
        if ($conf >= 0 && $conf < 12 && !preg_match('/\d/', $text)) continue;
        $words[] = [
            'block' => (int)$cols[2],
            'par' => (int)$cols[3],
            'line' => (int)$cols[4],
            'word' => (int)$cols[5],
            'left' => (int)$cols[6],
            'top' => (int)$cols[7],
            'width' => (int)$cols[8],
            'height' => (int)$cols[9],
            'conf' => $conf,
            'text' => $text,
        ];
    }

    usort($words, fn($a, $b) => [$a['top'], $a['left']] <=> [$b['top'], $b['left']]);
    return $words;
}

function averageConfidence(array $words): float
{
    $conf = array_values(array_filter(array_column($words, 'conf'), fn($v) => $v >= 0));
    return $conf ? array_sum($conf) / count($conf) : 0;
}

function buildLines(array $words): array
{
    $groups = [];
    foreach ($words as $w) {
        $key = $w['block'] . ':' . $w['par'] . ':' . $w['line'];
        $groups[$key][] = $w;
    }

    $lines = [];
    foreach ($groups as $lineWords) {
        usort($lineWords, fn($a, $b) => $a['left'] <=> $b['left']);
        $lines[] = [
            'top' => min(array_column($lineWords, 'top')),
            'bottom' => max(array_map(fn($w) => $w['top'] + $w['height'], $lineWords)),
            'left' => min(array_column($lineWords, 'left')),
            'right' => max(array_map(fn($w) => $w['left'] + $w['width'], $lineWords)),
            'text' => cleanCell(implode(' ', array_column($lineWords, 'text'))),
            'words' => $lineWords,
        ];
    }
    usort($lines, fn($a, $b) => [$a['top'], $a['left']] <=> [$b['top'], $b['left']]);
    return $lines;
}

function normalizeOcrText(string $text): string
{
    $text = str_replace(["\r\n", "\r"], "\n", $text);
    $text = preg_replace('/[ \t]+/u', ' ', $text) ?? $text;
    $text = preg_replace("/\n{3,}/u", "\n\n", $text) ?? $text;
    return trim($text);
}

function mapOcrDocument(string $tipo, array $ocr): array
{
    return match ($tipo) {
        'control_acceso' => mapControlAcceso($ocr),
        'control_asistencia' => mapControlAsistencia($ocr),
        'entrenamiento' => mapEntrenamiento($ocr),
        'prestamos' => mapPrestamos($ocr),
        default => [],
    };
}

function mapControlAcceso(array $ocr): array
{
    $records = extractTableRows($ocr['words'], [
        0.03, 0.15, 0.27, 0.39, 0.50, 0.61, 0.73, 0.85, 0.97
    ], ['fecha', 'usuario', 'ingreso'], ['f-0', 'elaborado', 'generado'], 8, null, ['control de acceso']);

    $rows = [];
    foreach ($records as $cells) {
        $fecha = firstDate($cells[0] ?? '');
        $usuario = personLike($cells[1] ?? '');
        if (!$fecha && $usuario === '') continue;
        $rows[] = [
            'fecha' => $fecha,
            'nombre_usuario' => $usuario,
            'cargo' => cleanCell($cells[2] ?? ''),
            'motivo' => cleanCell($cells[3] ?? ''),
            'hora_ingreso' => firstTime($cells[4] ?? ''),
            'hora_salida' => firstTime($cells[5] ?? ''),
            'firma' => '',
            'firma_img' => '',
            'observaciones' => cleanCell($cells[7] ?? ''),
        ];
    }

    return [
        'nombre_laboratorio' => fieldValue($ocr, 'laboratorio', ['fecha generacion', 'generado', 'fecha']),
        'registros' => $rows ?: [emptyAccessRow()],
    ];
}

function mapControlAsistencia(array $ocr): array
{
    $records = extractTableRows($ocr['words'], [
        0.03, 0.19, 0.33, 0.51, 0.64, 0.82, 0.97
    ], ['fecha', 'nombres', 'correo'], ['f-0', 'datos contenidos', 'elaborado'], 6, null, ['control de asistencia']);

    $rows = [];
    foreach ($records as $cells) {
        $line = implode(' ', $cells);
        $fecha = firstDate($cells[0] ?? $line);
        $nombre = personLike($cells[1] ?? '');
        $correo = firstEmail($cells[4] ?? $line);
        if (!$fecha && $nombre === '' && $correo === '') continue;
        $rows[] = [
            'fecha' => $fecha,
            'nombres_apellidos' => $nombre,
            'programa_empresa' => cleanCell($cells[2] ?? ''),
            'tipo_publico' => tipoPublico($cells[3] ?? $line),
            'correo' => $correo,
            'firma' => '',
            'firma_img' => '',
        ];
    }

    return [
        'nombre_laboratorio' => fieldValue($ocr, 'laboratorio', ['generado', 'fecha']),
        'registros' => $rows ?: [emptyAttendanceRow()],
    ];
}

function mapEntrenamiento(array $ocr): array
{
    $induccion = extractTrainingSection($ocr, 'induccion', ['entrenamiento tecnico', 'resultado']);
    $tecnico = extractTrainingSection($ocr, 'entrenamiento tecnico', ['resultado', 'responsable']);
    $dates = allDates($ocr['text']);

    return [
        'nombre_laboratorio' => fieldValue($ocr, 'laboratorio', ['rol', 'desde', 'hasta']),
        'nombre_persona' => fieldValue($ocr, 'nombre', ['laboratorio', 'rol']),
        'rol_persona' => fieldValue($ocr, 'rol', ['desde', 'hasta']),
        'fecha_inicio' => $dates[0] ?? null,
        'fecha_fin' => $dates[1] ?? null,
        'firmado_por' => fieldValue($ocr, 'responsable', ['firma', 'f-0']),
        'firma_img' => '',
        'induccion' => $induccion ?: [emptyTrainingRow()],
        'entrenamiento_tecnico' => $tecnico ?: [emptyTrainingRow()],
    ];
}

function mapPrestamos(array $ocr): array
{
    $solicitantes = extractTableRows($ocr['words'], [
        0.03, 0.50, 0.97
    ], ['cedula', 'codigo', 'nombres'], ['materiales', 'equipos'], 2, 'solicitantes');
    $items = extractTableRows($ocr['words'], [
        0.03, 0.41, 0.60, 0.79, 0.97
    ], ['descripcion', 'marca', 'modelo', 'inventario'], ['fecha desde', 'firma solicitante', 'laboratorio'], 4, 'materiales y/o equipos');

    $solRows = [];
    foreach ($solicitantes as $cells) {
        $cedula = digitsOnly($cells[0] ?? '');
        $nombre = personLike($cells[1] ?? '');
        if ($cedula === '' && $nombre === '') continue;
        $solRows[] = ['cedula_codigo' => $cedula, 'nombres_apellidos' => $nombre];
    }

    $itemRows = [];
    foreach ($items as $cells) {
        $desc = cleanCell($cells[0] ?? '');
        $rowText = normalizeForSearch(implode(' ', $cells));
        if ($desc === '' || isNonDataTableRow($rowText)) continue;
        $itemRows[] = [
            'descripcion' => $desc,
            'marca' => cleanCell($cells[1] ?? ''),
            'modelo_version' => cleanCell($cells[2] ?? ''),
            'numero_inventario' => cleanCell($cells[3] ?? ''),
        ];
    }

    $dates = allDates($ocr['text']);
    $times = allTimes($ocr['text']);

    return [
        'nombre_laboratorio' => fieldValue($ocr, 'laboratorio', ['fecha', 'estado', 'tipo responsable']),
        'tipo_responsable' => fieldValue($ocr, 'tipo responsable', ['solicitantes', 'solicitante']),
        'fecha_desde' => dateAfterLabel($ocr['text'], 'fecha desde') ?? ($dates[0] ?? null),
        'fecha_hasta' => dateAfterLabel($ocr['text'], 'fecha hasta') ?? ($dates[1] ?? null),
        'firma_solicitante' => '',
        'firma_img' => '',
        'observaciones' => textBetweenLabels($ocr['text'], 'observaciones', ['f-0', 'elaborado', 'generado']),
        'solicitantes' => $solRows ?: [['cedula_codigo' => '', 'nombres_apellidos' => '']],
        'items' => $itemRows ?: [['descripcion' => '', 'marca' => '', 'modelo_version' => '', 'numero_inventario' => '']],
        'entregado_por' => fieldValue($ocr, 'entregado por', ['firma', 'fecha entrega']),
        'firma_entrega' => '',
        'firma_entrega_img' => '',
        'fecha_entrega' => dateAfterLabel($ocr['text'], 'fecha entrega'),
        'hora_entrega' => $times[0] ?? null,
        'devuelto_a' => fieldValue($ocr, 'devuelto a', ['firma', 'fecha devolucion']),
        'firma_devolucion' => '',
        'firma_devolucion_img' => '',
        'fecha_devolucion' => dateAfterLabel($ocr['text'], 'fecha devolucion'),
        'hora_devolucion' => $times[1] ?? ($times[0] ?? null),
    ];
}

function extractTrainingSection(array $ocr, string $startLabel, array $endLabels): array
{
    $records = extractTableRows($ocr['words'], [
        0.03, 0.22, 0.46, 0.60, 0.68, 0.84, 0.97
    ], ['tema', 'subtemas', 'fecha', 'responsable', 'calificacion'], $endLabels, 6, $startLabel);

    $rows = [];
    foreach ($records as $cells) {
        $tema = cleanCell($cells[0] ?? '');
        $subtemas = cleanCell($cells[1] ?? '');
        $fechaHora = firstDateTime($cells[2] ?? '');
        $duracion = numberLike($cells[3] ?? '');
        $responsable = personLike($cells[4] ?? '');
        $calificacion = calificacionValue($cells[5] ?? '');
        if ($tema === '' && $subtemas === '' && $responsable === '') continue;
        $rows[] = [
            'tema' => $tema,
            'subtemas' => $subtemas,
            'fecha_hora' => $fechaHora,
            'duracion_horas' => $duracion,
            'responsable' => $responsable,
            'calificacion' => $calificacion,
        ];
    }
    return $rows;
}

function extractTableRows(array $words, array $bounds, array $headerLabels, array $endLabels, int $columns, ?string $sectionStart = null, array $fallbackStartLabels = []): array
{
    if (!$words) return [];
    $pageWidth = max(array_map(fn($w) => $w['left'] + $w['width'], $words));
    $pageHeight = max(array_map(fn($w) => $w['top'] + $w['height'], $words));
    $startY = 0;

    if ($sectionStart) {
        $startY = findLineY($words, [$sectionStart]) ?? 0;
    } elseif ($fallbackStartLabels) {
        $startY = findLineY($words, $fallbackStartLabels) ?? 0;
    }
    $headerY = findLineY($words, $headerLabels, $startY);
    if ($headerY !== null) {
        $startY = $headerY + max(18, (int)($pageHeight * 0.012));
    } elseif ($sectionStart && $startY > 0) {
        $startY += max(18, (int)($pageHeight * 0.012));
    }
    $endY = findLineY($words, $endLabels, $startY + 5) ?? $pageHeight + 1;

    $candidates = array_values(array_filter($words, fn($w) => $w['top'] >= $startY && $w['top'] < $endY));
    $lines = clusterWordsByRow($candidates);
    $rows = [];

    foreach ($lines as $lineWords) {
        $cells = array_fill(0, $columns, '');
        foreach ($lineWords as $w) {
            $center = ($w['left'] + $w['width'] / 2) / $pageWidth;
            for ($i = 0; $i < $columns; $i++) {
                if ($center >= $bounds[$i] && $center < $bounds[$i + 1]) {
                    $cells[$i] .= ($cells[$i] === '' ? '' : ' ') . $w['text'];
                    break;
                }
            }
        }
        $cells = array_map('cleanCell', $cells);
        $lineText = normalizeForSearch(implode(' ', $cells));
        if ($lineText === '' || containsAny($lineText, array_merge($headerLabels, ['subtotal', 'total'])) || isNonDataTableRow($lineText)) continue;
        $rows[] = $cells;
    }

    return mergeContinuationRows($rows);
}

function clusterWordsByRow(array $words): array
{
    usort($words, fn($a, $b) => [$a['top'], $a['left']] <=> [$b['top'], $b['left']]);
    $rows = [];
    foreach ($words as $w) {
        $placed = false;
        foreach ($rows as &$row) {
            $tops = array_column($row, 'top');
            $avgTop = array_sum($tops) / count($tops);
            if (abs($w['top'] - $avgTop) <= max(10, $w['height'] * 0.75)) {
                $row[] = $w;
                $placed = true;
                break;
            }
        }
        unset($row);
        if (!$placed) $rows[] = [$w];
    }
    foreach ($rows as &$row) {
        usort($row, fn($a, $b) => $a['left'] <=> $b['left']);
    }
    return $rows;
}

function mergeContinuationRows(array $rows): array
{
    $merged = [];
    foreach ($rows as $row) {
        $hasAnchor = firstDate($row[0] ?? '') || digitsOnly($row[0] ?? '') !== '' || cleanCell($row[0] ?? '') !== '';
        if (!$hasAnchor && $merged) {
            $last = array_key_last($merged);
            foreach ($row as $i => $cell) {
                if ($cell !== '') $merged[$last][$i] = trim(($merged[$last][$i] ?? '') . ' ' . $cell);
            }
        } else {
            $merged[] = $row;
        }
    }
    return $merged;
}

function findLineY(array $words, array $labels, int $afterY = 0): ?int
{
    foreach (buildLines($words) as $line) {
        if ($line['top'] < $afterY) continue;
        $haystack = normalizeForSearch($line['text']);
        if (containsAny($haystack, $labels)) return $line['bottom'];
    }
    return null;
}

function fieldValue(array $ocr, string $label, array $stopLabels = []): string
{
    $labelNorm = normalizeForSearch($label);
    $stopNorms = array_map('normalizeForSearch', $stopLabels);

    foreach ($ocr['lines'] as $line) {
        $explicit = explicitFieldValueFromLine($line['text'], $label, $stopLabels);
        if ($explicit !== null) return $explicit;
    }

    foreach ($ocr['lines'] as $line) {
        $lineNorm = normalizeForSearch($line['text']);
        $pos = mb_strpos($lineNorm, $labelNorm);
        if ($pos === false) continue;
        if (isTitleOnlyLabelMatch($lineNorm, $labelNorm)) continue;

        $value = preg_replace('/^.*?' . preg_quote($label, '/') . '\s*:?\s*/iu', '', $line['text']) ?? $line['text'];
        if ($value === $line['text']) {
            $value = preg_replace('/^.*?:\s*/u', '', $line['text']) ?? $line['text'];
        }
        foreach ($stopNorms as $stop) {
            $valueNorm = normalizeForSearch($value);
            $stopPos = mb_strpos($valueNorm, $stop);
            if ($stopPos !== false) {
                $value = mb_substr($value, 0, max(0, $stopPos));
            }
        }
        $value = cleanCell($value);
        $value = preg_replace('/^(laboratorio|nombre|rol|responsable|tipo responsable)\s*:?\s*/iu', '', $value) ?? $value;
        return cleanCell($value);
    }
    return '';
}

function explicitFieldValueFromLine(string $line, string $label, array $stopLabels = []): ?string
{
    $lineNorm = normalizeForSearch($line);
    $labelNorm = normalizeForSearch($label);
    $pos = mb_strpos($lineNorm, $labelNorm);
    if ($pos === false || !str_contains($line, ':')) return null;

    $value = preg_replace('/^.*?\b' . preg_quote($label, '/') . '\s*:\s*/iu', '', $line);
    if ($value === null || $value === $line) {
        $value = preg_replace('/^.*?:\s*/u', '', $line) ?? '';
    }

    $valueNorm = normalizeForSearch($value);
    foreach ($stopLabels as $stop) {
        $stopNorm = normalizeForSearch($stop);
        $stopPos = mb_strpos($valueNorm, $stopNorm);
        if ($stopPos !== false) {
            $value = mb_substr($value, 0, $stopPos);
            break;
        }
    }

    return cleanCell($value);
}

function textBetweenLabels(string $text, string $startLabel, array $endLabels = []): string
{
    $lines = preg_split('/\R/u', $text) ?: [];
    $capturing = false;
    $out = [];
    foreach ($lines as $line) {
        $norm = normalizeForSearch($line);
        if (!$capturing && str_contains($norm, normalizeForSearch($startLabel))) {
            $capturing = true;
            $value = explicitFieldValueFromLine($line, $startLabel, $endLabels);
            if ($value !== null && $value !== '') $out[] = $value;
            continue;
        }
        if ($capturing) {
            if (containsAny($norm, $endLabels)) break;
            $clean = cleanCell($line);
            if ($clean !== '') $out[] = $clean;
        }
    }
    return cleanCell(implode("\n", $out));
}

function isTitleOnlyLabelMatch(string $lineNorm, string $labelNorm): bool
{
    if ($labelNorm !== 'laboratorio') return false;
    return str_contains($lineNorm, 'solicitud de materiales')
        || str_contains($lineNorm, 'control de acceso')
        || str_contains($lineNorm, 'control de asistencia')
        || str_contains($lineNorm, 'plan de induccion')
        || $lineNorm === 'laboratorio';
}

function isNonDataTableRow(string $lineNorm): bool
{
    $bad = [
        'vicerrectoria de investigaciones',
        'direccion de laboratorios',
        'solicitud de materiales',
        'control de acceso',
        'control de asistencia',
        'plan de induccion',
        'laboratorio fecha',
        'solicitantes',
        'materiales y o equipos',
        'firma solicitante',
        'observaciones',
        'elaborado por',
        'generado',
    ];
    return containsAny($lineNorm, $bad);
}

function firstDate(?string $text): ?string
{
    $text = (string)$text;
    if (preg_match('/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/', $text, $m)) {
        return sprintf('%04d-%02d-%02d', $m[1], $m[2], $m[3]);
    }
    if (preg_match('/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/', $text, $m)) {
        return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
    }
    $digitsOnly = preg_replace('/\D+/', '', $text) ?? '';
    if (strlen($digitsOnly) >= 8) {
        $digits = substr($digitsOnly, 0, 8);
        $a = (int)substr($digits, 0, 4);
        if ($a >= 2000 && $a <= 2099) {
            return substr($digits, 0, 4) . '-' . substr($digits, 4, 2) . '-' . substr($digits, 6, 2);
        }
        return substr($digits, 4, 4) . '-' . substr($digits, 2, 2) . '-' . substr($digits, 0, 2);
    }
    return null;
}

function allDates(string $text): array
{
    preg_match_all('/\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}|\d{1,2}[-\/.]\d{1,2}[-\/.]\d{4}/', $text, $matches);
    $dates = [];
    foreach ($matches[0] ?? [] as $m) {
        $d = firstDate($m);
        if ($d && !in_array($d, $dates, true)) $dates[] = $d;
    }
    return $dates;
}

function dateAfterLabel(string $text, string $label): ?string
{
    $normLabel = normalizeForSearch($label);
    foreach (preg_split('/\R/u', $text) ?: [] as $line) {
        $lineNorm = normalizeForSearch($line);
        $pos = mb_strpos($lineNorm, $normLabel);
        if ($pos !== false) {
            $segment = sliceLineAfterNormalizedLabel($line, $label);
            $date = firstDate($segment !== '' ? $segment : $line);
            if ($date) return $date;
        }
    }
    return null;
}

function sliceLineAfterNormalizedLabel(string $line, string $label): string
{
    $pattern = '/\b' . preg_quote($label, '/') . '\s*:\s*/iu';
    if (preg_match($pattern, $line, $m, PREG_OFFSET_CAPTURE)) {
        return cleanCell(substr($line, $m[0][1] + strlen($m[0][0])));
    }

    $labelParts = preg_split('/\s+/u', normalizeForSearch($label)) ?: [];
    $tokens = preg_split('/(\s+)/u', $line, -1, PREG_SPLIT_DELIM_CAPTURE) ?: [];
    $normTokens = array_map('normalizeForSearch', $tokens);
    $labelCount = count(array_filter($labelParts));

    for ($i = 0; $i < count($normTokens); $i++) {
        $chunk = normalizeForSearch(implode(' ', array_slice($normTokens, $i, $labelCount)));
        if ($chunk === normalizeForSearch($label)) {
            return cleanCell(implode('', array_slice($tokens, $i + $labelCount)));
        }
    }
    return '';
}

function firstTime(?string $text): ?string
{
    if (preg_match('/\b([01]?\d|2[0-3])[:. ]([0-5]\d)(?::([0-5]\d))?\b/', (string)$text, $m)) {
        return sprintf('%02d:%02d', $m[1], $m[2]);
    }
    return null;
}

function allTimes(string $text): array
{
    preg_match_all('/\b([01]?\d|2[0-3])[:. ]([0-5]\d)(?::([0-5]\d))?\b/', $text, $matches, PREG_SET_ORDER);
    $times = [];
    foreach ($matches as $m) {
        $times[] = sprintf('%02d:%02d', $m[1], $m[2]);
    }
    return array_values(array_unique($times));
}

function firstDateTime(?string $text): string
{
    $date = firstDate($text);
    $time = firstTime($text);
    if ($date && $time) return $date . 'T' . $time;
    return $date ?? '';
}

function firstEmail(string $text): string
{
    if (preg_match('/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/iu', $text, $m)) return $m[0];
    return '';
}

function tipoPublico(string $text): string
{
    $n = normalizeForSearch($text);
    $map = [
        'estudiante' => 'estudiante',
        'docente' => 'docente',
        'egresado' => 'egresado',
        'servidor publico' => 'servidor_publico',
        'contratista' => 'contratista',
        'externo' => 'externo',
    ];
    foreach ($map as $needle => $value) {
        if (str_contains($n, $needle)) return $value;
    }
    return 'externo';
}

function calificacionValue(string $text): string
{
    if (preg_match('/\b([1-5])\b/', $text, $m)) return $m[1];
    $n = normalizeForSearch($text);
    if (str_contains($n, 'excelente')) return '5';
    if (str_contains($n, 'sobresaliente')) return '4';
    if (str_contains($n, 'bueno')) return '3';
    if (str_contains($n, 'aceptable')) return '2';
    if (str_contains($n, 'deficiente')) return '1';
    return '';
}

function numberLike(string $text): string
{
    if (preg_match('/\d+(?:[.,]\d+)?/', $text, $m)) return str_replace(',', '.', $m[0]);
    return '';
}

function digitsOnly(string $text): string
{
    return preg_replace('/\D+/', '', $text) ?? '';
}

function personLike(string $text): string
{
    $text = cleanCell($text);
    $text = preg_replace('/\b(firma|subtotal|total|fecha|hora)\b/iu', '', $text) ?? $text;
    return cleanCell($text);
}

function cleanCell(?string $value): string
{
    $value = trim((string)$value);
    $value = str_replace(["|", "[", "]", "{", "}", "~"], ' ', $value);
    $value = preg_replace('/\s+/u', ' ', $value) ?? $value;
    $value = preg_replace('/^[\s:;,\-.]+|[\s:;,\-.]+$/u', '', $value) ?? $value;
    return trim($value);
}

function normalizeForSearch(string $value): string
{
    $value = mb_strtolower($value, 'UTF-8');
    $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $value);
    if ($ascii !== false) $value = $ascii;
    $value = preg_replace('/[^a-z0-9]+/u', ' ', $value) ?? $value;
    return trim(preg_replace('/\s+/u', ' ', $value) ?? $value);
}

function containsAny(string $haystack, array $needles): bool
{
    foreach ($needles as $needle) {
        $needle = normalizeForSearch($needle);
        if ($needle !== '' && str_contains($haystack, $needle)) return true;
    }
    return false;
}

function buildWarnings(array $ocr, array $mapped): array
{
    $warnings = [];
    if (!extension_loaded('gd')) {
        $warnings[] = 'PHP no tiene habilitada la extension GD; se omitio el preprocesamiento local de imagen.';
    }
    if (mb_strlen(trim($ocr['text'])) < 30) {
        $warnings[] = 'El texto extraido es muy corto. Revisa iluminacion, enfoque y contraste del documento.';
    }
    if ($ocr['avg_confidence'] > 0 && $ocr['avg_confidence'] < 45) {
        $warnings[] = 'La confianza OCR es baja. Conviene reescanear a 300 DPI, de frente y sin sombras.';
    }
    if (isset($mapped['registros']) && count($mapped['registros']) === 1 && empty(array_filter($mapped['registros'][0]))) {
        $warnings[] = 'No se detectaron filas de tabla con suficiente estructura.';
    }
    return $warnings;
}

function emptyAccessRow(): array
{
    return ['fecha' => null, 'nombre_usuario' => '', 'cargo' => '', 'motivo' => '', 'hora_ingreso' => '', 'hora_salida' => '', 'firma' => '', 'firma_img' => '', 'observaciones' => ''];
}

function emptyAttendanceRow(): array
{
    return ['fecha' => null, 'nombres_apellidos' => '', 'programa_empresa' => '', 'tipo_publico' => 'externo', 'correo' => '', 'firma' => '', 'firma_img' => ''];
}

function emptyTrainingRow(): array
{
    return ['tema' => '', 'subtemas' => '', 'fecha_hora' => '', 'duracion_horas' => '', 'responsable' => '', 'calificacion' => ''];
}
