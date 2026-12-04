# Exportiert ein OneNote-Notizbuch (nur lesend) nach import\onenote\
# Je Seite: <Abschnitt>\<Nr>_<Titel>\page.xml + Bilder (bild_1.png ...) + text.txt
# Andere Notizbücher als "Rezepte" bekommen den Namen vorn am Abschnittsordner ("Cocktails - Gin Cocktail").
# index.json wird ergänzt: Einträge anderer Notizbücher bleiben stehen.
# Aufruf: powershell -File tools\onenote-export.ps1 [-Notebook Cocktails]
param(
  [string]$Notebook = "Rezepte",
  [string]$Ziel = (Join-Path $PSScriptRoot "..\import\onenote")
)
$ErrorActionPreference = "Stop"
function Get-SafeName([string]$s) { ($s -replace '[\\/:*?"<>|]', '_').Trim().TrimEnd('.') -replace '\s+', ' ' }

$on = New-Object -ComObject OneNote.Application
[string]$xml = ""; $on.GetHierarchy("", 4, [ref]$xml); [xml]$h = $xml
$nb = $h.SelectNodes("//*[local-name()='Notebook' and @name='$Notebook']")[0]
if (-not $nb) { throw "Notizbuch '$Notebook' nicht gefunden" }

$index = @()
foreach ($sec in $nb.SelectNodes(".//*[local-name()='Section']")) {
  $i = 0
  foreach ($p in $sec.SelectNodes("./*[local-name()='Page']")) {
    $i++
    $titel = if ($p.name) { $p.name } else { "Ohne Titel" }
    $abschnitt = if ($Notebook -eq "Rezepte") { Get-SafeName $sec.name } else { Get-SafeName "$Notebook - $($sec.name)" }
    $dir = Join-Path $Ziel (Join-Path $abschnitt ("{0:D3}_{1}" -f $i, (Get-SafeName $titel)))
    if ($dir.Length -gt 200) { $dir = $dir.Substring(0, 200) }
    New-Item -ItemType Directory -Force $dir | Out-Null
    [string]$c = ""; $on.GetPageContent($p.ID, [ref]$c, 1); [xml]$px = $c
    $n = 0
    foreach ($img in $px.SelectNodes("//*[local-name()='Image']")) {
      $data = $img.SelectSingleNode("./*[local-name()='Data']")
      if (-not $data) { continue }
      $n++; $ext = if ($img.format) { $img.format } else { "png" }
      [IO.File]::WriteAllBytes((Join-Path $dir "bild_$n.$ext"), [Convert]::FromBase64String($data.InnerText))
      $data.InnerText = "bild_$n.$ext"
    }
    $px.Save((Join-Path $dir "page.xml"))
    $text = ($px.SelectNodes("//*[local-name()='T']") | ForEach-Object {
      ($_.InnerText -replace '<br\s*/?>', "`n" -replace '<[^>]+>', '') -replace '&nbsp;', ' ' -replace '&amp;', '&' }) -join "`n"
    [IO.File]::WriteAllText((Join-Path $dir "text.txt"), $text, [Text.Encoding]::UTF8)
    $index += [pscustomobject]@{ notizbuch = $Notebook; abschnitt = $sec.name; titel = $titel; ordner = $dir.Substring($Ziel.Length + 1)
      bilder = $n; textZeichen = $text.Length; erstellt = $p.dateTime; geaendert = $p.lastModifiedTime }
  }
}
$idxPfad = Join-Path $Ziel "index.json"
if (Test-Path $idxPfad) {
  $roh = Get-Content $idxPfad -Raw -Encoding utf8 | ConvertFrom-Json
  $alt = $roh | Where-Object { $(if ($_.notizbuch) { $_.notizbuch } else { "Rezepte" }) -ne $Notebook }
  $index = @($alt) + $index
}
$neu = $index | Where-Object { $(if ($_.notizbuch) { $_.notizbuch } else { "Rezepte" }) -eq $Notebook }
$index | ConvertTo-Json -Depth 3 | Out-File (Join-Path $Ziel "index.json") -Encoding utf8
"Exportiert ($Notebook): $(@($neu).Count) Seiten, $(($neu | Measure-Object bilder -Sum).Sum) Bilder"
"Nur Bild, kaum Text (<80 Zeichen): $(@($neu | Where-Object { $_.textZeichen -lt 80 }).Count) Seiten"
