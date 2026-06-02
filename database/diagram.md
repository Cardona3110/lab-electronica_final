# Diagrama Lógico de Base de Datos
## Sistema de Gestión – Laboratorio de Electrónica

---

## Diagrama ER (Mermaid)

```mermaid
erDiagram

    laboratorios {
        int id PK
        varchar nombre
        varchar codigo UK
        varchar ubicacion
        varchar responsable
        varchar email_contacto
        varchar telefono
        tinyint activo
        datetime created_at
        datetime updated_at
    }

    usuarios_sistema {
        int id PK
        varchar nombre
        varchar username UK
        varchar email UK
        varchar password_hash
        enum rol
        enum estado
        datetime ultimo_acceso
        varchar token_reset
        datetime token_reset_exp
        datetime created_at
        datetime updated_at
    }

    control_acceso_formularios {
        int id PK
        int laboratorio_id FK
        int creado_por FK
        enum estado
        datetime created_at
        datetime updated_at
    }

    control_acceso_registros {
        int id PK
        int formulario_id FK
        date fecha
        varchar nombre_usuario
        varchar cargo
        varchar motivo
        time hora_ingreso
        time hora_salida
        varchar firma
        varchar observaciones
        smallint orden
    }

    control_asistencia_formularios {
        int id PK
        int laboratorio_id FK
        int creado_por FK
        enum estado
        datetime created_at
        datetime updated_at
    }

    control_asistencia_registros {
        int id PK
        int formulario_id FK
        date fecha
        varchar nombres_apellidos
        varchar programa_empresa
        enum tipo_publico
        varchar correo
        varchar firma
        smallint orden
    }

    entrenamiento_planes {
        int id PK
        int laboratorio_id FK
        int creado_por FK
        varchar nombre_persona
        varchar rol_persona
        date fecha_inicio
        date fecha_fin
        decimal total_score
        enum estado
        varchar firmado_por
        datetime created_at
        datetime updated_at
    }

    entrenamiento_items {
        int id PK
        int plan_id FK
        enum seccion
        varchar tema
        text subtemas
        datetime fecha_hora
        decimal duracion_horas
        varchar responsable
        tinyint calificacion
        smallint orden
    }

    prestamo_solicitudes {
        int id PK
        int laboratorio_id FK
        int creado_por FK
        enum tipo_responsable
        date fecha_solicitud
        date fecha_desde
        date fecha_hasta
        varchar firma_solicitante
        text observaciones
        varchar entregado_por
        varchar firma_entrega
        date fecha_entrega
        time hora_entrega
        varchar devuelto_a
        varchar firma_devolucion
        date fecha_devolucion
        time hora_devolucion
        enum estado
        datetime created_at
        datetime updated_at
    }

    prestamo_solicitantes {
        int id PK
        int solicitud_id FK
        varchar cedula_codigo
        varchar nombres_apellidos
        tinyint orden
    }

    prestamo_items {
        int id PK
        int solicitud_id FK
        varchar descripcion
        varchar marca
        varchar modelo_version
        varchar numero_inventario
        smallint orden
    }

    auditoria {
        bigint id PK
        int usuario_id FK
        varchar accion
        varchar tabla
        int registro_id
        json datos_anteriores
        json datos_nuevos
        varchar ip_address
        varchar user_agent
        datetime created_at
    }

    configuracion {
        varchar clave PK
        text valor
        varchar descripcion
        enum tipo
        datetime updated_at
        int actualizado_por FK
    }

    %% Relaciones
    laboratorios                  ||--o{ control_acceso_formularios      : "tiene"
    usuarios_sistema              ||--o{ control_acceso_formularios      : "crea"
    control_acceso_formularios    ||--|{ control_acceso_registros        : "contiene"

    laboratorios                  ||--o{ control_asistencia_formularios  : "tiene"
    usuarios_sistema              ||--o{ control_asistencia_formularios  : "crea"
    control_asistencia_formularios||--|{ control_asistencia_registros    : "contiene"

    laboratorios                  ||--o{ entrenamiento_planes            : "tiene"
    usuarios_sistema              ||--o{ entrenamiento_planes            : "crea"
    entrenamiento_planes          ||--|{ entrenamiento_items             : "contiene"

    laboratorios                  ||--o{ prestamo_solicitudes            : "tiene"
    usuarios_sistema              ||--o{ prestamo_solicitudes            : "registra"
    prestamo_solicitudes          ||--|{ prestamo_solicitantes           : "tiene"
    prestamo_solicitudes          ||--|{ prestamo_items                  : "incluye"

    usuarios_sistema              ||--o{ auditoria                       : "genera"
    usuarios_sistema              ||--o{ configuracion                   : "modifica"
```

---

## Diagrama ASCII simplificado

```
┌─────────────────────┐
│    laboratorios     │
│  PK id              │
│     nombre          │
│     codigo (UK)     │
│     ubicacion       │
│     responsable     │
│     email_contacto  │
│     activo          │
└──────────┬──────────┘
           │ 1
           │ tiene
           │ N
  ┌────────┴─────────────────────────────────────────┐
  │                                                  │
  ▼                                                  ▼
┌──────────────────────────────────┐   ┌─────────────────────────────────────┐
│  control_acceso_formularios      │   │  control_asistencia_formularios     │
│  PK id                           │   │  PK id                              │
│  FK laboratorio_id               │   │  FK laboratorio_id                  │
│  FK creado_por → usuarios_sistema│   │  FK creado_por → usuarios_sistema   │
│     estado                       │   │     estado                          │
└──────────────┬───────────────────┘   └──────────────────┬──────────────────┘
               │ 1                                        │ 1
               │ contiene                                 │ contiene
               │ N                                        │ N
               ▼                                          ▼
┌─────────────────────────────┐         ┌──────────────────────────────────┐
│  control_acceso_registros   │         │  control_asistencia_registros    │
│  PK id                      │         │  PK id                           │
│  FK formulario_id           │         │  FK formulario_id                │
│     fecha                   │         │     fecha                        │
│     nombre_usuario          │         │     nombres_apellidos            │
│     cargo                   │         │     programa_empresa             │
│     motivo                  │         │     tipo_publico (ENUM)          │
│     hora_ingreso            │         │     correo                       │
│     hora_salida             │         │     firma                        │
│     firma                   │         │     orden                        │
│     observaciones           │         └──────────────────────────────────┘
│     orden                   │
└─────────────────────────────┘

┌──────────────────────────────────┐
│     entrenamiento_planes         │
│  PK id                           │
│  FK laboratorio_id               │
│  FK creado_por → usuarios_sistema│
│     nombre_persona               │
│     rol_persona                  │
│     fecha_inicio                 │
│     fecha_fin                    │
│     total_score (GENERATED)      │
│     estado                       │
│     firmado_por                  │
└──────────────┬───────────────────┘
               │ 1
               │ contiene
               │ N
               ▼
┌──────────────────────────────────┐
│      entrenamiento_items         │
│  PK id                           │
│  FK plan_id                      │
│     seccion (induccion | tecnico)│
│     tema                         │
│     subtemas                     │
│     fecha_hora                   │
│     duracion_horas               │
│     responsable                  │
│     calificacion (1–5)           │
│     orden                        │
└──────────────────────────────────┘

┌──────────────────────────────────┐
│      prestamo_solicitudes        │
│  PK id                           │
│  FK laboratorio_id               │
│  FK creado_por → usuarios_sistema│
│     tipo_responsable             │
│     fecha_solicitud              │
│     fecha_desde / fecha_hasta    │
│     firma_solicitante            │
│     observaciones                │
│     entregado_por / firma_entrega│
│     fecha_entrega / hora_entrega │
│     devuelto_a / firma_devolucion│
│     fecha_devolucion             │
│     estado                       │
└───────────┬──────────────────────┘
            │ 1
            ├─────────────── N
            │                ▼
            │   ┌────────────────────────────┐
            │   │  prestamo_solicitantes     │
            │   │  PK id                     │
            │   │  FK solicitud_id           │
            │   │     cedula_codigo          │
            │   │     nombres_apellidos      │
            │   │     orden                  │
            │   └────────────────────────────┘
            │ N
            ▼
┌───────────────────────────────┐
│       prestamo_items          │
│  PK id                        │
│  FK solicitud_id              │
│     descripcion               │
│     marca                     │
│     modelo_version            │
│     numero_inventario         │
│     orden                     │
└───────────────────────────────┘

┌────────────────────────────────┐    ┌──────────────────────────────────┐
│      usuarios_sistema          │    │          auditoria               │
│  PK id                         │    │  PK id (BIGINT)                  │
│     nombre                     │    │  FK usuario_id                   │
│     username (UK)              │◄───│     accion                       │
│     email (UK)                 │    │     tabla                        │
│     password_hash              │    │     registro_id                  │
│     rol (ENUM)                 │    │     datos_anteriores (JSON)      │
│     estado (ENUM)              │    │     datos_nuevos (JSON)          │
│     ultimo_acceso              │    │     ip_address                   │
│     token_reset                │    │     created_at                   │
└────────────────────────────────┘    └──────────────────────────────────┘

┌─────────────────────────────────┐
│         configuracion           │
│  PK clave (VARCHAR)             │
│     valor (TEXT)                │
│     descripcion                 │
│     tipo (ENUM)                 │
│  FK actualizado_por             │
│     updated_at                  │
└─────────────────────────────────┘
```

---

## Descripción de tablas y datos almacenados

### `laboratorios`
Catálogo maestro de laboratorios. Todas las demás entidades referencian esta tabla para saber a qué laboratorio pertenece un formulario.

### `usuarios_sistema`
Usuarios que operan la aplicación web (admin, coordinadores, asistentes, auxiliares). **No** son los visitantes del laboratorio. Las contraseñas se almacenan como hash bcrypt/argon2, nunca en texto plano. Incluye campos para recuperación de contraseña con token temporal.

### `control_acceso_formularios` + `control_acceso_registros`
Un formulario agrupa múltiples registros de acceso. Cada registro captura quién entró, cuándo, por qué motivo, hora de ingreso y salida, y firma. Un constraint CHECK garantiza que la hora de salida no sea anterior a la de ingreso.

### `control_asistencia_formularios` + `control_asistencia_registros`
Un formulario agrupa la lista de asistentes a una inducción. Cada registro almacena el tipo de público como ENUM (estudiante, docente, egresado, servidor_publico, contratista, externo) en lugar de columnas booleanas separadas, lo que simplifica las consultas y garantiza exclusividad mutua a nivel de base de datos.

### `entrenamiento_planes` + `entrenamiento_items`
Un plan de entrenamiento tiene dos secciones (inducción y entrenamiento técnico) diferenciadas por el campo `seccion`. La columna `total_score` es un campo generado (GENERATED ALWAYS AS) que suma automáticamente las calificaciones de los items, eliminando la necesidad de calcularlo en la aplicación. Las calificaciones se restringen a 1–5 con CHECK constraint.

### `prestamo_solicitudes` + `prestamo_solicitantes` + `prestamo_items`
Una solicitud puede tener múltiples solicitantes (grupos de trabajo) y múltiples equipos/materiales. El ciclo de vida del préstamo se maneja con el campo `estado`: Pendiente → Aprobado → Activo → Devuelto. Los campos de entrega y devolución capturan quién físicamente entregó y recibió los equipos con fecha, hora y firma.

### `auditoria`
Log inmutable de todas las acciones relevantes del sistema. Almacena snapshots JSON del estado anterior y posterior del registro modificado. Útil para cumplimiento normativo y resolución de disputas.

### `configuracion`
Tabla clave–valor para parámetros del sistema configurables desde la UI sin requerir un deploy. El campo `tipo` permite deserializar correctamente el valor (texto, número, boolean, JSON).

---

## Consultas de ejemplo

```sql
-- Formularios de control de acceso del último mes
SELECT
    caf.id,
    l.nombre AS laboratorio,
    u.nombre AS creado_por,
    COUNT(car.id) AS total_registros,
    caf.created_at
FROM control_acceso_formularios caf
JOIN laboratorios l ON l.id = caf.laboratorio_id
JOIN usuarios_sistema u ON u.id = caf.creado_por
LEFT JOIN control_acceso_registros car ON car.formulario_id = caf.id
WHERE caf.created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
GROUP BY caf.id
ORDER BY caf.created_at DESC;

-- Planes de entrenamiento con porcentaje de aprobación
SELECT
    ep.id,
    ep.nombre_persona,
    ep.rol_persona,
    l.nombre AS laboratorio,
    ep.total_score,
    COUNT(ei.id) * 5 AS max_score,
    ROUND((ep.total_score / NULLIF(COUNT(ei.id) * 5, 0)) * 100, 1) AS porcentaje,
    CASE
        WHEN ROUND((ep.total_score / NULLIF(COUNT(ei.id) * 5, 0)) * 100, 1) >= 80 THEN 'Aprobado'
        WHEN ROUND((ep.total_score / NULLIF(COUNT(ei.id) * 5, 0)) * 100, 1) >= 40 THEN 'Requiere capacitación'
        ELSE 'Requiere supervisión'
    END AS resultado
FROM entrenamiento_planes ep
JOIN laboratorios l ON l.id = ep.laboratorio_id
LEFT JOIN entrenamiento_items ei ON ei.plan_id = ep.id
GROUP BY ep.id;

-- Préstamos activos próximos a vencer (en los próximos 3 días)
SELECT
    ps.id,
    ps.fecha_hasta,
    DATEDIFF(ps.fecha_hasta, CURRENT_DATE) AS dias_restantes,
    l.nombre AS laboratorio,
    GROUP_CONCAT(pso.nombres_apellidos SEPARATOR ', ') AS solicitantes,
    COUNT(pi.id) AS num_equipos
FROM prestamo_solicitudes ps
JOIN laboratorios l ON l.id = ps.laboratorio_id
LEFT JOIN prestamo_solicitantes pso ON pso.solicitud_id = ps.id
LEFT JOIN prestamo_items pi ON pi.solicitud_id = ps.id
WHERE ps.estado = 'Activo'
  AND ps.fecha_hasta BETWEEN CURRENT_DATE AND DATE_ADD(CURRENT_DATE, INTERVAL 3 DAY)
GROUP BY ps.id
ORDER BY dias_restantes ASC;

-- Estadísticas de asistencia por tipo de público
SELECT
    tipo_publico,
    COUNT(*) AS total_asistentes,
    COUNT(DISTINCT formulario_id) AS total_inducciones
FROM control_asistencia_registros
GROUP BY tipo_publico
ORDER BY total_asistentes DESC;
```
