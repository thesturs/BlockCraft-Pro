import { StudioConfig } from '../types/plugin';
import { DEFAULT_CONFIG } from './defaultConfig';

/**
 * Optional Studio-Only Sample Kit.
 * Never bundled by default into the exported WordPress plugin ZIP.
 * Users can load this inside the web Studio to preview populated modules,
 * then click "Clear to Clean Slate" before exporting a clean production plugin.
 */
export const SAMPLE_KIT_CONFIG: StudioConfig = {
  ...structuredClone(DEFAULT_CONFIG),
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
  ],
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
  ],
  animations: {
    ...structuredClone(DEFAULT_CONFIG.animations),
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
    ],
  },
  megaMenu: {
    enabled: false,
    mobileBreakpoint: 1024,
    defaultTrigger: 'hover',
    closeOnOutsideClick: true,
    menus: [
      {
        id: 'mm-main-header',
        name: 'Main Header Mega Menu',
        slug: 'main-header',
        connection: {
          replaceLocations: [],
          autoReplacePrimary: false,
          enableBlock: true,
          enableShortcode: true,
          overlayTriggerSelector: '',
        },
        theme: {
          alignment: 'container',
          maxWidth: '1120px',
          surfaceColor: '#ffffff',
          textColor: '#0f172a',
          mutedColor: '#64748b',
          accentColor: '#2563eb',
          borderColor: '#e2e8f0',
          borderRadius: '12px',
          shadow: 'elevated',
          animation: 'slide-down',
          trigger: 'hover',
          itemGap: '24px',
        },
        mobile: {
          drawerSide: 'right',
          toggleLabel: 'Menu',
          showBrandHeader: true,
          brandTitle: 'BlockCraft Pro',
          swipeToClose: true,
          closeOnLinkClick: true,
          stickyDrawerHeader: true,
          footerCtaLabel: 'Get Started Free',
          footerCtaUrl: '#get-started',
        },
        items: [
          {
            id: 'mmi-products',
            label: 'Products',
            url: '#products',
            target: '_self',
            iconId: 'builtin-layers',
            conditionId: '',
            visibility: 'all',
            hasMegaPanel: true,
            layout: 'multi-column',
            columnPreset: '1-2-1',
            panelWidth: '1080px',
            columns: [
              {
                id: 'col-prod-1',
                title: 'Platform Core',
                span: 3,
                visibility: 'all',
                widgets: [
                  { id: 'w-prod-h1', type: 'heading', label: 'Platform Core', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-l1', type: 'link', label: 'Visual Block Studio', url: '#studio', target: '_self', description: 'Zero-duplication layout builder', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-layers', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-l2', type: 'link', label: 'Global Design Tokens', url: '#tokens', target: '_self', description: 'Site-wide CSS variables & presets', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-sparkles', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-l3', type: 'link', label: 'Flat-File Snippets', url: '#snippets', target: '_self', description: 'Zero database query execution', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-bolt', align: 'left', spacing: 'normal', visibility: 'all' },
                ],
              },
              {
                id: 'col-prod-2',
                title: 'Interactive Modules',
                span: 6,
                visibility: 'all',
                widgets: [
                  { id: 'w-prod-h2', type: 'heading', label: 'Interactive Modules', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-c1', type: 'card', label: 'Responsive Mega Menu Builder', url: '#mega-menu', target: '_self', description: 'Create multi-column, sidebar tab, featured split, and flyout menus with a mobile swipe drawer.', imageUrl: '', altText: '', ctaLabel: 'Explore Builder', ctaVariant: 'secondary', iconId: 'builtin-compass', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-div', type: 'divider', label: '', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'compact', visibility: 'all' },
                  { id: 'w-prod-ico', type: 'icon', label: 'WordPress 7.2 Ready', url: '#compatibility', target: '_self', description: 'Block API v3 compliant with zero deprecated hooks.', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-shield', align: 'left', spacing: 'normal', visibility: 'all' },
                ],
              },
              {
                id: 'col-prod-3',
                title: 'Quick Launch',
                span: 3,
                visibility: 'all',
                widgets: [
                  { id: 'w-prod-h3', type: 'heading', label: 'Quick Launch', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-prod-cta', type: 'cta', label: 'Export Plugin ZIP', url: '#export', target: '_self', description: 'Compile a clean, production-ready WordPress package in one click.', imageUrl: '', altText: '', ctaLabel: 'Download v1.4.0', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                ],
              },
            ],
            tabs: [],
            featuredCard: { enabled: false, eyebrow: 'Featured', title: '', description: '', imageUrl: '', altText: '', ctaLabel: 'Learn more', ctaUrl: '#', target: '_self' },
          },
          {
            id: 'mmi-solutions',
            label: 'Solutions',
            url: '#solutions',
            target: '_self',
            iconId: 'builtin-grid',
            conditionId: '',
            visibility: 'all',
            hasMegaPanel: true,
            layout: 'sidebar-tabs',
            columnPreset: '2-equal',
            panelWidth: '900px',
            columns: [],
            tabs: [
              {
                id: 'tab-agencies',
                label: 'Digital Agencies',
                description: 'Standardize client starter kits',
                iconId: 'builtin-briefcase',
                url: '#agencies',
                columns: [
                  {
                    id: 'tab-ag-col-1',
                    title: 'Client Workflows',
                    span: 6,
                    visibility: 'all',
                    widgets: [
                      { id: 'w-ag-h1', type: 'heading', label: 'Client Workflows', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                      { id: 'w-ag-l1', type: 'link', label: 'Multi-Site Blueprints', url: '#blueprints', target: '_self', description: 'Export JSON configs across sites', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-globe', align: 'left', spacing: 'normal', visibility: 'all' },
                      { id: 'w-ag-l2', type: 'link', label: 'Editor Governance', url: '#governance', target: '_self', description: 'Hide unused core blocks safely', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-shield', align: 'left', spacing: 'normal', visibility: 'all' },
                    ],
                  },
                  {
                    id: 'tab-ag-col-2',
                    title: 'Agency Starter',
                    span: 6,
                    visibility: 'all',
                    widgets: [
                      { id: 'w-ag-cta', type: 'cta', label: 'Agency Starter Kit', url: '#agency', target: '_self', description: 'Start every build clean and consistent.', imageUrl: '', altText: '', ctaLabel: 'Explore Kit', ctaVariant: 'secondary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                    ],
                  },
                ],
              },
              {
                id: 'tab-publishers',
                label: 'Publishers & Media',
                description: 'Fast editorial layouts at scale',
                iconId: 'builtin-book',
                url: '#publishers',
                columns: [
                  {
                    id: 'tab-pub-col-1',
                    title: 'Editorial Performance',
                    span: 12,
                    visibility: 'all',
                    widgets: [
                      { id: 'w-pub-h1', type: 'heading', label: 'Editorial Performance', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                      { id: 'w-pub-l1', type: 'link', label: 'Dynamic Query Loops', url: '#queries', target: '_self', description: 'Custom post meta & reading time', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-bolt', align: 'left', spacing: 'normal', visibility: 'all' },
                      { id: 'w-pub-l2', type: 'link', label: 'SEO Content Indexing', url: '#seo', target: '_self', description: 'Yoast & Rank Math native bridge', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-compass', align: 'left', spacing: 'normal', visibility: 'all' },
                    ],
                  },
                ],
              },
            ],
            featuredCard: { enabled: false, eyebrow: 'Featured', title: '', description: '', imageUrl: '', altText: '', ctaLabel: 'Learn more', ctaUrl: '#', target: '_self' },
          },
          {
            id: 'mmi-resources',
            label: 'Resources',
            url: '#resources',
            target: '_self',
            iconId: 'builtin-book',
            conditionId: '',
            visibility: 'all',
            hasMegaPanel: true,
            layout: 'featured-split',
            columnPreset: '2-equal',
            panelWidth: '880px',
            columns: [
              {
                id: 'col-res-1',
                title: 'Documentation',
                span: 6,
                visibility: 'all',
                widgets: [
                  { id: 'w-res-h1', type: 'heading', label: 'Documentation', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-res-l1', type: 'link', label: 'Getting Started Guide', url: '#docs', target: '_self', description: 'Install and connect in minutes', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-book', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-res-l2', type: 'link', label: 'Handlebars Helper Reference', url: '#helpers', target: '_self', description: 'Conditional blocks and filters', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-sparkles', align: 'left', spacing: 'normal', visibility: 'all' },
                ],
              },
              {
                id: 'col-res-2',
                title: 'Community',
                span: 6,
                visibility: 'all',
                widgets: [
                  { id: 'w-res-h2', type: 'heading', label: 'Community', url: '', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: '', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-res-l3', type: 'link', label: 'Release Changelog', url: '#changelog', target: '_self', description: 'See what changed in v1.4.0', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-bolt', align: 'left', spacing: 'normal', visibility: 'all' },
                  { id: 'w-res-l4', type: 'link', label: 'Accessibility Checklist', url: '#a11y', target: '_self', description: 'WCAG AA keyboard & touch standards', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-shield', align: 'left', spacing: 'normal', visibility: 'all' },
                ],
              },
            ],
            tabs: [],
            featuredCard: {
              enabled: true,
              eyebrow: 'Release Highlight',
              title: 'BlockCraft Pro v1.4.0',
              description: 'Discover the new responsive Mega Menu builder with slide-in mobile drawer and five WordPress connection modes.',
              imageUrl: '',
              altText: 'BlockCraft Pro v1.4.0',
              ctaLabel: 'Read release notes',
              ctaUrl: '#release-notes',
              target: '_self',
            },
          },
          {
            id: 'mmi-company',
            label: 'Company',
            url: '#company',
            target: '_self',
            iconId: '',
            conditionId: '',
            visibility: 'all',
            hasMegaPanel: true,
            layout: 'compact-flyout',
            columnPreset: '1-full',
            panelWidth: '300px',
            columns: [
              {
                id: 'col-comp-1',
                title: 'Company Links',
                span: 12,
                visibility: 'all',
                widgets: [
                  { id: 'w-comp-l1', type: 'link', label: 'About BlockCraft', url: '#about', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-globe', align: 'left', spacing: 'compact', visibility: 'all' },
                  { id: 'w-comp-l2', type: 'link', label: 'Security & Privacy', url: '#security', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-shield', align: 'left', spacing: 'compact', visibility: 'all' },
                  { id: 'w-comp-l3', type: 'link', label: 'Support Portal', url: '#support', target: '_self', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary', iconId: 'builtin-compass', align: 'left', spacing: 'compact', visibility: 'all' },
                ],
              },
            ],
            tabs: [],
            featuredCard: { enabled: false, eyebrow: '', title: '', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaUrl: '#', target: '_self' },
          },
          {
            id: 'mmi-pricing',
            label: 'Pricing',
            url: '#pricing',
            target: '_self',
            iconId: '',
            conditionId: '',
            visibility: 'all',
            hasMegaPanel: false,
            layout: 'compact-flyout',
            columnPreset: '1-full',
            panelWidth: '280px',
            columns: [],
            tabs: [],
            featuredCard: { enabled: false, eyebrow: '', title: '', description: '', imageUrl: '', altText: '', ctaLabel: '', ctaUrl: '#', target: '_self' },
          },
        ],
      },
    ],
  },
};


