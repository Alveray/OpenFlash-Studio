import { HostOS, OemDriverProfile, ParsedBootImage } from '../types/device';
import { OEM_DRIVER_PROFILES } from '../data/catalog';

export function detectHostOS(): HostOS {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mac')) return 'macos';
  if (ua.includes('linux')) return 'linux';
  return 'windows';
}

export function generateDriverInstallerScript(os: HostOS, oem: OemDriverProfile | 'all'): {
  filename: string;
  mimeType: string;
  commandHint: string;
  content: string;
} {
  const selectedProfiles = oem === 'all' ? OEM_DRIVER_PROFILES : [oem];

  if (os === 'windows') {
    const vidList = selectedProfiles.map((p) => p.vendorIdHex.replace('0x', '').toUpperCase()).join('", "');
    const content = `# OpenFlash Studio — Automated Windows USB Driver & WinUSB Provisioner
# Run in PowerShell as Administrator
$ErrorActionPreference = "Stop"

Write-Host "==> Checking Administrator privileges..." -ForegroundColor Cyan
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Error "Please right-click and 'Run with PowerShell' as Administrator."
  exit 1
}

$WorkDir = "$env:TEMP\\openflash-drivers"
New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null

Write-Host "==> Stopping conflicting local adb.exe daemon so WebUSB can claim interfaces..." -ForegroundColor Cyan
Get-Process -Name "adb" -ErrorAction SilentlyContinue | Stop-Process -Force

Write-Host "==> Downloading official Google USB Driver (ADB + Fastboot WinUSB)..." -ForegroundColor Cyan
$GoogleZip = "$WorkDir\\usb_driver_latest.zip"
Invoke-WebRequest -Uri "https://dl.google.com/android/repository/latest_usb_driver_windows.zip" -OutFile $GoogleZip
Expand-Archive -Path $GoogleZip -DestinationPath "$WorkDir\\google_usb" -Force

Write-Host "==> Installing INF drivers via pnputil..." -ForegroundColor Cyan
Get-ChildItem "$WorkDir\\google_usb" -Filter "*.inf" -Recurse | ForEach-Object {
  pnputil /add-driver $_.FullName /install
}

Write-Host "==> Downloading Android Platform-Tools (adb & fastboot)..." -ForegroundColor Cyan
$ToolsZip = "$WorkDir\\platform-tools.zip"
Invoke-WebRequest -Uri "https://dl.google.com/android/repository/platform-tools-latest-windows.zip" -OutFile $ToolsZip
Expand-Archive -Path $ToolsZip -DestinationPath "C:\\Android" -Force

$CurrentPath = [Environment]::GetEnvironmentVariable("Path", "Machine")
if ($CurrentPath -notlike "*C:\\Android\\platform-tools*") {
  [Environment]::SetEnvironmentVariable("Path", "$CurrentPath;C:\\Android\\platform-tools", "Machine")
}

Write-Host "==> Target USB Vendor IDs configured: ${vidList}" -ForegroundColor Green
Write-Host "==> Scanning attached Android USB devices..." -ForegroundColor Cyan
Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -match "VID_(${selectedProfiles.map((p) => p.vendorIdHex.replace('0x', '').toUpperCase()).join('|')})" } | Format-Table Status, Class, FriendlyName, InstanceId -AutoSize

Write-Host "Driver setup complete. Reconnect your phone in Fastboot or USB Debugging mode." -ForegroundColor Green
`;
    return {
      filename: oem === 'all' ? 'openflash-drivers-windows.ps1' : `openflash-${oem.id}-windows.ps1`,
      mimeType: 'text/plain',
      commandHint: 'Right-click downloaded .ps1 -> Run with PowerShell (Admin)',
      content,
    };
  }

  if (os === 'linux') {
    const udevLines = selectedProfiles
      .map(
        (p) =>
          `# ${p.vendorName}\nSUBSYSTEM=="usb", ATTR{idVendor}=="${p.linuxUdevVendor}", MODE="0666", GROUP="plugdev", TAG+="uaccess"`
      )
      .join('\n');

    const content = `#!/usr/bin/env bash
set -euo pipefail

echo "==> OpenFlash Studio: Automated Linux udev & Platform-Tools Setup"

if ! command -v adb >/dev/null 2>&1 || ! command -v fastboot >/dev/null 2>&1; then
  echo "==> Installing android-tools (adb & fastboot)..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update && sudo apt-get install -y adb fastboot usbutils
  elif command -v dnf >/dev/null 2>&1; then
    sudo dnf install -y android-tools usbutils
  elif command -v pacman >/dev/null 2>&1; then
    sudo pacman -Sy --noconfirm android-tools usbutils
  fi
fi

echo "==> Stopping local adb daemon so browser WebUSB can claim device interfaces..."
adb kill-server 2>/dev/null || true

echo "==> Writing /etc/udev/rules.d/51-android.rules..."
sudo tee /etc/udev/rules.d/51-android.rules >/dev/null <<'EOF'
${udevLines}
EOF

sudo chmod a+r /etc/udev/rules.d/51-android.rules
sudo groupadd -f plugdev
sudo usermod -aG plugdev "$USER"
sudo udevadm control --reload-rules
sudo udevadm trigger

echo "==> Done! Unplug and replug your phone, then click 'Connect Phone via USB' in OpenFlash Studio."
`;
    return {
      filename: oem === 'all' ? 'openflash-udev-linux.sh' : `openflash-${oem.id}-linux.sh`,
      mimeType: 'text/x-shellscript',
      commandHint: `chmod +x ${oem === 'all' ? 'openflash-udev-linux.sh' : `openflash-${oem.id}-linux.sh`} && ./${oem === 'all' ? 'openflash-udev-linux.sh' : `openflash-${oem.id}-linux.sh`}`,
      content,
    };
  }

  const content = `#!/usr/bin/env bash
set -euo pipefail

echo "==> OpenFlash Studio: macOS USB & Platform-Tools Setup"

if ! command -v brew >/dev/null 2>&1; then
  echo "Homebrew not found. Install Homebrew from https://brew.sh first."
  exit 1
fi

echo "==> Installing android-platform-tools (adb & fastboot)..."
brew install --cask android-platform-tools || brew upgrade --cask android-platform-tools || true

echo "==> Terminating conflicting adb / PTP daemons so WebUSB can claim the phone..."
adb kill-server 2>/dev/null || true
killall ptpd 2>/dev/null || true

echo "==> Connected USB devices:"
system_profiler SPUSBDataType | grep -A 8 -E "Android|Pixel|Samsung|Xiaomi|OnePlus|Nothing|Qualcomm|MediaTek" || echo "No Android handset currently enumerated."

echo "==> Setup complete. Reconnect phone and select it in OpenFlash Studio."
`;

  return {
    filename: 'openflash-setup-macos.sh',
    mimeType: 'text/x-shellscript',
    commandHint: 'chmod +x openflash-setup-macos.sh && ./openflash-setup-macos.sh',
    content,
  };
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function decodeOsVersion(val: number): string {
  if (val === 0) return 'Unspecified (v3+ vendor/GKI)';
  const versionRaw = val >>> 11;
  const a = (versionRaw >>> 14) & 0x7f;
  const b = (versionRaw >>> 7) & 0x7f;
  const c = versionRaw & 0x7f;
  return `Android ${a}.${b}.${c}`;
}

function decodePatchLevel(val: number): string {
  if (val === 0) return 'Unspecified';
  const patchRaw = val & 0x7ff;
  const year = 2000 + ((patchRaw >>> 4) & 0x7f);
  const month = patchRaw & 0xf;
  return `${year}-${String(month).padStart(2, '0')}`;
}

export async function parseAndroidBootImage(file: File): Promise<ParsedBootImage> {
  const buffer = await file.arrayBuffer();
  const sha256 = await computeSha256Hex(buffer);
  const view = new DataView(buffer);

  let magicString = '';
  for (let i = 0; i < Math.min(8, buffer.byteLength); i++) {
    magicString += String.fromCharCode(view.getUint8(i));
  }
  const isValidMagic = magicString === 'ANDROID!';

  if (!isValidMagic || buffer.byteLength < 64) {
    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      sha256,
      isValidMagic: false,
      magicString: magicString || 'INVALID',
      headerVersion: 0,
      kernelSize: 0,
      ramdiskSize: 0,
      pageSize: 0,
      osVersion: 'Not an uncompressed Android boot image',
      osPatchLevel: 'N/A',
      recommendedTarget: file.name.toLowerCase().includes('init_boot') ? 'init_boot' : 'boot',
    };
  }

  // Standard Android boot_img_hdr layout:
  // Offset 8: kernel_size (u32 LE)
  // Offset 16: ramdisk_size (u32 LE)
  // Offset 36: page_size (u32 LE)
  // Offset 40: header_version (u32 LE)
  // Offset 44: os_version (u32 LE)
  const kernelSize = view.getUint32(8, true);
  const ramdiskSize = view.getUint32(16, true);
  const pageSizeOrSig = view.getUint32(36, true);
  const headerVersion = view.getUint32(40, true);
  const osVersionRaw = view.getUint32(44, true);

  // In header v3/v4: offset 8=kernel_size, 12=ramdisk_size, 16=os_version, 20=header_size, 40=header_version
  const isV3Plus = headerVersion >= 3 && headerVersion <= 4;
  const resolvedKernelSize = isV3Plus ? view.getUint32(8, true) : kernelSize;
  const resolvedRamdiskSize = isV3Plus ? view.getUint32(12, true) : ramdiskSize;
  const resolvedOsRaw = isV3Plus ? view.getUint32(16, true) : osVersionRaw;
  const resolvedPageSize = isV3Plus ? 4096 : pageSizeOrSig;

  let recommendedTarget: 'init_boot' | 'boot' | 'recovery' = 'boot';
  if (file.name.toLowerCase().includes('recovery')) {
    recommendedTarget = 'recovery';
  } else if (file.name.toLowerCase().includes('init_boot') || (isV3Plus && resolvedKernelSize === 0 && resolvedRamdiskSize > 0)) {
    recommendedTarget = 'init_boot';
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    sha256,
    isValidMagic: true,
    magicString,
    headerVersion,
    kernelSize: resolvedKernelSize,
    ramdiskSize: resolvedRamdiskSize,
    pageSize: resolvedPageSize,
    osVersion: decodeOsVersion(resolvedOsRaw),
    osPatchLevel: decodePatchLevel(resolvedOsRaw),
    recommendedTarget,
  };
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
