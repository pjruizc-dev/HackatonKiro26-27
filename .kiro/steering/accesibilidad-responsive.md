---
inclusion: always
---
# Accesibilidad (WCAG 2.1 AA) y Diseño Responsive

## Requisitos mínimos obligatorios
- Atributo lang="es" en <html> y estructura semántica (header, 
av, main, section, ooter) con un único <h1> por vista y jerarquía ordenada (h2, h3).
- Uso completo con teclado (Tab, Enter, Escape), enlace "Saltar al contenido principal" y foco visible de alto contraste (ocus-visible:outline-3).
- Contraste mínimo de color 4.5:1 en texto normal y 3:1 en elementos gráficos.
- Todos los campos de formulario deben tener <label htmlFor="..."> explícito y mensajes de error asociados con ria-describedby y ole="alert".
- Todas las imágenes/iconos informativos llevan atributo lt descriptivo (y ria-hidden="true" si son decorativos).
- Responsive mobile-first desde 320 px sin desplazamiento horizontal, con botones táctiles cómodos (mínimo 44x44 px) y tablas adaptadas a tarjetas en pantallas pequeñas.

## Extras de accesibilidad obligatorios en el prototipo
- Conmutador persistente de **Alto Contraste** y ajuste de **tamaño de texto** (compatible con zoom al 200 %).
- Botón **Leer en voz alta** en español mediante window.speechSynthesis.
- Respeto a prefers-reduced-motion y textos redactados en **lectura fácil** (frases cortas y claras).
