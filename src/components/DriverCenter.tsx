import { useMemo, useState } from 'react';
import { Check, Copy, Download, HardDriveDownload, Search, Terminal } from 'lucide-react';
import { OEM_DRIVER_PROFILES } from '../data/catalog';
import { ConnectedDeviceState, HostOS } from '../types/device';
import {
  detectHostOS,
  downloadTextFile,
  generateDriverInstallerScript,
} from '../utils/driverScripts';

interface DriverCenterProps {
  device: ConnectedDeviceState | null;
  onLog: (channel: 'driver', level: 'info' | 'success' | 'warn', message: string) => void;
}

export function DriverCenter({ device, onLog }: DriverCenterProps) {
  const [selectedOs, setSelectedOs] = useState<HostOS>(() => detectHostOS());
  const [selectedOemId, setSelectedOemId] = useState<string>(() => {
    if (!device) return 'all';
    const matched = OEM_DRIVER_PROFILES.find((p) => p.vendorIdNum === device.vendorId);
    return matched ? matched.id : 'all';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedOem = useMemo(() => {
    if (selectedOemId === 'all') return 'all' as const;
    return OEM_DRIVER_PROFILES.find((p) => p.id === selectedOemId) ?? ('all' as const);
  }, [selectedOemId]);

  const scriptBundle = useMemo(
    () => generateDriverInstallerScript(selectedOs, selectedOem),
    [selectedOs, selectedOem]
  );

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return OEM_DRIVER_PROFILES;
    return OEM_DRIVER_PROFILES.filter(
      (p) =>
        p.vendorName.toLowerCase().includes(q) ||
        p.vendorIdHex.toLowerCase().includes(q) ||
        p.protocols.some((proto) => proto.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const handleDownloadScript = () => {
    downloadTextFile(scriptBundle.filename, scriptBundle.content, scriptBundle.mimeType);
    onLog(
      'driver',
      'success',
      `Generated and downloaded ${scriptBundle.filename} for ${selectedOs.toUpperCase()}.`
    );
  };

  const handleCopyScript = async () => {
    await navigator.clipboard.writeText(scriptBundle.content);
    setCopied(true);
    onLog('driver', 'info', `Copied ${scriptBundle.filename} installer script to clipboard.`);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Automated USB Driver &amp; Platform-Tools Installer
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Browsers cannot modify OS kernel drivers silently. Generate and run a verified, single-step installer tailored to your OS and phone manufacturer to bind WinUSB / udev rules and clear local ADB locks.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md self-start shrink-0">
            {(
              [
                { id: 'windows', label: 'Windows 10/11' },
                { id: 'linux', label: 'Linux udev' },
                { id: 'macos', label: 'macOS' },
              ] as const
            ).map((osTab) => (
              <button
                key={osTab.id}
                type="button"
                onClick={() => setSelectedOs(osTab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  selectedOs === osTab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {osTab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="oem-driver-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Target Manufacturer / Chipset
              </label>
              <select
                id="oem-driver-select"
                value={selectedOemId}
                onChange={(e) => setSelectedOemId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="all">Universal All-OEM Bundle (Recommended)</option>
                {OEM_DRIVER_PROFILES.map((oem) => (
                  <option key={oem.id} value={oem.id}>
                    {oem.vendorName} ({oem.vendorIdHex})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-md space-y-2.5 text-xs">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                What this automated script performs
              </p>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-400">
                {selectedOs === 'windows' && (
                  <>
                    <li>1. Stops conflicting adb.exe daemons holding USB interfaces</li>
                    <li>2. Downloads official Google USB INF package</li>
                    <li>3. Installs INF drivers via Windows pnputil /install</li>
                    <li>4. Installs Android Platform-Tools to C:\Android and updates PATH</li>
                  </>
                )}
                {selectedOs === 'linux' && (
                  <>
                    <li>1. Installs adb, fastboot, and usbutils for your distro</li>
                    <li>2. Stops local adb server so browser WebUSB can claim endpoints</li>
                    <li>3. Writes /etc/udev/rules.d/51-android.rules with Vendor IDs</li>
                    <li>4. Adds user to plugdev group and reloads udevadm rules</li>
                  </>
                )}
                {selectedOs === 'macos' && (
                  <>
                    <li>1. Installs or updates android-platform-tools via Homebrew</li>
                    <li>2. Terminates adb &amp; ptpd processes that lock USB devices</li>
                    <li>3. Lists attached Android handsets via system_profiler</li>
                  </>
                )}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadScript}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>Download {scriptBundle.filename}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyScript}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Run: <code className="font-mono text-slate-700 dark:text-slate-300">{scriptBundle.commandHint}</code>
            </p>
          </div>

          <div className="lg:col-span-2 flex flex-col border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-mono text-slate-700 dark:text-slate-300">
                <Terminal className="h-3.5 w-3.5 text-slate-400" />
                <span>{scriptBundle.filename}</span>
              </div>
              <span className="text-slate-500 dark:text-slate-400">
                {selectedOem === 'all' ? 'All 9 OEM Vendor IDs' : selectedOem.vendorName}
              </span>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950/40 overflow-x-auto max-h-80 leading-relaxed">
              {scriptBundle.content}
            </pre>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HardDriveDownload className="h-4 w-4 text-slate-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              OEM USB Driver &amp; Unlock Policy Matrix
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter OEM, VID, or protocol..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-6 font-medium">Manufacturer / Chipset</th>
                <th className="py-3 px-4 font-medium">USB VID</th>
                <th className="py-3 px-4 font-medium">Supported Modes</th>
                <th className="py-3 px-4 font-medium">Windows Driver INF</th>
                <th className="py-3 px-6 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredProfiles.map((oem) => {
                const isConnectedOem = device?.vendorId === oem.vendorIdNum;
                return (
                  <tr
                    key={oem.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      isConnectedOem ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                    }`}
                  >
                    <td className="py-3 px-6">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {oem.vendorName}
                        {isConnectedOem && (
                          <span className="ml-2 text-blue-600 dark:text-blue-400 font-normal">
                            · Connected
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {oem.edlOrFlashTool}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {oem.vendorIdHex}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {oem.protocols.join(' · ')}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                      {oem.windowsInfTarget}
                    </td>
                    <td className="py-3 px-6">
                      <button
                        type="button"
                        onClick={() => setSelectedOemId(oem.id)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap"
                      >
                        Select Script
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
