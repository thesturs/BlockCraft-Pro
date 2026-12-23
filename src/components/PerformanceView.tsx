import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Zap } from 'lucide-react';
import {
  HeartbeatEditorMode,
  HeartbeatFrontendMode,
  PerformanceConfig,
  SpeculationEagerness,
  SpeculationMode,
  StudioConfig,
} from '../types/plugin';
import { estimateFrontendPayload } from '../compiler/pluginPackageCompiler';
import { formatBytes } from '../utils/minify';

interface PerformanceViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type RiskLevel = 'safe' | 'moderate' | 'aggressive';

function RiskLabel({ level }: { level: RiskLevel }) {
  const color =
    level === 'safe'
      ? 'text-emerald-700'
      : level === 'moderate'
        ? 'text-amber-700'
        : 'text-rose-700';
  return (
    <span className={`text-[10px] font-semibold uppercase tracking-wider ${color}`}>
      {level}
    </span>
  );
}

function ToggleRow({
  id,
  label,
  description,
  risk,
  checked,
  onToggle,
}: {
  id: string;
  label: string;
  description: string;
  risk: RiskLevel;
  checked: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 border-b border-slate-100 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="text-sm font-medium text-slate-900 cursor-pointer">
            {label}
          </label>
          <RiskLabel level={risk} />
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
      >
        <span
          className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
            checked ? 'bg-blue-600 justify-end' : 'bg-slate-300 justify-start'
          }`}
        >
          <span className="h-5 w-5 rounded-full bg-white shadow-xs transition-transform" />
        </span>
      </button>
    </div>
  );
}

function HintListEditor({
  title,
  description,
  placeholder,
  values,
  validate,
  onChange,
}: {
  title: string;
  description: string;
  placeholder: string;
  values: string[];
  validate: (val: string) => string | null;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError('Enter a value before adding.');
      return;
    }
    const err = validate(trimmed);
    if (err) {
      setError(err);
      return;
    }
    if (values.includes(trimmed)) {
      setError('This entry is already in the list.');
      return;
    }
    onChange([...values, trimmed]);
    setDraft('');
    setError(null);
  };

  return (
    <div className="pt-3.5 border-t border-slate-100">
      <div className="text-xs font-semibold text-slate-800">{title}</div>
      <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className="min-h-[44px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      {values.length === 0 ? (
        <p className="mt-2 text-[11px] text-slate-400">None configured (clean default).</p>
      ) : (
        <ul className="mt-2.5 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {values.map((entry) => (
            <li key={entry} className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="truncate font-mono text-xs text-slate-700">{entry}</span>
              <button
                type="button"
                aria-label={`Remove ${entry}`}
                onClick={() => onChange(values.filter((v) => v !== entry))}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const PRESETS: Record<'clean' | 'balanced' | 'max', { label: string; summary: string; patch: Partial<PerformanceConfig> }> = {
  clean: {
    label: 'Clean Default',
    summary: 'Safe core wins on, aggressive toggles off.',
    patch: {
      minifyAssets: true,
      smartInlineCss: true,
      inlineCssThresholdKb: 16,
      conditionalFrontendCss: true,
      disableEmojis: true,
      cleanHeadTags: true,
      disableEmbeds: false,
      dequeueDashiconsGuests: false,
      disableXmlRpc: false,
      removeClassicThemeStyles: false,
      speculationRulesEnabled: true,
      speculationMode: 'prefetch',
      speculationEagerness: 'conservative',
      asyncImageDecoding: true,
      smartLazyAndLcp: true,
      lcpSkipCount: 1,
      dequeueJqueryMigrate: false,
      heartbeatFrontendMode: 'default',
      heartbeatEditorMode: 'default',
      heartbeatIntervalSec: 60,
    },
  },
  balanced: {
    label: 'Balanced Speed',
    summary: 'Adds Dashicons cleanup, embeds removal, and moderate prefetch.',
    patch: {
      minifyAssets: true,
      smartInlineCss: true,
      inlineCssThresholdKb: 24,
      conditionalFrontendCss: true,
      disableEmojis: true,
      cleanHeadTags: true,
      disableEmbeds: true,
      dequeueDashiconsGuests: true,
      disableXmlRpc: true,
      removeClassicThemeStyles: false,
      speculationRulesEnabled: true,
      speculationMode: 'prefetch',
      speculationEagerness: 'moderate',
      asyncImageDecoding: true,
      smartLazyAndLcp: true,
      lcpSkipCount: 1,
      dequeueJqueryMigrate: false,
      heartbeatFrontendMode: 'throttle',
      heartbeatEditorMode: 'default',
      heartbeatIntervalSec: 60,
    },
  },
  max: {
    label: 'Maximum Speed',
    summary: 'All optimizations active including prerender & jQuery Migrate removal.',
    patch: {
      minifyAssets: true,
      smartInlineCss: true,
      inlineCssThresholdKb: 32,
      conditionalFrontendCss: true,
      disableEmojis: true,
      cleanHeadTags: true,
      disableEmbeds: true,
      dequeueDashiconsGuests: true,
      disableXmlRpc: true,
      removeClassicThemeStyles: true,
      speculationRulesEnabled: true,
      speculationMode: 'prerender',
      speculationEagerness: 'moderate',
      asyncImageDecoding: true,
      smartLazyAndLcp: true,
      lcpSkipCount: 1,
      dequeueJqueryMigrate: true,
      heartbeatFrontendMode: 'disable',
      heartbeatEditorMode: 'throttle',
      heartbeatIntervalSec: 120,
    },
  },
};

export const PerformanceView: React.FC<PerformanceViewProps> = ({ config, onChange, onToast }) => {
  const perf = config.performance;

  const updatePerf = (patch: Partial<PerformanceConfig>) => {
    onChange({
      ...config,
      performance: {
        ...perf,
        ...patch,
      },
    });
  };

  const payload = useMemo(() => estimateFrontendPayload(config), [config]);

  const activeToggleCount = useMemo(() => {
    const flags = [
      perf.minifyAssets,
      perf.smartInlineCss,
      perf.conditionalFrontendCss,
      perf.disableEmojis,
      perf.cleanHeadTags,
      perf.disableEmbeds,
      perf.dequeueDashiconsGuests,
      perf.disableXmlRpc,
      perf.removeClassicThemeStyles,
      perf.speculationRulesEnabled,
      perf.asyncImageDecoding,
      perf.smartLazyAndLcp,
      perf.dequeueJqueryMigrate,
      perf.heartbeatFrontendMode !== 'default',
      perf.heartbeatEditorMode !== 'default',
    ];
    return flags.filter(Boolean).length;
  }, [perf]);

  const applyPreset = (key: 'clean' | 'balanced' | 'max') => {
    const preset = PRESETS[key];
    updatePerf(preset.patch);
    onToast(`Applied "${preset.label}" profile (custom resource hint lists preserved).`);
  };

  const validateOrigin = (val: string) => {
    if (!/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?\/?$/i.test(val)) {
      return 'Use a valid origin such as https://fonts.gstatic.com';
    }
    return null;
  };

  const validateImageUrl = (val: string) => {
    if (!/^https?:\/\/.+/i.test(val) && !val.startsWith('/')) {
      return 'Use a full https:// URL or a root-relative path starting with /';
    }
    return null;
  };

  const validatePath = (val: string) => {
    if (!val.startsWith('/')) {
      return 'Exclude paths must start with / (for example /checkout/*)';
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Frontend Speed &amp; Performance
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Safe Core Web Vitals wins are enabled by default. Aggressive toggles stay off until you opt in.
          </p>
        </div>
        <div className="font-mono text-xs text-slate-500 tabular-nums">
          WordPress {config.wpTestedUpTo} · Schema v{config.schemaVersion}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Estimated Savings
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {perf.minifyAssets ? `−${payload.savedPercent}%` : '0%'}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            {perf.minifyAssets
              ? `${formatBytes(payload.savedBytes)} cut (${formatBytes(payload.totalMinBytes)} total)`
              : `${formatBytes(payload.totalRawBytes)} unminified`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Modular CSS Delivery
          </div>
          <div className="mt-1.5 text-base font-bold text-slate-900">
            {payload.willInlineBaseCss ? 'Smart Inline Base' : 'Cached File'}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            Base {formatBytes(payload.baseFrontendCssMinBytes)} / {perf.inlineCssThresholdKb} KB · On-demand Ext {formatBytes(payload.gutenkitCssMinBytes)} · Otter {formatBytes(payload.otterCssMinBytes)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Active Optimizations
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {activeToggleCount} / 15
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {perf.conditionalFrontendCss ? 'Zero-asset idle pages' : 'Always loaded'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Instant Navigation
          </div>
          <div className="mt-1.5 text-base font-bold capitalize text-slate-900">
            {perf.speculationRulesEnabled ? perf.speculationMode : 'Disabled'}
          </div>
          <div className="mt-0.5 text-[11px] capitalize text-slate-500">
            {perf.speculationRulesEnabled ? `${perf.speculationEagerness} eagerness` : 'Standard clicks'}
          </div>
        </div>
      </div>

      {/* Presets Row */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-semibold text-slate-900">Quick Profiles</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['clean', 'balanced', 'max'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                title={PRESETS[key].summary}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-700"
              >
                {PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Two-Column Category Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 1. CSS & JS Delivery */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">CSS &amp; JS Delivery</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Minimize render-blocking stylesheets and trim frontend payload sizes.
          </p>
          <div className="mt-3">
            <ToggleRow
              id="perf-minify"
              label="Minify CSS & JS output"
              description="Strips comments and whitespace during plugin build and when saving Global Styles."
              risk="safe"
              checked={perf.minifyAssets}
              onToggle={(v) => updatePerf({ minifyAssets: v })}
            />
            <ToggleRow
              id="perf-smart-inline"
              label="Smart inline small CSS"
              description="Inlines BlockCraft CSS directly in <head> when below the KB threshold; serves a cached external file above it."
              risk="safe"
              checked={perf.smartInlineCss}
              onToggle={(v) => updatePerf({ smartInlineCss: v })}
            />
            {perf.smartInlineCss && (
              <div className="py-3 border-b border-slate-100">
                <label htmlFor="perf-inline-threshold" className="block text-xs font-medium text-slate-700">
                  Inline CSS Threshold (KB)
                </label>
                <div className="mt-1.5 flex items-center gap-3">
                  <input
                    id="perf-inline-threshold"
                    type="range"
                    min={2}
                    max={64}
                    step={2}
                    value={perf.inlineCssThresholdKb}
                    onChange={(e) => updatePerf({ inlineCssThresholdKb: Number(e.target.value) })}
                    className="flex-1 accent-blue-600"
                  />
                  <span className="w-16 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {perf.inlineCssThresholdKb} KB
                  </span>
                </div>
              </div>
            )}
            <ToggleRow
              id="perf-conditional-css"
              label="Conditional frontend CSS loading"
              description="Skips loading BlockCraft stylesheets completely on pages with no BlockCraft blocks, Global Styles, or widgets."
              risk="safe"
              checked={perf.conditionalFrontendCss}
              onToggle={(v) => updatePerf({ conditionalFrontendCss: v })}
            />
          </div>
        </section>

        {/* 2. WordPress Bloat Cleanup */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">WordPress Bloat Cleanup</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Remove unused core scripts, legacy headers, and frontend overhead.
          </p>
          <div className="mt-3">
            <ToggleRow
              id="perf-emojis"
              label="Disable WordPress emojis"
              description="Removes emoji scripts, inline styles, and s.w.org DNS prefetch."
              risk="safe"
              checked={perf.disableEmojis}
              onToggle={(v) => updatePerf({ disableEmojis: v })}
            />
            <ToggleRow
              id="perf-head"
              label="Clean <head> discovery tags"
              description="Removes RSD, WLW manifest, generator version, shortlink, and REST header links."
              risk="safe"
              checked={perf.cleanHeadTags}
              onToggle={(v) => updatePerf({ cleanHeadTags: v })}
            />
            <ToggleRow
              id="perf-embeds"
              label="Disable oEmbed / wp-embed.js"
              description="Stops WordPress from loading embed discovery scripts. Avoid if embedding external WP posts."
              risk="moderate"
              checked={perf.disableEmbeds}
              onToggle={(v) => updatePerf({ disableEmbeds: v })}
            />
            <ToggleRow
              id="perf-dashicons"
              label="Dequeue Dashicons for guests"
              description="Unloads admin Dashicons CSS for logged-out visitors (~35 KB saved). Check if your theme uses Dashicons."
              risk="moderate"
              checked={perf.dequeueDashiconsGuests}
              onToggle={(v) => updatePerf({ dequeueDashiconsGuests: v })}
            />
            <ToggleRow
              id="perf-xmlrpc"
              label="Disable XML-RPC & pingbacks"
              description="Blocks legacy xmlrpc.php requests and removes the X-Pingback header."
              risk="moderate"
              checked={perf.disableXmlRpc}
              onToggle={(v) => updatePerf({ disableXmlRpc: v })}
            />
            <ToggleRow
              id="perf-classic-styles"
              label="Remove classic theme & global styles"
              description="Dequeues classic-theme-styles and core global-styles CSS. Test carefully with block themes."
              risk="aggressive"
              checked={perf.removeClassicThemeStyles}
              onToggle={(v) => updatePerf({ removeClassicThemeStyles: v })}
            />
          </div>
        </section>

        {/* 3. Instant Navigation (Speculation Rules) */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Instant Navigation (Speculation Rules)</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Uses WordPress&apos;s native Speculation Rules API for near-instant link navigation for logged-out visitors.
          </p>
          <div className="mt-3">
            <ToggleRow
              id="perf-speculation"
              label="Enable Speculation Rules"
              description="Prefetches or prerenders likely next pages cleanly (always excludes wp-admin & logged-in users)."
              risk="safe"
              checked={perf.speculationRulesEnabled}
              onToggle={(v) => updatePerf({ speculationRulesEnabled: v })}
            />
            {perf.speculationRulesEnabled && (
              <div className="grid grid-cols-1 gap-3 py-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="perf-spec-mode" className="block text-xs font-medium text-slate-700">
                    Mode
                  </label>
                  <select
                    id="perf-spec-mode"
                    value={perf.speculationMode}
                    onChange={(e) => updatePerf({ speculationMode: e.target.value as SpeculationMode })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="prefetch">Prefetch (Recommended)</option>
                    <option value="prerender">Prerender (Faster, higher server load)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="perf-spec-eager" className="block text-xs font-medium text-slate-700">
                    Eagerness
                  </label>
                  <select
                    id="perf-spec-eager"
                    value={perf.speculationEagerness}
                    onChange={(e) => updatePerf({ speculationEagerness: e.target.value as SpeculationEagerness })}
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="conservative">Conservative (on pointer down)</option>
                    <option value="moderate">Moderate (on hover)</option>
                    <option value="eager">Eager (aggressive)</option>
                  </select>
                </div>
              </div>
            )}
            <HintListEditor
              title="Excluded Paths"
              description="Skip prefetching/prerendering for sensitive or dynamic routes."
              placeholder="/checkout/*"
              values={perf.speculationExcludePaths}
              validate={validatePath}
              onChange={(next) => updatePerf({ speculationExcludePaths: next })}
            />
          </div>
        </section>

        {/* 4. Media & LCP Hints */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Media &amp; LCP Hints</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Improve Largest Contentful Paint using WordPress&apos;s HTML Tag Processor and resource hints.
          </p>
          <div className="mt-3">
            <ToggleRow
              id="perf-async-img"
              label='Async image decoding (decoding="async")'
              description="Lets browsers decode below-the-fold images off the main rendering path."
              risk="safe"
              checked={perf.asyncImageDecoding}
              onToggle={(v) => updatePerf({ asyncImageDecoding: v })}
            />
            <ToggleRow
              id="perf-smart-lcp"
              label="Smart lazy loading & hero LCP priority"
              description='Sets fetchpriority="high" & eager loading on the first content image(s), lazy loading on the rest.'
              risk="safe"
              checked={perf.smartLazyAndLcp}
              onToggle={(v) => updatePerf({ smartLazyAndLcp: v })}
            />
            {perf.smartLazyAndLcp && (
              <div className="py-3 border-b border-slate-100">
                <label htmlFor="perf-lcp-skip" className="block text-xs font-medium text-slate-700">
                  Leading Images Prioritized as LCP
                </label>
                <input
                  id="perf-lcp-skip"
                  type="number"
                  min={0}
                  max={5}
                  value={perf.lcpSkipCount}
                  onChange={(e) =>
                    updatePerf({ lcpSkipCount: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })
                  }
                  className="mt-1 min-h-[44px] w-28 rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none tabular-nums"
                />
              </div>
            )}
            <HintListEditor
              title="Preconnect Origins"
              description="Warm up TLS connections to critical external font or CDN origins."
              placeholder="https://fonts.gstatic.com"
              values={perf.preconnectOrigins}
              validate={validateOrigin}
              onChange={(next) => updatePerf({ preconnectOrigins: next })}
            />
            <HintListEditor
              title="LCP Preload Images"
              description="Emit <link rel='preload' as='image' fetchpriority='high'> for key hero visuals."
              placeholder="https://example.com/hero.webp"
              values={perf.preloadImages}
              validate={validateImageUrl}
              onChange={(next) => updatePerf({ preloadImages: next })}
            />
          </div>
        </section>

        {/* 5. Scripts & Heartbeat */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Scripts &amp; Heartbeat Throttling</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Reduce unnecessary legacy scripts and background admin-ajax polling.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <ToggleRow
                id="perf-jq-migrate"
                label="Dequeue jQuery Migrate for guests"
                description="Removes jquery-migrate (~13 KB) on frontend pages for logged-out visitors. Verify older plugins first."
                risk="aggressive"
                checked={perf.dequeueJqueryMigrate}
                onToggle={(v) => updatePerf({ dequeueJqueryMigrate: v })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              <div>
                <label htmlFor="perf-hb-fe" className="block text-xs font-medium text-slate-700">
                  Frontend Heartbeat
                </label>
                <select
                  id="perf-hb-fe"
                  value={perf.heartbeatFrontendMode}
                  onChange={(e) => updatePerf({ heartbeatFrontendMode: e.target.value as HeartbeatFrontendMode })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="default">Default (15s)</option>
                  <option value="throttle">Throttle</option>
                  <option value="disable">Disable</option>
                </select>
              </div>
              <div>
                <label htmlFor="perf-hb-ed" className="block text-xs font-medium text-slate-700">
                  Editor Heartbeat
                </label>
                <select
                  id="perf-hb-ed"
                  value={perf.heartbeatEditorMode}
                  onChange={(e) => updatePerf({ heartbeatEditorMode: e.target.value as HeartbeatEditorMode })}
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="default">Default</option>
                  <option value="throttle">Throttle</option>
                </select>
              </div>
              <div>
                <label htmlFor="perf-hb-int" className="block text-xs font-medium text-slate-700">
                  Interval (sec)
                </label>
                <input
                  id="perf-hb-int"
                  type="number"
                  min={15}
                  max={300}
                  step={15}
                  value={perf.heartbeatIntervalSec}
                  onChange={(e) =>
                    updatePerf({ heartbeatIntervalSec: Math.max(15, Math.min(300, Number(e.target.value) || 60)) })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
