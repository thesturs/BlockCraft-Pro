import {
  MegaMenuColumn,
  MegaMenuDefinition,
  MegaMenuDisplayMode,
  MegaMenuHeaderBehavior,
  MegaMenuItem,
  MegaMenuLayout,
  MegaMenuLogos,
  MegaMenuStylePreset,
  MegaMenuTab,
  MegaMenuWidget,
  MegaMenuWidgetType,
  SvgAsset,
} from '../types/plugin';

export interface ColumnPresetOption {
  id: string;
  label: string;
  spans: number[];
}

export const MEGA_MENU_COLUMN_PRESETS: ColumnPresetOption[] = [
  { id: '1-full', label: '1 Col (Full)', spans: [12] },
  { id: '2-equal', label: '2 Cols (50/50)', spans: [6, 6] },
  { id: '3-equal', label: '3 Cols (Equal)', spans: [4, 4, 4] },
  { id: '4-equal', label: '4 Cols (Equal)', spans: [3, 3, 3, 3] },
  { id: '5-equal', label: '5 Cols', spans: [2, 3, 2, 3, 2] },
  { id: '6-equal', label: '6 Cols', spans: [2, 2, 2, 2, 2, 2] },
  { id: '1-3', label: '1/4 + 3/4', spans: [3, 9] },
  { id: '2-1', label: '2/3 + 1/3', spans: [8, 4] },
  { id: '1-2-1', label: '1/4 + 1/2 + 1/4', spans: [3, 6, 3] },
];

export const MEGA_MENU_LAYOUT_OPTIONS: Array<{
  id: MegaMenuLayout;
  label: string;
  desc: string;
}> = [
  { id: 'multi-column', label: 'Multi-Column Grid', desc: '1–6 flexible columns with span presets.' },
  { id: 'sidebar-tabs', label: 'Sidebar Tabs', desc: 'Left vertical category tabs switch right panes.' },
  { id: 'featured-split', label: 'Featured Card Split', desc: 'Link columns paired with a spotlight card.' },
  { id: 'compact-flyout', label: 'Compact Flyout', desc: 'Narrow quick-link dropdown panel.' },
];

export const MEGA_MENU_DISPLAY_MODES: Array<{
  id: MegaMenuDisplayMode;
  label: string;
  desc: string;
}> = [
  { id: 'horizontal', label: 'Horizontal Navbar', desc: 'Top bar with optional sticky & transparent header.' },
  { id: 'vertical-sidebar', label: 'Vertical Sidebar', desc: 'Pinned left/right static sidebar navigation (Superfly).' },
  { id: 'icon-rail', label: 'Compact Icon Rail', desc: 'Slim icon toolbar that expands on hover or tap.' },
  { id: 'fullscreen', label: 'Fullscreen Overlay', desc: 'Immersive full-viewport overlay triggered by button.' },
  { id: 'push-drawer', label: 'Desktop Push Drawer', desc: 'Slide-in or page-push drawer on desktop & mobile.' },
  { id: 'one-page', label: 'One-Page Smooth Scroll', desc: 'Smooth anchor scrolling with active section scroll-spy.' },
];

export const MEGA_MENU_BADGE_PRESETS = [
  { text: 'NEW', color: '#059669' },
  { text: 'HOT', color: '#ea580c' },
  { text: 'SALE', color: '#e11d48' },
  { text: 'BETA', color: '#2563eb' },
];

export const MEGA_MENU_STYLE_PRESETS: MegaMenuStylePreset[] = [
  {
    id: 'clean-saas',
    name: 'Clean SaaS Horizontal',
    displayMode: 'horizontal',
    inspiration: 'UberMenu / Groovy',
    description: 'Crisp sticky white navbar with multi-column dropdown, search bar, and dual logo support.',
    previewBg: '#ffffff',
    previewText: '#0f172a',
    previewAccent: '#2563eb',
  },
  {
    id: 'transparent-hero',
    name: 'Transparent Hero Header',
    displayMode: 'horizontal',
    inspiration: 'Groovy Mega Menu',
    description: 'Overlays hero banners transparently, solidifies on scroll, and swaps to your sticky logo.',
    previewBg: '#0f172a',
    previewText: '#f8fafc',
    previewAccent: '#38bdf8',
  },
  {
    id: 'dark-executive',
    name: 'Dark Executive Bar',
    displayMode: 'horizontal',
    inspiration: 'UberMenu',
    description: 'High-contrast slate bar with badges, dynamic posts grid, and optional WooCommerce cart.',
    previewBg: '#111827',
    previewText: '#f9fafb',
    previewAccent: '#6366f1',
  },
  {
    id: 'vertical-studio',
    name: 'Vertical Studio Sidebar',
    displayMode: 'vertical-sidebar',
    inspiration: 'Superfly',
    description: 'Fixed left vertical navigation rail with second-row item subtext and expandable sections.',
    previewBg: '#f8fafc',
    previewText: '#0f172a',
    previewAccent: '#2563eb',
  },
  {
    id: 'compact-rail',
    name: 'Compact Icon Rail',
    displayMode: 'icon-rail',
    inspiration: 'Superfly',
    description: 'Slim 68px icon bar that smoothly reveals labels, subtext, and flyout panels on hover.',
    previewBg: '#1e293b',
    previewText: '#f1f5f9',
    previewAccent: '#60a5fa',
  },
  {
    id: 'fullscreen-editorial',
    name: 'Fullscreen Editorial',
    displayMode: 'fullscreen',
    inspiration: 'Superfly / Groovy',
    description: 'Edge-to-edge overlay menu with large typography, embedded search, and contact form support.',
    previewBg: '#0f172a',
    previewText: '#ffffff',
    previewAccent: '#f59e0b',
  },
];

export const MEGA_MENU_WIDGET_PALETTE: Array<{
  type: MegaMenuWidgetType;
  label: string;
  desc: string;
  group?: 'core' | 'pro';
}> = [
  { type: 'link', label: 'Link Item', desc: 'Title, URL, description, and optional icon.', group: 'core' },
  { type: 'heading', label: 'Section Heading', desc: 'Group label above column links.', group: 'core' },
  { type: 'card', label: 'Featured Card', desc: 'Promo card with summary, image, and CTA.', group: 'core' },
  { type: 'image', label: 'Image Banner', desc: 'Responsive media frame with alt text & caption.', group: 'core' },
  { type: 'cta', label: 'CTA Button', desc: 'Primary, secondary, or ghost action button.', group: 'core' },
  { type: 'icon', label: 'Icon Callout', desc: 'Standalone icon paired with a short label.', group: 'core' },
  { type: 'divider', label: 'Divider Line', desc: 'Clean hairline horizontal separator.', group: 'core' },
  { type: 'search', label: 'Live Search Bar', desc: 'WordPress search input with optional instant results.', group: 'pro' },
  { type: 'shortcode', label: 'Shortcode Embed', desc: 'Render any WordPress shortcode inside a dropdown.', group: 'pro' },
  { type: 'dynamic-posts', label: 'Dynamic Posts Grid', desc: 'Auto-grid of recent posts, categories, or CPTs.', group: 'pro' },
  { type: 'wc-cart', label: 'WooCommerce Cart', desc: 'Live cart count & subtotal (auto-hides if WC inactive).', group: 'pro' },
];

export const BUILTIN_MENU_ICONS: SvgAsset[] = [
  {
    id: 'builtin-compass',
    name: 'Compass',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  },
  {
    id: 'builtin-layers',
    name: 'Layers',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  },
  {
    id: 'builtin-bolt',
    name: 'Lightning',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  },
  {
    id: 'builtin-shield',
    name: 'Shield',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  },
  {
    id: 'builtin-book',
    name: 'Book',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  },
  {
    id: 'builtin-grid',
    name: 'Grid',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
  },
  {
    id: 'builtin-globe',
    name: 'Globe',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  },
  {
    id: 'builtin-star',
    name: 'Star',
    category: 'icon',
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  },
];

export function resolveIconSvg(iconId: string, libraryAssets: SvgAsset[]): string | null {
  if (!iconId) return null;
  const fromLibrary = libraryAssets.find((a) => a.id === iconId);
  if (fromLibrary) return fromLibrary.svg;
  const fromBuiltin = BUILTIN_MENU_ICONS.find((i) => i.id === iconId);
  return fromBuiltin ? fromBuiltin.svg : null;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function createWidget(type: MegaMenuWidgetType): MegaMenuWidget {
  const base: MegaMenuWidget = {
    id: uid('mw'),
    type,
    label: '',
    url: '#',
    target: '_self',
    description: '',
    imageUrl: '',
    altText: '',
    ctaLabel: '',
    ctaVariant: 'primary',
    iconId: '',
    align: 'left',
    spacing: 'normal',
    visibility: 'all',
  };

  switch (type) {
    case 'heading':
      return { ...base, label: 'Section Heading', url: '' };
    case 'link':
      return {
        ...base,
        label: 'Navigation Link',
        description: 'Short helpful link summary',
        iconId: 'builtin-compass',
      };
    case 'card':
      return {
        ...base,
        label: 'Featured Resource',
        description: 'Highlight a product update, guide, or announcement right inside your dropdown.',
        ctaLabel: 'Explore',
        ctaVariant: 'primary',
      };
    case 'image':
      return {
        ...base,
        label: 'Visual banner caption',
        altText: 'Promotional navigation graphic',
        imageUrl: '',
      };
    case 'cta':
      return {
        ...base,
        label: 'Get Started',
        ctaLabel: 'Get Started',
        ctaVariant: 'primary',
      };
    case 'icon':
      return {
        ...base,
        label: 'Quick Icon Link',
        iconId: 'builtin-bolt',
      };
    case 'divider':
      return { ...base, label: 'Divider', url: '' };
    case 'search':
      return {
        ...base,
        label: 'Search Site',
        url: '',
        placeholder: 'Search articles, docs, products…',
        showLiveResults: true,
        ctaLabel: 'Search',
      };
    case 'shortcode':
      return {
        ...base,
        label: 'Shortcode Block',
        url: '',
        shortcode: '',
      };
    case 'dynamic-posts':
      return {
        ...base,
        label: 'Latest Posts',
        url: '',
        dynamicSource: 'posts',
        postType: 'post',
        categorySlug: '',
        itemCount: 3,
        showThumb: true,
        showExcerpt: false,
        gridColumns: 1,
      };
    case 'wc-cart':
      return {
        ...base,
        label: 'Shopping Cart',
        url: '',
        showSubtotal: true,
        emptyLabel: 'Cart (0)',
      };
  }
}

export function defaultHeaderBehavior(): MegaMenuHeaderBehavior {
  return {
    sticky: false,
    stickyScrollOffsetPx: 48,
    stickySolidBg: '#ffffff',
    transparentOverHero: false,
    drawerPushContent: false,
    sidebarPosition: 'left',
    iconRailWidthPx: 68,
    smoothScroll: true,
    scrollSpy: false,
  };
}

export function defaultLogos(): MegaMenuLogos {
  return {
    defaultUrl: '',
    altLogoUrl: '',
    altText: '',
    maxHeightPx: 36,
  };
}

export function createColumn(span = 4, title = ''): MegaMenuColumn {
  return {
    id: uid('mc'),
    title,
    span,
    visibility: 'all',
    widgets: [],
  };
}

export function createTab(label = 'Category Tab'): MegaMenuTab {
  return {
    id: uid('mt'),
    label,
    description: 'Links and resources for this category.',
    iconId: 'builtin-layers',
    url: '#',
    columns: [createColumn(6, 'Core Pages'), createColumn(6, 'Resources')],
  };
}

export function createMenuItem(index: number): MegaMenuItem {
  return {
    id: uid('mi'),
    label: `Menu Item ${index}`,
    url: '#',
    target: '_self',
    iconId: '',
    conditionId: '',
    visibility: 'all',
    hasMegaPanel: true,
    layout: 'multi-column',
    columnPreset: '2-equal',
    panelWidth: '960px',
    columns: [createColumn(6, 'Column 1'), createColumn(6, 'Column 2')],
    tabs: [createTab('Overview'), createTab('Guides')],
    featuredCard: {
      enabled: true,
      eyebrow: 'Featured',
      title: 'Explore Highlights',
      description: 'Spotlight a key page, launch, or documentation hub alongside your links.',
      imageUrl: '',
      altText: 'Featured highlight preview',
      ctaLabel: 'Learn More',
      ctaUrl: '#',
      target: '_self',
    },
  };
}

export function createMegaMenu(index: number): MegaMenuDefinition {
  const slug = `mega-menu-${index}`;
  return {
    id: uid('mm'),
    name: `Mega Menu ${index}`,
    slug,
    displayMode: 'horizontal',
    headerBehavior: defaultHeaderBehavior(),
    logos: defaultLogos(),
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
      borderRadius: '10px',
      shadow: 'elevated',
      animation: 'slide-down',
      trigger: 'hover',
      itemGap: '24px',
    },
    mobile: {
      drawerSide: 'right',
      toggleLabel: 'Menu',
      showBrandHeader: true,
      brandTitle: 'Navigation',
      swipeToClose: true,
      closeOnLinkClick: true,
      stickyDrawerHeader: true,
      footerCtaLabel: '',
      footerCtaUrl: '#',
    },
    items: [createMenuItem(1)],
  };
}

export function createMegaMenuFromPreset(
  presetId: string,
  index: number
): MegaMenuDefinition {
  const base = createMegaMenu(index);
  const preset = MEGA_MENU_STYLE_PRESETS.find((p) => p.id === presetId);
  if (!preset) return base;

  const isDark = preset.previewBg === '#0f172a' || preset.previewBg === '#111827' || preset.previewBg === '#1e293b';
  const menu: MegaMenuDefinition = {
    ...base,
    name: preset.name,
    slug: `${preset.id}-${index}`,
    displayMode: preset.displayMode,
    headerBehavior: {
      ...defaultHeaderBehavior(),
      sticky: preset.id === 'clean-saas' || preset.id === 'transparent-hero' || preset.id === 'dark-executive',
      transparentOverHero: preset.id === 'transparent-hero',
      stickySolidBg: preset.id === 'transparent-hero' ? '#0f172a' : preset.previewBg,
      drawerPushContent: preset.displayMode === 'push-drawer',
    },
    theme: {
      ...base.theme,
      surfaceColor: preset.previewBg,
      textColor: preset.previewText,
      mutedColor: isDark ? '#94a3b8' : '#64748b',
      accentColor: preset.previewAccent,
      borderColor: isDark ? '#334155' : '#e2e8f0',
    },
  };

  const firstItem = createMenuItem(1);
  firstItem.label = 'Explore';
  firstItem.subtitle = 'Discover features & guides';
  firstItem.badge = { text: 'NEW', color: preset.previewAccent };
  firstItem.columns = [
    {
      ...createColumn(6, 'Featured'),
      widgets: [
        createWidget('heading'),
        createWidget('link'),
        preset.id === 'clean-saas' || preset.id === 'fullscreen-editorial'
          ? createWidget('search')
          : createWidget('dynamic-posts'),
      ],
    },
    {
      ...createColumn(6, 'Quick Access'),
      widgets: [
        createWidget('card'),
        ...(preset.id === 'dark-executive' ? [createWidget('wc-cart')] : [createWidget('cta')]),
      ],
    },
  ];

  const secondItem = createMenuItem(2);
  secondItem.label = 'Resources';
  secondItem.subtitle = 'Guides & updates';
  secondItem.hasMegaPanel = false;
  secondItem.columns = [];
  secondItem.tabs = [];

  menu.items = [firstItem, secondItem];
  return menu;
}

export function applyColumnPresetToColumns(
  columns: MegaMenuColumn[],
  presetId: string
): MegaMenuColumn[] {
  const preset = MEGA_MENU_COLUMN_PRESETS.find((p) => p.id === presetId);
  if (!preset) return columns;

  return preset.spans.map((span, idx) => {
    const existing = columns[idx];
    if (existing) {
      return { ...existing, span };
    }
    return createColumn(span, `Column ${idx + 1}`);
  });
}

export function widgetTypeLabel(type: MegaMenuWidgetType): string {
  return MEGA_MENU_WIDGET_PALETTE.find((w) => w.type === type)?.label ?? type;
}

export function getSuggestedWpLocations(): Array<{ slug: string; label: string }> {
  return [
    { slug: 'primary', label: 'Primary Navigation (primary)' },
    { slug: 'header', label: 'Header Menu (header)' },
    { slug: 'main', label: 'Main Menu (main)' },
    { slug: 'menu-1', label: 'Primary Menu Slot (menu-1)' },
    { slug: 'top', label: 'Top Bar Menu (top)' },
    { slug: 'mobile', label: 'Mobile Menu (mobile)' },
  ];
}
