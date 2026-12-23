import { BlockTheme } from '../types/plugin';

/**
 * 8 Curated Built-In Visual Block Themes for BlockCraft Pro v3.1.0.
 * Every theme drives a complete CSS custom property cascade (--bc-th-*) across
 * all 73 blocks in both the Gutenberg editor canvas and the WordPress frontend.
 *
 * Legacy backward-compatibility aliases:
 *  - preset-1 -> clean
 *  - preset-2 -> soft-card
 *  - preset-3 -> gradient
 */
export const BUILTIN_BLOCK_THEMES: BlockTheme[] = [
  {
    id: 'builtin-clean',
    slug: 'clean',
    name: 'Clean',
    description: 'Crisp neutral light surface with hairline border and balanced spacing.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#ffffff',
    cardBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#475569',
    accentColor: '#2563eb',
    buttonTextColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 10,
    shadow: 'none',
    padding: 20,
    layoutVariant: 'default',
    fontStyle: 'inherit',
    gradientEnabled: false,
    gradientEnd: '#1e293b',
    hoverEffect: 'none',
  },
  {
    id: 'builtin-soft-card',
    slug: 'soft-card',
    name: 'Soft Card',
    description: 'Elevated SaaS card surface with soft depth, generous padding, and gentle hover lift.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#f8fafc',
    cardBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#475569',
    accentColor: '#2563eb',
    buttonTextColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 14,
    shadow: 'soft',
    padding: 26,
    layoutVariant: 'default',
    fontStyle: 'sans',
    gradientEnabled: false,
    gradientEnd: '#f1f5f9',
    hoverEffect: 'lift',
  },
  {
    id: 'builtin-dark-slate',
    slug: 'dark-slate',
    name: 'Dark Slate',
    description: 'High-contrast midnight slate surface with crisp light typography and vibrant accents.',
    isBuiltIn: true,
    mode: 'dark',
    surfaceBg: '#0f172a',
    cardBg: '#1e293b',
    textColor: '#f8fafc',
    mutedColor: '#94a3b8',
    accentColor: '#38bdf8',
    buttonTextColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 14,
    shadow: 'elevated',
    padding: 26,
    layoutVariant: 'default',
    fontStyle: 'sans',
    gradientEnabled: false,
    gradientEnd: '#1e293b',
    hoverEffect: 'glow',
  },
  {
    id: 'builtin-glass',
    slug: 'glass',
    name: 'Glass',
    description: 'Frosted translucent surface with backdrop blur, specular hairline border, and airy rhythm.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#f1f5f9',
    cardBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#334155',
    accentColor: '#0284c7',
    buttonTextColor: '#ffffff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    borderRadius: 18,
    shadow: 'soft',
    padding: 26,
    layoutVariant: 'centered',
    fontStyle: 'sans',
    gradientEnabled: false,
    gradientEnd: '#e0f2fe',
    hoverEffect: 'lift',
  },
  {
    id: 'builtin-gradient',
    slug: 'gradient',
    name: 'Gradient',
    description: 'Bold diagonal brand gradient with crisp white copy and high-contrast inverted buttons.',
    isBuiltIn: true,
    mode: 'dark',
    surfaceBg: '#2563eb',
    cardBg: '#1d4ed8',
    textColor: '#ffffff',
    mutedColor: '#dbeafe',
    accentColor: '#ffffff',
    buttonTextColor: '#0f172a',
    borderColor: '#3b82f6',
    borderWidth: 0,
    borderRadius: 16,
    shadow: 'elevated',
    padding: 30,
    layoutVariant: 'centered',
    fontStyle: 'sans',
    gradientEnabled: true,
    gradientEnd: '#0f172a',
    hoverEffect: 'lift',
  },
  {
    id: 'builtin-bold-accent',
    slug: 'bold-accent',
    name: 'Bold Accent',
    description: 'Tinted brand-accent surface with a crisp 2px frame and energetic interactive emphasis.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#eff6ff',
    cardBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#334155',
    accentColor: '#1d4ed8',
    buttonTextColor: '#ffffff',
    borderColor: '#2563eb',
    borderWidth: 2,
    borderRadius: 14,
    shadow: 'crisp',
    padding: 26,
    layoutVariant: 'horizontal',
    fontStyle: 'sans',
    gradientEnabled: false,
    gradientEnd: '#dbeafe',
    hoverEffect: 'scale',
  },
  {
    id: 'builtin-minimal-outline',
    slug: 'minimal-outline',
    name: 'Minimal Outline',
    description: 'Architectural wireframe look with sharp ink border, crisp corners, and zero shadow.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#ffffff',
    cardBg: '#ffffff',
    textColor: '#0f172a',
    mutedColor: '#475569',
    accentColor: '#0f172a',
    buttonTextColor: '#ffffff',
    borderColor: '#0f172a',
    borderWidth: 2,
    borderRadius: 4,
    shadow: 'none',
    padding: 24,
    layoutVariant: 'default',
    fontStyle: 'mono',
    gradientEnabled: false,
    gradientEnd: '#ffffff',
    hoverEffect: 'none',
  },
  {
    id: 'builtin-editorial',
    slug: 'editorial',
    name: 'Editorial',
    description: 'Warm ivory broadsheet surface with deep charcoal ink and refined serif display typography.',
    isBuiltIn: true,
    mode: 'light',
    surfaceBg: '#faf8f5',
    cardBg: '#ffffff',
    textColor: '#1c1917',
    mutedColor: '#57534e',
    accentColor: '#9a3412',
    buttonTextColor: '#ffffff',
    borderColor: '#d6d3d1',
    borderWidth: 1,
    borderRadius: 6,
    shadow: 'none',
    padding: 28,
    layoutVariant: 'editorial',
    fontStyle: 'serif',
    gradientEnabled: false,
    gradientEnd: '#f5f0e6',
    hoverEffect: 'none',
  },
];

export const THEME_SHADOW_CSS: Record<BlockTheme['shadow'], string> = {
  none: 'none',
  soft: '0 6px 20px rgba(15, 23, 42, 0.07)',
  elevated: '0 14px 34px rgba(15, 23, 42, 0.14)',
  strong: '0 22px 48px rgba(15, 23, 42, 0.22)',
  crisp: '4px 4px 0 rgba(15, 23, 42, 0.12)',
};

export const THEME_FONT_CSS: Record<BlockTheme['fontStyle'], string> = {
  inherit: 'inherit',
  sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", Cambria, serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

function safeHex(val: string, fallback: string): string {
  const s = String(val || '').trim();
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(s) ? s : fallback;
}

function clampNum(val: number, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (Number.isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

/**
 * Compiles a single BlockTheme (built-in or custom) into a scoped CSS class rule
 * setting all --bc-th-* custom properties + surface, border, layout, font, and hover rules.
 */
export function compileSingleBlockThemeCss(theme: BlockTheme, extraAliases: string[] = []): string {
  const rawSlug = String(theme.slug || 'custom').replace(/[^a-z0-9-_]/gi, '').toLowerCase() || 'custom';
  const slug = theme.isBuiltIn ? rawSlug : rawSlug.replace(/^custom-/, '') || 'theme';
  const primarySel = theme.isBuiltIn ? `[class*="bc-preset-"].bc-preset-${slug}` : `[class*="bc-preset-"].bc-preset-custom-${slug}`;
  const selectors = [primarySel, ...extraAliases.map((a) => `[class*="bc-preset-"].bc-preset-${a}`)];
  const selList = selectors.join(', ');
  const hoverList = selectors.map((s) => `${s}:hover`).join(', ');

  const bg = safeHex(theme.surfaceBg, '#ffffff');
  const cardBg = safeHex(theme.cardBg, '#ffffff');
  const text = safeHex(theme.textColor, '#0f172a');
  const muted = safeHex(theme.mutedColor, '#475569');
  const accent = safeHex(theme.accentColor, '#2563eb');
  const btnText = safeHex(theme.buttonTextColor, '#ffffff');
  const border = safeHex(theme.borderColor, '#e2e8f0');
  const gradEnd = safeHex(theme.gradientEnd, '#0f172a');
  const bw = clampNum(theme.borderWidth, 0, 6, 1);
  const rad = clampNum(theme.borderRadius, 0, 40, 10);
  const pad = clampNum(theme.padding, 0, 64, 20);
  const shadow = THEME_SHADOW_CSS[theme.shadow] || 'none';
  const font = THEME_FONT_CSS[theme.fontStyle] || 'inherit';

  const bgDecl = theme.gradientEnabled
    ? `linear-gradient(135deg, ${bg}, ${gradEnd})`
    : slug === 'glass' && theme.isBuiltIn
      ? 'rgba(255, 255, 255, 0.72)'
      : bg;

  const extraRules: string[] = [];
  if (slug === 'glass' && theme.isBuiltIn) {
    extraRules.push('backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);');
  }
  if (theme.mode === 'dark') {
    extraRules.push('--bc-th-is-dark: 1;');
  }

  let layoutCss = '';
  if (theme.layoutVariant === 'centered') {
    layoutCss = `${selList} { text-align: center; }
${selectors.map((s) => `${s}.bc-eb-cta, ${s}.bc-icon-box, ${s}.bc-testi, ${s}.bc-team, ${s}.bc-ff, ${s}.bc-price`).join(', ')} { align-items: center; text-align: center; }
${selectors.map((s) => `${s} :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos), ${s}.bc-dual-btn, ${s}.bc-social-icons, ${s}.bc-share, ${s}.bc-eb-tax`).join(', ')} { justify-content: center; }
${selectors.map((s) => `${s} :where(.bc-eb-cta__desc, .bc-eb-pslider__sub)`).join(', ')} { margin-inline: auto; }`;
  } else if (theme.layoutVariant === 'horizontal') {
    layoutCss = `${selectors.map((s) => `${s}.bc-eb-cta`).join(', ')} { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; text-align: left; }
${selectors.map((s) => `${s}.bc-eb-cta .bc-eb-cta__body`).join(', ')} { flex: 1 1 300px; }
${selectors.map((s) => `${s}.bc-icon-box`).join(', ')} { display: flex; flex-direction: row; align-items: flex-start; gap: 16px; text-align: left; }`;
  } else if (theme.layoutVariant === 'editorial') {
    layoutCss = `${selectors.map((s) => `${s} :where(h1, h2, h3, h4, .bc-eb-cta__title, .bc-eb-icard__title, .bc-eb-stack__title, .bc-price__name, .bc-rc__title)`).join(', ')} { font-family: Georgia, "Times New Roman", Cambria, serif; letter-spacing: -0.015em; }`;
  }

  let hoverCss = '';
  if (theme.hoverEffect === 'lift') {
    hoverCss = `@media (hover: hover) { ${hoverList} { transform: translateY(-4px); box-shadow: 0 16px 36px rgba(15, 23, 42, 0.14); } }`;
  } else if (theme.hoverEffect === 'glow') {
    hoverCss = `@media (hover: hover) { ${hoverList} { border-color: ${accent}; box-shadow: 0 0 0 3px color-mix(in srgb, ${accent} 24%, transparent), ${shadow === 'none' ? '0 10px 26px rgba(15,23,42,0.12)' : shadow}; } }`;
  } else if (theme.hoverEffect === 'scale') {
    hoverCss = `@media (hover: hover) { ${hoverList} { transform: scale(1.015); box-shadow: 0 14px 30px rgba(15, 23, 42, 0.12); } }`;
  }

  const isCleanDefault = theme.isBuiltIn && slug === 'clean';
  const surfaceBlock = isCleanDefault
    ? `${selList} {
  --bc-th-bg: ${bg};
  --bc-th-card: ${cardBg};
  --bc-th-text: ${text};
  --bc-th-muted: ${muted};
  --bc-th-border: ${border};
  --bc-th-accent: var(--bc-accent, ${accent});
  --bc-th-btn-text: ${btnText};
  --bc-th-radius: ${rad}px;
  --bc-th-shadow: ${shadow};
}`
    : `${selList} {
  --bc-th-bg: ${bg};
  --bc-th-card: ${cardBg};
  --bc-th-text: ${text};
  --bc-th-muted: ${muted};
  --bc-th-border: ${border};
  --bc-th-accent: ${accent};
  --bc-accent: ${accent};
  --bc-th-btn-text: ${btnText};
  --bc-th-radius: ${rad}px;
  --bc-th-shadow: ${shadow};
  --bc-th-pad: ${pad}px;
  background: ${bgDecl};
  color: ${text};
  border: ${bw > 0 ? `${bw}px solid ${border}` : '0 solid transparent'};
  border-radius: ${rad}px;
  box-shadow: ${shadow};
  padding: ${pad}px;
  font-family: ${font};
  transition: transform 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms ease, border-color 180ms ease;
  ${extraRules.join(' ')}
}
${selectors.map((s) => `${s} :where(h1, h2, h3, h4, h5, h6, strong, .bc-eb-cta__title, .bc-eb-notice__title, .bc-eb-icard__title, .bc-eb-stack__title, .bc-eb-toc__title, .bc-eb-woo-title, .bc-post-card__title, .bc-price__name, .bc-price__val, .bc-ff__num, .bc-cd__num, .bc-rc__title, .bc-accordion__trigger, .bc-tabs__trigger)`).join(', ')} {
  color: ${text};
}
${selectors.map((s) => `${s} :where(p, li, small, figcaption, .bc-eb-cta__desc, .bc-eb-notice__msg, .bc-eb-icard__desc, .bc-eb-stack__desc, .bc-eb-ts-quote, .bc-post-card__excerpt, .bc-post-card__meta, .bc-team__role, .bc-team__bio, .bc-price__per, .bc-ff__lbl, .bc-cd__lbl, .bc-eb-toc__list a, .bc-stripe__note)`).join(', ')} {
  color: ${muted};
}
${selectors.map((s) => `${s} :where(.bc-eb-icard, .bc-eb-ts-card, .bc-eb-stack__card, .bc-eb-woo-card, .bc-post-card, .bc-icon-box, .bc-img-box, .bc-price, .bc-team, .bc-testi, .bc-ff, .bc-hours, .bc-cd__cell, .bc-pr, .bc-rc, .bc-stripe, .bc-eb-tax__item, .bc-post-tab__item)`).join(', ')} {
  background: ${cardBg};
  color: ${text};
  border-color: ${border};
  border-radius: max(6px, calc(${rad}px - 4px));
}
${selectors.map((s) => `${s} :where(.bc-eb-cta__btn, .bc-eb-woo-btn, .bc-gk-btn--primary, .bc-creative-btn, .bc-rc__cta, .bc-btn-primary)`).join(', ')} {
  background: ${accent};
  color: ${btnText};
  border-color: ${accent};
}
${selectors.map((s) => `${s} :where(.bc-eb-cta__btn--sec, .bc-gk-btn--outline, .bc-share__btn, .bc-eb-toc__toggle)`).join(', ')} {
  background: transparent;
  color: ${theme.mode === 'dark' ? text : accent};
  border-color: ${theme.mode === 'dark' ? border : accent};
}
${selectors.map((s) => `${s} :where(.bc-eb-cta__badge, .bc-eb-icard__badge, .bc-eb-stack__badge, .bc-eb-tax__cnt, .bc-price__badge, .bc-ticker__badge, .bc-rc__tag)`).join(', ')} {
  background: color-mix(in srgb, ${accent} ${theme.mode === 'dark' ? '22%' : '12%'}, transparent);
  color: ${theme.mode === 'dark' ? text : accent};
}
${selectors.map((s) => `${s} :where(.bc-tabs__list, .bc-accordion__item, table, th, td, hr, .bc-search__input)`).join(', ')} {
  border-color: ${border};
}`;

  return [surfaceBlock, layoutCss, hoverCss].filter(Boolean).join('\n');
}

/**
 * Generates CSS for all 8 built-in themes (plus legacy preset-1/2/3 aliases)
 * and all shared cross-block precision alignment & grid normalization rules.
 */
export function generateBuiltinThemesAndAlignmentCss(): string {
  const aliasMap: Record<string, string[]> = {
    clean: ['preset-1'],
    'soft-card': ['preset-2'],
    gradient: ['preset-3'],
  };

  const themeRules = BUILTIN_BLOCK_THEMES.map((t) =>
    compileSingleBlockThemeCss(t, aliasMap[t.slug] || [])
  ).join('\n\n');

  const alignmentCss = `
/* BlockCraft Pro v3.2.0 — Precision Block Alignment, Companion Wrapper & Grid Normalization */
[class*="wp-block-blockcraft-"],
.wp-block-prosliders-slider,
.wp-block-formaforge-form,
.bc-element,
.bc-eb-row,
.bc-eb-flex,
.bc-eb-cta,
.bc-eb-notice,
.bc-eb-icards,
.bc-eb-slider,
.bc-eb-stack,
.bc-eb-toc,
.bc-eb-tax,
.bc-eb-woo-grid,
.bc-icon-box,
.bc-img-box,
.bc-price,
.bc-testi,
.bc-team,
.bc-ff,
.bc-hours,
.bc-pr,
.bc-rc,
.bc-stripe,
.bc-tabs,
.bc-accordion,
.bc-carousel {
  box-sizing: border-box;
  max-width: 100%;
}

/* Cleanly respect BlockCraft theme surfaces when ProSliders or FormaForge sit inside themed containers */
[class*="bc-preset-"] > .wp-block-prosliders-slider,
[class*="bc-preset-"] > .wp-block-formaforge-form {
  width: 100%;
  border-radius: max(6px, calc(var(--bc-th-radius, 10px) - 4px));
}

/* WordPress alignleft / aligncenter / alignright / alignwide / alignfull normalization */
[class*="wp-block-blockcraft-"].aligncenter {
  margin-inline: auto;
  text-align: center;
}
[class*="wp-block-blockcraft-"].alignleft {
  margin-right: auto;
  margin-left: 0;
}
[class*="wp-block-blockcraft-"].alignright {
  margin-left: auto;
  margin-right: 0;
}
[class*="wp-block-blockcraft-"].alignwide {
  width: 100%;
  max-width: var(--wp--style--global--wide-size, 1280px);
  margin-inline: auto;
}
[class*="wp-block-blockcraft-"].alignfull {
  width: 100%;
  max-width: none;
  margin-inline: 0;
}

/* Text + Flex + Grid alignment parity for .has-text-align-* & .bc-align-* */
.has-text-align-left,
.bc-align-left {
  text-align: left;
}
.has-text-align-left.bc-eb-cta,
.has-text-align-left.bc-icon-box,
.has-text-align-left.bc-testi,
.has-text-align-left.bc-team,
.has-text-align-left.bc-ff,
.has-text-align-left.bc-price,
.bc-align-left.bc-eb-cta,
.bc-align-left.bc-icon-box,
.bc-align-left.bc-testi,
.bc-align-left.bc-team,
.bc-align-left.bc-ff,
.bc-align-left.bc-price {
  align-items: flex-start;
}
.has-text-align-left :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.bc-align-left :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.has-text-align-left.bc-dual-btn,
.has-text-align-left.bc-social-icons,
.has-text-align-left.bc-share,
.has-text-align-left.bc-eb-tax,
.bc-align-left.bc-dual-btn,
.bc-align-left.bc-social-icons,
.bc-align-left.bc-share,
.bc-align-left.bc-eb-tax {
  justify-content: flex-start;
}

.has-text-align-center,
.bc-align-center {
  text-align: center;
}
.has-text-align-center.bc-eb-cta,
.has-text-align-center.bc-icon-box,
.has-text-align-center.bc-testi,
.has-text-align-center.bc-team,
.has-text-align-center.bc-ff,
.has-text-align-center.bc-price,
.bc-align-center.bc-eb-cta,
.bc-align-center.bc-icon-box,
.bc-align-center.bc-testi,
.bc-align-center.bc-team,
.bc-align-center.bc-ff,
.bc-align-center.bc-price {
  align-items: center;
}
.has-text-align-center :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.bc-align-center :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.has-text-align-center.bc-dual-btn,
.has-text-align-center.bc-social-icons,
.has-text-align-center.bc-share,
.has-text-align-center.bc-eb-tax,
.bc-align-center.bc-dual-btn,
.bc-align-center.bc-social-icons,
.bc-align-center.bc-share,
.bc-align-center.bc-eb-tax {
  justify-content: center;
}
.has-text-align-center :where(.bc-eb-cta__desc, .bc-eb-pslider__sub),
.bc-align-center :where(.bc-eb-cta__desc, .bc-eb-pslider__sub) {
  margin-inline: auto;
}

.has-text-align-right,
.bc-align-right {
  text-align: right;
}
.has-text-align-right.bc-eb-cta,
.has-text-align-right.bc-icon-box,
.has-text-align-right.bc-testi,
.has-text-align-right.bc-team,
.has-text-align-right.bc-ff,
.has-text-align-right.bc-price,
.bc-align-right.bc-eb-cta,
.bc-align-right.bc-icon-box,
.bc-align-right.bc-testi,
.bc-align-right.bc-team,
.bc-align-right.bc-ff,
.bc-align-right.bc-price {
  align-items: flex-end;
}
.has-text-align-right :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.bc-align-right :where(.bc-eb-cta__acts, .bc-dual-btn, .bc-social-icons, .bc-share, .bc-eb-tax, .bc-logos),
.has-text-align-right.bc-dual-btn,
.has-text-align-right.bc-social-icons,
.has-text-align-right.bc-share,
.has-text-align-right.bc-eb-tax,
.bc-align-right.bc-dual-btn,
.bc-align-right.bc-social-icons,
.bc-align-right.bc-share,
.bc-align-right.bc-eb-tax {
  justify-content: flex-end;
}

/* Equal-height card stretching & flush child baseline across multi-column grids */
.bc-eb-row > *,
.bc-eb-icards > *,
.bc-eb-woo-grid > *,
.bc-post-grid > *,
.bc-eb-slider__track > * {
  min-width: 0;
  margin-block: 0;
}
.bc-eb-icards,
.bc-eb-woo-grid,
.bc-post-grid {
  align-items: stretch;
}
.bc-eb-icard,
.bc-eb-woo-card,
.bc-post-card,
.bc-eb-ts-card {
  height: 100%;
  box-sizing: border-box;
}
.bc-eb-icard__cta,
.bc-eb-woo-btn {
  margin-top: auto;
}

/* Gutenberg InnerBlocks alignment sync for Row, Flex Container & Wrapper */
.editor-styles-wrapper .bc-eb-row > .block-editor-inner-blocks,
.editor-styles-wrapper .bc-eb-flex > .block-editor-inner-blocks,
.editor-styles-wrapper .bc-element > .block-editor-inner-blocks {
  width: 100%;
}
.editor-styles-wrapper .bc-eb-row > .block-editor-inner-blocks > .block-editor-block-list__layout {
  display: grid;
  grid-template-columns: inherit;
  gap: var(--bc-row-gap, 24px);
  align-items: inherit;
  width: 100%;
}
.editor-styles-wrapper .bc-eb-flex > .block-editor-inner-blocks > .block-editor-block-list__layout {
  display: flex;
  flex-direction: inherit;
  flex-wrap: inherit;
  justify-content: inherit;
  align-items: inherit;
  gap: inherit;
  width: 100%;
}
.editor-styles-wrapper .bc-eb-row > .block-editor-inner-blocks > .block-editor-block-list__layout > .wp-block,
.editor-styles-wrapper .bc-eb-flex > .block-editor-inner-blocks > .block-editor-block-list__layout > .wp-block {
  margin-block: 0;
  min-width: 0;
}

/* Responsive Device Visibility (Always loaded in Core Base CSS) */
@media (min-width: 1025px) { .bc-eb-hide-desktop { display: none !important; } }
@media (min-width: 768px) and (max-width: 1024px) { .bc-eb-hide-tablet { display: none !important; } }
@media (max-width: 767px) { .bc-eb-hide-mobile { display: none !important; } }

/* BlockCraft Pro v3.3.0 — Smart Guard & Force Edge-to-Edge Full-Width Breakout */
[data-bc-breakout="smart"].is-bc-breakout-active,
[data-bc-breakout="force"].is-bc-breakout-active {
  position: relative;
  width: var(--bc-bo-width, 100%) !important;
  max-width: none !important;
  margin-left: var(--bc-bo-left, 0px) !important;
  margin-right: 0 !important;
  box-sizing: border-box !important;
}
[data-bc-breakout="smart"].is-bc-breakout-active[data-bc-breakout-inner="boxed"],
[data-bc-breakout="force"].is-bc-breakout-active[data-bc-breakout-inner="boxed"] {
  padding-inline: max(var(--bc-th-pad, 20px), calc((100% - var(--bc-bo-inner-max, 1200px)) / 2)) !important;
}
[data-bc-breakout="smart"].is-bc-breakout-active[data-bc-breakout-inner="full"],
[data-bc-breakout="force"].is-bc-breakout-active[data-bc-breakout-inner="full"] {
  padding-inline: 0 !important;
}
[data-bc-breakout="smart"].is-bc-breakout-contained {
  width: 100%;
  max-width: 100%;
  margin-left: 0;
  margin-right: 0;
  box-sizing: border-box;
}
.editor-styles-wrapper .bc-bo-smart,
.editor-styles-wrapper .bc-bo-force {
  position: relative;
  box-sizing: border-box;
}
.editor-styles-wrapper .bc-bo-smart.bc-bo-inner-boxed,
.editor-styles-wrapper .bc-bo-force.bc-bo-inner-boxed {
  padding-inline: max(var(--bc-th-pad, 20px), calc((100% - var(--bc-bo-inner-max, 1200px)) / 2));
}
.editor-styles-wrapper .bc-bo-smart.bc-bo-inner-full,
.editor-styles-wrapper .bc-bo-force.bc-bo-inner-full {
  padding-inline: 0;
}
`;

  return `${alignmentCss}\n\n/* BlockCraft Pro v3.3.0 — 8 Built-In Visual Block Themes */\n${themeRules}`;
}
