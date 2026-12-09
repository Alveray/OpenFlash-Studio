import { Menu, Moon, Sun, Unplug, Usb } from 'lucide-react';
import { ConnectedDeviceState, WorkspaceSection } from '../types/device';

interface TopBarProps {
  activeSection: WorkspaceSection;
  device: ConnectedDeviceState | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenConnect: () => void;
  onDisconnect: () => void;
  onOpenMobileNav: () => void;
}

const SECTION_TITLES: Record<WorkspaceSection, string> = {
  overview: 'Overview & Device Diagnostics',
  drivers: 'Automated Driver Center',
  bootloader: 'Bootloader & Custom Recovery',
  rom: 'Custom ROM Flasher',
  root: 'Rooting & Image Patcher',
  terminal: 'USB Terminal & Partitions',
};

export function TopBar({
  activeSection,
  device,
  darkMode,
  onToggleDarkMode,
  onOpenConnect,
  onDisconnect,
  onOpenMobileNav,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-md"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
            OpenFlash Studio
          </span>
          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
            {SECTION_TITLES[activeSection]}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md transition-colors"
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {device ? (
          <button
            type="button"
            onClick={onDisconnect}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Unplug className="h-3.5 w-3.5 shrink-0" />
            <span>Disconnect</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenConnect}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Usb className="h-3.5 w-3.5 shrink-0" />
            <span>Connect Phone via USB</span>
          </button>
        )}
      </div>
    </header>
  );
}
