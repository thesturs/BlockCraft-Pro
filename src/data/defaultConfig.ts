import { StudioConfig } from '../types/plugin';

export const STUDIO_VERSION = '1.1.0';
export const PLUGIN_VERSION = '1.1.0';
export const WP_TESTED_UP_TO = '7.2';

export const DEFAULT_CONFIG: StudioConfig = {
  schemaVersion: 3,
  studioVersion: STUDIO_VERSION,
  pluginVersion: PLUGIN_VERSION,
  pluginName: 'BlockCraft Pro',
  pluginSlug: 'blockcraft',
  phpNamespace: 'BlockCraft',
  cssPrefix: 'bc',
  wpRequiresAtLeast: '6.7',
  wpTestedUpTo: WP_TESTED_UP_TO,
  phpRequires: '8.1',
  categories: [
    {
      slug: 'blockcraft-layout',
      title: 'BlockCraft Layout',
      description: 'Core structural Element, Text, Media, Shape, and Query Loop blocks.',
    },
    {
      slug: 'blockcraft-interactive',
      title: 'BlockCraft Interactive',
      description: 'Pro interactive Tabs, Accordion, Carousel, and Navigation blocks.',
    },
    {
      slug: 'blockcraft-custom',
      title: 'BlockCraft Custom',
      description: 'Visual custom blocks authored in the Lazy Blocks Pro-grade Custom Block Builder.',
    },
    { slug: 'text', title: 'Text', isCore: true, description: 'WordPress core typography blocks.' },
    { slug: 'media', title: 'Media', isCore: true, description: 'WordPress core images, audio, and video.' },
    { slug: 'design', title: 'Design', isCore: true, description: 'WordPress core layout and spacing blocks.' },
    { slug: 'widgets', title: 'Widgets', isCore: true, description: 'WordPress dynamic widget blocks.' },
    { slug: 'theme', title: 'Theme', isCore: true, description: 'Full-site editing theme blocks.' },
    { slug: 'embed', title: 'Embeds', isCore: true, description: 'Third-party oEmbed providers.' },
  ],
  assets: [
    {
      id: 'asset-grid',
      name: 'Layout Grid',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
    },
    {
      id: 'asset-layers',
      name: 'Stacked Layers',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    },
    {
      id: 'asset-user',
      name: 'Profile Card',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    },
    {
      id: 'asset-cpu',
      name: 'Technical Spec',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
    },
    {
      id: 'asset-arrow',
      name: 'Arrow Right',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    },
    {
      id: 'asset-check',
      name: 'Verified Check',
      category: 'icon',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    },
    {
      id: 'asset-wave-divider',
      name: 'Soft Wave Divider',
      category: 'divider',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0,40 C300,110 900,-20 1200,50 L1200,120 L0,120 Z" fill="currentColor"/></svg>',
    },
    {
      id: 'asset-angle-divider',
      name: 'Diagonal Section Cut',
      category: 'shape',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 100" preserveAspectRatio="none"><polygon points="0,100 1200,0 1200,100" fill="currentColor"/></svg>',
    },
  ],
  coreBlocks: [
    {
      id: 'blk-element',
      slug: 'blockcraft/element',
      name: 'Element',
      group: 'core-layout',
      description: 'Unified semantic HTML wrapper with CSS Grid, Flexbox, advanced backgrounds, effects, transforms, and custom HTML attributes.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-text',
      slug: 'blockcraft/text',
      name: 'Text & Button',
      group: 'core-layout',
      description: 'Unified Headline, Paragraph, and Button block with full typography, inline SVG icons, dynamic tags, and hover states.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-media',
      slug: 'blockcraft/media',
      name: 'Media',
      group: 'core-layout',
      description: 'Clean <img> and <figure>/<figcaption> markup with aspect ratios, object-fit, overlays, and dynamic featured/meta image binding.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-shape',
      slug: 'blockcraft/shape',
      name: 'Shape',
      group: 'core-layout',
      description: 'Standalone inline SVG icon and section divider block backed by the unified Asset Library.',
      enabled: true,
      supportsDynamicTags: false,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-query',
      slug: 'blockcraft/query',
      name: 'Query',
      group: 'core-layout',
      description: 'Advanced WP_Query builder supporting Custom Post Types, tax/meta queries, ACF & BlockCraft field groups, and pagination.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-looper',
      slug: 'blockcraft/looper',
      name: 'Looper & Loop Item',
      group: 'core-layout',
      description: 'Flexible CSS Grid/Flex iterator paired with Query or repeater sources with zero-results fallback templates.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-tabs',
      slug: 'blockcraft/tabs',
      name: 'Tabs',
      group: 'pro-interactive',
      description: 'WCAG ARIA-compliant horizontal or vertical tabbed panels with keyboard arrow navigation and URL hash syncing.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-accordion',
      slug: 'blockcraft/accordion',
      name: 'Accordion',
      group: 'pro-interactive',
      description: 'Accessible collapsible disclosure panels for FAQs and specifications with single or multi-open behavior.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-carousel',
      slug: 'blockcraft/carousel',
      name: 'Carousel',
      group: 'pro-interactive',
      description: 'Lightweight CSS Scroll-Snap slider with responsive slides-per-view, arrow/dot controls, and Query Looper integration.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
    {
      id: 'blk-navigation',
      slug: 'blockcraft/navigation',
      name: 'Site Navigation',
      group: 'pro-interactive',
      description: 'Responsive site header and menu builder with accessible dropdowns, Overlay Mega-Menu triggers, and mobile off-canvas drawers.',
      enabled: true,
      supportsDynamicTags: true,
      supportsGlobalStyles: true,
      supportsConditions: true,
      apiVersion: 3,
    },
  ],
  designTokens: [
    { id: 'tok-accent', name: 'Brand Accent', variable: '--bc-accent', value: '#2563eb', category: 'color' },
    { id: 'tok-ink', name: 'Primary Ink', variable: '--bc-ink', value: '#0f172a', category: 'color' },
    { id: 'tok-surface', name: 'Subtle Surface', variable: '--bc-surface', value: '#f8fafc', category: 'color' },
    { id: 'tok-border', name: 'Hairline Border', variable: '--bc-border', value: '#e2e8f0', category: 'color' },
    { id: 'tok-radius', name: 'Control Radius', variable: '--bc-radius', value: '8px', category: 'radius' },
    { id: 'tok-space', name: 'Section Padding', variable: '--bc-space-section', value: '64px', category: 'spacing' },
  ],
  globalStyles: [
    {
      id: 'gs-btn-primary',
      name: 'Primary Button',
      selector: '.bc-btn-primary',
      description: 'High-contrast interactive action button reusable across Text & Navigation blocks.',
      base: {
        backgroundColor: '#2563eb',
        color: '#ffffff',
        padding: '12px 24px',
        borderRadius: '8px',
        fontSize: '15px',
        fontWeight: '600',
        display: 'inline-flex',
        transition: 'background-color 160ms ease, transform 160ms ease',
      },
      hover: {
        backgroundColor: '#1d4ed8',
        transform: 'translateY(-1px)',
      },
      tablet: {
        padding: '11px 20px',
      },
      mobile: {
        padding: '12px 18px',
        fontSize: '14px',
      },
      customCss: 'cursor: pointer;\ntext-decoration: none;\nalign-items: center;\ngap: 8px;',
    },
    {
      id: 'gs-card-editorial',
      name: 'Editorial Surface Card',
      selector: '.bc-card-editorial',
      description: 'Single-elevation bordered card container for Query Loop items and feature columns.',
      base: {
        backgroundColor: '#ffffff',
        color: '#0f172a',
        padding: '28px',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
        display: 'flex',
        gap: '16px',
        transition: 'border-color 180ms ease',
      },
      hover: {
        border: '1px solid #94a3b8',
      },
      tablet: {
        padding: '22px',
      },
      mobile: {
        padding: '18px',
      },
      customCss: 'flex-direction: column;',
    },
    {
      id: 'gs-section-shell',
      name: 'Content Section Container',
      selector: '.bc-section-shell',
      description: 'Centered 1200px max-width section wrapper with responsive vertical rhythm.',
      base: {
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        padding: '56px 32px',
        borderRadius: '0px',
        display: 'block',
      },
      hover: {},
      tablet: {
        padding: '44px 24px',
      },
      mobile: {
        padding: '32px 16px',
      },
      customCss: 'max-width: 1200px;\nmargin-inline: auto;',
    },
  ],
  conditions: [
    {
      id: 'cond-logged-in',
      name: 'Authenticated Members Only',
      description: 'Applies to blocks, overlays, or snippets exclusively for signed-in WordPress users.',
      match: 'all',
      rules: [
        { id: 'r1', type: 'user_auth', operator: 'is', field: 'status', value: 'logged_in' },
        { id: 'r2', type: 'user_role', operator: 'is_not', field: 'role', value: 'pending' },
      ],
    },
    {
      id: 'cond-mobile-only',
      name: 'Handheld Viewport Notice',
      description: 'Targets compact overlays or CSS snippets exclusively on mobile viewports.',
      match: 'all',
      rules: [
        { id: 'r3', type: 'device', operator: 'is', field: 'breakpoint', value: 'mobile' },
      ],
    },
    {
      id: 'cond-docs-path',
      name: 'Documentation & Partner Routes',
      description: 'Matches /docs/ URL paths or partner UTM parameters (shared by Blocks and Code Snippets).',
      match: 'any',
      rules: [
        { id: 'r4', type: 'url_path', operator: 'contains', field: 'request_uri', value: '/docs/' },
        { id: 'r5', type: 'url_param', operator: 'contains', field: 'utm_source', value: 'partner' },
      ],
    },
  ],
  overlays: [
    {
      id: 'ov-megamenu',
      name: 'Solutions Mega-Menu',
      slug: 'solutions-megamenu',
      type: 'megamenu',
      trigger: 'hover',
      triggerValue: '.bc-nav-solutions',
      conditionId: '',
      width: '860px',
      closeOnBackdrop: true,
      enabled: true,
      title: 'Platform Capabilities',
      bodyText: 'Explore structural layout grids, global style tokens, and dynamic query loops configured in one workspace.',
      ctaLabel: 'Explore Architecture',
      ctaUrl: '#architecture',
    },
    {
      id: 'ov-drawer',
      name: 'Quick Reference Drawer',
      slug: 'quick-reference-drawer',
      type: 'drawer',
      trigger: 'click',
      triggerValue: '[data-bc-overlay="quick-reference-drawer"]',
      conditionId: '',
      width: '420px',
      closeOnBackdrop: true,
      enabled: true,
      title: 'Keyboard & Accessibility Guide',
      bodyText: 'All interactive BlockCraft Pro components manage ARIA state, focus trapping, and Escape dismissal natively.',
      ctaLabel: 'Read Documentation',
      ctaUrl: '#docs',
    },
    {
      id: 'ov-modal',
      name: 'Release Notes Modal',
      slug: 'release-notes-modal',
      type: 'modal',
      trigger: 'delay',
      triggerValue: '12000',
      conditionId: 'cond-logged-in',
      width: '540px',
      closeOnBackdrop: true,
      enabled: true,
      title: 'WordPress 7.2 Compatibility Ready',
      bodyText: 'BlockCraft Pro ships with Block API v3 definitions, zero deprecated Gutenberg imports, and on-demand CSS loading.',
      ctaLabel: 'View Changelog',
      ctaUrl: '#changelog',
    },
  ],
  patterns: [
    {
      id: 'pat-hero-split',
      title: 'Editorial Split Hero',
      slug: 'blockcraft/editorial-split-hero',
      category: 'blockcraft-layout',
      description: 'Two-column responsive Element grid pairing a headline/CTA stack with a 4:3 Media frame.',
      enabled: true,
      blockMarkup: `<!-- wp:blockcraft/element {"tagName":"section","globalStyle":"bc-section-shell","layout":{"type":"grid","columns":2,"gap":"48px"}} -->
<section class="bc-element bc-section-shell">
  <!-- wp:blockcraft/element {"layout":{"type":"flex","direction":"column","gap":"20px"}} -->
  <div class="bc-element">
    <!-- wp:blockcraft/text {"tagName":"h1","content":"Build faster WordPress layouts without plugin bloat"} /-->
    <!-- wp:blockcraft/text {"tagName":"p","content":"Combine structural grid blocks, global styles, custom blocks, and flat-file snippets in one clean codebase."} /-->
    <!-- wp:blockcraft/text {"tagName":"a","globalStyle":"bc-btn-primary","content":"Explore Blocks","url":"#blocks"} /-->
  </div>
  <!-- /wp:blockcraft/element -->
  <!-- wp:blockcraft/media {"aspectRatio":"4/3","dynamicSource":"featured_image"} /-->
</section>
<!-- /wp:blockcraft/element -->`,
    },
    {
      id: 'pat-query-grid',
      title: '3-Column Dynamic Article Grid',
      slug: 'blockcraft/dynamic-article-grid',
      category: 'blockcraft-layout',
      description: 'Query + Looper grid pulling post title, excerpt, date, and custom reading_time post meta.',
      enabled: true,
      blockMarkup: `<!-- wp:blockcraft/query {"postType":"post","perPage":6} -->
  <!-- wp:blockcraft/looper {"columns":3,"gap":"24px"} -->
    <!-- wp:blockcraft/element {"tagName":"article","globalStyle":"bc-card-editorial"} -->
      <!-- wp:blockcraft/media {"dynamicSource":"featured_image","aspectRatio":"16/10"} /-->
      <!-- wp:blockcraft/text {"tagName":"h3","content":"{{post_title}}"} /-->
      <!-- wp:blockcraft/text {"tagName":"p","content":"{{post_excerpt}}"} /-->
      <!-- wp:blockcraft/text {"tagName":"span","content":"{{post_date}} · {{post_meta key=\\"bc_reading_minutes\\"}} min read"} /-->
    <!-- /wp:blockcraft/element -->
  <!-- /wp:blockcraft/looper -->
<!-- /wp:blockcraft/query -->`,
    },
    {
      id: 'pat-faq-accordion',
      title: 'Structured FAQ Accordion',
      slug: 'blockcraft/structured-faq-accordion',
      category: 'blockcraft-interactive',
      description: 'Single-open accessible Accordion block styled with hairline dividers.',
      enabled: true,
      blockMarkup: `<!-- wp:blockcraft/accordion {"allowMultiple":false} -->
  <div class="bc-accordion" data-allow-multiple="false">
    <!-- wp:blockcraft/element {"className":"bc-accordion-item"} -->
      <!-- wp:blockcraft/text {"tagName":"h3","content":"Does BlockCraft Pro load scripts on pages without interactive blocks?"} /-->
      <!-- wp:blockcraft/text {"tagName":"p","content":"No. Assets are enqueued conditionally per block using WordPress Block API v3 viewScript handles."} /-->
    <!-- /wp:blockcraft/element -->
  </div>
<!-- /wp:blockcraft/accordion -->`,
    },
    {
      id: 'pat-pricing-tabs',
      title: 'Tabbed Feature Specifications',
      slug: 'blockcraft/tabbed-specifications',
      category: 'blockcraft-interactive',
      description: 'Accessible Tabs block switching between Architecture, Performance, and Governance panels.',
      enabled: true,
      blockMarkup: `<!-- wp:blockcraft/tabs {"orientation":"horizontal"} -->
  <div class="bc-tabs" data-orientation="horizontal">
    <!-- Tabs rendered via BlockCraft Pro Tabs Engine -->
  </div>
<!-- /wp:blockcraft/tabs -->`,
    },
  ],
  blockManager: {
    blocks: [
      { name: 'core/paragraph', title: 'Paragraph', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: true },
      { name: 'core/heading', title: 'Heading', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: true },
      { name: 'core/list', title: 'List', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: true },
      { name: 'core/quote', title: 'Quote', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: true },
      { name: 'core/pullquote', title: 'Pullquote', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: false },
      { name: 'core/verse', title: 'Verse', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: false },
      { name: 'core/code', title: 'Code', source: 'WordPress Core', originalCategory: 'text', assignedCategory: 'text', enabled: true },
      { name: 'core/image', title: 'Image', source: 'WordPress Core', originalCategory: 'media', assignedCategory: 'media', enabled: true },
      { name: 'core/gallery', title: 'Gallery', source: 'WordPress Core', originalCategory: 'media', assignedCategory: 'media', enabled: true },
      { name: 'core/audio', title: 'Audio', source: 'WordPress Core', originalCategory: 'media', assignedCategory: 'media', enabled: false },
      { name: 'core/cover', title: 'Cover', source: 'WordPress Core', originalCategory: 'media', assignedCategory: 'media', enabled: false },
      { name: 'core/video', title: 'Video', source: 'WordPress Core', originalCategory: 'media', assignedCategory: 'media', enabled: true },
      { name: 'core/group', title: 'Group', source: 'WordPress Core', originalCategory: 'design', assignedCategory: 'design', enabled: true },
      { name: 'core/columns', title: 'Columns', source: 'WordPress Core', originalCategory: 'design', assignedCategory: 'design', enabled: false },
      { name: 'core/spacer', title: 'Spacer', source: 'WordPress Core', originalCategory: 'design', assignedCategory: 'design', enabled: false },
      { name: 'core/separator', title: 'Separator', source: 'WordPress Core', originalCategory: 'design', assignedCategory: 'design', enabled: true },
      { name: 'core/archives', title: 'Archives', source: 'WordPress Core', originalCategory: 'widgets', assignedCategory: 'widgets', enabled: false },
      { name: 'core/calendar', title: 'Calendar', source: 'WordPress Core', originalCategory: 'widgets', assignedCategory: 'widgets', enabled: false },
      { name: 'core/latest-comments', title: 'Latest Comments', source: 'WordPress Core', originalCategory: 'widgets', assignedCategory: 'widgets', enabled: false },
      { name: 'core/rss', title: 'RSS', source: 'WordPress Core', originalCategory: 'widgets', assignedCategory: 'widgets', enabled: false },
      { name: 'core/shortcode', title: 'Shortcode', source: 'WordPress Core', originalCategory: 'widgets', assignedCategory: 'widgets', enabled: true },
      { name: 'core/embed', title: 'Embed', source: 'WordPress Core', originalCategory: 'embed', assignedCategory: 'embed', enabled: true },
      { name: 'blockcraft/element', title: 'Element', source: 'BlockCraft Pro', originalCategory: 'blockcraft-layout', assignedCategory: 'blockcraft-layout', enabled: true },
      { name: 'blockcraft/text', title: 'Text & Button', source: 'BlockCraft Pro', originalCategory: 'blockcraft-layout', assignedCategory: 'blockcraft-layout', enabled: true },
    ],
    embedVariations: [
      { slug: 'youtube', title: 'YouTube', enabled: true },
      { slug: 'vimeo', title: 'Vimeo', enabled: true },
      { slug: 'twitter', title: 'X (Twitter)', enabled: false },
      { slug: 'spotify', title: 'Spotify', enabled: true },
      { slug: 'tiktok', title: 'TikTok', enabled: false },
      { slug: 'reddit', title: 'Reddit', enabled: false },
      { slug: 'soundcloud', title: 'SoundCloud', enabled: false },
      { slug: 'wordpress', title: 'WordPress', enabled: true },
      { slug: 'flickr', title: 'Flickr', enabled: false },
      { slug: 'pinterest', title: 'Pinterest', enabled: false },
    ],
    corePatterns: [
      { slug: 'core/query-standard-posts', title: 'Standard Posts Query', source: 'WordPress Core', enabled: true },
      { slug: 'core/query-medium-posts', title: 'Image at Left Query', source: 'WordPress Core', enabled: false },
      { slug: 'core/query-small-posts', title: 'Small Image and Title', source: 'WordPress Core', enabled: false },
      { slug: 'core/social-links-shared-background-color', title: 'Social Links Shared Background', source: 'WordPress Core', enabled: false },
      { slug: 'ipsum/hero-default', title: 'WP 7.2 Ipsum Default Hero', source: 'Theme', enabled: true },
      { slug: 'ipsum/footer-columns', title: 'WP 7.2 Ipsum Footer Columns', source: 'Theme', enabled: true },
    ],
  },
  customBlocks: [
    {
      id: 'cb-team-member',
      title: 'Team Member Profile',
      slug: 'team-member',
      namespace: 'blockcraft',
      description: 'Lazy Blocks Pro showcase: conditional booking link, on-canvas rich bio, taxonomy expertise picker, repeater credentials, and scoped block CSS.',
      category: 'blockcraft-custom',
      iconId: 'asset-user',
      keywords: ['team', 'author', 'profile', 'bio'],
      supportsAlign: true,
      supportsAnchor: true,
      supportsCustomClassName: true,
      preloadPreview: true,
      seoIndexing: true,
      allowedParentBlocks: [],
      providesContext: 'blockcraft/memberName:full_name',
      usesContext: [],
      scopedFrontendCss: `.bc-custom-team {
  border: 1px solid var(--bc-border, #e2e8f0);
  border-radius: 10px;
  padding: 24px;
  background: #ffffff;
}
.bc-custom-team__meta {
  font-size: 13px;
  color: #64748b;
}`,
      scopedEditorCss: `.bc-custom-team { outline: 1px dashed #cbd5e1; }`,
      scopedFrontendJs: `// Optional per-block deferred JS (loaded only when blockcraft/team-member renders)`,
      outputMethod: 'handlebars',
      handlebarsTemplate: `<article class="bc-custom-team" style="max-width:540px;">
  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
    <div>
      <h3 style="margin:0;font-size:18px;font-weight:700;color:#0f172a;">{{full_name}}</h3>
      <p class="bc-custom-team__meta" style="margin:4px 0 0;">{{role_title}} · {{department}} · {{card_padding}}</p>
    </div>
    {{#if available_for_talks}}
      <span style="font-size:12px;font-weight:600;color:{{accent_color}};">Available for talks</span>
    {{/if}}
  </div>
  <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">{{truncate bio 160}}</p>
  {{#if available_for_talks}}
    {{#if speaking_link}}
      <p style="margin:0 0 14px;font-size:13px;">
        <a href="{{speaking_link}}" style="color:#2563eb;font-weight:600;text-decoration:none;">Speaking Calendar &rarr;</a>
      </p>
    {{/if}}
  {{/if}}
  {{#if credentials}}
    <ul style="margin:0;padding:12px 0 0;border-top:1px solid #e2e8f0;list-style:none;display:flex;flex-wrap:wrap;gap:16px;">
      {{#each credentials}}
        <li style="font-size:13px;color:#0f172a;">
          <strong>{{label}}</strong> — <span style="color:#64748b;">{{detail}}</span>
        </li>
      {{/each}}
    </ul>
  {{/if}}
</article>`,
      phpTemplatePath: 'blockcraft-blocks/team-member/block.php',
      phpTemplateStarter: `<?php
/**
 * BlockCraft Pro PHP Theme Template: Team Member Profile
 *
 * @var array    $attributes Sanitized block control values.
 * @var string   $content    InnerBlocks HTML content.
 * @var WP_Block $block      WordPress block instance.
 */
defined( 'ABSPATH' ) || exit;
?>
<article class="bc-custom-team">
	<h3><?php echo esc_html( $attributes['full_name'] ?? '' ); ?></h3>
	<p class="bc-custom-team__meta"><?php echo esc_html( $attributes['role_title'] ?? '' ); ?> &middot; <?php echo esc_html( $attributes['department'] ?? '' ); ?></p>
	<p><?php echo esc_html( $attributes['bio'] ?? '' ); ?></p>
</article>`,
      controls: [
        {
          id: 'ctrl-1',
          label: 'Full Name',
          name: 'full_name',
          type: 'text',
          placement: 'content',
          defaultValue: 'Clara Lindqvist',
          help: 'Displayed as the primary card heading.',
          required: true,
          editInPlace: true,
        },
        {
          id: 'ctrl-2',
          label: 'Role Title',
          name: 'role_title',
          type: 'text',
          placement: 'content',
          defaultValue: 'Principal Systems Architect',
          help: 'Job title or editorial role.',
          required: true,
        },
        {
          id: 'ctrl-3',
          label: 'Department (Taxonomy Picker)',
          name: 'department',
          type: 'taxonomy',
          placement: 'inspector',
          defaultValue: 'Engineering',
          help: 'Lazy Blocks Pro taxonomy selector.',
          required: false,
          pickerSource: 'category',
        },
        {
          id: 'ctrl-4',
          label: 'Short Biography',
          name: 'bio',
          type: 'rich_text',
          placement: 'content',
          defaultValue: 'Leads modular WordPress block architecture, performance budgeting, and accessibility compliance across enterprise publishing networks.',
          help: 'Supports on-canvas rich text editing and Yoast/Rank Math indexing.',
          required: false,
          editInPlace: true,
        },
        {
          id: 'ctrl-5',
          label: 'Available for Talks',
          name: 'available_for_talks',
          type: 'toggle',
          placement: 'inspector',
          defaultValue: 'true',
          help: 'Controls visibility of the Speaking Link field via Conditional Logic.',
          required: false,
        },
        {
          id: 'ctrl-5b',
          label: 'Speaking Calendar Link',
          name: 'speaking_link',
          type: 'link',
          placement: 'inspector',
          defaultValue: 'https://example.org/talks',
          help: 'Conditionally displayed only when "Available for Talks" is enabled.',
          required: false,
          conditionalLogic: {
            enabled: true,
            match: 'all',
            rules: [
              { id: 'fcr-1', targetControl: 'available_for_talks', operator: 'equals', value: 'true' },
            ],
          },
        },
        {
          id: 'ctrl-6',
          label: 'Accent Color',
          name: 'accent_color',
          type: 'color',
          placement: 'inspector',
          defaultValue: '#2563eb',
          help: 'Highlight color for status text.',
          required: false,
        },
        {
          id: 'ctrl-6b',
          label: 'Card Spacing Unit',
          name: 'card_padding',
          type: 'units',
          placement: 'inspector',
          defaultValue: '24px',
          help: 'Lazy Blocks Pro CSS Units control.',
          required: false,
          pickerSource: 'px,rem,%',
        },
        {
          id: 'ctrl-7',
          label: 'Credentials Repeater',
          name: 'credentials',
          type: 'repeater',
          placement: 'content',
          defaultValue: '',
          help: 'Add key credentials or speaking topics.',
          required: false,
          subFields: [
            { id: 'sf-1', label: 'Label', name: 'label', type: 'text', defaultValue: 'WordCamp Speaker' },
            { id: 'sf-2', label: 'Detail', name: 'detail', type: 'text', defaultValue: 'Europe 2026' },
          ],
        },
      ],
      previewValues: {
        full_name: 'Clara Lindqvist',
        role_title: 'Principal Systems Architect',
        department: 'Engineering',
        bio: 'Leads modular WordPress block architecture, performance budgeting, and accessibility compliance across enterprise publishing networks.',
        available_for_talks: true,
        speaking_link: 'https://example.org/talks',
        accent_color: '#2563eb',
        card_padding: '24px',
        credentials: [
          { label: 'Core Contributor', detail: 'WordPress 7.2' },
          { label: 'WCAG Lead', detail: 'AA / AAA Audits' },
        ],
      },
    },
    {
      id: 'cb-spec-card',
      title: 'Technical Specification Sheet',
      slug: 'spec-sheet',
      namespace: 'blockcraft',
      description: 'PHP theme-template block with Posts relationship picker, repeatable metrics, and parent-child context support.',
      category: 'blockcraft-custom',
      iconId: 'asset-cpu',
      keywords: ['specs', 'table', 'technical', 'metrics'],
      supportsAlign: true,
      supportsAnchor: true,
      supportsCustomClassName: true,
      preloadPreview: true,
      seoIndexing: true,
      allowedParentBlocks: ['blockcraft/element', 'core/group'],
      providesContext: '',
      usesContext: ['postId', 'postType'],
      scopedFrontendCss: `.bc-spec-sheet {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 24px;
  background: #f8fafc;
}`,
      scopedEditorCss: '',
      scopedFrontendJs: '',
      outputMethod: 'php-theme',
      handlebarsTemplate: `<section class="bc-spec-sheet">
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px;">
    <h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a;">{{product_name}}</h3>
    <span style="font-family:monospace;font-size:12px;color:#64748b;">Rev {{revision_number}}</span>
  </div>
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    {{#each specs}}
      <tr style="border-top:1px solid #e2e8f0;">
        <td style="padding:8px 0;color:#64748b;">{{metric}}</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#0f172a;font-family:monospace;">{{measurement}}</td>
      </tr>
    {{/each}}
  </table>
</section>`,
      phpTemplatePath: 'blockcraft-blocks/spec-sheet/block.php',
      phpTemplateStarter: `<?php
/**
 * BlockCraft Pro PHP Theme Template: Technical Specification Sheet
 *
 * @var array    $attributes Sanitized block attributes.
 * @var string   $content    InnerBlocks markup.
 * @var WP_Block $block      WordPress block instance.
 */
defined( 'ABSPATH' ) || exit;

$specs = is_array( $attributes['specs'] ?? null ) ? $attributes['specs'] : array();
?>
<section class="bc-spec-sheet">
	<header class="bc-spec-sheet__header">
		<h3><?php echo esc_html( $attributes['product_name'] ?? '' ); ?></h3>
		<span><?php echo esc_html( 'Rev ' . ( $attributes['revision_number'] ?? '1.0' ) ); ?></span>
	</header>
	<table class="bc-spec-sheet__table">
		<tbody>
			<?php foreach ( $specs as $row ) : ?>
				<tr>
					<td><?php echo esc_html( $row['metric'] ?? '' ); ?></td>
					<td><?php echo esc_html( $row['measurement'] ?? '' ); ?></td>
				</tr>
			<?php endforeach; ?>
		</tbody>
	</table>
</section>`,
      controls: [
        {
          id: 'sc-1',
          label: 'Product Name',
          name: 'product_name',
          type: 'text',
          placement: 'content',
          defaultValue: 'BlockCraft Runtime Engine',
          help: 'Title of the specification sheet.',
          required: true,
          editInPlace: true,
        },
        {
          id: 'sc-2',
          label: 'Revision Number',
          name: 'revision_number',
          type: 'text',
          placement: 'inspector',
          defaultValue: '7.2.0',
          help: 'Version or revision tag.',
          required: false,
        },
        {
          id: 'sc-2b',
          label: 'Related Documentation Posts',
          name: 'related_docs',
          type: 'posts',
          placement: 'inspector',
          defaultValue: '',
          help: 'Lazy Blocks Pro Posts relationship picker.',
          required: false,
          pickerSource: 'page',
        },
        {
          id: 'sc-3',
          label: 'Specification Rows',
          name: 'specs',
          type: 'repeater',
          placement: 'content',
          defaultValue: '',
          help: 'Key-value specification entries.',
          required: false,
          subFields: [
            { id: 'ssf-1', label: 'Metric', name: 'metric', type: 'text', defaultValue: 'Frontend CSS Payload' },
            { id: 'ssf-2', label: 'Measurement', name: 'measurement', type: 'text', defaultValue: '4.2 KB gzipped' },
          ],
        },
      ],
      previewValues: {
        product_name: 'BlockCraft Runtime Engine',
        revision_number: '7.2.0',
        related_docs: 'WordPress 7.2 Migration Guide',
        specs: [
          { metric: 'WordPress Block API', measurement: 'v3 Native' },
          { metric: 'Snippet Storage', measurement: 'Flat-File (0 DB Queries)' },
          { metric: 'PHP Minimum Runtime', measurement: 'PHP 8.1+' },
        ],
      },
    },
  ],
  fieldGroups: [
    {
      id: 'fg-article',
      title: 'Article Editorial Metadata',
      slug: 'article-editorial-meta',
      postTypes: ['post'],
      showInRest: true,
      exposeToDynamicTags: true,
      fields: [
        {
          id: 'mf-1',
          label: 'Reading Time (Minutes)',
          metaKey: 'bc_reading_minutes',
          type: 'number',
          defaultValue: '5',
          description: 'Estimated reading duration shown in Query Looper cards.',
        },
        {
          id: 'mf-2',
          label: 'Editorial Summary',
          metaKey: 'bc_editorial_summary',
          type: 'textarea',
          defaultValue: '',
          description: 'Short deck subtitle available via {{post_meta key="bc_editorial_summary"}}.',
        },
        {
          id: 'mf-3',
          label: 'Featured Tier',
          metaKey: 'bc_featured_tier',
          type: 'string',
          defaultValue: 'standard',
          description: 'Used by Shared Conditions and Field Conditional Logic.',
        },
        {
          id: 'mf-3b',
          label: 'Technical Reviewer (User Picker)',
          metaKey: 'bc_reviewer_user',
          type: 'users',
          defaultValue: '',
          description: 'Conditionally displayed when Featured Tier equals "enterprise".',
          conditionalLogic: {
            enabled: true,
            match: 'all',
            rules: [
              { id: 'mfcr-1', targetControl: 'bc_featured_tier', operator: 'equals', value: 'enterprise' },
            ],
          },
        },
      ],
    },
    {
      id: 'fg-case-study',
      title: 'Case Study Metrics',
      slug: 'case-study-metrics',
      postTypes: ['page'],
      showInRest: true,
      exposeToDynamicTags: true,
      fields: [
        {
          id: 'mf-4',
          label: 'Client Organization',
          metaKey: 'bc_client_org',
          type: 'string',
          defaultValue: '',
          description: 'Client name injected into case study hero dynamic tags.',
        },
        {
          id: 'mf-5',
          label: 'Launch URL',
          metaKey: 'bc_launch_url',
          type: 'link',
          defaultValue: '',
          description: 'External live project link for Text button bindings.',
        },
      ],
    },
  ],
  snippets: [
    {
      id: 'snip-perf-headers',
      title: 'Disable XML-RPC & Clean WP Head',
      slug: 'clean-wp-head',
      description: 'Hardens WordPress frontend output by removing legacy RSD/WLW tags and disabling XML-RPC with zero DB queries.',
      type: 'php',
      status: 'published',
      runLocation: 'everywhere',
      priority: 10,
      group: 'Security & Performance',
      tags: ['security', 'head', 'performance'],
      conditionId: '',
      shortcodeName: '',
      code: `<?php
defined( 'ABSPATH' ) || exit;

add_filter( 'xmlrpc_enabled', '__return_false' );
remove_action( 'wp_head', 'rsd_link' );
remove_action( 'wp_head', 'wlwmanifest_link' );
remove_action( 'wp_head', 'wp_generator' );`,
    },
    {
      id: 'snip-year-shortcode',
      title: 'Dynamic Copyright Year Shortcode',
      slug: 'copyright-year',
      description: 'Reusable shortcode [blockcraft_snippet id="copyright-year" holder="Acme Co"] for footers and templates.',
      type: 'php',
      status: 'published',
      runLocation: 'shortcode',
      priority: 10,
      group: 'Content Utilities',
      tags: ['shortcode', 'footer'],
      conditionId: '',
      shortcodeName: 'copyright-year',
      code: `<?php
defined( 'ABSPATH' ) || exit;

$holder = sanitize_text_field( (string) ( $atts['holder'] ?? get_bloginfo( 'name' ) ) );
echo '&copy; ' . esc_html( wp_date( 'Y' ) ) . ' ' . esc_html( $holder ) . '. All rights reserved.';`,
    },
    {
      id: 'snip-docs-banner',
      title: 'Documentation Preconnect & Meta Tags',
      slug: 'docs-head-meta',
      description: 'Injects lightweight preconnect links into wp_head only on matching Documentation & Partner routes via Shared Conditions.',
      type: 'html',
      status: 'published',
      runLocation: 'wp_head',
      priority: 5,
      group: 'Header & Footer',
      tags: ['html', 'docs', 'head'],
      conditionId: 'cond-docs-path',
      shortcodeName: '',
      code: `<meta name="referrer" content="strict-origin-when-cross-origin" />
<link rel="dns-prefetch" href="//fonts.googleapis.com" />`,
    },
    {
      id: 'snip-print-css',
      title: 'Clean Editorial Print Stylesheet',
      slug: 'editorial-print-css',
      description: 'Ensures crisp typography and hides navigation drawers when visitors print articles.',
      type: 'css',
      status: 'published',
      runLocation: 'wp_head',
      priority: 20,
      group: 'Utility Styles',
      tags: ['css', 'print'],
      conditionId: '',
      shortcodeName: '',
      code: `@media print {
  .bc-overlay-backdrop,
  .bc-navigation__toggle {
    display: none !important;
  }
  body {
    color: #000000;
    background: #ffffff;
  }
}`,
    },
  ],
  snippetSettings: {
    storageDir: 'wp-content/blockcraft-snippets',
    enableStandaloneMuPlugin: true,
    enableFatalErrorQuarantine: true,
    enableRestApi: true,
    safeModeToken: 'bc-recover-7291',
  },
  animations: {
    enabled: true,
    applyToAllBlocks: true,
    enableCountUp: true,
    enableTyping: true,
    respectReducedMotion: true,
    animateOnce: true,
    viewportOffsetPercent: 15,
    defaultDurationMs: 550,
    defaultDelayMs: 0,
    presets: [
      {
        id: 'anim-fade-up',
        name: 'Editorial Fade Up',
        effect: 'fade-up',
        durationMs: 550,
        delayMs: 0,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        trigger: 'viewport',
      },
      {
        id: 'anim-stagger-slide',
        name: 'Staggered Grid Reveal',
        effect: 'slide-up',
        durationMs: 500,
        delayMs: 120,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        trigger: 'viewport',
      },
      {
        id: 'anim-zoom-in',
        name: 'Subtle Media Zoom',
        effect: 'zoom-in',
        durationMs: 480,
        delayMs: 60,
        easing: 'ease-out',
        trigger: 'viewport',
      },
      {
        id: 'anim-hover-bounce',
        name: 'Interactive Bounce',
        effect: 'bounce-in',
        durationMs: 600,
        delayMs: 0,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        trigger: 'hover',
      },
    ],
  },
};
