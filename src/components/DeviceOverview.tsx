import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  HardDriveDownload,
  KeyRound,
  Layers,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Usb,
} from 'lucide-react';
import { VIRTUAL_BENCH_DEVICES } from '../data/catalog';
import { ConnectedDeviceState, UsbProtocolMode, WorkspaceSection } from '../types/device';

interface DeviceOverviewProps {
  device: ConnectedDeviceState | null;
  onOpenConnect: () => void;
  onSelectVirtualDevice: (device: ConnectedDeviceState) => void;
  onNavigate: (section: WorkspaceSection) => void;
  onRebootMode: (mode: UsbProtocolMode) => Promise<void>;
  onSwitchSlot: (slot: 'a' | 'b') => Promise<void>;
  busyAction: string | null;
}

const MODE_LABELS: Record<UsbProtocolMode, string> = {
  adb: 'ADB (Android System)',
  fastboot: 'Fastboot (Bootloader)',
  fastbootd: 'Fastbootd (Userspace)',
  recovery: 'Custom / Stock Recovery',
  download: 'Download Mode (Odin)',
  edl: 'Qualcomm EDL 9008',
  mtp: 'MTP / File Transfer',
  disconnected: 'Disconnected',
};

export function DeviceOverview({
  device,
  onOpenConnect,
  onSelectVirtualDevice,
  onNavigate,
  onRebootMode,
  onSwitchSlot,
  busyAction,
}: DeviceOverviewProps) {
  if (!device) {
    return (
      <div className="space-y-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              WebUSB Hardware Workbench
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight text-balance">
              Connect any phone for driver setup, bootloader unlocking, custom ROMs, and rooting
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              OpenFlash Studio connects directly to Android devices over WebUSB bulk endpoints for Fastboot and ADB diagnostics, generates automated Windows, Linux, and macOS USB driver installers, verifies binary boot images in-browser, and guides every flash step safely.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenConnect}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
              >
                <Usb className="h-4 w-4 shrink-0" />
                <span>Connect Phone via USB</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('drivers')}
                className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                <HardDriveDownload className="h-4 w-4 shrink-0" />
                <span>Install USB Drivers First</span>
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Or Stage a Workflow on a Virtual Test Bench
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              No physical cable required
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {VIRTUAL_BENCH_DEVICES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVirtualDevice(item)}
                className="p-5 text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-lg transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.name}
                  </span>
                  <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
                </div>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.codename} · {item.mode.toUpperCase()}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {item.soc} · {item.abSlots ? 'A/B Seamless' : 'A-Only'}
                </p>
                <div className="pt-1 flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                  <span>Load profile</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{device.source === 'webusb' ? 'Live WebUSB Connection' : 'Virtual Bench Simulation'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                VID 0x{device.vendorId.toString(16).padStart(4, '0').toUpperCase()} / PID 0x
                {device.productId.toString(16).padStart(4, '0').toUpperCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">SN {device.serial}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {device.name} ({device.codename})
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {device.manufacturer} · {device.soc} · Android {device.androidVersion}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {device.driverClaimed ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>USB Interface Claimed</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('drivers')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-md"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Driver Action Required</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6 pt-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Protocol Mode</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
              {MODE_LABELS[device.mode]}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Bootloader</p>
            <p
              className={`text-sm font-semibold mt-1 ${
                device.bootloaderUnlocked
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {device.bootloaderUnlocked ? 'Unlocked' : 'Locked'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Partition Scheme</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 font-mono tabular-nums">
              {device.abSlots ? `A/B (Active ${device.activeSlot.toUpperCase()})` : 'A-Only Legacy'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Root Target</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 font-mono">
              {device.rootPartitionTarget}.img
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Root State</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 capitalize">
              {device.rootStatus === 'unrooted' ? 'Unrooted' : device.rootStatus}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Recovery</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 uppercase">
              {device.recoveryType}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Power &amp; Mode Transitions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Reboot the handset directly into the USB protocol required for your next operation.
              </p>
            </div>
            {busyAction && (
              <span className="inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Executing...</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(
              [
                { mode: 'adb', label: 'Reboot System' },
                { mode: 'fastboot', label: 'Reboot Bootloader' },
                { mode: 'fastbootd', label: 'Reboot Fastbootd' },
                { mode: 'recovery', label: 'Reboot Recovery' },
              ] as const
            ).map((btn) => {
              const current = device.mode === btn.mode;
              return (
                <button
                  key={btn.mode}
                  type="button"
                  disabled={!!busyAction}
                  onClick={() => onRebootMode(btn.mode)}
                  className={`px-3 py-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    current
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {device.abSlots && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Active A/B Slot: <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">_{device.activeSlot}</span> · Max Fastboot buffer{' '}
                <span className="font-mono tabular-nums">{device.maxDownloadSizeMb} MB</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={device.activeSlot === 'a' || !!busyAction}
                  onClick={() => onSwitchSlot('a')}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Set Active A
                </button>
                <button
                  type="button"
                  disabled={device.activeSlot === 'b' || !!busyAction}
                  onClick={() => onSwitchSlot('b')}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  Set Active B
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            USB Driver Diagnostics
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {device.driverHint}
          </p>
          <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 font-mono tabular-nums">
            <div>Interface: {device.usbInterfaceNumber ?? 0}</div>
            <div>
              Endpoints: {device.usbEndpoints ? `IN ${device.usbEndpoints.inEp} / OUT ${device.usbEndpoints.outEp}` : 'Bulk Auto'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('drivers')}
            className="w-full py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-md transition-colors"
          >
            Open Driver Center
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('bootloader')}
          className="p-5 text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-lg transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              01. Bootloader &amp; Recovery
            </span>
            <KeyRound className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {device.bootloaderUnlocked
              ? 'Bootloader is unlocked. Flash TWRP, OrangeFox, or LineageOS Recovery.'
              : 'Unlock bootloader safely and install custom recovery.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rom')}
          className="p-5 text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-lg transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              02. Flash Custom ROM
            </span>
            <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Stage LineageOS, GrapheneOS, crDroid, or local ROM archives with SHA-256 verification.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('root')}
          className="p-5 text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 rounded-lg transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              03. Root with Magisk / KernelSU
            </span>
            <ShieldAlert className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Inspect boot.img or init_boot.img headers in-browser and flash root safely.
          </p>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-slate-400" />
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Active Partition Snapshot
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('terminal')}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Inspect Full Table
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-6 font-medium">Partition</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium text-right">Size</th>
                <th className="py-2.5 px-4 font-medium">Fastbootd</th>
                <th className="py-2.5 px-6 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {device.partitions.slice(0, 5).map((part) => (
                <tr key={part.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-6 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {part.name}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 capitalize">
                    {part.type}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {part.sizeMb} MB
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                    {part.writableInFastbootd ? 'Writable' : 'Protected'}
                  </td>
                  <td className="py-2.5 px-6 text-slate-600 dark:text-slate-400">
                    {part.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
