<p align="center">
  <img src="images/aws-logo.png" alt="Logotipo de AWS" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/cfp-logo.png" alt="Logotipo de Campus Digital FP" height="60">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="images/apser-logo.png" alt="Logotipo de Apser" height="60">
</p>

# Hackathon Kiro AWS × Campus Digital FP

*Briefing interno*


## 1. El reto

### Reto: Donaciones económicas con certificado fiscal

Las ONG y entidades sociales hacen una labor enorme con recursos muy ajustados, y gran parte de su tiempo se va en tareas que la tecnología puede simplificar, como gestionar donaciones y sus certificados fiscales. En este hackathon, cada participante o pareja construye con Kiro un prototipo web funcional, siguiendo un método profesional que parte de las especificaciones.

Objetivo: aplicación para que una ONG registre las donaciones en dinero que recibe y emita certificados válidos para que las personas donantes se deduzcan la donación en el IRPF.

### 2.1. Niveles del reto

| **Nivel** | **Qué significa** |
|---|---|
| **Núcleo obligatorio** | Lo que debe funcionar sí o sí. Está pensado para completarse en el tiempo de desarrollo. |
| **Mejoras** | Funcionalidades que suman puntos una vez que el núcleo funciona. |
| **Desafío** | Para quien vaya más rápido y quiera llegar más lejos. |

*Completa primero el núcleo obligatorio: las mejoras y el desafío solo puntúan si el núcleo funciona.*

### 2.2. Funcionalidades

#### Núcleo obligatorio

- Ficha de la entidad: denominación, NIF y acogida al régimen fiscal de la Ley 49/2002.
- Alta de donantes: nombre y apellidos o razón social, NIF y domicilio fiscal.
- Registro de donaciones en dinero: fecha, importe y forma de pago.
- Certificado individual de una donación en versión imprimible, con el contenido del artículo 24 de la Ley 49/2002:
  - NIF y datos de identificación de la persona donante y de la entidad.
  - Mención de que la entidad está incluida entre las beneficiarias del mecenazgo.
  - Fecha e importe de la donación.
  - Carácter irrevocable de la donación.

#### Mejoras

- Certificado anual que agrupe las donaciones de un ejercicio.
- Exportación a PDF.
- Donaciones periódicas e histórico por donante.

#### Desafío

- Simulador de la deducción en el IRPF según la normativa vigente, que detecte a los donantes recurrentes.
- Exportación de los datos para el modelo 182, la declaración informativa de donativos.

### 2.3. Diseño accesible y responsive

Ambos requisitos son obligatorios en su nivel mínimo. Los extras suman puntos.

| **Requisito** | **Mínimo obligatorio** | **Extras** |
|---|---|---|
| **Accesibilidad (WCAG 2.1 AA)** | Uso completo con el teclado y foco visible, contraste de 4,5:1, etiquetas en los formularios, texto alternativo en las imágenes, encabezados correctos e idioma de la página. | Comprobación con lector de pantalla, ampliación al 200 %, lectura en voz alta con la voz del navegador, alto contraste, lectura fácil y reducción del movimiento. |
| **Diseño responsive** | Se ve correctamente en un móvil (desde 320 px) y en el escritorio, sin desplazamiento horizontal, con botones cómodos de pulsar. | Vista para tableta, y tablas y gráficos adaptados a pantallas pequeñas. |

*Consejo: fija los criterios mínimos de accesibilidad en una regla de proyecto (steering) de Kiro desde el principio. Así se cumplen solos en cada pantalla que generes.*

### 2.4. Entregables a subir a Github

1. Prototipo funcionando en local y demo en vivo, en el ordenador y en vista móvil.
2. Carpeta de especificaciones de Kiro.
3. Ficheros md de skills y steerings de Kiro.
4. Scripts de procesamiento y creación del prototipo siguiendo buenas prácticas de limpieza, modularidad y seguridad (evitar contraseñas, secrets, api keys, etc.)
   - (Opcional) Usar Github Pages o herramientas como Streamlit Cloud para publicar el prototipo creado
5. Datos sintéticos utilizados en la demo (ficticios: sin datos personales ni NIF reales).
6. Fichero README con las instrucciones para arrancar la aplicación y la lista de comprobación de accesibilidad y de diseño responsive.
7. Pitch de 3 minutos: a quién ayuda, qué problema resuelve, cómo se ha construido y qué impacto tiene.

### 2.5. Reglas comunes

- **Desarrollo spec driven:** el proyecto se construye a partir de especificaciones (requisitos, diseño y lista de tareas) y se entrega la carpeta de especificaciones. Se valora usar reglas de proyecto (steering) para fijar convenciones, idioma y criterios de accesibilidad, y automatizaciones (hooks) para generar tests o documentación. Se permiten frameworks y librerías de código abierto.
- **Protección de datos (RGPD, LOPDGDD y LSSI):** aviso legal y política de privacidad enlazados en todas las páginas, información básica y casilla de consentimiento sin marcar en los formularios, y solo los datos necesarios. Los textos legales pueden partir de un borrador de Kiro, indicando que son orientativos. Extras: registro de la versión aceptada, consulta/exportación/borrado de datos propios, datos ocultos parcialmente en listados y contraseñas cifradas.
- **Datos sintéticos:** todos los datos de la demo deben ser ficticios. No se pueden usar datos personales reales ni NIF reales.
- **Parejas:** en caso de participar por parejas, ambos miembros deben poder explicar cómo se ha construido la solución con Kiro.

## 3. Agenda del día (15-dic · 8:30–13:30)

| **Hora** | **Dur.** | **Bloque** | **Descripción** |
|---|---|---|---|
| **08:30–08:45** | 15 min | **Apertura** | Bienvenida institucional (Campus Digital FP + AWS + Apser). |
| **08:45–09:00** | 15 min | **Briefing del reto** | Detalle del problema, criterios de evaluación y entregables. Recordatorio rápido de Kiro (kick-off realizado el día anterior) |
| **09:00–12:00** | 3 h | **Desarrollo del hackathon** | Ideación, arquitectura, desarrollo de la solución, testing final, preparación de la demo |
| **12:00–12:10** | 10 min | **Entrega soluciones** | Entrega de soluciones a Github |
| **12:10–12:30** | 20 min | **Filtrado AWS** | Filtrado de las soluciones entregadas para seleccionar las finalistas / Sesión Apser. |
| **12:30–12:55** | 25 min | **Presentaciones** | Soluciones finalistas presentan (2–3 min/solución: pitch) |
| **12:55–13:10** | 15 min | **Deliberación** | El jurado evalúa las soluciones finalistas. |
| **13:10–13:30** | 20 min | **Premios y cierre** | **Anuncio de ganadores y entrega de premios por Luis Mariano Mallada Bolea (DG de Planificación, Centros y FP). Foto de grupo** |

## 4. Criterios de evaluación

La evaluación ponderada se aplica a cada participante o pareja finalista sobre los entregables del punto 2.4.

| **Criterio** | **Peso** | **Qué se valora** |
|---|---|---|
| **Uso de IDE y especificaciones** | 20 % | Calidad de los requisitos y del diseño, trazabilidad entre especificación y código, uso de steering, hooks y del chat de IA en todo el proceso (ver punto 2.5). |
| **Funcionalidad** | 25 % | Que funcionen las funcionalidades del reto (incluida la validez del certificado), la robustez y la calidad del código. |
| **Accesibilidad y diseño responsive** | 20 % | Cumplimiento de los requisitos del punto 2.3 y extras incorporados. |
| **Protección de datos** | 10 % | Cumplimiento del requisito de protección de datos del punto 2.5 y extras incorporados. |
| **Impacto social** | 10 % | Utilidad real para una entidad social y foco en las personas. |
| **Presentación** | 15 % | Claridad del pitch, demo con datos realistas y respuestas al jurado. |

*Regla del núcleo obligatorio: la funcionalidad se valora sobre el núcleo obligatorio (hasta el 80 % de su peso). Las mejoras y el desafío completan el 20 % restante. Si el núcleo no funciona, las mejoras no puntúan.*


---

# KiroDonaciones: guía del prototipo

## 5. Requisitos y arranque en local

Requisitos: Node.js 20 o superior y npm.

```bash
npm install          # instala dependencias
npm run dev          # arranca el servidor local (Vite), normalmente en http://localhost:5173
npm run generar-db   # genera data/donaciones.sqlite y public/data/donaciones.sqlite desde data/datos-sinteticos.json
npm run build        # comprueba tipos (tsc) y compila a dist/
npm test             # ejecuta los tests (vitest, una sola pasada)
```

## 6. Despliegue seguro en AWS S3

La web es estática y se publica con Static Website Hosting de S3. Resumen:

- Bucket de demo (solo datos sintéticos) con política de **solo lectura**: único permiso `s3:GetObject` sobre `arn:aws:s3:::<bucket>/*`.
- Compilar con `npm run build` y subir `dist/` con `./src/scripts/deploy-s3.ps1 -Bucket <nombre>` (o `$env:KIRO_S3_BUCKET`). `-SimularEjecucion` muestra lo que haría sin cambiar nada.
- El usuario o rol de despliegue tiene permisos mínimos (`s3:ListBucket`, `s3:PutObject`, `s3:DeleteObject`).
- Nunca se guardan credenciales en el repositorio (`aws configure` o SSO).

Guía completa, con las políticas JSON: [docs/despliegue-s3.md](docs/despliegue-s3.md).

## 7. Uso de Kiro en el proyecto

### Steering (`.kiro/steering`)

Los tres archivos se incluyen siempre (`inclusion: always`):

| Archivo | Qué regula |
|---|---|
| `accesibilidad-responsive.md` | WCAG 2.1 AA, responsive desde 320 px y extras de accesibilidad (alto contraste, tamaño de texto, voz, movimiento reducido, lectura fácil). |
| `rgpd-y-datos.md` | RGPD, LOPDGDD y LSSI: textos legales, consentimiento, derechos del interesado, NIF enmascarado y datos sintéticos. |
| `seguridad-y-arquitectura.md` | Consultas parametrizadas, prohibición de `innerHTML`, integridad del certificado (art. 24 Ley 49/2002), cero secretos, despliegue en S3 y estructura de `src/`. |

### Specs (`.kiro/specs/kirodonaciones`)

- `requirements.md`: requisitos del prototipo.
- `design.md`: diseño técnico y propiedades de corrección.
- `tasks.md`: plan de implementación por tareas.

### Hooks (`.kiro/hooks`)

- `validar-tests-nucleo.kiro.hook`: al editar `src/services/**/*.ts`, pide ejecutar `npm test` y proponer correcciones.
- `auditoria-a11y-seguridad.kiro.hook`: al editar `src/components/**/*.tsx`, audita accesibilidad, XSS y RGPD contra los tres steering.

### MCP

El servidor `src/scripts/mcp-sqlite-server.mjs` da acceso de solo lectura a la base SQLite con dos herramientas:

- `resumen_donaciones`: número de donaciones, total por ejercicio y total global.
- `listar_donantes`: donantes con NIF enmascarado; parámetro opcional `limite` (1 a 100).

Entrada en `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "kirodonaciones-sqlite": {
      "command": "node",
      "args": ["src/scripts/mcp-sqlite-server.mjs"],
      "disabled": false,
      "autoApprove": ["resumen_donaciones", "listar_donantes"]
    }
  }
}
```

## 8. Lista de comprobación de accesibilidad (WCAG 2.1 AA) y responsive

Marca cada casilla tras verificarla.

- [ ] **Idioma:** `<html lang="es">`. Verifica: inspecciona `index.html` o el elemento `<html>` en las herramientas del navegador.
- [ ] **Un único `h1` y encabezados ordenados.** Verifica: en la consola, `document.querySelectorAll('h1').length` devuelve 1 en cada vista; no se saltan niveles.
- [ ] **Salto al contenido:** primer Tab muestra "Saltar al contenido principal" y Enter mueve el foco al contenido.
- [ ] **Uso completo con teclado:** se puede hacer todo con Tab, Shift+Tab, Enter, Espacio y Escape, sin trampas de foco.
- [ ] **Foco visible:** cada elemento interactivo muestra un contorno claro al recibir el foco con el teclado.
- [ ] **Contraste:** texto 4,5:1 y elementos gráficos 3:1. Verifica: selector de color de las DevTools o Lighthouse, también con alto contraste.
- [ ] **Formularios con `label`:** cada campo tiene `<label htmlFor>`. Verifica: al pulsar la etiqueta, el foco va al campo.
- [ ] **Errores accesibles:** los mensajes usan `role="alert"` y el campo apunta a ellos con `aria-describedby`. Verifica: envía el formulario vacío con un lector de pantalla o inspecciona el DOM.
- [ ] **Imágenes y iconos:** `alt` descriptivo o `aria-hidden="true"` si son decorativos.
- [ ] **Áreas táctiles de 44 × 44 px:** botones y enlaces principales. Verifica: inspecciona el tamaño en modo móvil de las DevTools.
- [ ] **Tablas a tarjetas en móvil:** a 320 px los listados se muestran como tarjetas legibles.
- [ ] **Alto contraste:** el conmutador cambia el tema y se conserva al recargar.
- [ ] **Tamaño de texto y zoom al 200 %:** el control de tamaño funciona y, con zoom 200 % del navegador, no se pierde contenido ni funcionalidad.
- [ ] **Lectura en voz alta:** el botón "Leer en voz alta" lee el contenido en español (`speechSynthesis`).
- [ ] **Movimiento reducido:** con `prefers-reduced-motion: reduce` (DevTools → Rendering) no hay animaciones ni transiciones.
- [ ] **Lectura fácil:** frases cortas y vocabulario sencillo en textos y mensajes.
- [ ] **320 px sin scroll horizontal:** en modo móvil con ancho 320 px, `document.documentElement.scrollWidth <= window.innerWidth` en cada vista.
- [ ] **Tableta y escritorio:** la maquetación se adapta a 768 px y a pantalla ancha.
- [ ] **Pruebas automáticas:** `npm test` (incluye jest-axe) sin errores.

## 9. Mejoras futuras

- **Instantánea del certificado:** guardar una instantánea JSON de `DatosCertificado` al emitir cada certificado (columna nueva en la tabla `certificados`) y verificar o regenerar el PDF desde esa instantánea. Así, editar la entidad o el donante no afectaría a verificaciones anteriores. Hoy el código de verificación se recalcula con los datos actuales.

## 10. Seguridad y RGPD (resumen)

- Datos 100 % sintéticos: sin personas ni NIF reales.
- Consultas SQLite parametrizadas, sin concatenar valores en el SQL.
- Sin `innerHTML` ni `dangerouslySetInnerHTML`; validación de entradas (NIF/CIF, fechas, importes).
- Código de verificación del certificado con SHA-256.
- NIF enmascarado en listados; el dato completo solo se muestra al emitir el certificado.
- Aviso legal y política de privacidad enlazados en todas las vistas, y casilla de consentimiento sin marcar.
- Sin secretos ni credenciales en el repositorio.

> **Aviso:** el cálculo fiscal (simulador de IRPF, modelo 182) y los textos legales son **orientativos**. No sustituyen el asesoramiento profesional ni la normativa vigente.
