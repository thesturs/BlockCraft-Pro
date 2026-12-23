/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CloudUpload,
  Code2,
  Download,
  FileCode2,
  LayoutGrid,
  Layers,
  Menu,
  Settings,
  ShieldCheck,
  Sliders,
  X,
  Zap,
} from 'lucide-react';
import { StudioConfig, StudioSection } from './types/plugin';
import {
  loadSampleKitConfig,
  loadStudioConfig,
  resetStudioConfig,
  saveStudioConfig,
} from './utils/storage';
import { OverviewView } from './components/OverviewView';

const BlocksDesignView = lazy(() =>
  import('./components/BlocksDesignView').then((m) => ({ default: m.BlocksDesignView }))
);
const MegaMenuView = lazy(() =>
  import('./components/MegaMenuView').then((m) => ({ default: m.MegaMenuView }))
);
const BlockManagerView = lazy(() =>
  import('./components/BlockManagerView').then((m) => ({ default: m.BlockManagerView }))
);
const CustomBlocksView = lazy(() =>
  import('./components/CustomBlocksView').then((m) => ({ default: m.CustomBlocksView }))
);
const CodeSnippetsView = lazy(() =>
  import('./components/CodeSnippetsView').then((m) => ({ default: m.CodeSnippetsView }))
);
const PerformanceView = lazy(() =>
  import('./components/PerformanceView').then((m) => ({ default: m.PerformanceView }))
);
const DriveReleasesView = lazy(() =>
  import('./components/DriveReleasesView').then((m) => ({ default: m.DriveReleasesView }))
);
const SettingsModulesView = lazy(() =>
  import('./components/SettingsModulesView').then((m) => ({ default: m.SettingsModulesView }))
);
const PackageInspectorView = lazy(() =>
  import('./components/PackageInspectorView').then((m) => ({ default: m.PackageInspectorView }))
);
const DocumentationDrawer = lazy(() =>
  import('./components/DocumentationDrawer').then((m) => ({ default: m.DocumentationDrawer }))
);

function WorkspaceFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50/60 p-8"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
        <span>Loading workspace…</span>
      </div>
    </div>
  );
}

const NAV_ITEMS: Array<{
  id: StudioSection;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', breadcrumb: 'Overview & Conflict Audit', icon: LayoutGrid },
  { id: 'blocks-design', label: 'Blocks & Styles', breadcrumb: 'Blocks, Global Styles & Overlays', icon: Layers },
  { id: 'mega-menu', label: 'Mega Menu', breadcrumb: 'Responsive Mega Menu Builder', icon: Menu },
  { id: 'block-manager', label: 'Block Manager', breadcrumb: 'Block Manager Governance', icon: ShieldCheck },
  { id: 'custom-blocks', label: 'Custom Blocks Pro', breadcrumb: 'Custom Blocks & Meta Fields', icon: Sliders },
  { id: 'code-snippets', label: 'Code Snippets', breadcrumb: 'Flat-File Code Snippets', icon: Code2 },
  { id: 'performance', label: 'Performance', breadcrumb: 'Frontend Speed & Performance', icon: Zap },
  { id: 'drive-releases', label: 'Releases & Updates', breadcrumb: 'Releases & Dual-Source Auto-Updater', icon: CloudUpload },
  { id: 'settings', label: 'Settings & Modules', breadcrumb: 'Settings & Companion Modules', icon: Settings },
  { id: 'package-inspector', label: 'Package Inspector', breadcrumb: 'Package Inspector & Backup', icon: FileCode2 },
];

export default function App() {
  const [config, setConfig] = useState<StudioConfig>(() => loadStudioConfig());
  const [activeSection, setActiveSection] = useState<StudioSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const handleConfigChange = useCallback((next: StudioConfig) => {
    setConfig(next);
    saveStudioConfig(next);
  }, []);

  const handleResetDefaults = useCallback(() => {
    const fresh = resetStudioConfig();
    setConfig(fresh);
    showToast('Workspace cleared to clean production baseline (0 sample items).');
  }, [showToast]);

  const handleLoadSampleKit = useCallback(() => {
    const sample = loadSampleKitConfig();
    setConfig(sample);
    showToast('Loaded optional Studio Sample Kit for preview. Clear to Clean Slate before production export.');
  }, [showToast]);

  const handleExportZip = useCallback(async () => {
    setIsExporting(true);
    try {
      const { buildPluginZipBlob } = await import('./compiler/pluginPackageCompiler');
      const blob = await buildPluginZipBlob(config);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${config.pluginSlug}-pro-v${config.pluginVersion}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast(`Exported ${config.pluginSlug}-pro-v${config.pluginVersion}.zip (WordPress ${config.wpTestedUpTo} ready).`);
    } catch (err) {
      showToast(
        err instanceof Error ? `ZIP export failed: ${err.message}` : 'Unable to generate plugin ZIP.'
      );
    } finally {
      setIsExporting(false);
    }
  }, [config, showToast]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: StudioSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const renderSidebarContent = () => (
    <div className="flex min-h-full flex-col justify-between bg-slate-50">
      <div>
        <div className="flex h-15 items-center justify-between border-b border-slate-200 px-5">
          <button
            type="button"
            onClick={() => handleSelectNav('overview')}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            {config.pluginName}
          </button>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/60 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Studio Workspace Navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-700 shadow-2xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-200 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => {
            setDocsOpen(true);
            setMobileMenuOpen(false);
          }}
          className="flex min-h-[44px] lg:min-h-[40px] w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
        >
          <BookOpen className="h-4 w-4 text-slate-500" />
          <span>Documentation &amp; Guide</span>
        </button>

        <div className="px-1 font-mono text-[11px] leading-relaxed text-slate-500 tabular-nums">
          <div>Studio v{config.studioVersion} · Plugin v{config.pluginVersion}</div>
          <div>WordPress {config.wpRequiresAtLeast}–{config.wpTestedUpTo} · PHP {config.phpRequires}+</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-white text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-900/40 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="h-dvh w-72 max-w-[85vw] overflow-y-auto border-r border-slate-200 bg-slate-50 shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb Left — Primary Action Right (60px max) */}
        <header className="studio-topbar sticky top-0 z-30 flex h-15 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 bg-white/95 px-3 sm:px-6 lg:px-8 backdrop-blur-xs">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden font-medium text-slate-500 sm:inline whitespace-nowrap">
                {config.pluginName}
              </span>
              <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {currentNav.breadcrumb}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectNav('drive-releases')}
              className={`hidden md:inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'drive-releases'
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CloudUpload className="h-3.5 w-3.5 shrink-0" />
              <span>Publish to Drive</span>
            </button>
            <button
              type="button"
              onClick={handleExportZip}
              disabled={isExporting}
              className="inline-flex min-h-[40px] sm:min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-lg bg-blue-600 px-3 sm:px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{isExporting ? 'Compiling…' : 'Export ZIP'}</span>
              <span className="hidden sm:inline">{isExporting ? 'Compiling…' : 'Export Plugin ZIP'}</span>
            </button>
          </div>
        </header>

        {/* Active Workspace Viewport */}
        <main className="mx-auto w-full max-w-[1440px] 2xl:max-w-[1600px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {activeSection === 'overview' && (
            <OverviewView
              config={config}
              onNavigate={handleSelectNav}
              onExportZip={handleExportZip}
              onLoadSampleKit={handleLoadSampleKit}
              onResetDefaults={handleResetDefaults}
              isExporting={isExporting}
            />
          )}
          {activeSection !== 'overview' && (
            <Suspense fallback={<WorkspaceFallback />}>
              {activeSection === 'blocks-design' && (
                <BlocksDesignView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'mega-menu' && (
                <MegaMenuView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'block-manager' && (
                <BlockManagerView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'custom-blocks' && (
                <CustomBlocksView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'code-snippets' && (
                <CodeSnippetsView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'performance' && (
                <PerformanceView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'drive-releases' && (
                <DriveReleasesView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                  onOpenInspector={() => handleSelectNav('package-inspector')}
                />
              )}
              {activeSection === 'settings' && (
                <SettingsModulesView
                  config={config}
                  onChange={handleConfigChange}
                  onToast={showToast}
                />
              )}
              {activeSection === 'package-inspector' && (
                <PackageInspectorView
                  config={config}
                  onImportConfig={handleConfigChange}
                  onLoadSampleKit={handleLoadSampleKit}
                  onResetDefaults={handleResetDefaults}
                  onExportZip={handleExportZip}
                  onOpenDriveReleases={() => handleSelectNav('drive-releases')}
                  isExporting={isExporting}
                  onToast={showToast}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Accessible Documentation & Developer Reference Drawer */}
      {docsOpen && (
        <Suspense fallback={null}>
          <DocumentationDrawer
            open={docsOpen}
            onClose={() => setDocsOpen(false)}
            config={config}
          />
        </Suspense>
      )}

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span className="min-w-0 break-words">{toast}</span>
        </div>
      )}
    </div>
  );
}
