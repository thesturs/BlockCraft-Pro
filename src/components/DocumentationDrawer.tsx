import React, { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';
import { StudioConfig } from '../types/plugin';

interface DocumentationDrawerProps {
  open: boolean;
  onClose: () => void;
  config: StudioConfig;
}

export const DocumentationDrawer: React.FC<DocumentationDrawerProps> = ({
  open,
  onClose,
  config,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="docs-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <div>
              <h2 id="docs-drawer-title" className="text-base font-bold text-slate-900">
                Portal Documentation &amp; Developer Guide
              </h2>
              <p className="text-xs text-slate-500">
                Studio v{config.studioVersion} · Plugin v{config.pluginVersion} · WordPress {config.wpTestedUpTo}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close documentation"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6 text-sm leading-relaxed text-slate-600">
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">1. Installing the Compiled Plugin</h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed">
              <li>Click <strong>Export Plugin ZIP</strong> in the top bar to download <code className="font-mono text-slate-800">{config.pluginSlug}-pro.zip</code>.</li>
              <li>In WordPress Admin (WP {config.wpRequiresAtLeast}–{config.wpTestedUpTo}, PHP {config.phpRequires}+), navigate to <strong>Plugins → Add New → Upload Plugin</strong>.</li>
              <li>Activate <strong>{config.pluginName}</strong>. By default, the plugin activates completely clean with all 10 Core &amp; Pro blocks enabled, zero sample records, and all WordPress core blocks, embeds, and patterns untouched. Any custom configurations you author in Studio (or load via the optional <em>Load Sample Kit</em> preview) are packaged automatically.</li>
            </ol>
          </section>

          <section className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">2. Unified Non-Conflicting Architecture</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
              <li><strong>Shared Conditions Engine:</strong> Author user role, auth, device, URL path/param, schedule, and meta rules once—apply them across Blocks, Overlays, and Code Snippets.</li>
              <li><strong>Three Distinct Logic Scopes:</strong> Block Manager governs editor availability; Conditions govern frontend render/execution; Lazy Blocks Pro Conditional Logic governs control &amp; meta field visibility in the editor.</li>
              <li><strong>Three Distinct Asset Scopes:</strong> Global Styles define site-wide design classes/tokens; Lazy Blocks Pro Scoped CSS/JS loads per custom block; FluentSnippets flat-file snippets run PHP hooks, tracking HTML, and utility code with zero DB queries.</li>
              <li><strong>Zero Contact Form Blocks:</strong> Contact form blocks and form patterns are strictly omitted.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">3. Handlebars Helpers &amp; PHP Theme Overrides</h3>
            <p className="text-xs">
              Custom blocks in Handlebars mode support escaped <code className="font-mono">{'{{field}}'}</code>, raw sanitized <code className="font-mono">{'{{{field}}}'}</code>, <code className="font-mono">{'{{#if}}'}</code>, <code className="font-mono">{'{{#each}}'}</code>, plus helpers:
            </p>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800 space-y-1">
              <div>{'{{truncate bio 150}}'}</div>
              <div>{'{{#compare count ">" 3}}...{{else}}...{{/compare}}'}</div>
              <div>{'{{math price "*" qty}}'}</div>
              <div>{'{{date_i18n "M j, Y" publish_date}}'}</div>
              <div>{'{{post_meta key="bc_reading_minutes"}}'}</div>
            </div>
            <p className="text-xs">
              In <strong>PHP Theme Template</strong> mode, place overrides at <code className="font-mono">your-theme/blockcraft-blocks/&#123;slug&#125;/block.php</code>. Paths are validated with <code className="font-mono">realpath()</code>.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">4. Flat-File Snippets, Safe Mode &amp; Standalone MU</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
              <li><strong>Zero DB Queries:</strong> Active snippets run from <code className="font-mono">wp-content/blockcraft-snippets/index.php</code> via native PHP includes.</li>
              <li><strong>Safe Mode Recovery:</strong> Add <code className="font-mono">define(&apos;BLOCKCRAFT_SAFE_MODE&apos;, true);</code> to <code className="font-mono">wp-config.php</code> or visit <code className="font-mono">/wp-admin/?bc_safe_mode={config.snippetSettings.safeModeToken}</code>.</li>
              <li><strong>Standalone Mode:</strong> Copy <code className="font-mono">mu-plugins/blockcraft-snippets-standalone.php</code> from the ZIP into <code className="font-mono">wp-content/mu-plugins/</code> to keep snippets active even if the main plugin is deactivated.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">5. Lightweight Block Animations &amp; Inline Effects</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
              <li><strong>Universal Gutenberg Panel:</strong> Every core, BlockCraft, custom, and third-party block receives the <em>Animations (BlockCraft)</em> inspector panel with 15 GPU-composited entrance effects, Quick Presets, delay, duration, easing, and viewport/hover triggers.</li>
              <li><strong>Strict On-Demand Loading:</strong> Frontend animation CSS &amp; JS (<code className="font-mono">~2.2 KB</code> total) only enqueue on pages where an animated block or inline effect is actually rendered, injected safely via WordPress <code className="font-mono">WP_HTML_Tag_Processor</code>.</li>
              <li><strong>Inline Count-Up &amp; Typing Effects:</strong> Wrap numbers with <code className="font-mono">&lt;span data-bc-count=&quot;1420&quot; data-bc-suffix=&quot;+&quot;&gt;1,420+&lt;/span&gt;</code> or text with <code className="font-mono">&lt;span data-bc-typing=&quot;Hello World&quot;&gt;Hello World&lt;/span&gt;</code> inside any block.</li>
              <li><strong>Accessibility Guard:</strong> When <code className="font-mono">prefers-reduced-motion: reduce</code> is active, animations resolve immediately in place without hiding content.</li>
            </ul>
          </section>

          <section className="space-y-2 border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">6. Native WordPress Admin Control Panel</h3>
            <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
              <li><strong>100% Option Parity Inside WordPress:</strong> Manage Core &amp; Pro Blocks, Design Tokens, Global Styles, Shared Conditions, Overlays, Animations, Block Manager, Custom Blocks &amp; Controls, Post Meta Field Groups, Code Snippets, SVG Assets, Local Patterns, and JSON Backups directly inside <strong>WP Admin → {config.pluginName}</strong>.</li>
              <li><strong>Submenu Shortcuts &amp; Instant REST Saving:</strong> Jump straight to any workspace tab from the WordPress left sidebar. Changes save via authenticated WordPress REST API endpoints (or <code className="font-mono">Ctrl/Cmd + S</code>) with zero page reloads.</li>
              <li><strong>Auto-Compiled Assets &amp; Flat-File Sync:</strong> Saving automatically recompiles Global Styles into <code className="font-mono">wp-content/uploads/blockcraft-pro/compiled-styles.css</code> (with inline fallback for read-only hosts), writes Custom Block scoped CSS/JS, and syncs flat-file snippets in <code className="font-mono">wp-content/blockcraft-snippets/</code>.</li>
              <li><strong>Backup, Quarantine Recovery &amp; Reset:</strong> Download or import full JSON backups, restore fatal-error quarantined snippets with one click, or reset to bundled plugin defaults safely.</li>
            </ul>
          </section>

          <section className="space-y-1.5 border-t border-slate-200 pt-5 text-xs text-slate-500">
            <div className="font-semibold text-slate-900">Release Information &amp; Changelog</div>
            <div>BlockCraft Pro Studio v{config.studioVersion} · WordPress Plugin v{config.pluginVersion}</div>
            <div>Verified compatibility: WordPress {config.wpRequiresAtLeast}–{config.wpTestedUpTo} (&ldquo;Vince&rdquo;) · PHP {config.phpRequires}+ · Block API v3</div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-slate-500">
              <li><strong>v1.3.0:</strong> Removed all pre-seeded sample items across every module so exported plugins start completely clean (all 10 Core &amp; Pro blocks enabled, all WordPress blocks/embeds/patterns untouched). Added an optional <em>Load Sample Kit</em> preview toggle in Studio, zero-item empty states across Studio &amp; WP Admin, and automatic orphaned custom-block asset cleanup.</li>
              <li><strong>v1.2.2:</strong> Disabled the starter Release Notes demo modal by default and added <code className="font-mono">sessionStorage</code> dismissal memory for automatic (delay, scroll, exit-intent) overlays.</li>
              <li><strong>v1.2.1:</strong> Fixed a PCRE regex delimiter conflict in <code className="font-mono">GlobalStyles::sanitize_css_selector()</code> that caused a <code className="font-mono">preg_replace()</code> warning during CSS compilation.</li>
              <li><strong>v1.2.0:</strong> Added complete native WordPress Admin dashboard with WP submenu shortcuts, instant REST API saving (Ctrl/Cmd+S), auto-compiled Global Styles CSS &amp; Custom Block scoped assets, live flat-file snippet syncing, JSON backup/import, quarantine recovery, and Reset to Defaults.</li>
              <li><strong>v1.1.1:</strong> Fixed PHP regex quote escaping in DynamicTags and HandlebarsEngine that caused a fatal parse error on WordPress plugin activation, and hardened hook/shortcode type handling for broader PHP host compatibility.</li>
              <li><strong>v1.1.0:</strong> Added universal lightweight Block Animations engine (15 entrance keyframes, IntersectionObserver scroll trigger, inline Count-Up &amp; Typing effects, automatic prefers-reduced-motion guard) and interactive Studio Animations preview tab.</li>
              <li><strong>v1.0.0:</strong> Initial unified release combining GenerateBlocks Pro (no contact forms), Block Manager, Lazy Blocks Pro, and FluentSnippets flat-file code engine.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
