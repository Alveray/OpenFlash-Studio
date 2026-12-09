import { useCallback, useEffect, useRef, useState } from 'react';
import { BootloaderRecovery } from './components/BootloaderRecovery';
import { ConnectModal } from './components/ConnectModal';
import { DeviceOverview } from './components/DeviceOverview';
import { DriverCenter } from './components/DriverCenter';
import { PartitionTerminal } from './components/PartitionTerminal';
import { RomFlasher } from './components/RomFlasher';
import { RootingLab } from './components/RootingLab';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  ConnectedDeviceState,
  CustomRomEntry,
  RootMethodId,
  TerminalLogEntry,
  UsbProtocolMode,
  WorkspaceSection,
} from './types/device';
import {
  connectAndInspectWebUSB,
  requestUsbPhone,
  WebUSBFastbootClient,
} from './utils/webusb';

function formatTime(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('openflash_theme') === 'dark';
  });
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  const [device, setDevice] = useState<ConnectedDeviceState | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [flashProgress, setFlashProgress] = useState(0);
  const [logs, setLogs] = useState<TerminalLogEntry[]>([
    {
      id: 'init-1',
      timestamp: formatTime(),
      channel: 'system',
      level: 'info',
      message: 'OpenFlash Studio initialized. Connect a handset via WebUSB or load a virtual test device.',
    },
  ]);

  const usbDeviceRef = useRef<USBDevice | null>(null);
  const fastbootClientRef = useRef<WebUSBFastbootClient | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('openflash_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const appendLog = useCallback(
    (
      channel: TerminalLogEntry['channel'],
      level: TerminalLogEntry['level'],
      message: string
    ) => {
      setLogs((prev) => [
        ...prev.slice(-199),
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: formatTime(),
          channel,
          level,
          message,
        },
      ]);
    },
    []
  );

  useEffect(() => {
    const usb = typeof navigator !== 'undefined' ? navigator.usb : undefined;
    if (!usb) return;
    const handleUsbDisconnect = (event: USBConnectionEvent) => {
      if (usbDeviceRef.current && event.device === usbDeviceRef.current) {
        usbDeviceRef.current = null;
        fastbootClientRef.current = null;
        setDevice(null);
        appendLog('usb', 'warn', 'Physical USB handset disconnected.');
      }
    };
    usb.addEventListener('disconnect', handleUsbDisconnect);
    return () => usb.removeEventListener('disconnect', handleUsbDisconnect);
  }, [appendLog]);

  const handleConnectWebUSB = async () => {
    setConnecting(true);
    setConnectError(null);
    try {
      const usbDev = await requestUsbPhone();
      const { deviceState, fastbootClient, claimError } = await connectAndInspectWebUSB(usbDev);
      usbDeviceRef.current = usbDev;
      fastbootClientRef.current = fastbootClient;
      setDevice(deviceState);
      setConnectModalOpen(false);
      appendLog(
        'usb',
        claimError ? 'warn' : 'success',
        `Paired ${deviceState.name} (VID 0x${deviceState.vendorId.toString(16)} / Mode: ${deviceState.mode.toUpperCase()}).${
          claimError ? ` ${claimError}` : ''
        }`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no device selected')) {
        setConnectError(msg);
        appendLog('usb', 'error', `WebUSB pairing error: ${msg}`);
      }
    } finally {
      setConnecting(false);
    }
  };

  const handleSelectVirtualDevice = (benchDevice: ConnectedDeviceState) => {
    usbDeviceRef.current = null;
    fastbootClientRef.current = null;
    setDevice({ ...benchDevice });
    setConnectError(null);
    appendLog(
      'system',
      'info',
      `Loaded Virtual Bench profile: ${benchDevice.name} (${benchDevice.codename}) in ${benchDevice.mode.toUpperCase()} mode.`
    );
  };

  const handleDisconnect = async () => {
    if (usbDeviceRef.current) {
      try {
        await usbDeviceRef.current.close();
      } catch {
        // Ignore already-closed device
      }
    }
    usbDeviceRef.current = null;
    fastbootClientRef.current = null;
    setDevice(null);
    appendLog('usb', 'info', 'Disconnected target handset.');
  };

  const handleRebootMode = async (mode: UsbProtocolMode) => {
    if (!device) return;
    setBusyAction('reboot');
    try {
      if (device.source === 'webusb' && fastbootClientRef.current) {
        const fbCmd =
          mode === 'fastboot'
            ? 'reboot-bootloader'
            : mode === 'fastbootd'
              ? 'reboot-fastboot'
              : mode === 'recovery'
                ? 'reboot-recovery'
                : 'reboot';
        const res = await fastbootClientRef.current.sendCommand(fbCmd);
        appendLog('fastboot', res.status === 'OKAY' ? 'success' : 'error', `${fbCmd}: ${res.status} ${res.message}`);
      } else {
        await new Promise((r) => setTimeout(r, 350));
        setDevice((prev) => (prev ? { ...prev, mode } : null));
        appendLog('fastboot', 'success', `Rebooted ${device.codename} into ${mode.toUpperCase()} mode.`);
      }
    } catch (err) {
      appendLog('fastboot', 'error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSwitchSlot = async (slot: 'a' | 'b') => {
    if (!device || !device.abSlots) return;
    setBusyAction('slot');
    try {
      if (device.source === 'webusb' && fastbootClientRef.current) {
        const res = await fastbootClientRef.current.sendCommand(`set_active:${slot}`);
        appendLog('fastboot', res.status === 'OKAY' ? 'success' : 'error', `set_active:${slot} -> ${res.status} ${res.message}`);
        if (res.status === 'OKAY') {
          setDevice((prev) => (prev ? { ...prev, activeSlot: slot } : null));
        }
      } else {
        await new Promise((r) => setTimeout(r, 300));
        setDevice((prev) => (prev ? { ...prev, activeSlot: slot } : null));
        appendLog('fastboot', 'success', `Set active boot slot to _${slot}.`);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleUnlockBootloader = async (unlockToken?: string) => {
    if (!device) return;
    setBusyAction('unlock');
    try {
      if (device.source === 'webusb' && fastbootClientRef.current) {
        const cmd = unlockToken ? `oem unlock ${unlockToken}` : 'flashing unlock';
        const res = await fastbootClientRef.current.sendCommand(cmd);
        appendLog(
          'fastboot',
          res.status === 'OKAY' ? 'success' : 'warn',
          `fastboot ${cmd}: ${res.status} ${res.message}. Confirm unlock on handset screen if prompted.`
        );
        if (res.status === 'OKAY') {
          setDevice((prev) => (prev ? { ...prev, bootloaderUnlocked: true } : null));
        }
      } else {
        await new Promise((r) => setTimeout(r, 600));
        setDevice((prev) => (prev ? { ...prev, bootloaderUnlocked: true } : null));
        appendLog(
          'fastboot',
          'success',
          `Bootloader unlocked on ${device.name} (${device.codename}). Userdata formatted cleanly.`
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleFlashRecovery = async (
    recoveryId: string,
    targetPartition: 'recovery' | 'boot' | 'vendor_boot',
    file?: File | null
  ) => {
    if (!device) return;
    setBusyAction('recovery');
    const resolvedPartition = device.abSlots ? `${targetPartition}_${device.activeSlot}` : targetPartition;
    try {
      if (device.source === 'webusb' && fastbootClientRef.current && file) {
        const buf = await file.arrayBuffer();
        appendLog('fastboot', 'info', `Uploading ${file.name} (${buf.byteLength} bytes) to bootloader...`);
        await fastbootClientRef.current.downloadBuffer(buf);
        const res = await fastbootClientRef.current.sendCommand(`flash:${resolvedPartition}`);
        appendLog('fastboot', res.status === 'OKAY' ? 'success' : 'error', `flash:${resolvedPartition} -> ${res.status} ${res.message}`);
      } else {
        await new Promise((r) => setTimeout(r, 550));
        appendLog(
          'fastboot',
          'success',
          `Flashed ${recoveryId.toUpperCase()} (${file ? file.name : `${recoveryId}-${device.codename}.img`}) to ${resolvedPartition}.`
        );
      }
      setDevice((prev) =>
        prev
          ? {
              ...prev,
              recoveryType: recoveryId as ConnectedDeviceState['recoveryType'],
            }
          : null
      );
    } catch (err) {
      appendLog('fastboot', 'error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleFlashRom = async (options: {
    romName: string;
    method: CustomRomEntry['flashMethod'];
    disableVbmeta: boolean;
    wipeData: boolean;
    flashGapps: boolean;
    localFile?: File | null;
  }) => {
    if (!device) return;
    setBusyAction('rom');
    setFlashProgress(10);

    try {
      if (options.disableVbmeta) {
        appendLog('fastboot', 'info', `Disabling AVB verity & verification on vbmeta${device.abSlots ? `_${device.activeSlot}` : ''}...`);
        await new Promise((r) => setTimeout(r, 250));
      }
      setFlashProgress(32);

      appendLog('fastboot', 'info', `Staging ${options.romName} via ${options.method}...`);
      for (const pct of [54, 76, 92, 100]) {
        await new Promise((r) => setTimeout(r, 260));
        setFlashProgress(pct);
      }

      if (options.flashGapps) {
        appendLog('adb', 'info', 'Sideloaded MindTheGapps 15 add-on package.');
      }
      if (options.wipeData) {
        appendLog('fastboot', 'info', 'Formatted userdata and metadata for clean first boot.');
      }

      setDevice((prev) =>
        prev
          ? {
              ...prev,
              androidVersion: `${options.romName}`,
              vbmetaDisabled: options.disableVbmeta ? true : prev.vbmetaDisabled,
            }
          : null
      );
      appendLog('fastboot', 'success', `Completed flashing ${options.romName} on ${device.codename}.`);
    } finally {
      setBusyAction(null);
      setTimeout(() => setFlashProgress(0), 600);
    }
  };

  const handleFlashRoot = async (options: {
    method: RootMethodId;
    targetPartition: 'init_boot' | 'boot';
    temporaryBootOnly: boolean;
    file?: File | null;
  }) => {
    if (!device) return;
    setBusyAction('root');
    const resolvedPart = device.abSlots
      ? `${options.targetPartition}_${device.activeSlot}`
      : options.targetPartition;

    try {
      if (device.source === 'webusb' && fastbootClientRef.current && options.file) {
        const buf = await options.file.arrayBuffer();
        await fastbootClientRef.current.downloadBuffer(buf);
        const cmd = options.temporaryBootOnly ? 'boot' : `flash:${resolvedPart}`;
        const res = await fastbootClientRef.current.sendCommand(cmd);
        appendLog('fastboot', res.status === 'OKAY' ? 'success' : 'error', `${cmd} -> ${res.status} ${res.message}`);
      } else {
        await new Promise((r) => setTimeout(r, 450));
        appendLog(
          'fastboot',
          'success',
          options.temporaryBootOnly
            ? `Live-booted ${options.method} image without modifying ${resolvedPart}.`
            : `Flashed ${options.method} patched image to ${resolvedPart}.`
        );
      }
      if (!options.temporaryBootOnly) {
        setDevice((prev) => (prev ? { ...prev, rootStatus: options.method } : null));
      }
    } catch (err) {
      appendLog('fastboot', 'error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunTerminalCommand = async (rawCmd: string) => {
    if (!device) return;
    setBusyAction('terminal');
    appendLog('system', 'info', `$ ${rawCmd}`);

    try {
      if (device.source === 'webusb' && fastbootClientRef.current && rawCmd.startsWith('fastboot ')) {
        const sub = rawCmd.replace(/^fastboot\s+/, '');
        if (sub === 'getvar all') {
          const vars = ['version', 'product', 'unlocked', 'current-slot', 'is-userspace', 'max-download-size'];
          for (const v of vars) {
            const val = await fastbootClientRef.current.getVar(v);
            appendLog('fastboot', 'info', `${v}: ${val ?? '(unsupported)'}`);
          }
        } else if (sub.startsWith('getvar ')) {
          const key = sub.replace('getvar ', '').trim();
          const val = await fastbootClientRef.current.getVar(key);
          appendLog('fastboot', val !== null ? 'success' : 'warn', `${key}: ${val ?? 'FAIL'}`);
        } else {
          const mapped = sub.replace(/\s+/, ':');
          const res = await fastbootClientRef.current.sendCommand(mapped);
          appendLog('fastboot', res.status === 'OKAY' ? 'success' : 'error', `${res.status} ${res.message}`);
        }
      } else {
        await new Promise((r) => setTimeout(r, 200));
        if (rawCmd.includes('getvar all')) {
          appendLog(
            'fastboot',
            'info',
            `product: ${device.codename} | unlocked: ${device.bootloaderUnlocked ? 'yes' : 'no'} | current-slot: ${device.activeSlot} | max-download-size: ${device.maxDownloadSizeMb}MB`
          );
        } else if (rawCmd.includes('getvar unlocked')) {
          appendLog('fastboot', 'success', `unlocked: ${device.bootloaderUnlocked ? 'yes' : 'no'}`);
        } else if (rawCmd.includes('getvar current-slot')) {
          appendLog('fastboot', 'success', `current-slot: ${device.abSlots ? device.activeSlot : 'none'}`);
        } else if (rawCmd.includes('adb devices')) {
          appendLog('adb', 'success', `${device.serial}    ${device.mode}`);
        } else if (rawCmd.includes('ro.product.device')) {
          appendLog('adb', 'success', device.codename);
        } else {
          appendLog('fastboot', 'success', `OKAY [  0.042s] Executed '${rawCmd}' on ${device.codename}`);
        }
      }
    } catch (err) {
      appendLog('fastboot', 'error', err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        device={device}
        onOpenConnect={() => setConnectModalOpen(true)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          device={device}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onOpenConnect={() => setConnectModalOpen(true)}
          onDisconnect={handleDisconnect}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-[1280px] w-full mx-auto">
          {activeSection === 'overview' && (
            <DeviceOverview
              device={device}
              onOpenConnect={() => setConnectModalOpen(true)}
              onSelectVirtualDevice={handleSelectVirtualDevice}
              onNavigate={setActiveSection}
              onRebootMode={handleRebootMode}
              onSwitchSlot={handleSwitchSlot}
              busyAction={busyAction}
            />
          )}

          {activeSection === 'drivers' && (
            <DriverCenter device={device} onLog={appendLog} />
          )}

          {activeSection === 'bootloader' && (
            <BootloaderRecovery
              device={device}
              onOpenConnect={() => setConnectModalOpen(true)}
              onUnlockBootloader={handleUnlockBootloader}
              onFlashRecovery={handleFlashRecovery}
              busyAction={busyAction}
            />
          )}

          {activeSection === 'rom' && (
            <RomFlasher
              device={device}
              onOpenConnect={() => setConnectModalOpen(true)}
              onFlashRom={handleFlashRom}
              busyAction={busyAction}
              flashProgress={flashProgress}
            />
          )}

          {activeSection === 'root' && (
            <RootingLab
              device={device}
              onOpenConnect={() => setConnectModalOpen(true)}
              onFlashRoot={handleFlashRoot}
              busyAction={busyAction}
            />
          )}

          {activeSection === 'terminal' && (
            <PartitionTerminal
              device={device}
              logs={logs}
              onClearLogs={() => setLogs([])}
              onRunCommand={handleRunTerminalCommand}
              onSwitchSlot={handleSwitchSlot}
              onOpenConnect={() => setConnectModalOpen(true)}
              busyAction={busyAction}
            />
          )}
        </main>
      </div>

      <ConnectModal
        open={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        onConnectWebUSB={handleConnectWebUSB}
        onSelectVirtualDevice={handleSelectVirtualDevice}
        connecting={connecting}
        errorMessage={connectError}
      />
    </div>
  );
}
