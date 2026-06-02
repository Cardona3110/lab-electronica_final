<?php
/**
 * Conexión a la base de datos con PDO
 * Patrón Singleton para reutilizar la conexión
 */

class Database
{
    // ── Ajusta estos valores según tu XAMPP ──
    private const HOST    = 'localhost';
    private const PORT    = '3306';
    private const DBNAME  = 'lab_electronica';
    private const USER    = 'root';
    private const PASS    = '';          // XAMPP por defecto no tiene contraseña
    private const CHARSET = 'utf8mb4';

    private static ?PDO $instance = null;

    /**
     * Retorna la instancia única de PDO
     */
    public static function get(): PDO
    {
        if (self::$instance === null) {
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=%s',
                self::HOST,
                self::PORT,
                self::DBNAME,
                self::CHARSET
            );

            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            ];

            try {
                self::$instance = new PDO($dsn, self::USER, self::PASS, $options);
            } catch (PDOException $e) {
                // En producción: loguear el error real, mostrar mensaje genérico
                http_response_code(500);
                header('Content-Type: application/json');
                echo json_encode([
                    'success' => false,
                    'error'   => 'Error de conexión a la base de datos.',
                    'detail'  => $e->getMessage(), // quitar en producción
                ]);
                exit;
            }
        }

        return self::$instance;
    }

    // Prevenir clonación e instanciación directa
    private function __construct() {}
    private function __clone()     {}
}
