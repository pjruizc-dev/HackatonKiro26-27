# Implementation Plan: KiroDonaciones

## Overview

Implementación en TypeScript (frontend) y Node ESM (`.mjs`) para los scripts, con Vitest. Las tareas siguen el orden de prioridad pedido: la Fase 1 cubre todo el núcleo obligatorio (ficha de entidad, donantes con RGPD, donaciones y certificado individual imprimible del art. 24); después vienen fiscalidad, accesibilidad/legal y despliegue. Los datos son siempre sintéticos.

## Notes

- Fase 1 (tareas 1 a 7) cubre el núcleo obligatorio: ficha de la entidad con marca Ley 49/2002 (3.2), alta de donantes con RGPD (4.x), registro de donaciones (5.1) y certificado individual del art. 24 descargable e imprimible con código SHA-256 (6.x).
- Las tareas marcadas con `*` son opcionales. Las pruebas basadas en propiedades con fast-check no se ejecutan por decisión del usuario; se conservan como opcionales y `fast-check` no se instala.
- Las pruebas que sí se ejecutan son los tests unitarios básicos con Vitest de la tarea 13.
- Parámetros fiscales fijados: IRPF 80 % hasta 250 €, 40 % el resto, 45 % el resto con recurrencia; IS 40 % y 50 % con recurrencia. Recurrencia: importes iguales o superiores en 3 ejercicios consecutivos contando el actual.
- El mensaje original quedó cortado en la tarea 5 de la Fase 1; las Fases 2 a 5 se completaron a partir de los steering.

## Tasks

- [x] 1. FASE 1 — Proyecto, datos sintéticos, generador SQLite y servidor MCP
  - [x] 1.1 Configurar Vite, React, TypeScript y Tailwind
    - Crear `vite.config.ts`, `tsconfig.json`, `index.html` con `lang="es"`, `src/main.tsx`, estilos Tailwind y scripts npm (`dev`, `build`, `test`, `generar-db`)
    - Añadir `@testing-library/react`, `jest-axe` y `@modelcontextprotocol/sdk` como dependencias de desarrollo
    - Crear las carpetas `src/types/`, `src/services/`, `src/components/` y `src/scripts/`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_
  - [x] 1.2 Crear `data/datos-sinteticos.json`
    - Incluir una ONG ficticia acogida a la Ley 49/2002, 6 donantes (físicas y jurídicas, NIF/CIF sintéticos válidos) y donaciones en 2024, 2025 y 2026
    - Incluir un donante recurrente (importes crecientes en 2024 a 2026) y otro no recurrente
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [x] 1.3 Crear `src/scripts/esquema.mjs` y `src/scripts/generar-sqlite.mjs`
    - Crear tablas con claves, `UNIQUE` en NIF, número y donación de certificado, y `ON DELETE CASCADE`
    - Insertar con sentencias parametrizadas `?`, guardar importes en céntimos
    - Escribir `data/donaciones.sqlite` y copiar a `public/data/donaciones.sqlite`
    - Terminar con código 1 y mensaje en español si el JSON falta o es inválido
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [ ]* 1.4 Escribir prueba de propiedad del generador
    - **Property 22: Idempotencia del generador SQLite**
    - **Validates: Requirements 3.6**
  - [x] 1.5 Crear `src/scripts/mcp-sqlite-server.mjs`
    - Herramientas `resumen_donaciones` y `listar_donantes` (con `limite` validado), base solo lectura, NIF enmascarado, consultas con `?`
    - Devolver error en español si falta la base y documentar la entrada para `.kiro/settings/mcp.json`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_
  - [ ]* 1.6 Escribir pruebas de integración del servidor MCP
    - Listar herramientas (sin escritura), comprobar resumen contra el cálculo directo, ausencia de NIF completo y error sin base
    - _Requirements: 5.2, 5.3, 5.4, 5.6, 5.7_

- [x] 2. FASE 1 — Servicios núcleo: tipos, validación, hash y SQLite seguro
  - [x] 2.1 Definir tipos en `src/types/`
    - `Entidad`, `Donante`, `Donacion`, `Certificado`, `DatosCertificado`, `Resultado<T>`, `ParametrosEjercicio`, `Registro182`
    - _Requirements: 6.5, 11.9_
  - [x] 2.2 Implementar `validadores.ts` y `enmascarar.ts`
    - `normalizarNif`, `validarNif` (DNI, NIE, CIF), `validarFechaIso`, `validarImporte`, `validarTextoObligatorio`, `enmascararNif`
    - Mensajes de error en español que nombran el campo
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 8.6_
  - [ ]* 2.3 Escribir pruebas de propiedad de NIF y normalización
    - **Property 1: Validación de NIF/NIE/CIF**
    - **Property 2: Normalización de identificadores**
    - **Validates: Requirements 6.1, 6.2, 6.5, 6.6**
  - [ ]* 2.4 Escribir pruebas de propiedad de fecha, importe y texto
    - **Property 3: Validación de fechas**
    - **Property 4: Validación de importes**
    - **Property 5: Texto obligatorio**
    - **Validates: Requirements 6.3, 6.4, 6.7**
  - [ ]* 2.5 Escribir prueba de propiedad del enmascarado
    - **Property 6: Enmascarado de NIF**
    - **Validates: Requirements 5.6, 8.6**
  - [x] 2.6 Implementar `hash.ts`
    - `representacionCanonica` (claves ordenadas), `calcularCodigoIntegridad` con `crypto.subtle.digest('SHA-256')`, `verificarCodigo`
    - _Requirements: 12.1, 12.2, 12.3, 12.5, 12.6_
  - [ ]* 2.7 Escribir pruebas de propiedad del hash
    - **Property 16: Código de integridad determinista y sensible**
    - **Property 17: Verificación de integridad**
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.5**
  - [x] 2.8 Implementar `db.ts` con `sql.js`
    - `ejecutar(sql, params)` parametrizado, carga desde `localStorage` o `/data/donaciones.sqlite`, persistencia en cada escritura, `exportarJson`, `exportarSqlite`, `restablecerDemo`
    - CRUD de entidad, donantes (con consentimiento, fecha ISO y `v1.0`, rechazo de duplicados), donaciones y certificados; `exportarDonanteJson` y `borrarDonante` con `PRAGMA foreign_keys = ON`
    - Manejar errores de carga o guardado sin perder datos en memoria
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 7.2, 8.4, 8.8, 9.1, 9.3, 9.5, 10.2_
  - [ ]* 2.9 Escribir pruebas de propiedad de persistencia y exportación
    - **Property 7: Persistencia y exportación sin pérdida**
    - **Validates: Requirements 4.1, 4.3, 4.4, 4.5, 7.2, 9.5, 10.2**
  - [ ]* 2.10 Escribir prueba de propiedad de texto con caracteres especiales
    - **Property 8: Texto con caracteres especiales**
    - **Validates: Requirements 19.4**

- [x] 3. FASE 1 — Estructura de la aplicación y ficha de la entidad
  - [x] 3.1 Crear `Layout` y `PieLegal` base
    - `header`, `nav`, `main`, `footer`, enlace "Saltar al contenido principal", un `<h1>` por vista, enlaces funcionales a Aviso Legal y Política de Privacidad
    - Inicializar `iniciarBD()` en el arranque y mostrar errores de carga
    - _Requirements: 16.1, 16.2, 17.1, 17.2, 4.8_
  - [x] 3.2 Implementar `FichaEntidad`
    - Visualizar y editar denominación, NIF, domicilio y marca Régimen_Ley_49_2002 con validación, `label htmlFor`, `role="alert"` y `aria-describedby`
    - Advertir al desmarcar la marca de que no se emitirán certificados
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 16.5, 16.6_

- [x] 4. FASE 1 — Gestión de donantes con RGPD
  - [x] 4.1 Implementar el formulario de alta de donante
    - Tipo de persona, nombre o razón social, NIF/CIF y domicilio fiscal; capa informativa RGPD; casilla de consentimiento desmarcada en cada apertura y obligatoria
    - Mostrar error de NIF duplicado
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.8_
  - [x] 4.2 Implementar el listado de donantes
    - Tabla que pasa a tarjetas en pantallas pequeñas, NIF enmascarado y acción explícita para mostrar el NIF completo
    - _Requirements: 8.6, 8.7, 16.10_
  - [x] 4.3 Implementar los derechos del interesado
    - Botón exportar JSON del donante y botón borrar con confirmación explícita (cancelar no cambia nada)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_
  - [ ]* 4.4 Escribir pruebas de propiedad de consentimiento y duplicados
    - **Property 9: Consentimiento obligatorio y su registro**
    - **Property 10: Unicidad del NIF**
    - **Validates: Requirements 8.3, 8.4, 8.8**
  - [ ]* 4.5 Escribir pruebas de propiedad de exportación y borrado
    - **Property 11: Exportación de datos del donante**
    - **Property 12: Borrado completo y acotado**
    - **Validates: Requirements 9.1, 9.3**
  - [ ]* 4.6 Escribir pruebas de componentes de donantes
    - Casilla desmarcada, capa informativa, botones por donante, confirmación de borrado, NIF enmascarado
    - _Requirements: 8.1, 8.2, 8.7, 9.2, 9.4, 9.6_

- [x] 5. FASE 1 — Registro de donaciones en dinero
  - [x] 5.1 Implementar el formulario y el listado de donaciones
    - Donante, fecha, importe, forma de pago y destino con validación; listado con donante enmascarado, fecha, importe y estado de certificación; filtros por ejercicio y donante
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_
  - [ ]* 5.2 Escribir prueba de propiedad de filtros
    - **Property 13: Filtros de donaciones**
    - **Validates: Requirements 10.7**
  - [ ]* 5.3 Escribir pruebas de componentes de donaciones
    - Errores por importe, fecha y donante ausente
    - _Requirements: 10.3, 10.4, 10.5_

- [x] 6. FASE 1 — Certificado individual del art. 24 (imprimible)
  - [x] 6.1 Implementar `comprobarRequisitosArt24`
    - Validar datos de donante y entidad, marca de la Ley 49/2002, fecha, importe y destino, y devolver un mensaje por requisito incumplido
    - _Requirements: 11.1, 11.2, 11.4, 11.5, 11.7, 11.8_
  - [ ]* 6.2 Escribir prueba de propiedad del bloqueo
    - **Property 14: Bloqueo por requisitos del art. 24**
    - **Validates: Requirements 11.1, 11.2, 11.4, 11.5, 11.7, 11.8**
  - [x] 6.3 Implementar `emitirCertificado`
    - Bloquear si hay incumplimientos, si ya existe certificado o si falta Web Crypto; asignar número correlativo único; calcular y guardar el Código_Integridad
    - _Requirements: 11.7, 11.8, 11.9, 11.10, 12.6_
  - [ ]* 6.4 Escribir prueba de propiedad de numeración y unicidad
    - **Property 15: Numeración y unicidad de certificados**
    - **Validates: Requirements 11.9, 11.10**
  - [x] 6.5 Implementar `generarPdf` con jsPDF
    - Incluir todos los datos del art. 24, mención del art. 16 y de irrevocabilidad, NIF completo del donante y Código_Integridad; texto plano; regeneración idéntica
    - _Requirements: 11.3, 11.6, 12.4, 13.1, 13.2, 13.3, 13.4, 13.5_
  - [x] 6.6 Implementar la interfaz de certificados
    - Botón de emisión con lista de incumplimientos, descarga del PDF, botón Imprimir (abre el PDF en el diálogo de impresión) y verificación por número y código
    - _Requirements: 11.7, 11.8, 12.5, 13.1, 13.6_
  - [ ]* 6.7 Escribir pruebas de ejemplo de certificados
    - Certificado con datos sintéticos, textos fijos del art. 16 y de irrevocabilidad, código en el PDF, bloqueo con entidad no acogida
    - _Requirements: 11.3, 11.6, 11.8, 12.4, 13.2_

- [x] 7. Checkpoint de la Fase 1
  - Comprobar que `npm run generar-db` y `npm run build` funcionan y que el flujo entidad, donante, donación y certificado imprimible funciona de extremo a extremo. Preguntar al usuario si hay dudas.

- [ ] 8. FASE 2 — Cálculo de deducciones y recurrencia
  - [ ] 8.1 Crear `parametros-fiscales.ts`
    - Tabla por ejercicio (2024, 2025, 2026): IRPF 80 % hasta 250 €, 40 % el resto, 45 % el resto con recurrencia; IS 40 % y 50 % con recurrencia
    - _Requirements: 14.1, 14.7_
  - [ ] 8.2 Implementar `fiscal.ts`
    - `esRecurrente` (importes en `e-2`, `e-1` y `e`, cada uno igual o superior al anterior) y `calcularDeduccion` con desglose, redondeo a dos decimales y límite `[0, importe]`; error en español si faltan parámetros
    - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.7, 14.8_
  - [ ]* 8.3 Escribir prueba de propiedad de recurrencia
    - **Property 18: Recurrencia fiscal**
    - **Validates: Requirements 14.5**
  - [ ]* 8.4 Escribir prueba de propiedad de deducción
    - **Property 19: Deducción fiscal**
    - **Validates: Requirements 14.2, 14.3, 14.4, 14.8**
  - [ ] 8.5 Implementar la interfaz de cálculo fiscal
    - Mostrar importe, tramos, porcentaje, deducción y aviso de que es orientativo
    - _Requirements: 14.6_

- [ ] 9. FASE 2 — Borrador del Modelo 182
  - [ ] 9.1 Implementar `modelo182.ts`
    - `generarModelo182` agrupa por donante y ejercicio con NIF, nombre, importe, porcentaje e indicador de recurrencia; `exportarModelo182Csv` con escape de fórmulas y comillas
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_
  - [ ]* 9.2 Escribir prueba de propiedad de coherencia
    - **Property 20: Coherencia del Modelo 182**
    - **Validates: Requirements 15.1, 15.3, 15.5**
  - [ ]* 9.3 Escribir prueba de propiedad del CSV
    - **Property 21: Exportación CSV segura**
    - **Validates: Requirements 15.4**
  - [ ] 9.4 Implementar la interfaz del Modelo 182
    - Selector de ejercicio, tabla, total, descarga del borrador y aviso de que es orientativo
    - _Requirements: 15.4, 15.6_

- [ ] 10. FASE 3 — Accesibilidad y diseño responsive
  - [ ] 10.1 Implementar `preferencias.ts`
    - Persistir alto contraste y escala de texto en `localStorage`; `leerEnVozAlta` con `speechSynthesis` en español y detección de disponibilidad
    - _Requirements: 16.11, 16.12, 16.13, 16.14_
  - [ ] 10.2 Implementar `ControlesAccesibilidad`
    - Conmutador de alto contraste, selector de tamaño de texto (compatible con zoom 200 %) y botón Leer en voz alta desactivado con explicación si no hay soporte
    - _Requirements: 16.11, 16.12, 16.13, 16.14_
  - [ ] 10.3 Aplicar estilos accesibles y responsive
    - Foco visible de alto contraste, contraste 4.5:1 y 3:1, objetivos de 44x44 px, mobile-first desde 320 px, `motion-reduce`, textos en lectura fácil, `alt` y `aria-hidden` en iconos
    - _Requirements: 16.3, 16.4, 16.7, 16.8, 16.9, 16.15, 16.16_
  - [ ]* 10.4 Escribir pruebas de accesibilidad
    - jest-axe sobre cada vista, jerarquía de encabezados, enlace de salto, persistencia de preferencias y voz con `speechSynthesis` simulado
    - _Requirements: 16.1, 16.2, 16.5, 16.6, 16.7, 16.11, 16.12, 16.13, 16.14_

- [ ] 11. FASE 3 — Textos legales y aviso de datos sintéticos
  - [ ] 11.1 Crear Aviso Legal y Política de Privacidad
    - Textos orientativos del prototipo, accesibles desde el pie en todas las vistas
    - _Requirements: 17.1, 17.2, 17.3_
  - [ ] 11.2 Mostrar el aviso de datos 100 % sintéticos en la pantalla de inicio
    - _Requirements: 17.4_
  - [ ]* 11.3 Escribir pruebas de componentes del pie y de los textos legales
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

- [ ] 12. FASE 4 — Despliegue en S3 y comprobaciones de seguridad
  - [ ] 12.1 Crear `src/scripts/deploy-s3.ps1`
    - Parámetro `-Bucket` o variable `KIRO_S3_BUCKET`, comprobar `dist/index.html`, ejecutar `aws s3 sync dist/ s3://<bucket> --delete`, errores en español con código distinto de cero, sin secretos
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5_
  - [ ] 12.2 Documentar el despliegue en `docs/`
    - Política de bucket de solo lectura con `s3:GetObject` y pasos de despliegue
    - _Requirements: 18.6_
  - [ ]* 12.3 Escribir pruebas estáticas de seguridad
    - Fallar si `src/` contiene `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, SQL concatenado o secretos; comprobar `lang="es"`
    - _Requirements: 1.4, 1.7, 3.4, 4.6, 4.7, 5.5, 18.5, 19.1, 19.2, 19.3_
  - [ ]* 12.4 Escribir pruebas de integración del despliegue y del build
    - `vite build` genera `dist/index.html`; el script falla sin bucket o sin `dist/`; sincroniza con AWS CLI simulado
    - _Requirements: 1.3, 18.1, 18.2, 18.3_

- [ ] 13. Tests unitarios básicos con Vitest (al final)
  - [ ] 13.1 Tests unitarios de validación, enmascarado y hash
    - NIF/NIE/CIF válidos e inválidos conocidos, fechas imposibles y futuras, importes 0, negativo y con tres decimales, `*****678A`, SHA-256 de un valor conocido y determinismo
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7, 8.6, 12.1, 12.2, 12.3_
  - [ ] 13.2 Tests unitarios de certificado, fiscalidad y Modelo 182
    - Bloqueo por falta de dato o entidad no acogida, deducción IRPF (por ejemplo 1000 € sin recurrencia = 200 + 300 = 500 €; con recurrencia = 200 + 337,50 = 537,50 €), deducción IS 40 % y 50 %, recurrencia con 3 ejercicios consecutivos y total del Modelo 182 con datos sintéticos
    - _Requirements: 11.7, 11.8, 14.2, 14.3, 14.4, 14.5, 15.1, 15.5_

- [ ] 14. Checkpoint final
  - Ejecutar `npm run test` (solo tests unitarios), `npm run build` y `npm run generar-db`, y revisar con el usuario cualquier duda abierta.

## Task Dependency Graph

```json
{
"waves": [
  { "id": 0, "tasks": ["1.1"] },
  { "id": 1, "tasks": ["1.2", "2.1"] },
  { "id": 2, "tasks": ["1.3", "2.2", "2.6"] },
  { "id": 3, "tasks": ["1.4", "1.5", "2.3", "2.4", "2.5", "2.7", "2.8", "6.1"] },
  { "id": 4, "tasks": ["1.6", "2.9", "2.10", "3.1", "6.2", "6.3"] },
  { "id": 5, "tasks": ["3.2", "4.1", "5.1", "6.4", "6.5"] },
  { "id": 6, "tasks": ["4.2", "4.4", "5.2", "5.3", "6.6"] },
  { "id": 7, "tasks": ["4.3", "6.7"] },
  { "id": 8, "tasks": ["4.5", "4.6"] },
  { "id": 9, "tasks": ["7"] },
  { "id": 10, "tasks": ["8.1", "9.1", "10.1", "11.1", "12.1"] },
  { "id": 11, "tasks": ["8.2", "9.2", "9.3", "10.2", "11.2", "12.2"] },
  { "id": 12, "tasks": ["8.3", "8.4", "9.4", "10.3", "11.3", "12.3"] },
  { "id": 13, "tasks": ["8.5", "10.4", "12.4"] },
  { "id": 14, "tasks": ["13.1", "13.2"] },
  { "id": 15, "tasks": ["14"] }
]
}
```
