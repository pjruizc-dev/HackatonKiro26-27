import { jsPDF } from 'jspdf';
import type { Certificado, DatosCertificado } from '../types/certificado';
import { TEXTO_ART16, TEXTO_IRREVOCABLE } from './certificado';

const MARGEN = 20;
const ANCHO_PAGINA = 210;
const ALTO_PAGINA = 297;
const ANCHO_TEXTO = ANCHO_PAGINA - 2 * MARGEN;

function formatearFecha(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

function formatearEuros(centimos: number): string {
  return (
    new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
    }).format(centimos / 100)
  );
}

/** Genera el PDF del certificado (texto plano, sin marcas de tiempo variables). */
export function generarPdf(certificado: Certificado, datos: DatosCertificado): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: false });
  doc.setProperties({
    title: `Certificado de donativo ${certificado.numero}`,
    subject: 'Certificado de donativo (art. 24 Ley 49/2002)',
    creator: 'Prototipo de donaciones',
  });
  // Fecha de creación fija para que la regeneración sea determinista.
  doc.setCreationDate(new Date(0));

  let y = MARGEN;

  const salto = (alto: number): void => {
    if (y + alto > ALTO_PAGINA - MARGEN) {
      doc.addPage();
      y = MARGEN;
    }
  };

  const parrafo = (texto: string, tam = 11, negrita = false): void => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(tam);
    const lineas: string[] = doc.splitTextToSize(texto, ANCHO_TEXTO);
    const alto = tam * 0.5;
    for (const linea of lineas) {
      salto(alto);
      doc.text(linea, MARGEN, y);
      y += alto;
    }
  };

  const seccion = (titulo: string): void => {
    y += 4;
    salto(10);
    parrafo(titulo, 12, true);
    y += 1;
  };

  parrafo('Certificado de donativo (art. 24 Ley 49/2002)', 16, true);
  y += 3;
  parrafo(`Certificado n.º ${certificado.numero}`);
  parrafo(`Fecha de emisión: ${formatearFecha(datos.fechaEmision)}`);

  seccion('Entidad donataria');
  parrafo(`Denominación: ${datos.entidad.denominacion}`);
  parrafo(`NIF: ${datos.entidad.nif}`);
  parrafo(`Domicilio: ${datos.entidad.domicilio}`);
  y += 2;
  parrafo(TEXTO_ART16);

  seccion('Donante');
  parrafo(`Nombre o razón social: ${datos.donante.nombre}`);
  parrafo(`NIF: ${datos.donante.nif}`);
  parrafo(`Domicilio: ${datos.donante.domicilio}`);

  seccion('Donación');
  parrafo('Tipo: donación dineraria');
  parrafo(`Fecha: ${formatearFecha(datos.donacion.fecha)}`);
  parrafo(`Importe: ${formatearEuros(datos.donacion.importeCentimos)}`);
  parrafo(`Forma de pago: ${datos.donacion.formaPago}`);

  seccion('Destino del donativo');
  parrafo(datos.donacion.destino);

  seccion('Irrevocabilidad');
  parrafo(TEXTO_IRREVOCABLE);

  seccion('Código de integridad (SHA-256)');
  const codigo = certificado.codigoIntegridad;
  const mitad = Math.ceil(codigo.length / 2);
  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  for (const parte of [codigo.slice(0, mitad), codigo.slice(mitad)]) {
    salto(5);
    doc.text(parte, MARGEN, y);
    y += 5;
  }

  y += 8;
  salto(8);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.text('Documento de prototipo con datos sintéticos', MARGEN, y);

  return doc.output('blob');
}

/** Imprime el PDF mediante un iframe oculto; limpia la URL y el iframe después. */
export function imprimirPdf(pdf: Blob): void {
  const url = URL.createObjectURL(pdf);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.tabIndex = -1;

  let limpio = false;
  const limpiar = (): void => {
    if (limpio) return;
    limpio = true;
    URL.revokeObjectURL(url);
    iframe.remove();
  };

  iframe.onload = () => {
    const ventana = iframe.contentWindow;
    if (!ventana) {
      limpiar();
      return;
    }
    ventana.addEventListener('afterprint', limpiar);
    try {
      ventana.focus();
      ventana.print();
    } catch {
      limpiar();
      return;
    }
    // Respaldo si el navegador no emite afterprint.
    setTimeout(limpiar, 60000);
  };

  iframe.src = url;
  document.body.appendChild(iframe);
}
