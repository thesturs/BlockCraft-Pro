import { StudioConfig } from '../types/plugin';
import {
  ESSENTIAL_BLOCKS_INTERACTIVE_SLUGS,
  ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS,
} from '../data/essentialBlocks';
import { GUTENKIT_BLOCKS } from '../data/gutenkitBlocks';
import { OTTER_PRO_BLOCKS } from '../data/otterProBlocks';
import {
  BLOCK_SCHEMAS,
  BREAKOUT_ELIGIBLE_SHORT_SLUGS,
  getBlockAttributesForJson,
  getBlockSupportsForJson,
  getResolvedBlockEditorMode,
} from '../data/blockSchemas';
import {
  generateEssentialBlocksInspectorCss,
  generateEssentialBlocksInspectorJs,
} from './pluginEssentialBlocksInspector';
import {
  generateEssentialBlocksFrontendCss,
  generateEssentialBlocksFrontendJs,
} from './pluginEssentialBlocksTemplates';
import { generateNativeCanvasRuntimeJs } from './pluginNativeEditorRenderers';
import {
  compileGlobalStylesCss,
  generateBlockManagerPhp,
  generateCategoryRegistryPhp,
  generateConditionsPhp,
  generateCoreBlocksPhp,
  generateCustomBlockBuilderPhp,
  generateDynamicTagsPhp,
  generateFieldGroupsPhp,
  generateGlobalStylesPhp,
  generateHandlebarsEnginePhp,
  generateMainPluginPhp,
  generateOverlaysPhp,
  generatePluginOrchestratorPhp,
} from './pluginPhpTemplates';
import {
  generateAdminCss,
  generateAdminJs,
  generateAdminPagePhp,
} from './pluginAdminTemplates';
import {
  GUTENKIT_INTERACTIVE_SLUGS,
  generateGutenKitFrontendCss,
  generateGutenKitFrontendJs,
} from './pluginGutenKitTemplates';
import {
  OTTER_INTERACTIVE_SLUGS,
  generateOtterProFrontendCss,
  generateOtterProFrontendJs,
} from './pluginOtterProTemplates';
import { generateUpdaterPhp } from './pluginUpdaterTemplates';
import { generateCompanionHubPhp } from './pluginCompanionHubTemplates';
import {
  generateFlatSnippetFile,
  generateSnippetIndexPhp,
  generateSnippetManagerPhp,
  generateStandaloneMuPluginPhp,
} from './pluginProEngines';
import {
  generateAnimationsCss,
  generateAnimationsJs,
  generateAnimationsPhp,
} from './pluginAnimationsTemplates';
import {
  generateMegaMenuCss,
  generateMegaMenuJs,
  generateMegaMenuPhp,
} from './pluginMegaMenuTemplates';
import { generatePerformancePhp } from './pluginPerformanceTemplates';
import { minifyCss, minifyJs } from '../utils/minify';

export interface GeneratedPluginFile {
  path: string;
  category:
    | 'Core PHP'
    | 'Blocks (API v3)'
    | 'Frontend & Editor Assets'
    | 'Flat-File Snippets & MU'
    | 'Theme Starters & Config';
  language: 'php' | 'json' | 'js' | 'css' | 'txt';
  content: string;
  sizeBytes: number;
}

const ESSENTIAL_NEW_SHORT_SLUGS = new Set(ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS);
const GUTENKIT_SHORT_SLUGS = new Set(
  GUTENKIT_BLOCKS.map((b) => (b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug))
);
const OTTER_SHORT_SLUGS = new Set(
  OTTER_PRO_BLOCKS.map((b) => (b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug))
);

function phpExportValue(val: unknown, indent = 0): string {
  const pad = '\t'.repeat(indent);
  const nextPad = '\t'.repeat(indent + 1);
  if (val === null || val === undefined) return 'null';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  if (typeof val === 'string') {
    return `'${val.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return 'array()';
    const allPrimitives = val.every((x) => x === null || typeof x !== 'object');
    if (allPrimitives) {
      return `array(${val.map((item) => phpExportValue(item)).join(',')})`;
    }
    const items = val.map((item) => `${nextPad}${phpExportValue(item, indent + 1)},`).join('\n');
    return `array(\n${items}\n${pad})`;
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return 'array()';
    const allLeaf = entries.every(([, v]) => v === null || typeof v !== 'object' || (Array.isArray(v) && v.length === 0) || (!Array.isArray(v) && Object.keys(v as object).length === 0));
    if (allLeaf && indent >= 2) {
      return `array(${entries.map(([k, v]) => `${phpExportValue(k)}=>${phpExportValue(v)}`).join(',')})`;
    }
    const items = entries
      .map(([k, v]) => `${nextPad}${phpExportValue(k)} => ${phpExportValue(v, indent + 1)},`)
      .join('\n');
    return `array(\n${items}\n${pad})`;
  }
  return 'null';
}

function generateBlocksManifestPhp(manifest: Record<string, Record<string, unknown>>): string {
  return `<?php
/**
 * Compiled WordPress 6.7+/7.2 Block Metadata Collection Manifest.
 * Eliminates 73 per-request block.json disk reads via wp_register_block_metadata_collection().
 */
defined( 'ABSPATH' ) || exit;

return ${phpExportValue(manifest, 0)};
`;
}

function generateThemeShieldCss(config: StudioConfig): string {
  const slug = config.pluginSlug.replace(/[^a-z0-9-_]/gi, '') || 'blockcraft';
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Universal Theme & Master-Theme Compatibility Shield
 * Hardened for Block/FSE (TT4, TT5, Ollie, Frost), Master Classic (Astra, Kadence, GeneratePress, Blocksy),
 * Classic/WooCommerce (OceanWP, Storefront, Avada), and Page Builders (Elementor, Divi, Bricks).
 */

/* 1. theme.json & Master Theme Token Bridge (opt-in via body.bc-theme-json-bridge) */
body.bc-theme-json-bridge .bc-compat-root,
body.bc-theme-json-bridge [class*="wp-block-${slug}-"],
body.bc-theme-json-bridge [class*="wp-block-blockcraft-"] {
  --bc-accent: var(--wp--preset--color--primary, var(--ast-global-color-0, var(--global-palette1, var(--theme-palette-color-1, var(--e-global-color-primary, #2563eb)))));
  --bc-surface: var(--wp--preset--color--base, var(--global-palette9, var(--theme-palette-color-8, #ffffff)));
  --bc-text: var(--wp--preset--color--contrast, var(--global-palette3, var(--theme-palette-color-3, #0f172a)));
  --bc-theme-font: var(--wp--preset--font-family--body, inherit);
  --bc-theme-content-size: var(--wp--style--global--content-size, 840px);
  --bc-theme-wide-size: var(--wp--style--global--wide-size, 1240px);
}

/* 2. Universal Box-Sizing & Flex/Grid Child Overflow Safety */
:where(.bc-compat-root, [class*="wp-block-${slug}-"], [class*="wp-block-blockcraft-"]),
:where(.bc-compat-root, [class*="wp-block-${slug}-"], [class*="wp-block-blockcraft-"]) *,
:where(.bc-compat-root, [class*="wp-block-${slug}-"], [class*="wp-block-blockcraft-"]) *::before,
:where(.bc-compat-root, [class*="wp-block-${slug}-"], [class*="wp-block-blockcraft-"]) *::after {
  box-sizing: border-box;
}

:where(.bc-compat-root, [class*="wp-block-${slug}-"], [class*="wp-block-blockcraft-"]) {
  max-width: 100%;
  min-width: 0;
}

:where(.bc-compat-root[id], [class*="wp-block-${slug}-"][id], [class*="wp-block-blockcraft-"][id]) {
  scroll-margin-top: var(--bc-sticky-offset, calc(var(--wp-admin--admin-bar--height, 0px) + 24px));
}

:where(.bc-eb-row, .bc-eb-flex, .bc-element, .bc-post-grid, .bc-gallery, .bc-grid, .bc-compat-root.is-layout-flex, .bc-compat-root.is-layout-grid) > * {
  min-width: 0;
  max-width: 100%;
}

/* 3. Scoped Defensive Shield Against Aggressive Master/Classic/Builder Theme Resets */
.bc-compat-root :where(img, svg, video, iframe) {
  max-width: 100%;
}
.bc-compat-root :where(img) {
  height: auto;
  box-shadow: none;
}
.bc-compat-root :where(figure) {
  margin: 0;
}
.bc-compat-root :where(p, h1, h2, h3, h4, h5, h6):last-child {
  margin-block-end: 0;
}

/* Shield interactive buttons & chrome from Astra/Divi/Avada/Storefront/OceanWP global button rules */
.bc-compat-root :is(
  .bc-tabs__trigger,
  .bc-accordion__trigger,
  .bc-carousel__btn,
  .bc-overlay-close,
  .bc-oc-close,
  .bc-im-close,
  .bc-eb-pslider__nav,
  .bc-eb-slider__nav,
  .bc-eb-toc__toggle,
  .bc-eb-notice__close,
  .bc-hotspot__dot
) {
  box-shadow: none;
  text-transform: none;
  letter-spacing: normal;
  background-image: none;
  font-family: inherit;
  line-height: 1.25;
  text-decoration: none;
  margin: 0;
}

/* Shield UI lists from theme .entry-content ul/li bullets and left margins */
.bc-compat-root :is(.bc-tabs__list, .bc-eb-toc__list, .bc-icon-list, .bc-price__list, .bc-social, .bc-mm__list) {
  list-style: none;
  margin-block: 0;
  padding-inline-start: 0;
}
.bc-compat-root :is(.bc-tabs__list, .bc-eb-toc__list, .bc-icon-list, .bc-price__list, .bc-social, .bc-mm__list) > li {
  list-style: none;
  margin-inline: 0;
}
.bc-compat-root :is(.bc-tabs__list, .bc-eb-toc__list, .bc-icon-list, .bc-price__list, .bc-social, .bc-mm__list) > li::before {
  content: none;
}

/* Shield pricing & comparison tables from Storefront/Avada/Divi table striping */
.bc-compat-root :is(.bc-table, .bc-rc-table, .bc-wc-cmp) table {
  border-collapse: collapse;
  width: 100%;
  margin: 0;
  background: transparent;
}
.bc-compat-root :is(.bc-table, .bc-rc-table, .bc-wc-cmp) :where(th, td) {
  background: transparent;
  vertical-align: middle;
}

/* Shield block buttons from theme underline bleed */
.bc-compat-root :is(a.bc-gk-btn, a.bc-btn-primary, a.bc-eb-cta__btn, a.bc-eb-promo, a.bc-price__cta) {
  text-decoration: none;
}

/* Strict Isolation Escalation Mode (when enabled in Settings -> Theme Compatibility) */
body.bc-theme-compat-strict .bc-compat-root {
  font-family: var(--bc-theme-font, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
  line-height: 1.55;
  text-align: start;
}
body.bc-theme-compat-strict .bc-compat-root :where(h1, h2, h3, h4, h5, h6) {
  margin-block-start: 0;
  line-height: 1.25;
  letter-spacing: -0.015em;
}
body.bc-theme-compat-strict .bc-compat-root :where(p) {
  margin-block-start: 0;
}
body.bc-theme-compat-strict .bc-compat-root :where(a) {
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
}

/* 4. wpautop & Classic/Builder Stray Empty Markup Guard */
body.bc-wpautop-guard .bc-compat-root > p:empty,
body.bc-wpautop-guard :is(.bc-eb-row, .bc-eb-flex, .bc-tabs__list, .bc-carousel__track, .bc-gallery, .bc-dual-btn) > p:empty,
body.bc-wpautop-guard :is(.bc-eb-row, .bc-eb-flex, .bc-tabs__list, .bc-carousel__track, .bc-gallery, .bc-dual-btn) > br {
  display: none;
}

/* 5. Theme-Native alignwide, alignfull, Scrollbar-Safe Breakout & Sticky Compatibility */
body.bc-theme-align-compat .is-layout-constrained > .bc-compat-root.alignwide {
  max-width: var(--wp--style--global--wide-size, 1240px);
  width: 100%;
  margin-inline: auto;
}
body.bc-theme-align-compat .is-layout-constrained > .bc-compat-root.alignfull {
  max-width: none;
  width: 100%;
}

/* Master/Classic/WooCommerce/Builder themes without FSE .is-layout-constrained */
body.bc-theme-align-compat :is(
  .ast-container,
  .entry-content-wrap,
  .inside-article,
  .ct-container,
  .oceanwp-row,
  .col-full,
  .fusion-row,
  .et_pb_row,
  .e-con,
  .brxe-container
) > .bc-compat-root.alignwide {
  width: 100%;
  max-width: min(var(--bc-theme-wide-size, 1240px), var(--bc-vw, 100%));
  margin-inline: auto;
}

/* Scrollbar-safe Full-Width Breakout using measured --bc-vw (never overflows Windows scrollbars) */
.bc-compat-root.is-bc-breakout-active {
  position: relative;
  left: var(--bc-bo-left, 0px);
  width: var(--bc-bo-width, var(--bc-vw, 100%));
  max-width: var(--bc-bo-width, var(--bc-vw, 100%));
  overflow-x: clip;
}
.bc-compat-root.is-bc-breakout-contained {
  left: auto;
  width: 100%;
  max-width: 100%;
}

/* 6. Body-Level Portal Container for Clip-Proof Modals, Off-Canvas Drawers, Lightboxes & Overlays */
#bc-portal-root {
  position: fixed;
  inset: 0;
  z-index: 99990;
  pointer-events: none;
}
#bc-portal-root > * {
  pointer-events: auto;
}
#bc-portal-root > [hidden] {
  display: none !important;
  pointer-events: none !important;
}
body.admin-bar #bc-portal-root .bc-oc-panel,
body.admin-bar #bc-portal-root .bc-overlay-backdrop[data-type="drawer"] .bc-overlay-panel {
  padding-top: calc(max(1.25rem, env(safe-area-inset-top, 0px)) + var(--wp-admin--admin-bar--height, 32px));
}
`;
}

function generateFrontendJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Vanilla Accessible & Theme-Resilient Frontend Runtime
 * Powers Body Portals, Duplicate-ID Safety, Scrollbar-Safe Geometry, Tabs, Accordions,
 * Carousels, Overlays, Full-Width Breakout, and Dynamic Re-Hydration for FSE/Synced Patterns/Builders.
 */
(function () {
  'use strict';

  var compat = window.BlockCraftCompat || {
    enableBodyPortals: true,
    dynamicRehydration: true,
    themeAwareAlignment: true,
    stickyOffsetMode: 'auto',
    stickyOffsetPx: 0
  };

  // Shared ref-counted body scroll lock across Overlays, Modals, Off-Canvas, Lightbox, and Mega Menu
  window.__bcLockScroll = window.__bcLockScroll || function (lock) {
    var count = parseInt(document.body.getAttribute('data-bc-scroll-locks') || '0', 10) || 0;
    if (lock) {
      count += 1;
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      document.body.style.overflow = 'hidden';
    } else {
      count = Math.max(0, count - 1);
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      if (count === 0) {
        document.body.style.overflow = '';
      }
    }
  };

  // Shared Body Portal Engine: teleports open Modals/Drawers/Lightboxes/Overlays out of transformed/clipped theme containers
  var portalOriginMap = typeof WeakMap === 'function' ? new WeakMap() : null;
  function getPortalRoot() {
    var root = document.getElementById('bc-portal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'bc-portal-root';
      document.body.appendChild(root);
    }
    return root;
  }
  window.__bcPortal = window.__bcPortal || {
    mount: function (el) {
      if (!el || compat.enableBodyPortals === false) return;
      var root = getPortalRoot();
      if (el.parentNode === root) return;
      if (portalOriginMap && el.parentNode && !portalOriginMap.has(el)) {
        var placeholder = document.createComment('bc-portal-origin');
        el.parentNode.insertBefore(placeholder, el);
        portalOriginMap.set(el, placeholder);
      }
      root.appendChild(el);
    },
    unmount: function (el) {
      if (!el || !portalOriginMap || !portalOriginMap.has(el)) return;
      var placeholder = portalOriginMap.get(el);
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.insertBefore(el, placeholder);
      }
    }
  };

  // Global Re-Hydration Registry for Tabs, Modals, Synced Patterns, AJAX, Elementor, Divi & Bricks
  window.__bcReinitHooks = window.__bcReinitHooks || [];
  window.BlockCraftReinit = function (scope) {
    var root = scope && scope.querySelectorAll ? scope : document;
    dedupeDuplicateIds(root);
    initTabs(root);
    initAccordions(root);
    initCarousels(root);
    initOverlays(root);
    syncViewportAndSticky();
    applyBreakoutAll();
    if (Array.isArray(window.__bcReinitHooks)) {
      window.__bcReinitHooks.forEach(function (fn) {
        try { if (typeof fn === 'function') fn(root); } catch (_e) {}
      });
    }
  };

  // Duplicate-ID Deduplicator for Repeated Synced Patterns / Query Loops / Builder Templates
  var uidCounter = 0;
  function dedupeDuplicateIds(scope) {
    var containers = scope.querySelectorAll ? scope.querySelectorAll('.bc-tabs, .bc-accordion, .bc-post-tab') : [];
    var seenIds = {};
    document.querySelectorAll('[id]').forEach(function (n) {
      seenIds[n.id] = (seenIds[n.id] || 0) + 1;
    });
    containers.forEach(function (box) {
      if (box.getAttribute('data-bc-ids-checked') === '1') return;
      box.setAttribute('data-bc-ids-checked', '1');
      var triggers = box.querySelectorAll('[aria-controls]');
      triggers.forEach(function (btn) {
        var cid = btn.getAttribute('aria-controls');
        if (!cid || (seenIds[cid] || 0) <= 1) return;
        var panel = box.querySelector('#' + (window.CSS && window.CSS.escape ? window.CSS.escape(cid) : cid));
        if (!panel) return;
        uidCounter += 1;
        var nextId = cid + '-i' + uidCounter;
        panel.id = nextId;
        btn.setAttribute('aria-controls', nextId);
        if (btn.id && (seenIds[btn.id] || 0) > 1) {
          var nextBtnId = btn.id + '-i' + uidCounter;
          btn.id = nextBtnId;
          panel.setAttribute('aria-labelledby', nextBtnId);
        }
      });
    });
  }

  // Scrollbar-safe viewport width (--bc-vw) & Auto Sticky Header + WP Admin Bar Offset (--bc-sticky-offset)
  function syncViewportAndSticky() {
    var vw = document.documentElement.clientWidth || window.innerWidth || 0;
    if (vw > 0) {
      document.documentElement.style.setProperty('--bc-vw', vw + 'px');
    }
    var adminBar = document.getElementById('wpadminbar');
    var adminH = adminBar ? Math.round(adminBar.getBoundingClientRect().height) : 0;
    var headerH = 0;
    if (compat.stickyOffsetMode === 'custom') {
      headerH = Math.max(0, Math.min(200, parseInt(compat.stickyOffsetPx, 10) || 0));
    } else {
      var headerCandidates = document.querySelectorAll('header, .site-header, .ast-above-header, #masthead, .et-l--header, .elementor-location-header, .brxe-section[data-sticky], .bc-mm.is-sticky');
      headerCandidates.forEach(function (hdr) {
        var cs = window.getComputedStyle(hdr);
        if (cs.position === 'fixed' || cs.position === 'sticky') {
          var r = hdr.getBoundingClientRect();
          if (r.height > 20 && r.height < 180 && r.top <= adminH + 10) {
            headerH = Math.max(headerH, Math.round(r.height));
          }
        }
      });
    }
    document.documentElement.style.setProperty('--bc-sticky-offset', (adminH + headerH + 16) + 'px');
  }

  function triggerRevealSync(target) {
    window.requestAnimationFrame(function () {
      applyBreakoutAll();
      if (target && typeof window.BlockCraftReinit === 'function') {
        window.BlockCraftReinit(target);
      }
      try { window.dispatchEvent(new Event('resize')); } catch (_e) {}
    });
  }

  function initTabs(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    rootScope.querySelectorAll('.bc-tabs').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var triggers = Array.from(root.querySelectorAll('[role="tab"]'));
      var panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));
      triggers.forEach(function (btn, index) {
        btn.addEventListener('click', function () { activate(index); });
        btn.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            var next = (index + 1) % triggers.length;
            activate(next);
            triggers[next].focus();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            var prev = (index - 1 + triggers.length) % triggers.length;
            activate(prev);
            triggers[prev].focus();
          }
        });
      });
      function activate(activeIdx) {
        var revealed = null;
        triggers.forEach(function (t, i) {
          t.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
          t.tabIndex = i === activeIdx ? 0 : -1;
        });
        panels.forEach(function (p, i) {
          p.hidden = i !== activeIdx;
          if (i === activeIdx) revealed = p;
        });
        if (revealed) triggerRevealSync(revealed);
      }
    });
  }

  function syncAccordionGlyph(btn, isOpen) {
    var glyph = btn.querySelector('[aria-hidden="true"]');
    if (glyph && (glyph.textContent === '+' || glyph.textContent === '−' || glyph.textContent === '-')) {
      glyph.textContent = isOpen ? '−' : '+';
    }
  }

  function initAccordions(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    rootScope.querySelectorAll('.bc-accordion').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var allowMultiple = root.getAttribute('data-allow-multiple') === 'true';
      var triggers = Array.from(root.querySelectorAll('.bc-accordion__trigger'));
      triggers.forEach(function (btn) {
        syncAccordionGlyph(btn, btn.getAttribute('aria-expanded') === 'true');
        btn.addEventListener('click', function () {
          var expanded = btn.getAttribute('aria-expanded') === 'true';
          var panelId = btn.getAttribute('aria-controls');
          var panel = panelId ? document.getElementById(panelId) : null;
          if (!allowMultiple) {
            triggers.forEach(function (other) {
              if (other !== btn) {
                other.setAttribute('aria-expanded', 'false');
                syncAccordionGlyph(other, false);
                var otherId = other.getAttribute('aria-controls');
                var otherPanel = otherId ? document.getElementById(otherId) : null;
                if (otherPanel) otherPanel.hidden = true;
              }
            });
          }
          var nextOpen = !expanded;
          btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          syncAccordionGlyph(btn, nextOpen);
          if (panel) {
            panel.hidden = !nextOpen;
            if (nextOpen) triggerRevealSync(panel);
          }
        });
      });
    });
  }

  function initCarousels(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    rootScope.querySelectorAll('.bc-carousel').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var track = root.querySelector('.bc-carousel__track');
      var prev = root.querySelector('[data-bc-carousel-prev]');
      var next = root.querySelector('[data-bc-carousel-next]');
      if (!track) return;
      var step = function () { return Math.max(260, track.clientWidth * 0.8); };
      if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    });
  }

  function initOverlays(scope) {
    var rootScope = scope && scope.querySelectorAll ? scope : document;
    Array.from(rootScope.querySelectorAll('[data-bc-overlay-panel]')).forEach(function (backdrop) {
      if (backdrop.getAttribute('data-bc-hydrated') === '1') return;
      backdrop.setAttribute('data-bc-hydrated', '1');
      var slug = backdrop.getAttribute('data-bc-overlay-panel') || 'overlay';
      var trigger = backdrop.getAttribute('data-trigger');
      var triggerValue = backdrop.getAttribute('data-trigger-value') || '';
      var closeOnBackdrop = backdrop.getAttribute('data-close-backdrop') === 'true';
      var closeBtn = backdrop.querySelector('.bc-overlay-close');
      var isAutoTrigger = trigger === 'delay' || trigger === 'scroll' || trigger === 'exit_intent';
      var storageKey = 'bc_overlay_dismissed_' + slug;
      var lastFocused = null;

      function wasDismissed() {
        try {
          return window.sessionStorage.getItem(storageKey) === '1';
        } catch (_e) {
          return false;
        }
      }
      function markDismissed() {
        if (!isAutoTrigger) return;
        try {
          window.sessionStorage.setItem(storageKey, '1');
        } catch (_e) {}
      }

      function openOverlay() {
        if (isAutoTrigger && wasDismissed()) return;
        if (backdrop.getAttribute('data-open') === 'true') return;
        lastFocused = document.activeElement;
        if (window.__bcPortal) window.__bcPortal.mount(backdrop);
        backdrop.setAttribute('data-open', 'true');
        window.__bcLockScroll(true);
        triggerRevealSync(backdrop);
        if (closeBtn) closeBtn.focus();
      }
      function closeOverlay() {
        if (backdrop.getAttribute('data-open') !== 'true') return;
        backdrop.setAttribute('data-open', 'false');
        if (window.__bcPortal) window.__bcPortal.unmount(backdrop);
        window.__bcLockScroll(false);
        markDismissed();
        if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
      }

      if (closeBtn) closeBtn.addEventListener('click', closeOverlay);
      if (closeOnBackdrop) {
        backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeOverlay(); });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && backdrop.getAttribute('data-open') === 'true') closeOverlay();
      });

      if (trigger === 'click' && triggerValue) {
        try {
          document.querySelectorAll(triggerValue).forEach(function (el) {
            el.addEventListener('click', function (e) { e.preventDefault(); openOverlay(); });
          });
        } catch (_e) {}
      } else if (trigger === 'hover' && triggerValue) {
        try {
          document.querySelectorAll(triggerValue).forEach(function (el) {
            el.addEventListener('mouseenter', openOverlay);
          });
        } catch (_e) {}
      } else if (trigger === 'delay') {
        if (!wasDismissed()) {
          window.setTimeout(openOverlay, Math.max(1000, parseInt(triggerValue, 10) || 10000));
        }
      } else if (trigger === 'scroll') {
        var pct = Math.min(95, Math.max(10, parseInt(triggerValue, 10) || 50));
        var fired = false;
        var scrollRaf = 0;
        var onScrollCheck = function () {
          if (fired || wasDismissed()) {
            window.removeEventListener('scroll', onScrollCheck);
            return;
          }
          if (scrollRaf) return;
          scrollRaf = window.requestAnimationFrame(function () {
            scrollRaf = 0;
            var scrolled = (window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight)) * 100;
            if (scrolled >= pct) {
              fired = true;
              window.removeEventListener('scroll', onScrollCheck);
              openOverlay();
            }
          });
        };
        window.addEventListener('scroll', onScrollCheck, { passive: true });
      } else if (trigger === 'exit_intent') {
        var exitFired = false;
        document.addEventListener('mouseleave', function (e) {
          if (!exitFired && !wasDismissed() && e.clientY <= 0) { exitFired = true; openOverlay(); }
        });
      }
    });
  }

  function shouldSmartStayInside(el, vw) {
    var node = el.parentElement;
    while (node && node !== document.body && node !== document.documentElement) {
      var tag = (node.tagName || '').toLowerCase();
      var cls = typeof node.className === 'string' ? node.className.toLowerCase() : '';
      var role = (node.getAttribute('role') || '').toLowerCase();
      if (tag === 'aside' || role === 'complementary') return true;
      if (cls.indexOf('wp-block-column') !== -1 || cls.indexOf('sidebar') !== -1 || cls.indexOf('widget-area') !== -1) return true;
      var cs = window.getComputedStyle(node);
      var ox = cs.overflowX || cs.overflow || '';
      if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') return true;
      var contain = cs.contain || '';
      if (contain.indexOf('layout') !== -1 || contain.indexOf('paint') !== -1 || contain.indexOf('strict') !== -1) return true;
      if (cs.display === 'grid' || cs.display === 'inline-grid') {
        var cols = (cs.gridTemplateColumns || '').trim().split(new RegExp('\\\\s+')).filter(Boolean);
        if (cols.length > 1) return true;
      }
      if (cs.display === 'flex' || cs.display === 'inline-flex') {
        var dir = cs.flexDirection || 'row';
        if ((dir === 'row' || dir === 'row-reverse') && node.children.length > 1) return true;
      }
      var rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.width < vw * 0.72 && node.parentElement) {
        var pRect = node.parentElement.getBoundingClientRect();
        if (pRect && pRect.width > rect.width * 1.18) {
          var leftGap = rect.left - pRect.left;
          var rightGap = pRect.right - rect.right;
          if (Math.abs(leftGap - rightGap) > 24) return true;
        }
      }
      node = node.parentElement;
    }
    return false;
  }

  function applyBreakoutAll() {
    var vw = document.documentElement.clientWidth || window.innerWidth || 0;
    if (vw <= 0) return;
    var items = document.querySelectorAll('[data-bc-breakout="smart"], [data-bc-breakout="force"]');
    items.forEach(function (el) {
      var mode = el.getAttribute('data-bc-breakout');
      var parent = el.parentElement;
      if (!parent) return;
      if (el.offsetParent === null) return;
      if (mode === 'smart' && shouldSmartStayInside(el, vw)) {
        el.classList.remove('is-bc-breakout-active');
        el.classList.add('is-bc-breakout-contained');
        el.style.removeProperty('--bc-bo-left');
        el.style.removeProperty('--bc-bo-width');
        return;
      }
      var pRect = parent.getBoundingClientRect();
      var pcs = window.getComputedStyle(parent);
      var contentLeft = pRect.left + (parseFloat(pcs.borderLeftWidth) || 0) + (parseFloat(pcs.paddingLeft) || 0);
      var offsetPx = -Math.round(contentLeft * 100) / 100;
      el.style.setProperty('--bc-bo-left', offsetPx + 'px');
      el.style.setProperty('--bc-bo-width', vw + 'px');
      el.classList.remove('is-bc-breakout-contained');
      el.classList.add('is-bc-breakout-active');
    });
  }

  var geometryBound = false;
  function initGeometryWatchers() {
    if (geometryBound) return;
    geometryBound = true;
    var rafId = 0;
    function schedule() {
      if (rafId) return;
      rafId = window.requestAnimationFrame(function () {
        rafId = 0;
        syncViewportAndSticky();
        applyBreakoutAll();
      });
    }
    syncViewportAndSticky();
    applyBreakoutAll();
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });
    window.addEventListener('load', schedule, { passive: true });
    if (typeof window.ResizeObserver === 'function') {
      try {
        var ro = new window.ResizeObserver(schedule);
        ro.observe(document.documentElement);
      } catch (_e) {}
    }
  }

  var observerBound = false;
  function initDynamicRehydration() {
    if (observerBound || compat.dynamicRehydration === false) return;
    observerBound = true;
    var timer = 0;
    function scheduleReinit() {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        timer = 0;
        window.BlockCraftReinit(document);
      }, 120);
    }
    if (typeof window.MutationObserver === 'function' && document.body) {
      try {
        var mo = new window.MutationObserver(function (mutations) {
          for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.target && m.target.id === 'bc-portal-root') continue;
            if (m.addedNodes && m.addedNodes.length > 0) {
              for (var j = 0; j < m.addedNodes.length; j++) {
                var n = m.addedNodes[j];
                if (n && n.nodeType === 1 && n.id !== 'bc-portal-root') {
                  scheduleReinit();
                  return;
                }
              }
            }
          }
        });
        mo.observe(document.body, { childList: true, subtree: true });
      } catch (_e) {}
    }
    document.addEventListener('bc:reinit', function (e) {
      window.BlockCraftReinit((e && e.detail && e.detail.scope) || document);
    });
    if (window.jQuery) {
      try {
        window.jQuery(document).on('elementor/popup/show wc_fragments_refreshed updated_wc_div', scheduleReinit);
      } catch (_e) {}
    }
  }

  function bootCore() {
    dedupeDuplicateIds(document);
    initTabs(document);
    initAccordions(document);
    initCarousels(document);
    initOverlays(document);
    initGeometryWatchers();
    initDynamicRehydration();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootCore);
  } else {
    bootCore();
  }
})();
`;
}

function generateGutenKitModuleJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Extended Blocks Interactive Runtime (On-Demand Deferred)
 */
(function () {
  'use strict';
  window.__bcLockScroll = window.__bcLockScroll || function (lock) {
    var count = parseInt(document.body.getAttribute('data-bc-scroll-locks') || '0', 10) || 0;
    if (lock) {
      count += 1;
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      document.body.style.overflow = 'hidden';
    } else {
      count = Math.max(0, count - 1);
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      if (count === 0) document.body.style.overflow = '';
    }
  };
${generateGutenKitFrontendJs()}
  window.__bcReinitHooks = window.__bcReinitHooks || [];
  window.__bcReinitHooks.push(initGutenKitBlocks);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initGutenKitBlocks(document); });
  } else {
    initGutenKitBlocks(document);
  }
})();
`;
}

function generateOtterModuleJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Otter Pro Blocks Interactive Runtime (On-Demand Deferred)
 */
(function () {
  'use strict';
  window.__bcLockScroll = window.__bcLockScroll || function (lock) {
    var count = parseInt(document.body.getAttribute('data-bc-scroll-locks') || '0', 10) || 0;
    if (lock) {
      count += 1;
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      document.body.style.overflow = 'hidden';
    } else {
      count = Math.max(0, count - 1);
      document.body.setAttribute('data-bc-scroll-locks', String(count));
      if (count === 0) document.body.style.overflow = '';
    }
  };
${generateOtterProFrontendJs()}
  window.__bcReinitHooks = window.__bcReinitHooks || [];
  window.__bcReinitHooks.push(initOtterProBlocks);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initOtterProBlocks(document); });
  } else {
    initOtterProBlocks(document);
  }
})();
`;
}

function generateEditorCss(): string {
  return `/* BlockCraft Pro v3.0.0 — Essential Blocks 3-Tab Inspector & Native Visual Canvas Styles */
.bc-ed-notice{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border-radius:8px;border:1px dashed #cbd5e1;background:#f8fafc;color:#334155;font-size:13px;line-height:1.45;box-sizing:border-box}
.bc-ed-notice strong{color:#0f172a;font-size:13.5px}
.bc-ed-ssr-wrap{position:relative;min-height:28px;transition:opacity .15s ease}
.bc-ed-ssr-wrap[data-bc-preview="edit"] a[href]{pointer-events:none}
.bc-ed-ssr-wrap[data-bc-loading="true"]{opacity:.65}
.editor-styles-wrapper .has-text-align-left{text-align:left}
.editor-styles-wrapper .has-text-align-center{text-align:center}
.editor-styles-wrapper .has-text-align-right{text-align:right}
.editor-styles-wrapper .has-text-align-center.bc-dual-btn,.editor-styles-wrapper .has-text-align-center.bc-social-icons,.editor-styles-wrapper .has-text-align-center.bc-share,.editor-styles-wrapper .has-text-align-center.bc-header-info{justify-content:center}
.editor-styles-wrapper .has-text-align-right.bc-dual-btn,.editor-styles-wrapper .has-text-align-right.bc-social-icons,.editor-styles-wrapper .has-text-align-right.bc-share,.editor-styles-wrapper .has-text-align-right.bc-header-info{justify-content:flex-end}
.editor-styles-wrapper .bc-element{min-height:48px;box-sizing:border-box}
.editor-styles-wrapper .bc-element.is-empty-el{border:1px dashed #cbd5e1;padding:16px;border-radius:10px;background:#f8fafc}
.editor-styles-wrapper .bc-btt.is-floating{position:relative;right:auto;bottom:auto;inset:auto;opacity:1;pointer-events:auto;transform:none;display:inline-flex}
.bc-ed-drawer-frame,.bc-ed-modal-frame{margin-top:12px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;box-shadow:0 10px 28px rgba(15,23,42,.1);overflow:hidden}
.bc-ed-drawer-head,.bc-ed-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
.bc-ed-drawer-body,.bc-ed-modal-body{padding:16px;min-height:72px}
.bc-ed-repeater{display:flex;flex-direction:column;gap:8px;margin-bottom:16px}
.bc-ed-repeater-label{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;color:#1e293b;margin-bottom:4px;display:block}
.bc-ed-repeater-card{border:1px solid #e2e8f0;border-radius:8px;padding:10px;background:#f8fafc;display:flex;flex-direction:column;gap:6px}
.bc-ed-repeater-head{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;font-weight:600;color:#475569}
.bc-ed-repeater-acts{display:flex;gap:4px}
.bc-ed-media-preview{width:100%;max-height:110px;object-fit:cover;border-radius:6px;border:1px solid #e2e8f0;margin-bottom:6px;display:block}
.bc-ed-media-btns{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.bc-ed-inline-bar{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.bc-ed-inline-foot{margin-top:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.bc-ed-inline-note{margin-top:8px;padding-top:8px;border-top:1px solid #e2e8f0}
.bc-ed-inline-input{border:1px solid #cbd5e1;border-radius:6px;padding:4px 8px;font-size:12px;color:#0f172a;background:#fff;min-width:220px}
.bc-ed-inline-add{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;font-size:11.5px;font-weight:600;color:#1d4ed8;background:#eff6ff;border:1px solid #bfdbfe;border-radius:6px;cursor:pointer;line-height:1.4;transition:background-color .12s ease}
.bc-ed-inline-add:hover{background:#dbeafe}
.bc-ed-inline-rm{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:4px;border:1px solid transparent;background:transparent;color:#64748b;font-size:14px;line-height:1;cursor:pointer;padding:0;flex-shrink:0}
.bc-ed-inline-rm:hover{background:#fee2e2;color:#b91c1c;border-color:#fecaca}
.bc-ed-link-pop{padding:12px;min-width:260px;display:flex;flex-direction:column;gap:8px}
.bc-ed-link-pop__acts{display:flex;align-items:center;gap:8px}
.bc-ed-tab-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-bottom:2px solid transparent;cursor:pointer;font-weight:600;font-size:.9rem;color:#475569;transition:color .12s ease,border-color .12s ease}
.bc-ed-tab-btn.is-active{color:var(--bc-accent,#2563eb);border-bottom-color:var(--bc-accent,#2563eb)}
.bc-ed-acc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;cursor:default}
.bc-ed-acc-title{flex:1 1 auto;min-width:0}
.bc-ed-acc-acts{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
.bc-ed-acc-toggle{width:28px;height:28px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:16px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.bc-ed-tip-wrap{display:inline-flex;flex-direction:column;align-items:flex-start;gap:6px}
.bc-ed-tip-bubble{background:#0f172a;color:#fff;padding:6px 10px;border-radius:6px;font-size:12px;line-height:1.4;max-width:280px}
.bc-ed-flip-face{position:relative;min-height:180px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:8px;padding:24px;border-radius:12px;box-sizing:border-box}
.bc-ed-flip-face.bc-flip__front{background:#f8fafc;border:1px solid #e2e8f0;color:#0f172a}
.bc-ed-flip-face.bc-flip__back{background:var(--bc-accent,#2563eb);color:#fff}
.bc-ed-flip-switch{margin-top:8px;padding:4px 10px;border-radius:6px;border:1px solid rgba(15,23,42,.2);background:rgba(255,255,255,.92);color:#0f172a;font-size:11.5px;font-weight:600;cursor:pointer}
.bc-ed-media-float{position:absolute;top:8px;right:8px;display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.92);padding:3px 5px;border-radius:6px;border:1px solid #e2e8f0;z-index:3}
.bc-ed-hs-card{display:block!important;position:absolute;top:36px;left:50%;transform:translateX(-50%);min-width:190px;z-index:10}
.bc-ed-star-btn{background:transparent;border:0;padding:0 2px;font-size:18px;line-height:1;cursor:pointer;color:inherit}
.bc-ed-video-meta{position:absolute;bottom:10px;left:12px;right:12px;color:#fff;font-size:12px;font-weight:600;text-shadow:0 1px 3px rgba(0,0,0,.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bc-card.is-ed-active{outline:2px solid var(--bc-accent,#2563eb);outline-offset:2px}
${generateEssentialBlocksInspectorCss()}
`;
}

function generateEditorJs(config: StudioConfig): string {
  const categoryMap: Record<string, string> = {
    'core-layout': 'blockcraft-layout',
    'pro-interactive': 'blockcraft-interactive',
    'content-marketing': 'blockcraft-content',
    'dynamic-media': 'blockcraft-media',
  };

  const builtinBlockDefs = config.coreBlocks.map((b) => {
    const shortSlug = b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug;
    const schema = BLOCK_SCHEMAS[shortSlug];
    return {
      shortSlug,
      slug: `${config.pluginSlug}/${shortSlug}`,
      title: b.name,
      description: b.description,
      category: categoryMap[b.group] || 'blockcraft-layout',
      icon: schema?.icon || 'block-default',
      editorMode: getResolvedBlockEditorMode(shortSlug),
      interactive: Boolean(schema?.interactive),
      hasAccentColor: Boolean(schema?.hasAccentColor),
      supportsBreakout: BREAKOUT_ELIGIBLE_SHORT_SLUGS.has(shortSlug),
      supports: getBlockSupportsForJson(shortSlug),
      attributes: getBlockAttributesForJson(shortSlug),
      controls: schema?.controls || [],
    };
  });

  const serializedBlocks = JSON.stringify(builtinBlockDefs);

  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Live Gutenberg Editor Runtime (WordPress 6.6–${config.wpTestedUpTo}, Block API v3)
 * 1) Exact Per-Block Schema & Essential Blocks 3-Tab Inspector (General/Style/Advanced) for all 73 built-in blocks
 * 2) Instant Native Visual Canvas (58 blocks: InnerBlocks + RichText + interactive panels) & 15 Live WP/Woo Query blocks
 * 3) Desktop/Tablet/Mobile responsive styling, Normal/Hover states, Visual Style Presets & Responsive Visibility
 * 4) Block Manager, Lazy Blocks Pro Custom Blocks (with Live Preview), SEO Bridge,
 *    Universal Animations, Universal Visibility Conditions, and Responsive Mega Menu
 */
(function (wp) {
  'use strict';
  if (!wp || !wp.blocks || !wp.element || !wp.blockEditor) return;

  var data = window.BlockCraftEditorData || {};
  var el = wp.element.createElement;
  var Fragment = wp.element.Fragment;
  var useState = wp.element.useState;
  var useEffect = wp.element.useEffect;
  var useRef = wp.element.useRef;
  var registerBlockType = wp.blocks.registerBlockType;
  var unregisterBlockVariation = wp.blocks.unregisterBlockVariation;
  var InspectorControls = wp.blockEditor.InspectorControls;
  var BlockControls = wp.blockEditor.BlockControls;
  var RichText = wp.blockEditor.RichText;
  var InnerBlocks = wp.blockEditor.InnerBlocks;
  var MediaUpload = wp.blockEditor.MediaUpload;
  var MediaUploadCheck = wp.blockEditor.MediaUploadCheck;
  var useBlockProps = wp.blockEditor.useBlockProps;
  var PanelBody = wp.components.PanelBody;
  var TextControl = wp.components.TextControl;
  var TextareaControl = wp.components.TextareaControl;
  var ToggleControl = wp.components.ToggleControl;
  var SelectControl = wp.components.SelectControl;
  var RangeControl = wp.components.RangeControl;
  var Button = wp.components.Button;
  var ToolbarGroup = wp.components.ToolbarGroup;
  var ToolbarButton = wp.components.ToolbarButton;
  var ColorPalette = wp.components.ColorPalette;
  var Spinner = wp.components.Spinner;
  var ServerSideRender = (wp.serverSideRender && (wp.serverSideRender.default || wp.serverSideRender))
    || (wp.components && wp.components.ServerSideRender)
    || null;

  var ACCENT_PALETTE = [
    { name: 'Cobalt Blue', color: '#2563eb' },
    { name: 'Slate Dark', color: '#0f172a' },
    { name: 'Teal', color: '#0d9488' },
    { name: 'Violet', color: '#7c3aed' },
    { name: 'Amber Orange', color: '#ea580c' },
    { name: 'Emerald', color: '#16a34a' },
    { name: 'Crimson', color: '#dc2626' },
    { name: 'Cool Gray', color: '#475569' },
  ];

  var BUILTIN_BLOCK_DEFS = ${serializedBlocks};

  // ---------------------------------------------------------------------------
  // 1. Block Manager: Category Switcher Hook
  // ---------------------------------------------------------------------------
  var managedBlocks = (data.blockManager && data.blockManager.blocks) || [];
  var categoryOverrides = {};
  managedBlocks.forEach(function (item) {
    if (item.assignedCategory && item.assignedCategory !== item.originalCategory) {
      categoryOverrides[item.name] = item.assignedCategory;
    }
  });
  if (wp.hooks && Object.keys(categoryOverrides).length > 0) {
    wp.hooks.addFilter('blocks.registerBlockType', '${config.pluginSlug}/category-switcher', function (settings, name) {
      if (categoryOverrides[name]) {
        return Object.assign({}, settings, { category: categoryOverrides[name] });
      }
      return settings;
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Block Manager: Embed Variation Governance + Meta Box Conditional Logic
  // ---------------------------------------------------------------------------
  wp.domReady(function () {
    var embedVariations = (data.blockManager && data.blockManager.embedVariations) || [];
    embedVariations.forEach(function (variation) {
      if (variation.enabled === false) {
        unregisterBlockVariation('core/embed', variation.slug);
      }
    });

    document.querySelectorAll('.bc-meta-group').forEach(function (groupEl) {
      function syncGroup() {
        var values = {};
        groupEl.querySelectorAll('[data-bc-meta-input]').forEach(function (inp) {
          values[inp.getAttribute('data-bc-meta-input')] = inp.value;
        });
        groupEl.querySelectorAll('.bc-meta-field[data-logic]').forEach(function (row) {
          var raw = row.getAttribute('data-logic');
          if (!raw) return;
          try {
            var logic = JSON.parse(raw);
            row.style.display = evaluateFieldLogic(logic, values, '') ? 'block' : 'none';
          } catch (_e) {}
        });
      }
      groupEl.addEventListener('input', syncGroup);
      syncGroup();
    });

    // 3. Lazy Blocks Pro: Yoast SEO & Rank Math Content Analyzer Bridge
    if (window.YoastSEO && window.YoastSEO.app) {
      window.YoastSEO.app.registerPlugin('BlockCraftProSEO', { status: 'ready' });
      window.YoastSEO.app.registerModification('content', function (content) {
        return content + ' ' + collectSeoBlockText();
      }, 'BlockCraftProSEO', 10);
    }
    if (wp.hooks) {
      wp.hooks.addFilter('rank_math_content', '${config.pluginSlug}/seo-indexing', function (content) {
        return content + ' ' + collectSeoBlockText();
      });
    }
  });

  function collectSeoBlockText() {
    if (!wp.data || !wp.data.select('core/block-editor')) return '';
    var blocks = wp.data.select('core/block-editor').getBlocks() || [];
    var indexedSlugs = (data.customBlocks || []).filter(function (b) { return b.seoIndexing; }).map(function (b) {
      return (b.namespace || '${config.pluginSlug}') + '/' + b.slug;
    });
    return blocks
      .filter(function (b) { return indexedSlugs.indexOf(b.name) !== -1; })
      .map(function (b) { return Object.values(b.attributes || {}).filter(function (v) { return typeof v === 'string'; }).join(' '); })
      .join(' ');
  }

  function evaluateFieldLogic(logic, attrs, className) {
    if (!logic || !logic.enabled || !Array.isArray(logic.rules) || logic.rules.length === 0) return true;
    var matchAll = logic.match !== 'any';
    for (var i = 0; i < logic.rules.length; i++) {
      var rule = logic.rules[i];
      var actual = rule.targetControl === '$block_style' ? (className || '') : attrs[rule.targetControl];
      var actualStr = actual === undefined || actual === null ? '' : String(actual);
      var expected = String(rule.value || '');
      var passed = true;
      if (rule.operator === 'equals') passed = actualStr === expected;
      else if (rule.operator === 'not_equals') passed = actualStr !== expected;
      else if (rule.operator === 'contains') passed = actualStr.indexOf(expected) !== -1;
      else if (rule.operator === 'has_value') passed = actualStr.trim() !== '' && actualStr !== 'false';
      else if (rule.operator === 'gt') passed = Number(actualStr) > Number(expected);
      else if (rule.operator === 'lt') passed = Number(actualStr) < Number(expected);

      if (!matchAll && passed) return true;
      if (matchAll && !passed) return false;
    }
    return matchAll;
  }

  // ---------------------------------------------------------------------------
  // Shared Native WordPress Editor Components (Media, Repeater, Styles, SSR)
  // ---------------------------------------------------------------------------
  function BcMediaPicker(props) {
    var val = props.value || '';
    var onChange = props.onChange;
    var label = props.label || 'Image';

    var uploadBtn = MediaUpload && MediaUploadCheck
      ? el(MediaUploadCheck, null,
          el(MediaUpload, {
            onSelect: function (media) {
              if (media && media.url) onChange(media.url);
            },
            allowedTypes: ['image'],
            value: val,
            render: function (obj) {
              return el(Button, {
                variant: 'secondary',
                size: 'small',
                onClick: obj.open,
              }, val ? 'Replace Image' : 'Select from Media Library');
            },
          })
        )
      : null;

    return el('div', { style: { marginBottom: '16px' } },
      el('span', { className: 'bc-ed-repeater-label' }, label),
      val && el('img', { src: val, alt: '', className: 'bc-ed-media-preview' }),
      el('div', { className: 'bc-ed-media-btns' },
        uploadBtn,
        val && el(Button, {
          variant: 'tertiary',
          isDestructive: true,
          size: 'small',
          onClick: function () { onChange(''); },
        }, 'Remove')
      ),
      el(TextControl, {
        label: 'Image URL',
        value: val,
        placeholder: 'https://...',
        onChange: onChange,
      })
    );
  }

  function BcRepeaterControl(props) {
    var ctrl = props.control;
    var raw = String(props.value || '');
    var cols = Array.isArray(ctrl.columns) ? ctrl.columns : [{ key: '0', label: 'Item', type: 'text' }];
    var rows = raw.trim()
      ? raw.split(/\\r?\\n/).filter(function (line) { return line.trim() !== ''; })
      : [];

    function writeRows(nextRows) {
      props.onChange(nextRows.join('\\n'));
    }

    function updateCell(rIdx, cIdx, val) {
      var next = rows.slice();
      var parts = next[rIdx].split('|');
      while (parts.length < cols.length) parts.push('');
      parts[cIdx] = String(val || '').replace(/\\|/g, ' ').replace(/\\r?\\n/g, ' ');
      next[rIdx] = parts.join('|');
      writeRows(next);
    }

    function moveRow(rIdx, dir) {
      var target = rIdx + dir;
      if (target < 0 || target >= rows.length) return;
      var next = rows.slice();
      var tmp = next[rIdx];
      next[rIdx] = next[target];
      next[target] = tmp;
      writeRows(next);
    }

    function removeRow(rIdx) {
      writeRows(rows.filter(function (_r, i) { return i !== rIdx; }));
    }

    function addRow() {
      var def = ctrl.defaultRow || cols.map(function (c) { return c.placeholder || ''; }).join('|');
      writeRows(rows.concat([def]));
    }

    return el('div', { className: 'bc-ed-repeater' },
      el('span', { className: 'bc-ed-repeater-label' }, ctrl.label + ' (' + rows.length + ')'),
      rows.map(function (line, rIdx) {
        var parts = line.split('|');
        return el('div', { key: rIdx, className: 'bc-ed-repeater-card' },
          el('div', { className: 'bc-ed-repeater-head' },
            el('span', null, 'Item #' + (rIdx + 1)),
            el('div', { className: 'bc-ed-repeater-acts' },
              el(Button, { size: 'small', variant: 'tertiary', disabled: rIdx === 0, onClick: function () { moveRow(rIdx, -1); } }, '↑'),
              el(Button, { size: 'small', variant: 'tertiary', disabled: rIdx === rows.length - 1, onClick: function () { moveRow(rIdx, 1); } }, '↓'),
              el(Button, { size: 'small', variant: 'tertiary', isDestructive: true, onClick: function () { removeRow(rIdx); } }, '×')
            )
          ),
          cols.map(function (col, cIdx) {
            var cellVal = (parts[cIdx] || '').trim();
            if (col.type === 'media') {
              return el('div', { key: cIdx },
                el(TextControl, {
                  label: col.label,
                  value: cellVal,
                  placeholder: col.placeholder || 'https://...',
                  onChange: function (v) { updateCell(rIdx, cIdx, v); },
                }),
                MediaUpload && MediaUploadCheck && el(MediaUploadCheck, null,
                  el(MediaUpload, {
                    onSelect: function (media) { if (media && media.url) updateCell(rIdx, cIdx, media.url); },
                    allowedTypes: ['image'],
                    render: function (obj) {
                      return el(Button, { variant: 'secondary', size: 'small', onClick: obj.open, style: { marginTop: '-6px', marginBottom: '6px' } }, 'Media Library');
                    },
                  })
                )
              );
            }
            return el(TextControl, {
              key: cIdx,
              label: col.label,
              type: col.type === 'number' ? 'number' : 'text',
              value: cellVal,
              placeholder: col.placeholder || '',
              onChange: function (v) { updateCell(rIdx, cIdx, v); },
            });
          })
        );
      }),
      el(Button, { variant: 'secondary', size: 'small', onClick: addRow }, '+ ' + (ctrl.addLabel || 'Add Item'))
    );
  }

  function BcGlobalStyleControl(props) {
    var list = Array.isArray(data.globalStyles) ? data.globalStyles : [];
    var current = props.value || '';
    var options = [{ label: 'None (Default)', value: '' }].concat(
      list.map(function (gs) {
        return { label: (gs.name || gs.className) + ' (.' + gs.className + ')', value: gs.className };
      })
    );
    var isKnown = options.some(function (o) { return o.value === current; });
    if (current && !isKnown) {
      options.push({ label: 'Custom: .' + current, value: current });
    }
    return el(Fragment, null,
      list.length > 0 && el(SelectControl, {
        label: 'Global Style Class',
        value: current,
        options: options,
        onChange: props.onChange,
      }),
      el(TextControl, {
        label: list.length > 0 ? 'Or Custom Style Class' : 'Global Style Class',
        value: current,
        placeholder: 'e.g. bc-card-elevated',
        onChange: props.onChange,
      })
    );
  }

  function renderSchemaControl(ctrl, attrs, setAttrs) {
    var val = attrs[ctrl.attr];
    var onChange = function (nextVal) {
      var patch = {};
      patch[ctrl.attr] = nextVal;
      setAttrs(patch);
    };

    if (ctrl.type === 'textarea') {
      return el(TextareaControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        placeholder: ctrl.placeholder,
        value: val !== undefined && val !== null ? String(val) : '',
        onChange: onChange,
      });
    }
    if (ctrl.type === 'select') {
      return el(SelectControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        value: val !== undefined && val !== null ? String(val) : '',
        options: ctrl.options || [],
        onChange: onChange,
      });
    }
    if (ctrl.type === 'toggle') {
      return el(ToggleControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        checked: Boolean(val),
        onChange: function (v) { onChange(Boolean(v)); },
      });
    }
    if (ctrl.type === 'range' && RangeControl) {
      return el(RangeControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        min: ctrl.min !== undefined ? ctrl.min : 0,
        max: ctrl.max !== undefined ? ctrl.max : 100,
        step: ctrl.step !== undefined ? ctrl.step : 1,
        value: typeof val === 'number' ? val : Number(val || 0),
        onChange: function (v) { onChange(Number(v)); },
      });
    }
    if (ctrl.type === 'number') {
      return el(TextControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        type: 'number',
        min: ctrl.min,
        max: ctrl.max,
        step: ctrl.step || 'any',
        value: val !== undefined && val !== null ? String(val) : '0',
        onChange: function (v) {
          var n = parseFloat(v);
          onChange(isNaN(n) ? 0 : n);
        },
      });
    }
    if (ctrl.type === 'datetime') {
      return el(TextControl, {
        key: ctrl.attr,
        label: ctrl.label,
        help: ctrl.help,
        type: 'datetime-local',
        value: val || '',
        onChange: onChange,
      });
    }
    if (ctrl.type === 'media') {
      return el(BcMediaPicker, {
        key: ctrl.attr,
        label: ctrl.label,
        value: val || '',
        onChange: onChange,
      });
    }
    if (ctrl.type === 'repeater') {
      return el(BcRepeaterControl, {
        key: ctrl.attr,
        control: ctrl,
        value: val || '',
        onChange: onChange,
      });
    }
    if (ctrl.type === 'color' && ColorPalette) {
      return el('div', { key: ctrl.attr, style: { marginBottom: '16px' } },
        el('span', { className: 'bc-ed-repeater-label' }, ctrl.label),
        ctrl.help && el('p', { style: { fontSize: '12px', color: '#64748b', marginTop: 0 } }, ctrl.help),
        el(ColorPalette, {
          colors: ACCENT_PALETTE,
          value: val || undefined,
          clearable: true,
          onChange: function (c) { onChange(c || ''); },
        })
      );
    }
    return el(TextControl, {
      key: ctrl.attr,
      label: ctrl.label,
      help: ctrl.help,
      placeholder: ctrl.placeholder,
      type: ctrl.type === 'url' ? 'url' : 'text',
      value: val !== undefined && val !== null ? String(val) : '',
      onChange: onChange,
    });
  }

${generateEssentialBlocksInspectorJs()}

  // Scoped interactive hydrator for Gutenberg Live Preview mode (prevents page navigation)
  function hydrateEditorPreview(root) {
    if (!root) return;
    // Prevent links from navigating away inside editor
    root.querySelectorAll('a[href]').forEach(function (a) {
      if (a.getAttribute('data-bc-ed-nolink')) return;
      a.setAttribute('data-bc-ed-nolink', '1');
      a.addEventListener('click', function (e) { e.preventDefault(); });
    });
    // Tabs & Post Tabs
    root.querySelectorAll('.bc-tabs').forEach(function (wrap) {
      if (wrap.getAttribute('data-bc-ed-h')) return;
      wrap.setAttribute('data-bc-ed-h', '1');
      var tabs = wrap.querySelectorAll('[role="tab"]');
      tabs.forEach(function (btn) {
        btn.addEventListener('click', function () {
          tabs.forEach(function (t) {
            var active = t === btn;
            t.setAttribute('aria-selected', active ? 'true' : 'false');
            t.setAttribute('tabindex', active ? '0' : '-1');
            var p = wrap.querySelector('#' + t.getAttribute('aria-controls'));
            if (p) p.hidden = !active;
          });
        });
      });
    });
    // Accordion & FAQ
    root.querySelectorAll('.bc-accordion').forEach(function (acc) {
      if (acc.getAttribute('data-bc-ed-h')) return;
      acc.setAttribute('data-bc-ed-h', '1');
      var multi = acc.getAttribute('data-allow-multiple') === 'true';
      var triggers = acc.querySelectorAll('.bc-accordion__trigger');
      triggers.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var isOpen = btn.getAttribute('aria-expanded') === 'true';
          if (!multi) {
            triggers.forEach(function (t) {
              t.setAttribute('aria-expanded', 'false');
              var p = acc.querySelector('#' + t.getAttribute('aria-controls'));
              if (p) p.hidden = true;
            });
          }
          btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
          var panel = acc.querySelector('#' + btn.getAttribute('aria-controls'));
          if (panel) panel.hidden = isOpen;
        });
      });
    });
    // Carousel
    root.querySelectorAll('.bc-carousel').forEach(function (c) {
      if (c.getAttribute('data-bc-ed-h')) return;
      c.setAttribute('data-bc-ed-h', '1');
      var track = c.querySelector('.bc-carousel__track');
      var prev = c.querySelector('[data-bc-carousel-prev]');
      var next = c.querySelector('[data-bc-carousel-next]');
      if (track && prev) prev.addEventListener('click', function () { track.scrollBy({ left: -280, behavior: 'smooth' }); });
      if (track && next) next.addEventListener('click', function () { track.scrollBy({ left: 280, behavior: 'smooth' }); });
    });
    // Advanced Toggle
    root.querySelectorAll('[data-bc-toggle]').forEach(function (tg) {
      if (tg.getAttribute('data-bc-ed-h')) return;
      tg.setAttribute('data-bc-ed-h', '1');
      var btns = tg.querySelectorAll('[data-bc-toggle-btn]');
      var panes = tg.querySelectorAll('[data-bc-toggle-pane]');
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-bc-toggle-btn');
          btns.forEach(function (x) {
            var on = x.getAttribute('data-bc-toggle-btn') === k;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          panes.forEach(function (p) {
            p.hidden = p.getAttribute('data-bc-toggle-pane') !== k;
          });
        });
      });
    });
    // Image Accordion
    root.querySelectorAll('[data-bc-img-acc]').forEach(function (ia) {
      if (ia.getAttribute('data-bc-ed-h')) return;
      ia.setAttribute('data-bc-ed-h', '1');
      var items = ia.querySelectorAll('.bc-img-acc__item');
      items.forEach(function (it) {
        it.addEventListener('click', function () {
          items.forEach(function (x) {
            var on = x === it;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-expanded', on ? 'true' : 'false');
          });
        });
      });
    });
    // Image Comparison
    root.querySelectorAll('[data-bc-compare]').forEach(function (cmp) {
      if (cmp.getAttribute('data-bc-ed-h')) return;
      cmp.setAttribute('data-bc-ed-h', '1');
      var stage = cmp.querySelector('.bc-compare__stage');
      var range = cmp.querySelector('.bc-compare__range');
      if (stage && range) {
        range.addEventListener('input', function () {
          stage.style.setProperty('--bc-cmp', range.value + '%');
        });
      }
    });
    // Flip Box
    root.querySelectorAll('[data-bc-flip]').forEach(function (fb) {
      if (fb.getAttribute('data-bc-ed-h')) return;
      fb.setAttribute('data-bc-ed-h', '1');
      fb.addEventListener('click', function () {
        var on = fb.classList.toggle('is-flipped');
        fb.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
    // Hotspot
    root.querySelectorAll('[data-bc-hotspot]').forEach(function (hs) {
      if (hs.getAttribute('data-bc-ed-h')) return;
      hs.setAttribute('data-bc-ed-h', '1');
      var dots = hs.querySelectorAll('.bc-hotspot__dot');
      dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          var card = hs.querySelector('#' + dot.getAttribute('aria-controls'));
          var open = dot.getAttribute('aria-expanded') === 'true';
          dots.forEach(function (d) {
            d.setAttribute('aria-expanded', 'false');
            var c = hs.querySelector('#' + d.getAttribute('aria-controls'));
            if (c) c.hidden = true;
          });
          if (!open && card) {
            dot.setAttribute('aria-expanded', 'true');
            card.hidden = false;
          }
        });
      });
    });
    // Countdown initial tick
    root.querySelectorAll('[data-bc-countdown]').forEach(function (cd) {
      var target = Date.parse(cd.getAttribute('data-target') || '');
      if (isNaN(target)) return;
      var diff = Math.max(0, target - Date.now());
      var d = Math.floor(diff / 86400000);
      var h = Math.floor((diff % 86400000) / 3600000);
      var m = Math.floor((diff % 3600000) / 60000);
      var s = Math.floor((diff % 60000) / 1000);
      var set = function (k, v) {
        var n = cd.querySelector('[data-cd="' + k + '"]');
        if (n) n.textContent = String(v).padStart(2, '0');
      };
      set('d', d); set('h', h); set('m', m); set('s', s);
    });
    // Tooltip tap toggle
    root.querySelectorAll('[data-bc-tooltip]').forEach(function (tt) {
      if (tt.getAttribute('data-bc-ed-h')) return;
      tt.setAttribute('data-bc-ed-h', '1');
      tt.addEventListener('click', function () {
        var on = tt.classList.toggle('is-open');
        tt.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    });
    // Sortable table
    root.querySelectorAll('table[data-bc-sortable]').forEach(function (tbl) {
      if (tbl.getAttribute('data-bc-ed-h')) return;
      tbl.setAttribute('data-bc-ed-h', '1');
      tbl.querySelectorAll('.bc-table__sort').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var col = parseInt(btn.getAttribute('data-col') || '0', 10);
          var asc = btn.getAttribute('data-dir') !== 'asc';
          btn.setAttribute('data-dir', asc ? 'asc' : 'desc');
          var tbody = tbl.querySelector('tbody');
          if (!tbody) return;
          var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
          rows.sort(function (a, b) {
            var av = (a.children[col] ? a.children[col].textContent : '').trim();
            var bv = (b.children[col] ? b.children[col].textContent : '').trim();
            return asc ? av.localeCompare(bv, undefined, { numeric: true }) : bv.localeCompare(av, undefined, { numeric: true });
          });
          rows.forEach(function (r) { tbody.appendChild(r); });
        });
      });
    });
  }

  function BcLiveServerPreview(props) {
    var blockName = props.block;
    var rawAttrs = props.attributes || {};
    var interactive = Boolean(props.interactive);
    var _live = useState(false);
    var liveMode = _live[0];
    var setLiveMode = _live[1];

    var _deb = useState(rawAttrs);
    var debouncedAttrs = _deb[0];
    var setDebouncedAttrs = _deb[1];
    var wrapRef = useRef(null);

    useEffect(function () {
      var t = window.setTimeout(function () {
        setDebouncedAttrs(rawAttrs);
      }, 220);
      return function () { window.clearTimeout(t); };
    }, [JSON.stringify(rawAttrs)]);

    useEffect(function () {
      var node = wrapRef.current;
      if (!node) return;
      var run = function () {
        hydrateEditorPreview(node);
      };
      run();
      if (typeof window.MutationObserver !== 'undefined') {
        var mo = new window.MutationObserver(run);
        mo.observe(node, { childList: true, subtree: true });
        return function () { mo.disconnect(); };
      }
      return undefined;
    }, [liveMode, debouncedAttrs]);

    var toolbar = interactive && BlockControls && ToolbarGroup && ToolbarButton
      ? el(BlockControls, null,
          el(ToolbarGroup, null,
            el(ToolbarButton, {
              isPressed: !liveMode,
              onClick: function () { setLiveMode(false); },
            }, 'Edit'),
            el(ToolbarButton, {
              isPressed: liveMode,
              onClick: function () { setLiveMode(true); },
            }, 'Live Preview')
          )
        )
      : null;

    if (!ServerSideRender) {
      return el(Fragment, null,
        toolbar,
        el('div', { className: 'bc-ed-notice' },
          el('strong', null, props.title || blockName),
          el('span', null, 'ServerSideRender is unavailable in this editor context.')
        )
      );
    }

    return el(Fragment, null,
      toolbar,
      el('div', {
        ref: wrapRef,
        className: 'bc-ed-ssr-wrap',
        'data-bc-preview': liveMode ? 'live' : 'edit',
      },
        el(ServerSideRender, {
          block: blockName,
          attributes: debouncedAttrs,
          EmptyResponsePlaceholder: function () {
            return el('div', { className: 'bc-ed-notice' },
              el('strong', null, props.title || blockName),
              el('span', null, 'Configure options in the block Inspector to render live preview.')
            );
          },
          ErrorResponsePlaceholder: function () {
            return el('div', { className: 'bc-ed-notice' },
              el('strong', null, (props.title || blockName) + ' — Preview Unavailable'),
              el('span', null, 'Check block settings in the Inspector or save to refresh.')
            );
          },
          LoadingResponsePlaceholder: function () {
            return el('div', { className: 'bc-ed-notice' },
              Spinner ? el(Spinner, null) : null,
              el('span', null, 'Rendering live preview…')
            );
          },
        })
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 4. Custom Block Builder Pro Registration (with Live Preview Toggle)
  // ---------------------------------------------------------------------------
  var customBlocks = data.customBlocks || [];
  var conditions = [{ label: 'Always Visible', value: '' }].concat(
    (data.conditions || []).map(function (c) { return { label: c.name, value: c.id }; })
  );

  function renderControlField(ctrl, value, onChange) {
    if (ctrl.type === 'divider') return el('hr', { key: ctrl.id, style: { borderTop: '1px solid #e2e8f0', margin: '12px 0' } });
    if (ctrl.type === 'message') return el('p', { key: ctrl.id, style: { fontSize: '12px', color: '#64748b' } }, ctrl.help || ctrl.label);
    if (ctrl.type === 'image') {
      return el(BcMediaPicker, { key: ctrl.id, label: ctrl.label, value: value || '', onChange: onChange });
    }
    if (ctrl.type === 'textarea' || ctrl.type === 'code_editor' || ctrl.type === 'rich_text') {
      return el(TextareaControl, { key: ctrl.id, label: ctrl.label, help: ctrl.help, value: value || '', onChange: onChange });
    }
    if (ctrl.type === 'toggle' || ctrl.type === 'checkbox') {
      return el(ToggleControl, { key: ctrl.id, label: ctrl.label, help: ctrl.help, checked: Boolean(value), onChange: onChange });
    }
    if (ctrl.type === 'select' || ctrl.type === 'radio') {
      var opts = (ctrl.choices || '').split(',').map(function (s) {
        var trimmed = s.trim();
        return { label: trimmed, value: trimmed };
      });
      return el(SelectControl, { key: ctrl.id, label: ctrl.label, help: ctrl.help, value: value || '', options: opts, onChange: onChange });
    }
    return el(TextControl, {
      key: ctrl.id,
      label: ctrl.label + (ctrl.pickerSource ? ' (' + ctrl.pickerSource + ')' : ''),
      help: ctrl.help,
      type: ctrl.type === 'number' ? 'number' : 'text',
      value: value !== undefined && value !== null ? String(value) : '',
      onChange: onChange,
    });
  }

  customBlocks.forEach(function (def) {
    var ns = def.namespace || '${config.pluginSlug}';
    var fullSlug = ns + '/' + def.slug;
    registerBlockType(fullSlug, {
      apiVersion: 3,
      title: def.title,
      description: def.description,
      category: def.category || 'blockcraft-custom',
      icon: 'layout',
      parent: Array.isArray(def.allowedParentBlocks) && def.allowedParentBlocks.length ? def.allowedParentBlocks : undefined,
      usesContext: Array.isArray(def.usesContext) ? def.usesContext : [],
      edit: function (props) {
        var _mode = useState('edit');
        var viewMode = _mode[0];
        var setViewMode = _mode[1];
        var blockProps = useBlockProps({
          style: viewMode === 'preview' ? {} : { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', background: '#f8fafc' },
        });
        var controls = (def.controls || []).filter(function (c) {
          return evaluateFieldLogic(c.conditionalLogic, props.attributes, props.className);
        });
        var contentControls = controls.filter(function (c) { return c.placement === 'content' || c.placement === 'both'; });
        var inspectorControls = controls.filter(function (c) { return c.placement === 'inspector' || c.placement === 'both'; });

        return el(
          Fragment,
          null,
          BlockControls && ToolbarGroup && ToolbarButton && el(
            BlockControls,
            null,
            el(
              ToolbarGroup,
              null,
              el(ToolbarButton, { isPressed: viewMode === 'edit', onClick: function () { setViewMode('edit'); } }, 'Edit Fields'),
              el(ToolbarButton, { isPressed: viewMode === 'preview', onClick: function () { setViewMode('preview'); } }, 'Live Preview')
            )
          ),
          el(
            InspectorControls,
            null,
            el(
              PanelBody,
              { title: def.title + ' Settings', initialOpen: true },
              inspectorControls.map(function (ctrl) {
                return renderControlField(ctrl, props.attributes[ctrl.name], function (val) {
                  var update = {};
                  update[ctrl.name] = val;
                  props.setAttributes(update);
                });
              })
            )
          ),
          el(
            'div',
            blockProps,
            viewMode === 'preview'
              ? el(BcLiveServerPreview, { block: fullSlug, title: def.title, attributes: props.attributes, interactive: false })
              : el(Fragment, null,
                  el('div', { style: { fontWeight: 600, marginBottom: '8px', fontSize: '13px', color: '#0f172a' } }, def.title + ' (' + def.outputMethod + ')'),
                  contentControls.map(function (ctrl) {
                    if (ctrl.editInPlace && (ctrl.type === 'text' || ctrl.type === 'rich_text')) {
                      return el(RichText, {
                        key: ctrl.id,
                        tagName: 'div',
                        placeholder: ctrl.label + ' (click to edit in place)...',
                        value: props.attributes[ctrl.name] || '',
                        onChange: function (val) {
                          var update = {};
                          update[ctrl.name] = val;
                          props.setAttributes(update);
                        },
                      });
                    }
                    return renderControlField(ctrl, props.attributes[ctrl.name], function (val) {
                      var update = {};
                      update[ctrl.name] = val;
                      props.setAttributes(update);
                    });
                  })
                )
          )
        );
      },
      save: function () { return null; },
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Universal Lightweight Animations Inspector Panel (ALL Gutenberg Blocks)
  // ---------------------------------------------------------------------------
  var animCfg = data.animations || {};
  if (animCfg.enabled !== false && wp.hooks && wp.compose && wp.compose.createHigherOrderComponent) {
    wp.hooks.addFilter('blocks.registerBlockType', '${config.pluginSlug}/animations-attr', function (settings) {
      settings.attributes = Object.assign({}, settings.attributes || {}, {
        bcAnimation: { type: 'object', default: {} },
      });
      return settings;
    });

    var withBlockCraftAnimations = wp.compose.createHigherOrderComponent(function (BlockEdit) {
      return function (props) {
        var anim = props.attributes.bcAnimation || {};
        var setAnim = function (patch) {
          props.setAttributes({ bcAnimation: Object.assign({}, anim, patch) });
        };
        var presetOptions = [{ label: 'Custom / None', value: '' }].concat(
          (animCfg.presets || []).map(function (p) { return { label: p.name, value: p.id }; })
        );
        var effectOptions = [
          { label: 'None', value: '' },
          { label: 'Fade', value: 'fade' },
          { label: 'Fade Up', value: 'fade-up' },
          { label: 'Fade Down', value: 'fade-down' },
          { label: 'Fade Left', value: 'fade-left' },
          { label: 'Fade Right', value: 'fade-right' },
          { label: 'Slide Up', value: 'slide-up' },
          { label: 'Slide Down', value: 'slide-down' },
          { label: 'Slide Left', value: 'slide-left' },
          { label: 'Slide Right', value: 'slide-right' },
          { label: 'Zoom In', value: 'zoom-in' },
          { label: 'Zoom Out', value: 'zoom-out' },
          { label: 'Bounce In', value: 'bounce-in' },
          { label: 'Flip X', value: 'flip-x' },
          { label: 'Flip Y', value: 'flip-y' },
          { label: 'Rotate In', value: 'rotate-in' },
        ];
        return el(
          Fragment,
          null,
          el(BlockEdit, props),
          el(
            InspectorControls,
            null,
            el(
              PanelBody,
              { title: 'Animations (BlockCraft)', initialOpen: false },
              el(SelectControl, {
                label: 'Quick Preset',
                value: anim.presetId || '',
                options: presetOptions,
                onChange: function (pid) {
                  var found = (animCfg.presets || []).find(function (p) { return p.id === pid; });
                  if (found) {
                    setAnim({ presetId: pid, effect: found.effect, durationMs: found.durationMs, delayMs: found.delayMs, easing: found.easing, trigger: found.trigger });
                  } else {
                    setAnim({ presetId: '' });
                  }
                },
              }),
              el(SelectControl, {
                label: 'Entrance Animation',
                value: anim.effect || '',
                options: effectOptions,
                onChange: function (val) { setAnim({ effect: val, presetId: '' }); },
              }),
              anim.effect && el(SelectControl, {
                label: 'Trigger',
                value: anim.trigger || 'viewport',
                options: [
                  { label: 'Scroll Into Viewport', value: 'viewport' },
                  { label: 'Play on Hover', value: 'hover' },
                ],
                onChange: function (val) { setAnim({ trigger: val }); },
              }),
              anim.effect && el(TextControl, {
                label: 'Duration (ms)',
                type: 'number',
                value: String(anim.durationMs || animCfg.defaultDurationMs || 550),
                onChange: function (val) { setAnim({ durationMs: parseInt(val, 10) || 550 }); },
              }),
              anim.effect && el(TextControl, {
                label: 'Delay (ms)',
                type: 'number',
                value: String(anim.delayMs || animCfg.defaultDelayMs || 0),
                onChange: function (val) { setAnim({ delayMs: parseInt(val, 10) || 0 }); },
              })
            )
          )
        );
      };
    }, 'withBlockCraftAnimations');

    wp.hooks.addFilter('editor.BlockEdit', '${config.pluginSlug}/animations-inspector', withBlockCraftAnimations);
  }

  // ---------------------------------------------------------------------------
  // 5b. Universal Visibility Conditions Inspector Panel (ALL Gutenberg Blocks)
  // ---------------------------------------------------------------------------
  if (wp.hooks && wp.compose && wp.compose.createHigherOrderComponent) {
    wp.hooks.addFilter('blocks.registerBlockType', '${config.pluginSlug}/conditions-attrs', function (settings) {
      settings.attributes = Object.assign({}, settings.attributes || {}, {
        bcConditionId: { type: 'string', default: '' },
        bcInlineCondition: { type: 'string', default: '' },
        bcConditionInvert: { type: 'boolean', default: false },
      });
      return settings;
    });

    var inlineRuleOptions = [
      { label: 'Always Show', value: '' },
      { label: 'Logged-In Users Only', value: 'logged_in' },
      { label: 'Logged-Out Visitors Only', value: 'logged_out' },
      { label: 'Mobile Devices Only', value: 'mobile' },
      { label: 'Desktop Only', value: 'desktop' },
      { label: 'WooCommerce Cart Not Empty', value: 'wc_cart_not_empty' },
      { label: 'WooCommerce Cart Empty', value: 'wc_cart_empty' },
    ];

    var withBlockCraftVisibilityConditions = wp.compose.createHigherOrderComponent(function (BlockEdit) {
      return function (props) {
        var hasRule = Boolean(props.attributes.bcConditionId || props.attributes.bcInlineCondition);
        return el(
          Fragment,
          null,
          el(BlockEdit, props),
          el(
            InspectorControls,
            null,
            el(
              PanelBody,
              {
                title: hasRule ? 'Visibility Conditions (Active)' : 'Visibility Conditions (BlockCraft)',
                initialOpen: false,
              },
              el(SelectControl, {
                label: 'Shared Condition Preset',
                help: 'Reuse multi-rule presets (role, device, URL, post meta, schedule, or WooCommerce cart) from BlockCraft Pro → Conditions.',
                value: props.attributes.bcConditionId || '',
                options: conditions,
                onChange: function (val) { props.setAttributes({ bcConditionId: val }); },
              }),
              el(SelectControl, {
                label: 'Quick Inline Rule',
                help: 'Fast per-block visibility check evaluated server-side before HTML output.',
                value: props.attributes.bcInlineCondition || '',
                options: inlineRuleOptions,
                onChange: function (val) { props.setAttributes({ bcInlineCondition: val }); },
              }),
              el(ToggleControl, {
                label: 'Invert Logic (Hide when matched)',
                help: 'Reverse the visibility outcome when a preset or inline rule is selected.',
                checked: Boolean(props.attributes.bcConditionInvert),
                onChange: function (val) { props.setAttributes({ bcConditionInvert: Boolean(val) }); },
              })
            )
          )
        );
      };
    }, 'withBlockCraftVisibilityConditions');

    wp.hooks.addFilter('editor.BlockEdit', '${config.pluginSlug}/conditions-inspector', withBlockCraftVisibilityConditions);
  }

  // ---------------------------------------------------------------------------
  // 6. Responsive Mega Menu Gutenberg Block Registration (Live ServerSideRender)
  // ---------------------------------------------------------------------------
  var mmCfg = data.megaMenu || {};
  var mmMenus = Array.isArray(mmCfg.menus) ? mmCfg.menus : [];
  registerBlockType('${config.pluginSlug}/mega-menu', {
    apiVersion: 3,
    title: 'Mega Menu (BlockCraft)',
    description: 'Embed a responsive BlockCraft Pro mega menu with mobile slide-in accordion drawer.',
    category: 'blockcraft-interactive',
    icon: 'menu-alt',
    attributes: {
      menuSlug: { type: 'string', default: '' },
    },
    edit: function (props) {
      var blockProps = useBlockProps();
      var options = [{ label: 'First available menu', value: '' }].concat(
        mmMenus.map(function (m) { return { label: m.name || m.slug, value: m.slug || m.id }; })
      );
      return el(
        Fragment,
        null,
        el(
          InspectorControls,
          null,
          el(
            PanelBody,
            { title: 'Mega Menu Settings', initialOpen: true },
            el(SelectControl, {
              label: 'Select Mega Menu',
              value: props.attributes.menuSlug || '',
              options: options,
              onChange: function (val) { props.setAttributes({ menuSlug: val }); },
            })
          )
        ),
        el(
          'div',
          blockProps,
          el(BcLiveServerPreview, {
            block: '${config.pluginSlug}/mega-menu',
            title: 'Mega Menu (BlockCraft)',
            attributes: props.attributes,
            interactive: true,
          })
        )
      );
    },
    save: function () { return null; },
  });

  // ---------------------------------------------------------------------------
  // 7. All 73 Built-In BlockCraft Pro Blocks (50 Essential Blocks + 23 Unique)
  // ---------------------------------------------------------------------------
${generateNativeCanvasRuntimeJs()}

  BUILTIN_BLOCK_DEFS.forEach(function (def) {
    if (wp.blocks.getBlockType && wp.blocks.getBlockType(def.slug)) return;
    var usesInnerBlocks = def.editorMode === 'innerBlocks';
    registerBlockType(def.slug, {
      apiVersion: 3,
      title: def.title,
      description: def.description,
      category: def.category,
      icon: def.icon,
      supports: def.supports || {
        html: false,
        anchor: true,
        align: ['wide', 'full'],
        customClassName: true,
      },
      attributes: def.attributes,
      edit: function (props) {
        var canvas;
        if (def.editorMode !== 'ssr') {
          canvas = renderNativeVisualBlock(def, props);
        } else {
          var bp = useBlockProps({
            className: bcWrapClass('bc-block', props.attributes, props.clientId),
            style: accentStyle(props.attributes),
          });
          canvas = el('div', bp,
            el(BcLiveServerPreview, {
              block: def.slug,
              title: def.title,
              attributes: props.attributes,
              interactive: def.interactive,
            })
          );
        }
        return el(Fragment, null,
          el(BcEbStyleTag, { clientId: props.clientId, ebStyle: props.attributes.ebStyle }),
          el(BcSchemaInspector, { def: def, attributes: props.attributes, setAttributes: props.setAttributes }),
          canvas
        );
      },
      save: usesInnerBlocks
        ? function () { return InnerBlocks && InnerBlocks.Content ? el(InnerBlocks.Content) : null; }
        : function () { return null; },
    });
  });
})(window.wp);
`;
}

function generateReadmeTxt(config: StudioConfig): string {
  const enabledBlocks = config.coreBlocks.filter((b) => b.enabled).map((b) => `* ${b.name} (${b.slug})`).join('\n');
  return `=== ${config.pluginName} ===
Contributors: blockcraftstudio
Tags: blocks, global-styles, block-manager, lazy-blocks, code-snippets, custom-fields
Requires at least: ${config.wpRequiresAtLeast}
Tested up to: ${config.wpTestedUpTo}
Requires PHP: ${config.phpRequires}
Stable tag: ${config.pluginVersion}
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Unified WordPress ${config.wpTestedUpTo} suite combining 73 live Gutenberg Block API v3 blocks (50 Essential Blocks + 23 unique BlockCraft blocks with unified 3-Tab General/Style/Advanced Inspector, 8 curated Built-In Themes & live-synced Custom Themes), Companion Module Hub (ProSliders & FormaForge Forms via Google Drive), Responsive Mega Menu, Block Manager, Lazy Blocks Pro, Flat-File Snippets, Block Animations, and Frontend Performance Controls with zero feature duplication.

== Description ==

1. **Essential Blocks, 8 Curated + Custom Block Themes & 73 Live Gutenberg Blocks**
${enabledBlocks}
   Includes the Essential Blocks 3-Tab Gutenberg Inspector (General / Style / Advanced), 8 curated full-surface Visual Block Themes (Clean, Soft Card, Dark Slate, Glass, Gradient, Bold Accent, Minimal Outline, Editorial) plus live-synced Custom Themes in Studio, WP Admin, and Gutenberg, Desktop/Tablet/Mobile responsive controls, Normal/Hover states, precision block alignment, Global Styles, Design Tokens, Unified Dynamic Tags, Shared Conditions, Overlay Panels, SVG Asset Library, and Local Patterns.

   **Companion Module Hub & Automated Conflict Guard (Settings -> Modules):** Connect independently developed ProSliders and FormaForge Forms plugins via their live Google Drive release manifests and GitHub repositories—install, activate/deactivate, check updates, run 4-category conflict audits, and apply SHA-256 + pre-extract ZipArchive verified updates straight from WordPress Admin without code duplication or stored GitHub tokens.

   **Smart Guard & Force Edge-to-Edge Full-Width Breakout (46 Blocks):** Available on all layout containers, hero/slider, gallery, grid, media, map, ticker, comparison, and CTA/showcase blocks—offering Stay Inside Container (Smart Guard) and Force Edge-to-Edge (exact DOM getBoundingClientRect() geometry without left: 50% assumptions) with optional Boxed Content max-width vs. Full-Bleed inner width.

2. **Block Manager (Editor Governance)**
   Globally disable unwanted core or third-party blocks, toggle embed variations, hide core/theme patterns, and reassign blocks across shared categories.

3. **Lazy Blocks Pro (Custom Blocks & Post Meta)**
   30 field control types (including Posts, Taxonomy, Users, Link, Units, Token Field, Panel, Divider, Message, and Repeaters), Control & Field Conditional Logic, Scoped Per-Block CSS/JS, Parent-Child Block Context, Block Preloading, On-Canvas Rich Text Editing, Live Preview toggle, Yoast SEO & Rank Math indexing, and dual Handlebars + safe PHP Theme Templates.

4. **FluentSnippets (Flat-File Zero-DB Code Snippets)**
   Zero frontend database queries via wp-content/blockcraft-snippets/ flat files and cached index.php map, PHP/HTML/CSS/JS run locations & priority, Shared Conditions targeting, Automatic Fatal-Error Quarantine, Safe Mode URL & wp-config kill switch, [blockcraft_snippet] shortcodes, REST API, and Standalone mu-plugin runner.

5. **Lightweight Block Animations (Universal Gutenberg Support)**
   Adds GPU-composited CSS entrance animations (fade, slide, zoom, bounce, flip, rotate), IntersectionObserver viewport scroll triggering, delay & duration controls, inline Count-Up Number and Typing Text effects, and automatic prefers-reduced-motion accessibility guard across ALL Gutenberg blocks — loaded strictly on demand.

== Installation ==

1. Upload \`${config.pluginSlug}-pro.zip\` via Plugins -> Add New -> Upload Plugin.
2. Activate ${config.pluginName}.
3. Optional Standalone Mode: copy \`mu-plugins/blockcraft-snippets-standalone.php\` to \`wp-content/mu-plugins/\` to run snippets with zero plugin lock-in.

== Changelog ==

= 3.5.1 =
* Releases & Auto-Updater Layout Alignment: Updated the Releases & WordPress Auto-Updater hero card, primary-source segmented control, automatic fallback toggle card, role-aware channel tab switcher, and two-column GitHub Releases workspace.
* Canonical & Versioned Release Archives: GitHub Release bundling and direct publishing now emit the canonical ${config.pluginSlug}-pro.zip asset plus an optional versioned archive (${config.pluginSlug}-pro-vX.Y.Z.zip).
* Strict SHA-256 Enforcement: Added the "Require SHA-256 checksum verification before WordPress installs updates" toggle across Studio, WordPress Admin, and includes/class-updater.php (rejects upgrades missing a digest when enabled).
* wp-config.php Constant Overrides: Added ${config.pluginSlug.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_UPDATE_SOURCE and ${config.pluginSlug.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_GITHUB_REPO constant override support with a copyable snippet in Studio and lock indicators in WordPress Admin.

= 3.5.0 =
* Dual-Source Update Engine (Google Drive & GitHub Releases): Added GitHub Releases API v3 alongside Google Drive for both BlockCraft Pro's self-updater (includes/class-updater.php) and the Companion Module Hub (ProSliders and FormaForge Forms in includes/class-companion-hub.php).
* Primary Source & Automatic Fallback: Choose Google Drive or GitHub Releases as the primary source per plugin, with optional automatic fallback to the secondary source when the primary source is unavailable or rate-limited. Update checks and WP Admin notices display which source answered and whether fallback triggered.
* Public Repositories & Optional Private-Repo Tokens: Public GitHub repositories work with zero tokens. Optional private-repo tokens are supported via wp-config.php constants (recommended) or masked non-autoloaded WordPress options (never echoed to the browser, and Authorization headers are stripped on cross-host CDN redirects).
* Studio Release Bundle & Direct Publishing: Added a GitHub Releases tab in Studio with repository verification, pre-release support, downloadable release bundles (ZIP + update manifest JSON + .sha256), and direct GitHub Release publishing using a session-only token held strictly in memory.

= 3.4.0 =
* Universal Theme & Master-Theme Compatibility Engine: Hardened all 73 built-in blocks, Custom Blocks, and Mega Menus for Block/FSE themes (TT4, TT5, Ollie, Frost), Master Classic themes (Astra, Kadence, GeneratePress, Blocksy), Classic/WooCommerce themes (OceanWP, Storefront, Avada), and Page Builders (Elementor, Divi, Bricks).
* Scoped CSS Theme Shield (Priority 25): Added assets/css/blockcraft-theme-shield.css bridging theme.json and Master palette variables while protecting buttons, tabs, accordions, lists, images, and tables from aggressive theme resets. Includes Balanced (default) vs. Strict Isolation modes configurable in Settings -> Modules.
* Block API v3 Single-Root Wrappers & Native Controls: Replaced sibling <style> prepending with a deduplicated style queue (wp_add_inline_style + single wp_footer collector) and WordPress WP_HTML_Tag_Processor attribute merging. Enabled full native WordPress margin, padding, anchor (#id), and customClassName supports across built-in, Custom, and Mega Menu blocks, plus FSE layout and minHeight on layout containers.
* Body Portals, Scrollbar-Safe Geometry & Dynamic Re-Hydration: Added #bc-portal-root body teleporting for Modals, Off-Canvas Drawers, Lightboxes, and Overlays; scrollbar-safe --bc-vw and auto-detected --bc-sticky-offset variables; duplicate-ID deduplication for repeated Synced Patterns; wpautop empty-markup protection; FSE template and Synced Pattern conditional CSS detection; and idempotent window.BlockCraftReinit() hooks for Tabs, Modals, AJAX, Elementor, Divi, Bricks, and WooCommerce.
* Mirrored Settings -> Theme Compatibility Panel: Added Theme Compatibility controls in both Studio and WordPress Admin with live active theme, family, theme.json, and page-builder detection.

= 3.3.0 =
* Automated Companion Conflict Guard (ProSliders & FormaForge Forms): Added a 4-category conflict audit engine running automatically on every Drive update check, pre-update (with bounded read-only ZipArchive inspection and path-traversal rejection prior to extraction), post-update verification, and on demand via Run Conflict Audit in Studio and WP Admin -> Settings & Modules. Audits Gutenberg schema compatibility, WP/PHP version & namespace/block/shortcode/REST collisions, Block Manager & Performance/Speculation Rules interference, and CSS/JS handle & active Code Snippet/Global Styles overlap—blocking critical conflicts automatically and pausing medium warnings with a Proceed Despite Warnings override.
* Permanent Server-Side Universal Gutenberg Attribute Bridge: Registered bcAnimation, bcConditionId, bcInlineCondition, and bcConditionInvert server-side via register_block_type_args plus a scoped rest_pre_dispatch fallback on /wp/v2/block-renderer/* so ProSliders, FormaForge Forms, and all third-party SSR blocks never fail Gutenberg REST attribute validation.
* Smart Guard & Force Edge-to-Edge Full-Width Breakout (46 Blocks): Added Full-Width Breakout controls inside the Style Inspector across all 46 appropriate layout containers, hero, slider, gallery, grid, media, map, ticker, comparison, and CTA/showcase blocks—featuring Stay Inside Container (Smart Guard), Force Edge-to-Edge (Always Breakout) powered by exact getBoundingClientRect() DOM geometry + ResizeObserver without left: 50% or 100vw assumptions, and optional Inner Content Width (Boxed Content 600–1800px max-width vs. Full-Bleed).

= 3.2.0 =
* Companion Module Hub (ProSliders & FormaForge Forms via Google Drive): Added Settings & Modules across both Studio and WordPress Admin (includes/class-companion-hub.php + authenticated /{slug}/v1/companions REST API) pre-wired to ProSliders (github.com/thesturs/ProSliders) and FormaForge Forms (github.com/thesturs/FormaForge) via their live Google Drive release manifests. Supports live installed/active/update-available detection, one-click Install & Activate from Drive, Activate/Deactivate toggle, Check Updates, one-click verified Update Now, direct dashboard & GitHub repository links, strict HTTPS release host allowlisting, and SHA-256 package checksum verification before extraction.
* 8 Curated Built-In Block Themes & Live-Synced Custom Themes: Rebuilt Style Presets across all 73 blocks into full-surface visual themes (Clean, Soft Card, Dark Slate, Glass, Gradient, Bold Accent, Minimal Outline, Editorial) with full surface, color, border, typography, layout, and hover transformations (preserving legacy preset-1/2/3 compatibility), plus live-synced Custom Themes editable in Studio, WordPress Admin (Blocks & Styles -> Block Themes), and directly inside the Gutenberg Inspector via authenticated REST endpoints.
* Precision Cross-Block Alignment & Editor CSS Fixes: Fixed editor stylesheet option lookup so compiled Global Styles and Custom Block Themes always render inside the Gutenberg iframe; added normalized flex, grid, and WordPress alignleft/aligncenter/alignright/alignwide/alignfull rules across all 73 blocks and companion wrappers.
* PHP 8+ Compatibility Fixes: Resolved all 18 PHP 8+ Undefined array key warnings across dynamic block renderers (including tagName in class-core-blocks.php) and admin theme sanitizers.

= 3.0.0 =
* Essential Blocks by WPDeveloper 3-Tab Gutenberg Editor Experience Across All 73 Blocks: Rebuilt the Gutenberg Inspector into Essential Blocks' signature General | Style | Advanced 3-tab workflow with Visual Style Presets (Preset 1/2/3), synced Desktop/Tablet/Mobile responsive typography, alignment, padding, and margin controls, Normal/Hover state styling (colors, borders, shadows, hover lift/scale, transition speed), Responsive Visibility toggles (Hide on Desktop/Tablet/Mobile), Z-Index, and scoped Custom Block CSS rendered live on both editor canvas and frontend.
* Full 50-Block Essential Blocks Suite (Zero Form or External-API Bloat): Added 14 brand-new Essential Blocks (Row/Columns, Flex Container, Call to Action, Notice, Interactive Promo, Interactive Cards, Parallax Slider, Table of Contents, Post Carousel, Taxonomy, Testimonial Slider, Stack Cards, Woo Product Grid, Woo Product Carousel) and upgraded all 36 overlapping duplicate blocks in-place while preserving every existing blockcraft/* slug for 100% backward compatibility.
* 23 Unique BlockCraft Blocks Retained & Upgraded: Kept all 23 unique non-duplicate BlockCraft blocks (Shape, Query, Looper, Off Canvas, Tooltip, Back to Top, Advanced Search, FAQ Schema, Drop Cap, Image Box, Donut Progress, Business Hours, Header Info, Page List, Post Tab, Advanced Masonry, SVG Chart, Lottie, Product Review, Review Comparison, Stripe Checkout, Woo Comparison, OpenStreetMap) upgraded to the identical 3-Tab Essential Blocks editor UI.

= 2.2.1 =
* WordPress Installed Plugins "Check for updates" & Quick Admin Links: Added a bold Open BlockCraft shortcut and a Check for updates action link beside Deactivate (plus a Check for updates link in the plugin meta row alongside Version and View details), supporting both single-site and Multisite Network Admin. Clicking Check for updates verifies admin permissions and nonces, refreshes the Google Drive manifest and WordPress update cache immediately, and displays a dismissible WordPress status notice right on Plugins -> Installed Plugins.

= 2.2.0 =
* Native Visual Gutenberg Block Experience (48 Instant Canvas Blocks): Upgraded 48 UI, layout, typography, media, marketing, metric, and interactive blocks from ServerSideRender boxes to instant native Block API v3 visual components with direct on-canvas RichText typing, interactive multi-panel editing (Tabs, Accordion, FAQ, Carousel, Toggle, Flip Box, Image Accordion, Hotspots, Image Comparison slider, editable Data Table, live SVG Charts & Gauges, clickable Testimonial stars, and Product Review cards), and selected-only inline add/remove controls.
* Native Block Toolbars & Media Library Placeholders: Added WordPress BlockControls toolbars across upgraded blocks (AlignmentControl, HTML heading/tag switcher, inline Link URL popovers, layout/preset switchers, and one-click Replace/Add Media buttons) plus native MediaPlaceholder dropzones on empty media blocks.
* Full WordPress Styles Tab Synced End-to-End: Enabled per-block native WordPress supports (Color, Typography, Spacing, Border, Shadow, Align, Anchor) in block.json, blocks-manifest.php, and Gutenberg registrations, and merged get_block_wrapper_attributes() automatically onto every rendered block root element on the live frontend.

= 2.1.1 =
* Automatic Google Drive Manifest Link Fill & Share-Link Normalization: Selecting or refreshing a Google Drive folder in Studio now automatically fills the WordPress Update Manifest HTTPS link immediately when an existing manifest is detected, offers a confirmed one-click Initialize Manifest Link Now action for empty folders, displays the updater link as Auto-Managed with an optional Manual Override toggle, and automatically converts standard Google Drive share links (/file/d/<ID>/view, /open?id=<ID>) into canonical direct-download URLs across Studio, WordPress Admin, and the PHP updater.

= 2.1.0 =
* Google Drive Release Publishing & Self-Hosted WordPress Auto-Updater: Connect BlockCraft Pro Studio directly to any Google Drive folder via Google Picker to save compiled plugin ZIPs, optional versioned archives, and a JSON update manifest with SHA-256 verification.
* Native WordPress Plugins Page & Auto-Updates Support: Added includes/class-updater.php with Update URI protection, 6-hour cached manifest checks, native "View version details" changelog modal, SHA-256 integrity checks before extraction, directory slug normalization, and WordPress Plugins "Enable auto-updates" compatibility.
* WordPress Admin Updates Control Panel: Added WP Admin -> Updates tab and authenticated Check for Updates Now REST endpoint so administrators can manage the Drive Manifest URL and refresh update status anytime.

= 2.0.0 =
* Removed Contact Forms & Templates Module: Completely removed Contact Forms from Studio, WordPress Admin, Mega Menu widgets, Gutenberg blocks, shortcodes, REST endpoints, and frontend CSS/JS bundles for a leaner, focused plugin footprint.
* Live Gutenberg Block API v3 Editor Canvas & Exact Per-Block Options: Built a single-source-of-truth schema registry for all 59 built-in blocks so every block registers only its exact WordPress attributes in block.json and blocks-manifest.php and displays tailored native InspectorControls (Media Library pickers, structured multi-row Repeaters, RangeControls, SelectControls, ToggleControls, ColorPalette accent swatches, and Global Style Class selectors).
* Hybrid On-Canvas Editing & Interactive Live Preview: Injected all modular frontend stylesheets and compiled Global Styles into the WordPress 7.2 editor iframe via enqueue_block_assets; added native InnerBlocks editing for Element Container, Off Canvas, and Inline Modal; added 1:1 on-canvas RichText editing for marketing and typography blocks; and wired debounced ServerSideRender plus a [ Edit | Live Preview ] toolbar toggle with scoped editor-safe interactive hydration for all dynamic, interactive, Mega Menu, and Custom blocks.

= 1.9.0 =
* Modular Frontend CSS & JS Splitting + Deferred Loading: Split monolithic frontend styles and scripts into standalone Core Base (blockcraft-frontend), Extended Blocks (blockcraft-gutenkit), and Otter Pro (blockcraft-otter) modules loaded strictly on demand per rendered block, using native WordPress defer script strategy and readyState-safe bootstrapping. Core Base CSS now sits under ~2.4 KB minified, enabling Smart Inline CSS out of the box.
* WordPress 7.2 Block Metadata Collection & PHP Runtime Speedups: Generated blocks/blocks-manifest.php and registered all 59 blocks via wp_register_block_metadata_collection() to eliminate 59 per-request disk reads on WordPress 6.7+/7.2; moved plugin settings to non-autoloaded storage (autoload = false); eliminated duplicate get_option() calls in Editor/Admin/Performance; skipped empty compiled-CSS DB reads; added no_found_rows and update_post_term_cache => false to dynamic WP_Query blocks; and minified Editor, Admin, and Custom Block assets at build time.
* Core Web Vitals & Studio Performance: Wrapped scroll and resize handlers in requestAnimationFrame-throttled passive listeners across Core Overlays, Extended Blocks, and Mega Menu; added content-visibility: auto with intrinsic sizing and aspect-ratio CLS guards on heavy grids, review cards, and tables; and upgraded BlockCraft Studio with lazy-loaded workspace routes, dynamic ZIP compiler chunking, non-blocking font preloads, and debounced persistence.

= 1.8.2 =
* Critical PHP & CSS Minifier Fixes: Fixed a PHP single-quote escaping syntax error in GlobalStyles::minify_css(), preserved CSS :not(...) pseudo-classes across both Studio and PHP minifiers, and synchronized the remaining 7 hardcoded Gutenberg/Admin hook namespaces to custom plugin slugs.
* Frontend Blocks, Mega Menu & Forms Multi-Device Responsiveness: Upgraded Image Comparison to distortion-free clip-path slicing with tactile drag handle and touch-action support; added tap-to-toggle and viewport edge clamping to Advanced Tooltip and Image Hotspots; guarded hover transitions behind @media (hover: hover) and (pointer: fine); enforced per-menu custom Mega Menu mobile breakpoints dynamically; added logged-in WordPress Admin Bar offsets for sticky/sidebar/icon-rail menus; upgraded modals, overlays, off-canvas drawers, and fullscreen menus to progressive 100dvh with env(safe-area-inset-*) padding and compact short-landscape phone rules; prevented iOS focus zoom with 16px mobile inputs; and enforced >=44px touch targets across all interactive controls.
* WordPress Admin & Studio Ergonomics: Expanded desktop workspaces up to 1440px-1600px, added >=44px touch targets on tablets and coarse pointers, prevented narrow-phone (320px-430px) horizontal overflow on inline-sized inputs, and added safe-area and short-landscape viewport support.

= 1.8.1 =
* Gutenberg Block API v3 & Editor Reliability: Added client-side Block API v3 registrations and dedicated PHP renderers for all 10 original core blocks, added explicit apiVersion: 3 across all 49 GutenKit and Otter Pro blocks (59/59 compliant), added missing wp-dom-ready editor dependency, normalized custom plugin slug namespaces, synchronized dynamic block attributes (bcAnimation + visibility rules), and bundled all 59 block manifests plus animation assets unconditionally so toggling modules inside WordPress Admin works immediately without 404s.
* Security & Escaping Hardening: Locked Dynamic Tags option_meta behind an opt-in allowlist filter (blockcraft_allowed_option_meta_keys) and blocked private underscore-prefixed meta keys by default; added JSON_HEX_TAG | JSON_HEX_AMP escaping to Product Review, FAQPage JSON-LD, and Speculation Rules script outputs; rejected empty formId submissions and enforced minimum submission elapsed-time checks on Contact Forms; validated animation easing values against strict allowlist/cubic-bezier rules; enforced canonical realpath() directory confinement on flat-file snippets and PHP theme templates; escaped PHP snippet docblock titles; and deferred Standalone MU-Plugin loading to plugins_loaded to eliminate double snippet execution.
* Performance, Minifier & Accessibility: Upgraded build-time JS minifier to preserve regex literals and CSS minifiers to preserve quoted strings; fixed per-request LCP image prioritization; preserved WordPress core global-styles on Block Themes when removing classic-theme-styles; enabled on-demand frontend stylesheet enqueuing for FSE template parts and widgets; fixed Conditions Engine case-sensitivity and WooCommerce variation ID matching; and improved accessibility across Contact Forms (unique multi-instance field IDs), FAQ toggle icons, Content Ticker tab order, Lazy Video iframe titles, Gallery Lightbox keyboard/focus controls, Mega Menu drawer open/close timing, and shared ref-counted body scroll locks.

= 1.8.0 =
* Added 7 deduplicated Pro blocks inspired by Otter Blocks Pro (59 total built-in Block API v3 blocks; zero duplicates of existing Business Hours, Live Search, Popups, Countdown, Tabs, Accordion, Flip Box, Timeline, Icon List, Donut Progress, Lottie, Google Map, Social Share, or Form blocks): Inline Modal, Product Review (with criteria score bars, Pros & Cons, Schema.org Product/Review JSON-LD, and optional WooCommerce sync), Review Comparison Table, Stripe Checkout (validated Payment Link URL, zero secret API keys), WooCommerce Add to Cart, WooCommerce Comparison Table, and OpenStreetMap (Leaflet) privacy-friendly map.
* WooCommerce-specific blocks (WooCommerce Add to Cart and WooCommerce Comparison Table) automatically hide on the frontend when WooCommerce is inactive and display an informational notice in the Gutenberg editor.
* Added Universal Visibility Conditions across ALL Gutenberg blocks (BlockCraft, core WordPress, Custom Blocks, WooCommerce, and third-party blocks) via a single Inspector panel supporting Shared Condition Presets, Quick Inline Rules (logged-in, logged-out, mobile, desktop, WooCommerce cart status), and Invert Logic, plus new WooCommerce Cart Status and Cart Product ID condition rule types.

= 1.7.0 =
* Added 42 non-form Gutenberg blocks inspired by the GutenKit Free & Pro catalog (52 total built-in Block API v3 blocks; strictly excluding all form blocks such as Login Form, Register Form, MailChimp, and Form Builder).
* New Core Layout block: Off Canvas drawer.
* New Pro Interactive blocks (11): Advanced Toggle, Advanced Tooltip, Image Accordion, Image Comparison slider, Flip Box, Image Hotspot, Countdown Timer, Content Ticker, Back to Top, Advanced Live Search, and FAQ (with optional Schema.org FAQPage JSON-LD).
* New Content & Marketing blocks (15): Dual Button, Creative Button, Fancy Animated Text, Drop Cap, Icon Box, Icon List, Image Box, Pricing Table, Team Member, Testimonial, Client Logo, Fun Fact Counter, Progress Bar, Donut Progress Bar, and Business Hours.
* New Media & Dynamic blocks (15): Breadcrumb, Header Info, Page List, Post Grid, Post Tab, Image Gallery (with lightbox), Advanced Masonry, lazy Video facade, sortable Table Builder, Timeline, inline SVG Chart, Social Icons, Social Share, lazy Google Map, and Lottie wrapper.

= 1.6.0 =
* Upgraded Responsive Mega Menu with 6 display modes inspired by UberMenu, Superfly, and Groovy Mega Menu: Horizontal Navbar (sticky & transparent-over-hero), Vertical Static Sidebar, Compact Expandable Icon Rail, Fullscreen Overlay, Desktop Push Drawer, and One-Page Smooth-Scroll with Scroll-Spy.
* Added Dual Logo support (default + automatic sticky/scrolled/mobile alt logo swap), item highlight badges (NEW, HOT, SALE, BETA, or custom), second-row item subtext, and dropdown background images with WCAG-safe scrim overlay.
* Added 5 new Pro Mega Menu widgets (12 total): Live AJAX Search Bar (public read-only REST endpoint), Shortcode Embed, on-demand Contact Form embed (reusing BlockCraft Forms), Dynamic Posts & Categories auto-grid (no_found_rows), and WooCommerce Mini-Cart with AJAX fragments (auto-hides when WooCommerce is inactive).
* Added read-only Style Presets gallery (6 curated presets) while keeping the Mega Menu module disabled by default with zero pre-seeded menus on fresh installations.

= 1.5.0 =
* Added Frontend Speed & Performance Controls tab with smart inline CSS routing (inline below configurable KB threshold, cached external file above), conditional asset loading, and build-time + save-time CSS/JS minification.
* Added safe-by-default WordPress bloat cleanup (emojis and head discovery tags ON; embeds, Dashicons for guests, XML-RPC, classic theme styles, jQuery Migrate dequeue, and Heartbeat throttling OFF until enabled).
* Added WordPress Speculation Rules API instant navigation (conservative prefetch ON by default; prerender/moderate/eager opt-in) with graceful fallback and Media/LCP hints (fetchpriority="high", lazy loading, async decoding, preconnect/dns-prefetch/preload).
* Added lightweight Contact Forms module starting clean with zero active forms and a built-in catalog of 7 popular pre-made templates (Simple Contact, Quote/Sales Inquiry, Support Ticket, Newsletter Signup, Event RSVP, Job Application, Feedback/Survey) plus Blank Form, Gutenberg block (blockcraft/contact-form), [blockcraft_form] shortcode, honeypot/rate-limit protection, wp_mail notifications, and optional WP Admin Submissions Inbox.

= 1.4.0 =
* Added Responsive & Mobile-Friendly Mega Menu module with intuitive drag-and-drop builder, 4 customizable dropdown layouts (Multi-Column, Sidebar Tabs, Featured Split, Compact Flyout), 7 draggable widget types (Link, Heading, Card, Image, CTA, Icon, Divider), and slide-in mobile drawer with swipe-to-close and expandable accordion submenus.
* Disabled by default (megaMenu.enabled = false) so the active WordPress theme navigation remains completely untouched and zero mega menu assets enqueue until activated.
* Added all 5 WordPress connection modes: replace selected WP nav menu location(s), auto-replace primary theme menu, Gutenberg block (blockcraft/mega-menu), shortcode ([blockcraft_mega_menu id="..."]), and overlay trigger selector binding.
* Added full WordPress Admin Mega Menu builder parity with mobile-friendly >=44px touch controls, live WP registered menu location checkboxes, and zero-item empty state.

= 1.3.0 =
* Removed all pre-seeded sample records across every module (Design Tokens, Global Styles, Display Conditions, Overlays, Patterns, SVG Assets, Custom Blocks, Post Meta Field Groups, Code Snippets, and Animation Presets) so fresh installations start completely clean.
* Preserved all 10 built-in Core & Pro Gutenberg blocks enabled by default and left all WordPress core blocks, embed variations, and core patterns untouched in Block Manager.
* Added clean zero-item empty states across the WordPress Admin dashboard and automatic cleanup of orphaned custom-block assets on save/reset.

= 1.2.2 =
* Disabled the starter Release Notes demo modal by default so it does not auto-appear on fresh installations.
* Added sessionStorage dismissal persistence for automatic overlays (delay, scroll, exit-intent) so dismissed popups do not repeatedly reopen during the same browsing session.

= 1.2.1 =
* Fixed a PCRE regex delimiter conflict in GlobalStyles::sanitize_css_selector() that triggered a PHP preg_replace() Unknown modifier warning when compiling CSS.

= 1.2.0 =
* Added complete native WordPress Admin dashboard exposing 100% of BlockCraft Pro options directly inside WordPress with left-sidebar submenu shortcuts.
* Added instant REST API saving without page reloads, automatic server-side compilation of Global Styles CSS and Custom Block scoped CSS/JS, and live flat-file Code Snippets syncing.
* Added one-click JSON backup download/import, fatal-error quarantine recovery controls, and one-click Reset to Bundled Defaults.

= 1.1.1 =
* Fixed PHP regex quote/backslash escaping in DynamicTags and HandlebarsEngine that caused a fatal parse error on activation.
* Hardened WordPress shortcode and filter callbacks against strict-type mismatches and added mbstring fallback for broader host compatibility.

= 1.1.0 =
* Added universal lightweight Block Animations engine (15 GPU-composited entrance effects, IntersectionObserver viewport trigger, delay/duration presets, inline Count-Up & Typing effects, prefers-reduced-motion guard, and zero-overhead conditional loading).

= 1.0.0 =
* Initial 4-in-1 unified release tested with WordPress ${config.wpTestedUpTo} ("Vince") and Block API v3.
`;
}

export function generateBlockManagerPhpSnippet(config: StudioConfig): string {
  const disabledBlocks = config.blockManager.blocks.filter((b) => !b.enabled).map((b) => b.name);
  const reassigned = config.blockManager.blocks.filter((b) => b.assignedCategory !== b.originalCategory);
  const disabledPatterns = config.blockManager.corePatterns.filter((p) => !p.enabled).map((p) => p.slug);

  return `<?php
/**
 * BlockCraft Pro — Block Manager Environment Sync Snippet (functions.php / mu-plugin)
 * Generated from BlockCraft Pro Studio v${config.studioVersion}
 */

add_filter( 'blockcraft_disabled_blocks', static function ( array $blocks ): array {
	return array_merge(
		$blocks,
		array(
${disabledBlocks.length > 0 ? disabledBlocks.map((b) => `\t\t\t'${b}',`).join('\n') : '\t\t\t// No blocks disabled'}
		)
	);
} );

add_filter( 'blockcraft_disabled_patterns', static function ( array $patterns ): array {
	return array_merge(
		$patterns,
		array(
${disabledPatterns.length > 0 ? disabledPatterns.map((p) => `\t\t\t'${p}',`).join('\n') : '\t\t\t// No patterns disabled'}
		)
	);
} );
${
  reassigned.length > 0
    ? `
// Category Reassignments active in Studio config:
${reassigned.map((r) => `// ${r.name}: ${r.originalCategory} -> ${r.assignedCategory}`).join('\n')}`
    : ''
}
`;
}

export function compilePluginFiles(config: StudioConfig): GeneratedPluginFile[] {
  const files: GeneratedPluginFile[] = [];
  const push = (
    path: string,
    category: GeneratedPluginFile['category'],
    language: GeneratedPluginFile['language'],
    content: string
  ) => {
    files.push({
      path,
      category,
      language,
      content,
      sizeBytes: new Blob([content]).size,
    });
  };

  // Core PHP classes
  push(`${config.pluginSlug}-pro.php`, 'Core PHP', 'php', generateMainPluginPhp(config));
  push('includes/class-plugin.php', 'Core PHP', 'php', generatePluginOrchestratorPhp(config));
  push('includes/class-performance.php', 'Core PHP', 'php', generatePerformancePhp(config));
  push('includes/class-category-registry.php', 'Core PHP', 'php', generateCategoryRegistryPhp(config));
  push('includes/class-global-styles.php', 'Core PHP', 'php', generateGlobalStylesPhp(config));
  push('includes/class-dynamic-tags.php', 'Core PHP', 'php', generateDynamicTagsPhp(config));
  push('includes/class-conditions.php', 'Core PHP', 'php', generateConditionsPhp(config));
  push('includes/class-overlays.php', 'Core PHP', 'php', generateOverlaysPhp(config));
  push('includes/class-mega-menu.php', 'Core PHP', 'php', generateMegaMenuPhp(config));
  push('includes/class-core-blocks.php', 'Core PHP', 'php', generateCoreBlocksPhp(config));
  push('includes/class-block-manager.php', 'Core PHP', 'php', generateBlockManagerPhp(config));
  push('includes/class-handlebars-engine.php', 'Core PHP', 'php', generateHandlebarsEnginePhp(config));
  push('includes/class-custom-block-builder.php', 'Core PHP', 'php', generateCustomBlockBuilderPhp(config));
  push('includes/class-field-groups.php', 'Core PHP', 'php', generateFieldGroupsPhp(config));
  push('includes/class-snippet-manager.php', 'Core PHP', 'php', generateSnippetManagerPhp(config));
  push('includes/class-animations.php', 'Core PHP', 'php', generateAnimationsPhp(config));
  push('includes/class-updater.php', 'Core PHP', 'php', generateUpdaterPhp(config));
  push('includes/class-companion-hub.php', 'Core PHP', 'php', generateCompanionHubPhp(config));
  push('includes/class-admin-page.php', 'Core PHP', 'php', generateAdminPagePhp(config));

  // Block API v3 definitions for ALL Core & Pro Blocks + compiled WordPress 6.7+/7.2 blocks-manifest.php
  const blocksManifest: Record<string, Record<string, unknown>> = {};
  config.coreBlocks.forEach((b) => {
    const shortSlug = b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug;
    const normalizedName = `${config.pluginSlug}/${shortSlug}`;
    const categoryMap: Record<string, string> = {
      'core-layout': 'blockcraft-layout',
      'pro-interactive': 'blockcraft-interactive',
      'content-marketing': 'blockcraft-content',
      'dynamic-media': 'blockcraft-media',
    };
    const isEbNew = ESSENTIAL_NEW_SHORT_SLUGS.has(shortSlug);
    const isGutenKit = !isEbNew && GUTENKIT_SHORT_SLUGS.has(shortSlug);
    const isOtter = !isEbNew && !isGutenKit && OTTER_SHORT_SLUGS.has(shortSlug);
    const moduleHandle = isEbNew
      ? 'blockcraft-eb'
      : isGutenKit
        ? 'blockcraft-gutenkit'
        : isOtter
          ? 'blockcraft-otter'
          : 'blockcraft-frontend';
    const isInteractive =
      b.group === 'pro-interactive' ||
      ESSENTIAL_BLOCKS_INTERACTIVE_SLUGS.includes(shortSlug) ||
      GUTENKIT_INTERACTIVE_SLUGS.includes(shortSlug) ||
      OTTER_INTERACTIVE_SLUGS.includes(shortSlug);
    const schema = BLOCK_SCHEMAS[shortSlug];
    const blockJson: Record<string, unknown> = {
      $schema: 'https://schemas.wp.org/trunk/block.json',
      apiVersion: 3,
      name: normalizedName,
      version: config.pluginVersion,
      title: b.name,
      icon: schema?.icon || 'block-default',
      category: categoryMap[b.group] || 'blockcraft-layout',
      description: b.description,
      textdomain: config.pluginSlug,
      supports: getBlockSupportsForJson(shortSlug),
      attributes: getBlockAttributesForJson(shortSlug),
      style: moduleHandle,
      ...(isInteractive ? { viewScript: moduleHandle } : {}),
    };
    blocksManifest[shortSlug] = blockJson;
    push(`blocks/${shortSlug}/block.json`, 'Blocks (API v3)', 'json', JSON.stringify(blockJson, null, 2));
  });
  push('blocks/blocks-manifest.php', 'Blocks (API v3)', 'php', generateBlocksManifestPhp(blocksManifest));

  // Modular Frontend, Editor & WordPress Admin Assets (Core, Essential Blocks, GutenKit, Otter Pro, Mega Menu, Animations)
  const shouldMinify = config.performance?.minifyAssets !== false;
  const optCss = (raw: string) => (shouldMinify ? minifyCss(raw) : raw);
  const optJs = (raw: string) => (shouldMinify ? minifyJs(raw) : raw);

  push('assets/css/blockcraft-frontend.css', 'Frontend & Editor Assets', 'css', optCss(compileGlobalStylesCss(config)));
  push('assets/css/blockcraft-theme-shield.css', 'Frontend & Editor Assets', 'css', optCss(generateThemeShieldCss(config)));
  push('assets/css/blockcraft-eb.css', 'Frontend & Editor Assets', 'css', optCss(generateEssentialBlocksFrontendCss()));
  push('assets/css/blockcraft-gutenkit.css', 'Frontend & Editor Assets', 'css', optCss(generateGutenKitFrontendCss()));
  push('assets/css/blockcraft-otter.css', 'Frontend & Editor Assets', 'css', optCss(generateOtterProFrontendCss()));
  push('assets/css/blockcraft-editor.css', 'Frontend & Editor Assets', 'css', optCss(generateEditorCss()));
  push('assets/js/blockcraft-frontend.js', 'Frontend & Editor Assets', 'js', optJs(generateFrontendJs(config)));
  push('assets/js/blockcraft-eb.js', 'Frontend & Editor Assets', 'js', optJs(generateEssentialBlocksFrontendJs()));
  push('assets/js/blockcraft-gutenkit.js', 'Frontend & Editor Assets', 'js', optJs(generateGutenKitModuleJs(config)));
  push('assets/js/blockcraft-otter.js', 'Frontend & Editor Assets', 'js', optJs(generateOtterModuleJs(config)));
  push('assets/js/blockcraft-editor.js', 'Frontend & Editor Assets', 'js', optJs(generateEditorJs(config)));
  push('assets/css/blockcraft-admin.css', 'Frontend & Editor Assets', 'css', optCss(generateAdminCss(config)));
  push('assets/js/blockcraft-admin.js', 'Frontend & Editor Assets', 'js', optJs(generateAdminJs(config)));
  push('assets/css/blockcraft-megamenu.css', 'Frontend & Editor Assets', 'css', optCss(generateMegaMenuCss(config)));
  push('assets/js/blockcraft-megamenu.js', 'Frontend & Editor Assets', 'js', optJs(generateMegaMenuJs(config)));
  // Always bundle lightweight animation assets (~2 KB) so toggling Animations ON in WP Admin never 404s
  push('assets/css/blockcraft-animations.css', 'Frontend & Editor Assets', 'css', optCss(generateAnimationsCss(config)));
  push('assets/js/blockcraft-animations.js', 'Frontend & Editor Assets', 'js', optJs(generateAnimationsJs(config)));

  config.customBlocks.forEach((cb) => {
    const slug = cb.slug.replace(/[^a-z0-9-_]/gi, '') || 'custom-block';
    if (cb.scopedFrontendCss.trim()) {
      push(`assets/custom-blocks/${slug}.css`, 'Frontend & Editor Assets', 'css', optCss(cb.scopedFrontendCss));
    }
    if (cb.scopedEditorCss.trim()) {
      push(`assets/custom-blocks/${slug}-editor.css`, 'Frontend & Editor Assets', 'css', optCss(cb.scopedEditorCss));
    }
    if (cb.scopedFrontendJs.trim()) {
      push(`assets/custom-blocks/${slug}.js`, 'Frontend & Editor Assets', 'js', optJs(cb.scopedFrontendJs));
    }
  });

  // Flat-File Code Snippets (FluentSnippets Engine) + Standalone MU Runner
  push('snippet-storage/index.php', 'Flat-File Snippets & MU', 'php', generateSnippetIndexPhp(config.snippets));
  config.snippets.forEach((snip) => {
    const safeSlug = snip.slug.replace(/[^a-z0-9-_]/gi, '') || 'snippet';
    push(`snippet-storage/${safeSlug}.php`, 'Flat-File Snippets & MU', 'php', generateFlatSnippetFile(snip));
  });
  if (config.snippetSettings.enableStandaloneMuPlugin) {
    push(
      'mu-plugins/blockcraft-snippets-standalone.php',
      'Flat-File Snippets & MU',
      'php',
      generateStandaloneMuPluginPhp(config)
    );
  }

  // Theme starter PHP templates + Baked Studio JSON + readme.txt
  config.customBlocks.forEach((cb) => {
    push(`theme-templates-starter/${cb.phpTemplatePath}`, 'Theme Starters & Config', 'php', cb.phpTemplateStarter);
  });
  push('config/studio-defaults.json', 'Theme Starters & Config', 'json', JSON.stringify(config, null, 2));
  push('readme.txt', 'Theme Starters & Config', 'txt', generateReadmeTxt(config));

  return files;
}

export interface PayloadEstimate {
  rawCssBytes: number;
  minCssBytes: number;
  rawJsBytes: number;
  minJsBytes: number;
  totalRawBytes: number;
  totalMinBytes: number;
  savedBytes: number;
  savedPercent: number;
  baseFrontendCssMinBytes: number;
  gutenkitCssMinBytes: number;
  otterCssMinBytes: number;
  gutenkitJsMinBytes: number;
  otterJsMinBytes: number;
  willInlineBaseCss: boolean;
}

export function estimateFrontendPayload(config: StudioConfig): PayloadEstimate {
  const rawBaseCss = compileGlobalStylesCss(config);
  const rawGkCss = generateGutenKitFrontendCss();
  const rawOtterCss = generateOtterProFrontendCss();
  const rawEbCss = generateEssentialBlocksFrontendCss();
  const rawMmCss = generateMegaMenuCss(config);
  const rawAnimCss = config.animations.enabled ? generateAnimationsCss(config) : '';

  const rawFeJs = generateFrontendJs(config);
  const rawGkJs = generateGutenKitModuleJs(config);
  const rawOtterJs = generateOtterModuleJs(config);
  const rawEbJs = generateEssentialBlocksFrontendJs();
  const rawMmJs = generateMegaMenuJs(config);
  const rawAnimJs = config.animations.enabled ? generateAnimationsJs(config) : '';

  const minBaseCss = minifyCss(rawBaseCss);
  const minGkCss = minifyCss(rawGkCss);
  const minOtterCss = minifyCss(rawOtterCss);
  const minEbCss = minifyCss(rawEbCss);
  const minCss =
    minBaseCss +
    minGkCss +
    minOtterCss +
    minEbCss +
    minifyCss(rawMmCss) +
    minifyCss(rawAnimCss);

  const minGkJs = minifyJs(rawGkJs);
  const minOtterJs = minifyJs(rawOtterJs);
  const minEbJs = minifyJs(rawEbJs);
  const minJs =
    minifyJs(rawFeJs) +
    minGkJs +
    minOtterJs +
    minEbJs +
    minifyJs(rawMmJs) +
    minifyJs(rawAnimJs);

  const size = (s: string) => new Blob([s]).size;
  const rawCssBytes = size(rawBaseCss + rawGkCss + rawOtterCss + rawEbCss + rawMmCss + rawAnimCss);
  const minCssBytes = size(minCss);
  const rawJsBytes = size(rawFeJs + rawGkJs + rawOtterJs + rawEbJs + rawMmJs + rawAnimJs);
  const minJsBytes = size(minJs);
  const totalRawBytes = rawCssBytes + rawJsBytes;
  const totalMinBytes = minCssBytes + minJsBytes;
  const savedBytes = Math.max(0, totalRawBytes - totalMinBytes);
  const savedPercent = totalRawBytes > 0 ? Math.round((savedBytes / totalRawBytes) * 100) : 0;
  const useMin = config.performance?.minifyAssets !== false;
  const baseFrontendCssMinBytes = size(useMin ? minBaseCss : rawBaseCss);
  const gutenkitCssMinBytes = size(useMin ? minGkCss : rawGkCss);
  const otterCssMinBytes = size(useMin ? minOtterCss : rawOtterCss);
  const gutenkitJsMinBytes = size(useMin ? minGkJs : rawGkJs);
  const otterJsMinBytes = size(useMin ? minOtterJs : rawOtterJs);
  const thresholdBytes = Math.max(2, Math.min(64, config.performance?.inlineCssThresholdKb ?? 16)) * 1024;
  const willInlineBaseCss = Boolean(config.performance?.smartInlineCss) && baseFrontendCssMinBytes <= thresholdBytes;

  return {
    rawCssBytes,
    minCssBytes,
    rawJsBytes,
    minJsBytes,
    totalRawBytes,
    totalMinBytes,
    savedBytes,
    savedPercent,
    baseFrontendCssMinBytes,
    gutenkitCssMinBytes,
    otterCssMinBytes,
    gutenkitJsMinBytes,
    otterJsMinBytes,
    willInlineBaseCss,
  };
}

export async function buildPluginZipBlob(config: StudioConfig): Promise<Blob> {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const rootFolder = zip.folder(`${config.pluginSlug}-pro`);
  if (!rootFolder) {
    throw new Error('Unable to initialize ZIP root directory.');
  }
  const files = compilePluginFiles(config);
  files.forEach((file) => {
    rootFolder.file(file.path, file.content);
  });
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}
