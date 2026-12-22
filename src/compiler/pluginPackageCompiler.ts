import JSZip from 'jszip';
import { StudioConfig } from '../types/plugin';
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

function generateFrontendJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Vanilla Accessible Frontend Runtime
 * Powers Tabs, Accordion, Carousel, Navigation Drawer, and Overlay Panels.
 * Zero external runtime dependencies; loaded on demand per page.
 */
(function () {
  'use strict';

  function initTabs() {
    document.querySelectorAll('.bc-tabs').forEach(function (root) {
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
        triggers.forEach(function (t, i) {
          t.setAttribute('aria-selected', i === activeIdx ? 'true' : 'false');
          t.tabIndex = i === activeIdx ? 0 : -1;
        });
        panels.forEach(function (p, i) { p.hidden = i !== activeIdx; });
      }
    });
  }

  function initAccordions() {
    document.querySelectorAll('.bc-accordion').forEach(function (root) {
      var allowMultiple = root.getAttribute('data-allow-multiple') === 'true';
      var triggers = Array.from(root.querySelectorAll('.bc-accordion__trigger'));
      triggers.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var expanded = btn.getAttribute('aria-expanded') === 'true';
          var panelId = btn.getAttribute('aria-controls');
          var panel = panelId ? document.getElementById(panelId) : null;
          if (!allowMultiple) {
            triggers.forEach(function (other) {
              if (other !== btn) {
                other.setAttribute('aria-expanded', 'false');
                var otherId = other.getAttribute('aria-controls');
                var otherPanel = otherId ? document.getElementById(otherId) : null;
                if (otherPanel) otherPanel.hidden = true;
              }
            });
          }
          btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
          if (panel) panel.hidden = expanded;
        });
      });
    });
  }

  function initCarousels() {
    document.querySelectorAll('.bc-carousel').forEach(function (root) {
      var track = root.querySelector('.bc-carousel__track');
      var prev = root.querySelector('[data-bc-carousel-prev]');
      var next = root.querySelector('[data-bc-carousel-next]');
      if (!track) return;
      var step = function () { return Math.max(260, track.clientWidth * 0.8); };
      if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    });
  }

  function initOverlays() {
    Array.from(document.querySelectorAll('[data-bc-overlay-panel]')).forEach(function (backdrop) {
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
        lastFocused = document.activeElement;
        backdrop.setAttribute('data-open', 'true');
        if (closeBtn) closeBtn.focus();
      }
      function closeOverlay() {
        backdrop.setAttribute('data-open', 'false');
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
        document.querySelectorAll(triggerValue).forEach(function (el) {
          el.addEventListener('click', function (e) { e.preventDefault(); openOverlay(); });
        });
      } else if (trigger === 'hover' && triggerValue) {
        document.querySelectorAll(triggerValue).forEach(function (el) {
          el.addEventListener('mouseenter', openOverlay);
        });
      } else if (trigger === 'delay') {
        if (!wasDismissed()) {
          window.setTimeout(openOverlay, Math.max(1000, parseInt(triggerValue, 10) || 10000));
        }
      } else if (trigger === 'scroll') {
        var pct = Math.min(95, Math.max(10, parseInt(triggerValue, 10) || 50));
        var fired = false;
        window.addEventListener('scroll', function () {
          if (fired || wasDismissed()) return;
          var scrolled = (window.scrollY / Math.max(1, document.body.scrollHeight - window.innerHeight)) * 100;
          if (scrolled >= pct) { fired = true; openOverlay(); }
        }, { passive: true });
      } else if (trigger === 'exit_intent') {
        var exitFired = false;
        document.addEventListener('mouseleave', function (e) {
          if (!exitFired && !wasDismissed() && e.clientY <= 0) { exitFired = true; openOverlay(); }
        });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    initAccordions();
    initCarousels();
    initOverlays();
  });
})();
`;
}

function generateEditorJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Gutenberg Editor Runtime (WordPress 6.7–${config.wpTestedUpTo})
 * 1) Block Manager: Category Switcher & Embed Variation toggles
 * 2) Lazy Blocks Pro: 30 Controls, Control Conditional Logic, On-Canvas RichText, Parent/Context
 * 3) SEO Bridge: Yoast SEO & Rank Math custom block content indexing
 * 4) Post Meta Box Conditional Logic evaluator
 */
(function (wp) {
  'use strict';
  if (!wp || !wp.blocks || !wp.element || !wp.blockEditor) return;

  var data = window.BlockCraftEditorData || {};
  var el = wp.element.createElement;
  var registerBlockType = wp.blocks.registerBlockType;
  var unregisterBlockVariation = wp.blocks.unregisterBlockVariation;
  var InspectorControls = wp.blockEditor.InspectorControls;
  var RichText = wp.blockEditor.RichText;
  var useBlockProps = wp.blockEditor.useBlockProps;
  var PanelBody = wp.components.PanelBody;
  var TextControl = wp.components.TextControl;
  var TextareaControl = wp.components.TextareaControl;
  var ToggleControl = wp.components.ToggleControl;
  var SelectControl = wp.components.SelectControl;

  // 1. Block Manager: Category Switcher Hook
  var managedBlocks = (data.blockManager && data.blockManager.blocks) || [];
  var categoryOverrides = {};
  managedBlocks.forEach(function (item) {
    if (item.assignedCategory && item.assignedCategory !== item.originalCategory) {
      categoryOverrides[item.name] = item.assignedCategory;
    }
  });
  if (wp.hooks && Object.keys(categoryOverrides).length > 0) {
    wp.hooks.addFilter('blocks.registerBlockType', 'blockcraft/category-switcher', function (settings, name) {
      if (categoryOverrides[name]) {
        return Object.assign({}, settings, { category: categoryOverrides[name] });
      }
      return settings;
    });
  }

  // 2. Block Manager: Embed Variation Governance + Meta Box Conditional Logic
  wp.domReady(function () {
    var embedVariations = (data.blockManager && data.blockManager.embedVariations) || [];
    embedVariations.forEach(function (variation) {
      if (variation.enabled === false) {
        unregisterBlockVariation('core/embed', variation.slug);
      }
    });

    // Conditional Logic for Post Meta Field Groups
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
      wp.hooks.addFilter('rank_math_content', 'blockcraft/seo-indexing', function (content) {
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

  // 4. Custom Block Builder Pro Registration
  var customBlocks = data.customBlocks || [];
  var conditions = [{ label: 'Always Visible', value: '' }].concat(
    (data.conditions || []).map(function (c) { return { label: c.name, value: c.id }; })
  );

  function renderControlField(ctrl, value, onChange) {
    if (ctrl.type === 'divider') return el('hr', { key: ctrl.id, style: { borderTop: '1px solid #e2e8f0', margin: '12px 0' } });
    if (ctrl.type === 'message') return el('p', { key: ctrl.id, style: { fontSize: '12px', color: '#64748b' } }, ctrl.help || ctrl.label);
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
    registerBlockType(ns + '/' + def.slug, {
      apiVersion: 3,
      title: def.title,
      description: def.description,
      category: def.category || 'blockcraft-custom',
      icon: 'layout',
      parent: Array.isArray(def.allowedParentBlocks) && def.allowedParentBlocks.length ? def.allowedParentBlocks : undefined,
      usesContext: Array.isArray(def.usesContext) ? def.usesContext : [],
      edit: function (props) {
        var blockProps = useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', background: '#f8fafc' } });
        var controls = (def.controls || []).filter(function (c) {
          return evaluateFieldLogic(c.conditionalLogic, props.attributes, props.className);
        });
        var contentControls = controls.filter(function (c) { return c.placement === 'content' || c.placement === 'both'; });
        var inspectorControls = controls.filter(function (c) { return c.placement === 'inspector' || c.placement === 'both'; });

        return el(
          wp.element.Fragment,
          null,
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
            ),
            el(
              PanelBody,
              { title: 'Shared Display Condition', initialOpen: false },
              el(SelectControl, {
                label: 'Render-Time Condition',
                value: props.attributes.bcConditionId || '',
                options: conditions,
                onChange: function (val) { props.setAttributes({ bcConditionId: val }); },
              })
            )
          ),
          el(
            'div',
            blockProps,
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
        );
      },
      save: function () { return null; },
    });
  });

  // 5. Universal Lightweight Animations Inspector Panel (ALL Gutenberg Blocks)
  var animCfg = data.animations || {};
  if (animCfg.enabled !== false && wp.hooks && wp.compose && wp.compose.createHigherOrderComponent) {
    wp.hooks.addFilter('blocks.registerBlockType', 'blockcraft/animations-attr', function (settings) {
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
          wp.element.Fragment,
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

    wp.hooks.addFilter('editor.BlockEdit', 'blockcraft/animations-inspector', withBlockCraftAnimations);
  }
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

Unified 5-in-1 WordPress ${config.wpTestedUpTo} suite combining GenerateBlocks Pro (without contact forms), Block Manager, Lazy Blocks Pro, FluentSnippets, and Lightweight Block Animations with zero feature duplication.

== Description ==

1. **GenerateBlocks Pro Suite (Contact Forms Excluded)**
${enabledBlocks}
   Includes Global Styles, Design Tokens, Unified Dynamic Tags, Shared Conditions, Overlay Panels, SVG Asset Library, and Local Patterns.

2. **Block Manager (Editor Governance)**
   Globally disable unwanted core or third-party blocks, toggle embed variations, hide core/theme patterns, and reassign blocks across shared categories.

3. **Lazy Blocks Pro (Custom Blocks & Post Meta)**
   30 field control types (including Posts, Taxonomy, Users, Link, Units, Token Field, Panel, Divider, Message, and Repeaters), Control & Field Conditional Logic, Scoped Per-Block CSS/JS, Parent-Child Block Context, Block Preloading, On-Canvas Rich Text Editing, Yoast SEO & Rank Math indexing, and dual Handlebars + safe PHP Theme Templates.

4. **FluentSnippets (Flat-File Zero-DB Code Snippets)**
   Zero frontend database queries via wp-content/blockcraft-snippets/ flat files and cached index.php map, PHP/HTML/CSS/JS run locations & priority, Shared Conditions targeting, Automatic Fatal-Error Quarantine, Safe Mode URL & wp-config kill switch, [blockcraft_snippet] shortcodes, REST API, and Standalone mu-plugin runner.

5. **Lightweight Block Animations (Universal Gutenberg Support)**
   Adds GPU-composited CSS entrance animations (fade, slide, zoom, bounce, flip, rotate), IntersectionObserver viewport scroll triggering, delay & duration controls, inline Count-Up Number and Typing Text effects, and automatic prefers-reduced-motion accessibility guard across ALL Gutenberg blocks — loaded strictly on demand.

== Installation ==

1. Upload \`${config.pluginSlug}-pro.zip\` via Plugins -> Add New -> Upload Plugin.
2. Activate ${config.pluginName}.
3. Optional Standalone Mode: copy \`mu-plugins/blockcraft-snippets-standalone.php\` to \`wp-content/mu-plugins/\` to run snippets with zero plugin lock-in.

== Changelog ==

= ${config.pluginVersion} =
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
  push('includes/class-category-registry.php', 'Core PHP', 'php', generateCategoryRegistryPhp(config));
  push('includes/class-global-styles.php', 'Core PHP', 'php', generateGlobalStylesPhp(config));
  push('includes/class-dynamic-tags.php', 'Core PHP', 'php', generateDynamicTagsPhp(config));
  push('includes/class-conditions.php', 'Core PHP', 'php', generateConditionsPhp(config));
  push('includes/class-overlays.php', 'Core PHP', 'php', generateOverlaysPhp(config));
  push('includes/class-core-blocks.php', 'Core PHP', 'php', generateCoreBlocksPhp(config));
  push('includes/class-block-manager.php', 'Core PHP', 'php', generateBlockManagerPhp(config));
  push('includes/class-handlebars-engine.php', 'Core PHP', 'php', generateHandlebarsEnginePhp(config));
  push('includes/class-custom-block-builder.php', 'Core PHP', 'php', generateCustomBlockBuilderPhp(config));
  push('includes/class-field-groups.php', 'Core PHP', 'php', generateFieldGroupsPhp(config));
  push('includes/class-snippet-manager.php', 'Core PHP', 'php', generateSnippetManagerPhp(config));
  push('includes/class-animations.php', 'Core PHP', 'php', generateAnimationsPhp(config));
  push('includes/class-admin-page.php', 'Core PHP', 'php', generateAdminPagePhp(config));

  // Block API v3 definitions for every enabled Core & Pro Block
  config.coreBlocks
    .filter((b) => b.enabled)
    .forEach((b) => {
      const shortSlug = b.slug.replace(`${config.pluginSlug}/`, '');
      const blockJson = {
        $schema: 'https://schemas.wp.org/trunk/block.json',
        apiVersion: 3,
        name: b.slug,
        version: config.pluginVersion,
        title: b.name,
        category: b.group === 'pro-interactive' ? 'blockcraft-interactive' : 'blockcraft-layout',
        description: b.description,
        textdomain: config.pluginSlug,
        supports: {
          html: false,
          anchor: true,
          align: ['wide', 'full'],
          customClassName: true,
        },
        attributes: {
          tagName: { type: 'string', default: shortSlug === 'text' ? 'p' : 'div' },
          content: { type: 'string', default: '' },
          url: { type: 'string', default: '' },
          globalStyle: { type: 'string', default: '' },
          bcConditionId: { type: 'string', default: '' },
        },
        style: 'blockcraft-frontend',
        viewScript: b.group === 'pro-interactive' ? 'blockcraft-frontend' : undefined,
      };
      push(`blocks/${shortSlug}/block.json`, 'Blocks (API v3)', 'json', JSON.stringify(blockJson, null, 2));
    });

  // Frontend, Editor & WordPress Admin Assets + Block Animations + Scoped Custom Block Assets
  push('assets/css/blockcraft-frontend.css', 'Frontend & Editor Assets', 'css', compileGlobalStylesCss(config));
  push('assets/js/blockcraft-frontend.js', 'Frontend & Editor Assets', 'js', generateFrontendJs(config));
  push('assets/js/blockcraft-editor.js', 'Frontend & Editor Assets', 'js', generateEditorJs(config));
  push('assets/css/blockcraft-admin.css', 'Frontend & Editor Assets', 'css', generateAdminCss(config));
  push('assets/js/blockcraft-admin.js', 'Frontend & Editor Assets', 'js', generateAdminJs(config));
  if (config.animations.enabled) {
    push('assets/css/blockcraft-animations.css', 'Frontend & Editor Assets', 'css', generateAnimationsCss(config));
    push('assets/js/blockcraft-animations.js', 'Frontend & Editor Assets', 'js', generateAnimationsJs(config));
  }

  config.customBlocks.forEach((cb) => {
    const slug = cb.slug.replace(/[^a-z0-9-_]/gi, '') || 'custom-block';
    if (cb.scopedFrontendCss.trim()) {
      push(`assets/custom-blocks/${slug}.css`, 'Frontend & Editor Assets', 'css', cb.scopedFrontendCss);
    }
    if (cb.scopedEditorCss.trim()) {
      push(`assets/custom-blocks/${slug}-editor.css`, 'Frontend & Editor Assets', 'css', cb.scopedEditorCss);
    }
    if (cb.scopedFrontendJs.trim()) {
      push(`assets/custom-blocks/${slug}.js`, 'Frontend & Editor Assets', 'js', cb.scopedFrontendJs);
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

export async function buildPluginZipBlob(config: StudioConfig): Promise<Blob> {
  const zip = new JSZip();
  const rootFolder = zip.folder(`${config.pluginSlug}-pro`);
  if (!rootFolder) {
    throw new Error('Unable to initialize ZIP root directory.');
  }
  const files = compilePluginFiles(config);
  files.forEach((file) => {
    rootFolder.file(file.path, file.content);
  });
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}
