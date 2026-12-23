/**
 * BlockCraft Pro v3.1.0 — Essential Blocks 3-Tab Inspector, 8-Theme Swatch Picker,
 * Live-Synced Custom Theme Builder & Scoped Style Engine
 *
 * Emits pure ES5-safe WordPress Block API v3 React components and editor CSS for:
 *  - Segmented 3-Tab Inspector Sidebar: [ General | Style | Advanced ]
 *  - 2-Column Visual Theme Swatch Grid for all 8 Built-In Themes + Live-Synced Custom Themes
 *  - Inline "+ New Theme", "Save Current Style as Theme", and "Edit Custom Theme" directly in Gutenberg
 *  - Live <style id="bc-custom-themes-live"> injection into both main document & Gutenberg editor iframe
 *  - Responsive Device Switcher [ Desktop | Tablet | Mobile ] synced with Gutenberg preview store
 *  - [ Normal | Hover ] State Controls + Precision Alignment (text + flex + grid)
 *  - Responsive Visibility (Hide on Desktop / Tablet / Mobile) + Z-Index + Custom Scoped CSS
 */

import { BUILTIN_BLOCK_THEMES } from '../data/blockThemes';

export function generateEssentialBlocksInspectorCss(): string {
  return `
/* Essential Blocks 3-Tab Inspector UI (v3.1.0) */
.bc-eb-tabs{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid #e2e8f0;background:#f8fafc;position:sticky;top:0;z-index:5}
.bc-eb-tab{appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;padding:10px 6px;font-size:11.5px;font-weight:600;color:#475569;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;transition:color .12s ease,border-color .12s ease,background-color .12s ease}
.bc-eb-tab:hover{color:#0f172a;background:#f1f5f9}
.bc-eb-tab.is-active{color:#2563eb;border-bottom-color:#2563eb;background:#fff}
.bc-eb-tab__ico{font-size:14px;line-height:1}

/* Visual Block Theme Swatch Picker */
.bc-th-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px}
.bc-th-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#475569}
.bc-th-actions{display:flex;gap:4px}
.bc-th-mini-btn{appearance:none;border:1px solid #cbd5e1;border-radius:5px;background:#fff;padding:3px 7px;font-size:10.5px;font-weight:600;color:#1e293b;cursor:pointer}
.bc-th-mini-btn:hover{border-color:#2563eb;color:#2563eb;background:#eff6ff}
.bc-th-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-bottom:12px}
.bc-th-swatch{appearance:none;border:1.5px solid #e2e8f0;border-radius:8px;background:#fff;padding:6px;cursor:pointer;display:flex;flex-direction:column;gap:5px;text-align:left;transition:border-color .14s ease,box-shadow .14s ease,transform .14s ease;position:relative;min-width:0}
.bc-th-swatch:hover{border-color:#94a3b8;transform:translateY(-1px)}
.bc-th-swatch.is-active{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.18)}
.bc-th-swatch__viz{width:100%;height:34px;border-radius:5px;padding:5px 6px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.bc-th-swatch__line1{display:block;height:4px;width:62%;border-radius:2px}
.bc-th-swatch__row{display:flex;align-items:center;justify-content:space-between;gap:4px}
.bc-th-swatch__line2{display:block;height:3px;width:44%;border-radius:2px;opacity:.72}
.bc-th-swatch__btn{display:block;height:7px;width:22px;border-radius:3px}
.bc-th-swatch__foot{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0}
.bc-th-swatch__lbl{font-size:11px;font-weight:600;color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bc-th-swatch.is-active .bc-th-swatch__lbl{color:#1d4ed8}
.bc-th-edit-ic{appearance:none;border:0;background:#f1f5f9;color:#475569;border-radius:4px;padding:1px 5px;font-size:10px;font-weight:600;cursor:pointer;flex-shrink:0}
.bc-th-edit-ic:hover{background:#2563eb;color:#fff}

/* Inline Custom Theme Builder */
.bc-th-builder{border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;padding:10px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px}
.bc-th-builder__head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding-bottom:6px;border-bottom:1px solid #e2e8f0}
.bc-th-builder__title{font-size:11.5px;font-weight:700;color:#0f172a}
.bc-th-color-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.bc-th-cfield{display:flex;flex-direction:column;gap:3px;font-size:10.5px;font-weight:600;color:#475569}
.bc-th-cfield__inp{display:flex;align-items:center;gap:5px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;padding:2px 5px}
.bc-th-cfield__inp input[type="color"]{border:0;background:transparent;width:22px;height:20px;padding:0;cursor:pointer}
.bc-th-cfield__inp span{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:#334155}
.bc-th-builder__foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:6px;border-top:1px solid #e2e8f0}
.bc-th-msg{font-size:11px;padding:6px 8px;border-radius:6px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}
.bc-th-msg--err{background:#fef2f2;color:#b91c1c;border-color:#fecaca}

.bc-eb-seg{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;padding:3px;border-radius:8px;background:#f1f5f9;margin-bottom:14px}
.bc-eb-seg__btn{appearance:none;border:0;border-radius:6px;padding:6px 8px;font-size:11.5px;font-weight:600;color:#475569;background:transparent;cursor:pointer;transition:background-color .12s ease,color .12s ease,box-shadow .12s ease}
.bc-eb-seg__btn.is-active{background:#fff;color:#0f172a;box-shadow:0 1px 2px rgba(15,23,42,.1)}
.bc-eb-dev-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.bc-eb-dev-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#475569}
.bc-eb-dev-bar{display:inline-flex;align-items:center;gap:2px;background:#f1f5f9;padding:2px;border-radius:6px}
.bc-eb-dev-btn{appearance:none;border:0;background:transparent;border-radius:4px;padding:3px 7px;font-size:11px;font-weight:600;color:#475569;cursor:pointer}
.bc-eb-dev-btn.is-active{background:#fff;color:#2563eb;box-shadow:0 1px 2px rgba(15,23,42,.08)}
.bc-eb-align-row{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:14px}
.bc-eb-align-btn{appearance:none;border:1px solid #cbd5e1;border-radius:6px;background:#fff;padding:5px 4px;font-size:11px;font-weight:600;color:#475569;cursor:pointer}
.bc-eb-align-btn.is-active{border-color:#2563eb;background:#eff6ff;color:#1d4ed8}
.bc-eb-color-row{margin-bottom:14px}
.bc-eb-reset-row{display:flex;justify-content:flex-end;margin-top:8px}
.bc-eb-hidden-badge{position:absolute;top:6px;left:6px;z-index:12;background:#0f172a;color:#fff;font-size:10px;font-weight:600;padding:2px 7px;border-radius:4px;letter-spacing:.02em;pointer-events:none}
.editor-styles-wrapper .bc-eb-is-dimmed{opacity:.42;outline:1.5px dashed #94a3b8;outline-offset:2px;position:relative}
.editor-styles-wrapper .bc-eb-row.is-empty-el,.editor-styles-wrapper .bc-eb-flex.is-empty-el{border:1.5px dashed #cbd5e1;border-radius:10px;padding:18px;background:#f8fafc;min-height:64px}
`;
}

export function generateEssentialBlocksInspectorJs(): string {
  const builtinThemesJson = JSON.stringify(BUILTIN_BLOCK_THEMES);

  return `
  // ---------------------------------------------------------------------------
  // BlockCraft Pro v3.1.0 — 8 Curated Themes + Live-Synced Custom Theme Engine
  // + 3-Tab Inspector (General | Style | Advanced) & Scoped CSS Injector
  // ---------------------------------------------------------------------------
  var BC_BUILTIN_THEMES = ${builtinThemesJson};

  var BC_LEGACY_PRESET_MAP = {
    'preset-1': 'clean',
    'preset-2': 'soft-card',
    'preset-3': 'gradient',
  };

  var EB_SHADOW_MAP = {
    none: 'none',
    soft: '0 6px 20px rgba(15,23,42,.07)',
    elevated: '0 14px 34px rgba(15,23,42,.14)',
    strong: '0 22px 48px rgba(15,23,42,.22)',
    crisp: '4px 4px 0 rgba(15,23,42,.12)',
    inset: 'inset 0 2px 8px rgba(15,23,42,.08)',
  };

  var BC_THEME_FONT_MAP = {
    inherit: 'inherit',
    sans: 'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',
    serif: 'Georgia,"Times New Roman",Cambria,serif',
    mono: 'ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace',
  };

  function bcNormalizePresetSlug(val) {
    var s = String(val || 'clean');
    return BC_LEGACY_PRESET_MAP[s] || s;
  }

  function bcSanitizeHex(v, fb) {
    var s = String(v || '').trim();
    return new RegExp('^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$').test(s) ? s : fb;
  }

  function bcCompileCustomThemeCss(t) {
    if (!t || !t.slug) return '';
    var slug = String(t.slug).toLowerCase().replace(new RegExp('[^a-z0-9_-]', 'g'), '');
    if (!slug) return '';
    var sel = '[class*="bc-preset-"].bc-preset-custom-' + slug;
    var bg = bcSanitizeHex(t.surfaceBg, '#ffffff');
    var card = bcSanitizeHex(t.cardBg, '#ffffff');
    var text = bcSanitizeHex(t.textColor, '#0f172a');
    var muted = bcSanitizeHex(t.mutedColor, '#475569');
    var accent = bcSanitizeHex(t.accentColor, '#2563eb');
    var btnText = bcSanitizeHex(t.buttonTextColor, '#ffffff');
    var border = bcSanitizeHex(t.borderColor, '#e2e8f0');
    var gradEnd = bcSanitizeHex(t.gradientEnd, '#0f172a');
    var bw = Math.max(0, Math.min(6, Number(t.borderWidth !== undefined ? t.borderWidth : 1) || 0));
    var rad = Math.max(0, Math.min(40, Number(t.borderRadius !== undefined ? t.borderRadius : 12) || 0));
    var pad = Math.max(0, Math.min(64, Number(t.padding !== undefined ? t.padding : 24) || 0));
    var sh = EB_SHADOW_MAP[t.shadow] || 'none';
    var ft = BC_THEME_FONT_MAP[t.fontStyle] || 'inherit';
    var mode = t.mode === 'dark' ? 'dark' : 'light';
    var bgDecl = t.gradientEnabled ? ('linear-gradient(135deg,' + bg + ',' + gradEnd + ')') : bg;
    var secCol = mode === 'dark' ? text : accent;
    var secBdr = mode === 'dark' ? border : accent;
    var mixPct = mode === 'dark' ? '22%' : '12%';

    var css = sel + '{--bc-th-bg:' + bg + ';--bc-th-card:' + card + ';--bc-th-text:' + text + ';--bc-th-muted:' + muted + ';--bc-th-border:' + border + ';--bc-th-accent:' + accent + ';--bc-accent:' + accent + ';--bc-th-btn-text:' + btnText + ';--bc-th-radius:' + rad + 'px;--bc-th-shadow:' + sh + ';background:' + bgDecl + ';color:' + text + ';border:' + (bw > 0 ? bw + 'px solid ' + border : '0 solid transparent') + ';border-radius:' + rad + 'px;box-shadow:' + sh + ';padding:' + pad + 'px;font-family:' + ft + ';transition:transform 180ms cubic-bezier(0.16,1,0.3,1),box-shadow 180ms ease,border-color 180ms ease;}';
    css += sel + ' :where(h1,h2,h3,h4,h5,h6,strong,.bc-eb-cta__title,.bc-eb-notice__title,.bc-eb-icard__title,.bc-eb-stack__title,.bc-eb-toc__title,.bc-eb-woo-title,.bc-post-card__title,.bc-price__name,.bc-price__val,.bc-ff__num,.bc-cd__num,.bc-rc__title,.bc-accordion__trigger,.bc-tabs__trigger){color:' + text + ';}';
    css += sel + ' :where(p,li,small,figcaption,.bc-eb-cta__desc,.bc-eb-notice__msg,.bc-eb-icard__desc,.bc-eb-stack__desc,.bc-eb-ts-quote,.bc-post-card__excerpt,.bc-post-card__meta,.bc-team__role,.bc-team__bio,.bc-price__per,.bc-ff__lbl,.bc-cd__lbl,.bc-eb-toc__list a,.bc-stripe__note){color:' + muted + ';}';
    css += sel + ' :where(.bc-eb-icard,.bc-eb-ts-card,.bc-eb-stack__card,.bc-eb-woo-card,.bc-post-card,.bc-icon-box,.bc-img-box,.bc-price,.bc-team,.bc-testi,.bc-ff,.bc-hours,.bc-cd__cell,.bc-pr,.bc-rc,.bc-stripe,.bc-eb-tax__item,.bc-post-tab__item){background:' + card + ';color:' + text + ';border-color:' + border + ';border-radius:max(6px,calc(' + rad + 'px - 4px));}';
    css += sel + ' :where(.bc-eb-cta__btn,.bc-eb-woo-btn,.bc-gk-btn--primary,.bc-creative-btn,.bc-rc__cta,.bc-btn-primary){background:' + accent + ';color:' + btnText + ';border-color:' + accent + ';}';
    css += sel + ' :where(.bc-eb-cta__btn--sec,.bc-gk-btn--outline,.bc-share__btn,.bc-eb-toc__toggle){background:transparent;color:' + secCol + ';border-color:' + secBdr + ';}';
    css += sel + ' :where(.bc-eb-cta__badge,.bc-eb-icard__badge,.bc-eb-stack__badge,.bc-eb-tax__cnt,.bc-price__badge,.bc-ticker__badge,.bc-rc__tag){background:color-mix(in srgb,' + accent + ' ' + mixPct + ',transparent);color:' + secCol + ';}';
    css += sel + ' :where(.bc-tabs__list,.bc-accordion__item,table,th,td,hr,.bc-search__input){border-color:' + border + ';}';
    if (t.layoutVariant === 'centered') {
      css += sel + '{text-align:center;}' + sel + '.bc-eb-cta,' + sel + '.bc-icon-box,' + sel + '.bc-testi,' + sel + '.bc-team,' + sel + '.bc-ff,' + sel + '.bc-price{align-items:center;text-align:center;}' + sel + ' :where(.bc-eb-cta__acts,.bc-dual-btn,.bc-social-icons,.bc-share,.bc-eb-tax,.bc-logos){justify-content:center;}';
    } else if (t.layoutVariant === 'horizontal') {
      css += sel + '.bc-eb-cta{flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;text-align:left;}' + sel + '.bc-eb-cta .bc-eb-cta__body{flex:1 1 300px;}' + sel + '.bc-icon-box{display:flex;flex-direction:row;align-items:flex-start;gap:16px;text-align:left;}';
    } else if (t.layoutVariant === 'editorial') {
      css += sel + ' :where(h1,h2,h3,h4,.bc-eb-cta__title,.bc-eb-icard__title,.bc-eb-stack__title,.bc-price__name,.bc-rc__title){font-family:Georgia,"Times New Roman",Cambria,serif;letter-spacing:-0.015em;}';
    }
    if (t.hoverEffect === 'lift') {
      css += '@media (hover:hover){' + sel + ':hover{transform:translateY(-4px);box-shadow:0 16px 36px rgba(15,23,42,0.14);}}';
    } else if (t.hoverEffect === 'glow') {
      css += '@media (hover:hover){' + sel + ':hover{border-color:' + accent + ';box-shadow:0 0 0 3px color-mix(in srgb,' + accent + ' 24%,transparent);}}';
    } else if (t.hoverEffect === 'scale') {
      css += '@media (hover:hover){' + sel + ':hover{transform:scale(1.015);box-shadow:0 14px 30px rgba(15,23,42,0.12);}}';
    }
    return css;
  }

  function bcInjectStyleIntoDoc(doc, id, css) {
    if (!doc || !doc.head) return;
    var tag = doc.getElementById(id);
    if (!tag) {
      tag = doc.createElement('style');
      tag.id = id;
      doc.head.appendChild(tag);
    }
    if (tag.textContent !== css) {
      tag.textContent = css;
    }
  }

  function bcSyncCustomThemesStyle(themes) {
    var list = Array.isArray(themes) ? themes : [];
    var css = list.map(bcCompileCustomThemeCss).filter(Boolean).join('\\n');
    bcInjectStyleIntoDoc(document, 'bc-custom-themes-live', css);
    try {
      var iframes = document.querySelectorAll('iframe[name="editor-canvas"], iframe.edit-site-visual-editor__editor-canvas');
      for (var i = 0; i < iframes.length; i++) {
        var fDoc = iframes[i].contentDocument || (iframes[i].contentWindow && iframes[i].contentWindow.document);
        if (fDoc) bcInjectStyleIntoDoc(fDoc, 'bc-custom-themes-live', css);
      }
    } catch (_e) {}
  }

  function bcGetCustomThemes() {
    var d = window.BlockCraftEditorData || {};
    return Array.isArray(d.blockThemes) ? d.blockThemes : [];
  }

  // Sync bundled/saved custom themes into main doc + Gutenberg iframe on startup & after canvas loads
  if (typeof window !== 'undefined') {
    bcSyncCustomThemesStyle(bcGetCustomThemes());
    setTimeout(function () { bcSyncCustomThemesStyle(bcGetCustomThemes()); }, 900);
    setTimeout(function () { bcSyncCustomThemesStyle(bcGetCustomThemes()); }, 2400);
  }

  function bcEbScopeClass(clientId) {
    var raw = String(clientId || 'ed').replace(new RegExp('[^a-zA-Z0-9]', 'g'), '').slice(0, 10);
    return 'bc-eb-' + (raw || 'blk');
  }

  function bcGetEditorDevice() {
    try {
      if (wp.data && wp.data.select) {
        var ed = wp.data.select('core/editor');
        if (ed && typeof ed.getDeviceType === 'function') {
          return String(ed.getDeviceType() || 'Desktop').toLowerCase();
        }
        var ep = wp.data.select('core/edit-post');
        if (ep && typeof ep.__experimentalGetPreviewDeviceType === 'function') {
          return String(ep.__experimentalGetPreviewDeviceType() || 'Desktop').toLowerCase();
        }
      }
    } catch (_e) {}
    return 'desktop';
  }

  function bcSetEditorDevice(dev) {
    var cap = dev === 'tablet' ? 'Tablet' : (dev === 'mobile' ? 'Mobile' : 'Desktop');
    try {
      if (wp.data && wp.data.dispatch) {
        var ed = wp.data.dispatch('core/editor');
        if (ed && typeof ed.setDeviceType === 'function') {
          ed.setDeviceType(cap);
          return;
        }
        var ep = wp.data.dispatch('core/edit-post');
        if (ep && typeof ep.__experimentalSetPreviewDeviceType === 'function') {
          ep.__experimentalSetPreviewDeviceType(cap);
        }
      }
    } catch (_e) {}
  }

  function bcBuildEbScopedCss(scopeClass, ebStyle, deviceOverride) {
    var st = ebStyle && typeof ebStyle === 'object' ? ebStyle : {};
    var sel = '.' + scopeClass;
    var baseRules = [];
    var hoverRules = [];
    var tabletRules = [];
    var mobileRules = [];
    var flexMap = { left: 'flex-start', center: 'center', right: 'flex-end' };

    if (st.bg) baseRules.push('background-color:' + st.bg + '!important');
    if (st.color) baseRules.push('color:' + st.color + '!important');
    if (st.borderColor) baseRules.push('border-color:' + st.borderColor + '!important');
    if (st.borderWidth !== undefined && st.borderWidth !== '' && Number(st.borderWidth) >= 0) {
      baseRules.push('border-width:' + Number(st.borderWidth) + 'px!important');
      if (Number(st.borderWidth) > 0) baseRules.push('border-style:solid!important');
    }
    if (st.borderRadius !== undefined && st.borderRadius !== '' && Number(st.borderRadius) >= 0) {
      baseRules.push('border-radius:' + Number(st.borderRadius) + 'px!important');
    }
    if (st.boxShadow && EB_SHADOW_MAP[st.boxShadow]) {
      baseRules.push('box-shadow:' + EB_SHADOW_MAP[st.boxShadow] + '!important');
    }
    if (st.zIndex !== undefined && st.zIndex !== '' && !isNaN(Number(st.zIndex))) {
      baseRules.push('position:relative;z-index:' + Number(st.zIndex));
    }
    if (st.overflow && st.overflow !== 'default') {
      baseRules.push('overflow:' + st.overflow);
    }

    // Desktop responsive values
    if (st.padDesktop !== undefined && st.padDesktop !== '') baseRules.push('padding:' + Number(st.padDesktop) + 'px!important');
    if (st.marDesktop !== undefined && st.marDesktop !== '') baseRules.push('margin-top:' + Number(st.marDesktop) + 'px!important;margin-bottom:' + Number(st.marDesktop) + 'px!important');
    if (st.fontDesktop !== undefined && st.fontDesktop !== '' && Number(st.fontDesktop) > 0) baseRules.push('font-size:' + Number(st.fontDesktop) + 'px!important');
    if (st.alignDesktop && flexMap[st.alignDesktop]) {
      baseRules.push('text-align:' + st.alignDesktop + '!important');
      baseRules.push('align-items:' + flexMap[st.alignDesktop]);
      baseRules.push('justify-content:' + flexMap[st.alignDesktop]);
    }

    // Tablet overrides
    if (st.padTablet !== undefined && st.padTablet !== '') tabletRules.push('padding:' + Number(st.padTablet) + 'px!important');
    if (st.marTablet !== undefined && st.marTablet !== '') tabletRules.push('margin-top:' + Number(st.marTablet) + 'px!important;margin-bottom:' + Number(st.marTablet) + 'px!important');
    if (st.fontTablet !== undefined && st.fontTablet !== '' && Number(st.fontTablet) > 0) tabletRules.push('font-size:' + Number(st.fontTablet) + 'px!important');
    if (st.alignTablet && flexMap[st.alignTablet]) {
      tabletRules.push('text-align:' + st.alignTablet + '!important');
      tabletRules.push('align-items:' + flexMap[st.alignTablet]);
      tabletRules.push('justify-content:' + flexMap[st.alignTablet]);
    }

    // Mobile overrides
    if (st.padMobile !== undefined && st.padMobile !== '') mobileRules.push('padding:' + Number(st.padMobile) + 'px!important');
    if (st.marMobile !== undefined && st.marMobile !== '') mobileRules.push('margin-top:' + Number(st.marMobile) + 'px!important;margin-bottom:' + Number(st.marMobile) + 'px!important');
    if (st.fontMobile !== undefined && st.fontMobile !== '' && Number(st.fontMobile) > 0) mobileRules.push('font-size:' + Number(st.fontMobile) + 'px!important');
    if (st.alignMobile && flexMap[st.alignMobile]) {
      mobileRules.push('text-align:' + st.alignMobile + '!important');
      mobileRules.push('align-items:' + flexMap[st.alignMobile]);
      mobileRules.push('justify-content:' + flexMap[st.alignMobile]);
    }

    // Hover state rules
    var trMs = Number(st.transitionMs || 220);
    if (st.hoverBg) hoverRules.push('background-color:' + st.hoverBg + '!important');
    if (st.hoverColor) hoverRules.push('color:' + st.hoverColor + '!important');
    if (st.hoverBorderColor) hoverRules.push('border-color:' + st.hoverBorderColor + '!important');
    if (st.hoverShadow && EB_SHADOW_MAP[st.hoverShadow]) hoverRules.push('box-shadow:' + EB_SHADOW_MAP[st.hoverShadow] + '!important');
    var transforms = [];
    if (st.hoverLift && Number(st.hoverLift) !== 0) transforms.push('translateY(' + Number(st.hoverLift) + 'px)');
    if (st.hoverScale && Number(st.hoverScale) !== 100) transforms.push('scale(' + (Number(st.hoverScale) / 100).toFixed(2) + ')');
    if (transforms.length) hoverRules.push('transform:' + transforms.join(' ') + '!important');
    if (hoverRules.length) {
      baseRules.push('transition:all ' + Math.max(50, Math.min(1200, trMs)) + 'ms ease');
    }

    var css = '';
    if (baseRules.length) css += sel + '{' + baseRules.join(';') + '}';
    if (deviceOverride === 'tablet' && tabletRules.length) {
      css += sel + '{' + tabletRules.join(';') + '}';
    } else if (deviceOverride === 'mobile') {
      if (tabletRules.length) css += sel + '{' + tabletRules.join(';') + '}';
      if (mobileRules.length) css += sel + '{' + mobileRules.join(';') + '}';
    } else {
      if (tabletRules.length) css += '@media (max-width:1024px){' + sel + '{' + tabletRules.join(';') + '}}';
      if (mobileRules.length) css += '@media (max-width:767px){' + sel + '{' + mobileRules.join(';') + '}}';
    }
    if (hoverRules.length) css += sel + ':hover{' + hoverRules.join(';') + '}';
    if (st.customCss && String(st.customCss).trim()) {
      var safeCustom = String(st.customCss).replace(new RegExp('<\\/?style[^>]*>', 'gi'), '');
      css += safeCustom.replace(new RegExp('\\bselector\\b', 'g'), sel);
    }
    return css;
  }

  function BcEbStyleTag(props) {
    var scopeClass = bcEbScopeClass(props.clientId);
    var device = bcGetEditorDevice();
    var css = bcBuildEbScopedCss(scopeClass, props.ebStyle, device);
    if (!css) return null;
    return el('style', { 'data-bc-eb-style': scopeClass }, css);
  }

  function bcEbIsHiddenForDevice(ebStyle) {
    var st = ebStyle && typeof ebStyle === 'object' ? ebStyle : {};
    var dev = bcGetEditorDevice();
    if (dev === 'tablet' && st.hideTablet) return 'Tablet';
    if (dev === 'mobile' && st.hideMobile) return 'Mobile';
    if (dev === 'desktop' && st.hideDesktop) return 'Desktop';
    return '';
  }

  function BcDeviceToggle(props) {
    var active = props.device || 'desktop';
    var setDev = function (d) {
      props.onChange(d);
      bcSetEditorDevice(d);
    };
    return el('div', { className: 'bc-eb-dev-head' },
      el('span', { className: 'bc-eb-dev-title' }, props.label || 'Responsive'),
      el('div', { className: 'bc-eb-dev-bar', role: 'group', 'aria-label': 'Device Breakpoint' },
        [
          ['desktop', 'Desktop'],
          ['tablet', 'Tablet'],
          ['mobile', 'Mobile'],
        ].map(function (item) {
          return el('button', {
            key: item[0],
            type: 'button',
            className: 'bc-eb-dev-btn' + (active === item[0] ? ' is-active' : ''),
            onClick: function () { setDev(item[0]); },
          }, item[1]);
        })
      )
    );
  }

  function BcPresetPicker(props) {
    var current = bcNormalizePresetSlug(props.value || 'clean');
    var ebStyle = props.ebStyle || {};
    var accentAttr = props.accentColor || '';
    var data = window.BlockCraftEditorData || {};
    var canManage = Boolean(data.canManageThemes);

    var _customs = useState(bcGetCustomThemes());
    var customThemes = _customs[0];
    var setCustomThemes = _customs[1];

    var _editing = useState(null);
    var editingTheme = _editing[0];
    var setEditingTheme = _editing[1];

    var _saving = useState(false);
    var saving = _saving[0];
    var setSaving = _saving[1];

    var _feedback = useState(null);
    var feedback = _feedback[0];
    var setFeedback = _feedback[1];

    useEffect(function () {
      var onSync = function (ev) {
        var next = (ev && ev.detail && Array.isArray(ev.detail)) ? ev.detail : bcGetCustomThemes();
        setCustomThemes(next);
        bcSyncCustomThemesStyle(next);
      };
      window.addEventListener('blockcraft:themes-updated', onSync);
      bcSyncCustomThemesStyle(bcGetCustomThemes());
      return function () { window.removeEventListener('blockcraft:themes-updated', onSync); };
    }, []);

    var openNewTheme = function (seedFromCurrent) {
      var idx = customThemes.length + 1;
      var base = {
        id: 'custom-theme-' + Date.now(),
        slug: 'brand-theme-' + idx,
        name: 'Brand Theme ' + idx,
        description: 'Live-synced custom block theme.',
        isBuiltIn: false,
        mode: 'light',
        surfaceBg: (seedFromCurrent && ebStyle.bg) ? ebStyle.bg : '#f8fafc',
        cardBg: '#ffffff',
        textColor: (seedFromCurrent && ebStyle.color) ? ebStyle.color : '#0f172a',
        mutedColor: '#475569',
        accentColor: (seedFromCurrent && accentAttr) ? accentAttr : '#2563eb',
        buttonTextColor: '#ffffff',
        borderColor: (seedFromCurrent && ebStyle.borderColor) ? ebStyle.borderColor : '#cbd5e1',
        borderWidth: (seedFromCurrent && ebStyle.borderWidth !== undefined && ebStyle.borderWidth !== '') ? Number(ebStyle.borderWidth) : 1,
        borderRadius: (seedFromCurrent && ebStyle.borderRadius !== undefined && ebStyle.borderRadius !== '') ? Number(ebStyle.borderRadius) : 12,
        shadow: (seedFromCurrent && ebStyle.boxShadow && ebStyle.boxShadow !== 'inset') ? ebStyle.boxShadow : 'soft',
        padding: (seedFromCurrent && ebStyle.padDesktop !== undefined && ebStyle.padDesktop !== '') ? Number(ebStyle.padDesktop) : 24,
        layoutVariant: 'default',
        fontStyle: 'sans',
        gradientEnabled: false,
        gradientEnd: '#1e293b',
        hoverEffect: 'lift',
      };
      setFeedback(null);
      setEditingTheme(base);
    };

    var patchDraft = function (patch) {
      if (!editingTheme) return;
      var next = Object.assign({}, editingTheme, patch);
      setEditingTheme(next);
      // Preview live on the canvas immediately while editing!
      var previewList = customThemes.filter(function (x) { return x.id !== next.id && x.slug !== next.slug; }).concat([next]);
      bcSyncCustomThemesStyle(previewList);
    };

    var saveDraft = function () {
      if (!editingTheme || !data.restUrl) {
        setFeedback({ type: 'err', text: 'REST endpoint unavailable. Save themes in BlockCraft Admin.' });
        return;
      }
      var cleanSlug = String(editingTheme.slug || editingTheme.name || 'custom')
        .toLowerCase()
        .replace(new RegExp('[^a-z0-9-]+', 'g'), '-')
        .replace(new RegExp('^-+|-+$', 'g'), '') || ('theme-' + Date.now());
      var payload = Object.assign({}, editingTheme, { slug: cleanSlug, isBuiltIn: false });
      setSaving(true);
      setFeedback(null);
      fetch(data.restUrl + '/themes', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-WP-Nonce': data.nonce || '',
        },
        body: JSON.stringify(payload),
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
        .then(function (res) {
          setSaving(false);
          if (!res.ok || !res.data || !res.data.ok) {
            setFeedback({ type: 'err', text: (res.data && res.data.message) ? res.data.message : 'Unable to save custom theme.' });
            return;
          }
          var nextList = Array.isArray(res.data.blockThemes) ? res.data.blockThemes : customThemes;
          if (window.BlockCraftEditorData) window.BlockCraftEditorData.blockThemes = nextList;
          setCustomThemes(nextList);
          bcSyncCustomThemesStyle(nextList);
          window.dispatchEvent(new CustomEvent('blockcraft:themes-updated', { detail: nextList }));
          var savedSlug = (res.data.theme && res.data.theme.slug) ? res.data.theme.slug : cleanSlug;
          props.onChange('custom-' + savedSlug);
          setEditingTheme(null);
          setFeedback({ type: 'ok', text: 'Theme saved and synced across all blocks.' });
        })
        .catch(function () {
          setSaving(false);
          setFeedback({ type: 'err', text: 'Network error while saving theme. Please try again.' });
        });
    };

    var deleteDraft = function (themeId) {
      if (!data.restUrl || !themeId) return;
      setSaving(true);
      fetch(data.restUrl + '/themes/' + encodeURIComponent(themeId), {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'X-WP-Nonce': data.nonce || '' },
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, data: j }; }); })
        .then(function (res) {
          setSaving(false);
          if (!res.ok || !res.data || !res.data.ok) {
            setFeedback({ type: 'err', text: (res.data && res.data.message) ? res.data.message : 'Unable to delete theme.' });
            return;
          }
          var nextList = Array.isArray(res.data.blockThemes) ? res.data.blockThemes : [];
          if (window.BlockCraftEditorData) window.BlockCraftEditorData.blockThemes = nextList;
          setCustomThemes(nextList);
          bcSyncCustomThemesStyle(nextList);
          window.dispatchEvent(new CustomEvent('blockcraft:themes-updated', { detail: nextList }));
          setEditingTheme(null);
          props.onChange('clean');
          setFeedback({ type: 'ok', text: 'Custom theme deleted.' });
        })
        .catch(function () {
          setSaving(false);
          setFeedback({ type: 'err', text: 'Network error while deleting theme.' });
        });
    };

    var renderSwatch = function (theme, isCustom) {
      var valSlug = isCustom ? ('custom-' + theme.slug) : theme.slug;
      var isOn = current === valSlug;
      var vizBg = theme.gradientEnabled
        ? ('linear-gradient(135deg,' + theme.surfaceBg + ',' + (theme.gradientEnd || '#0f172a') + ')')
        : (theme.slug === 'glass' && !isCustom ? 'linear-gradient(135deg,#e0f2fe,#f8fafc)' : theme.surfaceBg);
      return el('div', {
        key: valSlug,
        className: 'bc-th-swatch' + (isOn ? ' is-active' : ''),
        role: 'button',
        tabIndex: 0,
        'aria-pressed': isOn ? 'true' : 'false',
        onClick: function () { props.onChange(valSlug); },
        onKeyDown: function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            props.onChange(valSlug);
          }
        },
      },
        el('div', {
          className: 'bc-th-swatch__viz',
          style: {
            background: vizBg,
            border: (Number(theme.borderWidth) > 0 ? Math.min(2, Number(theme.borderWidth)) + 'px solid ' + theme.borderColor : '1px solid rgba(15,23,42,.12)'),
          },
        },
          el('span', { className: 'bc-th-swatch__line1', style: { background: theme.textColor } }),
          el('div', { className: 'bc-th-swatch__row' },
            el('span', { className: 'bc-th-swatch__line2', style: { background: theme.mutedColor } }),
            el('span', { className: 'bc-th-swatch__btn', style: { background: theme.accentColor } })
          )
        ),
        el('div', { className: 'bc-th-swatch__foot' },
          el('span', { className: 'bc-th-swatch__lbl', title: theme.name }, theme.name),
          isCustom && canManage && el('button', {
            type: 'button',
            className: 'bc-th-edit-ic',
            onClick: function (e) {
              e.stopPropagation();
              setFeedback(null);
              setEditingTheme(Object.assign({}, theme));
            },
          }, 'Edit')
        )
      );
    };

    var colorInput = function (label, key) {
      var val = (editingTheme && editingTheme[key]) ? editingTheme[key] : '#ffffff';
      return el('label', { className: 'bc-th-cfield' },
        label,
        el('span', { className: 'bc-th-cfield__inp' },
          el('input', {
            type: 'color',
            value: bcSanitizeHex(val, '#ffffff'),
            onChange: function (e) {
              var p = {};
              p[key] = e.target.value;
              patchDraft(p);
            },
          }),
          el('span', null, val)
        )
      );
    };

    return el('div', null,
      el('div', { className: 'bc-th-head' },
        el('span', { className: 'bc-th-title' }, 'Block Theme (8 Built-In)'),
        canManage && el('div', { className: 'bc-th-actions' },
          el('button', {
            type: 'button',
            className: 'bc-th-mini-btn',
            onClick: function () { openNewTheme(false); },
          }, '+ New'),
          el('button', {
            type: 'button',
            className: 'bc-th-mini-btn',
            title: 'Create a custom theme from this block current Style overrides',
            onClick: function () { openNewTheme(true); },
          }, 'Save Style')
        )
      ),

      feedback && el('div', { className: 'bc-th-msg' + (feedback.type === 'err' ? ' bc-th-msg--err' : '') }, feedback.text),

      editingTheme && el('div', { className: 'bc-th-builder' },
        el('div', { className: 'bc-th-builder__head' },
          el('span', { className: 'bc-th-builder__title' }, 'Custom Theme Editor (Live-Synced)'),
          el('button', {
            type: 'button',
            className: 'bc-th-mini-btn',
            onClick: function () {
              setEditingTheme(null);
              bcSyncCustomThemesStyle(customThemes);
            },
          }, 'Close')
        ),
        el(TextControl, {
          label: 'Theme Name',
          value: editingTheme.name || '',
          onChange: function (v) {
            var nextSlug = customThemes.some(function (x) { return x.id === editingTheme.id; })
              ? editingTheme.slug
              : String(v || '').toLowerCase().replace(new RegExp('[^a-z0-9]+', 'g'), '-').replace(new RegExp('^-+|-+$', 'g'), '');
            patchDraft({ name: v, slug: nextSlug || editingTheme.slug });
          },
        }),
        el(SelectControl, {
          label: 'Surface Mode',
          value: editingTheme.mode || 'light',
          options: [
            { label: 'Light Mode', value: 'light' },
            { label: 'Dark Mode', value: 'dark' },
          ],
          onChange: function (v) { patchDraft({ mode: v }); },
        }),
        el('div', { className: 'bc-th-color-grid' },
          colorInput('Surface Bg', 'surfaceBg'),
          colorInput('Card Bg', 'cardBg'),
          colorInput('Text Color', 'textColor'),
          colorInput('Muted Text', 'mutedColor'),
          colorInput('Accent', 'accentColor'),
          colorInput('Button Text', 'buttonTextColor'),
          colorInput('Border', 'borderColor'),
          editingTheme.gradientEnabled ? colorInput('Gradient End', 'gradientEnd') : null
        ),
        el(ToggleControl, {
          label: 'Diagonal Gradient Background',
          checked: Boolean(editingTheme.gradientEnabled),
          onChange: function (v) { patchDraft({ gradientEnabled: Boolean(v) }); },
        }),
        RangeControl && el(RangeControl, {
          label: 'Border Width (px)',
          min: 0,
          max: 6,
          value: Number(editingTheme.borderWidth || 0),
          onChange: function (v) { patchDraft({ borderWidth: v }); },
        }),
        RangeControl && el(RangeControl, {
          label: 'Border Radius (px)',
          min: 0,
          max: 40,
          value: Number(editingTheme.borderRadius || 0),
          onChange: function (v) { patchDraft({ borderRadius: v }); },
        }),
        RangeControl && el(RangeControl, {
          label: 'Inner Padding (px)',
          min: 0,
          max: 64,
          value: Number(editingTheme.padding || 20),
          onChange: function (v) { patchDraft({ padding: v }); },
        }),
        el(SelectControl, {
          label: 'Shadow Depth',
          value: editingTheme.shadow || 'soft',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Soft Card', value: 'soft' },
            { label: 'Elevated', value: 'elevated' },
            { label: 'Strong Depth', value: 'strong' },
            { label: 'Crisp Offset', value: 'crisp' },
          ],
          onChange: function (v) { patchDraft({ shadow: v }); },
        }),
        el(SelectControl, {
          label: 'Layout Rhythm',
          value: editingTheme.layoutVariant || 'default',
          options: [
            { label: 'Default Flow', value: 'default' },
            { label: 'Centered Stack', value: 'centered' },
            { label: 'Horizontal Split', value: 'horizontal' },
            { label: 'Editorial Serif', value: 'editorial' },
          ],
          onChange: function (v) { patchDraft({ layoutVariant: v }); },
        }),
        el(SelectControl, {
          label: 'Hover Motion',
          value: editingTheme.hoverEffect || 'none',
          options: [
            { label: 'None', value: 'none' },
            { label: 'Lift on Hover', value: 'lift' },
            { label: 'Accent Glow', value: 'glow' },
            { label: 'Subtle Scale', value: 'scale' },
          ],
          onChange: function (v) { patchDraft({ hoverEffect: v }); },
        }),
        el('div', { className: 'bc-th-builder__foot' },
          customThemes.some(function (x) { return x.id === editingTheme.id; })
            ? el(Button, {
                variant: 'tertiary',
                isDestructive: true,
                size: 'small',
                disabled: saving,
                onClick: function () { deleteDraft(editingTheme.id); },
              }, 'Delete')
            : el('span', null),
          el(Button, {
            variant: 'primary',
            size: 'small',
            isBusy: saving,
            disabled: saving,
            onClick: saveDraft,
          }, saving ? 'Syncing...' : 'Save & Apply Theme')
        )
      ),

      el('div', { className: 'bc-th-grid' },
        BC_BUILTIN_THEMES.map(function (t) { return renderSwatch(t, false); })
      ),

      customThemes.length > 0 && el(Fragment, null,
        el('div', { className: 'bc-th-head' },
          el('span', { className: 'bc-th-title' }, 'Custom Themes (' + customThemes.length + ')')
        ),
        el('div', { className: 'bc-th-grid' },
          customThemes.map(function (t) { return renderSwatch(t, true); })
        )
      )
    );
  }

  function BcSchemaInspector(props) {
    var def = props.def;
    var attrs = props.attributes || {};
    var setAttrs = props.setAttributes;
    var _tab = useState('general');
    var activeTab = _tab[0];
    var setActiveTab = _tab[1];
    var _stateMode = useState('normal');
    var stateMode = _stateMode[0];
    var setStateMode = _stateMode[1];
    var _dev = useState(bcGetEditorDevice());
    var device = _dev[0];
    var setDevice = _dev[1];

    var ebStyle = (attrs.ebStyle && typeof attrs.ebStyle === 'object') ? attrs.ebStyle : {};
    var patchEbStyle = function (patch) {
      setAttrs({ ebStyle: Object.assign({}, ebStyle, patch) });
    };

    var controls = Array.isArray(def.controls) ? def.controls : [];
    var contentCtrls = controls.filter(function (c) { return !c.panel || c.panel === 'content'; });
    var layoutCtrls = controls.filter(function (c) { return c.panel === 'layout'; });
    var styleCtrls = controls.filter(function (c) { return c.panel === 'style'; });

    var devSuffix = device === 'tablet' ? 'Tablet' : (device === 'mobile' ? 'Mobile' : 'Desktop');
    var padKey = 'pad' + devSuffix;
    var marKey = 'mar' + devSuffix;
    var fontKey = 'font' + devSuffix;
    var alignKey = 'align' + devSuffix;

    var shadowOptions = [
      { label: 'Default', value: '' },
      { label: 'None', value: 'none' },
      { label: 'Soft Card', value: 'soft' },
      { label: 'Elevated', value: 'elevated' },
      { label: 'Strong Depth', value: 'strong' },
      { label: 'Crisp Offset', value: 'crisp' },
      { label: 'Subtle Inset', value: 'inset' },
    ];

    return el(InspectorControls, null,
      el('div', { className: 'bc-eb-tabs', role: 'tablist', 'aria-label': 'BlockCraft Inspector Tabs' },
        [
          ['general', '⚙', 'General'],
          ['style', '🎨', 'Style'],
          ['advanced', '⊞', 'Advanced'],
        ].map(function (t) {
          var isOn = activeTab === t[0];
          return el('button', {
            key: t[0],
            type: 'button',
            role: 'tab',
            'aria-selected': isOn ? 'true' : 'false',
            className: 'bc-eb-tab' + (isOn ? ' is-active' : ''),
            onClick: function () { setActiveTab(t[0]); },
          },
            el('span', { className: 'bc-eb-tab__ico', 'aria-hidden': 'true' }, t[1]),
            el('span', null, t[2])
          );
        })
      ),

      // TAB 1: GENERAL
      activeTab === 'general' && el(Fragment, null,
        el(PanelBody, { title: 'Block Theme & Content', initialOpen: true },
          el(BcPresetPicker, {
            value: attrs.ebPreset || 'clean',
            ebStyle: ebStyle,
            accentColor: attrs.accentColor || '',
            onChange: function (v) { setAttrs({ ebPreset: v }); },
          }),
          contentCtrls.map(function (c) { return renderSchemaControl(c, attrs, setAttrs); })
        ),
        layoutCtrls.length > 0 && el(PanelBody, { title: 'Layout & Behavior', initialOpen: contentCtrls.length === 0 },
          layoutCtrls.map(function (c) { return renderSchemaControl(c, attrs, setAttrs); })
        )
      ),

      // TAB 2: STYLE (Normal / Hover + Responsive Typography & Spacing)
      activeTab === 'style' && el(Fragment, null,
        el(PanelBody, { title: 'Colors, Border & Hover States', initialOpen: true },
          el('div', { className: 'bc-eb-seg', role: 'group', 'aria-label': 'Style State' },
            el('button', {
              type: 'button',
              className: 'bc-eb-seg__btn' + (stateMode === 'normal' ? ' is-active' : ''),
              onClick: function () { setStateMode('normal'); },
            }, 'Normal'),
            el('button', {
              type: 'button',
              className: 'bc-eb-seg__btn' + (stateMode === 'hover' ? ' is-active' : ''),
              onClick: function () { setStateMode('hover'); },
            }, 'Hover')
          ),

          stateMode === 'normal' && el(Fragment, null,
            styleCtrls.map(function (c) { return renderSchemaControl(c, attrs, setAttrs); }),
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Background Color'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.bg || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ bg: c || '' }); },
              })
            ),
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Text Color'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.color || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ color: c || '' }); },
              })
            ),
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Border Color'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.borderColor || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ borderColor: c || '' }); },
              })
            ),
            RangeControl && el(RangeControl, {
              label: 'Border Width (px)',
              min: 0,
              max: 8,
              value: ebStyle.borderWidth !== undefined && ebStyle.borderWidth !== '' ? Number(ebStyle.borderWidth) : 0,
              onChange: function (v) { patchEbStyle({ borderWidth: v }); },
            }),
            RangeControl && el(RangeControl, {
              label: 'Border Radius (px)',
              min: 0,
              max: 48,
              value: ebStyle.borderRadius !== undefined && ebStyle.borderRadius !== '' ? Number(ebStyle.borderRadius) : 0,
              onChange: function (v) { patchEbStyle({ borderRadius: v }); },
            }),
            el(SelectControl, {
              label: 'Box Shadow',
              value: ebStyle.boxShadow || '',
              options: shadowOptions,
              onChange: function (v) { patchEbStyle({ boxShadow: v }); },
            })
          ),

          stateMode === 'hover' && el(Fragment, null,
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Hover Background'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.hoverBg || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ hoverBg: c || '' }); },
              })
            ),
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Hover Text Color'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.hoverColor || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ hoverColor: c || '' }); },
              })
            ),
            ColorPalette && el('div', { className: 'bc-eb-color-row' },
              el('span', { className: 'bc-ed-repeater-label' }, 'Hover Border Color'),
              el(ColorPalette, {
                colors: ACCENT_PALETTE,
                value: ebStyle.hoverBorderColor || undefined,
                clearable: true,
                onChange: function (c) { patchEbStyle({ hoverBorderColor: c || '' }); },
              })
            ),
            el(SelectControl, {
              label: 'Hover Box Shadow',
              value: ebStyle.hoverShadow || '',
              options: shadowOptions,
              onChange: function (v) { patchEbStyle({ hoverShadow: v }); },
            }),
            RangeControl && el(RangeControl, {
              label: 'Hover Lift (px)',
              min: -16,
              max: 8,
              value: ebStyle.hoverLift !== undefined ? Number(ebStyle.hoverLift) : 0,
              onChange: function (v) { patchEbStyle({ hoverLift: v }); },
            }),
            RangeControl && el(RangeControl, {
              label: 'Hover Scale (%)',
              min: 94,
              max: 108,
              value: ebStyle.hoverScale !== undefined ? Number(ebStyle.hoverScale) : 100,
              onChange: function (v) { patchEbStyle({ hoverScale: v }); },
            }),
            RangeControl && el(RangeControl, {
              label: 'Transition Speed (ms)',
              min: 80,
              max: 800,
              step: 20,
              value: ebStyle.transitionMs !== undefined ? Number(ebStyle.transitionMs) : 220,
              onChange: function (v) { patchEbStyle({ transitionMs: v }); },
            })
          )
        ),

        def.supportsBreakout && el(PanelBody, {
          title: 'Full-Width Breakout',
          initialOpen: Boolean(ebStyle.breakoutMode && ebStyle.breakoutMode !== 'none'),
        },
          el(SelectControl, {
            label: 'Container Breakout Mode',
            value: ebStyle.breakoutMode || 'none',
            options: [
              { label: 'Standard (Container Width)', value: 'none' },
              { label: 'Stay Inside Container (Smart Guard)', value: 'smart' },
              { label: 'Force Edge-to-Edge (Always Breakout)', value: 'force' },
            ],
            help: ebStyle.breakoutMode === 'smart'
              ? 'Breaks out edge-to-edge on standard single-column boxed wrappers while automatically staying cleanly inside multi-column layouts, sidebars, or clipped ancestors.'
              : (ebStyle.breakoutMode === 'force'
                ? 'Measures the exact parent-to-viewport offset using DOM geometry (getBoundingClientRect) to align flush edge-to-edge even inside offset columns or sidebars.'
                : 'Keeps the block aligned to its parent container width.'),
            onChange: function (v) {
              patchEbStyle({
                breakoutMode: v,
                breakoutInnerMode: ebStyle.breakoutInnerMode || 'boxed',
                breakoutMaxWidth: ebStyle.breakoutMaxWidth || 1200,
              });
            },
          }),
          (ebStyle.breakoutMode === 'smart' || ebStyle.breakoutMode === 'force') && el(Fragment, null,
            el('span', { className: 'bc-ed-repeater-label' }, 'Inner Content Width'),
            el('div', { className: 'bc-eb-seg', role: 'group', 'aria-label': 'Breakout Inner Content Width' },
              el('button', {
                type: 'button',
                className: 'bc-eb-seg__btn' + ((ebStyle.breakoutInnerMode || 'boxed') === 'boxed' ? ' is-active' : ''),
                onClick: function () { patchEbStyle({ breakoutInnerMode: 'boxed' }); },
              }, 'Boxed Content'),
              el('button', {
                type: 'button',
                className: 'bc-eb-seg__btn' + (ebStyle.breakoutInnerMode === 'full' ? ' is-active' : ''),
                onClick: function () { patchEbStyle({ breakoutInnerMode: 'full' }); },
              }, 'Full-Bleed')
            ),
            (ebStyle.breakoutInnerMode || 'boxed') === 'boxed' && RangeControl && el(RangeControl, {
              label: 'Inner Content Max Width (px)',
              min: 600,
              max: 1800,
              step: 20,
              help: 'Background extends edge-to-edge while inner content stays centered within this max width.',
              value: ebStyle.breakoutMaxWidth !== undefined && ebStyle.breakoutMaxWidth !== '' ? Number(ebStyle.breakoutMaxWidth) : 1200,
              onChange: function (v) { patchEbStyle({ breakoutMaxWidth: v }); },
            })
          )
        ),

        el(PanelBody, { title: 'Responsive Typography & Spacing', initialOpen: false },
          el(BcDeviceToggle, { label: 'Device', device: device, onChange: setDevice }),
          el('span', { className: 'bc-ed-repeater-label' }, 'Alignment (' + devSuffix + ')'),
          el('div', { className: 'bc-eb-align-row' },
            [
              ['', 'Auto'],
              ['left', 'Left'],
              ['center', 'Center'],
              ['right', 'Right'],
            ].map(function (al) {
              return el('button', {
                key: al[0] || 'auto',
                type: 'button',
                className: 'bc-eb-align-btn' + ((ebStyle[alignKey] || '') === al[0] ? ' is-active' : ''),
                onClick: function () {
                  var p = {};
                  p[alignKey] = al[0];
                  patchEbStyle(p);
                },
              }, al[1]);
            })
          ),
          RangeControl && el(RangeControl, {
            label: 'Font Size — ' + devSuffix + ' (px)',
            min: 0,
            max: 72,
            help: '0 inherits theme/block default.',
            value: ebStyle[fontKey] !== undefined && ebStyle[fontKey] !== '' ? Number(ebStyle[fontKey]) : 0,
            onChange: function (v) {
              var p = {};
              p[fontKey] = v > 0 ? v : '';
              patchEbStyle(p);
            },
          }),
          RangeControl && el(RangeControl, {
            label: 'Inner Padding — ' + devSuffix + ' (px)',
            min: 0,
            max: 96,
            value: ebStyle[padKey] !== undefined && ebStyle[padKey] !== '' ? Number(ebStyle[padKey]) : 0,
            onChange: function (v) {
              var p = {};
              p[padKey] = v;
              patchEbStyle(p);
            },
          }),
          RangeControl && el(RangeControl, {
            label: 'Vertical Margin — ' + devSuffix + ' (px)',
            min: 0,
            max: 96,
            value: ebStyle[marKey] !== undefined && ebStyle[marKey] !== '' ? Number(ebStyle[marKey]) : 0,
            onChange: function (v) {
              var p = {};
              p[marKey] = v;
              patchEbStyle(p);
            },
          }),
          el('div', { className: 'bc-eb-reset-row' },
            el(Button, {
              variant: 'tertiary',
              size: 'small',
              isDestructive: true,
              onClick: function () { setAttrs({ ebStyle: {} }); },
            }, 'Reset Style Overrides')
          )
        )
      ),

      // TAB 3: ADVANCED (Responsive Visibility, Z-Index, Global Classes, Custom CSS)
      activeTab === 'advanced' && el(Fragment, null,
        el(PanelBody, { title: 'Responsive Visibility', initialOpen: true },
          el(ToggleControl, {
            label: 'Hide on Desktop',
            help: 'Hidden on viewports wider than 1024px.',
            checked: Boolean(ebStyle.hideDesktop),
            onChange: function (v) { patchEbStyle({ hideDesktop: Boolean(v) }); },
          }),
          el(ToggleControl, {
            label: 'Hide on Tablet',
            help: 'Hidden between 768px and 1024px.',
            checked: Boolean(ebStyle.hideTablet),
            onChange: function (v) { patchEbStyle({ hideTablet: Boolean(v) }); },
          }),
          el(ToggleControl, {
            label: 'Hide on Mobile',
            help: 'Hidden on viewports 767px and below.',
            checked: Boolean(ebStyle.hideMobile),
            onChange: function (v) { patchEbStyle({ hideMobile: Boolean(v) }); },
          })
        ),
        el(PanelBody, { title: 'Stacking & Global Styles', initialOpen: true },
          el(TextControl, {
            label: 'Z-Index',
            type: 'number',
            value: ebStyle.zIndex !== undefined && ebStyle.zIndex !== '' ? String(ebStyle.zIndex) : '',
            placeholder: 'Auto',
            onChange: function (v) { patchEbStyle({ zIndex: v }); },
          }),
          el(SelectControl, {
            label: 'Overflow',
            value: ebStyle.overflow || 'default',
            options: [
              { label: 'Default', value: 'default' },
              { label: 'Visible', value: 'visible' },
              { label: 'Hidden', value: 'hidden' },
              { label: 'Auto Scroll', value: 'auto' },
            ],
            onChange: function (v) { patchEbStyle({ overflow: v }); },
          }),
          el(BcGlobalStyleControl, {
            value: attrs.globalStyle || '',
            onChange: function (v) { setAttrs({ globalStyle: v }); },
          })
        ),
        el(PanelBody, { title: 'Custom Block CSS', initialOpen: false },
          el(TextareaControl, {
            label: 'Scoped CSS (use selector)',
            help: 'Example: selector { border-left: 4px solid #2563eb; }',
            value: ebStyle.customCss || '',
            placeholder: 'selector { ... }',
            onChange: function (v) { patchEbStyle({ customCss: v }); },
          })
        )
      )
    );
  }
`;
}
