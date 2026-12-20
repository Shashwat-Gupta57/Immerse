# Builds one zip per extension, ready for the Chrome Web Store (manifest at the top level):
# dist/immerse-tab-switcher-<version>.zip and dist/immerse-site-blocker-<version>.zip
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
New-Item -ItemType Directory -Force "$root\dist" | Out-Null
foreach ($name in 'tab-switcher', 'site-blocker') {
  $v = (Get-Content "$root\$name\manifest.json" -Raw | ConvertFrom-Json).version
  $zip = "$root\dist\immerse-$name-$v.zip"
  # store/ holds listing images and text, not part of the extension
  Compress-Archive -Force (Get-ChildItem "$root\$name" -Exclude store, PRIVACY.md) $zip
  Get-Item $zip
}
