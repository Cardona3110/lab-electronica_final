-- ══════════════════════════════════════════════════════════════════
--  BASE DE DATOS – Sistema de Gestión Laboratorio de Electrónica
--  Universidad del Valle – Dirección de Laboratorios
--  Motor: MySQL 8+ / MariaDB 10.6+
-- ══════════════════════════════════════════════════════════════════

SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS lab_electronica
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE lab_electronica;


-- ──────────────────────────────────────────────────────────────────
--  1. CONTROL DE ACCESO
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS control_acceso (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_laboratorio  VARCHAR(200)  NOT NULL,
    estado              ENUM('Guardado','Exportado') NOT NULL DEFAULT 'Guardado',
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_ca_lab (nombre_laboratorio(50))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS control_acceso_registros (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    formulario_id   INT UNSIGNED  NOT NULL,
    fecha           DATE,
    nombre_usuario  VARCHAR(150)  NOT NULL,
    cargo           VARCHAR(200),
    motivo          VARCHAR(300),
    hora_ingreso    TIME,
    hora_salida     TIME,
    firma           VARCHAR(150),
    firma_img       MEDIUMTEXT,          -- Base64 de imagen/PDF de firma
    observaciones   VARCHAR(500),
    orden           SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    CONSTRAINT fk_ca_reg FOREIGN KEY (formulario_id)
        REFERENCES control_acceso(id) ON DELETE CASCADE,
    INDEX idx_ca_reg_form (formulario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ──────────────────────────────────────────────────────────────────
--  2. CONTROL DE ASISTENCIA
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS control_asistencia (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_laboratorio  VARCHAR(200) NOT NULL,
    estado              ENUM('Guardado','Exportado') NOT NULL DEFAULT 'Guardado',
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_asis_lab (nombre_laboratorio(50))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS control_asistencia_registros (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    formulario_id       INT UNSIGNED  NOT NULL,
    fecha               DATE,
    nombres_apellidos   VARCHAR(200) NOT NULL,
    programa_empresa    VARCHAR(200),
    tipo_publico        ENUM('estudiante','docente','egresado','servidor_publico','contratista','externo') NOT NULL,
    correo              VARCHAR(254),
    firma               VARCHAR(150),
    firma_img           MEDIUMTEXT,      -- Base64 de imagen/PDF de firma
    orden               SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    CONSTRAINT fk_asis_reg FOREIGN KEY (formulario_id)
        REFERENCES control_asistencia(id) ON DELETE CASCADE,
    INDEX idx_asis_reg_form (formulario_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ──────────────────────────────────────────────────────────────────
--  3. PLAN DE ENTRENAMIENTO
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS entrenamiento_planes (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_laboratorio  VARCHAR(200) NOT NULL,
    nombre_persona      VARCHAR(150) NOT NULL,
    rol_persona         VARCHAR(100),
    fecha_inicio        DATE,
    fecha_fin           DATE,
    firmado_por         VARCHAR(150),
    firma_img           MEDIUMTEXT,      -- Base64 de imagen/PDF de firma
    estado              ENUM('Guardado','Completado','Aprobado') NOT NULL DEFAULT 'Guardado',
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_et_lab (nombre_laboratorio(50))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS entrenamiento_items (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plan_id         INT UNSIGNED  NOT NULL,
    seccion         ENUM('induccion','entrenamiento_tecnico') NOT NULL,
    tema            VARCHAR(200)  NOT NULL,
    subtemas        TEXT,
    fecha_hora      DATETIME,
    duracion_horas  DECIMAL(4,1),
    responsable     VARCHAR(150),
    calificacion    TINYINT CHECK (calificacion IS NULL OR calificacion BETWEEN 1 AND 5),
    orden           SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    CONSTRAINT fk_et_items FOREIGN KEY (plan_id)
        REFERENCES entrenamiento_planes(id) ON DELETE CASCADE,
    INDEX idx_et_items_plan (plan_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ──────────────────────────────────────────────────────────────────
--  4. SOLICITUD DE PRÉSTAMO
-- ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS prestamo_solicitudes (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_laboratorio  VARCHAR(200) NOT NULL,
    tipo_responsable    ENUM('Profesor','Estudiante','Empleado'),
    fecha_solicitud     DATE         NOT NULL DEFAULT (CURRENT_DATE),
    fecha_desde         DATE,
    fecha_hasta         DATE,
    firma_solicitante   VARCHAR(150),
    firma_img           MEDIUMTEXT,      -- Base64 de imagen/PDF de firma
    observaciones       TEXT,
    entregado_por       VARCHAR(150),
    firma_entrega       VARCHAR(150),
    firma_entrega_img   MEDIUMTEXT,
    fecha_entrega       DATE,
    hora_entrega        TIME,
    devuelto_a          VARCHAR(150),
    firma_devolucion    VARCHAR(150),
    firma_devolucion_img MEDIUMTEXT,
    fecha_devolucion    DATE,
    hora_devolucion     TIME,
    estado              ENUM('Pendiente','Aprobado','Activo','Devuelto','Vencido','Rechazado') NOT NULL DEFAULT 'Pendiente',
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_pr_lab    (nombre_laboratorio(50)),
    INDEX idx_pr_estado (estado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS prestamo_solicitantes (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    solicitud_id        INT UNSIGNED  NOT NULL,
    cedula_codigo       VARCHAR(20),
    nombres_apellidos   VARCHAR(200)  NOT NULL,
    orden               TINYINT UNSIGNED NOT NULL DEFAULT 1,
    CONSTRAINT fk_pr_solic FOREIGN KEY (solicitud_id)
        REFERENCES prestamo_solicitudes(id) ON DELETE CASCADE,
    INDEX idx_pr_solic_sol (solicitud_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS prestamo_items (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    solicitud_id        INT UNSIGNED  NOT NULL,
    descripcion         VARCHAR(300)  NOT NULL,
    marca               VARCHAR(100),
    modelo_version      VARCHAR(100),
    numero_inventario   VARCHAR(50),
    orden               SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    CONSTRAINT fk_pr_items FOREIGN KEY (solicitud_id)
        REFERENCES prestamo_solicitudes(id) ON DELETE CASCADE,
    INDEX idx_pr_items_sol (solicitud_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


SET FOREIGN_KEY_CHECKS = 1;


-- ──────────────────────────────────────────────────────────────────
--  MIGRACIÓN: Agregar columna firma_img a las tablas de registros
--  Ejecutar si ya tienes la BD creada anteriormente
-- ──────────────────────────────────────────────────────────────────

ALTER TABLE control_acceso_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT COMMENT 'Base64 de imagen de firma (PNG/JPG/PDF)';

ALTER TABLE control_asistencia_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT COMMENT 'Base64 de imagen de firma';

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT COMMENT 'Base64 de imagen de firma del solicitante';

ALTER TABLE entrenamiento_planes
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT COMMENT 'Base64 de imagen de firma del responsable';


-- ──────────────────────────────────────────────────────────────────
--  MIGRACIÓN: Agregar columna firma_img a las tablas con firmas
--  Ejecutar si ya tienes la base de datos creada previamente
-- ──────────────────────────────────────────────────────────────────

ALTER TABLE control_acceso_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma;

ALTER TABLE control_asistencia_registros
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma;

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_img MEDIUMTEXT AFTER firma_solicitante;

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_entrega_img MEDIUMTEXT AFTER firma_entrega;

ALTER TABLE prestamo_solicitudes
    ADD COLUMN IF NOT EXISTS firma_devolucion_img MEDIUMTEXT AFTER firma_devolucion;
