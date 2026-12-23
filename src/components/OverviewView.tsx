import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  FileCode2,
  FolderPlus,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { StudioConfig, StudioSection } from '../types/plugin';
import { countUserRecords } from '../utils/storage';

interface OverviewViewProps {
  config: StudioConfig;
  onNavigate: (section: StudioSection) => void;
  onExportZip: () => void;
  onLoadSampleKit: () => void;
  onResetDefaults: () => void;
  isExporting: boolean;
}

const DEDUP_MATRIX = [
  {
    capability: 'Universal Visibility Conditions',
    sources: 'GenerateBlocks Pro + Otter Pro + FluentSnippets',
    resolution: 'Single shared Conditions engine injects a Visibility Conditions panel into ALL Gutenberg blocks (BlockCraft, core, custom, third-party), supporting presets, quick inline rules, invert logic, roles, devices, URLs, schedules, meta, and WooCommerce cart rules.',
    status: 'Unified',
  },
  {
    capability: 'Three-Tier Logic Scopes',
    sources: 'Block Manager + GenerateBlocks Pro + Lazy Blocks Pro',
    resolution: 'Editor inserter governance (Block Manager) ≠ Frontend display/execution (Conditions) ≠ Control/Field UI visibility (Lazy Blocks Pro).',
    status: 'Separated',
  },
  {
    capability: 'Three-Tier Styling & Scripts',
    sources: 'GenerateBlocks Pro + Lazy Blocks Pro + FluentSnippets',
    resolution: 'Site-wide classes/tokens (Global Styles) ≠ Per-custom-block assets (Scoped CSS/JS) ≠ Operational hooks & tracking (Flat-File Snippets).',
    status: 'Separated',
  },
  {
    capability: 'Block Category Registry',
    sources: 'Block Manager + Lazy Blocks Pro + GenerateBlocks',
    resolution: 'Single CategoryRegistry serves core/Pro blocks, Block Manager Category Switcher, and Custom Block Builder.',
    status: 'Unified',
  },
  {
    capability: 'Dynamic Data & Post Meta',
    sources: 'GenerateBlocks Dynamic Tags + Lazy Blocks Pro Field Groups',
    resolution: 'REST-exposed Post Meta Field Groups (with Pro pickers & conditional logic) auto-populate {{post_meta}} Dynamic Tags.',
    status: 'Unified',
  },
  {
    capability: 'SVG Icons & Section Shapes',
    sources: 'GenerateBlocks Asset Library + Lazy Blocks Block Icons',
    resolution: 'One shared SVG Asset Library supplies Shape/Text blocks, Site Navigation icons, and Custom Block definitions.',
    status: 'Unified',
  },
  {
    capability: 'Lightweight Block Animations',
    sources: 'Blocks Animation + Global Styles',
    resolution: 'Viewport entrance animations, count-up numbers, and typing text load strictly on-demand via WP_HTML_Tag_Processor without conflicting with Global Styles :hover transitions.',
    status: 'Separated',
  },
  {
    capability: 'Responsive Mega Menu Pro',
    sources: 'Site Navigation + UberMenu / Superfly / Groovy Patterns',
    resolution: 'Disabled by default (theme nav untouched, zero assets enqueued). Includes 6 display modes, sticky/transparent headers, dual logos, 6 Style Presets, 11 widgets (live search, shortcode, dynamic posts grid, WC mini-cart), badges, subtext, and dropdown BG scrims.',
    status: 'Unified',
  },
  {
    capability: 'Essential Blocks 3-Tab Editor, 8+ Themes & Full-Width Breakout',
    sources: 'All 73 Built-In Blocks (46 Breakout-Eligible Layout, Media & Showcase Blocks)',
    resolution: 'Every block uses the General | Style | Advanced Inspector with 8 curated full-surface Built-In Block Themes, live-synced Custom Themes, precision alignment, Desktop/Tablet/Mobile responsive controls, Normal/Hover states, and Smart Guard / Force Edge-to-Edge Full-Width Breakout (DOM getBoundingClientRect() geometry + optional Boxed Content vs Full-Bleed inner max-width).',
    status: 'Unified',
  },
  {
    capability: 'Companion Module Hub & Automated Conflict Guard',
    sources: 'thesturs/ProSliders + thesturs/FormaForge via Google Drive',
    resolution: 'Managed as standalone companion plugins in Settings & Modules with an automated 4-category Conflict Guard (server-side Gutenberg schema bridge, WP/PHP & read-only pre-extract ZipArchive collision scan, Block Manager & Performance interference, and CSS/JS handle & Code Snippet overlap checks)—blocking critical conflicts, warning on medium with override, and running on every check, pre-update, post-update, and manual audit.',
    status: 'Unified',
  },
  {
    capability: 'Frontend Speed & Performance',
    sources: 'Built-in Core Web Vitals Engine',
    resolution: 'Smart inline CSS routing (≤16 KB default), build-time + save-time minification, conditional asset loading, safe WP bloat cleanup, Speculation Rules prefetch, and Media/LCP hints.',
    status: 'Optimized',
  },
  {
    capability: 'Unified 73-Block Catalog (Zero Duplicates)',
    sources: '50 Essential Blocks + 23 Unique BlockCraft Blocks',
    resolution: 'Replaces all 36 overlapping duplicate blocks in-place with Essential Blocks-style versions (preserving existing slugs), adds 14 new Essential Blocks (Row, Flex Container, Call to Action, Notice, Interactive Promo/Cards, Parallax Slider, Table of Contents, Post/Testimonial/Woo Carousels, Taxonomy, Stack Cards, Woo Product Grid), and keeps 23 unique BlockCraft blocks with the identical EB UI. Form blocks & external API feeds excluded.',
    status: 'Unified',
  },
  {
    capability: 'Backup, Sync & Admin Portal',
    sources: 'All Unified Modules',
    resolution: 'One unified JSON import/export pipeline, one WordPress Admin screen, plus flat-file zero-DB snippet storage & Standalone mu-plugin runner.',
    status: 'Optimized',
  },
];

const DEMO_TABS = [
  {
    id: 'arch',
    label: 'Block API v3',
    heading: 'Native WordPress 7.2 Block Registration',
    body: 'Every core layout and interactive block ships with a Block API v3 block.json manifest, clean semantic HTML, and zero deprecated Gutenberg wrappers.',
  },
  {
    id: 'lbpro',
    label: 'Lazy Blocks Pro',
    heading: '30 Controls, Conditional Logic & Scoped Assets',
    body: 'Author custom blocks with Pro dynamic pickers (Posts, Taxonomy, Users, Link, Units), live conditional fields, on-canvas editing, Yoast/Rank Math indexing, and on-demand per-block CSS/JS.',
  },
  {
    id: 'snippets',
    label: 'Flat-File Snippets',
    heading: 'Zero-DB Execution with Auto Quarantine',
    body: 'FluentSnippets-style flat-file storage runs PHP, HTML, CSS, and JS snippets with zero frontend database queries, fatal-error quarantine, Safe Mode recovery, and Standalone mu-plugin support.',
  },
];

const DEMO_FAQS = [
  {
    q: 'How do BlockCraft blocks behave inside the WordPress Gutenberg editor?',
    a: 'All 73 built-in blocks (50 Essential Blocks + 23 unique BlockCraft blocks), Mega Menu, and Custom Blocks use the Essential Blocks-style General | Style | Advanced 3-tab Inspector with Desktop/Tablet/Mobile responsive controls, Normal/Hover states, Visual Style Presets, direct on-canvas RichText/InnerBlocks editing (58 instant blocks), and live WP/WooCommerce query previews (15 dynamic blocks).',
  },
  {
    q: 'Which frontend speed optimizations are enabled by default?',
    a: 'Safe wins ship ON by default (CSS/JS minification, smart inline small CSS ≤16 KB, conditional asset loading, disabling emojis, cleaning head discovery tags, async/lazy/LCP image hints, and conservative Speculation Rules prefetch). Aggressive toggles remain OFF until you opt in.',
  },
  {
    q: 'What happens if a PHP snippet throws a fatal error in WordPress?',
    a: 'The built-in shutdown handler inspects the failing file path inside blockcraft-snippets/, automatically quarantines that snippet in index.php, and supports Safe Mode URL or wp-config.php recovery.',
  },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  config,
  onNavigate,
  onExportZip,
  onLoadSampleKit,
  onResetDefaults,
  isExporting,
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [carouselIndex, setCarouselIndex] = useState(0);

  const enabledCoreCount = config.coreBlocks.filter((b) => b.enabled).length;
  const disabledManagedCount = config.blockManager.blocks.filter((b) => !b.enabled).length;
  const totalMetaFields = config.fieldGroups.reduce((acc, g) => acc + g.fields.length, 0);
  const publishedSnippets = config.snippets.filter((s) => s.status === 'published').length;
  const userRecordCount = countUserRecords(config);

  const carouselSlides = [
    { title: 'Frontend Speed & Performance', detail: 'Smart inline CSS (≤16 KB), build-time minification, modular on-demand CSS/JS, WP 7.2 block manifest, Speculation Rules & LCP hints.' },
    { title: 'Essential Blocks 3-Tab Gutenberg Canvas', detail: 'All 73 blocks (50 Essential Blocks + 23 unique BlockCraft blocks) with General/Style/Advanced tabs, Desktop/Tablet/Mobile responsive controls, Normal/Hover styling, and Visual Presets.' },
    { title: 'Mega Menu Pro + Animations', detail: 'Disabled-by-default mega menu with 6 display modes, 6 Style Presets, 11 widgets (live search, shortcode, dynamic posts, WC mini-cart), dual logos, badges, and swipe drawer.' },
  ];

  return (
    <div className="space-y-10">
      {/* Header Section */}
      <section className="flex flex-col gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-2.5">
          <p className="text-xs font-medium text-slate-500">
            Unified WordPress Suite · Version {config.pluginVersion} · Tested up to WordPress {config.wpTestedUpTo} (Vince)
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {config.pluginName} Workspace
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Configure all 73 Block API v3 blocks with the 3-tab General/Style/Advanced Inspector, 8 curated &amp; live-synced Custom Block Themes, the Companion Module Hub for ProSliders &amp; FormaForge Forms, Responsive Mega Menu, Block Manager governance, Lazy Blocks Pro custom blocks, flat-file snippets, block animations, and Frontend Performance Controls—compiled into one fast WordPress 7.2 plugin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('package-inspector')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileCode2 className="h-4 w-4 text-slate-500" />
            Inspect Source Files
          </button>
          <button
            type="button"
            onClick={onExportZip}
            disabled={isExporting}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Compiling ZIP…' : 'Download Plugin ZIP'}
          </button>
        </div>
      </section>

      {/* Workspace Baseline Bar (Clean Production vs Optional Studio Sample Kit) */}
      <section className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-slate-900">
            {userRecordCount === 0
              ? 'Clean Production Baseline · 0 sample items'
              : `Active Studio Configuration · ${userRecordCount} configured item${userRecordCount === 1 ? '' : 's'}`}
          </div>
          <p className="text-xs text-slate-600">
            {userRecordCount === 0
              ? `Your exported WordPress plugin ships completely clean with all ${config.coreBlocks.length} built-in blocks ready and all WordPress core blocks untouched.`
              : 'All currently configured styles, blocks, conditions, overlays, and snippets will be bundled into your exported plugin ZIP.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {userRecordCount === 0 ? (
            <button
              type="button"
              onClick={onLoadSampleKit}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <FolderPlus className="h-3.5 w-3.5 text-slate-500" />
              Load Sample Kit (Studio Preview)
            </button>
          ) : (
            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              Clear to Clean Slate
            </button>
          )}
        </div>
      </section>

      {/* 4-Column Flat KPI Strip */}
      <section aria-label="Plugin Summary Metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('blocks-design')}
          className="group rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Blocks, Styles &amp; Overlays</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {enabledCoreCount} / {config.coreBlocks.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {config.globalStyles.length} styles · {config.conditions.length} conditions · {config.animations.presets.length} anim presets
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('block-manager')}
          className="group rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Block Manager Rules</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {disabledManagedCount} disabled
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {config.blockManager.embedVariations.filter((v) => !v.enabled).length} embeds hidden · {config.categories.length} shared categories
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('custom-blocks')}
          className="group rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Lazy Blocks Pro &amp; Meta</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {config.customBlocks.length} blocks · {totalMetaFields} fields
          </div>
          <p className="mt-1 text-xs text-slate-500">
            30 controls · Conditional logic · Scoped CSS/JS
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('code-snippets')}
          className="group rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Flat-File Code Snippets</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {publishedSnippets} / {config.snippets.length} active
          </div>
          <p className="mt-1 text-xs text-slate-500">
            0 DB queries · Quarantine &amp; Standalone MU
          </p>
        </button>
      </section>

      {/* 5-Way Deduplication & Conflict Audit Matrix */}
      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              5-Way Deduplication &amp; Conflict Resolution Matrix
            </h2>
            <p className="text-sm text-slate-600">
              How GenerateBlocks Pro, Block Manager, Lazy Blocks Pro, FluentSnippets, and Blocks Animation merge without duplicate registries or competing logic.
            </p>
          </div>
          <span className="text-xs font-medium text-emerald-700">
            <Check className="mr-1 inline h-3.5 w-3.5" />
            Zero duplicate admin pages or engines
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-4 py-3">Subsystem</th>
                <th className="px-4 py-3">Source Plugins</th>
                <th className="px-4 py-3">Unified Resolution</th>
                <th className="px-4 py-3 text-right">Disposition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {DEDUP_MATRIX.map((row) => (
                <tr key={row.capability} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-medium text-slate-900">{row.capability}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{row.sources}</td>
                  <td className="px-4 py-3 text-slate-600">{row.resolution}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-medium">
                    <span className={row.status === 'Excluded' ? 'text-amber-700' : 'text-emerald-700'}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Pro Components Live Sandbox */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Interactive Runtime Preview
          </h2>
          <p className="text-sm text-slate-600">
            Test the WCAG-accessible Tabs, Accordion, and Carousel interactions compiled into the plugin runtime.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-slate-500">
                blockcraft/tabs · Keyboard arrow &amp; ARIA tablist
              </p>
              <div
                role="tablist"
                aria-label="BlockCraft architecture highlights"
                className="mt-3 flex flex-wrap border-b border-slate-200 gap-1"
              >
                {DEMO_TABS.map((t, idx) => (
                  <button
                    key={t.id}
                    role="tab"
                    type="button"
                    aria-selected={activeTab === idx}
                    onClick={() => setActiveTab(idx)}
                    className={`min-h-[40px] border-b-2 px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      activeTab === idx
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="pt-4">
                <h3 className="text-sm font-semibold text-slate-900">{DEMO_TABS[activeTab].heading}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{DEMO_TABS[activeTab].body}</p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">
                  blockcraft/carousel · Slide {carouselIndex + 1} of {carouselSlides.length}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setCarouselIndex((i) => (i - 1 + carouselSlides.length) % carouselSlides.length)
                    }
                    className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setCarouselIndex((i) => (i + 1) % carouselSlides.length)}
                    className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">{carouselSlides[carouselIndex].title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {carouselSlides[carouselIndex].detail}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <p className="text-xs font-medium text-slate-500">
              blockcraft/accordion · Single-open disclosure mode
            </p>
            <div className="mt-3 divide-y divide-slate-200">
              {DEMO_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex min-h-[40px] w-full items-center justify-between gap-4 text-left text-sm font-medium text-slate-900 hover:text-blue-600"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                          isOpen ? 'rotate-180 text-blue-600' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 pr-6 text-sm leading-relaxed text-slate-600">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Quick Jump Directory */}
      <section className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Layers className="h-4 w-4 text-blue-600" />
            Blocks &amp; Global Styles
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Responsive CSS classes, shared Conditions, Overlay Panels, SVG assets, and wireframe patterns.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('blocks-design')}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Open Design System →
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            Block Manager
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Disable unwanted blocks, embed variations, and core patterns, or reassign inserter categories.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('block-manager')}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Open Block Manager →
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Sliders className="h-4 w-4 text-blue-600" />
            Custom Blocks Pro
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            30 field types, Conditional Logic, Scoped CSS/JS, Block Context, SEO indexing, and Meta Groups.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('custom-blocks')}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Open Custom Builder →
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Code2 className="h-4 w-4 text-blue-600" />
            Settings &amp; Companion Modules
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Install, activate/deactivate, and update ProSliders &amp; FormaForge Forms directly via verified Google Drive releases.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-medium text-blue-600 hover:underline"
          >
            Open Companion Hub →
          </button>
        </div>
      </section>
    </div>
  );
};
