# Design Document

## Overview

KiroDonaciones es una SPA React + TypeScript que corre solo en el navegador. La base de datos es un SQLite en memoria cargado con `sql.js` (WASM), persistido como bytes en `localStorage`. No hay backend. Los estáticos de `dist/` se publican en S3.

Decisiones clave:

| Decisión | Elección | Motivo |
|---|---|---|
| Lógica de dominio | Funciones puras en `src/services/` (validación, fiscalidad, Modelo 182, hash canónico) | Se prueban sin DOM ni SQLite y permiten pruebas basadas en propiedades |
| Acceso a datos | Un único módulo `db.ts` con una función interna `ejecutar(sql, params)` que solo acepta SQL literal constante y parámetros `?` | Evita concatenación SQL por construcción |
| Persistencia | Base serializada (`Uint8Array`) en `localStorage` en base64 | Simple y sin backend |
| Parámetros fiscales | Tabla `PARAMETROS_FISCALES` por ejercicio en `src/services/parametros-fiscales.ts` | Los porcentajes cambian por ley; son datos, no lógica. Valores fijados para 2024-2026: IRPF 80 % hasta 250 €, 40 % el resto, 45 % el resto con recurrencia; IS 40 % y 50 % con recurrencia |
| Hash | `crypto.subtle.digest('SHA-256')` sobre JSON canónico (claves ordenadas) | Resultado determinista |
| Mensajes e interfaz | Español, lectura fácil | Steering |
| Pruebas | Vitest con tests unitarios básicos al final. Las propiedades de fast-check quedan documentadas pero opcionales y no se ejecutan por decisión del usuario | Ahorro de tiempo |
| MCP | Servidor stdio con `@modelcontextprotocol/sdk` y `sql.js`, base abierta solo para lectura | Solo lectura, sin NIF completo |

Supuestos: el mensaje original quedó cortado; las funciones de certificado, fiscalidad, Modelo 182, accesibilidad y despliegue se derivan de los steering. El cálculo fiscal es orientativo.

## Architecture

```mermaid
flowchart TD
  subgraph Navegador
    UI[Interfaz React: componentes] --> SVC[Servicios de dominio]
    SVC --> VAL[Validador]
    SVC --> FIS[Calculadora_Fiscal]
    SVC --> M182[Generador_Modelo182]
    SVC --> HASH[Servicio_Hash]
    SVC --> CERT[Generador_Certificado + jsPDF]
    SVC --> DB[Servicio_BD sql.js]
    DB <--> LS[(localStorage)]
    DB -->|primer arranque| EST[/data/donaciones.sqlite/]
  end
  JSON[data/datos-sinteticos.json] --> GEN[generar-sqlite.mjs]
  GEN --> SQLITE[data/donaciones.sqlite]
  GEN --> EST
  SQLITE --> MCP[mcp-sqlite-server.mjs solo lectura]
  BUILD[vite build] --> DIST[dist/]
  DIST --> DEP[deploy-s3.ps1] --> S3[(AWS S3 Static Website)]
```

Estructura de carpetas:

```
data/datos-sinteticos.json, data/donaciones.sqlite
public/data/donaciones.sqlite, public/data/datos-sinteticos.json (no necesario)
src/types/        modelos TypeScript
src/services/     db.ts, validadores.ts, hash.ts, fiscal.ts, parametros-fiscales.ts,
                  certificado.ts, modelo182.ts, enmascarar.ts, preferencias.ts
src/components/   Entidad, Donantes, Donaciones, Certificados, Fiscal, Modelo182,
                  Accesibilidad, PieLegal, Layout
src/scripts/      generar-sqlite.mjs, mcp-sqlite-server.mjs, deploy-s3.ps1
```

`generar-sqlite.mjs` y `mcp-sqlite-server.mjs` comparten el esquema SQL mediante un módulo `src/scripts/esquema.mjs` para evitar divergencias.

## Components and Interfaces

### Validador (`validadores.ts`) — Req 6

```ts
type Resultado<T> = { ok: true; valor: T } | { ok: false; error: string };
normalizarNif(s: string): string;                  // mayúsculas, sin espacios ni guiones
validarNif(s: string): Resultado<string>;          // DNI, NIE y CIF
validarFechaIso(s: string, hoy: Date): Resultado<string>; // calendario real, no futura
validarImporte(n: unknown): Resultado<number>;     // finito, > 0, máx. 2 decimales
validarTextoObligatorio(s: string, campo: string): Resultado<string>;
```

El DNI usa la letra `TRWAGMYFPDXBNJZSQVHLCKE[dni % 23]`. El NIE sustituye X/Y/Z por 0/1/2. El CIF aplica el algoritmo de control (suma de pares e impares; el control es letra o dígito según la letra inicial).

### Servicio_BD (`db.ts`) — Req 4, 8, 9, 10, 11

```ts
iniciarBD(): Promise<void>;                 // localStorage o /data/donaciones.sqlite
obtenerEntidad(): Entidad;
guardarEntidad(e: Entidad): Resultado<void>;
listarDonantes(): Donante[];
crearDonante(d: NuevoDonante, consentimiento: boolean): Resultado<Donante>;
exportarDonanteJson(id: number): DonanteExportado;
borrarDonante(id: number): void;            // borra donaciones y certificados asociados
listarDonaciones(f?: { ejercicio?: number; donanteId?: number }): Donacion[];
crearDonacion(d: NuevaDonacion): Resultado<Donacion>;
registrarCertificado(c: NuevoCertificado): Resultado<Certificado>;
exportarJson(): string;
exportarSqlite(): Uint8Array;
restablecerDemo(): Promise<void>;
```

Internamente, toda operación pasa por `ejecutar(sql: string, params: SqlValue[])`. El texto `sql` solo viene de constantes del módulo. Cada escritura llama a `persistir()` que guarda en `localStorage`. Si `localStorage` falla (cuota), se mantiene la base en memoria y se avisa al usuario con un mensaje de error.

### Servicio_Hash (`hash.ts`) — Req 12

```ts
representacionCanonica(datos: DatosCertificado): string; // JSON con claves ordenadas
calcularCodigoIntegridad(datos: DatosCertificado): Promise<string>; // 64 hex minúsculas
verificarCodigo(datos: DatosCertificado, codigo: string): Promise<boolean>;
```

### Generador_Certificado (`certificado.ts`) — Req 11, 13

```ts
comprobarRequisitosArt24(ctx: ContextoCertificado): { cumple: boolean; incumplidos: string[] };
emitirCertificado(donacionId: number): Promise<Resultado<Certificado>>;
generarPdf(c: Certificado, datos: DatosCertificado): Blob; // texto plano con jsPDF
imprimirPdf(pdf: Blob): void; // abre el PDF en un iframe oculto y llama a print()
```

Requisitos comprobados (art. 24): NIF y datos del donante; NIF y datos de la entidad; marca de Régimen_Ley_49_2002 activa; fecha e importe válidos; destino no vacío; textos fijos de mención del art. 16 e irrevocabilidad añadidos por el generador. `incumplidos` contiene un mensaje por requisito. `emitirCertificado` bloquea si hay incumplimientos, si ya existe certificado para la donación o si `crypto.subtle` no existe.

### Calculadora_Fiscal (`fiscal.ts`, `parametros-fiscales.ts`) — Req 14

```ts
interface ParametrosEjercicio {
  irpf: { tramoBase: number; pctTramoBase: number; pctResto: number; pctRecurrente: number };
  is:   { pct: number; pctRecurrente: number };
}
esRecurrente(importesPorEjercicio: Record<number, number>, ejercicio: number): boolean;
calcularDeduccion(tipo: 'FISICA' | 'JURIDICA', importe: number, recurrente: boolean,
                  p: ParametrosEjercicio): { desglose: Tramo[]; deduccion: number };
```

`esRecurrente` es verdadero si existen importes en los ejercicios `e-2`, `e-1` y `e` (tres ejercicios consecutivos contando el actual, Ley 49/2002 tras el RDL 6/2023) y cada uno es mayor o igual que el anterior. Parámetros fijados: IRPF `tramoBase 250`, `pctTramoBase 0.80`, `pctResto 0.40`, `pctRecurrente 0.45`; IS `pct 0.40`, `pctRecurrente 0.50`. Los importes anuales se acumulan por Donante y Entidad. Para personas físicas con recurrencia se aplica `pctRecurrente` al resto sobre el tramo base. La deducción se redondea a dos decimales con redondeo aritmético y se limita a `[0, importe]`.

### Generador_Modelo182 (`modelo182.ts`) — Req 15

```ts
generarModelo182(donaciones: Donacion[], donantes: Donante[], ejercicio: number,
                 p: ParametrosEjercicio): { registros: Registro182[]; total: number };
exportarModelo182Csv(r: Registro182[]): string;  // escapa comillas y evita fórmulas CSV
```

### Servicios de enmascarado (`enmascarar.ts`) — Req 5, 8

```ts
enmascararNif(nif: string): string; // '*****' + últimos 4 caracteres
```

### Preferencias de accesibilidad (`preferencias.ts`) — Req 16

Guarda en `localStorage` `altoContraste` (booleano) y `escalaTexto` (por ejemplo 100/125/150/200). Aplica clases en `document.documentElement` y variables CSS. `leerEnVozAlta(texto)` usa `speechSynthesis` con `lang = 'es-ES'` y solo si existe.

### Componentes React — Req 7 a 10, 16, 17

`Layout` (header, nav, main, footer, enlace de salto, un `<h1>` por vista), `FichaEntidad`, `Donantes` (formulario con capa informativa RGPD, tabla/tarjetas), `Donaciones`, `Certificados` (emisión, descarga, verificación), `CalculoFiscal`, `Modelo182`, `ControlesAccesibilidad`, `PieLegal`, `AvisoLegal`, `PoliticaPrivacidad`. Los campos usan `<label htmlFor>`, errores con `role="alert"` y `aria-describedby`. Las tablas usan clases responsive que las convierten en tarjetas bajo `md`. Los botones tienen `min-h-11 min-w-11` (44 px). Se respeta `prefers-reduced-motion` con la variante `motion-reduce` de Tailwind.

### Servidor_MCP (`mcp-sqlite-server.mjs`) — Req 5

Herramientas: `resumen_donaciones` (sin parámetros) y `listar_donantes` (parámetro opcional `limite`, validado como entero entre 1 y 100 y pasado con `?`). Abre `data/donaciones.sqlite` leyendo el archivo y no escribe de vuelta. Para `listar_donantes` aplica `enmascararNif` en el servidor. Ejemplo de entrada en `.kiro/settings/mcp.json`:

```json
{ "mcpServers": { "kirodonaciones-sqlite": {
  "command": "node", "args": ["src/scripts/mcp-sqlite-server.mjs"], "disabled": false } } }
```

### Script_Generador_SQLite — Req 3

Lee `data/datos-sinteticos.json`, valida su estructura, crea el esquema con `esquema.mjs`, inserta con `INSERT ... VALUES (?, ?, ...)`, escribe `data/donaciones.sqlite` y copia a `public/data/`. Códigos de salida: 0 correcto, 1 error (JSON ausente o inválido).

### Script_Despliegue (`deploy-s3.ps1`) — Req 18

```powershell
param([string]$Bucket = $env:KIRO_S3_BUCKET)
# Verifica $Bucket y dist/index.html; ejecuta: aws s3 sync dist/ "s3://$Bucket" --delete
```

Usa la configuración de AWS CLI del usuario. La política de bucket de solo lectura (`s3:GetObject`) se documenta en `docs/`.

## Data Models

```mermaid
erDiagram
  ENTIDAD ||--o{ DONACION : recibe
  DONANTE ||--o{ DONACION : realiza
  DONACION ||--o| CERTIFICADO : certifica
  ENTIDAD { int id PK  text denominacion  text nif  text domicilio  int acogida_ley_49 }
  DONANTE { int id PK  text tipo  text nombre  text nif UK  text domicilio  text consentimiento_fecha  text version_privacidad }
  DONACION { int id PK  int donante_id FK  int entidad_id FK  text fecha  int importe_centimos  text forma_pago  text destino }
  CERTIFICADO { int id PK  int numero UK  int donacion_id UK  text fecha_emision  text codigo_integridad }
```

- Los importes se guardan en céntimos enteros para evitar errores de coma flotante.
- `tipo` ∈ {`FISICA`, `JURIDICA`}; `fecha` es ISO `AAAA-MM-DD`.
- `donacion_id` en `CERTIFICADO` es único, lo que impide dos certificados para una donación.
- Las claves foráneas usan `ON DELETE CASCADE` desde `DONANTE`, con `PRAGMA foreign_keys = ON`.
- `datos-sinteticos.json`: `{ entidad, donantes[6], donaciones[] }`, con un donante recurrente en 2024-2026 con importes crecientes y otro con importes decrecientes o con huecos.

## Error Handling

| Situación | Respuesta |
|---|---|
| Validación de campo fallida | `Resultado` con `error` en español; la Interfaz muestra `role="alert"` asociado con `aria-describedby` |
| NIF duplicado | `crearDonante` devuelve error; no se escribe |
| Certificado incompleto o entidad no acogida | `emitirCertificado` devuelve la lista `incumplidos`; no se escribe ni se genera PDF |
| Certificado ya emitido | Error de unicidad capturado y traducido a mensaje |
| Falla de `localStorage` o carga de WASM/SQLite | Mensaje de error, la base en memoria se conserva |
| Sin `crypto.subtle` | Emisión bloqueada con mensaje |
| Sin parámetros fiscales del ejercicio | `calcularDeduccion` no se invoca; error en español |
| `speechSynthesis` ausente | Botón desactivado con explicación |
| JSON sintético ausente o inválido | Script con salida 1 |
| MCP sin base | Error descriptivo en español |
| Deploy sin bucket o sin `dist/index.html` | `Write-Error` y `exit 1` |

Seguridad transversal (Req 19): React escapa texto; no hay `dangerouslySetInnerHTML`, `innerHTML` ni `eval`. Una prueba estática recorre `src/` y falla si aparecen. El CSV evita inyección de fórmulas prefijando con `'` los valores que empiezan por `=`, `+`, `-` o `@`.

## Testing Strategy

- **Pruebas unitarias básicas (Vitest, tarea final)**: NIF/CIF conocidos, fecha e importe límite, enmascarado, hash conocido, requisitos del art. 24, recurrencia y deducciones con casos fijos, Modelo 182 con datos sintéticos.
- **Pruebas basadas en propiedades (opcionales, no se ejecutan por decisión del usuario)** (Vitest + fast-check, mínimo 100 iteraciones, etiqueta `Feature: kirodonaciones, Property N`): validadores, enmascarado, hash, fiscalidad, Modelo 182, persistencia y bloqueo de certificados.
- **Pruebas de ejemplo**: casos de NIF/CIF conocidos, resultado del certificado con datos sintéticos, alta de donante sin consentimiento, borrado con y sin confirmación.
- **Pruebas de componentes** (Testing Library + jest-axe): etiquetas, `role="alert"`, jerarquía de encabezados, enlace de salto, pie con enlaces, alto contraste, tamaño de texto, voz.
- **Pruebas de integración**: generar SQLite desde el JSON y comprobar tablas, copia en `public/data/` y datos esperados; MCP con cliente de prueba (solo herramientas de lectura, sin NIF completo); `vite build` produce `dist/index.html`; `deploy-s3.ps1` con AWS CLI simulado.
- **Pruebas estáticas (smoke)**: ausencia de `dangerouslySetInnerHTML`, `innerHTML`, `eval(` y de SQL concatenado en `src/`; ausencia de secretos; `lang="es"`.
- **Pruebas manuales/visuales**: 320 px sin scroll horizontal, objetivos de 44 px, contraste y zoom 200 %. No se automatizan con propiedades porque dependen del renderizado.


## Correctness Properties

*Una propiedad es una característica que debe cumplirse en todas las ejecuciones válidas del sistema. Cada propiedad se prueba con fast-check y mínimo 100 iteraciones.*

Biblioteca: `fast-check` con Vitest. Etiqueta de cada prueba: `Feature: kirodonaciones, Property N: <texto>`.

### Property 1: Validación de NIF/NIE/CIF

*Para todo* identificador generado con su carácter de control correcto, `validarNif` lo acepta; *para todo* identificador al que se cambia el carácter de control por otro, o cuyo formato es incorrecto, lo rechaza con un mensaje en español que nombra el campo.

**Validates: Requirements 6.1, 6.2, 6.5**

### Property 2: Normalización de identificadores

*Para todo* NIF válido, añadir espacios, guiones o pasar a minúsculas y luego normalizar produce el mismo resultado que normalizar el original, y `normalizarNif` aplicado dos veces equivale a aplicarlo una vez.

**Validates: Requirements 6.6**

### Property 3: Validación de fechas

*Para toda* tripleta año/mes/día de calendario real no posterior a hoy, `validarFechaIso` la acepta; *para toda* fecha inexistente (por ejemplo 31 de abril), con formato distinto de `AAAA-MM-DD` o posterior a hoy, la rechaza.

**Validates: Requirements 6.3**

### Property 4: Validación de importes

*Para todo* número finito mayor que 0 con como máximo dos decimales, `validarImporte` lo acepta; *para todo* valor menor o igual que 0, `NaN`, infinito, no numérico o con más de dos decimales, lo rechaza.

**Validates: Requirements 6.4**

### Property 5: Texto obligatorio

*Para toda* cadena vacía o formada solo por espacios, `validarTextoObligatorio` la rechaza; *para toda* cadena con al menos un carácter no blanco, la acepta.

**Validates: Requirements 6.7**

### Property 6: Enmascarado de NIF

*Para todo* NIF válido, `enmascararNif` devuelve `*****` seguido de sus últimos cuatro caracteres y no contiene los caracteres anteriores en esas posiciones. La respuesta de las herramientas MCP y los listados usan esta función y no contienen el NIF completo.

**Validates: Requirements 5.6, 8.6**

### Property 7: Persistencia y exportación sin pérdida

*Para toda* secuencia de operaciones válidas (guardar entidad, crear/borrar donantes, crear donaciones), el estado cargado desde `localStorage` es equivalente al estado en memoria, y los datos recuperados de `exportarSqlite` y `exportarJson` son equivalentes al estado en memoria.

**Validates: Requirements 4.1, 4.3, 4.4, 4.5, 7.2, 9.5, 10.2**

### Property 8: Texto con caracteres especiales

*Para toda* cadena (incluidas las que contienen `'`, `;`, `--` y `<script>`) usada como nombre o domicilio válido, el valor recuperado es idéntico al guardado y el número de filas de las demás tablas no cambia.

**Validates: Requirements 19.4**

### Property 9: Consentimiento obligatorio y su registro

*Para todo* Donante con datos válidos, `crearDonante` sin consentimiento no guarda nada; con consentimiento guarda `version_privacidad = 'v1.0'` y una `consentimiento_fecha` ISO válida.

**Validates: Requirements 8.3, 8.4**

### Property 10: Unicidad del NIF

*Para todo* Donante ya guardado, crear otro cuyo NIF normalizado coincide devuelve error y deja inalterado el número de Donantes.

**Validates: Requirements 8.8**

### Property 11: Exportación de datos del donante

*Para todo* Donante con cualquier conjunto de Donaciones y Certificados, el JSON de `exportarDonanteJson` contiene sus datos, su consentimiento y exactamente sus Donaciones y Certificados, y ninguno de otros Donantes.

**Validates: Requirements 9.1**

### Property 12: Borrado completo y acotado

*Para todo* Donante, `borrarDonante` elimina su fila y todas sus Donaciones y Certificados, y deja intactos los de los demás Donantes.

**Validates: Requirements 9.3**

### Property 13: Filtros de donaciones

*Para todo* conjunto de Donaciones y todo filtro por ejercicio y/o Donante, `listarDonaciones` devuelve exactamente las Donaciones que cumplen el filtro.

**Validates: Requirements 10.7**

### Property 14: Bloqueo por requisitos del art. 24

*Para todo* contexto de certificado, `comprobarRequisitosArt24` devuelve `cumple = true` si y solo si todos los datos obligatorios del Donante, la Donación y la Entidad son válidos y la Entidad tiene activa la marca Régimen_Ley_49_2002; en caso contrario devuelve `cumple = false` y al menos un incumplimiento por cada requisito fallido.

**Validates: Requirements 11.1, 11.2, 11.4, 11.5, 11.7, 11.8**

### Property 15: Numeración y unicidad de certificados

*Para toda* secuencia de emisiones sobre Donaciones distintas, los números de Certificado son únicos y correlativos; una segunda emisión sobre la misma Donación falla y no crea registros.

**Validates: Requirements 11.9, 11.10**

### Property 16: Código de integridad determinista y sensible

*Para todos* los datos de Certificado, `calcularCodigoIntegridad` devuelve 64 caracteres hexadecimales en minúscula, igual al SHA-256 de la representación canónica calculado con una implementación de referencia; el orden de las claves no lo altera; y modificar cualquier campo produce un código distinto.

**Validates: Requirements 12.1, 12.2, 12.3**

### Property 17: Verificación de integridad

*Para todos* los datos de Certificado, `verificarCodigo` con el código calculado devuelve verdadero y con cualquier código alterado devuelve falso.

**Validates: Requirements 12.5**

### Property 18: Recurrencia fiscal

*Para todo* mapa de importes anuales, `esRecurrente` coincide con un modelo de referencia: hay importe en los ejercicios `e-2`, `e-1` y `e`, y `e-1` es mayor o igual que `e-2` y `e` es mayor o igual que `e-1`.

**Validates: Requirements 14.5**

### Property 19: Deducción fiscal

*Para todo* importe positivo y parámetros válidos, `calcularDeduccion` coincide con un modelo de referencia por tramos (IRPF) o por porcentaje (IS), está entre 0 e importe, y con recurrencia es mayor o igual que sin ella.

**Validates: Requirements 14.2, 14.3, 14.4, 14.8**

### Property 20: Coherencia del Modelo 182

*Para todo* conjunto de Donaciones y ejercicio, `generarModelo182` agrupa las Donaciones de ese ejercicio por Donante, el total es igual a la suma de los importes por Donante, y modificar o añadir Donaciones de otros ejercicios no altera el resultado.

**Validates: Requirements 15.1, 15.3, 15.5**

### Property 21: Exportación CSV segura

*Para todo* conjunto de registros, `exportarModelo182Csv` produce un registro por línea de datos, y ningún campo de texto empieza por `=`, `+`, `-` ni `@` sin prefijo de escape.

**Validates: Requirements 15.4**

### Property 22: Idempotencia del generador SQLite

*Para todo* JSON sintético válido, ejecutar el generador dos veces produce bases con el mismo contenido lógico.

**Validates: Requirements 3.6**

### Cobertura de criterios no cubiertos por propiedades

| Criterios | Estrategia |
|---|---|
| 1.1–1.7, 16.3, 16.4, 16.8–16.10, 16.15, 16.16, 18.4–18.6 | Comprobaciones estáticas, de compilación o revisión manual |
| 2.1–2.6, 3.3, 3.4, 4.2, 4.6–4.9, 5.2–5.5, 11.3, 11.6, 12.4, 13.x | Pruebas de ejemplo e integración con datos sintéticos |
| 3.1, 3.2, 3.5, 5.1, 5.7, 12.6, 14.7, 16.14, 18.1–18.3 | Pruebas de integración y casos límite |
| 6.5, 7.1, 7.3–7.5, 8.1, 8.2, 8.5, 8.7, 9.2, 9.4, 9.6, 10.1, 10.3–10.6, 14.1, 14.6, 15.2, 15.6, 16.1, 16.2, 16.5–16.7, 16.11–16.13, 17.x | Pruebas de componentes con Testing Library y jest-axe |
| 19.1–19.3 | Pruebas estáticas (smoke) sobre `src/` |
