<#
  Auditoria antes do push (compativel com Windows PowerShell 5.1 e PowerShell 7 / Linux CI).
  Sai com codigo 1 se encontrar segredo, dado local, falha de seguranca no site ou arquivo invalido.

  Olha TODOS os arquivos da pasta, porque o envio pelo site do GitHub nao respeita o .gitignore.
  Se o problema estiver num arquivo que o git ja ignora, vira aviso em vez de falha.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$fails = New-Object System.Collections.Generic.List[string]
$warns = New-Object System.Collections.Generic.List[string]

$hasGit = (Test-Path -LiteralPath (Join-Path $root '.git')) -and [bool](Get-Command git -ErrorAction SilentlyContinue)
$ignored = @{}
function Add-Finding([string]$relative, [string]$message) {
    if ($hasGit -and -not $ignored.ContainsKey($relative)) {
        git -C $root check-ignore -q -- $relative
        $ignored[$relative] = ($LASTEXITCODE -eq 0)
    }
    if ($ignored[$relative]) { $warns.Add("$message [ignorado pelo git; nao envie pelo site do GitHub]") }
    else { $fails.Add($message) }
}

$files = @(Get-ChildItem -LiteralPath $root -Recurse -File -Force | ForEach-Object {
    [pscustomobject]@{
        Path      = $_.FullName
        Relative  = $_.FullName.Substring($root.Length + 1) -replace '\\', '/'
        Extension = $_.Extension.ToLowerInvariant()
        Length    = $_.Length
    }
} | Where-Object { $_.Relative -notmatch '^(\.git|node_modules)/' })
$assetFiles = @($files | Where-Object { $_.Relative -like 'assets/*' })
$binaryExts = @('.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.pdf', '.zip')
$textFiles = @($files | Where-Object { $binaryExts -notcontains $_.Extension -and $_.Length -lt 5MB })

function Get-Line([string]$text, [int]$index) { return ($text.Substring(0, $index) -split "`n").Count }

# 1. Sinks perigosos de XSS / execucao dinamica no JavaScript
$sinks = @(
    'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document\.write',
    '\beval\s*\(', 'new\s+Function\s*\(', 'setTimeout\s*\(\s*[''"]',
    'setInterval\s*\(\s*[''"]', 'javascript:', '\.cssText\s*=', 'setAttribute\s*\(\s*[''"]style[''"]'
)

# 2. Senhas, chaves, enderecos, portas e dados locais, em qualquer arquivo de texto (inclusive neste)
$patterns = [ordered]@{
    'Chave Riot/Henrik API'    = '\b(RGAPI|HDEV)-[0-9a-fA-F-]{20,}'
    'Chave Anthropic/OpenAI'   = '\bsk-[A-Za-z0-9_-]{20,}'
    'Chave Google'             = 'AIza[0-9A-Za-z_-]{35}'
    'Chave AWS'                = '\b(AKIA|ASIA)[0-9A-Z]{16}\b'
    'Token GitHub'             = '\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})'
    'Token GitLab'             = '\bglpat-[A-Za-z0-9_-]{20,}'
    'Token Slack'              = '\bxox[abeoprs]-[A-Za-z0-9-]{10,}'
    'Webhook do Discord'       = 'discord(app)?\.com/api/webhooks/\d+/[A-Za-z0-9_-]+'
    'Bot do Telegram'          = '\b\d{8,10}:[A-Za-z0-9_-]{35}\b'
    'Chave Stripe'             = '\b[rs]k_(live|test)_[A-Za-z0-9]{16,}'
    'Chave Supabase'           = '\bsb(p|_secret|_publishable)_[A-Za-z0-9_-]{20,}'
    'Token JWT'                = '\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.'
    'Chave privada'            = '-----BEGIN [A-Z ]*PRIVATE KEY-----'
    'Senha dentro de URL'      = '\b[a-z][a-z0-9+.-]*://[^/\s:@''"]+:[^/\s:@''"]+@'
    'Senha ou chave no codigo' = '(?i)\b(password|passwd|pwd|senha|secret|segredo|api[_-]?key|chave[_-]?api|access[_-]?key|(access|auth|refresh)[_-]?token|client[_-]?secret)["'']?\s*[:=]\s*["''][^"'']{6,}["'']'
    'Senha sem aspas'          = '(?i)^[\s>*-]*(?:set\s+|export\s+|\$env:)?"?[\w.-]*(?:password|passwd|pwd|senha|secret|segredo|token|api[_-]?key)["*]*\s*[:=][\s*]*[^\s"''`<>(){}\[\];,]{6,}\s*$'
    'Senha em conexao'         = '(?i)[;\s"''](?:password|passwd|pwd|senha)\s*=\s*[^;\s"''(){}]{4,}\s*;'
    'Cabecalho de acesso'      = '(?i)\b(?:Bearer|Basic)\s+(?=\S*[\d=])[A-Za-z0-9+/_.=-]{16,}'
    'Endereco de banco ou servidor' = '(?i)\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|mssql|amqps?|s?ftp|ssh|smtps?|imaps?|ldaps?|rdp|vnc|wss?)://[a-z0-9]'
    'Endereco da propria maquina' = '(?i)\blocalhost\b|\[::1\]'
    'Endereco IP'              = '(?<![\w.])(?<!(?:vers\S{1,2}o|version)\s)(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\w.])'
    'Host com porta'           = '(?i)\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?<!\.(?:js|css|html?|ps1|bat|md|json|ya?ml|txt|svg)):\d{2,5}\b'
    'Numero de porta'          = '(?i)(?<![a-z])(?:[a-z]+_)*(?:port|porta)["'']?(?:\s*[:=]\s*|\s+)["'']?\d{2,5}\b|\.listen\(\s*\d{2,5}'
    'Caminho local'            = '(?i)\b[A-Z]:\\{1,4}[^\s\\/:*?"<>|]|\b[A-Z]:/[^/\s"]|file:/{3}|/Users/[a-z0-9._-]+/|/home/[a-z0-9._-]+/'
    'Pasta de rede'            = '(?i)(^|[\s"''(=])\\\\[a-z0-9][a-z0-9._-]+\\[a-z0-9$]'
    'E-mail'                   = '(?i)\b(?!git@github\.com)[a-z0-9._%+-]+@(?!users\.noreply\.github\.com|example\.)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}\b'
}

foreach ($f in $textFiles) {
    $text = [IO.File]::ReadAllText($f.Path)
    if ($f.Extension -eq '.js') {
        foreach ($s in $sinks) {
            foreach ($m in [regex]::Matches($text, $s)) { $fails.Add("Sink perigoso '$s' em $($f.Relative):$(Get-Line $text $m.Index)") }
        }
    }
    foreach ($name in $patterns.Keys) {
        foreach ($m in [regex]::Matches($text, $patterns[$name], 'Multiline')) {
            Add-Finding $f.Relative "$name em $($f.Relative):$(Get-Line $text $m.Index)"
        }
    }
}

# 3. Arquivos que nunca devem ser publicados
$forbiddenExts = @('.pem', '.key', '.pfx', '.p12', '.exe', '.dll', '.msi', '.zip', '.log', '.tmp')
foreach ($f in $files) {
    $name = ($f.Relative -split '/')[-1]
    if ($forbiddenExts -contains $f.Extension -or $name -match '^\.env(?!\.example$)' -or $name -like 'valorant-buy-guide-backup*.json') {
        Add-Finding $f.Relative "Arquivo sensivel/proibido: $($f.Relative)"
    } elseif ($f.Relative -match '(^|/)(\.claude|\.codex|\.cursor|\.vscode|\.idea)/|(^|/)(CLAUDE\.local\.md|\.aider)') {
        Add-Finding $f.Relative "Configuracao local de editor/IA: $($f.Relative)"
    }
}

# 4. HTML: CSP obrigatoria, sem script/style/handler inline, links externos seguros
$html = [IO.File]::ReadAllText((Join-Path $root 'index.html'))
if ($html -notmatch 'http-equiv="Content-Security-Policy"') { $fails.Add('CSP ausente em index.html') }
foreach ($bad in "'unsafe-inline'", "'unsafe-eval'", "script-src \*", "default-src \*", "http://") {
    if ($html -match $bad) { $fails.Add("CSP/HTML inseguro: contem $bad") }
}
if ($html -notmatch 'name="referrer"\s+content="no-referrer"') { $fails.Add('Meta referrer=no-referrer ausente em index.html') }
if ($html -notmatch "require-trusted-types-for 'script'") { $warns.Add('Trusted Types nao exigido na CSP') }
if ([regex]::IsMatch($html, '<script(?![^>]*\bsrc=)[^>]*>', 'IgnoreCase')) { $fails.Add('Script inline encontrado em index.html') }
if ([regex]::IsMatch($html, '<style\b', 'IgnoreCase')) { $fails.Add('Bloco <style> inline encontrado em index.html') }
if ([regex]::IsMatch($html, '\son[a-z]+\s*=', 'IgnoreCase')) { $fails.Add('Handler inline (on*=) encontrado em index.html') }
if ([regex]::IsMatch($html, '\sstyle\s*=', 'IgnoreCase')) { $fails.Add('Atributo style inline encontrado em index.html') }
foreach ($m in [regex]::Matches($html, '(?:src|href)="(https?:)?//([^"/]+)')) {
    $fails.Add("Recurso externo carregado diretamente no HTML: $($m.Groups[2].Value)")
}
foreach ($m in [regex]::Matches($html, '<a\b[^>]*target="_blank"[^>]*>', 'IgnoreCase')) {
    if ($m.Value -notmatch 'rel="[^"]*noopener' -or $m.Value -notmatch 'rel="[^"]*noreferrer') {
        $fails.Add("Link target=_blank sem rel='noopener noreferrer': $($m.Value)")
    }
}
foreach ($m in [regex]::Matches($html, '(?:src|href)="([^"]+\.(?:js|css|svg))"')) {
    if (-not (Test-Path -LiteralPath (Join-Path $root $m.Groups[1].Value))) { $fails.Add("Referencia quebrada em index.html: $($m.Groups[1].Value)") }
}

# 5. CSS: nada de fora do site e nenhum arquivo citado em falta
foreach ($f in $textFiles | Where-Object { $_.Extension -eq '.css' }) {
    $css = [IO.File]::ReadAllText($f.Path)
    if ($css -match '@import') { $fails.Add("@import encontrado em $($f.Relative)") }
    foreach ($m in [regex]::Matches($css, 'url\(\s*[''"]?([^''")]+)', 'IgnoreCase')) {
        $target = $m.Groups[1].Value
        if ($target -match '^(?:[a-z][a-z0-9+.-]*:|//)') { $fails.Add("Recurso externo em $($f.Relative): $target") }
        elseif (-not (Test-Path -LiteralPath (Join-Path (Split-Path -Parent $f.Path) $target))) { $fails.Add("Referencia quebrada em $($f.Relative): $target") }
    }
}

# 6. Binarios, conferidos pela assinatura: assets/ so PNG, docs/ so JPG sem metadados, fonts/ so WOFF2 (mais a licenca)
function Get-Signature([string]$path, [int]$count) {
    $stream = [IO.File]::OpenRead($path)
    try { $head = New-Object byte[] $count; [void]$stream.Read($head, 0, $count) } finally { $stream.Dispose() }
    return [BitConverter]::ToString($head)
}
if (-not $assetFiles.Count) { $warns.Add('assets/ vazia ou ausente: o site vai buscar as imagens originais, mais pesadas, na VALORANT-API') }
foreach ($f in $assetFiles) {
    if ($f.Extension -ne '.png') { $fails.Add("Arquivo nao-PNG em assets/: $($f.Relative)"); continue }
    if ($f.Length -lt 64 -or $f.Length -gt 8MB) { $fails.Add("Tamanho suspeito em assets/: $($f.Relative) ($($f.Length) B)"); continue }
    if ((Get-Signature $f.Path 8) -ne '89-50-4E-47-0D-0A-1A-0A') { $fails.Add("Assinatura PNG invalida: $($f.Relative)") }
}
foreach ($f in $files | Where-Object { $_.Relative -like 'docs/*' }) {
    if ($f.Extension -ne '.jpg' -or $f.Length -gt 1MB -or (Get-Signature $f.Path 3) -ne 'FF-D8-FF') { $fails.Add("Arquivo inesperado em docs/: $($f.Relative)"); continue }
    if ([Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($f.Path)) -match 'Exif|http://ns\.adobe\.com|Photoshop') { $fails.Add("Foto com metadados (pode ter local e aparelho): $($f.Relative)") }
}
foreach ($f in $files | Where-Object { $_.Relative -like 'fonts/*' -and $_.Extension -ne '.txt' }) {
    if ($f.Extension -ne '.woff2' -or $f.Length -gt 1MB -or (Get-Signature $f.Path 4) -ne '77-4F-46-32') { $fails.Add("Arquivo inesperado em fonts/: $($f.Relative)") }
}

Write-Host "Arquivos de texto auditados: $($textFiles.Count) | PNGs verificados em assets/: $($assetFiles.Count)"
foreach ($w in $warns) { Write-Host "AVISO: $w" -ForegroundColor Yellow }
if ($fails.Count -gt 0) {
    foreach ($f in $fails) { Write-Host "FALHA: $f" -ForegroundColor Red }
    Write-Host "Resultado: $($fails.Count) falha(s). Corrija antes de publicar." -ForegroundColor Red
    exit 1
}
Write-Host 'Resultado: APROVADO - nenhuma senha, chave, porta, dado local ou arquivo invalido encontrado.' -ForegroundColor Green
exit 0
