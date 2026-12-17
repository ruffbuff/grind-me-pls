param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference='Stop'
if(Test-Path -LiteralPath $Destination){throw 'Use a new engine directory'}
$engine=(New-Item -ItemType Directory -Path $Destination).FullName
$zip=Join-Path $env:TEMP ("pob-"+[guid]::NewGuid()+".zip")
$repo='PathOfBuildingCommunity/PathOfBuilding-PoE2'
function Get-VerifiedResource($Url,$File,$Hash) {
 curl.exe -fsSL --retry 2 -H "Accept: application/octet-stream" -o $File $Url
 if($LASTEXITCODE -or (Get-FileHash -LiteralPath $File).Hash -ne $Hash){throw "Error verifying $Url"}
}
$release=Invoke-RestMethod "https://api.github.com/repos/$repo/releases/tags/v0.26.0"
$asset=$release.assets | Where-Object name -eq 'PathOfBuildingCommunity-PoE2-Portable.zip'
Get-VerifiedResource $asset.url $zip '4DFB354FAA4BE433D7DE7B48478B406C591117D24DAAB57D10A6DB9D0FF96358'
tar.exe -xf $zip -C $engine '*.lua' '*.dll' '*.tgf' '*.xml' '*.md' '*.txt' '*.json'
if($LASTEXITCODE){throw 'PoB extraction failed'}
Remove-Item -LiteralPath $zip
$src="https://raw.githubusercontent.com/$repo/v0.26.0/src"
Get-VerifiedResource "$src/HeadlessWrapper.lua" "$engine/HeadlessWrapper.lua" 'C23402983EE99E683108F3DA7182A67837FD76BF3594AE5CB91906CE691E16AD'
Get-VerifiedResource "$src/_SimpleGraphic.def.lua" "$engine/_SimpleGraphic.def.lua" '2466CF30B4EBD7633A499374AACBA812DC8093C679C6158E47FA8E023E5957FE'
Copy-Item "$PSScriptRoot/calculate.lua" $engine
rustc "$PSScriptRoot/runner.rs" -o "$engine/calc.exe"
if($LASTEXITCODE){throw 'rustc failed'}
if(Test-Path "$engine/calc.pdb"){Remove-Item -LiteralPath "$engine/calc.pdb"}
