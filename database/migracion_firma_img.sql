-- ══════════════════════════════════════════════════════════════════
--  MIGRACIÓN – Agregar soporte de imagen de firma
--  Ejecutar en phpMyAdmin si ya tienes la base de datos lab_electronica
--  creada con el schema anterior
-- ══════════════════════════════════════════════════════════════════

USE lab_electronica;

-- Firma en registros de control de acceso
ALTER TABLE control_acceso_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma;

-- Firma en registros de control de asistencia
ALTER TABLE control_asistencia_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma;

-- Firma imagen del solicitante en préstamos
ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma_solicitante;

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_entrega_img MEDIUMTEXT AFTER firma_entrega;

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_devolucion_img MEDIUMTEXT AFTER firma_devolucion;
