<#
  Baixa e otimiza as artes oficiais da VALORANT-API para a pasta assets/.
    - Sem parametros: baixa so o que falta (por exemplo, um agente novo).
    - Com -Force: baixa tudo de novo.
  Uma imagem com erro nao interrompe as outras; os erros aparecem no final (codigo de saida 1).
  Seguranca:
    - Somente HTTPS e somente os hosts valorant-api.com / media.valorant-api.com.
    - UUIDs e slots validados antes de virarem caminho (impede path traversal).
    - Cada arquivo precisa ser PNG valido (assinatura) e ter no maximo 8 MB.
    - Escreve em arquivo temporario e so depois substitui o definitivo.
#>
[CmdletBinding()]
param([switch]$Force)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.Net.Http, System.Drawing

$root   = Split-Path -Parent $PSScriptRoot
$assets = [IO.Path]::GetFullPath((Join-Path $root 'assets'))
$allowedHosts = @('valorant-api.com', 'media.valorant-api.com')
$uuidRe  = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
$slotsOk = @('ability1', 'ability2', 'grenade', 'passive')
$pistols = @('Classic', 'Shorty', 'Frenzy', 'Ghost', 'Bandit', 'Sheriff')
$maxBytes = 8MB
$pngSig = [byte[]](0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)
$stats  = @{ Saved = 0; Kept = 0 }
$errors = New-Object System.Collections.Generic.List[string]

$client = New-Object System.Net.Http.HttpClient
$client.Timeout = [TimeSpan]::FromSeconds(30)
$client.DefaultRequestHeaders.UserAgent.ParseAdd('valorant-pistol-buy-guide/1.0')

function Assert-SafeUrl([string]$url) {
    $u = [Uri]$url
    if ($u.Scheme -ne 'https' -or $allowedHosts -notcontains $u.Host.ToLowerInvariant()) {
        throw "URL bloqueada: $url"
    }
    return $u
}

function Get-Json([string]$url) {
    $u = Assert-SafeUrl $url
    $txt = $client.GetStringAsync($u).GetAwaiter().GetResult()
    return ($txt | ConvertFrom-Json).data
}

function Resolve-SafePath([string]$relative) {
    $full = [IO.Path]::GetFullPath((Join-Path $assets $relative))
    if (-not $full.StartsWith($assets + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        throw "Caminho fora de assets/: $relative"
    }
    return $full
}

function Get-PngBytes([string]$url) {
    $u = Assert-SafeUrl $url
    $resp = $client.GetAsync($u).GetAwaiter().GetResult()
    try {
        if (-not $resp.IsSuccessStatusCode) { throw "HTTP $([int]$resp.StatusCode) em $url" }
        $len = $resp.Content.Headers.ContentLength
        if ($len -and $len -gt $maxBytes) { throw "Arquivo grande demais: $url" }
        $bytes = $resp.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
    } finally { $resp.Dispose() }
    if ($bytes.Length -gt $maxBytes -or $bytes.Length -lt 8) { throw "Tamanho invalido: $url" }
    for ($i = 0; $i -lt 8; $i++) { if ($bytes[$i] -ne $pngSig[$i]) { throw "Nao e PNG: $url" } }
    return , $bytes
}

function Write-ResizedPng([byte[]]$bytes, [string]$dest, [int]$maxW, [int]$maxH) {
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dest) | Out-Null
    $tmp = "$dest.tmp"
    $ms = New-Object IO.MemoryStream(, $bytes)
    $src = [Drawing.Image]::FromStream($ms)
    try {
        $r = [Math]::Min($maxW / [double]$src.Width, $maxH / [double]$src.Height)
        if ($r -ge 1) {
            [IO.File]::WriteAllBytes($tmp, $bytes)
        } else {
            $nw = [Math]::Max(1, [int][Math]::Round($src.Width * $r))
            $nh = [Math]::Max(1, [int][Math]::Round($src.Height * $r))
            $bmp = New-Object Drawing.Bitmap($nw, $nh, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
            try {
                $g = [Drawing.Graphics]::FromImage($bmp)
                $g.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $g.DrawImage($src, 0, 0, $nw, $nh)
                $g.Dispose()
                $bmp.Save($tmp, [Drawing.Imaging.ImageFormat]::Png)
            } finally { $bmp.Dispose() }
        }
    } finally { $src.Dispose(); $ms.Dispose() }
    Move-Item -Force $tmp $dest
}

function Save-Png([string]$url, [string]$relative, [int]$maxW, [int]$maxH) {
    if ([string]::IsNullOrWhiteSpace($url)) { return }
    try {
        $dest = Resolve-SafePath $relative
        if (-not $Force -and (Test-Path -LiteralPath $dest)) { $stats.Kept++; return }
        Write-ResizedPng (Get-PngBytes $url) $dest $maxW $maxH
        $stats.Saved++
    } catch {
        $errors.Add("${relative}: $($_.Exception.Message)")
    }
}

try {
    $agents = @(Get-Json 'https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=en-US' | Where-Object {
        if ($_.uuid -match $uuidRe) { $true } else { Write-Warning "UUID de agente ignorado: $($_.uuid)"; $false }
    })
    foreach ($a in $agents) {
        Save-Png $a.displayIcon "agents/$($a.uuid)/displayicon.png" 144 144
        $portrait = if ($a.fullPortrait) { $a.fullPortrait } else { $a.bustPortrait }
        Save-Png $portrait "agents/$($a.uuid)/fullportrait.png" 900 760
        Save-Png $a.background "agents/$($a.uuid)/background.png" 420 520
        foreach ($ab in $a.abilities) {
            $slot = ([string]$ab.slot).ToLowerInvariant()
            if ($slotsOk -contains $slot) {
                Save-Png $ab.displayIcon "agents/$($a.uuid)/abilities/$slot/displayicon.png" 96 96
            }
        }
    }

    # Sao so 4 funcoes para todos os agentes: cada icone e baixado uma vez.
    $roles = @($agents | Where-Object { $_.role -and $_.role.uuid -match $uuidRe } | ForEach-Object { $_.role } | Sort-Object uuid -Unique)
    foreach ($role in $roles) { Save-Png $role.displayIcon "agents/roles/$($role.uuid)/displayicon.png" 48 48 }

    $weapons = @(Get-Json 'https://valorant-api.com/v1/weapons?language=en-US' | Where-Object { $pistols -contains $_.displayName -and $_.uuid -match $uuidRe })
    foreach ($w in $weapons) { Save-Png $w.displayIcon "weapons/$($w.uuid)/displayicon.png" 300 140 }

    $gear = @(Get-Json 'https://valorant-api.com/v1/gear?language=en-US' | Where-Object { $_.shopData.cost -le 800 -and $_.uuid -match $uuidRe })
    foreach ($g in $gear) { Save-Png $g.displayIcon "gear/$($g.uuid)/displayicon.png" 96 96 }
} finally {
    $client.Dispose()
}

Write-Host "Concluido: $($stats.Saved) imagens baixadas, $($stats.Kept) ja existiam em assets/ (use -Force para baixar de novo)."
if ($errors.Count -gt 0) {
    foreach ($e in $errors) { Write-Warning $e }
    Write-Host "$($errors.Count) imagem(ns) com erro. Rode de novo para tentar so as que faltam." -ForegroundColor Yellow
    exit 1
}
