import { FormEvent, useState } from 'react';
import { RefreshCw, Send, Terminal, Trash2 } from 'lucide-react';
import { ConnectedDeviceState, TerminalLogEntry } from '../types/device';

interface PartitionTerminalProps {
  device: ConnectedDeviceState | null;
  logs: TerminalLogEntry[];
  onClearLogs: () => void;
  onRunCommand: (cmd: string) => Promise<void>;
  onSwitchSlot: (slot: 'a' | 'b') => Promise<void>;
  onOpenConnect: () => void;
  busyAction: string | null;
}

const QUICK_COMMANDS = [
  'fastboot getvar all',
  'fastboot getvar unlocked',
  'fastboot getvar current-slot',
  'adb devices -l',
  'adb shell getprop ro.product.device',
  'fastboot reboot bootloader',
];

export function PartitionTerminal({
  device,
  logs,
  onClearLogs,
  onRunCommand,
  onSwitchSlot,
  onOpenConnect,
  busyAction,
}: PartitionTerminalProps) {
  const [commandInput, setCommandInput] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) return;
    setCommandInput('');
    await onRunCommand(trimmed);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-slate-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              WebUSB Fastboot &amp; ADB Command Console
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {device && (
              <button
                type="button"
                disabled={!!busyAction}
                onClick={() => onRunCommand('fastboot getvar all')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAction ? 'animate-spin' : ''}`} />
                <span>Poll getvar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClearLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-950 text-slate-200 font-mono text-xs h-72 overflow-y-auto space-y-1.5">
          {logs.length === 0 ? (
            <p className="text-slate-500">No commands executed yet in this session.</p>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="flex items-start gap-3 leading-relaxed">
                <span className="text-slate-500 shrink-0 tabular-nums">{entry.timestamp}</span>
                <span className="text-slate-400 uppercase shrink-0 w-16">[{entry.channel}]</span>
                <span
                  className={
                    entry.level === 'error'
                      ? 'text-red-400'
                      : entry.level === 'warn'
                        ? 'text-amber-400'
                        : entry.level === 'success'
                          ? 'text-emerald-400'
                          : 'text-slate-200'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={!device || !!busyAction}
                onClick={() => onRunCommand(cmd)}
                className="px-2.5 py-1 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded text-slate-700 dark:text-slate-300 disabled:opacity-40 whitespace-nowrap"
              >
                {cmd}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              disabled={!device || !!busyAction}
              placeholder={
                device
                  ? 'Enter fastboot or adb command (e.g. fastboot getvar unlocked)...'
                  : 'Connect a device to run commands...'
              }
              className="flex-1 px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!device || !commandInput.trim() || !!busyAction}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 rounded-md whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Run</span>
            </button>
          </form>
        </div>
      </div>

      {device ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Device Partition Map ({device.partitions.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {device.abSlots
                  ? `Seamless A/B device · Active slot _${device.activeSlot}`
                  : 'Legacy single-slot partition layout'}
              </p>
            </div>
            {device.abSlots && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={device.activeSlot === 'a' || !!busyAction}
                  onClick={() => onSwitchSlot('a')}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Activate Slot A
                </button>
                <button
                  type="button"
                  disabled={device.activeSlot === 'b' || !!busyAction}
                  onClick={() => onSwitchSlot('b')}
                  className="px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Activate Slot B
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-6 font-medium">Partition Name</th>
                  <th className="py-2.5 px-4 font-medium">Type</th>
                  <th className="py-2.5 px-4 font-medium text-right">Size</th>
                  <th className="py-2.5 px-4 font-medium">Digest / State</th>
                  <th className="py-2.5 px-4 font-medium">Fastbootd</th>
                  <th className="py-2.5 px-6 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {device.partitions.map((part) => (
                  <tr key={part.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-6 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {part.name}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 capitalize">
                      {part.type}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {part.sizeMb.toLocaleString()} MB
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                      {part.currentHash}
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
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 flex items-center justify-between">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Connect a device to inspect its live partition layout and run ADB/Fastboot commands.
          </span>
          <button
            type="button"
            onClick={onOpenConnect}
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap"
          >
            Connect Phone
          </button>
        </div>
      )}
    </div>
  );
}
