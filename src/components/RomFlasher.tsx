import { useMemo, useState } from 'react';
import { CheckCircle2, FileArchive, Layers, Play, ShieldAlert } from 'lucide-react';
import { CUSTOM_ROM_CATALOG } from '../data/catalog';
import { ConnectedDeviceState, CustomRomEntry } from '../types/device';
import { computeSha256Hex } from '../utils/driverScripts';

interface RomFlasherProps {
  device: ConnectedDeviceState | null;
  onOpenConnect: () => void;
  onFlashRom: (options: {
    romName: string;
    method: CustomRomEntry['flashMethod'];
    disableVbmeta: boolean;
    wipeData: boolean;
    flashGapps: boolean;
    localFile?: File | null;
  }) => Promise<void>;
  busyAction: string | null;
  flashProgress: number;
}

export function RomFlasher({
  device,
  onOpenConnect,
  onFlashRom,
  busyAction,
  flashProgress,
}: RomFlasherProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'compatible'>('compatible');
  const [selectedRomId, setSelectedRomId] = useState<string>(CUSTOM_ROM_CATALOG[0].id);
  const [localZip, setLocalZip] = useState<File | null>(null);
  const [localSha256, setLocalSha256] = useState<string | null>(null);
  const [hashingFile, setHashingFile] = useState(false);

  const [disableVbmeta, setDisableVbmeta] = useState(false);
  const [wipeData, setWipeData] = useState(true);
  const [flashGapps, setFlashGapps] = useState(false);

  const filteredRoms = useMemo(() => {
    if (!device || filterMode === 'all') return CUSTOM_ROM_CATALOG;
    return CUSTOM_ROM_CATALOG.filter(
      (rom) =>
        rom.supportedCodenames.includes(device.codename) ||
        rom.supportedCodenames.includes('universal')
    );
  }, [device, filterMode]);

  const selectedRom = useMemo(
    () => CUSTOM_ROM_CATALOG.find((r) => r.id === selectedRomId) ?? CUSTOM_ROM_CATALOG[0],
    [selectedRomId]
  );

  const handleSelectLocalArchive = async (file: File | null) => {
    setLocalZip(file);
    setLocalSha256(null);
    if (!file) return;
    if (file.size <= 250 * 1024 * 1024) {
      setHashingFile(true);
      try {
        const buf = await file.arrayBuffer();
        const digest = await computeSha256Hex(buf);
        setLocalSha256(digest);
      } finally {
        setHashingFile(false);
      }
    } else {
      setLocalSha256('Streamed (>250 MB — verified in chunks during transfer)');
    }
  };

  if (!device) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
        <Layers className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Connect a Handset to Stage a Custom ROM
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Pair your phone over USB or load a virtual device to check ROM compatibility, disable AVB vbmeta if needed, and execute the flash sequence.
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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Select Custom ROM Distribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Target codename: <span className="font-mono">{device.codename}</span> · Active slot{' '}
                <span className="font-mono">{device.abSlots ? device.activeSlot.toUpperCase() : 'A-ONLY'}</span>
              </p>
            </div>

            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-md self-start">
              <button
                type="button"
                onClick={() => setFilterMode('compatible')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  filterMode === 'compatible'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Compatible ({filteredRoms.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All ROMs ({CUSTOM_ROM_CATALOG.length})
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md">
            {filteredRoms.map((rom) => {
              const selected = rom.id === selectedRom.id && !localZip;
              return (
                <button
                  key={rom.id}
                  type="button"
                  onClick={() => {
                    setSelectedRomId(rom.id);
                    setLocalZip(null);
                    setLocalSha256(null);
                    setDisableVbmeta(rom.requiresVbmetaDisable);
                  }}
                  className={`w-full p-4 text-left transition-colors ${
                    selected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {rom.name}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {rom.androidBase} · {rom.sizeGb.toFixed(2)} GB · {rom.maintainerType}
                    </div>
                  </div>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                    {rom.version} · Method: {rom.flashMethod} · {rom.gappsIncluded ? 'GApps Built-in' : 'Vanilla (No GApps)'}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {rom.highlights.map((h) => (
                      <li key={h}>· {h}</li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <div className="pt-2">
            <label
              htmlFor="local-rom-zip"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-dashed border-slate-300 dark:border-slate-700 rounded-md cursor-pointer hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileArchive className="h-5 w-5 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {localZip ? localZip.name : 'Or load local ROM .zip / factory .tgz / super.img'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate font-mono">
                    {hashingFile
                      ? 'Computing SHA-256 digest...'
                      : localSha256
                        ? `SHA-256: ${localSha256}`
                        : 'Select archive from disk for checksum validation & flashing'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
                Browse Archive
              </span>
              <input
                id="local-rom-zip"
                type="file"
                accept=".zip,.tgz,.tar,.img,.bin"
                className="sr-only"
                onChange={(e) => handleSelectLocalArchive(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5 h-fit">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Flash Sequence Pipeline
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Target: {localZip ? localZip.name : `${selectedRom.name} (${selectedRom.version})`}
            </p>
          </div>

          {!device.bootloaderUnlocked && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-md flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>Unlock the bootloader before flashing any custom ROM or modified vbmeta image.</span>
            </div>
          )}

          <div className="space-y-3 border-t border-b border-slate-200 dark:border-slate-800 py-4">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={disableVbmeta}
                onChange={(e) => setDisableVbmeta(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                Flash <code className="font-mono">vbmeta</code> with{' '}
                <code className="font-mono">--disable-verity --disable-verification</code>
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={wipeData}
                onChange={(e) => setWipeData(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                Format <code className="font-mono">userdata</code> &amp; metadata (clean flash required when switching ROMs)
              </span>
            </label>

            {!selectedRom.gappsIncluded && !localZip && (
              <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={flashGapps}
                  onChange={(e) => setFlashGapps(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  Queue MindTheGapps 15 sideload after ROM installation
                </span>
              </label>
            )}
          </div>

          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 font-mono">
            <div className="flex justify-between">
              <span>1. Verify Bootloader</span>
              <span className={device.bootloaderUnlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}>
                {device.bootloaderUnlocked ? 'PASS' : 'LOCKED'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>2. Recovery / Fastbootd</span>
              <span>{selectedRom.recommendedRecovery}</span>
            </div>
            <div className="flex justify-between">
              <span>3. AVB vbmeta</span>
              <span>{disableVbmeta ? 'Disable Verity' : 'Keep Verified'}</span>
            </div>
            <div className="flex justify-between">
              <span>4. Stream &amp; Flash</span>
              <span>{selectedRom.flashMethod}</span>
            </div>
          </div>

          {busyAction === 'rom' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
                <span>Flashing partitions...</span>
                <span>{flashProgress}%</span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-200"
                  style={{ width: `${flashProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!device.bootloaderUnlocked || !!busyAction}
            onClick={() =>
              onFlashRom({
                romName: localZip ? localZip.name : `${selectedRom.name} ${selectedRom.version}`,
                method: selectedRom.flashMethod,
                disableVbmeta,
                wipeData,
                flashGapps,
                localFile: localZip,
              })
            }
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors"
          >
            {busyAction === 'rom' ? (
              <>
                <CheckCircle2 className="h-4 w-4 animate-pulse" />
                <span>Flashing ROM ({flashProgress}%)</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Start ROM Flash Sequence</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
