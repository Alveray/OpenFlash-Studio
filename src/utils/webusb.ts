import { ConnectedDeviceState, UsbProtocolMode } from '../types/device';

// Standard Android USB Interface Classes
const ADB_CLASS = 0xff;
const ADB_SUBCLASS = 0x42;
const ADB_PROTOCOL = 0x01;
const FASTBOOT_PROTOCOL = 0x03;

// Known Android / Chipset USB Vendor IDs
export const KNOWN_VENDOR_NAMES: Record<number, string> = {
  0x18d1: 'Google',
  0x04e8: 'Samsung',
  0x2717: 'Xiaomi',
  0x2a70: 'OnePlus',
  0x22b8: 'Motorola',
  0x2970: 'Nothing',
  0x0fce: 'Sony',
  0x05c6: 'Qualcomm (EDL 9008)',
  0x0e8d: 'MediaTek (BROM / Preloader)',
  0x22d9: 'OPPO / Realme',
  0x0b05: 'ASUS',
  0x1004: 'LG',
  0x12d1: 'Huawei',
  0x19d2: 'ZTE',
  0x0bb4: 'HTC',
  0x2b0e: 'Fairphone',
};

export interface WebUSBCapability {
  supported: boolean;
  secureContext: boolean;
  reason?: string;
}

export function checkWebUSBCapability(): WebUSBCapability {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { supported: false, secureContext: false, reason: 'Browser runtime unavailable.' };
  }
  const secureContext = window.isSecureContext;
  if (!secureContext) {
    return {
      supported: false,
      secureContext: false,
      reason: 'WebUSB requires an HTTPS or localhost origin.',
    };
  }
  if (!('usb' in navigator) || !navigator.usb) {
    return {
      supported: false,
      secureContext: true,
      reason:
        'This browser does not expose navigator.usb. Use Chrome, Edge, or Brave on desktop or Android.',
    };
  }
  return { supported: true, secureContext: true };
}

export interface USBInterfaceProbe {
  mode: UsbProtocolMode;
  interfaceNumber: number;
  alternateSetting: number;
  inEndpoint: number | null;
  outEndpoint: number | null;
  interfaceClass: number;
  interfaceSubClass: number;
  interfaceProtocol: number;
}

export function probeDeviceInterfaces(device: USBDevice): USBInterfaceProbe | null {
  const config = device.configuration ?? device.configurations[0];
  if (!config) return null;

  for (const iface of config.interfaces) {
    for (const alt of iface.alternates) {
      const inEp = alt.endpoints.find((e) => e.direction === 'in' && e.type === 'bulk')?.endpointNumber ?? null;
      const outEp = alt.endpoints.find((e) => e.direction === 'out' && e.type === 'bulk')?.endpointNumber ?? null;

      if (
        alt.interfaceClass === ADB_CLASS &&
        alt.interfaceSubClass === ADB_SUBCLASS &&
        alt.interfaceProtocol === FASTBOOT_PROTOCOL
      ) {
        return {
          mode: 'fastboot',
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          inEndpoint: inEp,
          outEndpoint: outEp,
          interfaceClass: alt.interfaceClass,
          interfaceSubClass: alt.interfaceSubClass,
          interfaceProtocol: alt.interfaceProtocol,
        };
      }

      if (
        alt.interfaceClass === ADB_CLASS &&
        alt.interfaceSubClass === ADB_SUBCLASS &&
        alt.interfaceProtocol === ADB_PROTOCOL
      ) {
        return {
          mode: 'adb',
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          inEndpoint: inEp,
          outEndpoint: outEp,
          interfaceClass: alt.interfaceClass,
          interfaceSubClass: alt.interfaceSubClass,
          interfaceProtocol: alt.interfaceProtocol,
        };
      }
    }
  }

  // Fallback inspection for Samsung Download Mode (0x04e8), Qualcomm 9008 (0x05c6), MediaTek (0x0e8d), or MTP
  for (const iface of config.interfaces) {
    for (const alt of iface.alternates) {
      const inEp = alt.endpoints.find((e) => e.direction === 'in')?.endpointNumber ?? null;
      const outEp = alt.endpoints.find((e) => e.direction === 'out')?.endpointNumber ?? null;

      if (device.vendorId === 0x05c6 && alt.interfaceClass === 0xff) {
        return {
          mode: 'edl',
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          inEndpoint: inEp,
          outEndpoint: outEp,
          interfaceClass: alt.interfaceClass,
          interfaceSubClass: alt.interfaceSubClass,
          interfaceProtocol: alt.interfaceProtocol,
        };
      }

      if (device.vendorId === 0x04e8 && (alt.interfaceClass === 0x0a || alt.interfaceClass === 0xff)) {
        return {
          mode: 'download',
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          inEndpoint: inEp,
          outEndpoint: outEp,
          interfaceClass: alt.interfaceClass,
          interfaceSubClass: alt.interfaceSubClass,
          interfaceProtocol: alt.interfaceProtocol,
        };
      }

      if (alt.interfaceClass === 0x06 || alt.interfaceClass === 0x08) {
        return {
          mode: 'mtp',
          interfaceNumber: iface.interfaceNumber,
          alternateSetting: alt.alternateSetting,
          inEndpoint: inEp,
          outEndpoint: outEp,
          interfaceClass: alt.interfaceClass,
          interfaceSubClass: alt.interfaceSubClass,
          interfaceProtocol: alt.interfaceProtocol,
        };
      }
    }
  }

  return null;
}

export async function requestUsbPhone(): Promise<USBDevice> {
  if (!navigator.usb) {
    throw new Error('WebUSB API is unavailable in this browser.');
  }
  const filters: USBDeviceFilter[] = [
    { classCode: ADB_CLASS, subclassCode: ADB_SUBCLASS, protocolCode: ADB_PROTOCOL },
    { classCode: ADB_CLASS, subclassCode: ADB_SUBCLASS, protocolCode: FASTBOOT_PROTOCOL },
    ...Object.keys(KNOWN_VENDOR_NAMES).map((vid) => ({ vendorId: Number(vid) })),
  ];
  return navigator.usb.requestDevice({ filters });
}

export class WebUSBFastbootClient {
  private device: USBDevice;
  private inEp: number;
  private outEp: number;

  constructor(device: USBDevice, inEp: number, outEp: number) {
    this.device = device;
    this.inEp = inEp;
    this.outEp = outEp;
  }

  async sendCommand(cmd: string): Promise<{ status: 'OKAY' | 'FAIL' | 'DATA'; message: string; info: string[] }> {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const payload = encoder.encode(cmd);
    await this.device.transferOut(this.outEp, payload);

    const info: string[] = [];
    while (true) {
      const res = await this.device.transferIn(this.inEp, 64);
      if (!res.data) {
        return { status: 'FAIL', message: 'Empty USB packet received', info };
      }
      const text = decoder.decode(res.data);
      const prefix = text.slice(0, 4);
      const body = text.slice(4);
      if (prefix === 'INFO') {
        info.push(body);
        continue;
      }
      if (prefix === 'OKAY') {
        return { status: 'OKAY', message: body, info };
      }
      if (prefix === 'DATA') {
        return { status: 'DATA', message: body, info };
      }
      if (prefix === 'FAIL') {
        return { status: 'FAIL', message: body, info };
      }
      return { status: 'FAIL', message: `Unexpected response: ${text}`, info };
    }
  }

  async getVar(name: string): Promise<string | null> {
    const res = await this.sendCommand(`getvar:${name}`);
    return res.status === 'OKAY' ? res.message : null;
  }

  async downloadBuffer(buffer: ArrayBuffer, onProgress?: (pct: number) => void): Promise<void> {
    const sizeHex = buffer.byteLength.toString(16).padStart(8, '0');
    const prep = await this.sendCommand(`download:${sizeHex}`);
    if (prep.status !== 'DATA') {
      throw new Error(`Device rejected download: ${prep.message}`);
    }

    const chunkSize = 512 * 1024;
    let offset = 0;
    while (offset < buffer.byteLength) {
      const end = Math.min(offset + chunkSize, buffer.byteLength);
      const slice = buffer.slice(offset, end);
      await this.device.transferOut(this.outEp, slice);
      offset = end;
      onProgress?.(Math.round((offset / buffer.byteLength) * 100));
    }

    const decoder = new TextDecoder();
    const finalRes = await this.device.transferIn(this.inEp, 64);
    const text = finalRes.data ? decoder.decode(finalRes.data) : '';
    if (!text.startsWith('OKAY')) {
      throw new Error(`Transfer verification failed: ${text}`);
    }
  }
}

export async function connectAndInspectWebUSB(
  device: USBDevice
): Promise<{
  deviceState: ConnectedDeviceState;
  fastbootClient: WebUSBFastbootClient | null;
  claimError: string | null;
}> {
  if (!device.opened) {
    await device.open();
  }
  if (!device.configuration && device.configurations.length > 0) {
    await device.selectConfiguration(device.configurations[0].configurationValue);
  }

  const probe = probeDeviceInterfaces(device);
  let claimed = false;
  let claimError: string | null = null;
  let fastbootClient: WebUSBFastbootClient | null = null;

  if (probe) {
    try {
      await device.claimInterface(probe.interfaceNumber);
      if (probe.alternateSetting !== 0) {
        await device.selectAlternateInterface(probe.interfaceNumber, probe.alternateSetting);
      }
      claimed = true;
      if (probe.mode === 'fastboot' && probe.inEndpoint !== null && probe.outEndpoint !== null) {
        fastbootClient = new WebUSBFastbootClient(device, probe.inEndpoint, probe.outEndpoint);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      claimError =
        msg.includes('Unable to claim') || msg.includes('Access denied')
          ? 'USB interface is locked by host OS driver or local adb daemon. Run "adb kill-server" or install WinUSB/udev rules in Driver Center.'
          : msg;
    }
  } else {
    claimError = 'No ADB, Fastboot, Download, or EDL USB interface found in current USB mode. Switch phone to USB Debugging or Fastboot.';
  }

  const vendorName = KNOWN_VENDOR_NAMES[device.vendorId] ?? device.manufacturerName ?? 'Android Device';
  let codename = 'unknown';
  let unlocked = false;
  let slot: 'a' | 'b' | 'none' = 'a';
  let abSlots = true;
  let isUserspace = false;
  let maxDownloadMb = 512;

  if (fastbootClient && claimed) {
    try {
      const [product, unlockedVar, slotVar, userspaceVar, maxDl] = await Promise.all([
        fastbootClient.getVar('product'),
        fastbootClient.getVar('unlocked'),
        fastbootClient.getVar('current-slot'),
        fastbootClient.getVar('is-userspace'),
        fastbootClient.getVar('max-download-size'),
      ]);
      if (product) codename = product;
      if (unlockedVar) unlocked = unlockedVar.toLowerCase() === 'yes';
      if (slotVar === 'a' || slotVar === 'b') {
        slot = slotVar;
        abSlots = true;
      } else if (slotVar === null) {
        abSlots = false;
        slot = 'none';
      }
      if (userspaceVar?.toLowerCase() === 'yes') {
        isUserspace = true;
      }
      if (maxDl) {
        const parsed = parseInt(maxDl, 16);
        if (!Number.isNaN(parsed) && parsed > 0) {
          maxDownloadMb = Math.round(parsed / (1024 * 1024));
        }
      }
    } catch {
      // Some bootloaders restrict non-standard getvar queries
    }
  }

  const resolvedMode: UsbProtocolMode =
    probe?.mode === 'fastboot' && isUserspace ? 'fastbootd' : probe?.mode ?? 'mtp';

  const deviceState: ConnectedDeviceState = {
    id: `usb-${device.vendorId.toString(16)}-${device.productId.toString(16)}-${device.serialNumber ?? '0'}`,
    source: 'webusb',
    name: device.productName || `${vendorName} Handset`,
    codename,
    manufacturer: vendorName,
    soc: 'Detected via USB Descriptor',
    androidVersion: 'Live USB Target',
    securityPatch: 'Query via ADB/Fastboot',
    serial: device.serialNumber || 'USB-SERIAL-UNAVAILABLE',
    vendorId: device.vendorId,
    productId: device.productId,
    mode: resolvedMode,
    bootloaderUnlocked: unlocked,
    oemUnlockAllowed: unlocked,
    abSlots,
    activeSlot: slot,
    rootStatus: 'unrooted',
    recoveryType: 'stock',
    vbmetaDisabled: false,
    batteryPercent: 100,
    maxDownloadSizeMb: maxDownloadMb,
    rootPartitionTarget: 'init_boot',
    driverClaimed: claimed,
    driverHint: claimError
      ? claimError
      : claimed
        ? 'WebUSB bulk interface claimed cleanly.'
        : 'Waiting for interface claim.',
    usbInterfaceNumber: probe?.interfaceNumber,
    usbEndpoints:
      probe?.inEndpoint !== null && probe?.outEndpoint !== null && probe
        ? { inEp: probe.inEndpoint, outEp: probe.outEndpoint }
        : undefined,
    partitions: [
      {
        name: abSlots ? `boot_${slot}` : 'boot',
        slotSensitive: abSlots,
        sizeMb: 64,
        type: 'boot',
        currentHash: 'live-device',
        writableInFastbootd: true,
        description: 'Kernel image and legacy ramdisk partition',
      },
      {
        name: abSlots ? `init_boot_${slot}` : 'init_boot',
        slotSensitive: abSlots,
        sizeMb: 8,
        type: 'boot',
        currentHash: 'live-device',
        writableInFastbootd: true,
        description: 'GKI 2.0 generic ramdisk (primary root target for Android 13+)',
      },
      {
        name: abSlots ? `vendor_boot_${slot}` : 'vendor_boot',
        slotSensitive: abSlots,
        sizeMb: 64,
        type: 'vendor',
        currentHash: 'live-device',
        writableInFastbootd: true,
        description: 'Vendor kernel modules and recovery ramdisk on modern devices',
      },
      {
        name: abSlots ? `vbmeta_${slot}` : 'vbmeta',
        slotSensitive: abSlots,
        sizeMb: 1,
        type: 'security',
        currentHash: 'live-device',
        writableInFastbootd: true,
        description: 'Android Verified Boot metadata descriptor',
      },
      {
        name: 'super',
        slotSensitive: false,
        sizeMb: 8192,
        type: 'system',
        currentHash: 'live-device',
        writableInFastbootd: true,
        description: 'Dynamic logical partition container (system, vendor, product)',
      },
      {
        name: 'userdata',
        slotSensitive: false,
        sizeMb: 112640,
        type: 'data',
        currentHash: 'encrypted',
        writableInFastbootd: false,
        description: 'User applications and internal storage',
      },
    ],
  };

  return { deviceState, fastbootClient, claimError };
}
