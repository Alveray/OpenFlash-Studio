export type WorkspaceSection =
  | 'overview'
  | 'drivers'
  | 'bootloader'
  | 'rom'
  | 'root'
  | 'terminal';

export type UsbProtocolMode =
  | 'adb'
  | 'fastboot'
  | 'fastbootd'
  | 'recovery'
  | 'download'
  | 'edl'
  | 'mtp'
  | 'disconnected';

export type HostOS = 'windows' | 'linux' | 'macos';

export type RootMethodId = 'magisk' | 'kernelsu' | 'apatch';

export interface PartitionInfo {
  name: string;
  slotSensitive: boolean;
  sizeMb: number;
  type: 'boot' | 'system' | 'vendor' | 'firmware' | 'data' | 'security';
  currentHash: string;
  writableInFastbootd: boolean;
  description: string;
}

export interface ConnectedDeviceState {
  id: string;
  source: 'webusb' | 'virtual';
  name: string;
  codename: string;
  manufacturer: string;
  soc: string;
  androidVersion: string;
  securityPatch: string;
  serial: string;
  vendorId: number;
  productId: number;
  mode: UsbProtocolMode;
  bootloaderUnlocked: boolean;
  oemUnlockAllowed: boolean;
  abSlots: boolean;
  activeSlot: 'a' | 'b' | 'none';
  rootStatus: 'unrooted' | 'magisk' | 'kernelsu' | 'apatch';
  recoveryType: 'stock' | 'twrp' | 'orangefox' | 'lineage' | 'pitchblack';
  vbmetaDisabled: boolean;
  batteryPercent: number;
  maxDownloadSizeMb: number;
  rootPartitionTarget: 'init_boot' | 'boot';
  driverClaimed: boolean;
  driverHint: string;
  usbInterfaceNumber?: number;
  usbEndpoints?: { inEp: number; outEp: number };
  partitions: PartitionInfo[];
}

export interface OemDriverProfile {
  id: string;
  vendorName: string;
  vendorIdHex: string;
  vendorIdNum: number;
  protocols: string[];
  windowsPackage: string;
  windowsInfTarget: string;
  linuxUdevVendor: string;
  macosNotes: string;
  unlockPolicy: 'instant-fastboot' | 'vendor-token' | 'wait-timer-tool' | 'odin-switch' | 'locked';
  unlockSummary: string;
  edlOrFlashTool: string;
}

export interface CustomRomEntry {
  id: string;
  name: string;
  version: string;
  androidBase: string;
  maintainerType: 'Official' | 'Community';
  gappsIncluded: boolean;
  flashMethod: 'adb-sideload' | 'fastboot-package' | 'fastbootd-super';
  requiresVbmetaDisable: boolean;
  recommendedRecovery: string;
  supportedCodenames: string[];
  sizeGb: number;
  sha256Prefix: string;
  highlights: string[];
}

export interface RootEngineEntry {
  id: RootMethodId;
  name: string;
  version: string;
  architecture: string;
  kernelRequirement: string;
  hidingMechanism: string;
  targetPartitionRule: string;
  steps: string[];
}

export interface ParsedBootImage {
  fileName: string;
  fileSizeBytes: number;
  sha256: string;
  isValidMagic: boolean;
  magicString: string;
  headerVersion: number;
  kernelSize: number;
  ramdiskSize: number;
  pageSize: number;
  osVersion: string;
  osPatchLevel: string;
  recommendedTarget: 'init_boot' | 'boot' | 'recovery';
}

export interface TerminalLogEntry {
  id: string;
  timestamp: string;
  channel: 'usb' | 'fastboot' | 'adb' | 'driver' | 'system';
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
}
