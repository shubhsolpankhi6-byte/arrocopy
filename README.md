# Arrow Escape

Arrow Escape is an Android game built with **React, TypeScript, Vite and Capacitor**.

This repository includes the Android native project. Android Studio is assumed to be installed already; you do **not** need to install Android Studio again.

## 1. Required tools

| Tool | Required version / package |
|---|---|
| Android Studio | Rabbit 3 (2026.2.3) or the installed project-compatible version |
| Node.js | 24 or newer |
| npm | 9 or newer |
| Java JDK | 23 |
| Android SDK Platform | 36 |
| Android SDK Build-Tools | 36.0.0 |
| Android SDK Platform-Tools | Includes `adb` |
| Android Emulator | Required only for emulator testing |
| Gradle | Use the repository's Gradle Wrapper; no global Gradle installation needed |

The committed `package-lock.json` is lockfile version 3. Use `npm ci` rather than `npm install` so the dependency versions remain consistent across machines. Capacitor 9.2.1 and the AdMob plugin in this project require Node.js 24 or newer.

## 2. One-time dependency setup (Windows PowerShell)

Open PowerShell in the cloned project folder. The following block checks the tools and installs missing SDK packages. It does not reinstall Android Studio.

### 2.1 Set up the Android SDK environment

The default Android Studio SDK location is used below. If your SDK is in a different location, change `$Sdk` first.

```powershell
$Sdk = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_HOME = $Sdk
$env:ANDROID_SDK_ROOT = $Sdk
$env:Path = "$Sdk\platform-tools;$Sdk\emulator;$env:Path"

# Find Android SDK Manager (installed through Android Studio's SDK Tools).
$SdkManager = "$Sdk\cmdline-tools\latest\bin\sdkmanager.bat"
if (-not (Test-Path $SdkManager)) {
    Write-Host "Android SDK Command-line Tools are missing."
    Write-Host "Open Android Studio > Settings > Languages & Frameworks > Android SDK > SDK Tools."
    Write-Host "Select Android SDK Command-line Tools (latest), then Apply."
    throw "Install Command-line Tools and rerun this section."
}

# Install the Android SDK components required by this project.
& $SdkManager --sdk_root=$Sdk "platform-tools" "platforms;android-36" "build-tools;36.0.0" "emulator"
if ($LASTEXITCODE -ne 0) { throw "Android SDK package installation failed." }

# Accept SDK licences.
"y" | & $SdkManager --sdk_root=$Sdk --licenses
```

If the SDK Manager path is not present, install **Android SDK Command-line Tools (latest)** from Android Studio's SDK Manager, then rerun the block.

### 2.2 Install Node.js and JDK only if missing

The following commands use Windows Package Manager (`winget`). They install Node.js and Temurin JDK 23 only when a suitable version is not already available. Run PowerShell as a normal user; winget may request confirmation.

```powershell
# Install Node.js 24+ only if the current version is missing or too old.
$NodeMajor = 0
if (Get-Command node -ErrorAction SilentlyContinue) {
    $NodeVersion = (& node --version).Trim()
    if ($NodeVersion -match '^v?(\d+)\.') { $NodeMajor = [int]$Matches[1] }
}
if ($NodeMajor -lt 24) {
    winget install --id OpenJS.NodeJS --exact --source winget
}

# Install JDK 23 only if JAVA_HOME does not point to a working JDK 23.
$Java23Present = $false
if ($env:JAVA_HOME -and (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
    $JavaText = (& "$env:JAVA_HOME\bin\java.exe" -version 2>&1 | Out-String)
    if ($JavaText -match 'version "23\.') { $Java23Present = $true }
}
if (-not $Java23Present) {
    winget install --id EclipseAdoptium.Temurin.23.JDK --exact --source winget
}

Write-Host "If either tool was installed, close and reopen PowerShell before continuing."
```

After installation, set `JAVA_HOME` to the actual JDK 23 installation directory. Example:

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-23.0.x.x-hotspot"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

Replace the example directory with the actual directory on your machine. Verify:

```powershell
node --version
npm --version
java -version
adb version
```

Node must report v24 or newer, npm must report v9 or newer, and Java must report version 23.

## 3. Clone and install project dependencies

```powershell
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <YOUR_REPOSITORY_FOLDER>

# Install the exact dependency tree from package-lock.json.
npm ci

# Build the React/Vite web application.
npm run build

# Copy web assets and synchronize Capacitor's Android plugins.
npx cap sync android
```

Do not delete `package-lock.json`. Commit it together with `package.json`.

## 4. Build the Android APK

```powershell
cd android
.\gradlew.bat assembleDebug
cd ..
```

The APK is generated at:

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

## 5. Start an emulator, install and launch the game

List available Android Virtual Devices:

```powershell
& "$env:ANDROID_HOME\emulator\emulator.exe" -list-avds
```

Start the emulator (the project developer's AVD is named `Pixel_5`; use a name listed on your machine):

```powershell
Start-Process "$env:ANDROID_HOME\emulator\emulator.exe" -ArgumentList "-avd", "Pixel_5"
```

Wait for Android to finish booting, then install and launch:

```powershell
adb wait-for-device
adb install -r ".\android\app\build\outputs\apk\debug\app-debug.apk"
adb shell monkey -p "com.shubh.arrowescape" 1
```

If you are using a physical Android phone, enable Developer Options and USB debugging, connect it by USB, accept the debugging prompt on the phone, then check:

```powershell
adb devices
```

## 6. Common development commands

```powershell
npm run dev
npm run build
npm run lint
npx cap sync android
npx cap open android
```

- `npm run dev` starts the Vite development server.
- `npm run build` creates the production web build in `dist`.
- `npm run lint` runs the TypeScript check configured in this project.
- `npx cap sync android` updates Android web assets and native plugin integration.
- `npx cap open android` opens the Android project in Android Studio.

## 7. Troubleshooting

### `npm ci` reports an unsupported Node version

Install Node.js 24 or newer, close all PowerShell windows, reopen PowerShell and check:

```powershell
node --version
npm --version
where.exe node
where.exe npm
```

If `node` and `npm` resolve from different installations, correct the Windows PATH so the Node.js installation's matching npm is first.

### `JAVA_HOME` is missing or points to the wrong Java version

Set `JAVA_HOME` to the JDK 23 directory and add its `bin` folder to PATH:

```powershell
$env:JAVA_HOME = "<PATH_TO_JDK_23>"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
```

### `adb` is not recognised

```powershell
$env:Path = "$env:ANDROID_HOME\platform-tools;$env:Path"
adb version
adb devices
```

### No emulator or device appears

Start an AVD from Android Studio Device Manager, or connect a phone with USB debugging enabled. Then run `adb devices` again.

### Gradle build fails

Run the Gradle wrapper from the Android project directory:

```powershell
cd android
.\gradlew.bat --version
.\gradlew.bat assembleDebug --stacktrace
cd ..
```

Do not install a separate global Gradle version; the repository wrapper selects the project's Gradle version.

## 8. Repository hygiene and configuration

- Do not commit `node_modules/`, `dist/`, Android build outputs, `.gradle/`, or `android/local.properties`.
- `android/local.properties` contains a machine-specific Android SDK path. Gradle/Android Studio can recreate it on another computer.
- Do not commit signing keys, keystore passwords, API secrets, or private `.env` files.
- `android/app/google-services.json` is not included. Add your own Firebase configuration only if Firebase/Google Services is deliberately configured for your build.
- Before publishing the game under another AdMob account, review and replace the configured AdMob app ID and ad unit IDs with values belonging to that account.
- Keep `package.json` and `package-lock.json` in sync.

## 9. Quick start summary

For a machine where Android Studio, Node.js 24+, JDK 23 and the required Android SDK packages are already installed:

```powershell
npm ci
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
cd ..
```

Then start an emulator and install the APK using the commands in Section 5.
