import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConditionRule,
  ConditionRuleType,
  CoreBlockGroup,
  DisplayCondition,
  GlobalStyle,
  OverlayPanel,
  OverlayTrigger,
  OverlayType,
  StudioConfig,
  SvgAsset,
} from '../types/plugin';
import { compileGlobalStylesCss } from '../compiler/pluginPhpTemplates';
import { getBlockNativeCapabilities } from '../data/blockSchemas';
import { sanitizeSvg } from '../utils/sanitizeHtml';
import { AnimationsPanel } from './AnimationsPanel';
import { BlockThemesPanel } from './BlockThemesPanel';

interface BlocksDesignViewProps {
  config: StudioConfig;
  onChange: (next: StudioConfig) => void;
  onToast: (message: string) => void;
}

type SubTab = 'blocks' | 'themes' | 'styles' | 'conditions' | 'overlays' | 'animations' | 'assets';
type ViewportMode = 'desktop' | 'tablet' | 'mobile';

const BUILTIN_DYNAMIC_TAGS = [
  { tag: '{{post_title}}', desc: 'Current post or page title' },
  { tag: '{{post_excerpt}}', desc: 'Sanitized post excerpt' },
  { tag: '{{post_date}}', desc: 'Localized WordPress publication date' },
  { tag: '{{post_url}}', desc: 'Canonical permalink URL' },
  { tag: '{{author_name}}', desc: 'Post author display name' },
  { tag: '{{featured_image}}', desc: 'Featured image large URL' },
  { tag: '{{site_title}}', desc: 'WordPress site name' },
  { tag: '{{user_meta key="company"}}', desc: 'Logged-in user metadata value' },
  { tag: '{{term_meta key="color"}}', desc: 'Queried taxonomy term meta' },
  { tag: '{{option_meta key="blogdescription"}}', desc: 'WordPress wp_options value' },
];

export const BlocksDesignView: React.FC<BlocksDesignViewProps> = ({
  config,
  onChange,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('blocks');
  const [blockFilter, setBlockFilter] = useState<'all' | CoreBlockGroup>('all');
  const [blockSourceFilter, setBlockSourceFilter] = useState<'all' | 'essential-blocks' | 'blockcraft-unique'>('all');
  const [blockSearch, setBlockSearch] = useState('');

  // Global styles state
  const [selectedStyleId, setSelectedStyleId] = useState<string>(config.globalStyles[0]?.id ?? '');
  const [styleBreakpoint, setStyleBreakpoint] = useState<'base' | 'hover' | 'tablet' | 'mobile'>('base');
  const [previewViewport, setPreviewViewport] = useState<ViewportMode>('desktop');

  // Overlay live preview state
  const [liveOverlay, setLiveOverlay] = useState<OverlayPanel | null>(null);

  // Asset creation state
  const [newAssetName, setNewAssetName] = useState('');
  const [newAssetCategory, setNewAssetCategory] = useState<SvgAsset['category']>('icon');
  const [newAssetSvg, setNewAssetSvg] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>'
  );

  // Pattern inspector state
  const [expandedPatternId, setExpandedPatternId] = useState<string | null>(config.patterns[0]?.id ?? null);

  const selectedStyle = useMemo(
    () => config.globalStyles.find((s) => s.id === selectedStyleId) ?? config.globalStyles[0],
    [config.globalStyles, selectedStyleId]
  );

  const compiledCssPreview = useMemo(() => compileGlobalStylesCss(config), [config]);

  const dynamicMetaTags = useMemo(
    () =>
      config.fieldGroups.flatMap((fg) =>
        fg.fields.map((f) => ({
          tag: `{{post_meta key="${f.metaKey}"}}`,
          desc: `${fg.title} · ${f.label}`,
        }))
      ),
    [config.fieldGroups]
  );

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied to clipboard.`);
    } catch {
      onToast('Clipboard access unavailable in this browser context.');
    }
  };

  // Block toggle handler
  const toggleCoreBlock = (id: string) => {
    onChange({
      ...config,
      coreBlocks: config.coreBlocks.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)),
    });
  };

  // Global style mutations
  const updateSelectedStyle = (updater: (s: GlobalStyle) => GlobalStyle) => {
    if (!selectedStyle) return;
    onChange({
      ...config,
      globalStyles: config.globalStyles.map((s) => (s.id === selectedStyle.id ? updater(s) : s)),
    });
  };

  const addGlobalStyle = () => {
    const id = `gs-${Date.now()}`;
    const idx = config.globalStyles.length + 1;
    const created: GlobalStyle = {
      id,
      name: `Custom Class ${idx}`,
      selector: `.bc-custom-${idx}`,
      description: 'Reusable global style class.',
      base: {
        backgroundColor: '#ffffff',
        color: '#0f172a',
        padding: '20px 24px',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        fontSize: '15px',
      },
      hover: { border: '1px solid #2563eb' },
      tablet: {},
      mobile: {},
      customCss: '',
    };
    onChange({ ...config, globalStyles: [...config.globalStyles, created] });
    setSelectedStyleId(id);
    onToast('Created new Global Style.');
  };

  const deleteGlobalStyle = (id: string) => {
    const remaining = config.globalStyles.filter((s) => s.id !== id);
    onChange({ ...config, globalStyles: remaining });
    setSelectedStyleId(remaining[0]?.id ?? '');
    onToast('Removed Global Style.');
  };

  const updateTokenValue = (id: string, value: string) => {
    onChange({
      ...config,
      designTokens: config.designTokens.map((t) => (t.id === id ? { ...t, value } : t)),
    });
  };

  const addDesignToken = () => {
    const idx = config.designTokens.length + 1;
    const created: StudioConfig['designTokens'][number] = {
      id: `tok-${Date.now()}`,
      name: `Custom Token ${idx}`,
      variable: `--bc-token-${idx}`,
      value: '#2563eb',
      category: 'color',
    };
    onChange({ ...config, designTokens: [...config.designTokens, created] });
    onToast('Added CSS custom property token.');
  };

  const updateTokenMeta = (
    id: string,
    patch: Partial<StudioConfig['designTokens'][number]>
  ) => {
    onChange({
      ...config,
      designTokens: config.designTokens.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const deleteDesignToken = (id: string) => {
    onChange({
      ...config,
      designTokens: config.designTokens.filter((t) => t.id !== id),
    });
    onToast('Removed CSS token.');
  };

  // Conditions mutations
  const addCondition = () => {
    const created: DisplayCondition = {
      id: `cond-${Date.now()}`,
      name: 'New Display Rule',
      description: 'Conditionally show blocks at render time.',
      match: 'all',
      rules: [{ id: `r-${Date.now()}`, type: 'user_auth', operator: 'is', field: 'status', value: 'logged_in' }],
    };
    onChange({ ...config, conditions: [...config.conditions, created] });
    onToast('Added display condition.');
  };

  const updateCondition = (id: string, patch: Partial<DisplayCondition>) => {
    onChange({
      ...config,
      conditions: config.conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const addRuleToCondition = (condId: string) => {
    const newRule: ConditionRule = {
      id: `rule-${Date.now()}`,
      type: 'device',
      operator: 'is',
      field: 'breakpoint',
      value: 'desktop',
    };
    onChange({
      ...config,
      conditions: config.conditions.map((c) =>
        c.id === condId ? { ...c, rules: [...c.rules, newRule] } : c
      ),
    });
  };

  const updateRule = (condId: string, ruleId: string, patch: Partial<ConditionRule>) => {
    onChange({
      ...config,
      conditions: config.conditions.map((c) =>
        c.id === condId
          ? { ...c, rules: c.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)) }
          : c
      ),
    });
  };

  const removeRule = (condId: string, ruleId: string) => {
    onChange({
      ...config,
      conditions: config.conditions.map((c) =>
        c.id === condId ? { ...c, rules: c.rules.filter((r) => r.id !== ruleId) } : c
      ),
    });
  };

  const deleteCondition = (id: string) => {
    onChange({ ...config, conditions: config.conditions.filter((c) => c.id !== id) });
    onToast('Deleted condition.');
  };

  // Overlays mutations
  const addOverlay = () => {
    const idx = config.overlays.length + 1;
    const created: OverlayPanel = {
      id: `ov-${Date.now()}`,
      name: `Overlay Panel ${idx}`,
      slug: `overlay-panel-${idx}`,
      type: 'modal',
      trigger: 'click',
      triggerValue: `[data-bc-overlay="overlay-panel-${idx}"]`,
      conditionId: '',
      width: '520px',
      closeOnBackdrop: true,
      enabled: true,
      title: 'Interactive Overlay Title',
      bodyText: 'Compose announcements, navigation menus, or feature walkthroughs without third-party popup plugins.',
      ctaLabel: 'Learn More',
      ctaUrl: '#',
    };
    onChange({ ...config, overlays: [...config.overlays, created] });
    onToast('Created new Overlay Panel.');
  };

  const updateOverlay = (id: string, patch: Partial<OverlayPanel>) => {
    onChange({
      ...config,
      overlays: config.overlays.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    });
  };

  const deleteOverlay = (id: string) => {
    onChange({ ...config, overlays: config.overlays.filter((o) => o.id !== id) });
    onToast('Removed Overlay Panel.');
  };

  // Assets & Patterns mutations
  const addSvgAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newAssetName.trim();
    const trimmedSvg = newAssetSvg.trim();
    if (!trimmedName || !trimmedSvg.startsWith('<svg')) {
      onToast('Provide a valid name and markup starting with <svg.');
      return;
    }
    const created: SvgAsset = {
      id: `asset-${Date.now()}`,
      name: trimmedName,
      category: newAssetCategory,
      svg: trimmedSvg,
    };
    onChange({ ...config, assets: [...config.assets, created] });
    setNewAssetName('');
    onToast(`Added "${trimmedName}" to the unified SVG Asset Library.`);
  };

  const deleteAsset = (id: string) => {
    onChange({ ...config, assets: config.assets.filter((a) => a.id !== id) });
  };

  const togglePattern = (id: string) => {
    onChange({
      ...config,
      patterns: config.patterns.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)),
    });
  };

  const addPattern = () => {
    const idx = config.patterns.length + 1;
    const slug = `custom-pattern-${idx}`;
    const created: StudioConfig['patterns'][number] = {
      id: `pat-${Date.now()}`,
      title: `Custom Pattern ${idx}`,
      slug,
      category: 'blockcraft-patterns',
      description: 'Reusable block wireframe pattern.',
      enabled: true,
      blockMarkup:
        '<!-- wp:blockcraft/element {"tagName":"section"} -->\n<!-- wp:blockcraft/text {"tagName":"h2","content":"Section Heading"} /-->\n<!-- /wp:blockcraft/element -->',
    };
    onChange({ ...config, patterns: [...config.patterns, created] });
    setExpandedPatternId(created.id);
    onToast(`Added pattern "${created.title}".`);
  };

  const deletePattern = (id: string) => {
    onChange({
      ...config,
      patterns: config.patterns.filter((p) => p.id !== id),
    });
    if (expandedPatternId === id) setExpandedPatternId(null);
    onToast('Removed local pattern.');
  };

  const groupLabels: Record<CoreBlockGroup, string> = {
    'core-layout': 'Core Layout',
    'pro-interactive': 'Pro Interactive',
    'content-marketing': 'Content & Marketing',
    'dynamic-media': 'Media & Dynamic',
  };

  const blockGroupCounts = useMemo(() => {
    const counts: Record<CoreBlockGroup, number> = {
      'core-layout': 0,
      'pro-interactive': 0,
      'content-marketing': 0,
      'dynamic-media': 0,
    };
    config.coreBlocks.forEach((b) => {
      if (b.group in counts) counts[b.group] += 1;
    });
    return counts;
  }, [config.coreBlocks]);

  const blockSourceCounts = useMemo(() => {
    let eb = 0;
    let unique = 0;
    config.coreBlocks.forEach((b) => {
      if (b.source === 'blockcraft-unique') unique += 1;
      else eb += 1;
    });
    return { eb, unique };
  }, [config.coreBlocks]);

  const normalizedBlockQuery = blockSearch.trim().toLowerCase();
  const visibleCoreBlocks = config.coreBlocks.filter((b) => {
    if (blockFilter !== 'all' && b.group !== blockFilter) return false;
    const src = b.source === 'blockcraft-unique' ? 'blockcraft-unique' : 'essential-blocks';
    if (blockSourceFilter !== 'all' && src !== blockSourceFilter) return false;
    if (!normalizedBlockQuery) return true;
    return (
      b.name.toLowerCase().includes(normalizedBlockQuery) ||
      b.slug.toLowerCase().includes(normalizedBlockQuery) ||
      b.description.toLowerCase().includes(normalizedBlockQuery)
    );
  });

  // Compute inline preview style for selected GlobalStyle
  const activePreviewStyle = useMemo<React.CSSProperties>(() => {
    if (!selectedStyle) return {};
    const merged = {
      ...selectedStyle.base,
      ...(previewViewport === 'tablet' ? selectedStyle.tablet : {}),
      ...(previewViewport === 'mobile' ? { ...selectedStyle.tablet, ...selectedStyle.mobile } : {}),
      ...(styleBreakpoint === 'hover' ? selectedStyle.hover : {}),
    };
    return {
      backgroundColor: merged.backgroundColor,
      color: merged.color,
      padding: merged.padding,
      borderRadius: merged.borderRadius,
      border: merged.border,
      fontSize: merged.fontSize,
      fontWeight: merged.fontWeight as React.CSSProperties['fontWeight'],
      gap: merged.gap,
      display: merged.display,
      transform: merged.transform,
      transition: merged.transition,
    };
  }, [selectedStyle, previewViewport, styleBreakpoint]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Blocks, Global Styles &amp; Overlays
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {config.coreBlocks.length} Block API v3 blocks ({blockSourceCounts.eb} Essential Blocks + {blockSourceCounts.unique} Unique BlockCraft blocks) with the 3-tab General / Style / Advanced Inspector, Desktop/Tablet/Mobile responsive controls, Normal/Hover styling, visual presets, global styles, visibility conditions, overlays, and patterns.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Design System Sections"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              ['blocks', 'Blocks'],
              ['themes', `Block Themes (${8 + (config.blockThemes?.length || 0)})`],
              ['styles', 'Global Styles'],
              ['conditions', 'Tags & Conditions'],
              ['overlays', 'Overlays'],
              ['animations', 'Animations'],
              ['assets', 'Assets & Patterns'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                subTab === id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Core & Pro Blocks */}
      {subTab === 'blocks' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['all', `All (${config.coreBlocks.length})`],
                  ['core-layout', `Core Layout (${blockGroupCounts['core-layout']})`],
                  ['pro-interactive', `Pro Interactive (${blockGroupCounts['pro-interactive']})`],
                  ['content-marketing', `Content & Marketing (${blockGroupCounts['content-marketing']})`],
                  ['dynamic-media', `Media & Dynamic (${blockGroupCounts['dynamic-media']})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBlockFilter(key)}
                  className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    blockFilter === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={blockSearch}
                onChange={(e) => setBlockSearch(e.target.value)}
                placeholder="Filter blocks…"
                aria-label="Filter blocks by name, slug, or description"
                className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none sm:w-56"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['all', `All Sources (${config.coreBlocks.length})`],
                  ['essential-blocks', `Essential Blocks (${blockSourceCounts.eb})`],
                  ['blockcraft-unique', `BlockCraft Unique (${blockSourceCounts.unique})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBlockSourceFilter(key)}
                  className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    blockSourceFilter === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              58 Instant Native &amp; InnerBlocks · 15 Live WP/WooCommerce Query · Essential Blocks 3-Tab Inspector
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Block</th>
                  <th className="px-4 py-3">Editor Mode &amp; Capabilities</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Include in ZIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visibleCoreBlocks.map((block) => {
                  const shortSlug = block.slug.includes('/') ? block.slug.split('/').pop() || block.slug : block.slug;
                  const nativeMeta = getBlockNativeCapabilities(shortSlug);
                  const isUnique = block.source === 'blockcraft-unique';
                  return (
                  <tr key={block.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-slate-900">{block.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-mono text-slate-500">{block.slug}</span>
                        <span className={isUnique ? 'text-slate-500' : 'font-medium text-blue-600'}>
                          · {isUnique ? 'BlockCraft Unique' : 'Essential Blocks'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs text-slate-600">
                      <div className="font-medium text-slate-800">
                        {nativeMeta.modeLabel} · {nativeMeta.capabilities.join(' · ')}
                      </div>
                      <div className="mt-0.5 text-slate-500">
                        {groupLabels[block.group] || 'Core Layout'}
                        {block.supportsGlobalStyles ? ' · Global Styles' : ''}
                        {block.supportsDynamicTags ? ' · Dynamic Tags' : ''}
                        {block.supportsConditions ? ' · Conditions' : ''}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3.5 align-top text-xs leading-relaxed text-slate-600">
                      {block.description}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={block.enabled}
                        aria-label={`Toggle ${block.name}`}
                        onClick={() => toggleCoreBlock(block.id)}
                        className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          block.enabled
                            ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                            : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {block.enabled ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Enabled
                          </>
                        ) : (
                          'Disabled'
                        )}
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1B: Block Themes (8 Built-In + Live-Synced Custom Themes) */}
      {subTab === 'themes' && (
        <BlockThemesPanel config={config} onChange={onChange} onToast={onToast} />
      )}

      {/* TAB 2: Global Styles & Design Tokens */}
      {subTab === 'styles' && (
        <div className="space-y-6">
          {/* Design Tokens Row */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  CSS Custom Property Tokens ({config.designTokens.length})
                </h2>
                <p className="text-xs text-slate-500">Compiled to :root in assets/css/blockcraft-frontend.css</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={addDesignToken}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Token
                </button>
                <button
                  type="button"
                  onClick={() => copyText(compiledCssPreview, 'Compiled Global Styles CSS')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Compiled CSS
                </button>
              </div>
            </div>
            {config.designTokens.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
                <p className="text-xs text-slate-600">
                  No CSS custom property tokens defined yet. Add tokens to emit reusable <code className="font-mono">:root</code> variables.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {config.designTokens.map((tok) => (
                  <div key={tok.id} className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <input
                        type="text"
                        aria-label="Token label"
                        value={tok.name}
                        onChange={(e) => updateTokenMeta(tok.id, { name: e.target.value })}
                        className="w-full truncate rounded border border-transparent bg-transparent px-1 text-xs font-medium text-slate-900 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        aria-label="CSS variable name"
                        value={tok.variable}
                        onChange={(e) => updateTokenMeta(tok.id, { variable: e.target.value })}
                        className="w-full truncate rounded border border-transparent bg-transparent px-1 font-mono text-[11px] text-slate-500 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tok.category === 'color' && (
                        <input
                          type="color"
                          aria-label={`${tok.name} color`}
                          value={tok.value.startsWith('#') ? tok.value : '#2563eb'}
                          onChange={(e) => updateTokenValue(tok.id, e.target.value)}
                          className="h-10 w-10 sm:h-8 sm:w-8 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                        />
                      )}
                      <input
                        type="text"
                        aria-label={`${tok.name} value`}
                        value={tok.value}
                        onChange={(e) => updateTokenValue(tok.id, e.target.value)}
                        className="w-24 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900"
                      />
                      <button
                        type="button"
                        aria-label={`Delete ${tok.name}`}
                        onClick={() => deleteDesignToken(tok.id)}
                        className="inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Global Style Editor Split */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Style List */}
            <div className="space-y-3 lg:col-span-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Global Style Classes ({config.globalStyles.length})
                </h2>
                <button
                  type="button"
                  onClick={addGlobalStyle}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Class
                </button>
              </div>
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {config.globalStyles.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No global style classes created yet.
                  </div>
                ) : (
                  config.globalStyles.map((gs) => (
                    <div
                      key={gs.id}
                      className={`flex items-center justify-between gap-2 p-3.5 transition-colors ${
                        selectedStyle?.id === gs.id ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedStyleId(gs.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-semibold text-slate-900">{gs.name}</div>
                        <div className="font-mono text-xs text-blue-600">{gs.selector}</div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${gs.name}`}
                        onClick={() => deleteGlobalStyle(gs.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Editor + Live Preview */}
            {!selectedStyle ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center lg:col-span-8">
                <p className="text-sm font-semibold text-slate-900">Start with a clean CSS system</p>
                <p className="mt-1 max-w-md text-xs text-slate-600">
                  Create reusable utility or component classes with desktop, hover, tablet, and mobile overrides compiled cleanly into your plugin stylesheet.
                </p>
                <button
                  type="button"
                  onClick={addGlobalStyle}
                  className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add First Class
                </button>
              </div>
            ) : (
              <div className="space-y-5 lg:col-span-8">
                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Style Label
                      <input
                        type="text"
                        value={selectedStyle.name}
                        onChange={(e) => updateSelectedStyle((s) => ({ ...s, name: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900"
                      />
                    </label>
                    <label className="block text-xs font-medium text-slate-700">
                      CSS Selector
                      <input
                        type="text"
                        value={selectedStyle.selector}
                        onChange={(e) => updateSelectedStyle((s) => ({ ...s, selector: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900"
                      />
                    </label>
                  </div>

                  {/* State / Breakpoint selector */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
                    <span className="text-xs font-medium text-slate-500">Editing Rule Scope</span>
                    <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                      {(
                        [
                          ['base', 'Desktop Base'],
                          ['hover', ':hover / :focus'],
                          ['tablet', 'Tablet ≤1024px'],
                          ['mobile', 'Mobile ≤767px'],
                        ] as const
                      ).map(([bp, label]) => (
                        <button
                          key={bp}
                          type="button"
                          onClick={() => setStyleBreakpoint(bp)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                            styleBreakpoint === bp ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(
                      [
                        ['backgroundColor', 'Background'],
                        ['color', 'Text Color'],
                        ['padding', 'Padding'],
                        ['borderRadius', 'Border Radius'],
                        ['border', 'Border'],
                        ['fontSize', 'Font Size'],
                      ] as const
                    ).map(([prop, label]) => (
                      <label key={prop} className="block text-xs font-medium text-slate-700">
                        {label}
                        <input
                          type="text"
                          placeholder={selectedStyle.base[prop] || 'inherit'}
                          value={selectedStyle[styleBreakpoint][prop] ?? ''}
                          onChange={(e) =>
                            updateSelectedStyle((s) => ({
                              ...s,
                              [styleBreakpoint]: {
                                ...s[styleBreakpoint],
                                [prop]: e.target.value,
                              },
                            }))
                          }
                          className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                        />
                      </label>
                    ))}
                  </div>

                  <label className="block text-xs font-medium text-slate-700">
                    Additional CSS Declarations (arbitrary properties or selectors)
                    <textarea
                      rows={3}
                      value={selectedStyle.customCss}
                      onChange={(e) => updateSelectedStyle((s) => ({ ...s, customCss: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-slate-200 p-2.5 font-mono text-xs text-slate-900"
                    />
                  </label>
                </div>

                {/* Live Style Preview Sandbox */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      Live Rendered Preview · {selectedStyle.selector} ({previewViewport} / {styleBreakpoint})
                    </span>
                    <div className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
                      {(
                        [
                          ['desktop', Monitor],
                          ['tablet', Tablet],
                          ['mobile', Smartphone],
                        ] as const
                      ).map(([vp, Icon]) => (
                        <button
                          key={vp}
                          type="button"
                          aria-label={`Preview ${vp} viewport`}
                          onClick={() => setPreviewViewport(vp)}
                          className={`rounded p-1.5 ${
                            previewViewport === vp ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    className="mx-auto flex min-h-[120px] items-center justify-center rounded-md border border-dashed border-slate-300 bg-white p-6 transition-all"
                    style={{
                      maxWidth:
                        previewViewport === 'mobile'
                          ? '360px'
                          : previewViewport === 'tablet'
                            ? '640px'
                            : '100%',
                    }}
                  >
                    <div style={activePreviewStyle}>
                      <span>{selectedStyle.name} Preview Element</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Dynamic Tags & Display Conditions */}
      {subTab === 'conditions' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Dynamic Tags Reference */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Unified Dynamic Tags</h2>
              <p className="text-xs text-slate-600">
                Click any token to copy. Custom Post Meta Field Groups automatically appear below.
              </p>
            </div>
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {[...BUILTIN_DYNAMIC_TAGS, ...dynamicMetaTags].map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => copyText(item.tag, item.tag)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-medium text-blue-700">{item.tag}</div>
                    <div className="truncate text-xs text-slate-500">{item.desc}</div>
                  </div>
                  <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          </div>

          {/* Display Conditions Builder */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Render-Time Display Conditions ({config.conditions.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Attach conditions to blocks, navigation items, or overlays without duplicating Block Manager rules.
                </p>
              </div>
              <button
                type="button"
                onClick={addCondition}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> Add Condition
              </button>
            </div>

            <div className="space-y-4">
              {config.conditions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-900">No display conditions configured</p>
                  <p className="mt-1 text-xs text-slate-600">
                    Add rules to conditionally render any Gutenberg block (core, BlockCraft, custom, or third-party), overlay, or code snippet by user role, device, schedule, URL, post meta, or WooCommerce cart.
                  </p>
                  <button
                    type="button"
                    onClick={addCondition}
                    className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add First Condition
                  </button>
                </div>
              ) : (
                config.conditions.map((cond) => (
                <div key={cond.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        aria-label="Condition Name"
                        value={cond.name}
                        onChange={(e) => updateCondition(cond.id, { name: e.target.value })}
                        className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900"
                      />
                      <select
                        aria-label="Match logic"
                        value={cond.match}
                        onChange={(e) =>
                          updateCondition(cond.id, { match: e.target.value as 'all' | 'any' })
                        }
                        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <option value="all">Match ALL rules (AND)</option>
                        <option value="any">Match ANY rule (OR)</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete condition ${cond.name}`}
                      onClick={() => deleteCondition(cond.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {cond.rules.map((rule) => (
                      <div key={rule.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <select
                          aria-label="Rule Type"
                          value={rule.type}
                          onChange={(e) =>
                            updateRule(cond.id, rule.id, { type: e.target.value as ConditionRuleType })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-3"
                        >
                          <option value="user_auth">User Auth</option>
                          <option value="user_role">User Role</option>
                          <option value="device">Device</option>
                          <option value="url_param">URL Param</option>
                          <option value="url_path">URL Path</option>
                          <option value="post_type">Post Type</option>
                          <option value="meta_compare">Post Meta</option>
                          <option value="schedule">Date Schedule</option>
                          <option value="day_of_week">Day of Week</option>
                          <option value="wc_cart_status">WC Cart Status</option>
                          <option value="wc_has_product">WC Cart Has Product ID</option>
                        </select>
                        <input
                          type="text"
                          aria-label="Field key"
                          placeholder="field / key"
                          value={rule.field}
                          onChange={(e) => updateRule(cond.id, rule.id, { field: e.target.value })}
                          className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 sm:col-span-3"
                        />
                        <select
                          aria-label="Operator"
                          value={rule.operator}
                          onChange={(e) =>
                            updateRule(cond.id, rule.id, {
                              operator: e.target.value as ConditionRule['operator'],
                            })
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 sm:col-span-2"
                        >
                          <option value="is">is</option>
                          <option value="is_not">is not</option>
                          <option value="contains">contains</option>
                          <option value="gt">&gt;</option>
                          <option value="lt">&lt;</option>
                        </select>
                        <input
                          type="text"
                          aria-label="Expected value"
                          placeholder="value"
                          value={rule.value}
                          onChange={(e) => updateRule(cond.id, rule.id, { value: e.target.value })}
                          className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900 sm:col-span-3"
                        />
                        <button
                          type="button"
                          aria-label="Remove rule"
                          onClick={() => removeRule(cond.id, rule.id)}
                          className="inline-flex items-center justify-center rounded-md border border-slate-200 p-1.5 text-slate-400 hover:text-red-600 sm:col-span-1"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => addRuleToCondition(cond.id)}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    + Add Rule Row
                  </button>
                </div>
              )))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Overlay Panels */}
      {subTab === 'overlays' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Overlay Panels ({config.overlays.length})
              </h2>
              <p className="text-xs text-slate-600">
                Native modals, off-canvas drawers, mega-menus, and popovers with click, hover, scroll, delay, or exit-intent triggers.
              </p>
            </div>
            <button
              type="button"
              onClick={addOverlay}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> New Overlay Panel
            </button>
          </div>

          <div className="space-y-4">
            {config.overlays.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">No overlay panels configured</p>
                <p className="mt-1 text-xs text-slate-600">
                  No popups, modals, or drawers are bundled by default. Create one whenever you need an interactive overlay.
                </p>
                <button
                  type="button"
                  onClick={addOverlay}
                  className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Create First Overlay
                </button>
              </div>
            ) : (
              config.overlays.map((ov) => (
              <div key={ov.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{ov.name}</h3>
                    <p className="font-mono text-xs text-slate-500">
                      slug: {ov.slug} · type: {ov.type} · trigger: {ov.trigger}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLiveOverlay(ov)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview Live
                    </button>
                    <button
                      type="button"
                      onClick={() => updateOverlay(ov.id, { enabled: !ov.enabled })}
                      className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-medium ${
                        ov.enabled
                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      {ov.enabled ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${ov.name}`}
                      onClick={() => deleteOverlay(ov.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Overlay Type
                    <select
                      value={ov.type}
                      onChange={(e) => updateOverlay(ov.id, { type: e.target.value as OverlayType })}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="modal">Centered Modal</option>
                      <option value="drawer">Off-Canvas Drawer</option>
                      <option value="megamenu">Mega-Menu Panel</option>
                      <option value="popover">Anchored Popover</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Trigger Mode
                    <select
                      value={ov.trigger}
                      onChange={(e) => updateOverlay(ov.id, { trigger: e.target.value as OverlayTrigger })}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="click">Click Selector</option>
                      <option value="hover">Hover Selector</option>
                      <option value="scroll">Scroll Depth (%)</option>
                      <option value="delay">Time Delay (ms)</option>
                      <option value="exit_intent">Exit Intent</option>
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Selector / Threshold
                    <input
                      type="text"
                      value={ov.triggerValue}
                      onChange={(e) => updateOverlay(ov.id, { triggerValue: e.target.value })}
                      className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Display Condition
                    <select
                      value={ov.conditionId}
                      onChange={(e) => updateOverlay(ov.id, { conditionId: e.target.value })}
                      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="">Always Eligible</option>
                      {config.conditions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Panel Heading
                    <input
                      type="text"
                      value={ov.title}
                      onChange={(e) => updateOverlay(ov.id, { title: e.target.value })}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-700">
                    Panel Width
                    <input
                      type="text"
                      value={ov.width}
                      onChange={(e) => updateOverlay(ov.id, { width: e.target.value })}
                      className="mt-1 w-full rounded-md border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-900"
                    />
                  </label>
                </div>
              </div>
            )))}
          </div>
        </div>
      )}

      {/* TAB 5: Lightweight Block Animations */}
      {subTab === 'animations' && (
        <AnimationsPanel config={config} onChange={onChange} onToast={onToast} />
      )}

      {/* TAB 6: Shared SVG Asset Library & Pattern Library */}
      {subTab === 'assets' && (
        <div className="space-y-8">
          {/* SVG Asset Library */}
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Unified SVG Asset Library ({config.assets.length})
              </h2>
              <p className="text-xs text-slate-600">
                Shared across Shape/Text blocks, Site Navigation, and Custom Block Builder icons.
              </p>
            </div>

            {config.assets.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center text-xs text-slate-600">
                No custom SVG assets added yet. Use the form below to register reusable icons, shapes, or dividers.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {config.assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5"
                  >
                    <div
                      className="flex h-12 items-center justify-center text-slate-700 [&>svg]:h-8 [&>svg]:w-8"
                      dangerouslySetInnerHTML={{ __html: sanitizeSvg(asset.svg) }}
                    />
                    <div className="mt-3">
                      <div className="truncate text-xs font-medium text-slate-900">{asset.name}</div>
                      <div className="text-[11px] text-slate-500">{asset.category}</div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => copyText(asset.svg, `${asset.name} SVG`)}
                        className="text-[11px] font-medium text-blue-600 hover:underline"
                      >
                        Copy SVG
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${asset.name}`}
                        onClick={() => deleteAsset(asset.id)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={addSvgAsset}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:grid-cols-12"
            >
              <input
                type="text"
                placeholder="Asset name (e.g. Shield Icon)"
                value={newAssetName}
                onChange={(e) => setNewAssetName(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-3"
              />
              <select
                value={newAssetCategory}
                onChange={(e) => setNewAssetCategory(e.target.value as SvgAsset['category'])}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 md:col-span-2"
              >
                <option value="icon">Icon</option>
                <option value="shape">Shape</option>
                <option value="divider">Divider</option>
              </select>
              <input
                type="text"
                placeholder="<svg ...>...</svg>"
                value={newAssetSvg}
                onChange={(e) => setNewAssetSvg(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 md:col-span-5"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 md:col-span-2 whitespace-nowrap"
              >
                Add SVG Asset
              </button>
            </form>
          </div>

          {/* Local Pattern Library */}
          <div className="space-y-4 border-t border-slate-200 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Local Wireframe Pattern Library ({config.patterns.length})
                </h2>
                <p className="text-xs text-slate-600">
                  Registered via register_block_pattern() on activation. Contact form patterns are excluded.
                </p>
              </div>
              <button
                type="button"
                onClick={addPattern}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Pattern
              </button>
            </div>
            {config.patterns.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
                <p className="text-sm font-semibold text-slate-900">No local patterns registered</p>
                <p className="mt-1 text-xs text-slate-600">
                  Your WordPress site starts without pre-seeded starter patterns. Add custom wireframe patterns whenever needed.
                </p>
                <button
                  type="button"
                  onClick={addPattern}
                  className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add First Pattern
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {config.patterns.map((pat) => {
                  const expanded = expandedPatternId === pat.id;
                  return (
                    <div key={pat.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{pat.title}</h3>
                          <p className="text-xs text-slate-500">
                            {pat.slug} · {pat.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedPatternId(expanded ? null : pat.id)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {expanded ? 'Hide Markup' : 'View Markup'}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(pat.blockMarkup, pat.title)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePattern(pat.id)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                              pat.enabled
                                ? 'border-blue-200 bg-blue-50 text-blue-700'
                                : 'border-slate-200 text-slate-500'
                            }`}
                          >
                            {pat.enabled ? 'Registered' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${pat.title}`}
                            onClick={() => deletePattern(pat.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <pre className="mt-3 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
                          {pat.blockMarkup}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Live Overlay Preview Modal / Drawer */}
      {liveOverlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-overlay-heading"
          className={`fixed inset-0 z-50 flex bg-slate-900/50 ${
            liveOverlay.type === 'drawer' ? 'justify-end' : 'items-center justify-center p-4'
          }`}
          onClick={(e) => {
            if (e.target === e.currentTarget && liveOverlay.closeOnBackdrop) {
              setLiveOverlay(null);
            }
          }}
        >
          <div
            className={`bg-white p-6 shadow-xl border border-slate-200 ${
              liveOverlay.type === 'drawer'
                ? 'h-full w-full max-w-md overflow-y-auto'
                : 'w-full max-w-lg rounded-lg'
            }`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  Live Overlay Preview · {liveOverlay.type} · trigger: {liveOverlay.trigger}
                </p>
                <h3 id="live-overlay-heading" className="mt-1 text-lg font-bold text-slate-900">
                  {liveOverlay.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close overlay preview"
                onClick={() => setLiveOverlay(null)}
                className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{liveOverlay.bodyText}</p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setLiveOverlay(null)}
                className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Dismiss Preview
              </button>
              {liveOverlay.ctaLabel && (
                <button
                  type="button"
                  onClick={() => {
                    setLiveOverlay(null);
                    onToast(`Triggered CTA "${liveOverlay.ctaLabel}".`);
                  }}
                  className="rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                >
                  {liveOverlay.ctaLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
