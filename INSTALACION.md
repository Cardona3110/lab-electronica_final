# Guía de Instalación en XAMPP
## Sistema de Gestión – Laboratorio de Electrónica

---

## Requisitos

| Software | Versión mínima | Dónde conseguirlo |
|----------|---------------|-------------------|
| XAMPP    | 8.0+          | apachefriends.org |
| Composer | 2.x           | getcomposer.org   |
| Navegador| Chrome 90+ / Firefox 88+ / Edge 90+ | — |

---

## Paso 1 – Instalar XAMPP

1. Descarga XAMPP desde **https://www.apachefriends.org**
2. Instálalo con las opciones por defecto (Apache + MySQL son suficientes)
3. Abre el **XAMPP Control Panel**
4. Haz clic en **Start** para **Apache** y para **MySQL**
5. Verifica que ambos muestren fondo verde

---

## Paso 2 – Copiar el proyecto

1. Copia la carpeta `lab-electronica/` completa dentro de:
   ```
   Windows:  C:\xampp\htdocs\lab-electronica\
   macOS:    /Applications/XAMPP/htdocs/lab-electronica/
   Linux:    /opt/lampp/htdocs/lab-electronica/
   ```

2. La estructura final debe quedar así:
   ```
   htdocs/
   └── lab-electronica/
       ├── index.html
       ├── css/
       ├── js/
       ├── api/
       ├── assets/
       ├── database/
       ├── composer.json
       └── INSTALACION.md
   ```

---

## Paso 3 – Crear la base de datos

1. Abre tu navegador y ve a: **http://localhost/phpmyadmin**
2. En el panel izquierdo haz clic en **Nueva** (o "New")
3. Escribe el nombre: `lab_electronica`
4. Collation: `utf8mb4_unicode_ci`
5. Haz clic en **Crear**
6. Con la base de datos `lab_electronica` seleccionada, haz clic en la pestaña **Importar**
7. Haz clic en **Seleccionar archivo** y elige: `lab-electronica/database/schema.sql`
8. Desplázate al fondo y haz clic en **Importar**
9. Debe aparecer un mensaje verde: "Importación realizada correctamente"

---

## Paso 4 – Verificar la conexión (opcional)

Abre `api/config/database.php` y confirma que los valores coincidan con tu XAMPP:

```php
private const HOST   = 'localhost';   // siempre localhost en XAMPP
private const PORT   = '3306';        // puerto por defecto MySQL
private const DBNAME = 'lab_electronica'; // nombre que creaste en el paso 3
private const USER   = 'root';        // usuario por defecto en XAMPP
private const PASS   = '';            // XAMPP no tiene contraseña por defecto
```

> **Si cambiaste la contraseña de MySQL en XAMPP**, actualiza `PASS` con tu contraseña.

---

## Paso 5 – Instalar TCPDF (para exportar PDF)

Este paso es necesario para que el botón **"Exportar PDF"** funcione.

1. Descarga Composer desde **https://getcomposer.org/download/**
2. Instálalo siguiendo las instrucciones del sitio
3. Abre una terminal (CMD en Windows, Terminal en Mac/Linux)
4. Navega hasta la carpeta del proyecto:
   ```bash
   # Windows
   cd C:\xampp\htdocs\lab-electronica

   # macOS / Linux
   cd /Applications/XAMPP/htdocs/lab-electronica
   ```
5. Ejecuta:
   ```bash
   composer install
   ```
6. Espera a que termine. Se creará la carpeta `vendor/` con TCPDF adentro.

> **Sin TCPDF:** El botón "Exportar PDF" mostrará una página HTML imprimible como alternativa. La app funciona completa para guardar formularios sin este paso.

---

## Paso 6 – Abrir la aplicación

Abre tu navegador y ve a:

```
http://localhost/lab-electronica/
```

Verás la pantalla de login. Ingresa cualquier email válido y contraseña de 6+ caracteres para entrar al dashboard (autenticación de demo).

---

## Paso 7 – Agregar el logo (opcional)

Reemplaza el archivo placeholder con el logo real de la Universidad del Valle:

```
lab-electronica/assets/img/logo-univalle.png
```

El logo debe ser formato PNG, fondo blanco o transparente, ancho mínimo recomendado: 300px.

---

## Verificación rápida

Abre estas URLs para confirmar que la API responde correctamente:

| URL | Qué verifica |
|-----|-------------|
| `http://localhost/lab-electronica/api/formularios/laboratorios.php` | Conexión a BD y listado de laboratorios |
| `http://localhost/lab-electronica/api/formularios/control_acceso.php` | Endpoint de control de acceso |
| `http://localhost/lab-electronica/api/formularios/usuarios.php` | Endpoint de usuarios |

Cada URL debe retornar un JSON con `"success": true`.

---

## Solución de problemas frecuentes

### "No se pudo conectar con el servidor"
- Verifica que Apache y MySQL estén **Started** (verde) en XAMPP Control Panel
- Confirma que la URL sea `http://localhost/lab-electronica/` (no `file://`)

### "Error de conexión a la base de datos"
- Abre `api/config/database.php` y verifica HOST, USER, PASS y DBNAME
- Asegúrate de haber ejecutado el `schema.sql` en phpMyAdmin

### El PDF dice "Librería no instalada"
- Ejecuta `composer install` en la carpeta del proyecto
- Si Composer no está disponible, usa el botón **Imprimir** del navegador como alternativa

### La página no carga (404)
- Confirma que la carpeta se llama exactamente `lab-electronica` dentro de `htdocs/`
- Asegúrate que Apache esté corriendo

### phpMyAdmin no abre
- Ve a `http://localhost/phpmyadmin` (no `https://`)
- Si Apache no corre en el puerto 80, intenta `http://localhost:8080/phpmyadmin`

---

## Estructura de URLs de la API

```
GET    /api/formularios/laboratorios.php              → lista laboratorios
GET    /api/formularios/control_acceso.php            → lista formularios de acceso
GET    /api/formularios/control_acceso.php?id=N       → detalle de un formulario
POST   /api/formularios/control_acceso.php            → guardar formulario
DELETE /api/formularios/control_acceso.php?id=N       → eliminar formulario

GET    /api/formularios/control_asistencia.php        → lista formularios asistencia
POST   /api/formularios/control_asistencia.php        → guardar formulario asistencia

GET    /api/formularios/entrenamiento.php             → lista planes
POST   /api/formularios/entrenamiento.php             → guardar plan

GET    /api/formularios/prestamos.php                 → lista solicitudes
POST   /api/formularios/prestamos.php                 → crear solicitud
PUT    /api/formularios/prestamos.php?id=N            → actualizar estado / devolución

GET    /api/formularios/usuarios.php                  → lista usuarios
POST   /api/formularios/usuarios.php                  → crear usuario
PUT    /api/formularios/usuarios.php?id=N             → actualizar usuario
DELETE /api/formularios/usuarios.php?id=N             → desactivar usuario

GET    /api/formularios/pdf.php?tipo=T&id=N           → exportar PDF
```

---

## Notas de seguridad para producción

- Cambia la contraseña de MySQL (no dejar vacía en servidores públicos)
- Activa HTTPS (SSL) en Apache
- Implementa autenticación real con JWT o sesiones PHP seguras
- Elimina las credenciales de conexión del código fuente y usa variables de entorno
- El campo `detail` en los errores de `database.php` debe eliminarse en producción

---

*Universidad del Valle · Dirección de Laboratorios · Sistema de Gestión Lab Electrónica*
