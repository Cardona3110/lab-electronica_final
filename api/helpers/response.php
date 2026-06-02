<?php
/**
 * Helpers para respuestas JSON estandarizadas
 * Todos los endpoints de la API usan estas funciones
 */

/**
 * Configura los headers CORS y JSON para cada request
 * Llamar al inicio de cada endpoint
 */
function initApi(): void
{
    // Permitir peticiones desde el frontend (mismo origen en XAMPP)
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');

    // Preflight OPTIONS
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/**
 * Respuesta de éxito
 *
 * @param mixed  $data    Datos a retornar
 * @param string $message Mensaje descriptivo
 * @param int    $code    HTTP status code
 */
function respondOk(mixed $data = null, string $message = 'OK', int $code = 200): never
{
    http_response_code($code);
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Respuesta de error
 *
 * @param string $message Mensaje de error legible
 * @param int    $code    HTTP status code
 * @param array  $errors  Errores de validación campo a campo
 */
function respondError(string $message, int $code = 400, array $errors = []): never
{
    http_response_code($code);
    $body = [
        'success' => false,
        'error'   => $message,
    ];
    if (!empty($errors)) {
        $body['errors'] = $errors;
    }
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Lee y decodifica el body JSON del request
 * Termina con error 400 si el body es inválido
 */
function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if (empty($raw)) {
        respondError('El cuerpo de la solicitud está vacío.', 400);
    }

    $data = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        respondError('JSON inválido: ' . json_last_error_msg(), 400);
    }

    return $data;
}

/**
 * Verifica que el método HTTP sea el esperado
 */
function requireMethod(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== strtoupper($method)) {
        respondError("Método no permitido. Se esperaba: {$method}.", 405);
    }
}

/**
 * Sanitiza un string: trim + strip_tags
 */
function sanitizeString(?string $value): string
{
    return trim(strip_tags((string) ($value ?? '')));
}

/**
 * Valida que un valor sea una fecha válida en formato YYYY-MM-DD
 */
function isValidDate(?string $value): bool
{
    if (empty($value)) return false;
    $d = DateTime::createFromFormat('Y-m-d', $value);
    return $d && $d->format('Y-m-d') === $value;
}

/**
 * Valida que un valor sea una hora válida en formato HH:MM
 */
function isValidTime(?string $value): bool
{
    if (empty($value)) return true; // hora es opcional en la mayoría de campos
    return (bool) preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $value);
}

/**
 * Valida que un email tenga formato válido
 */
function isValidEmail(?string $value): bool
{
    if (empty($value)) return true; // email es opcional en asistencia
    return (bool) filter_var($value, FILTER_VALIDATE_EMAIL);
}
