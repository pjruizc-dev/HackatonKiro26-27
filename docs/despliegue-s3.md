# Despliegue en AWS S3 (Static Website Hosting)

KiroDonaciones es una web estática (React + Vite). El resultado de `npm run build` es la carpeta `dist/`, que se sube a un bucket de S3 con Static Website Hosting. Los datos de la demo son sintéticos y viven en el navegador (`localStorage`) y en `donaciones.sqlite` (solo lectura, ficticio).

> No guardes nunca credenciales de AWS (claves de acceso, tokens, perfiles) en el repositorio.

## 1. Bucket de solo lectura

1. Crea un bucket de S3 (sustituye `<bucket>` por su nombre) en la región elegida.
2. **Bloqueo de acceso público:** para que el sitio web sea accesible sin autenticación hay que desactivar "Block all public access" **solo en este bucket de demo, que contiene únicamente datos sintéticos**. No lo hagas en buckets con datos reales ni a nivel de cuenta.
3. Aplica esta política de bucket, con un único permiso de lectura de objetos:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "LecturaPublicaSitioEstatico",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::<bucket>/*"
    }
  ]
}
```

La política no concede `s3:ListBucket`, `s3:PutObject` ni `s3:DeleteObject` al público.

## 2. Static Website Hosting

En el bucket: **Propiedades → Static website hosting → Habilitar**.

- Tipo de alojamiento: *Host a static website*.
- Documento de índice: `index.html`.
- Documento de error (opcional): `index.html`.

La URL aparece al final de la pestaña Propiedades, con la forma `http://<bucket>.s3-website-<region>.amazonaws.com`.

## 3. Pasos de despliegue

1. Instala dependencias y compila:

   ```powershell
   npm install
   npm run build
   ```

2. Configura AWS CLI con `aws configure` o con IAM Identity Center (SSO, `aws configure sso`). Las credenciales quedan en tu equipo (`~/.aws`), nunca en el repositorio.
3. Despliega con el script (parámetros: `-Bucket`, `-Region`, `-Perfil`, `-SimularEjecucion`):

   ```powershell
   ./src/scripts/deploy-s3.ps1 -Bucket <nombre> -Region <region> -Perfil <perfil>
   ```

   También puedes definir el bucket por variable de entorno:

   ```powershell
   $env:KIRO_S3_BUCKET = "<nombre>"
   ./src/scripts/deploy-s3.ps1
   ```

4. Para ver qué se haría sin modificar nada en S3, añade `-SimularEjecucion`:

   ```powershell
   ./src/scripts/deploy-s3.ps1 -Bucket <nombre> -SimularEjecucion
   ```

5. Abre la URL del endpoint website y comprueba la aplicación.

## 4. Usuario o rol de despliegue con permisos mínimos

El usuario o rol que ejecuta el despliegue solo necesita listar el bucket, subir objetos y borrar los obsoletos. Ejemplo con placeholders:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListarBucket",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<bucket>"
    },
    {
      "Sid": "SubirYBorrarObjetos",
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::<bucket>/*"
    }
  ]
}
```

Usa SSO o credenciales temporales de un rol siempre que sea posible, y evita claves de acceso de larga duración.

## 5. Avisos

- El endpoint de Static Website Hosting solo sirve por **HTTP**. Este prototipo no usa CloudFront, por lo que no hay HTTPS ni dominio propio. Para producción habría que añadir CloudFront con un certificado y restringir el bucket con Origin Access Control.
- La aplicación es estática: no hay servidor ni base de datos remota. Los datos que introduce cada usuario se guardan en el `localStorage` de su navegador.
- Los datos de la demo son ficticios. No subas datos personales ni NIF reales.
- El cálculo fiscal y los textos legales son orientativos.
