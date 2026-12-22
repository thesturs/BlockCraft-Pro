import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CodeSnippet,
  SnippetLanguage,
  SnippetRunLocation,
  SnippetStatus,
  StudioConfig,
} from '../types/plugin';
import {
  generateSnippetIndexPhp,
  generateStandaloneMuPluginPhp,
} from '../compiler/pluginProEngines';

interface CodeSnippetsViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type SnippetsTab = 'manager' | 'safety' | 'index-map';

export const CodeSnippetsView: React.FC<CodeSnippetsViewProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<SnippetsTab>('manager');
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | SnippetLanguage>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SnippetStatus>('all');
  const [selectedId, setSelectedId] = useState<string>(config.snippets[0]?.id ?? '');

  const filteredSnippets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return config.snippets.filter((s) => {
      if (langFilter !== 'all' && s.type !== langFilter) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (
        q &&
        !s.title.toLowerCase().includes(q) &&
        !s.slug.toLowerCase().includes(q) &&
        !s.group.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [config.snippets, search, langFilter, statusFilter]);

  const selectedSnippet = useMemo(
    () => config.snippets.find((s) => s.id === selectedId) ?? config.snippets[0],
    [config.snippets, selectedId]
  );

  const compiledIndexPhp = useMemo(
    () => generateSnippetIndexPhp(config.snippets),
    [config.snippets]
  );
  const standaloneMuPhp = useMemo(() => generateStandaloneMuPluginPhp(config), [config]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied to clipboard.`);
    } catch {
      onToast('Clipboard access unavailable in this browser.');
    }
  };

  const addSnippet = () => {
    const idx = config.snippets.length + 1;
    const slug = `custom-snippet-${idx}`;
    const created: CodeSnippet = {
      id: `snip-${Date.now()}`,
      title: `Custom Snippet ${idx}`,
      slug,
      description: 'Flat-file zero-DB WordPress snippet.',
      type: 'php',
      status: 'draft',
      runLocation: 'frontend',
      priority: 10,
      group: 'General',
      tags: ['custom'],
      conditionId: '',
      shortcodeName: slug,
      code: `<?php\ndefined( 'ABSPATH' ) || exit;\n\n// Add your WordPress hook or filter here.\n`,
    };
    onChange({ ...config, snippets: [...config.snippets, created] });
    setSelectedId(created.id);
    onToast(`Created snippet "${created.title}".`);
  };

  const updateSelected = (patch: Partial<CodeSnippet>) => {
    if (!selectedSnippet) return;
    onChange({
      ...config,
      snippets: config.snippets.map((s) =>
        s.id === selectedSnippet.id ? { ...s, ...patch } : s
      ),
    });
  };

  const deleteSnippet = (id: string) => {
    const remaining = config.snippets.filter((s) => s.id !== id);
    onChange({ ...config, snippets: remaining });
    setSelectedId(remaining[0]?.id ?? '');
    onToast('Removed snippet.');
  };

  const updateSettings = (patch: Partial<StudioConfig['snippetSettings']>) => {
    onChange({
      ...config,
      snippetSettings: { ...config.snippetSettings, ...patch },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Code Snippets Engine (FluentSnippets)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Flat-file PHP, HTML, CSS, and JS execution with zero frontend database queries, Shared Conditions targeting, fatal-error quarantine, and Standalone MU-plugin support.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['manager', `Snippets (${config.snippets.length})`],
              ['safety', 'Safe Mode & Standalone MU'],
              ['index-map', 'Compiled index.php Map'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                activeTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Flat-File Snippet Manager */}
      {activeTab === 'manager' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  placeholder="Search snippets or groups..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900"
                />
              </div>

              <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
                {(['all', 'php', 'html', 'css', 'js'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLangFilter(lang)}
                    className={`rounded px-2.5 py-1 text-xs font-medium uppercase ${
                      langFilter === lang ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter snippet status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | SnippetStatus)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="quarantined">Quarantined</option>
              </select>
            </div>

            <button
              type="button"
              onClick={addSnippet}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> New Snippet
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Snippet List */}
            <div className="lg:col-span-4">
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {filteredSnippets.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    {config.snippets.length === 0
                      ? 'No code snippets created yet.'
                      : 'No snippets match your current filter.'}
                  </div>
                ) : (
                  filteredSnippets.map((snip) => (
                    <div
                      key={snip.id}
                      className={`flex items-start justify-between gap-2 p-3.5 transition-colors ${
                        selectedSnippet?.id === snip.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(snip.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-semibold text-slate-900">
                          {snip.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500">
                          <span className="uppercase text-blue-700">{snip.type}</span>
                          <span>·</span>
                          <span>{snip.runLocation}</span>
                          <span>·</span>
                          <span
                            className={
                              snip.status === 'published'
                                ? 'text-emerald-700'
                                : snip.status === 'quarantined'
                                  ? 'text-red-700'
                                  : 'text-slate-500'
                            }
                          >
                            {snip.status}
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${snip.title}`}
                        onClick={() => deleteSnippet(snip.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Active Snippet Editor */}
            {!selectedSnippet ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center lg:col-span-8">
                <p className="text-sm font-semibold text-slate-900">No code snippets configured yet</p>
                <p className="mt-1 max-w-md text-xs text-slate-600">
                  Add PHP, HTML, CSS, or JavaScript flat-file snippets that execute with zero frontend database queries and automatic fatal-error quarantine.
                </p>
                <button
                  type="button"
                  onClick={addSnippet}
                  className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Create First Snippet
                </button>
              </div>
            ) : (
              <div className="space-y-4 lg:col-span-8">
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  {selectedSnippet.status === 'quarantined' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                        <span>
                          <strong>Quarantined by Fatal-Error Guard:</strong>{' '}
                          {selectedSnippet.lastError || 'Execution paused to protect wp-admin availability.'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          updateSelected({ status: 'published', lastError: undefined });
                          onToast('Restored snippet from quarantine.');
                        }}
                        className="inline-flex items-center gap-1 rounded bg-white px-2.5 py-1 font-medium text-red-700 border border-red-200 hover:bg-red-100"
                      >
                        <RotateCcw className="h-3 w-3" /> Restore &amp; Publish
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                      Snippet Title
                      <input
                        type="text"
                        value={selectedSnippet.title}
                        onChange={(e) => updateSelected({ title: e.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      Flat-File Slug
                      <input
                        type="text"
                        value={selectedSnippet.slug}
                        onChange={(e) =>
                          updateSelected({
                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''),
                          })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="block text-xs font-medium text-slate-700">
                      Code Language
                      <select
                        value={selectedSnippet.type}
                        onChange={(e) => updateSelected({ type: e.target.value as SnippetLanguage })}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        <option value="php">PHP (Backend / Hooks)</option>
                        <option value="html">HTML / Content</option>
                        <option value="css">CSS (Utility Styles)</option>
                        <option value="js">JavaScript</option>
                      </select>
                    </label>

                    <label className="block text-xs font-medium text-slate-700">
                      Run Location
                      <select
                        value={selectedSnippet.runLocation}
                        onChange={(e) =>
                          updateSelected({ runLocation: e.target.value as SnippetRunLocation })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        <option value="everywhere">Run Everywhere</option>
                        <option value="frontend">Frontend Only</option>
                        <option value="admin">WP Admin Only</option>
                        <option value="wp_head">Header (wp_head)</option>
                        <option value="wp_body_open">Body Open (wp_body_open)</option>
                        <option value="wp_footer">Footer (wp_footer)</option>
                        <option value="the_content">Append to Content</option>
                        <option value="shortcode">Custom Shortcode</option>
                      </select>
                    </label>

                    <label className="block text-xs font-medium text-slate-700">
                      Hook Priority (1–999)
                      <input
                        type="number"
                        min={1}
                        max={999}
                        value={selectedSnippet.priority}
                        onChange={(e) =>
                          updateSelected({ priority: Math.max(1, Math.min(999, Number(e.target.value) || 10)) })
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 tabular-nums"
                      />
                    </label>

                    <label className="block text-xs font-medium text-slate-700">
                      Execution Status
                      <select
                        value={selectedSnippet.status}
                        onChange={(e) => updateSelected({ status: e.target.value as SnippetStatus })}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        <option value="published">Published (Active)</option>
                        <option value="draft">Draft (Inactive)</option>
                        <option value="quarantined">Quarantined</option>
                      </select>
                    </label>
                  </div>

                  {/* Shared Conditions Selector + Group */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Shared Targeting Condition (Unified Conditions Engine)
                      <select
                        value={selectedSnippet.conditionId}
                        onChange={(e) => updateSelected({ conditionId: e.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        <option value="">Always Run (No Condition)</option>
                        {config.conditions.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      Organization Group
                      <input
                        type="text"
                        value={selectedSnippet.group}
                        onChange={(e) => updateSelected({ group: e.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </label>
                  </div>

                  {selectedSnippet.runLocation === 'shortcode' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                      <div className="font-mono text-xs text-slate-800">
                        [blockcraft_snippet id=&quot;{selectedSnippet.shortcodeName || selectedSnippet.slug}&quot;]
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `[blockcraft_snippet id="${selectedSnippet.shortcodeName || selectedSnippet.slug}"]`,
                            'Shortcode'
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Shortcode
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Compiled Flat File:{' '}
                        <code className="font-mono text-slate-800">
                          {config.snippetSettings.storageDir}/{selectedSnippet.slug}.php
                        </code>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelected({
                            status: 'quarantined',
                            lastError: 'Simulated E_ERROR in snippet execution for recovery preview.',
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs text-amber-700 hover:underline"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" /> Test Quarantine State
                      </button>
                    </div>
                    <textarea
                      rows={11}
                      value={selectedSnippet.code}
                      onChange={(e) => updateSelected({ code: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Safe Mode, Quarantine & Standalone MU-Plugin */}
      {activeTab === 'safety' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Runtime Protection &amp; Portability Settings
            </h2>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={config.snippetSettings.enableFatalErrorQuarantine}
                  onChange={(e) =>
                    updateSettings({ enableFatalErrorQuarantine: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <strong className="block text-slate-900">Automatic Fatal-Error Quarantine</strong>
                  Hooks register_shutdown_function() to isolate and pause any flat-file snippet throwing E_ERROR or E_PARSE.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={config.snippetSettings.enableStandaloneMuPlugin}
                  onChange={(e) =>
                    updateSettings({ enableStandaloneMuPlugin: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <strong className="block text-slate-900">Include Standalone MU-Plugin Runner</strong>
                  Bundles mu-plugins/blockcraft-snippets-standalone.php in the ZIP for zero plugin lock-in.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={config.snippetSettings.enableRestApi}
                  onChange={(e) => updateSettings({ enableRestApi: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  <strong className="block text-slate-900">REST API Access (Application Passwords)</strong>
                  Exposes /wp-json/{config.pluginSlug}/v1/snippets gated by manage_options.
                </span>
              </label>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <label className="block text-xs font-medium text-slate-700">
                Safe Mode Recovery Query Token
                <input
                  type="text"
                  value={config.snippetSettings.safeModeToken}
                  onChange={(e) =>
                    updateSettings({
                      safeModeToken: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-900"
                />
              </label>

              <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-medium text-slate-500">Emergency Recovery URL</div>
                <div className="break-all font-mono text-xs text-slate-900">
                  /wp-admin/?bc_safe_mode={config.snippetSettings.safeModeToken}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `define( 'BLOCKCRAFT_SAFE_MODE', true );`,
                      'wp-config.php Safe Mode constant'
                    )
                  }
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy wp-config.php Constant
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Standalone MU-Plugin Drop-In Preview
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  mu-plugins/blockcraft-snippets-standalone.php
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(standaloneMuPhp, 'Standalone MU-Plugin')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" /> Copy File
              </button>
            </div>
            <pre className="max-h-[420px] overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800">
              {standaloneMuPhp}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: Compiled index.php Map */}
      {activeTab === 'index-map' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Compiled Flat-File Execution Map (Zero DB Queries)
              </h2>
              <p className="text-xs text-slate-600">
                <Check className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                Included natively via PHP <code className="font-mono">include</code> without touching wp_options at frontend runtime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(compiledIndexPhp, 'snippet-storage/index.php')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" /> Copy index.php
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {compiledIndexPhp}
          </pre>
        </div>
      )}
    </div>
  );
};
