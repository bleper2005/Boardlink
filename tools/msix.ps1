# Packs the built Windows app as an MSIX for the Microsoft Store.
# The Store signs the package itself, so no code-signing certificate is needed.
#
# Reserve the app name in Partner Center first; its "Product identity" page gives the three
# values below.
#
#   npm run tauri build
#   powershell -File tools/msix.ps1 -IdentityName "12345Publisher.Boardlink" `
#       -Publisher "CN=XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" -PublisherDisplayName "Your name"
param(
  [Parameter(Mandatory)] [string]$IdentityName,
  [Parameter(Mandatory)] [string]$Publisher,
  [Parameter(Mandatory)] [string]$PublisherDisplayName
)
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$conf = Get-Content "$root\src-tauri\tauri.conf.json" -Raw | ConvertFrom-Json
$version = "$($conf.version).0"
$exe = "$root\src-tauri\target\release\boardlink.exe"
if (-not (Test-Path $exe)) { throw "Build the app first: npm run tauri build" }

$makeappx = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" |
  Sort-Object FullName | Select-Object -Last 1
if (-not $makeappx) { throw "makeappx.exe not found. Install the Windows SDK." }

$stage = "$root\src-tauri\target\msix"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory "$stage\Assets" | Out-Null
Copy-Item $exe "$stage\boardlink.exe"
$icons = "$root\src-tauri\icons"
Copy-Item "$icons\Square44x44Logo.png", "$icons\Square150x150Logo.png", "$icons\StoreLogo.png" "$stage\Assets"

$xml = @"
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">
  <Identity Name="$IdentityName" Publisher="$Publisher" Version="$version" ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName>Boardlink</DisplayName>
    <PublisherDisplayName>$PublisherDisplayName</PublisherDisplayName>
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Resources>
    <Resource Language="en-us" />
  </Resources>
  <Applications>
    <Application Id="Boardlink" Executable="boardlink.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="Boardlink"
        Description="Play on chess sites with your electronic chessboard"
        BackgroundColor="transparent"
        Square150x150Logo="Assets\Square150x150Logo.png"
        Square44x44Logo="Assets\Square44x44Logo.png" />
    </Application>
  </Applications>
  <Capabilities>
    <Capability Name="internetClient" />
    <rescap:Capability Name="runFullTrust" />
    <DeviceCapability Name="bluetooth" />
  </Capabilities>
</Package>
"@
[IO.File]::WriteAllText("$stage\AppxManifest.xml", $xml, (New-Object Text.UTF8Encoding $false))

$out = "$root\src-tauri\target\release\bundle\Boardlink_$($conf.version)_x64.msix"
& $makeappx.FullName pack /o /d $stage /p $out | Select-Object -Last 3
if ($LASTEXITCODE -ne 0) { throw "makeappx failed" }
Write-Host "Created $out"
