# Lab Electrónica – Sistema de Gestión
**Universidad del Valle · Dirección de Laboratorios**

Sistema de gestión institucional para el control de acceso, asistencia, entrenamiento y préstamo de equipos del laboratorio de electrónica.

---

## Estructura del proyecto

```
lab-electronica/
├── index.html                        # Punto de entrada HTML (SPA shell)
│
├── css/
│   ├── variables.css                 # Design tokens (colores, tipografía, espaciado)
│   ├── base.css                      # Reset y estilos globales
│   ├── components.css                # Componentes reutilizables (btn, card, badge, modal…)
│   ├── layout.css                    # Estructura: login, sidebar, topbar, main wrapper
│   └── pages.css                     # Estilos específicos de páginas y helpers de grilla
│
├── js/
│   ├── utils.js                      # Funciones de utilidad compartidas
│   ├── state.js                      # Estado centralizado de la aplicación (fuente única de verdad)
│   ├── router.js                     # Enrutador SPA: navigate, showDashboard, logout
│   ├── app.js                        # Bootstrap: inicializa componentes y eventos globales
│   │
│   ├── components/
│   │   ├── icons.js                  # Registro de iconos SVG (Icons.get('nombre'))
│   │   ├── sidebar.js                # Lógica del menú lateral (toggle, active state)
│   │   └── modal.js                  # Modal de crear/editar usuario (open, close, save + validación)
│   │
│   └── pages/
│       ├── dashboard.js              # Página principal con stats, actividad y acciones rápidas
│       ├── entrenamiento.js          # Plan de inducción y entrenamiento con calificaciones
│       ├── control-acceso.js         # Formulario de control de acceso (tabla dinámica)
│       ├── control-asistencia.js     # Formulario de asistencia (tabla con tipo de público)
│       ├── prestamos.js              # Solicitud de materiales y préstamo de equipos
│       ├── formularios.js            # Listado de formularios con filtro y búsqueda
│       ├── usuarios.js               # CRUD de usuarios del sistema
│       └── configuracion.js          # Configuración del sistema
│
├── assets/
│   ├── img/
│   │   └── logo-univalle.png         # Logo institucional (reemplazar con el real)
│   └── icons/                        # Iconos adicionales (favicon, etc.)
│
├── components/                       # Reservado para componentes HTML reutilizables
│                                     # (si se migra a Web Components o similar)
│
└── database/
    ├── schema.sql                    # Script SQL completo con todas las tablas
    └── diagram.md                    # Diagrama ER en Mermaid y ASCII + consultas de ejemplo
```

---

## Cómo usar

### Requisitos
- Cualquier navegador moderno (Chrome 90+, Firefox 88+, Edge 90+, Safari 14+)
- No requiere Node.js, bundler ni servidor para el frontend estático
- Para producción: servidor HTTP (nginx, Apache) + backend con la API REST + MySQL 8+

### Ejecutar en local (desarrollo)

**Opción 1 – Abrir directamente:**
```bash
# Simplemente abre index.html en el navegador
open index.html           # macOS
xdg-open index.html       # Linux
start index.html          # Windows
```

**Opción 2 – Servidor local (recomendado para evitar restricciones CORS):**
```bash
# Con Python
python -m http.server 8080

# Con Node.js
npx serve .

# Con PHP
php -S localhost:8080
```

Luego abre `http://localhost:8080` en el navegador.

### Credenciales de demo
En el estado actual (frontend estático), cualquier email válido y contraseña de 6+ caracteres redirige al dashboard. En producción, conectar con la API de autenticación.

---

## Arquitectura frontend

### Patrón: SPA manual con módulos IIFE

Cada módulo es un IIFE (Immediately Invoked Function Expression) que retorna únicamente su API pública, simulando módulos ES6 sin necesidad de bundler.

```
app.js (bootstrap)
  └─► Router.navigate(page)
        └─► Page{Name}.render()          → genera HTML como string
              └─► innerHTML del #page-content
        └─► postRenderHooks()             → renderTable(), bindFilters(), etc.
```

### Flujo de datos

```
Usuario interactúa
  └─► Handler inline (onclick="Page.method()")
        └─► State.update*(index, key, value)    → muta el estado
              └─► Page.renderTable()             → re-renderiza solo la tabla
```

### Módulos y responsabilidades

| Módulo | Responsabilidad |
|--------|----------------|
| `State` | Única fuente de verdad. Toda la lógica de negocio de datos. |
| `Router` | Gestiona la navegación entre páginas y actualiza el DOM del header. |
| `Sidebar` | Toggle de colapso y marcado del ítem activo. |
| `Modal` | Ciclo de vida del modal de usuarios: abrir, cerrar, validar, guardar. |
| `Utils` | Funciones puras reutilizables: escapeHtml, validaciones, formateo. |
| `Icons` | Registro central de SVGs para evitar duplicación en el HTML. |
| `Page*` | Cada página es un módulo independiente con `render()` y métodos auxiliares. |

---

## Base de datos

Ver [`database/schema.sql`](database/schema.sql) para el script completo y [`database/diagram.md`](database/diagram.md) para el diagrama ER.

### Tablas principales

| Tabla | Descripción |
|-------|-------------|
| `laboratorios` | Catálogo de laboratorios del sistema |
| `usuarios_sistema` | Usuarios operadores de la aplicación |
| `control_acceso_formularios` | Cabecera del formulario de acceso |
| `control_acceso_registros` | Filas de cada formulario de acceso |
| `control_asistencia_formularios` | Cabecera del formulario de asistencia |
| `control_asistencia_registros` | Filas de cada formulario de asistencia |
| `entrenamiento_planes` | Plan de inducción y entrenamiento |
| `entrenamiento_items` | Ítems de inducción y entrenamiento técnico |
| `prestamo_solicitudes` | Solicitud de préstamo de equipos |
| `prestamo_solicitantes` | Solicitantes de cada préstamo |
| `prestamo_items` | Equipos/materiales de cada préstamo |
| `auditoria` | Log de cambios del sistema |
| `configuracion` | Parámetros clave-valor configurables |

### Cargar el esquema
```bash
mysql -u root -p < database/schema.sql
```

---

## Mejoras de seguridad implementadas

- **Escape de HTML en todo el contenido dinámico** mediante `Utils.escapeHtml()` para prevenir XSS
- **Validación en cliente** de formatos de email, longitudes máximas y patrones de username
- **`aria-label`** en todos los botones de acción para accesibilidad
- **`autocomplete`** correcto en campos de login y contraseña
- **`novalidate`** en formularios para controlar la validación manualmente con mensajes en español
- **`minlength`** y **`maxlength`** en todos los inputs

---

## Mejoras pendientes (para integrar con backend)

### Seguridad
- [ ] Autenticación con JWT (access token + refresh token en cookie HttpOnly)
- [ ] CSRF token en formularios POST
- [ ] Rate limiting en el endpoint de login (máx. 5 intentos / 15 min)
- [ ] Contraseñas hasheadas con argon2id (no MD5/SHA1)
- [ ] Headers HTTP de seguridad: `Content-Security-Policy`, `X-Frame-Options`, `HSTS`
- [ ] Sanitización server-side de todos los inputs antes de persistir
- [ ] Roles y permisos validados en el servidor (no solo en el cliente)

### Funcionalidad
- [ ] Exportar formularios a PDF real (usando librería como jsPDF o generación server-side)
- [ ] Persistencia real conectando con API REST
- [ ] Notificaciones por correo (préstamos vencidos, nuevos usuarios)
- [ ] Modo offline con Service Worker y sincronización posterior
- [ ] Paginación de tablas grandes
- [ ] Ordenamiento de columnas en tablas

### Rendimiento
- [ ] Lazy loading de páginas (cargar el JS de cada página solo cuando se navega a ella)
- [ ] Virtualización de filas en tablas con muchos registros
- [ ] Caché de peticiones API con estrategia stale-while-revalidate

### Accesibilidad
- [ ] Navegación completa con teclado (Tab, Enter, Escape ya implementados en modal)
- [ ] Anuncio de cambios de página al screen reader via `aria-live="polite"` (parcialmente implementado)
- [ ] Contraste de colores validado según WCAG 2.1 AA
- [ ] Modo de alto contraste

### Responsive
- [ ] Sidebar como drawer en móvil (parcialmente implementado en CSS)
- [ ] Tablas con scroll horizontal en pantallas pequeñas (implementado con `overflow-x:auto`)
- [ ] Formularios institucionales con vista de impresión optimizada (`@media print`)

---

## Convenciones de código

### CSS
- **BEM modificado**: `.bloque__elemento--modificador`
- Variables CSS en `variables.css`, nunca valores hardcodeados en los demás archivos
- Clases de utilidad solo en `pages.css` y usadas con moderación

### JavaScript
- **IIFE modules**: `const ModuleName = (() => { ... return { publicAPI }; })()`
- **`Utils.escapeHtml()`** obligatorio en todo string dinámico insertado en el DOM
- **State como fuente única de verdad**: nunca modificar datos directamente en el DOM
- Nombres de funciones en camelCase, módulos en PascalCase

### HTML
- Atributos `aria-*` en todos los elementos interactivos
- `role="alert"` en mensajes de error
- `alt` descriptivo en todas las imágenes

---

## Licencia
Uso interno – Universidad del Valle · Dirección de Laboratorios
