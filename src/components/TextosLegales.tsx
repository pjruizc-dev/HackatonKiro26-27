import { Info } from 'lucide-react';
import type { ReactNode } from 'react';

const H1 = 'mb-4 text-2xl font-bold';
const H2 = 'mb-2 mt-6 text-xl font-bold';
const H3 = 'mb-1 mt-4 text-lg font-semibold';
const P = 'mb-3 max-w-prose';
const UL = 'mb-3 max-w-prose list-disc space-y-1 pl-6';

function AvisoOrientativo() {
  return (
    <p
      className="mb-6 flex max-w-prose items-start gap-3 rounded border-2 border-blue-900 bg-blue-50 p-4"
      role="note"
    >
      <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-blue-900" />
      <span>
        <strong>Texto orientativo.</strong> Este texto pertenece a un prototipo que usa datos 100 %
        sintéticos. No es asesoramiento jurídico y no tiene validez legal.
      </span>
    </p>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <h2 className={H2}>{titulo}</h2>
      {children}
    </>
  );
}

export function TextoAvisoLegal() {
  return (
    <section aria-labelledby="titulo-aviso">
      <h1 id="titulo-aviso" className={H1}>
        Aviso Legal
      </h1>
      <AvisoOrientativo />

      <Seccion titulo="1. Identificación del titular">
        <p className={P}>
          Según la Ley 34/2002, de servicios de la sociedad de la información y de comercio
          electrónico (LSSI-CE), indicamos quién es el titular de este sitio.
        </p>
        <ul className={UL}>
          <li>Titular: una entidad sin ánimo de lucro ficticia, creada solo para este prototipo.</li>
          <li>NIF, domicilio y contacto: no existen. Son datos inventados o no se facilitan.</li>
        </ul>
        <p className={P}>No es una web real. No hay ninguna entidad real detrás de ella.</p>
      </Seccion>

      <Seccion titulo="2. Objeto">
        <p className={P}>
          KiroDonaciones es una demostración. Muestra cómo una entidad podría registrar donaciones y
          emitir certificados fiscales. Todos los datos que ves son sintéticos.
        </p>
      </Seccion>

      <Seccion titulo="3. Condiciones de uso">
        <ul className={UL}>
          <li>Usar la aplicación es gratuito y no exige registro.</li>
          <li>Debes usarla de buena fe y solo para probar el prototipo.</li>
          <li>No introduzcas datos personales reales. Usa solo datos inventados.</li>
          <li>Los certificados que genera no tienen valor ante la Administración.</li>
        </ul>
      </Seccion>

      <Seccion titulo="4. Propiedad intelectual">
        <p className={P}>
          El código, los textos y el diseño del prototipo pertenecen a sus autores. Los logotipos
          que aparecen son de sus respectivos titulares. No se permite usarlos fuera de esta
          demostración sin permiso.
        </p>
      </Seccion>

      <Seccion titulo="5. Responsabilidad">
        <p className={P}>
          El prototipo se ofrece tal cual, sin garantías. Los autores no responden de los daños que
          pueda causar su uso, ni de que los cálculos o certificados sean correctos. No tomes
          decisiones fiscales o legales a partir de lo que muestra.
        </p>
      </Seccion>

      <Seccion titulo="6. Enlaces">
        <p className={P}>
          Si la aplicación enlaza a otras webs, lo hace solo como información. No controlamos esas
          webs y no respondemos de su contenido.
        </p>
      </Seccion>

      <Seccion titulo="7. Ley aplicable">
        <p className={P}>
          Este aviso se rige por la ley española. Para cualquier duda, serían competentes los
          juzgados y tribunales que correspondan según la normativa vigente.
        </p>
      </Seccion>

      <Seccion titulo="8. Aclaración final">
        <p className={P}>
          Esta no es una web real. Este texto es un ejemplo y debería revisarlo un profesional del
          derecho antes de usarse en un proyecto real.
        </p>
      </Seccion>
    </section>
  );
}

export function TextoPrivacidad() {
  return (
    <section aria-labelledby="titulo-privacidad">
      <h1 id="titulo-privacidad" className={H1}>
        Política de Privacidad
      </h1>
      <AvisoOrientativo />
      <p className={P}>
        Versión del texto: <strong>v1.0</strong>. Se basa en el Reglamento (UE) 2016/679 (RGPD) y en
        la Ley Orgánica 3/2018 (LOPDGDD).
      </p>

      <Seccion titulo="1. Responsable del tratamiento">
        <p className={P}>
          El responsable es la entidad sin ánimo de lucro ficticia del prototipo. No tiene datos de
          contacto reales.
        </p>
      </Seccion>

      <Seccion titulo="2. Datos que se tratan">
        <p className={P}>Solo se tratan los datos necesarios (minimización de datos):</p>
        <ul className={UL}>
          <li>Tipo de donante: persona física o jurídica.</li>
          <li>Nombre o razón social.</li>
          <li>NIF o CIF.</li>
          <li>Domicilio fiscal.</li>
          <li>Donaciones: fecha, importe y tipo.</li>
          <li>Consentimiento: su fecha y la versión del texto aceptado (v1.0).</li>
        </ul>
        <p className={P}>En este prototipo todos esos datos son inventados.</p>
      </Seccion>

      <Seccion titulo="3. Finalidad">
        <p className={P}>Los datos sirven para dos cosas:</p>
        <ul className={UL}>
          <li>Emitir certificados de donación según el artículo 24 de la Ley 49/2002.</li>
          <li>
            Disponer de la información necesaria para el Modelo 182 de la Agencia Tributaria, que
            en una entidad real se presentaría con estos datos.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="4. Base jurídica">
        <ul className={UL}>
          <li>Tu consentimiento, según el artículo 6.1.a del RGPD.</li>
          <li>El cumplimiento de una obligación legal, según el artículo 6.1.c del RGPD.</li>
        </ul>
        <p className={P}>Puedes retirar el consentimiento cuando quieras.</p>
      </Seccion>

      <Seccion titulo="5. Conservación">
        <p className={P}>
          Los datos se guardan mientras no los borres. En una entidad real se conservarían durante
          los plazos que exige la normativa fiscal. Después se bloquearían y se suprimirían.
        </p>
      </Seccion>

      <Seccion titulo="6. Destinatarios y transferencias">
        <p className={P}>
          No se ceden datos a terceros. En una entidad real, la Agencia Tributaria recibiría el
          Modelo 182 por obligación legal.
        </p>
        <p className={P}>
          No hay transferencias internacionales. No existe servidor ni backend. Los datos se guardan
          en el almacenamiento local (localStorage) de tu navegador y no salen de él.
        </p>
      </Seccion>

      <Seccion titulo="7. Tus derechos">
        <p className={P}>Tienes estos derechos (ARSULIPO):</p>
        <ul className={UL}>
          <li>Acceso a tus datos.</li>
          <li>Rectificación de datos incorrectos.</li>
          <li>Supresión de tus datos.</li>
          <li>Limitación del tratamiento.</li>
          <li>Oposición al tratamiento.</li>
          <li>Portabilidad: recibir tus datos en un formato común.</li>
          <li>No ser objeto de decisiones automatizadas.</li>
        </ul>
        <h3 className={H3}>Cómo ejercerlos en la aplicación</h3>
        <ul className={UL}>
          <li>Acceso y portabilidad: exporta los datos del donante en un archivo JSON.</li>
          <li>
            Rectificación: en este prototipo no se pueden editar los datos de un donante. Para
            rectificarlos, borra el donante y dalo de alta de nuevo con los datos correctos. La
            ficha de la entidad sí se puede editar.
          </li>
          <li>Supresión: usa la opción de borrar donante.</li>
        </ul>
        <h3 className={H3}>Reclamaciones</h3>
        <p className={P}>
          Si crees que no se respetan tus derechos, puedes reclamar ante la Agencia Española de
          Protección de Datos (AEPD), en www.aepd.es.
        </p>
      </Seccion>

      <Seccion titulo="8. Medidas de seguridad">
        <ul className={UL}>
          <li>Los datos no viajan por Internet ni se envían a ningún servidor.</li>
          <li>El NIF se muestra enmascarado en las listas.</li>
          <li>Los certificados llevan una huella (hash) para detectar cambios.</li>
          <li>Quien use tu navegador puede ver estos datos. Borra los datos al terminar.</li>
        </ul>
      </Seccion>

      <Seccion titulo="9. Cookies y almacenamiento local">
        <p className={P}>
          La aplicación solo usa localStorage, para su funcionamiento técnico y para guardar tus
          preferencias. No usa cookies de seguimiento, ni de publicidad, ni de analítica.
        </p>
      </Seccion>

      <Seccion titulo="10. Versión">
        <p className={P}>Versión del texto: v1.0. Si cambia, se indicará aquí.</p>
      </Seccion>
    </section>
  );
}
