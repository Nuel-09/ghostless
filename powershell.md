# Desktop shortcut for Windows

This script installs the app's dependencies, builds the app, and creates a **Clueeless** icon on your desktop. It also assigns **Ctrl+Alt+C** to the shortcut.

- Double-click the desktop icon or press **Ctrl+Alt+C** to open the app.
- Do either one again while the app is running to close it.

## Setup

1. Install [Node.js](https://nodejs.org/) 22.12 or later, which includes npm.
2. Download or clone this project into a folder where you plan to keep it.
3. Optional: to use the AI assistant, create a file named `.env` in the project folder, next to `package.json`, and add your own settings:

   ```env
   CLUEELESS_AI_API_KEY=your-openrouter-api-key
   CLUEELESS_AI_MODEL=openai/gpt-4o-mini
   ```

4. Open the project folder in File Explorer, right-click an empty area, and choose **Open in Terminal** (on Windows 10, hold **Shift** while right-clicking and choose the PowerShell option). Make sure the terminal is PowerShell and that it opened in the folder containing `package.json`.
5. Run the following command in PowerShell. It runs the entire setup script below as a single block and stops if a step fails:

   ```powershell
   $md = Get-Content -Raw -Encoding UTF8 .\powershell.md; $code = [regex]::Match($md, '(?s)```powershell\r?\n& \{(.*?)```').Groups[0].Value; Invoke-Expression ($code -replace '^```powershell\r?\n', '' -replace '```$', '')
   ```

   Alternatively, copy the entire script below, including the first `& {` line and the final `}` line, paste it into PowerShell, and press **Enter**.

## Script

```powershell
& {
    $ErrorActionPreference = "Stop"
    $project = (Get-Location).ProviderPath

    if (-not (Test-Path -LiteralPath (Join-Path $project "package.json")) -or
        -not (Test-Path -LiteralPath (Join-Path $project "src\main.ts"))) {
        throw "Open PowerShell in the Clueeless project folder (the one containing package.json) and run this script again."
    }

    if (-not (Get-Command node.exe -ErrorAction SilentlyContinue) -or
        -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
        throw "Node.js was not found. Install Node.js 22.12 or later from https://nodejs.org/, then open a new PowerShell window."
    }

    $nodeVersionText = (& node.exe --version).TrimStart("v") -replace "-.*$", ""
    if ([version]$nodeVersionText -lt [version]"22.12.0") {
        throw "Node.js 22.12 or later is required. Installed version: $nodeVersionText"
    }

    $desktop = [Environment]::GetFolderPath("Desktop")
    $shortcutPath = Join-Path $desktop "Clueeless.lnk"
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)

    if (Test-Path -LiteralPath $shortcutPath) {
        $isClueeless = $shortcut.Description -eq "Open or close Clueeless" -or
            ($shortcut.TargetPath -like "*\node_modules\electron\dist\electron.exe" -and
             $shortcut.WorkingDirectory -eq $project)
        if (-not $isClueeless) {
            throw "A different shortcut already exists at $shortcutPath. Rename or remove it, then run this script again."
        }
    }

    Write-Host "Installing dependencies..."
    & npm.cmd install --include=dev
    if ($LASTEXITCODE -ne 0) {
        throw "Installing dependencies failed."
    }

    $electron = Join-Path $project "node_modules\electron\dist\electron.exe"
    $electronPathFile = Join-Path $project "node_modules\electron\path.txt"
    if (-not (Test-Path -LiteralPath $electron) -or
        -not (Test-Path -LiteralPath $electronPathFile)) {
        Write-Host "Downloading Electron..."
        & node.exe (Join-Path $project "node_modules\electron\install.js")
        if ($LASTEXITCODE -ne 0) {
            throw "Downloading Electron failed."
        }
    }

    if (-not (Test-Path -LiteralPath $electron)) {
        throw "Electron was not found at $electron."
    }

    Write-Host "Building Clueeless..."
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) {
        throw "Building Clueeless failed."
    }

    $electron = Join-Path $project "node_modules\electron\dist\electron.exe"
    if (-not (Test-Path -LiteralPath $electron)) {
        throw "Electron was not found at $electron."
    }

    $shortcut.TargetPath = $electron
    $shortcut.Arguments = '"' + $project + '"'
    $shortcut.WorkingDirectory = $project
    $shortcut.IconLocation = "$electron,0"
    $shortcut.Description = "Open or close Clueeless"
    $shortcut.Hotkey = "CTRL+ALT+C"
    $shortcut.Save()

    Write-Host "Desktop shortcut created: $shortcutPath"
    Write-Host "Double-click Clueeless or press Ctrl+Alt+C to open or close the app."
}
```

## Updating or removing the shortcut

Run the script again after updating the app to rebuild it. If you move the project folder, run the script again from the new location.

If **Ctrl+Alt+C** doesn't respond right after setup, sign out of Windows and sign back in. To change the key, right-click the desktop icon, choose **Properties**, and edit **Shortcut key**.

To remove the desktop shortcut, delete the **Clueeless** icon from your desktop. This also removes its keyboard shortcut.
