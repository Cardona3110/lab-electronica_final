# OCR de formularios fisicos

La opcion `OCR` permite subir una imagen escaneada o fotografiada del formulario, extraer texto, revisar el JSON resultante y cargarlo en el formulario editable antes de guardar.

Motor recomendado: Tesseract OCR para instalacion local sin costo por uso. En Windows instala Tesseract, agrega su carpeta al `PATH` y verifica:

```powershell
tesseract --version
```

Para mejores resultados usa imagenes PNG/JPG nitidas, bien iluminadas, sin sombras y tomadas de frente. Si el documento viene como PDF escaneado, conviertelo primero a imagen.

Flujo implementado:

1. Subida de imagen desde la pantalla `OCR`.
2. Procesamiento en `api/formularios/ocr.php`.
3. Mapeo inicial al tipo de formulario seleccionado.
4. Revision y edicion del JSON extraido.
5. Carga al formulario editable para guardar y exportar PDF.

Si Tesseract no esta instalado, el endpoint responde un error claro y no intenta guardar datos incompletos.
