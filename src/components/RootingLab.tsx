import { useState } from 'react';
import { CheckCircle2, FileCode2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ROOT_ENGINES } from '../data/catalog';
import { ConnectedDeviceState, ParsedBootImage, RootMethodId } from '../types/device';
import { parseAndroidBootImage } from '../utils/driverScripts';

interface RootingLabProps {
  device: ConnectedDeviceState | null;
  onOpenConnect: () => void;
  onFlashRoot: (options: {
    method: RootMethodId;
    targetPartition: 'init_boot' | 'boot';
    temporaryBootOnly: boolean;
    file?: File | null;
  }) => Promise<void>;
  busyAction: string | null;
}

export function RootingLab({
  device,
  onOpenConnect,
  onFlashRoot,
  busyAction,
}: RootingLabProps) {
  const [selectedMethod, setSelectedMethod] = useState<RootMethodId>('magisk');
  const [bootFile, setBootFile] = useState<File | null>(null);
  const [parsedBoot, setParsedBoot] = useState<ParsedBootImage | null>(null);
  const [targetPartition, setTargetPartition] = useState<'init_boot' | 'boot'>(
    device?.rootPartitionTarget ?? 'init_boot'
  );
  const [tempBootTest, setTempBootTest] = useState(false);

  const activeEngine = ROOT_ENGINES.find((e) => e.id === selectedMethod) ?? ROOT_ENGINES[0];

  const handleBootFileUpload = async (file: File | null) => {
    setBootFile(file);
    if (!file) {
      setParsedBoot(null);
      return;
    }
    const parsed = await parseAndroidBootImage(file);
    setParsedBoot(parsed);
    if (parsed.recommendedTarget === 'init_boot' || parsed.recommendedTarget === 'boot') {
      setTargetPartition(parsed.recommendedTarget);
    }
  };

  if (!device) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
        <ShieldAlert className="h-8 w-8 text-slate-400 mx-auto" />
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Attach a Handset for Rooting &amp; Image Patching
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Select a USB device or test bench profile to determine whether your phone uses init_boot or boot, inspect boot images in-browser, and flash Magisk, KernelSU, or APatch.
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
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Rooting Engine &amp; Boot Image Inspector
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Device recommendation: <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{device.rootPartitionTarget}.img</span> · Current status:{' '}
              <span className="capitalize">{device.rootStatus}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROOT_ENGINES.map((engine) => {
            const active = selectedMethod === engine.id;
            return (
              <button
                key={engine.id}
                type="button"
                onClick={() => {
                  setSelectedMethod(engine.id);
                  if (engine.id === 'apatch') {
                    setTargetPartition('boot');
                  } else {
                    setTargetPartition(device.rootPartitionTarget);
                  }
                }}
                className={`p-4 text-left rounded-md border transition-colors space-y-1.5 ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {engine.name}
                  </span>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {engine.version}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{engine.architecture}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {engine.targetPartitionRule}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              In-Browser Boot Image Binary Inspector
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Drop any stock or patched <code className="font-mono">boot.img</code> or{' '}
              <code className="font-mono">init_boot.img</code> to verify its <code className="font-mono">ANDROID!</code> header, header version, kernel/ramdisk byte offsets, and SHA-256 hash before flashing.
            </p>
          </div>

          <label
            htmlFor="boot-img-upload"
            className="flex items-center justify-between gap-3 p-4 border border-dashed border-slate-300 dark:border-slate-700 rounded-md cursor-pointer hover:border-blue-500 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileCode2 className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {bootFile ? bootFile.name : 'Select boot.img or init_boot.img'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Parsed locally via DataView &amp; WebCrypto (never uploaded)
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap shrink-0">
              Inspect Image
            </span>
            <input
              id="boot-img-upload"
              type="file"
              accept=".img"
              className="sr-only"
              onChange={(e) => handleBootFileUpload(e.target.files?.[0] ?? null)}
            />
          </label>

          {parsedBoot ? (
            <div className="border border-slate-200 dark:border-slate-800 rounded-md divide-y divide-slate-200 dark:divide-slate-800 text-xs font-mono tabular-nums">
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Magic Signature</span>
                <span
                  className={
                    parsedBoot.isValidMagic
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-red-600 dark:text-red-400 font-semibold'
                  }
                >
                  {parsedBoot.magicString} ({parsedBoot.isValidMagic ? 'Valid Android Boot' : 'Invalid Header'})
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Boot Header Version</span>
                <span className="text-slate-900 dark:text-slate-100">v{parsedBoot.headerVersion}</span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">Kernel / Ramdisk Size</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {(parsedBoot.kernelSize / 1024).toFixed(0)} KB / {(parsedBoot.ramdiskSize / 1024).toFixed(0)} KB
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between">
                <span className="text-slate-500">OS / Patch Level</span>
                <span className="text-slate-900 dark:text-slate-100">
                  {parsedBoot.osVersion} ({parsedBoot.osPatchLevel})
                </span>
              </div>
              <div className="px-4 py-2.5 flex justify-between gap-4">
                <span className="text-slate-500 shrink-0">SHA-256</span>
                <span className="text-slate-700 dark:text-slate-300 truncate">{parsedBoot.sha256}</span>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                {activeEngine.name} Guided Steps
              </p>
              {activeEngine.steps.map((step, idx) => (
                <p key={step} className="tabular-nums">
                  {idx + 1}. {step}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Flash Patched Root Image
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hiding layer: {activeEngine.hidingMechanism}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTargetPartition('init_boot')}
              className={`p-3 text-left rounded-md border text-xs ${
                targetPartition === 'init_boot'
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                init_boot{device.abSlots ? `_${device.activeSlot}` : ''}
              </div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                Android 13+ GKI 2.0 (Magisk / KSU LKM)
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTargetPartition('boot')}
              className={`p-3 text-left rounded-md border text-xs ${
                targetPartition === 'boot'
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                boot{device.abSlots ? `_${device.activeSlot}` : ''}
              </div>
              <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                Legacy devices, KernelSU GKI, &amp; APatch
              </div>
            </button>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={tempBootTest}
              onChange={(e) => setTempBootTest(e.target.checked)}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>
              Use non-destructive temporary boot (<code className="font-mono">fastboot boot</code>) first instead of overwriting partition permanently
            </span>
          </label>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md text-xs font-mono text-slate-700 dark:text-slate-300">
            {tempBootTest
              ? `> fastboot boot ${bootFile ? bootFile.name : `${selectedMethod}_patched_${targetPartition}.img`}`
              : `> fastboot flash ${targetPartition}${device.abSlots ? `_${device.activeSlot}` : ''} ${
                  bootFile ? bootFile.name : `${selectedMethod}_patched_${targetPartition}.img`
                }`}
          </div>

          <button
            type="button"
            disabled={!device.bootloaderUnlocked || !!busyAction}
            onClick={() =>
              onFlashRoot({
                method: selectedMethod,
                targetPartition,
                temporaryBootOnly: tempBootTest,
                file: bootFile,
              })
            }
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors"
          >
            {device.rootStatus === selectedMethod ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Re-Flash {activeEngine.name} Image</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {busyAction === 'root'
                    ? 'Writing Root Image...'
                    : tempBootTest
                      ? `Test Boot ${activeEngine.name}`
                      : `Flash ${activeEngine.name} to ${targetPartition}`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
