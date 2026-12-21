import React, { useMemo, useState } from 'react';
import { Check, Copy, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { StudioConfig } from '../types/plugin';
import { generateBlockManagerPhpSnippet } from '../compiler/pluginPackageCompiler';

interface BlockManagerViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type ManagerTab = 'blocks' | 'embeds' | 'patterns' | 'categories' | 'php-sync';

export const BlockManagerView: React.FC<BlockManagerViewProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('blocks');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Shared category form
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const phpSnippet = useMemo(() => generateBlockManagerPhpSnippet(config), [config]);

  const filteredBlocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return config.blockManager.blocks.filter((b) => {
      if (statusFilter === 'enabled' && !b.enabled) return false;
      if (statusFilter === 'disabled' && b.enabled) return false;
      if (categoryFilter !== 'all' && b.assignedCategory !== categoryFilter) return false;
      if (q && !b.name.toLowerCase().includes(q) && !b.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [config.blockManager.blocks, search, statusFilter, categoryFilter]);

  const toggleBlock = (name: string) => {
    onChange({
      ...config,
      blockManager: {
        ...config.blockManager,
        blocks: config.blockManager.blocks.map((b) =>
          b.name === name ? { ...b, enabled: !b.enabled } : b
        ),
      },
    });
  };

  const reassignCategory = (name: string, assignedCategory: string) => {
    onChange({
      ...config,
      blockManager: {
        ...config.blockManager,
        blocks: config.blockManager.blocks.map((b) =>
          b.name === name ? { ...b, assignedCategory } : b
        ),
      },
    });
    onToast(`Reassigned ${name} to "${assignedCategory}".`);
  };

  const bulkToggleCategory = (catSlug: string, enabled: boolean) => {
    onChange({
      ...config,
      blockManager: {
        ...config.blockManager,
        blocks: config.blockManager.blocks.map((b) =>
          b.assignedCategory === catSlug ? { ...b, enabled } : b
        ),
      },
    });
    onToast(`${enabled ? 'Enabled' : 'Disabled'} all blocks in "${catSlug}".`);
  };

  const toggleEmbed = (slug: string) => {
    onChange({
      ...config,
      blockManager: {
        ...config.blockManager,
        embedVariations: config.blockManager.embedVariations.map((v) =>
          v.slug === slug ? { ...v, enabled: !v.enabled } : v
        ),
      },
    });
  };

  const toggleCorePattern = (slug: string) => {
    onChange({
      ...config,
      blockManager: {
        ...config.blockManager,
        corePatterns: config.blockManager.corePatterns.map((p) =>
          p.slug === slug ? { ...p, enabled: !p.enabled } : p
        ),
      },
    });
  };

  const addSharedCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCatTitle.trim();
    const slug = (newCatSlug.trim() || title)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!title || !slug) {
      onToast('Enter a category title to create a shared block category.');
      return;
    }
    if (config.categories.some((c) => c.slug === slug)) {
      onToast(`A category with slug "${slug}" already exists.`);
      return;
    }
    onChange({
      ...config,
      categories: [
        ...config.categories,
        {
          slug,
          title,
          description: newCatDesc.trim() || 'Shared custom block inserter category.',
        },
      ],
    });
    setNewCatTitle('');
    setNewCatSlug('');
    setNewCatDesc('');
    onToast(`Added shared category "${title}" (available in Block Manager & Custom Block Builder).`);
  };

  const deleteCategory = (slug: string) => {
    onChange({
      ...config,
      categories: config.categories.filter((c) => c.slug !== slug),
    });
    onToast(`Removed custom category "${slug}".`);
  };

  const copyPhp = async () => {
    try {
      await navigator.clipboard.writeText(phpSnippet);
      onToast('Copied Block Manager PHP filter snippet.');
    } catch {
      onToast('Clipboard unavailable in this browser.');
    }
  };

  const enabledCount = config.blockManager.blocks.filter((b) => b.enabled).length;
  const disabledCount = config.blockManager.blocks.length - enabledCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Block Manager &amp; Editor Governance
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Control editor-time Gutenberg inserter visibility, embed variations, core patterns, and shared block categories without overlapping frontend Display Conditions.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Block Manager Views"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              ['blocks', `Blocks (${enabledCount}/${config.blockManager.blocks.length})`],
              ['embeds', 'Embed Variations'],
              ['patterns', 'Core Patterns'],
              ['categories', 'Shared Categories'],
              ['php-sync', 'PHP Sync Export'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Blocks & Category Switcher */}
      {activeTab === 'blocks' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  placeholder="Filter blocks by name or slug..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900"
                />
              </div>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
              >
                <option value="all">All Categories</option>
                {config.categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.title}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
                {(
                  [
                    ['all', 'All'],
                    ['enabled', `Active (${enabledCount})`],
                    ['disabled', `Disabled (${disabledCount})`],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      statusFilter === st ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {categoryFilter !== 'all' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => bulkToggleCategory(categoryFilter, true)}
                  className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  Enable Category
                </button>
                <button
                  type="button"
                  onClick={() => bulkToggleCategory(categoryFilter, false)}
                  className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                >
                  Disable Category
                </button>
              </div>
            )}
          </div>

          {/* High-Density Block Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Block Name &amp; Slug</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Inserter Category (Switcher)</th>
                  <th className="px-4 py-3 text-right">Editor Visibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBlocks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                      No blocks match your current search or filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredBlocks.map((item) => {
                    const isMoved = item.assignedCategory !== item.originalCategory;
                    return (
                      <tr key={item.name} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{item.title}</div>
                          <div className="font-mono text-xs text-slate-500">{item.name}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{item.source}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`Category for ${item.title}`}
                              value={item.assignedCategory}
                              onChange={(e) => reassignCategory(item.name, e.target.value)}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900"
                            >
                              {config.categories.map((cat) => (
                                <option key={cat.slug} value={cat.slug}>
                                  {cat.title}
                                </option>
                              ))}
                            </select>
                            {isMoved && (
                              <button
                                type="button"
                                title="Reset to original category"
                                onClick={() => reassignCategory(item.name, item.originalCategory)}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                              >
                                <RotateCcw className="h-3 w-3" /> Reset
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.enabled}
                            onClick={() => toggleBlock(item.name)}
                            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              item.enabled
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                            }`}
                          >
                            {item.enabled ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Visible
                              </>
                            ) : (
                              'Disabled'
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Embed Variations */}
      {activeTab === 'embeds' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Toggle individual <code className="font-mono text-slate-800">core/embed</code> variations via{' '}
            <code className="font-mono text-slate-800">unregisterBlockVariation()</code> without disabling the core Embed block itself.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {config.blockManager.embedVariations.map((v) => (
              <div
                key={v.slug}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{v.title}</div>
                  <div className="font-mono text-xs text-slate-500">core/embed · {v.slug}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={v.enabled}
                  onClick={() => toggleEmbed(v.slug)}
                  className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-medium ${
                    v.enabled
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-500'
                  }`}
                >
                  {v.enabled ? 'Allowed' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Core & Theme Patterns */}
      {activeTab === 'patterns' && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Pattern Title</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Origin</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {config.blockManager.corePatterns.map((pat) => (
                <tr key={pat.slug} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{pat.title}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{pat.slug}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{pat.source}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleCorePattern(pat.slug)}
                      className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-medium ${
                        pat.enabled
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      {pat.enabled ? 'Registered' : 'Unregistered'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: Shared Category Registry */}
      {activeTab === 'categories' && (
        <div className="space-y-5">
          <p className="text-xs text-slate-600">
            Single canonical category registry shared across Core/Pro blocks, Block Manager Category Switcher, and Custom Block Builder.
          </p>

          <form
            onSubmit={addSharedCategory}
            className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-12"
          >
            <input
              type="text"
              placeholder="Category title (e.g. Editorial Modules)"
              value={newCatTitle}
              onChange={(e) => setNewCatTitle(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-3"
            />
            <input
              type="text"
              placeholder="slug (auto-generated)"
              value={newCatSlug}
              onChange={(e) => setNewCatSlug(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 md:col-span-3"
            />
            <input
              type="text"
              placeholder="Short description"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-4"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 md:col-span-2 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" /> Add Category
            </button>
          </form>

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {config.categories.map((cat) => (
              <div key={cat.slug} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {cat.title}{' '}
                    <span className="font-mono text-xs font-normal text-slate-500">· {cat.slug}</span>
                  </div>
                  <div className="text-xs text-slate-500">{cat.description}</div>
                </div>
                {cat.isCore ? (
                  <span className="text-xs text-slate-400">WP Core</span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete category ${cat.title}`}
                    onClick={() => deleteCategory(cat.slug)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PHP Sync Export */}
      {activeTab === 'php-sync' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Environment Sync Filter Snippet (functions.php / mu-plugin)
              </h2>
              <p className="text-xs text-slate-600">
                Lock disabled blocks and patterns into Git for staging-to-production parity, or import directly via the Flat-File Code Snippets tab.
              </p>
            </div>
            <button
              type="button"
              onClick={copyPhp}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Copy className="h-3.5 w-3.5" /> Copy PHP Snippet
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
            {phpSnippet}
          </pre>
        </div>
      )}
    </div>
  );
};
