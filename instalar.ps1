# Instala el tema y los mods en este ordenador. Se puede repetir: también actualiza.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File instalar.ps1
param([string]$Repo = 'Javi7142/claude-arrecife')

# Dentro de la app de escritorio, Claude Code dice dónde está su ejecutable.
$claude = $env:CLAUDE_CODE_EXECPATH
if (-not $claude) {
  $found = Get-Command claude -ErrorAction SilentlyContinue
  if ($found) { $claude = $found.Source }
}
if (-not $claude) {
  Write-Output 'ERROR: no encuentro Claude Code. Abre una sesión en la pestaña Code de la app y pide a Claude que ejecute este instalador.'
  exit 1
}

function Invoke-Step([string]$What, [string[]]$Arguments, [switch]$MayFail) {
  Write-Output "> $What"
  & $claude @Arguments
  if ($LASTEXITCODE -ne 0 -and -not $MayFail) {
    Write-Output "ERROR: ha fallado «$What»."
    exit 1
  }
}

# Añadir un catálogo que ya está puede fallar: no importa, luego se actualiza.
Invoke-Step 'Catálogo oficial de Anthropic' @('plugin', 'marketplace', 'add', 'anthropics/claude-plugins-official') -MayFail
Invoke-Step 'Catálogo de mis mods' @('plugin', 'marketplace', 'add', $Repo) -MayFail
Invoke-Step 'Actualizar el catálogo oficial' @('plugin', 'marketplace', 'update', 'claude-plugins-official')
Invoke-Step 'Actualizar mis mods' @('plugin', 'marketplace', 'update', 'mods-propios')

$mods = 'theme-examples@claude-plugins-official', 'tema-completo@mods-propios', 'tema-por-defecto@mods-propios', 'agentes@mods-propios'
foreach ($mod in $mods) {
  Invoke-Step "Instalar $mod" @('plugin', 'install', $mod, '--scope', 'user')
  Invoke-Step "Actualizar $mod" @('plugin', 'update', $mod) -MayFail
}

Write-Output ''
Write-Output 'Listo. Abre una sesión nueva en la pestaña Code: el arrecife sale solo. El panel de agentes se abre con /agentes.'
