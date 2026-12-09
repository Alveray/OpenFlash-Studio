import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Laptop, Smartphone, Usb, X } from 'lucide-react';
import { VIRTUAL_BENCH_DEVICES } from '../data/catalog';
import { ConnectedDeviceState } from '../types/device';
import { checkWebUSBCapability } from '../utils/webusb';

interface ConnectModalProps {
  open: boolean;
  onClose: () => void;
  onConnectWebUSB: () => Promise<void>;
  onSelectVirtualDevice: (device: ConnectedDeviceState) => void;
  connecting: boolean;
  errorMessage: string | null;
}

export function ConnectModal({
  open,
  onClose,
  onConnectWebUSB,
  onSelectVirtualDevice,
  connecting,
  errorMessage,
}: ConnectModalProps) {
  const [selectedTab, setSelectedTab] = useState<'usb' | 'virtual'>('usb');
  const capability = checkWebUSBCapability();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="connect-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Connect Target Phone
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pair a physical Android handset via WebUSB or load a virtual bench profile to stage workflows.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setSelectedTab('usb')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                selectedTab === 'usb'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Physical USB Handset
            </button>
            <button
              type="button"
              onClick={() => setSelectedTab('virtual')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                selectedTab === 'virtual'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Virtual Test Bench ({VIRTUAL_BENCH_DEVICES.length})
            </button>
          </div>
        </div>

        <div className="p-6">
          {selectedTab === 'usb' ? (
            <div className="space-y-5">
              {!capability.supported && (
                <div className="p-4 border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 rounded-md flex items-start gap-3">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-medium">WebUSB unavailable in this browser context</p>
                    <p>{capability.reason}</p>
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="p-4 border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 rounded-md flex items-start gap-3">
                  <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-red-900 dark:text-red-200 space-y-1">
                    <p className="font-medium">USB Pairing Failed</p>
                    <p>{errorMessage}</p>
                  </div>
                </div>
              )}

              <div className="border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800">
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    01
                  </span>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      Prepare USB Debugging or Bootloader Mode
                    </p>
                    <p>
                      Enable USB Debugging in Developer Options for ADB mode, or hold Power + Volume Down to enter Fastboot / Bootloader mode.
                    </p>
                  </div>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    02
                  </span>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      Release Host ADB Lock &amp; Bind Drivers
                    </p>
                    <p>
                      Close any running local <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">adb</code> daemon (<code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">adb kill-server</code>) so your browser can claim the USB interface. Need Windows WinUSB or Linux udev rules? Use Driver Center after connecting or before pairing.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTab('virtual')}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  No cable handy? Load a Virtual Test Device
                </button>

                <button
                  type="button"
                  onClick={onConnectWebUSB}
                  disabled={!capability.supported || connecting}
                  className="flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
                >
                  <Usb className="h-4 w-4" />
                  <span>{connecting ? 'Waiting for Browser Picker...' : 'Open WebUSB Device Picker'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Virtual bench profiles simulate real partition maps, slot behaviors, and OEM unlock constraints so you can prepare driver scripts, inspect boot images, and test flashing steps before plugging in hardware.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VIRTUAL_BENCH_DEVICES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectVirtualDevice(item);
                      onClose();
                    }}
                    className="p-4 text-left border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-md transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </span>
                      <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {item.codename} · {item.mode.toUpperCase()} · VID 0x{item.vendorId.toString(16).toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {item.soc} · {item.bootloaderUnlocked ? 'Unlocked Bootloader' : 'Locked Bootloader'}
                    </p>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <Laptop className="h-3.5 w-3.5 shrink-0" />
                <span>Real WebUSB flashing automatically activates when a physical device is paired.</span>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-500 shrink-0" />
            <span>Supports Google, Samsung, Xiaomi, OnePlus, Motorola, Nothing, Sony, Qualcomm &amp; MediaTek</span>
          </div>
        </div>
      </div>
    </div>
  );
}
