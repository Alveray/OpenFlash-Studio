import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  KeyRound,
  LockOpen,
  ShieldCheck,
} from 'lucide-react';
import { OEM_DRIVER_PROFILES, RECOVERY_CATALOG } from '../data/catalog';
import { ConnectedDeviceState, ParsedBootImage } from '../types/device';
import { parseAndroidBootImage } from '../utils/driverScripts';

interface BootloaderRecoveryProps {
  device: ConnectedDeviceState | null;
  onOpenConnect: () => void;
  onUnlockBootloader: (unlockToken?: string) => Promise<void>;
  onFlashRecovery: (
    recoveryName: string,
    targetPartition: 'recovery' | 'boot' | 'vendor_boot',
    file?: File | null
  ) => Promise<void>;
  busyAction: string | null;
}

export function BootloaderRecovery({
  device,
  onOpenConnect,
  onUnlockBootloader,
  onFlashRecovery,
  busyAction,
}: BootloaderRecoveryProps) {
  const [wipeConfirmed, setWipeConfirmed] = useState(false);
  const [oemUnlockChecked, setOemUnlockChecked] = useState(false);
  const [unlockToken, setUnlockToken] = useState('');
  const [selectedRecoveryId, setSelectedRecoveryId] = useState<string>('twrp');
  const [targetPartition, setTargetPartition] = useState<'recovery' | 'boot' | 'vendor_boot'>('recovery');
  const [recoveryFile, setRecoveryFile] = useState<File | null>(null);
  const [parsedRecovery, setParsedRecovery] = useState<ParsedBootImage | null>(null);

  const oemPolicy = useMemo(() => {
    if (!device) return OEM_DRIVER_PROFILES[0];
    return (
      OEM_DRIVER_PROFILES.find((p) => p.vendorIdNum === device.vendorId) ?? OEM_DRIVER_PROFILES[0]
    );
  }, [device]);

  const handleFileChange = async (file: File | null) => {
    setRecoveryFile(file);
    if (!file) {
      setParsedRecovery(null);
      return;
    }
    const parsed = await parseAndroidBootImage(file);
    setParsedRecovery(parsed);
  };

  if (!device) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
        <KeyRound className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          No Target Phone Attached
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Connect a handset via WebUSB or load a virtual test device to unlock the bootloader and flash a custom recovery.
        </p>
        <button
          type="button"
          onClick={onOpenConnect}
          className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
        >
          Connect Phone
        </button>
      </div>
    );
  }

  const selectedRecovery = RECOVERY_CATALOG.find((r) => r.id === selectedRecoveryId) ?? RECOVERY_CATALOG[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                01. Bootloader Unlock
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {oemPolicy.vendorName} · Policy: {oemPolicy.unlockPolicy.replace('-', ' ')}
              </p>
            </div>
            {device.bootloaderUnlocked ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Unlocked</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <span>Locked</span>
              </span>
            )}
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md text-xs text-slate-700 dark:text-slate-300 space-y-2">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              OEM Unlocking Procedure ({device.manufacturer})
            </p>
            <p>{oemPolicy.unlockSummary}</p>
            <p className="font-mono text-slate-500 dark:text-slate-400">
              Current mode: {device.mode.toUpperCase()} · Required: FASTBOOT / DOWNLOAD
            </p>
          </div>

          {!device.bootloaderUnlocked ? (
            <div className="space-y-4">
              {oemPolicy.unlockPolicy === 'vendor-token' && (
                <div>
                  <label
                    htmlFor="unlock-token-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    OEM Unlock Key / Token
                  </label>
                  <input
                    id="unlock-token-input"
                    type="text"
                    value={unlockToken}
                    onChange={(e) => setUnlockToken(e.target.value)}
                    placeholder="Paste vendor unlock key (e.g. 0x... or 20-char key)"
                    className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oemUnlockChecked}
                    onChange={(e) => setOemUnlockChecked(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    Developer Options &rarr; <strong>OEM Unlocking</strong> is toggled ON on the handset.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wipeConfirmed}
                    onChange={(e) => setWipeConfirmed(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    I understand unlocking the bootloader triggers an immediate factory reset and wipes <code className="font-mono">userdata</code>.
                  </span>
                </label>
              </div>

              <button
                type="button"
                disabled={
                  !oemUnlockChecked ||
                  !wipeConfirmed ||
                  !!busyAction ||
                  (oemPolicy.unlockPolicy === 'vendor-token' && unlockToken.trim().length < 6)
                }
                onClick={() => onUnlockBootloader(unlockToken.trim() || undefined)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors"
              >
                <LockOpen className="h-4 w-4" />
                <span>
                  {busyAction === 'unlock'
                    ? 'Sending Unlock Command...'
                    : 'Execute fastboot flashing unlock'}
                </span>
              </button>
            </div>
          ) : (
            <div className="p-4 border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-md text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Bootloader verified unlocked</p>
                <p className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                  You can now flash custom recovery images, disabled vbmeta descriptors, custom ROMs, and patched boot images.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              02. Custom Recovery Flasher
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Install TWRP, OrangeFox, LineageOS Recovery, or PitchBlack onto your target partition.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {RECOVERY_CATALOG.map((rec) => {
              const active = selectedRecoveryId === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedRecoveryId(rec.id)}
                  className={`p-3 text-left rounded-md border transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {rec.name}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {rec.version}
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            {selectedRecovery.bestFor}. {selectedRecovery.flashNote}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="recovery-partition"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Target Partition
              </label>
              <select
                id="recovery-partition"
                value={targetPartition}
                onChange={(e) =>
                  setTargetPartition(e.target.value as 'recovery' | 'boot' | 'vendor_boot')
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="recovery">
                  {device.abSlots ? `recovery_${device.activeSlot}` : 'recovery'}
                </option>
                <option value="vendor_boot">
                  {device.abSlots ? `vendor_boot_${device.activeSlot}` : 'vendor_boot'}
                </option>
                <option value="boot">
                  {device.abSlots ? `boot_${device.activeSlot}` : 'boot'}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="recovery-file-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Local Recovery .img (Optional)
              </label>
              <label
                htmlFor="recovery-file-input"
                className="flex items-center gap-2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 rounded-md cursor-pointer hover:border-blue-500 truncate"
              >
                <FileUp className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate text-slate-700 dark:text-slate-300">
                  {recoveryFile ? recoveryFile.name : 'Choose recovery.img'}
                </span>
                <input
                  id="recovery-file-input"
                  type="file"
                  accept=".img"
                  className="sr-only"
                  onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          {parsedRecovery && (
            <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-xs font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Magic Header:</span>
                <span
                  className={
                    parsedRecovery.isValidMagic
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }
                >
                  {parsedRecovery.magicString} (Header v{parsedRecovery.headerVersion})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SHA-256:</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {parsedRecovery.sha256.slice(0, 20)}...
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!device.bootloaderUnlocked || !!busyAction}
            onClick={() => onFlashRecovery(selectedRecovery.id, targetPartition, recoveryFile)}
            className="w-full py-2.5 px-4 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors"
          >
            {busyAction === 'recovery'
              ? 'Flashing Recovery Partition...'
              : `Flash ${selectedRecovery.name} to ${targetPartition}`}
          </button>
        </div>
      </div>
    </div>
  );
}
