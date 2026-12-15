---
inclusion: always
---
# Protección de Datos (RGPD, LOPDGDD, LSSI) y Datos Sintéticos

## Cumplimiento obligatorio en todas las pantallas
- Incluir un pie de página visible en todas las vistas con enlaces funcionales a **Aviso Legal** y **Política de Privacidad** (indicando explícitamente que son textos orientativos del prototipo).
- Minimización de datos: solicitar únicamente los datos estrictamente necesarios para emitir el certificado fiscal (art. 24 Ley 49/2002).
- En el formulario de alta de donantes: mostrar capa básica informativa de protección de datos y una **casilla de consentimiento desmarcada por defecto**, obligatoria para guardar.

## Extras de privacidad implementados
- Registrar en SQLite la **fecha ISO y versión de privacidad aceptada** (1.0) por cada donante.
- **Ocultación parcial** del NIF en listados (*****678A), mostrando el dato completo solo al emitir el certificado o bajo acción explícita.
- Derechos del interesado: botones por donante para **consultar/exportar sus datos en JSON** y **borrar sus datos** de la base local.
- **Datos 100 % sintéticos:** Prohibido usar nombres reales, direcciones reales o NIF reales en data/ o en capturas.
