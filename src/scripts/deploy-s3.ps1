<#
.SYNOPSIS
    Publica la carpeta dist/ en un bucket de Amazon S3 (sitio estático).

.DESCRIPTION
    Sincroniza dist/ con s3://<bucket> usando AWS CLI. Las credenciales se toman
    únicamente de la configuración de AWS CLI del usuario (aws configure, SSO o
    variables de entorno del usuario). Este script NO contiene secretos.

.PARAMETER Bucket
    Nombre del bucket. Por defecto, la variable de entorno KIRO_S3_BUCKET.

.PARAMETER Region
    Región de AWS (opcional).

.PARAMETER Perfil
    Perfil de AWS CLI (opcional).

.PARAMETER SimularEjecucion
    Usa --dryrun: muestra lo que se haría sin modificar el bucket.

.EXAMPLE
    npm run build
    ./src/scripts/deploy-s3.ps1 -Bucket mi-bucket -SimularEjecucion
#>
[CmdletBinding()]
param(
    [string]$Bucket = $env:KIRO_S3_BUCKET,
    [string]$Region,
    [string]$Perfil,
    [switch]$SimularEjecucion
)

$ErrorActionPreference = 'Stop'

function Fallar([string]$mensaje) {
    Write-Error $mensaje -ErrorAction Continue
    exit 1
}

# 1. Bucket informado
if ([string]::IsNullOrWhiteSpace($Bucket)) {
    Fallar 'Debe indicar el bucket con -Bucket o con la variable de entorno KIRO_S3_BUCKET.'
}

# 2. Validación estricta del nombre (evita inyección de argumentos): 3-63 caracteres,
#    minúsculas, números, puntos y guiones; empieza y termina con letra o número.
if ($Bucket -cnotmatch '^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$') {
    Fallar 'Nombre de bucket no válido: use de 3 a 63 caracteres (minúsculas, números, puntos y guiones).'
}

# Región y perfil: mismo criterio de seguridad
if ($Region -and $Region -cnotmatch '^[a-z0-9-]{2,30}$') {
    Fallar 'Región no válida.'
}
if ($Perfil -and $Perfil -cnotmatch '^[A-Za-z0-9._-]{1,64}$') {
    Fallar 'Perfil de AWS CLI no válido.'
}

# 3. Existe dist/index.html (relativo a la raíz del repositorio)
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$dist = Join-Path $raiz 'dist'
if (-not (Test-Path -LiteralPath (Join-Path $dist 'index.html') -PathType Leaf)) {
    Fallar 'No existe dist/index.html. Ejecute primero "npm run build".'
}

# 4. AWS CLI disponible
if (-not (Get-Command aws -ErrorAction SilentlyContinue)) {
    Fallar 'No se encuentra AWS CLI (comando "aws"). Instálela y configure sus credenciales con "aws configure" o SSO.'
}

# Argumentos comunes (como array, sin Invoke-Expression)
$destino = "s3://$Bucket"
$comunes = @()
if ($Region) { $comunes += @('--region', $Region) }
if ($Perfil) { $comunes += @('--profile', $Perfil) }
if ($SimularEjecucion) { $comunes += '--dryrun' }

function Ejecutar-Sync([string[]]$argumentos, [string]$descripcion) {
    Write-Host $descripcion
    & aws @argumentos
    if ($LASTEXITCODE -ne 0) {
        Fallar "Falló la sincronización con S3 (código $LASTEXITCODE)."
    }
}

# 5a. Recursos con nombre con hash (assets): caché larga e inmutable
$argsAssets = @('s3', 'sync', "$dist\", $destino, '--delete',
    '--exclude', 'index.html',
    '--cache-control', 'public,max-age=31536000,immutable') + $comunes
Ejecutar-Sync $argsAssets "Sincronizando recursos estáticos con $destino ..."

# 5b. index.html: sin caché para que los despliegues se vean de inmediato
$argsIndex = @('s3', 'sync', "$dist\", $destino,
    '--exclude', '*', '--include', 'index.html',
    '--cache-control', 'no-cache') + $comunes
Ejecutar-Sync $argsIndex 'Sincronizando index.html (sin caché) ...'

Write-Host "Despliegue finalizado en $destino."
