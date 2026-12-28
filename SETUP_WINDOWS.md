# StoryForge Studio - Windows Build Instructions

## Prerequisites (Windows 11)

### 1. Install Visual Studio Build Tools

```powershell
# Open PowerShell as Normal User (not Admin)
winget install Microsoft.VisualStudio.2022.Community --source winget --silent
```

OR install from: https://visualstudio.microsoft.com/visual-studio-cpp/

### 2. Install Rust

```powershell
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | install
```

### 3. Install Node.js

```powershell
winget install OpenJS.NodeJS.LTS
```

### 4. Install Tauri CLI

```powershell
npm install -g @tauri-apps/cli
```

## Build Commands

```powershell
# Navigate to project
cd /home/hp/Desktop/cloude/storyforge

# Clean previous builds
Remove-Item -Recurse -Force dist, target, node_modules

# Install Node dependencies
npm install

# Build the Tauri Windows application
cargo tauri build
```

## Output Location

After successful build, the Windows installer will be at:
- `./src-tauri/target/release/bundle/msi/storyforge_v0.1.0_x64_en-US.msi`
- `./src-tauri/target/release/bUNDLE/msi/`

## Test the Build

```powershell
# Install the MSI
msiexec /i src-tauri/target/release/bundle/msi/storyforge_v0.1.0_x64_en-US.msi /quiet /norestart

# Launch the app
Start-Process "${env:LOCALAPPDATA}/YourAppBehindTheHorizon.app/StoryForgeStudio.app.exe"
```

## Troubleshooting

### Error: "No module named 'tauri'"
```powershell
npm install
```

### Error: "Rust compilation failed"
- Ensure Visual Studio Build Tools are installed
- Restart terminal after installing Visual Studio
- Try: `rustup update`

### Error: "Bundle step failed"
- Check logs: `log/supply-chain.log`
- Verify Node.js version is 18+
- Check tauri npm module installation: `npm show @tauri-apps/cli version`

### Out of Memory
- Increase Node.js memory: `npm config set memory-limit 8192`
- This is normal on the target RTX 3060 system
