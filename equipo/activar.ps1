param([switch]$SoloLocales)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$agentDir = Join-Path $projectRoot '.codex/agents'
$skillDir = Join-Path $projectRoot '.agents/skills'

function Install-LocalFile($source, $destination) {
  if (Test-Path -LiteralPath $destination) {
    if ((Get-FileHash -LiteralPath $source).Hash -ne (Get-FileHash -LiteralPath $destination).Hash) {
      throw "Existe una version diferente en $destination. Revisa las diferencias antes de continuar."
    }
    return
  }
  [IO.Directory]::CreateDirectory((Split-Path -Parent $destination)) | Out-Null
  [IO.File]::Copy($source, $destination, $false)
}

foreach ($agent in Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'agents') -Filter '*.toml') {
  Install-LocalFile $agent.FullName (Join-Path $agentDir $agent.Name)
}
$seoEntry = 'cyber-seo-local/SKILL.md'
Install-LocalFile (Join-Path $PSScriptRoot "skills/$seoEntry") (Join-Path $skillDir $seoEntry)
Write-Output 'Perfiles locales y skill de SEO preparados.'
if ($SoloLocales) { return }

$codexDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
$installer = Join-Path $codexDir 'skills/.system/skill-installer/scripts/install-skill-from-github.py'
if (!(Test-Path -LiteralPath $installer)) { throw "Instalador de skills de Codex no encontrado en $installer" }
$sources = [ordered]@{
  'skills/caveman' = 'JuliusBrussee/caveman'
  'plugins/stitch-utilities/skills/enhance-prompt' = 'google-labs-code/stitch-skills'
  'skills/.curated/security-best-practices' = 'openai/skills'
}
foreach ($entry in $sources.GetEnumerator()) {
  $name = Split-Path -Leaf $entry.Key
  if (Test-Path -LiteralPath (Join-Path $skillDir "$name/SKILL.md")) {
    Write-Output "Ya presente: $name"
    continue
  }
  & python $installer --repo $entry.Value --path $entry.Key --dest $skillDir
  if ($LASTEXITCODE -ne 0) { throw "No se pudo instalar $name. Reintenta tras revisar el error." }
}
Write-Output 'Abre una nueva sesion de Codex en el proyecto para cargar el equipo.'
