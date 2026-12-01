# Builds dist/immerse-<version>.zip (an Immerse folder, for Load unpacked) and
# dist/immerse-store-<version>.zip (manifest at the top level, for the Chrome Web Store).
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$v = (Get-Content "$root\manifest.json" -Raw | ConvertFrom-Json).version
$stage = Join-Path ([IO.Path]::GetTempPath()) "immerse-$([guid]::NewGuid())"
$dir = "$stage\Immerse"
New-Item -ItemType Directory -Force $dir, "$root\dist" | Out-Null
Copy-Item "$root\manifest.json", "$root\*.js", "$root\*.html", "$root\icons", "$root\blocker", "$root\LICENSE" $dir -Recurse
Compress-Archive -Force "$dir\*" "$root\dist\immerse-store-$v.zip"
New-Item -ItemType Directory "$dir\tools" | Out-Null
Copy-Item "$root\tools\ctrl-tab.ahk" "$dir\tools"
Copy-Item "$root\README.md", "$root\PRIVACY.md" $dir
Compress-Archive -Force $dir "$root\dist\immerse-$v.zip"
Remove-Item -Recurse -Force $stage
Get-Item "$root\dist\immerse-$v.zip", "$root\dist\immerse-store-$v.zip"
