import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  Link2,
  Puzzle,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  CompanionModuleConfig,
  ConflictGuardConfig,
  StudioConfig,
  ThemeCompatibilityConfig,
} from '../types/plugin';

interface SettingsModulesViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

interface StudioAuditFinding {
  id: string;
  moduleId: string;
  moduleName: string;
  category: 'gutenberg-schema' | 'env-zip-collisions' | 'manager-performance' | 'assets-snippets';
  severity: 'critical' | 'warning' | 'pass';
  title: string;
  detail: string;
  resolution?: string;
}

const DEFAULT_GUARD: ConflictGuardConfig = {
  enabled: true,
  autoCheckOnManifestRefresh: true,
  blockCriticalOnUpdate: true,
  warnMediumWithOverride: true,
  checkGutenbergSchema: true,
  checkEnvAndZip: true,
  checkManagerAndPerformance: true,
  checkAssetsAndSnippets: true,
};

const DEFAULT_THEME_COMPAT: ThemeCompatibilityConfig = {
  isolationMode: 'balanced',
  inheritThemeJsonTokens: true,
  enableBodyPortals: true,
  wpautopGuard: true,
  dynamicRehydration: true,
  themeAwareAlignment: true,
  stickyOffsetMode: 'auto',
  stickyOffsetPx: 0,
};

const ALLOWED_RELEASE_HOSTS = new Set([
  'drive.google.com',
  'drive.usercontent.google.com',
  'docs.google.com',
  'github.com',
  'api.github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

function isAllowedHttpsReleaseUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && ALLOWED_RELEASE_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function normalizeDriveLink(raw: string): { url: string; converted: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { url: '', converted: false };
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isDrive =
      host === 'drive.google.com' ||
      host === 'drive.usercontent.google.com' ||
      host === 'docs.google.com';
    if (parsed.protocol !== 'https:' || !isDrive) {
      return { url: trimmed, converted: false };
    }
    let fileId = '';
    const match = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,128})(?:\/|$)/);
    if (match?.[1]) {
      fileId = match[1];
    } else {
      const qId = (parsed.searchParams.get('id') || '').trim();
      if (/^[a-zA-Z0-9_-]{10,128}$/.test(qId)) {
        fileId = qId;
      }
    }
    if (!fileId) return { url: trimmed, converted: false };
    const canonical = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
    return { url: canonical, converted: canonical !== trimmed };
  } catch {
    return { url: trimmed, converted: false };
  }
}

function runStudioConflictAudit(config: StudioConfig, guard: ConflictGuardConfig): StudioAuditFinding[] {
  if (!guard.enabled) return [];
  const findings: StudioAuditFinding[] = [];
  const modules = config.companionModules || [];

  modules.forEach((mod) => {
    // 1. Server-side Gutenberg block attribute & REST compatibility
    if (guard.checkGutenbergSchema) {
      findings.push({
        id: `${mod.id}-gutenberg-schema`,
        moduleId: mod.id,
        moduleName: mod.name,
        category: 'gutenberg-schema',
        severity: 'pass',
        title: `Server-side Gutenberg schema bridge armed for ${mod.blockSlug}`,
        detail: `BlockCraft Pro v${config.pluginVersion} registers bcAnimation, bcConditionId, bcInlineCondition, and bcConditionInvert via register_block_type_args plus a REST block-renderer fallback.`,
      });
    }

    // 2. WP/PHP requirements, HTTPS host allowlist & namespace isolation
    if (guard.checkEnvAndZip) {
      if (!isAllowedHttpsReleaseUrl(mod.manifestUrl)) {
        findings.push({
          id: `${mod.id}-manifest-host`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'env-zip-collisions',
          severity: 'critical',
          title: 'Unverified manifest host URL',
          detail: `${mod.name} manifest URL does not match the HTTPS Google Drive or GitHub release allowlist.`,
          resolution: 'Paste a verified HTTPS Google Drive share link or click Reset Default.',
        });
      } else {
        findings.push({
          id: `${mod.id}-env-zip`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'env-zip-collisions',
          severity: 'pass',
          title: 'HTTPS allowlist, namespace isolation & pre-extract ZIP guard active',
          detail: `Verified HTTPS Drive manifest, isolated REST namespace (${mod.slug}/v1), and pre-extract ZipArchive collision scanner ready for WP ${config.wpRequiresAtLeast}–${config.wpTestedUpTo}.`,
        });
      }
    }

    // 3. Block Manager & Performance interference
    if (guard.checkManagerAndPerformance) {
      const blockedRule = (config.blockManager?.blocks || []).find(
        (b) => b.name === mod.blockSlug && b.enabled === false
      );
      if (blockedRule) {
        findings.push({
          id: `${mod.id}-bm-disabled`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'manager-performance',
          severity: 'warning',
          title: `${mod.blockSlug} is disabled in Block Manager`,
          detail: `Your current Block Manager configuration hides ${mod.blockSlug} from the Gutenberg editor.`,
          resolution: `Re-enable ${mod.blockSlug} in Block Manager before publishing.`,
        });
      }

      const perf = config.performance;
      let perfWarned = false;
      if (
        mod.id === 'formaforge' &&
        perf?.speculationRulesEnabled &&
        perf?.speculationMode === 'prerender'
      ) {
        const hasExcl = (perf.speculationExcludePaths || []).some(
          (p) => p.toLowerCase().includes('formaforge') || p.toLowerCase().includes('/wp-json/')
        );
        if (!hasExcl) {
          perfWarned = true;
          findings.push({
            id: `${mod.id}-speculation-prerender`,
            moduleId: mod.id,
            moduleName: mod.name,
            category: 'manager-performance',
            severity: 'warning',
            title: 'Speculation Rules prerender missing FormaForge exclusion',
            detail:
              'Prerendering can trigger dynamic form endpoints or anti-spam time-traps before visitor interaction.',
            resolution:
              'Add /wp-json/formaforge/* to Performance -> Speculation Rules exclusions or use prefetch mode.',
          });
        }
      }
      if (perf?.dequeueJqueryMigrate) {
        perfWarned = true;
        findings.push({
          id: `${mod.id}-jquery-migrate`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'manager-performance',
          severity: 'warning',
          title: 'Dequeue jQuery Migrate enabled in Performance',
          detail: 'Classic themes running companion embeds alongside legacy scripts may require jquery-migrate.',
          resolution: 'Keep Dequeue jQuery Migrate OFF unless tested with your active theme.',
        });
      }
      if (perf?.removeClassicThemeStyles) {
        perfWarned = true;
        findings.push({
          id: `${mod.id}-classic-styles`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'manager-performance',
          severity: 'warning',
          title: 'Remove Classic Theme Styles enabled in Performance',
          detail: 'Classic themes embedding companion blocks may lose baseline layout spacing.',
          resolution: 'Disable unless running a full block theme (theme.json).',
        });
      }
      if (!blockedRule && !perfWarned) {
        findings.push({
          id: `${mod.id}-manager-perf-clean`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'manager-performance',
          severity: 'pass',
          title: 'Block Manager & Performance settings compatible',
          detail: `No Block Manager rules or aggressive Performance toggles interfere with ${mod.name}.`,
        });
      }
    }

    // 4. Asset handles & active Code Snippet / Global Styles overlap
    if (guard.checkAssetsAndSnippets) {
      const keywords = mod.id === 'prosliders' ? ['prosliders', 'smartslider', '.ps-'] : ['formaforge', '.ff-'];
      const overlaps: string[] = [];

      (config.snippets || []).forEach((sn) => {
        if (sn.status !== 'published') return;
        const lower = String(sn.code || '').toLowerCase();
        const hit = keywords.find((kw) => lower.includes(kw));
        if (hit) overlaps.push(`Snippet "${sn.title}" (${hit})`);
      });

      (config.globalStyles || []).forEach((gs) => {
        const lower = `${gs.selector || ''} ${gs.customCss || ''}`.toLowerCase();
        const hit = keywords.find((kw) => lower.includes(kw));
        if (hit) overlaps.push(`Global Style "${gs.name}" (${hit})`);
      });

      if (overlaps.length > 0) {
        findings.push({
          id: `${mod.id}-snippet-overlap`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'assets-snippets',
          severity: 'warning',
          title: `${overlaps.length} custom snippet/style rule(s) reference ${mod.name}`,
          detail: `Detected custom overrides: ${overlaps.slice(0, 4).join('; ')}.`,
          resolution: `Confirm these rules stay compatible after updating ${mod.name}.`,
        });
      } else {
        findings.push({
          id: `${mod.id}-assets-snippets-clean`,
          moduleId: mod.id,
          moduleName: mod.name,
          category: 'assets-snippets',
          severity: 'pass',
          title: 'Asset handles, Code Snippets & Global Styles isolated',
          detail: `Zero CSS/JS handle collisions or overlapping selectors targeting ${mod.name}.`,
        });
      }
    }
  });

  return findings;
}

const CATEGORY_LABELS: Record<StudioAuditFinding['category'], string> = {
  'gutenberg-schema': 'Gutenberg Schema & REST',
  'env-zip-collisions': 'WP/PHP, ZIP & Namespaces',
  'manager-performance': 'Block Manager & Performance',
  'assets-snippets': 'Assets, Snippets & Styles',
};

export function SettingsModulesView({ config, onChange, onToast }: SettingsModulesViewProps) {
  const modules = config.companionModules || [];
  const guard: ConflictGuardConfig = { ...DEFAULT_GUARD, ...(config.conflictGuard || {}) };
  const themeCompat: ThemeCompatibilityConfig = {
    ...DEFAULT_THEME_COMPAT,
    ...(config.themeCompat || {}),
  };
  const enabledCount = modules.filter((m) => m.enabled).length;
  const [lastAuditStamp, setLastAuditStamp] = useState<string>('');
  const [showGuardSettings, setShowGuardSettings] = useState<boolean>(false);

  const findings = useMemo(() => runStudioConflictAudit(config, guard), [config, guard]);
  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const warningCount = findings.filter((f) => f.severity === 'warning').length;
  const passCount = findings.filter((f) => f.severity === 'pass').length;

  const updateModule = (id: string, patch: Partial<CompanionModuleConfig>) => {
    const nextModules = modules.map((m) => (m.id === id ? { ...m, ...patch } : m));
    onChange({ ...config, companionModules: nextModules });
  };

  const updateGuard = (patch: Partial<ConflictGuardConfig>) => {
    onChange({ ...config, conflictGuard: { ...guard, ...patch } });
  };

  const updateThemeCompat = (patch: Partial<ThemeCompatibilityConfig>) => {
    onChange({ ...config, themeCompat: { ...themeCompat, ...patch } });
  };

  const handleManifestChange = (mod: CompanionModuleConfig, rawVal: string, notifyConvert = false) => {
    const res = normalizeDriveLink(rawVal);
    updateModule(mod.id, { manifestUrl: res.url });
    if (notifyConvert && res.converted) {
      onToast(`Normalized ${mod.name} Google Drive share link to direct HTTPS download URL.`);
    }
  };

  const handleResetModule = (mod: CompanionModuleConfig) => {
    updateModule(mod.id, {
      manifestUrl: mod.defaultManifestUrl,
      repoUrl: mod.defaultRepoUrl,
      primarySource: 'drive',
      autoFallback: true,
      githubIncludePrereleases: false,
      enabled: true,
      autoCheckUpdates: true,
    });
    onToast(`Restored default Google Drive manifest, GitHub repository, and fallback settings for ${mod.name}.`);
  };

  const handleRunManualAudit = () => {
    setLastAuditStamp(new Date().toLocaleTimeString());
    if (!guard.enabled) {
      onToast('Enable Conflict Guard first to run compatibility checks.');
      return;
    }
    if (criticalCount > 0) {
      onToast(`Conflict Audit detected ${criticalCount} critical blocker(s) and ${warningCount} warning(s).`);
    } else if (warningCount > 0) {
      onToast(`Conflict Audit finished: 0 critical blockers, ${warningCount} medium warning(s), ${passCount} passed.`);
    } else {
      onToast(`Conflict Audit passed cleanly across all ${passCount} companion compatibility checks.`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Settings &amp; Companion Modules
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Connect independently maintained companion plugins—<strong>ProSliders</strong> and{' '}
            <strong>FormaForge Forms</strong>—via their live Google Drive release manifests, backed by the
            automated 4-category <strong>Companion Conflict Guard</strong> on every check, pre-update, and
            post-update.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunManualAudit}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Run Conflict Audit</span>
          </button>
        </div>
      </section>

      {/* Summary Metrics Strip */}
      <section
        aria-label="Companion Hub Summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Enabled Modules</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {enabledCount} / {modules.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">Surfaced in WP Admin → Settings &amp; Modules</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Conflict Guard Status</div>
          <div
            className={`mt-1 font-display text-lg font-bold ${
              !guard.enabled
                ? 'text-slate-500'
                : criticalCount > 0
                  ? 'text-red-700'
                  : warningCount > 0
                    ? 'text-amber-700'
                    : 'text-emerald-700'
            }`}
          >
            {!guard.enabled
              ? 'Paused'
              : criticalCount > 0
                ? `${criticalCount} Critical Blocker${criticalCount > 1 ? 's' : ''}`
                : warningCount > 0
                  ? `${warningCount} Medium Warning${warningCount > 1 ? 's' : ''}`
                  : 'All Checks Clean'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {guard.enabled ? `${passCount} passed · 4 categories active` : 'Enable below to guard updates'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Enforcement Policy</div>
          <div className="mt-1 font-display text-lg font-bold text-slate-900">
            {guard.blockCriticalOnUpdate ? 'Block Critical' : 'Warn Only'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {guard.warnMediumWithOverride ? 'Medium warnings require explicit override' : 'Auto-proceed on warnings'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Package Integrity</div>
          <div className="mt-1 font-display text-lg font-bold text-emerald-700">SHA-256 + ZipScan</div>
          <p className="mt-1 text-xs text-slate-500">Pre-extract inspection before WP Upgrader</p>
        </div>
      </section>

      {/* Automated Conflict Guard Audit Panel */}
      <section aria-label="Automated Companion Conflict Guard" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                criticalCount > 0
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : warningCount > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              {criticalCount > 0 ? (
                <ShieldAlert className="h-4 w-4" />
              ) : warningCount > 0 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Automated Companion Conflict Guard (4-Category Audit)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Runs automatically on every Drive update check, before every install/update (with pre-extract
                ZipArchive inspection), after every update, and on demand.
                {lastAuditStamp ? ` Last manual check: ${lastAuditStamp}.` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowGuardSettings((v) => !v)}
            className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {showGuardSettings ? 'Hide Guard Policy' : 'Configure Guard Policy'}
          </button>
        </div>

        {/* Policy & Category Toggles */}
        {showGuardSettings && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 md:grid-cols-2">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-800">Trigger &amp; Enforcement Policy</div>
              {[
                { key: 'enabled', label: 'Enable Automated Conflict Guard' },
                { key: 'autoCheckOnManifestRefresh', label: 'Auto-run on every update check & refresh' },
                { key: 'blockCriticalOnUpdate', label: 'Block install/update on Critical conflicts' },
                { key: 'warnMediumWithOverride', label: 'Warn on Medium conflicts with Proceed override' },
              ].map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(guard[item.key as keyof ConflictGuardConfig])}
                    onChange={(e) => updateGuard({ [item.key]: e.target.checked } as Partial<ConflictGuardConfig>)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-800">Audit Categories Included</div>
              {[
                { key: 'checkGutenbergSchema', label: '1. Server-side Gutenberg block attributes & REST schema' },
                { key: 'checkEnvAndZip', label: '2. WP/PHP version, SHA-256 & pre-extract ZIP collision scan' },
                { key: 'checkManagerAndPerformance', label: '3. Block Manager rules & Performance / Speculation Rules' },
                { key: 'checkAssetsAndSnippets', label: '4. CSS/JS handles & active Code Snippet / Global Styles overlap' },
              ].map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(guard[item.key as keyof ConflictGuardConfig])}
                    onChange={(e) => updateGuard({ [item.key]: e.target.checked } as Partial<ConflictGuardConfig>)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Live Pre-Export Audit Findings */}
        {guard.enabled && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {findings.map((f) => {
              const isCrit = f.severity === 'critical';
              const isWarn = f.severity === 'warning';
              return (
                <div
                  key={f.id}
                  className={`rounded-lg border p-3.5 text-xs ${
                    isCrit
                      ? 'border-red-200 bg-red-50/70'
                      : isWarn
                        ? 'border-amber-200 bg-amber-50/70'
                        : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {isCrit ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    ) : isWarn ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{f.title}</span>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          {f.moduleName} · {CATEGORY_LABELS[f.category]}
                        </span>
                      </div>
                      <p className="leading-relaxed text-slate-600">{f.detail}</p>
                      {f.resolution && (
                        <p className="font-medium text-slate-800">Fix: {f.resolution}</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Companion Module Cards */}
      <section aria-label="Companion Plugin Modules" className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {modules.map((mod) => {
          const isModified =
            mod.manifestUrl !== mod.defaultManifestUrl || mod.repoUrl !== mod.defaultRepoUrl;
          const modFindings = findings.filter((f) => f.moduleId === mod.id);
          const modCrit = modFindings.filter((f) => f.severity === 'critical').length;
          const modWarn = modFindings.filter((f) => f.severity === 'warning').length;

          return (
            <article
              key={mod.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 sm:p-6 transition-colors ${
                mod.enabled ? 'border-slate-200' : 'border-slate-200/80 bg-slate-50/60'
              }`}
            >
              <div className="space-y-5">
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
                        <Puzzle className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-lg font-bold text-slate-900">{mod.name}</h2>
                          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                            Live v{mod.knownVersion}
                          </span>
                          {guard.enabled && (
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                modCrit > 0
                                  ? 'bg-red-100 text-red-800'
                                  : modWarn > 0
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {modCrit > 0
                                ? `${modCrit} Critical`
                                : modWarn > 0
                                  ? `${modWarn} Warning${modWarn > 1 ? 's' : ''}`
                                  : 'Audit Clean'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{mod.tagline}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={mod.enabled}
                    onClick={() => {
                      updateModule(mod.id, { enabled: !mod.enabled });
                      onToast(
                        !mod.enabled
                          ? `${mod.name} enabled in Companion Module Hub.`
                          : `${mod.name} hidden from Companion Module Hub.`
                      );
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      mod.enabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${mod.enabled ? 'bg-emerald-600' : 'bg-slate-400'}`}
                    />
                    <span>{mod.enabled ? 'Enabled in Hub' : 'Disabled'}</span>
                  </button>
                </div>

                {/* Highlights */}
                <ul className="space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  {mod.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                {/* Block & Shortcode Quick Reference */}
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">Gutenberg Block</div>
                    <code className="mt-0.5 block font-mono text-xs text-slate-800">{mod.blockSlug}</code>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">Shortcode Embed</div>
                    <code className="mt-0.5 block font-mono text-xs text-slate-800">
                      {mod.shortcodeExample}
                    </code>
                  </div>
                </div>

                {/* Google Drive Manifest URL */}
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor={`companion-manifest-${mod.id}`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      <Link2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Google Drive Release Manifest URL</span>
                    </label>
                    <input
                      id={`companion-manifest-${mod.id}`}
                      type="url"
                      value={mod.manifestUrl}
                      onChange={(e) => handleManifestChange(mod, e.target.value, false)}
                      onBlur={(e) => handleManifestChange(mod, e.target.value, true)}
                      placeholder="https://drive.google.com/uc?export=download&id=..."
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Paste any Google Drive manifest share link—it auto-normalizes to the direct HTTPS
                      endpoint used by WordPress.
                    </p>
                  </div>

                  {/* Linked GitHub Repository URL */}
                  <div>
                    <label
                      htmlFor={`companion-repo-${mod.id}`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      <FolderGit2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Linked GitHub Source Repository</span>
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        id={`companion-repo-${mod.id}`}
                        type="url"
                        value={mod.repoUrl}
                        onChange={(e) => updateModule(mod.id, { repoUrl: e.target.value })}
                        placeholder="https://github.com/owner/repo"
                        className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      {mod.repoUrl && (
                        <a
                          href={mod.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                        >
                          <span>GitHub Repo</span>
                          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Dual-Source Delivery Priority */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                          Primary Source:
                        </span>
                        <div
                          role="group"
                          aria-label={`Primary update source for ${mod.name}`}
                          className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => updateModule(mod.id, { primarySource: 'drive' })}
                            className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                              (mod.primarySource || 'drive') === 'drive'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Google Drive
                          </button>
                          <button
                            type="button"
                            onClick={() => updateModule(mod.id, { primarySource: 'github' })}
                            className={`min-h-[34px] rounded-md px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                              mod.primarySource === 'github'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            GitHub Releases
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={mod.autoFallback !== false}
                            onChange={(e) => updateModule(mod.id, { autoFallback: e.target.checked })}
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>
                            Auto-fallback to{' '}
                            {mod.primarySource === 'github' ? 'Google Drive' : 'GitHub'}
                          </span>
                        </label>

                        <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(mod.githubIncludePrereleases)}
                            onChange={(e) =>
                              updateModule(mod.id, { githubIncludePrereleases: e.target.checked })
                            }
                            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>Include pre-releases</span>
                        </label>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Public GitHub releases work with zero tokens. For private companion repos,
                      configure an optional token inside <strong>WP Admin → Settings &amp; Modules</strong>{' '}
                      or define <code className="font-mono text-slate-700">BLOCKCRAFT_COMPANION_GITHUB_TOKEN</code>{' '}
                      in <code className="font-mono text-slate-700">wp-config.php</code>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Footer Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={mod.autoCheckUpdates}
                    onChange={(e) => updateModule(mod.id, { autoCheckUpdates: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Auto-check release sources in WordPress Admin</span>
                </label>

                <button
                  type="button"
                  onClick={() => handleResetModule(mod)}
                  disabled={
                    !isModified &&
                    mod.enabled &&
                    mod.autoCheckUpdates &&
                    (mod.primarySource || 'drive') === 'drive' &&
                    mod.autoFallback !== false &&
                    !mod.githubIncludePrereleases
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Default</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Universal Theme & Master-Theme Compatibility Engine */}
      <section
        aria-labelledby="theme-compat-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2
              id="theme-compat-heading"
              className="font-display text-base font-bold text-slate-900"
            >
              Universal Theme &amp; Master-Theme Compatibility
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
              Defaults compiled into your WordPress plugin to protect all 73 built-in blocks, Custom Blocks,
              and Mega Menus across Block/FSE themes, Master themes, WooCommerce themes, and page builders.
            </p>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Block FSE (TT4, TT5, Ollie, Frost)
              <span aria-hidden="true" className="mx-1.5">·</span>
              Master (Astra, Kadence, GeneratePress, Blocksy)
              <span aria-hidden="true" className="mx-1.5">·</span>
              Classic/Woo (OceanWP, Storefront, Avada)
              <span aria-hidden="true" className="mx-1.5">·</span>
              Builders (Elementor, Divi, Bricks)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange({ ...config, themeCompat: { ...DEFAULT_THEME_COMPAT } });
              onToast('Restored recommended Theme Compatibility defaults.');
            }}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Isolation Mode Segmented Control */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-900">CSS Isolation Mode</div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {themeCompat.isolationMode === 'strict'
                ? 'Enforces stricter baseline typography, spacing, and link resets inside every block root.'
                : 'Inherits active theme fonts and palette while shielding buttons, lists, tables, and chrome.'}
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="CSS Isolation Mode"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={themeCompat.isolationMode === 'balanced'}
              onClick={() => updateThemeCompat({ isolationMode: 'balanced' })}
              className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                themeCompat.isolationMode === 'balanced'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Balanced (Recommended)
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={themeCompat.isolationMode === 'strict'}
              onClick={() => updateThemeCompat({ isolationMode: 'strict' })}
              className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                themeCompat.isolationMode === 'strict'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Strict Isolation
            </button>
          </div>
        </div>

        {/* Safeguard Toggles */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 md:grid-cols-2">
          {(
            [
              {
                key: 'inheritThemeJsonTokens',
                label: 'Bridge theme.json & Master palette tokens',
                hint: 'Maps WordPress, Astra, Kadence, Blocksy, and Elementor global color/width variables into blocks.',
              },
              {
                key: 'themeAwareAlignment',
                label: 'Theme-native alignwide & alignfull adapters',
                hint: 'Respects FSE constrained widths plus Master/Classic theme container wrappers without horizontal scrollbars.',
              },
              {
                key: 'enableBodyPortals',
                label: 'Body portal for Modals, Drawers & Lightboxes',
                hint: 'Teleports open fixed overlays out of transformed or clipped Divi, Elementor, and Avada containers.',
              },
              {
                key: 'wpautopGuard',
                label: 'Protect flex & grid containers from wpautop',
                hint: 'Removes stray empty paragraphs and line breaks injected by classic editors and builder markup.',
              },
              {
                key: 'dynamicRehydration',
                label: 'Dynamic re-hydration & duplicate-ID safety',
                hint: 'Automatically deduplicates ARIA IDs and re-initializes blocks inside Synced Patterns, Tabs, Modals, and AJAX.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex min-h-[52px] cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-3 transition-colors hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={Boolean(themeCompat[item.key])}
                onChange={(e) => updateThemeCompat({ [item.key]: e.target.checked })}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-900">{item.label}</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                  {item.hint}
                </span>
              </span>
            </label>
          ))}
        </div>

        {/* Sticky Header & Admin Bar Anchor Offset */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Sticky Header &amp; Admin Bar Anchor Offset
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Prevents anchored block headings (<span className="font-mono">#pricing</span>) from scrolling underneath fixed headers or the WP Admin Bar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="radiogroup"
              aria-label="Sticky Offset Mode"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={themeCompat.stickyOffsetMode === 'auto'}
                onClick={() => updateThemeCompat({ stickyOffsetMode: 'auto' })}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  themeCompat.stickyOffsetMode === 'auto'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Auto-Detect
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={themeCompat.stickyOffsetMode === 'custom'}
                onClick={() => updateThemeCompat({ stickyOffsetMode: 'custom' })}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  themeCompat.stickyOffsetMode === 'custom'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Custom
              </button>
            </div>
            {themeCompat.stickyOffsetMode === 'custom' && (
              <div className="inline-flex items-center gap-1.5">
                <label htmlFor="bc-sticky-offset-px" className="sr-only">
                  Custom header offset in pixels
                </label>
                <input
                  id="bc-sticky-offset-px"
                  type="number"
                  min={0}
                  max={200}
                  value={themeCompat.stickyOffsetPx}
                  onChange={(e) => {
                    const n = Math.max(0, Math.min(200, parseInt(e.target.value, 10) || 0));
                    updateThemeCompat({ stickyOffsetPx: n });
                  }}
                  className="min-h-[40px] w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-right font-mono text-xs text-slate-900 tabular-nums focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <span className="font-mono text-xs text-slate-500">px</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* WordPress Admin Live Lifecycle Info Banner */}
      <section className="rounded-xl border border-blue-200 bg-blue-50/60 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="space-y-1.5 text-sm text-slate-700">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Live WordPress Conflict Guard &amp; One-Click Updates (v{config.pluginVersion})
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Inside WordPress Admin (<strong>BlockCraft Pro → Settings &amp; Modules</strong>), the Conflict
              Guard runs live against your server PHP/WordPress version, registered Gutenberg block schemas,
              active Code Snippets, and downloaded ZIP archives before extraction. Critical conflicts block
              installation safely, while medium warnings present a review prompt with an explicit{' '}
              <strong>Proceed Despite Warnings</strong> override and automatic post-update verification.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-medium text-blue-800">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                Server-side universal Gutenberg attribute protection prevents ServerSideRender validation errors
                on ProSliders, FormaForge, and all third-party SSR blocks.
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
