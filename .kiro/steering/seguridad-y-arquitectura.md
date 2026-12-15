---
inclusion: always
---
# Seguridad del Núcleo y Arquitectura (KiroDonaciones)

## Seguridad obligatoria en el núcleo
- **Anti SQL Injection (SQLite):** Todas las consultas e inserciones en SQLite deben usar sentencias parametrizadas (?). Prohibido concatenar variables del usuario en cadenas SQL.
- **Anti-XSS y validación estricta:** Prohibido usar dangerouslySetInnerHTML, innerHTML o eval(). Validar formato de NIF/CIF sintético, fechas válidas e importes numéricos estrictamente positivos (> 0).
- **Integridad fiscal (art. 24 Ley 49/2002):** Bloquear la emisión del certificado si falta algún dato obligatorio del donante, de la donación o si la entidad no consta acogida al régimen fiscal especial de la Ley 49/2002. Incluir un código de integridad único (SHA-256 mediante Web Crypto API) en cada certificado emitido.
- **Cero secretos:** Prohibido incluir API keys, contraseñas en claro o credenciales de AWS en el código o en el repositorio.
- **Despliegue AWS S3 seguro:** El frontend se compila a estáticos (dist/index.html) y se publica en S3 con permiso de solo lectura (s3:GetObject) sin credenciales en cliente.

## Arquitectura y convenciones
- Idioma español en toda la interfaz, comentarios, documentación y tests.
- Estructura modular en src/: 	ypes/, services/ (SQLite, cálculos IRPF, Modelo 182, hash SHA-256), components/ y scripts/.
