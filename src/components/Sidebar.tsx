import {
  Cpu,
  HardDriveDownload,
  KeyRound,
  Layers,
  ShieldAlert,
  Terminal,
  Usb,
  X,
} from 'lucide-react';
import { ConnectedDeviceState, WorkspaceSection } from '../types/device';

interface SidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  device: ConnectedDeviceState | null;
  onOpenConnect: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: WorkspaceSection;
  label: string;
  description: string;
  icon: typeof Cpu;
}[] = [
  {
    id: 'overview',
    label: 'Overview & Device',
    description: 'Hardware state and reboots',
    icon: Cpu,
  },
  {
    id: 'drivers',
    label: 'Driver Center',
    description: 'Automated USB & udev setup',
    icon: HardDriveDownload,
  },
  {
    id: 'bootloader',
    label: 'Bootloader & Recovery',
    description: 'Unlock and custom recovery',
    icon: KeyRound,
  },
  {
    id: 'rom',
    label: 'Custom ROM Flasher',
    description: 'ROM packages and sideload',
    icon: Layers,
  },
  {
    id: 'root',
    label: 'Rooting & Modules',
    description: 'Magisk, KernelSU, APatch',
    icon: ShieldAlert,
  },
  {
    id: 'terminal',
    label: 'USB Terminal & Partitions',
    description: 'Fastboot console and slots',
    icon: Terminal,
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  device,
  onOpenConnect,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="flex h-14 items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          OpenFlash Studio
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Target Handset
          </span>
          <button
            type="button"
            onClick={onOpenConnect}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
          >
            {device ? 'Switch' : 'Connect'}
          </button>
        </div>

        {device ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {device.source === 'webusb' && (
                <span
                  className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500 shrink-0"
                  aria-hidden="true"
                />
              )}
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {device.name}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
              {device.codename} · {device.mode.toUpperCase()}
              {device.abSlots ? ` · Slot ${device.activeSlot.toUpperCase()}` : ''}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {device.source === 'webusb' ? 'Live WebUSB Hardware' : 'Virtual Test Bench'}
              {' · '}
              {device.bootloaderUnlocked ? 'Unlocked' : 'Locked'}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenConnect}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Usb className="h-3.5 w-3.5 shrink-0" />
            <span>Attach USB Phone</span>
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Workspace sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-md text-left transition-colors ${
                active
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon
                className={`h-4 w-4 mt-0.5 shrink-0 ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <div className="min-w-0">
                <div className="text-sm font-medium leading-tight whitespace-nowrap truncate">
                  {item.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
        <div className="flex items-center justify-between">
          <span>WebUSB Engine</span>
          <span className="font-mono tabular-nums">
            {typeof navigator !== 'undefined' && 'usb' in navigator ? 'Available' : 'Fallback'}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
          Direct browser-to-bootloader flashing over USB bulk endpoints.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
