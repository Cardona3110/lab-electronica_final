# OCR de formularios fisicos

La opcion `OCR` permite subir una imagen escaneada, fotografiada o un PDF del formulario, extraer texto, revisar el JSON resultante y cargarlo en el formulario editable antes de guardar.

Motor usado: Tesseract OCR local. En Windows instala Tesseract, agrega su carpeta al `PATH` y verifica:

```powershell
tesseract --version
tesseract --list-langs
```

El idioma `spa` debe estar instalado. El endpoint ejecuta Tesseract con `spa+eng`, `--oem 1` y varias paginas de segmentacion (`--psm 6` y `--psm 11`) para escoger la lectura con mejor confianza.

## Flujo implementado

1. Subida de imagen desde la pantalla `OCR`.
2. Si el archivo es PDF, conversion de la primera pagina a PNG a 300 DPI.
3. Procesamiento en `api/formularios/ocr.php`.
4. Preprocesamiento opcional si PHP tiene habilitada la extension `gd`:
   - Escalado de imagen pequena.
   - Conversion a escala de grises.
   - Contraste.
   - Binarizacion.
5. OCR en texto plano y en TSV.
6. Reconstruccion de tablas con coordenadas TSV, no solo con saltos de linea.
7. Mapeo al JSON esperado por cada formulario:
   - Control de acceso.
   - Control de asistencia.
   - Plan de induccion y entrenamiento.
   - Solicitud de prestamo.
8. Revision y edicion del JSON extraido.
9. Carga al formulario editable para guardar y exportar PDF.

## Soporte para PDF

Los PDF escaneados deben renderizarse a imagen antes de enviarlos a Tesseract. El endpoint intenta usar, en este orden:

1. `pdftoppm` de Poppler.
2. Ghostscript (`gswin64c`, `gswin32c` o `gs`).
3. ImageMagick (`magick`).

En Windows se recomienda Poppler. Despues de instalarlo, agrega la carpeta `bin` al `PATH` y verifica:

```powershell
pdftoppm -h
```

Si ningun conversor esta disponible, el endpoint aceptara el PDF pero respondera un error indicando que falta instalar Poppler, Ghostscript o ImageMagick.

## Por que se usa TSV

El texto plano de Tesseract suele mezclar encabezados, celdas y firmas cuando el documento contiene tablas. El endpoint ahora usa la salida TSV de Tesseract, que incluye `left`, `top`, `width`, `height` y `conf` por palabra. Con esas coordenadas reconstruye filas y columnas segun el layout de cada formulario.

## Activar preprocesamiento en XAMPP

La instalacion actual puede funcionar sin `gd`, pero con menor precision en imagenes ruidosas. Para habilitarla:

1. Abre `C:\xampp\php\php.ini`.
2. Busca `;extension=gd`.
3. Cambialo a `extension=gd`.
4. Reinicia Apache desde XAMPP.
5. Verifica:

```powershell
C:\xampp\php\php.exe -m
```

Debe aparecer `gd` en la lista.

## Recomendaciones de captura

- Escanear o exportar a 300 DPI o mas.
- Evitar fotos inclinadas; las tablas deben quedar horizontales.
- Evitar sombras y fondos oscuros.
- Usar PNG o JPG con buena nitidez.
- Para formularios con manuscritos, mantener las firmas en sus celdas y escribir nombres/campos importantes en texto de imprenta.

Si Tesseract no esta instalado, no encuentra `spa`, o el OCR devuelve muy baja confianza, el endpoint responde advertencias claras y no intenta ocultar el problema.
