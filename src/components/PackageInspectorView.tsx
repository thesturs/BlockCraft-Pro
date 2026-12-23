import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CloudUpload,
  Copy,
  Download,
  FileCode2,
  FolderPlus,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { StudioConfig } from '../types/plugin';
import { compilePluginFiles, GeneratedPluginFile } from '../compiler/pluginPackageCompiler';
import { countUserRecords, validateImportedConfig } from '../utils/storage';

interface PackageInspectorViewProps {
  config: StudioConfig;
  onImportConfig: (next: StudioConfig) => void;
  onLoadSampleKit: () => void;
  onResetDefaults: () => void;
  onExportZip: () => void;
  onOpenDriveReleases?: () => void;
  isExporting: boolean;
  onToast: (message: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export const PackageInspectorView: React.FC<PackageInspectorViewProps> = ({
  config,
  onImportConfig,
  onLoadSampleKit,
  onResetDefaults,
  onExportZip,
  onOpenDriveReleases,
  isExporting,
  onToast,
}) => {
  const files = useMemo(() => compilePluginFiles(config), [config]);
  const userRecordCount = useMemo(() => countUserRecords(config), [config]);
  const [search, setSearch] = useState('');
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.category.toLowerCase().includes(q)
    );
  }, [files, search]);

  const grouped = useMemo(() => {
    const map = new Map<GeneratedPluginFile['category'], GeneratedPluginFile[]>();
    filteredFiles.forEach((f) => {
      const list = map.get(f.category) ?? [];
      list.push(f);
      map.set(f.category, list);
    });
    return Array.from(map.entries());
  }, [filteredFiles]);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedPath) ?? files[0],
    [files, selectedPath]
  );

  const totalBytes = useMemo(() => files.reduce((acc, f) => acc + f.sizeBytes, 0), [files]);

  const handleCopyFile = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      onToast(`Copied ${activeFile.path}.`);
    } catch {
      onToast('Clipboard unavailable in this browser.');
    }
  };

  const handleDownloadJsonBackup = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.pluginSlug}-studio-backup-v${config.pluginVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Downloaded unified Studio JSON backup.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const { config: parsed, error } = validateImportedConfig(text);
      if (error || !parsed) {
        setImportError(error || 'Unable to import configuration.');
      } else {
        setImportError(null);
        onImportConfig(parsed);
        onToast('Imported BlockCraft Pro Studio JSON backup.');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Plugin Package Inspector &amp; Backup
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-mono tabular-nums">{files.length}</span> compiled files ·{' '}
            <span className="font-mono tabular-nums">{formatBytes(totalBytes)}</span> uncompressed ·{' '}
            {userRecordCount === 0 ? 'Clean production build (0 samples)' : `${userRecordCount} configured item${userRecordCount === 1 ? '' : 's'}`} · WordPress {config.wpTestedUpTo}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </button>
          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileCode2 className="h-3.5 w-3.5" /> Export JSON
          </button>
          {userRecordCount === 0 ? (
            <button
              type="button"
              onClick={onLoadSampleKit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Load Sample Kit
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear to Clean Slate
            </button>
          )}
          {onOpenDriveReleases && (
            <button
              type="button"
              onClick={onOpenDriveReleases}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 whitespace-nowrap"
            >
              <CloudUpload className="h-3.5 w-3.5" /> Publish to Drive
            </button>
          )}
          <button
            type="button"
            onClick={onExportZip}
            disabled={isExporting}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Building ZIP…' : `Download ${config.pluginSlug}-pro.zip`}
          </button>
        </div>
      </div>

      {importError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <strong className="font-semibold">Import failed:</strong> {importError}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* File Explorer */}
        <div className="space-y-3 lg:col-span-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Filter compiled files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900"
            />
          </div>

          <div className="max-h-[600px] overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
            {grouped.map(([category, list]) => (
              <div key={category} className="p-2">
                <div className="px-2 py-1.5 text-[11px] font-semibold text-slate-500">
                  {category} ({list.length})
                </div>
                <div className="space-y-0.5">
                  {list.map((file) => (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors ${
                        activeFile?.path === file.path
                          ? 'bg-blue-50 text-blue-700 font-medium'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-mono text-xs">{file.path}</span>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Source Viewer */}
        {activeFile && (
          <div className="flex flex-col rounded-lg border border-slate-200 bg-white lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div className="min-w-0">
                <div className="truncate font-mono text-xs font-semibold text-slate-900">
                  {config.pluginSlug}-pro/{activeFile.path}
                </div>
                <div className="text-[11px] text-slate-500">
                  {activeFile.category} · {activeFile.language.toUpperCase()} ·{' '}
                  <span className="font-mono tabular-nums">{formatBytes(activeFile.sizeBytes)}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyFile}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Source
              </button>
            </div>
            <pre className="max-h-[580px] flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-800">
              {activeFile.content}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
