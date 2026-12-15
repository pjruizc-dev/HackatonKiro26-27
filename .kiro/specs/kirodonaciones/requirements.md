# Requirements Document

## Introduction

KiroDonaciones es una aplicación web en español para que una ONG gestione donaciones económicas y emita certificados fiscales conformes al artículo 24 de la Ley 49/2002. Funciona íntegramente en el navegador (sin backend), usa SQLite mediante `sql.js` con datos 100 % sintéticos y se compila a archivos estáticos para publicarse en AWS S3 (Static Website Hosting). Sigue las reglas de `.kiro/steering/` (seguridad y arquitectura, accesibilidad y responsive, RGPD y datos).

Alcance asumido: el mensaje original quedó cortado en la tarea 5 de la Fase 1. Las funciones posteriores (certificados, cálculos IRPF/IS, Modelo 182, accesibilidad, textos legales, despliegue) se han completado a partir de las reglas de steering y de la descripción del stack.

## Glossary

- **KiroDonaciones**: aplicación web completa descrita en este documento.
- **Interfaz**: capa React de KiroDonaciones que muestra pantallas y formularios.
- **Servicio_BD**: módulo `src/services/db.ts` que gestiona la base SQLite en el navegador con `sql.js`.
- **Validador**: módulo que valida NIF/CIF sintético, fechas e importes.
- **Servicio_Hash**: módulo que calcula SHA-256 con Web Crypto API.
- **Generador_Certificado**: módulo que comprueba requisitos del art. 24 y emite el certificado en PDF con jsPDF.
- **Calculadora_Fiscal**: módulo que calcula la deducción de IRPF o del Impuesto sobre Sociedades y detecta la recurrencia.
- **Generador_Modelo182**: módulo que prepara el borrador anual del Modelo 182.
- **Script_Generador_SQLite**: script `src/scripts/generar-sqlite.mjs`.
- **Servidor_MCP**: script `src/scripts/mcp-sqlite-server.mjs`, servidor MCP local de solo lectura.
- **Script_Despliegue**: script `src/scripts/deploy-s3.ps1`.
- **Entidad**: la ONG ficticia que emite los certificados.
- **Donante**: persona física o jurídica sintética que realiza donaciones.
- **Donación**: aportación dineraria de un Donante a la Entidad.
- **Certificado**: documento PDF que acredita una Donación según el art. 24 de la Ley 49/2002.
- **Código_Integridad**: huella SHA-256 hexadecimal de 64 caracteres incluida en cada Certificado.
- **NIF_Enmascarado**: NIF con todos los caracteres ocultos salvo los últimos cuatro (por ejemplo `*****678A`).
- **Versión_Privacidad**: versión del texto informativo de protección de datos aceptado (valor inicial `v1.0`).
- **Recurrencia_Fiscal**: situación en que un Donante dona a la misma Entidad en los dos ejercicios inmediatamente anteriores al ejercicio considerado un importe igual o superior en cada uno al del ejercicio previo, y en el ejercicio considerado un importe igual o superior al del ejercicio anterior (tres ejercicios consecutivos contando el actual, según la Ley 49/2002 modificada por el RDL 6/2023).
- **Régimen_Ley_49_2002**: marca que indica que la Entidad está acogida al régimen fiscal especial de la Ley 49/2002.

## Requirements

### Requirement 1: Entorno de desarrollo y compilación estática

**User Story:** Como desarrollador de la ONG, quiero ejecutar la aplicación en local y compilarla a estáticos, para desplegarla en S3 sin backend.

#### Acceptance Criteria

1. THE KiroDonaciones SHALL usar React, TypeScript, Vite, Tailwind CSS, lucide-react y jsPDF como stack del frontend.
2. WHEN el desarrollador ejecuta el servidor de desarrollo de Vite, THE KiroDonaciones SHALL servirse en `localhost`.
3. WHEN el desarrollador ejecuta la compilación de producción, THE KiroDonaciones SHALL generar `dist/index.html` y sus recursos estáticos sin dependencia de un backend.
4. THE KiroDonaciones SHALL declarar `lang="es"` en el elemento `<html>` de `index.html`.
5. THE KiroDonaciones SHALL organizar el código fuente en `src/types/`, `src/services/`, `src/components/` y `src/scripts/`.
6. THE KiroDonaciones SHALL mantener en español la interfaz, los comentarios, la documentación y los tests.
7. THE KiroDonaciones SHALL excluir de código y repositorio cualquier API key, contraseña en claro o credencial de AWS.

### Requirement 2: Datos sintéticos

**User Story:** Como responsable de privacidad, quiero que todos los datos de ejemplo sean sintéticos, para no exponer datos personales reales.

#### Acceptance Criteria

1. THE KiroDonaciones SHALL incluir el archivo `data/datos-sinteticos.json` con una Entidad ficticia, seis Donantes y Donaciones.
2. THE KiroDonaciones SHALL incluir en `data/datos-sinteticos.json` Donaciones fechadas en 2024, 2025 y 2026.
3. THE KiroDonaciones SHALL incluir al menos un Donante con Donaciones en los tres ejercicios que cumpla la Recurrencia_Fiscal y al menos un Donante que no la cumpla.
4. THE KiroDonaciones SHALL incluir al menos una persona física y una persona jurídica entre los Donantes sintéticos.
5. THE KiroDonaciones SHALL usar nombres, domicilios y NIF/CIF que superen la validación del Validador y no correspondan a personas reales.
6. THE KiroDonaciones SHALL marcar la Entidad sintética como acogida al Régimen_Ley_49_2002.

### Requirement 3: Generación de la base SQLite

**User Story:** Como desarrollador, quiero generar la base SQLite desde el JSON sintético, para que la aplicación arranque con datos de demostración.

#### Acceptance Criteria

1. WHEN el desarrollador ejecuta el Script_Generador_SQLite, THE Script_Generador_SQLite SHALL crear `data/donaciones.sqlite` usando `sql.js`.
2. WHEN el Script_Generador_SQLite crea `data/donaciones.sqlite`, THE Script_Generador_SQLite SHALL copiarlo a `public/data/donaciones.sqlite`.
3. THE Script_Generador_SQLite SHALL crear las tablas de entidad, donantes, donaciones y certificados con sus claves y restricciones.
4. THE Script_Generador_SQLite SHALL insertar los datos usando sentencias parametrizadas con marcadores `?`.
5. IF `data/datos-sinteticos.json` no existe o su contenido no es válido, THEN THE Script_Generador_SQLite SHALL terminar con un código de salida distinto de cero y un mensaje de error en español.
6. WHEN el Script_Generador_SQLite se ejecuta varias veces con el mismo JSON, THE Script_Generador_SQLite SHALL producir una base con el mismo contenido lógico.

### Requirement 4: Servicio de base de datos en el navegador

**User Story:** Como usuario de la ONG, quiero que mis cambios se conserven y se puedan exportar, para no perder el trabajo al cerrar el navegador.

#### Acceptance Criteria

1. WHEN la Interfaz arranca y existe una base guardada en `localStorage`, THE Servicio_BD SHALL cargar esa base.
2. WHEN la Interfaz arranca y no existe base guardada en `localStorage`, THE Servicio_BD SHALL cargar `data/donaciones.sqlite` desde los recursos estáticos.
3. WHEN una operación modifica datos, THE Servicio_BD SHALL guardar la base actualizada en `localStorage`.
4. WHEN el usuario solicita exportar a JSON, THE Servicio_BD SHALL generar un archivo JSON con el contenido de la base.
5. WHEN el usuario solicita exportar a SQLite, THE Servicio_BD SHALL generar un archivo `.sqlite` descargable con el contenido de la base.
6. THE Servicio_BD SHALL ejecutar toda consulta e inserción con sentencias parametrizadas `?`.
7. THE Servicio_BD SHALL excluir cualquier concatenación de valores del usuario en cadenas SQL.
8. IF la carga o el guardado de la base falla, THEN THE Servicio_BD SHALL notificar un error comprensible en español sin perder los datos en memoria.
9. WHEN el usuario solicita restablecer los datos de demostración, THE Servicio_BD SHALL sustituir la base local por la base sintética original tras una confirmación explícita.

### Requirement 5: Servidor MCP local de solo lectura

**User Story:** Como desarrollador, quiero consultar los datos desde un agente mediante MCP sin riesgo de modificarlos ni de exponer NIF.

#### Acceptance Criteria

1. THE Servidor_MCP SHALL ser compatible con la configuración de `.kiro/settings/mcp.json`.
2. THE Servidor_MCP SHALL exponer una herramienta que devuelve el resumen de donaciones (número, total por ejercicio y total global).
3. THE Servidor_MCP SHALL exponer una herramienta que lista los Donantes con el NIF_Enmascarado.
4. THE Servidor_MCP SHALL abrir la base en modo de solo lectura y no exponer herramientas que inserten, modifiquen o borren datos.
5. THE Servidor_MCP SHALL ejecutar sus consultas con sentencias parametrizadas `?`.
6. THE Servidor_MCP SHALL excluir el NIF completo de todas las respuestas.
7. IF `data/donaciones.sqlite` no existe, THEN THE Servidor_MCP SHALL devolver un error descriptivo en español.

### Requirement 6: Validación estricta de datos

**User Story:** Como responsable fiscal, quiero que solo se guarden datos válidos, para que los certificados sean correctos.

#### Acceptance Criteria

1. WHEN se introduce un NIF de persona física, THE Validador SHALL aceptarlo solo si cumple el formato de 8 dígitos más letra de control correcta, o el formato de NIE con su letra de control correcta.
2. WHEN se introduce un CIF de persona jurídica, THE Validador SHALL aceptarlo solo si cumple el formato de letra de entidad, 7 dígitos y carácter de control correcto.
3. WHEN se introduce una fecha, THE Validador SHALL aceptarla solo si es una fecha de calendario real en formato ISO `AAAA-MM-DD` y no es posterior a la fecha actual.
4. WHEN se introduce un importe, THE Validador SHALL aceptarlo solo si es un número finito estrictamente mayor que 0 con un máximo de dos decimales.
5. IF un valor no supera la validación, THEN THE Validador SHALL devolver un mensaje de error en español que identifique el campo.
6. THE Validador SHALL normalizar el NIF/CIF a mayúsculas y sin espacios ni guiones antes de validarlo.
7. THE Validador SHALL rechazar campos de texto obligatorios vacíos o formados solo por espacios.

### Requirement 7: Ficha de la entidad

**User Story:** Como administrador de la ONG, quiero editar y ver los datos de la entidad, para que figuren correctamente en los certificados.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar la denominación, el NIF, el domicilio y la marca Régimen_Ley_49_2002 de la Entidad.
2. WHEN el usuario guarda cambios en la ficha de la Entidad con datos válidos, THE Servicio_BD SHALL persistir los cambios.
3. IF el NIF de la Entidad no supera la validación, THEN THE Interfaz SHALL impedir el guardado y mostrar el error asociado al campo.
4. IF la denominación o el domicilio están vacíos, THEN THE Interfaz SHALL impedir el guardado y mostrar el error asociado al campo.
5. WHEN el usuario desmarca el Régimen_Ley_49_2002, THE Interfaz SHALL advertir de que no se podrán emitir Certificados.

### Requirement 8: Gestión de donantes con RGPD

**User Story:** Como administrador de la ONG, quiero registrar donantes con el consentimiento informado, para cumplir el RGPD.

#### Acceptance Criteria

1. WHEN el usuario abre el formulario de alta de Donante, THE Interfaz SHALL mostrar una capa informativa básica de protección de datos.
2. THE Interfaz SHALL mostrar la casilla de consentimiento desmarcada por defecto en cada apertura del formulario de alta.
3. IF la casilla de consentimiento no está marcada, THEN THE Interfaz SHALL impedir el guardado del Donante.
4. WHEN el usuario guarda un Donante con datos válidos y consentimiento, THE Servicio_BD SHALL registrar la fecha ISO y la Versión_Privacidad `v1.0` del consentimiento.
5. THE Interfaz SHALL solicitar únicamente tipo de persona (física o jurídica), nombre o razón social, NIF/CIF y domicilio fiscal.
6. THE Interfaz SHALL mostrar el NIF_Enmascarado en tablas y listados de Donantes.
7. WHEN el usuario ejecuta la acción explícita de mostrar el NIF, THE Interfaz SHALL mostrar el NIF completo de ese Donante solo mientras dure esa acción.
8. IF ya existe un Donante con el mismo NIF/CIF normalizado, THEN THE Servicio_BD SHALL rechazar el alta y THE Interfaz SHALL informar del duplicado.

### Requirement 9: Derechos de los interesados

**User Story:** Como donante, quiero poder obtener o borrar mis datos, para ejercer mis derechos RGPD.

#### Acceptance Criteria

1. WHEN el usuario pulsa exportar datos de un Donante, THE Interfaz SHALL descargar un JSON con los datos del Donante, su consentimiento, sus Donaciones y sus Certificados.
2. WHEN el usuario pulsa borrar un Donante, THE Interfaz SHALL pedir confirmación explícita antes de borrar.
3. WHEN el usuario confirma el borrado de un Donante, THE Servicio_BD SHALL eliminar los datos del Donante y sus registros asociados de la base local.
4. WHEN el usuario cancela la confirmación de borrado, THE Servicio_BD SHALL mantener los datos sin cambios.
5. WHEN el Servicio_BD borra un Donante, THE Servicio_BD SHALL actualizar `localStorage` de forma coherente con la base.
6. THE Interfaz SHALL mostrar los botones de exportar y borrar en cada Donante.

### Requirement 10: Registro de donaciones en dinero

**User Story:** Como administrador de la ONG, quiero registrar donaciones dinerarias, para poder certificarlas.

#### Acceptance Criteria

1. THE Interfaz SHALL ofrecer un formulario de alta de Donación con Donante, fecha, importe, forma de pago y finalidad o destino.
2. WHEN el usuario guarda una Donación con datos válidos, THE Servicio_BD SHALL persistirla asociada al Donante.
3. IF el importe no es mayor que 0, THEN THE Interfaz SHALL impedir el guardado y mostrar el error asociado al campo.
4. IF la fecha no es válida o es futura, THEN THE Interfaz SHALL impedir el guardado y mostrar el error asociado al campo.
5. IF no hay Donante seleccionado, THEN THE Interfaz SHALL impedir el guardado y mostrar el error asociado al campo.
6. THE Interfaz SHALL listar las Donaciones con Donante enmascarado, fecha, importe y estado de certificación.
7. THE Interfaz SHALL permitir filtrar las Donaciones por ejercicio y por Donante.

### Requirement 11: Emisión de certificados conforme al art. 24

**User Story:** Como administrador de la ONG, quiero que el sistema solo emita certificados completos, para evitar certificados fiscalmente inválidos.

#### Acceptance Criteria

1. WHEN el usuario solicita emitir un Certificado, THE Generador_Certificado SHALL comprobar los requisitos del art. 24 antes de generarlo.
2. THE Generador_Certificado SHALL exigir NIF y datos identificativos del Donante y de la Entidad.
3. THE Generador_Certificado SHALL exigir la mención expresa de que la Entidad está incluida entre las entidades del art. 16 de la Ley 49/2002.
4. THE Generador_Certificado SHALL exigir fecha e importe de la Donación dineraria.
5. THE Generador_Certificado SHALL exigir el destino que la Entidad dará a la donación en cumplimiento de su finalidad específica.
6. THE Generador_Certificado SHALL exigir la mención expresa del carácter irrevocable de la donación, sin perjuicio de lo dispuesto en el Código Civil.
7. IF falta algún requisito del art. 24 o algún dato obligatorio es inválido, THEN THE Generador_Certificado SHALL bloquear la emisión y THE Interfaz SHALL listar cada requisito incumplido.
8. IF la Entidad no tiene activa la marca Régimen_Ley_49_2002, THEN THE Generador_Certificado SHALL bloquear la emisión y THE Interfaz SHALL explicar el motivo.
9. WHEN se emite un Certificado, THE Servicio_BD SHALL registrar su número correlativo único, la Donación, la fecha de emisión y el Código_Integridad.
10. IF una Donación ya tiene Certificado emitido, THEN THE Generador_Certificado SHALL impedir emitir un segundo Certificado para la misma Donación.

### Requirement 12: Código de integridad SHA-256

**User Story:** Como receptor del certificado, quiero verificar su integridad, para detectar alteraciones.

#### Acceptance Criteria

1. WHEN se emite un Certificado, THE Servicio_Hash SHALL calcular el Código_Integridad con SHA-256 mediante Web Crypto API sobre una representación canónica de los datos del Certificado.
2. THE Servicio_Hash SHALL producir el mismo Código_Integridad para los mismos datos del Certificado.
3. THE Servicio_Hash SHALL producir Códigos_Integridad distintos para Certificados con datos distintos.
4. THE Generador_Certificado SHALL incluir el Código_Integridad en el PDF del Certificado.
5. WHEN el usuario introduce un número de Certificado y un código, THE Interfaz SHALL indicar si el código coincide con el recalculado a partir de los datos almacenados.
6. IF Web Crypto API no está disponible, THEN THE Generador_Certificado SHALL bloquear la emisión y THE Interfaz SHALL informar del motivo.

### Requirement 13: PDF del certificado

**User Story:** Como donante, quiero recibir un PDF legible del certificado, para presentarlo en mi declaración.

#### Acceptance Criteria

1. WHEN se emite un Certificado, THE Generador_Certificado SHALL generar un PDF con jsPDF y ofrecer su descarga.
2. THE Generador_Certificado SHALL incluir en el PDF todos los datos exigidos por el art. 24 y el Código_Integridad.
3. WHEN el Generador_Certificado genera el PDF, THE Generador_Certificado SHALL mostrar el NIF completo del Donante solo dentro del Certificado.
4. WHEN el usuario solicita descargar de nuevo un Certificado emitido, THE Generador_Certificado SHALL regenerar un PDF con los mismos datos y el mismo Código_Integridad.
5. THE Generador_Certificado SHALL escribir el texto del PDF como texto plano, sin interpretar HTML.
6. WHEN el usuario pulsa imprimir en un Certificado emitido, THE Interfaz SHALL abrir el PDF del Certificado en el diálogo de impresión del navegador.

### Requirement 14: Cálculo de deducciones y recurrencia

**User Story:** Como administrador de la ONG, quiero conocer la deducción aplicable y la recurrencia, para informar al donante.

#### Acceptance Criteria

1. THE Calculadora_Fiscal SHALL leer los porcentajes y tramos de deducción de una tabla de parámetros por ejercicio, separada del código de cálculo.
2. WHEN el Donante es persona física, THE Calculadora_Fiscal SHALL calcular la deducción de IRPF aplicando un 80 % a los primeros 250 € donados y un 40 % al resto.
3. WHEN el Donante es persona jurídica, THE Calculadora_Fiscal SHALL calcular la deducción del Impuesto sobre Sociedades aplicando un 40 % al importe donado.
4. WHEN el Donante cumple la Recurrencia_Fiscal en un ejercicio, THE Calculadora_Fiscal SHALL aplicar un 45 % al resto sobre 250 € en IRPF (manteniendo el 80 % en los primeros 250 €) y un 50 % en el Impuesto sobre Sociedades.
5. THE Calculadora_Fiscal SHALL calcular la Recurrencia_Fiscal comparando las Donaciones anuales acumuladas del Donante a la Entidad en el ejercicio considerado y en los dos ejercicios inmediatamente anteriores.
6. THE Interfaz SHALL mostrar el desglose del cálculo (importe, tramos, porcentaje y deducción) con la indicación de que es orientativo.
7. IF falta la tabla de parámetros del ejercicio, THEN THE Calculadora_Fiscal SHALL devolver un error en español y no calcular.
8. THE Calculadora_Fiscal SHALL devolver una deducción mayor o igual que 0 y menor o igual que el importe donado.

### Requirement 15: Borrador del Modelo 182

**User Story:** Como administrador de la ONG, quiero preparar los datos del Modelo 182, para presentar la declaración informativa anual.

#### Acceptance Criteria

1. WHEN el usuario selecciona un ejercicio, THE Generador_Modelo182 SHALL agrupar las Donaciones por Donante y calcular el importe total del ejercicio.
2. THE Generador_Modelo182 SHALL incluir por Donante NIF, nombre o razón social, importe, porcentaje de deducción e indicador de recurrencia.
3. THE Generador_Modelo182 SHALL excluir las Donaciones de otros ejercicios.
4. WHEN el usuario solicita exportar el borrador, THE Generador_Modelo182 SHALL generar un archivo descargable con los registros del ejercicio.
5. THE Generador_Modelo182 SHALL generar un total del ejercicio igual a la suma de los importes por Donante.
6. THE Interfaz SHALL indicar que el borrador es orientativo y no sustituye la presentación oficial.

### Requirement 16: Accesibilidad y diseño responsive

**User Story:** Como usuario con necesidades de accesibilidad, quiero usar la aplicación con teclado y ayudas, para trabajar sin barreras.

#### Acceptance Criteria

1. THE Interfaz SHALL usar estructura semántica (`header`, `nav`, `main`, `section`, `footer`) con un único `<h1>` por vista y jerarquía ordenada de encabezados.
2. THE Interfaz SHALL ofrecer un enlace "Saltar al contenido principal" como primer elemento enfocable.
3. THE Interfaz SHALL permitir todas las operaciones con teclado y mostrar un foco visible de alto contraste.
4. THE Interfaz SHALL cumplir contraste mínimo de 4.5:1 en texto normal y 3:1 en elementos gráficos.
5. THE Interfaz SHALL asociar cada campo con un `<label htmlFor>` explícito.
6. IF un campo no supera la validación, THEN THE Interfaz SHALL mostrar el error con `role="alert"` y asociarlo al campo con `aria-describedby`.
7. THE Interfaz SHALL dar `alt` descriptivo a imágenes e iconos informativos y `aria-hidden="true"` a los decorativos.
8. THE Interfaz SHALL mostrarse sin desplazamiento horizontal desde 320 px de ancho.
9. THE Interfaz SHALL ofrecer controles táctiles de al menos 44x44 px.
10. WHILE el ancho de pantalla es pequeño, THE Interfaz SHALL mostrar las tablas como tarjetas.
11. WHEN el usuario activa el conmutador de Alto Contraste, THE Interfaz SHALL aplicar el tema de alto contraste y conservar la preferencia entre sesiones.
12. WHEN el usuario cambia el tamaño de texto, THE Interfaz SHALL aplicar el tamaño y conservar la preferencia entre sesiones.
13. WHEN el usuario pulsa Leer en voz alta, THE Interfaz SHALL leer el contenido principal en español con `window.speechSynthesis`.
14. IF `window.speechSynthesis` no está disponible, THEN THE Interfaz SHALL ocultar o desactivar el botón Leer en voz alta e informar del motivo.
15. WHILE el usuario tiene activado `prefers-reduced-motion`, THE Interfaz SHALL desactivar animaciones y transiciones no esenciales.
16. THE Interfaz SHALL redactar los textos en lectura fácil con frases cortas y claras.

### Requirement 17: Textos legales y pie de página

**User Story:** Como responsable de privacidad, quiero que Aviso Legal y Política de Privacidad estén siempre accesibles, para cumplir RGPD y LSSI.

#### Acceptance Criteria

1. THE Interfaz SHALL mostrar un pie de página visible en todas las vistas.
2. THE Interfaz SHALL incluir en el pie de página enlaces funcionales a Aviso Legal y Política de Privacidad.
3. THE Interfaz SHALL indicar en Aviso Legal y Política de Privacidad que son textos orientativos del prototipo.
4. THE Interfaz SHALL indicar en la pantalla de inicio que los datos son 100 % sintéticos.

### Requirement 18: Despliegue en AWS S3

**User Story:** Como desarrollador, quiero publicar `dist/` en S3 con un comando, para desplegar sin exponer credenciales.

#### Acceptance Criteria

1. WHEN el desarrollador ejecuta el Script_Despliegue con el nombre del bucket por parámetro o por variable de entorno, THE Script_Despliegue SHALL sincronizar `dist/` con ese bucket mediante AWS CLI.
2. IF no se indica nombre de bucket, THEN THE Script_Despliegue SHALL terminar con un error en español y código de salida distinto de cero.
3. IF `dist/index.html` no existe, THEN THE Script_Despliegue SHALL terminar con un error en español indicando que debe compilarse antes.
4. THE Script_Despliegue SHALL leer las credenciales únicamente de la configuración de AWS CLI del entorno del usuario.
5. THE Script_Despliegue SHALL excluir secretos y credenciales de su contenido.
6. THE KiroDonaciones SHALL documentar una política de bucket de solo lectura que concede únicamente `s3:GetObject`.

### Requirement 19: Prohibiciones de seguridad en el código

**User Story:** Como responsable de seguridad, quiero que el código esté libre de patrones inseguros, para reducir el riesgo de XSS e inyección.

#### Acceptance Criteria

1. THE KiroDonaciones SHALL excluir `dangerouslySetInnerHTML`, `innerHTML` y `eval()` de `src/`.
2. THE KiroDonaciones SHALL excluir concatenación o interpolación de valores del usuario en sentencias SQL de `src/`.
3. THE KiroDonaciones SHALL renderizar todo dato introducido por el usuario como texto escapado por React.
4. WHEN un valor con caracteres especiales (`'`, `;`, `--`, `<script>`) se guarda y se lista, THE KiroDonaciones SHALL conservarlo y mostrarlo como texto literal sin alterar la base ni ejecutar código.
