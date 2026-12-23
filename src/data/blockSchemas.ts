/**
 * Single Source of Truth Schema Registry for all 73 built-in BlockCraft Pro blocks
 * (50 Essential Blocks + 23 Unique BlockCraft blocks).
 *
 * Drives:
 *  1. Exact per-block `blocks/{slug}/block.json` attribute schemas (zero bloated shared superset)
 *  2. Lean compiled `blocks/blocks-manifest.php` for WordPress 6.7+/7.2 metadata collection
 *  3. Tailored native WordPress Gutenberg InspectorControls, Media Library pickers,
 *     structured Repeater row editors, and on-canvas InnerBlocks/RichText/ServerSideRender
 *     preview modes inside `assets/js/blockcraft-editor.js`.
 */

/**
 * All 46 built-in BlockCraft Pro blocks eligible for Smart Guard & Force Edge-to-Edge
 * Full-Width Breakout controls (layout containers + hero, slider, gallery, grid, media,
 * map, ticker, comparison, and section/showcase blocks; excludes micro/inline/overlay blocks).
 */
export const BREAKOUT_ELIGIBLE_SHORT_SLUGS: Set<string> = new Set([
  // Layout containers (6)
  'element',
  'row',
  'flex-container',
  'query',
  'looper',
  'shape',
  // Hero, slider, carousel & showcase (11)
  'carousel',
  'parallax-slider',
  'post-carousel',
  'testimonial-slider',
  'woo-product-carousel',
  'stack-cards',
  'call-to-action',
  'interactive-promo',
  'interactive-cards',
  'notice',
  'content-ticker',
  // Galleries, grids, media & maps (15)
  'media',
  'image-gallery',
  'advanced-masonry',
  'image-accordion',
  'image-comparison',
  'hotspot',
  'video-embed',
  'lottie',
  'client-logo',
  'post-grid',
  'post-tab',
  'woo-product-grid',
  'google-map',
  'leaflet-map',
  'timeline',
  // Rich sections, tables & comparisons (14)
  'tabs',
  'accordion',
  'faq',
  'advanced-toggle',
  'flip-box',
  'pricing-table',
  'team-member',
  'testimonial',
  'fun-fact',
  'table-builder',
  'chart',
  'review-comparison',
  'wc-comparison',
  'countdown-timer',
]);

export interface BlockAttributeSpec {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  default: string | number | boolean | Record<string, unknown> | unknown[];
}

export interface RepeaterColumnSpec {
  key: string;
  label: string;
  type: 'text' | 'url' | 'media' | 'number';
  placeholder?: string;
}

export interface BlockControlSpec {
  attr: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'url'
    | 'media'
    | 'number'
    | 'range'
    | 'select'
    | 'toggle'
    | 'datetime'
    | 'color'
    | 'repeater';
  panel?: 'content' | 'layout' | 'style';
  placeholder?: string;
  help?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: { label: string; value: string }[];
  columns?: RepeaterColumnSpec[];
  addLabel?: string;
  defaultRow?: string;
}

export type BlockSupportProfile =
  | 'layout'
  | 'typography'
  | 'media'
  | 'interactive'
  | 'card'
  | 'query';

export interface BlockSchemaDefinition {
  shortSlug: string;
  icon: string;
  editorMode: 'innerBlocks' | 'native' | 'richText' | 'ssr';
  interactive: boolean;
  hasAccentColor?: boolean;
  supportProfile?: BlockSupportProfile;
  attributes: Record<string, BlockAttributeSpec>;
  controls: BlockControlSpec[];
}

export const UNIVERSAL_BLOCK_ATTRIBUTES: Record<string, BlockAttributeSpec> = {
  ebPreset: { type: 'string', default: 'clean' },
  ebStyle: { type: 'object', default: {} },
  globalStyle: { type: 'string', default: '' },
  textAlign: { type: 'string', default: '' },
  bcAnimation: { type: 'object', default: {} },
  bcConditionId: { type: 'string', default: '' },
  bcInlineCondition: { type: 'string', default: '' },
  bcConditionInvert: { type: 'boolean', default: false },
};

/**
 * 15 blocks that require live WordPress/WooCommerce server queries or external runtime engines.
 * All other 58 built-in blocks render as instant, native visual Gutenberg canvas components
 * with the full Essential Blocks 3-tab Inspector (General / Style / Advanced).
 */
export const LIVE_SSR_SHORT_SLUGS = new Set<string>([
  'query',
  'looper',
  'navigation',
  'breadcrumb',
  'page-list',
  'post-grid',
  'post-tab',
  'post-carousel',
  'taxonomy',
  'wc-add-to-cart',
  'wc-comparison',
  'woo-product-grid',
  'woo-product-carousel',
  'leaflet-map',
  'lottie',
]);

export const INNER_BLOCKS_SHORT_SLUGS = new Set<string>([
  'element',
  'row',
  'flex-container',
  'off-canvas',
  'modal',
]);

export const MEDIA_SUPPORT_SLUGS = new Set<string>([
  'media',
  'image-gallery',
  'advanced-masonry',
  'image-comparison',
  'image-accordion',
  'interactive-promo',
  'parallax-slider',
  'hotspot',
  'video-embed',
  'client-logo',
  'shape',
  'google-map',
  'leaflet-map',
  'lottie',
]);

export const TYPOGRAPHY_SUPPORT_SLUGS = new Set<string>([
  'text',
  'call-to-action',
  'notice',
  'drop-cap',
  'fancy-text',
  'dual-button',
  'creative-button',
  'back-to-top',
  'fun-fact',
  'testimonial',
  'icon-list',
  'header-info',
]);

export const BLOCK_SCHEMAS: Record<string, BlockSchemaDefinition> = {
  // =========================================================================
  // 10 CORE FOUNDATION BLOCKS
  // =========================================================================
  element: {
    shortSlug: 'element',
    icon: 'screenoptions',
    editorMode: 'innerBlocks',
    interactive: false,
    hasAccentColor: false,
    attributes: {
      tagName: { type: 'string', default: 'div' },
      layout: { type: 'string', default: 'block' },
      columns: { type: 'number', default: 2 },
      gap: { type: 'number', default: 20 },
      padding: { type: 'number', default: 24 },
      backgroundColor: { type: 'string', default: '' },
      textColor: { type: 'string', default: '' },
      borderRadius: { type: 'number', default: 12 },
    },
    controls: [
      {
        attr: 'tagName',
        label: 'HTML Wrapper Tag',
        type: 'select',
        panel: 'layout',
        options: [
          { label: '<div>', value: 'div' },
          { label: '<section>', value: 'section' },
          { label: '<article>', value: 'article' },
          { label: '<header>', value: 'header' },
          { label: '<footer>', value: 'footer' },
          { label: '<main>', value: 'main' },
          { label: '<aside>', value: 'aside' },
        ],
      },
      {
        attr: 'layout',
        label: 'Container Layout',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Block (Stack)', value: 'block' },
          { label: 'Flex Row', value: 'flex' },
          { label: 'CSS Grid', value: 'grid' },
        ],
      },
      { attr: 'columns', label: 'Grid Columns', type: 'range', panel: 'layout', min: 1, max: 6, step: 1 },
      { attr: 'gap', label: 'Inner Gap (px)', type: 'range', panel: 'layout', min: 0, max: 64, step: 4 },
      { attr: 'padding', label: 'Padding (px)', type: 'range', panel: 'style', min: 0, max: 96, step: 4 },
      { attr: 'borderRadius', label: 'Border Radius (px)', type: 'range', panel: 'style', min: 0, max: 48, step: 2 },
      { attr: 'backgroundColor', label: 'Background Color', type: 'color', panel: 'style' },
      { attr: 'textColor', label: 'Text Color', type: 'color', panel: 'style' },
    ],
  },

  text: {
    shortSlug: 'text',
    icon: 'editor-textcolor',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: false,
    attributes: {
      tagName: { type: 'string', default: 'p' },
      content: { type: 'string', default: 'Write smart text or insert {{post_title}} dynamic tags.' },
      url: { type: 'string', default: '' },
      textColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'tagName',
        label: 'HTML Tag',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Paragraph (<p>)', value: 'p' },
          { label: 'Heading 1 (<h1>)', value: 'h1' },
          { label: 'Heading 2 (<h2>)', value: 'h2' },
          { label: 'Heading 3 (<h3>)', value: 'h3' },
          { label: 'Heading 4 (<h4>)', value: 'h4' },
          { label: 'Inline Span (<span>)', value: 'span' },
          { label: 'Link / Button (<a>)', value: 'a' },
        ],
      },
      { attr: 'content', label: 'Text Content', type: 'textarea', panel: 'content', help: 'Supports dynamic tags like {{post_title}} and {{site_name}}.' },
      { attr: 'url', label: 'Link URL (for <a> tag)', type: 'url', panel: 'content', placeholder: 'https://example.com' },
      { attr: 'textColor', label: 'Text Color', type: 'color', panel: 'style' },
    ],
  },

  media: {
    shortSlug: 'media',
    icon: 'format-image',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      imageUrl: { type: 'string', default: 'https://placehold.co/960x540/f1f5f9/0f172a?text=Responsive+Media' },
      altText: { type: 'string', default: '' },
      title: { type: 'string', default: '' },
      borderRadius: { type: 'number', default: 8 },
    },
    controls: [
      { attr: 'imageUrl', label: 'Image', type: 'media', panel: 'content' },
      { attr: 'altText', label: 'Alt Text', type: 'text', panel: 'content', placeholder: 'Describe image for accessibility' },
      { attr: 'title', label: 'Caption (Optional)', type: 'text', panel: 'content', placeholder: 'Optional figure caption' },
      { attr: 'borderRadius', label: 'Corner Radius (px)', type: 'range', panel: 'style', min: 0, max: 40, step: 2 },
    ],
  },

  shape: {
    shortSlug: 'shape',
    icon: 'star-empty',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      shapeType: { type: 'string', default: 'wave' },
      title: { type: 'string', default: '' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'shapeType',
        label: 'Shape Style',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Smooth Wave Divider', value: 'wave' },
          { label: 'Angled Slant', value: 'slant' },
          { label: 'Clean Rule Line', value: 'divider' },
          { label: 'Geometric Dots', value: 'dots' },
        ],
      },
      { attr: 'title', label: 'Accessible Label (Optional)', type: 'text', panel: 'content', placeholder: 'Leave blank for decorative' },
      { attr: 'accentColor', label: 'Shape Color', type: 'color', panel: 'style' },
    ],
  },

  query: {
    shortSlug: 'query',
    icon: 'grid-view',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      postType: { type: 'string', default: 'post' },
      perPage: { type: 'number', default: 6 },
      columns: { type: 'number', default: 3 },
    },
    controls: [
      {
        attr: 'postType',
        label: 'Post Type',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Posts (post)', value: 'post' },
          { label: 'Pages (page)', value: 'page' },
          { label: 'Products (product)', value: 'product' },
        ],
      },
      { attr: 'perPage', label: 'Items Per Page', type: 'range', panel: 'layout', min: 1, max: 24, step: 1 },
      { attr: 'columns', label: 'Grid Columns', type: 'range', panel: 'layout', min: 1, max: 4, step: 1 },
    ],
  },

  looper: {
    shortSlug: 'looper',
    icon: 'list-view',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      columns: { type: 'number', default: 3 },
      itemsText: { type: 'string', default: 'Item One|Reusable looper item\nItem Two|Structured dynamic grid\nItem Three|Zero bloat native markup' },
    },
    controls: [
      { attr: 'columns', label: 'Grid Columns', type: 'range', panel: 'layout', min: 1, max: 4, step: 1 },
      {
        attr: 'itemsText',
        label: 'Looper Cards',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Card',
        defaultRow: 'New Item|Card description',
        columns: [
          { key: '0', label: 'Title', type: 'text', placeholder: 'Card heading' },
          { key: '1', label: 'Description', type: 'text', placeholder: 'Card body copy' },
        ],
      },
    ],
  },

  tabs: {
    shortSlug: 'tabs',
    icon: 'index-card',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      itemsText: { type: 'string', default: 'Overview|Tab one content goes here.\nSpecifications|Tab two content with clear details.\nFAQ|Common questions answered cleanly.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Tab Panels',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Tab',
        defaultRow: 'New Tab|Tab panel content',
        columns: [
          { key: '0', label: 'Tab Label', type: 'text', placeholder: 'Tab title' },
          { key: '1', label: 'Panel Content', type: 'text', placeholder: 'Panel text or HTML' },
        ],
      },
      { attr: 'accentColor', label: 'Active Tab Color', type: 'color', panel: 'style' },
    ],
  },

  accordion: {
    shortSlug: 'accordion',
    icon: 'menu',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      itemsText: { type: 'string', default: 'Section One|Accordion panel content.\nSection Two|Additional expandable details.' },
      allowMultiple: { type: 'boolean', default: false },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Accordion Items',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Section',
        defaultRow: 'New Section|Section body copy',
        columns: [
          { key: '0', label: 'Heading', type: 'text', placeholder: 'Section title' },
          { key: '1', label: 'Panel Content', type: 'text', placeholder: 'Expanded copy' },
        ],
      },
      { attr: 'allowMultiple', label: 'Allow Multiple Open', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  carousel: {
    shortSlug: 'carousel',
    icon: 'slides',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      itemsText: { type: 'string', default: 'Slide 1|Fast CSS scroll-snap carousel\nSlide 2|Accessible keyboard navigation\nSlide 3|Touch-friendly swipe momentum' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Carousel Slides',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Slide',
        defaultRow: 'New Slide|Slide summary copy',
        columns: [
          { key: '0', label: 'Slide Title', type: 'text', placeholder: 'Heading' },
          { key: '1', label: 'Slide Content', type: 'text', placeholder: 'Description' },
        ],
      },
    ],
  },

  navigation: {
    shortSlug: 'navigation',
    icon: 'admin-links',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      title: { type: 'string', default: 'Primary Navigation' },
      itemsText: { type: 'string', default: 'Home|/\nAbout|/about\nBlog|/blog\nContact|/contact' },
    },
    controls: [
      { attr: 'title', label: 'ARIA Navigation Label', type: 'text', panel: 'content', placeholder: 'Primary Navigation' },
      {
        attr: 'itemsText',
        label: 'Navigation Links',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Link',
        defaultRow: 'Page|/page',
        columns: [
          { key: '0', label: 'Link Label', type: 'text', placeholder: 'Menu label' },
          { key: '1', label: 'URL', type: 'url', placeholder: '/path or https://' },
        ],
      },
    ],
  },

  // =========================================================================
  // 42 GUTENKIT EXTENDED BLOCKS
  // =========================================================================
  'off-canvas': {
    shortSlug: 'off-canvas',
    icon: 'align-pull-right',
    editorMode: 'innerBlocks',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      buttonLabel: { type: 'string', default: 'Open Panel' },
      title: { type: 'string', default: 'Off-Canvas Panel' },
      side: { type: 'string', default: 'right' },
      content: { type: 'string', default: 'Add drawer content or drop any Gutenberg blocks inside.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'buttonLabel', label: 'Trigger Button Label', type: 'text', panel: 'content' },
      { attr: 'title', label: 'Drawer Header Title', type: 'text', panel: 'content' },
      {
        attr: 'side',
        label: 'Drawer Slide Side',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Right Side', value: 'right' },
          { label: 'Left Side', value: 'left' },
        ],
      },
      { attr: 'content', label: 'Fallback Text (when no inner blocks)', type: 'textarea', panel: 'content' },
      { attr: 'accentColor', label: 'Button Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'advanced-toggle': {
    shortSlug: 'advanced-toggle',
    icon: 'leftright',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      labelA: { type: 'string', default: 'Monthly' },
      labelB: { type: 'string', default: 'Annual' },
      panelA: { type: 'string', default: 'Primary plan details go here.' },
      panelB: { type: 'string', default: 'Alternate plan details (save 20%) go here.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'labelA', label: 'First Option Label', type: 'text', panel: 'content' },
      { attr: 'panelA', label: 'First Panel Content', type: 'textarea', panel: 'content' },
      { attr: 'labelB', label: 'Second Option Label', type: 'text', panel: 'content' },
      { attr: 'panelB', label: 'Second Panel Content', type: 'textarea', panel: 'content' },
      { attr: 'accentColor', label: 'Active Toggle Color', type: 'color', panel: 'style' },
    ],
  },

  'advanced-tooltip': {
    shortSlug: 'advanced-tooltip',
    icon: 'info-outline',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      content: { type: 'string', default: 'Hover for info' },
      tooltipText: { type: 'string', default: 'Helpful contextual detail.' },
      position: { type: 'string', default: 'top' },
    },
    controls: [
      { attr: 'content', label: 'Trigger Text', type: 'text', panel: 'content' },
      { attr: 'tooltipText', label: 'Tooltip Bubble Text', type: 'textarea', panel: 'content' },
      {
        attr: 'position',
        label: 'Popover Placement',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Top', value: 'top' },
          { label: 'Bottom', value: 'bottom' },
          { label: 'Left', value: 'left' },
          { label: 'Right', value: 'right' },
        ],
      },
    ],
  },

  'image-accordion': {
    shortSlug: 'image-accordion',
    icon: 'columns',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      orientation: { type: 'string', default: 'horizontal' },
      itemsText: {
        type: 'string',
        default:
          'Design|https://placehold.co/600x400/e2e8f0/0f172a?text=Design|Clean systems\nBuild|https://placehold.co/600x400/dbeafe/1e3a8a?text=Build|Fast blocks\nLaunch|https://placehold.co/600x400/dcfce7/14532d?text=Launch|Zero bloat',
      },
    },
    controls: [
      {
        attr: 'orientation',
        label: 'Orientation',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Horizontal Strip', value: 'horizontal' },
          { label: 'Vertical Stack', value: 'vertical' },
        ],
      },
      {
        attr: 'itemsText',
        label: 'Accordion Panels',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Image Panel',
        defaultRow: 'Slide|https://placehold.co/600x400/e2e8f0/0f172a?text=Slide|Caption',
        columns: [
          { key: '0', label: 'Title', type: 'text', placeholder: 'Panel title' },
          { key: '1', label: 'Image', type: 'media', placeholder: 'Image URL' },
          { key: '2', label: 'Subtitle', type: 'text', placeholder: 'Short caption' },
        ],
      },
    ],
  },

  'image-comparison': {
    shortSlug: 'image-comparison',
    icon: 'image-flip-horizontal',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      beforeUrl: { type: 'string', default: 'https://placehold.co/800x450/e2e8f0/0f172a?text=Before' },
      afterUrl: { type: 'string', default: 'https://placehold.co/800x450/2563eb/ffffff?text=After' },
      beforeLabel: { type: 'string', default: 'Before' },
      afterLabel: { type: 'string', default: 'After' },
    },
    controls: [
      { attr: 'beforeUrl', label: 'Before Image', type: 'media', panel: 'content' },
      { attr: 'beforeLabel', label: 'Before Badge Label', type: 'text', panel: 'content' },
      { attr: 'afterUrl', label: 'After Image', type: 'media', panel: 'content' },
      { attr: 'afterLabel', label: 'After Badge Label', type: 'text', panel: 'content' },
    ],
  },

  'flip-box': {
    shortSlug: 'flip-box',
    icon: 'image-rotate',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      frontTitle: { type: 'string', default: 'Front Title' },
      frontDesc: { type: 'string', default: 'Hover or click to reveal details.' },
      backTitle: { type: 'string', default: 'Back Title' },
      backDesc: { type: 'string', default: 'Additional highlight or CTA appears here.' },
      ctaLabel: { type: 'string', default: 'Learn More' },
      url: { type: 'string', default: '#' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'frontTitle', label: 'Front Face Title', type: 'text', panel: 'content' },
      { attr: 'frontDesc', label: 'Front Face Description', type: 'textarea', panel: 'content' },
      { attr: 'backTitle', label: 'Back Face Title', type: 'text', panel: 'content' },
      { attr: 'backDesc', label: 'Back Face Description', type: 'textarea', panel: 'content' },
      { attr: 'ctaLabel', label: 'Back CTA Label (Optional)', type: 'text', panel: 'content' },
      { attr: 'url', label: 'Back CTA URL', type: 'url', panel: 'content' },
      { attr: 'accentColor', label: 'Back Face Accent Color', type: 'color', panel: 'style' },
    ],
  },

  hotspot: {
    shortSlug: 'hotspot',
    icon: 'location',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      imageUrl: { type: 'string', default: 'https://placehold.co/800x450/f1f5f9/0f172a?text=Interactive+Image' },
      altText: { type: 'string', default: 'Interactive hotspot image' },
      itemsText: { type: 'string', default: '28|38|Feature A|Details about area A\n68|62|Feature B|Details about area B' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'imageUrl', label: 'Canvas Image', type: 'media', panel: 'content' },
      { attr: 'altText', label: 'Image Alt Text', type: 'text', panel: 'content' },
      {
        attr: 'itemsText',
        label: 'Hotspot Pins',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Pin',
        defaultRow: '50|50|New Hotspot|Pin description',
        columns: [
          { key: '0', label: 'X %', type: 'number', placeholder: '4–96' },
          { key: '1', label: 'Y %', type: 'number', placeholder: '4–96' },
          { key: '2', label: 'Title', type: 'text', placeholder: 'Pin label' },
          { key: '3', label: 'Description', type: 'text', placeholder: 'Popover text' },
        ],
      },
      { attr: 'accentColor', label: 'Pin Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'countdown-timer': {
    shortSlug: 'countdown-timer',
    icon: 'clock',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      targetDate: { type: 'string', default: '2027-01-01T00:00' },
      expiryText: { type: 'string', default: 'This event has started.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'targetDate', label: 'Target Date & Time', type: 'datetime', panel: 'content' },
      { attr: 'expiryText', label: 'Expired Message', type: 'text', panel: 'content' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'content-ticker': {
    shortSlug: 'content-ticker',
    icon: 'megaphone',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      badgeLabel: { type: 'string', default: 'Latest' },
      itemsText: { type: 'string', default: 'Release 2.0.0 is live|#\nFast, accessible Gutenberg blocks|#\nZero external script bloat|#' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'badgeLabel', label: 'Ticker Badge Text', type: 'text', panel: 'content' },
      {
        attr: 'itemsText',
        label: 'Ticker Headlines',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Headline',
        defaultRow: 'New Announcement|#',
        columns: [
          { key: '0', label: 'Headline', type: 'text', placeholder: 'Ticker text' },
          { key: '1', label: 'URL', type: 'url', placeholder: 'https:// or #' },
        ],
      },
      { attr: 'accentColor', label: 'Badge Color', type: 'color', panel: 'style' },
    ],
  },

  'back-to-top': {
    shortSlug: 'back-to-top',
    icon: 'arrow-up-alt',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      content: { type: 'string', default: 'Back to top' },
      threshold: { type: 'number', default: 300 },
      floating: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'content', label: 'Button Label', type: 'text', panel: 'content' },
      { attr: 'floating', label: 'Floating Corner Button', type: 'toggle', panel: 'layout', help: 'Renders inline inside the editor canvas so you can always select and style it.' },
      { attr: 'threshold', label: 'Reveal Scroll Threshold (px)', type: 'range', panel: 'layout', min: 0, max: 1200, step: 50 },
      { attr: 'accentColor', label: 'Button Color', type: 'color', panel: 'style' },
    ],
  },

  'advanced-search': {
    shortSlug: 'advanced-search',
    icon: 'search',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      placeholder: { type: 'string', default: 'Search posts and pages...' },
      buttonLabel: { type: 'string', default: 'Search' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'placeholder', label: 'Input Placeholder', type: 'text', panel: 'content' },
      { attr: 'buttonLabel', label: 'Submit Button Label', type: 'text', panel: 'content' },
      { attr: 'accentColor', label: 'Button Accent Color', type: 'color', panel: 'style' },
    ],
  },

  faq: {
    shortSlug: 'faq',
    icon: 'editor-help',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      itemsText: {
        type: 'string',
        default:
          'How fast are BlockCraft blocks?|All blocks use semantic HTML, minimal CSS, and on-demand JS with zero jQuery dependency.\nIs FAQ Schema included?|Yes — optional Schema.org FAQPage JSON-LD is generated automatically.',
      },
      enableSchema: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Questions & Answers',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add FAQ',
        defaultRow: 'New Question?|Helpful answer text.',
        columns: [
          { key: '0', label: 'Question', type: 'text', placeholder: 'Question' },
          { key: '1', label: 'Answer', type: 'text', placeholder: 'Answer' },
        ],
      },
      { attr: 'enableSchema', label: 'Output Schema.org FAQPage JSON-LD', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'dual-button': {
    shortSlug: 'dual-button',
    icon: 'button',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      primaryLabel: { type: 'string', default: 'Get Started' },
      primaryUrl: { type: 'string', default: '#' },
      secondaryLabel: { type: 'string', default: 'Learn More' },
      secondaryUrl: { type: 'string', default: '#' },
      dividerLabel: { type: 'string', default: 'or' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'primaryLabel', label: 'Primary Button Text', type: 'text', panel: 'content' },
      { attr: 'primaryUrl', label: 'Primary Button URL', type: 'url', panel: 'content' },
      { attr: 'dividerLabel', label: 'Middle Connector (Optional)', type: 'text', panel: 'content', placeholder: 'or' },
      { attr: 'secondaryLabel', label: 'Secondary Button Text', type: 'text', panel: 'content' },
      { attr: 'secondaryUrl', label: 'Secondary Button URL', type: 'url', panel: 'content' },
      { attr: 'accentColor', label: 'Primary Button Color', type: 'color', panel: 'style' },
    ],
  },

  'creative-button': {
    shortSlug: 'creative-button',
    icon: 'controls-forward',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      content: { type: 'string', default: 'Explore More' },
      url: { type: 'string', default: '#' },
      effect: { type: 'string', default: 'sweep' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'content', label: 'Button Label', type: 'text', panel: 'content' },
      { attr: 'url', label: 'Destination URL', type: 'url', panel: 'content' },
      {
        attr: 'effect',
        label: 'Hover Animation Style',
        type: 'select',
        panel: 'style',
        options: [
          { label: 'Sweep', value: 'sweep' },
          { label: 'Lift', value: 'lift' },
          { label: 'Underline', value: 'underline' },
        ],
      },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'fancy-text': {
    shortSlug: 'fancy-text',
    icon: 'heading',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      prefix: { type: 'string', default: 'Build' },
      words: { type: 'string', default: 'modern,accessible,lightweight' },
      suffix: { type: 'string', default: 'websites faster.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'prefix', label: 'Prefix Text', type: 'text', panel: 'content' },
      { attr: 'words', label: 'Rotating Words (Comma-Separated)', type: 'text', panel: 'content', help: 'Example: modern, accessible, lightweight' },
      { attr: 'suffix', label: 'Suffix Text', type: 'text', panel: 'content' },
      { attr: 'accentColor', label: 'Highlight Word Color', type: 'color', panel: 'style' },
    ],
  },

  'drop-cap': {
    shortSlug: 'drop-cap',
    icon: 'editor-paste-text',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      content: {
        type: 'string',
        default: 'Thoughtful typography guides the reader smoothly from the opening character through every paragraph.',
      },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'content', label: 'Lead Paragraph', type: 'textarea', panel: 'content' },
      { attr: 'accentColor', label: 'Initial Letter Color', type: 'color', panel: 'style' },
    ],
  },

  'icon-box': {
    shortSlug: 'icon-box',
    icon: 'star-filled',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Feature Highlight' },
      description: { type: 'string', default: 'Explain the key benefit concisely in one or two lines.' },
      url: { type: 'string', default: '' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Heading', type: 'text', panel: 'content' },
      { attr: 'description', label: 'Description', type: 'textarea', panel: 'content' },
      { attr: 'url', label: 'Optional Card Link URL', type: 'url', panel: 'content' },
      { attr: 'accentColor', label: 'Icon Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'icon-list': {
    shortSlug: 'icon-list',
    icon: 'editor-ul',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      itemsText: { type: 'string', default: 'Clean semantic HTML output\nWCAG AA accessible interactions\nZero third-party bloat' },
      inline: { type: 'boolean', default: false },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'List Items',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add List Item',
        defaultRow: 'New checklist item',
        columns: [{ key: '0', label: 'Item Text', type: 'text', placeholder: 'Checklist item' }],
      },
      { attr: 'inline', label: 'Inline Horizontal Layout', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Checkmark Color', type: 'color', panel: 'style' },
    ],
  },

  'image-box': {
    shortSlug: 'image-box',
    icon: 'format-aside',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      imageUrl: { type: 'string', default: 'https://placehold.co/640x400/f1f5f9/0f172a?text=Image+Box' },
      title: { type: 'string', default: 'Card Title' },
      description: { type: 'string', default: 'Concise supporting summary for this media card.' },
      ctaLabel: { type: 'string', default: 'Read More' },
      url: { type: 'string', default: '#' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'imageUrl', label: 'Card Image', type: 'media', panel: 'content' },
      { attr: 'title', label: 'Card Heading', type: 'text', panel: 'content' },
      { attr: 'description', label: 'Summary', type: 'textarea', panel: 'content' },
      { attr: 'ctaLabel', label: 'Link Text (Optional)', type: 'text', panel: 'content' },
      { attr: 'url', label: 'Link URL', type: 'url', panel: 'content' },
      { attr: 'accentColor', label: 'Link Color', type: 'color', panel: 'style' },
    ],
  },

  'pricing-table': {
    shortSlug: 'pricing-table',
    icon: 'money-alt',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Pro Plan' },
      price: { type: 'string', default: '$29' },
      period: { type: 'string', default: '/month' },
      badgeLabel: { type: 'string', default: 'Popular' },
      ctaLabel: { type: 'string', default: 'Choose Plan' },
      url: { type: 'string', default: '#' },
      itemsText: { type: 'string', default: 'All 59 Gutenberg blocks\nGlobal styles & tokens\nPriority updates' },
      featured: { type: 'boolean', default: false },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Plan Name', type: 'text', panel: 'content' },
      { attr: 'price', label: 'Price', type: 'text', panel: 'content', placeholder: '$29' },
      { attr: 'period', label: 'Billing Period', type: 'text', panel: 'content', placeholder: '/month' },
      { attr: 'badgeLabel', label: 'Highlight Badge (Optional)', type: 'text', panel: 'content', placeholder: 'Most Popular' },
      { attr: 'featured', label: 'Highlight as Featured Plan', type: 'toggle', panel: 'style' },
      {
        attr: 'itemsText',
        label: 'Plan Features',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Feature',
        defaultRow: 'Included feature',
        columns: [{ key: '0', label: 'Feature', type: 'text', placeholder: 'Feature text' }],
      },
      { attr: 'ctaLabel', label: 'CTA Button Text', type: 'text', panel: 'content' },
      { attr: 'url', label: 'CTA Button URL', type: 'url', panel: 'content' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'team-member': {
    shortSlug: 'team-member',
    icon: 'admin-users',
    editorMode: 'richText',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      imageUrl: { type: 'string', default: 'https://placehold.co/400x400/e2e8f0/0f172a?text=Team' },
      title: { type: 'string', default: 'Alex Rivera' },
      role: { type: 'string', default: 'Lead Engineer' },
      description: { type: 'string', default: 'Builds fast, accessible WordPress experiences.' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'imageUrl', label: 'Portrait Photo', type: 'media', panel: 'content' },
      { attr: 'title', label: 'Full Name', type: 'text', panel: 'content' },
      { attr: 'role', label: 'Role / Job Title', type: 'text', panel: 'content' },
      { attr: 'description', label: 'Short Bio', type: 'textarea', panel: 'content' },
      { attr: 'accentColor', label: 'Role Accent Color', type: 'color', panel: 'style' },
    ],
  },

  testimonial: {
    shortSlug: 'testimonial',
    icon: 'format-quote',
    editorMode: 'richText',
    interactive: false,
    attributes: {
      content: { type: 'string', default: 'Switching to BlockCraft cut our asset size in half while giving editors clean native controls.' },
      title: { type: 'string', default: 'Jordan Lee' },
      role: { type: 'string', default: 'Product Director' },
      imageUrl: { type: 'string', default: '' },
      rating: { type: 'number', default: 5 },
    },
    controls: [
      { attr: 'content', label: 'Customer Quote', type: 'textarea', panel: 'content' },
      { attr: 'rating', label: 'Star Rating', type: 'range', panel: 'content', min: 1, max: 5, step: 1 },
      { attr: 'title', label: 'Author Name', type: 'text', panel: 'content' },
      { attr: 'role', label: 'Company / Role', type: 'text', panel: 'content' },
      { attr: 'imageUrl', label: 'Avatar Photo (Optional)', type: 'media', panel: 'content' },
    ],
  },

  'client-logo': {
    shortSlug: 'client-logo',
    icon: 'images-alt2',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      itemsText: {
        type: 'string',
        default:
          'Acme|https://placehold.co/160x56/f8fafc/334155?text=ACME|#\nNorthstar|https://placehold.co/160x56/f8fafc/334155?text=NORTHSTAR|#\nHorizon|https://placehold.co/160x56/f8fafc/334155?text=HORIZON|#\nSummit|https://placehold.co/160x56/f8fafc/334155?text=SUMMIT|#',
      },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Partner Logos',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Logo',
        defaultRow: 'Brand|https://placehold.co/160x56/f8fafc/334155?text=BRAND|#',
        columns: [
          { key: '0', label: 'Brand Name', type: 'text', placeholder: 'Partner name' },
          { key: '1', label: 'Logo Image', type: 'media', placeholder: 'Logo URL' },
          { key: '2', label: 'Website URL', type: 'url', placeholder: 'Optional link' },
        ],
      },
    ],
  },

  'fun-fact': {
    shortSlug: 'fun-fact',
    icon: 'awards',
    editorMode: 'richText',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      value: { type: 'number', default: 1250 },
      prefix: { type: 'string', default: '' },
      suffix: { type: 'string', default: '+' },
      title: { type: 'string', default: 'Active Sites' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'value', label: 'Target Number', type: 'number', panel: 'content' },
      { attr: 'prefix', label: 'Prefix (e.g. $)', type: 'text', panel: 'content' },
      { attr: 'suffix', label: 'Suffix (e.g. +, %, k)', type: 'text', panel: 'content' },
      { attr: 'title', label: 'Metric Label', type: 'text', panel: 'content' },
      { attr: 'accentColor', label: 'Counter Color', type: 'color', panel: 'style' },
    ],
  },

  'progress-bar': {
    shortSlug: 'progress-bar',
    icon: 'chart-bar',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Performance Score' },
      value: { type: 'number', default: 88 },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Progress Label', type: 'text', panel: 'content' },
      { attr: 'value', label: 'Percentage (%)', type: 'range', panel: 'content', min: 0, max: 100, step: 1 },
      { attr: 'accentColor', label: 'Bar Fill Color', type: 'color', panel: 'style' },
    ],
  },

  'donut-progress': {
    shortSlug: 'donut-progress',
    icon: 'chart-pie',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Accessibility' },
      value: { type: 'number', default: 96 },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Gauge Label', type: 'text', panel: 'content' },
      { attr: 'value', label: 'Percentage (%)', type: 'range', panel: 'content', min: 0, max: 100, step: 1 },
      { attr: 'accentColor', label: 'Ring Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'business-hours': {
    shortSlug: 'business-hours',
    icon: 'calendar-alt',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      itemsText: { type: 'string', default: 'Monday – Friday|9:00 AM – 6:00 PM\nSaturday|10:00 AM – 2:00 PM\nSunday|Closed' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Weekly Schedule',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Day Row',
        defaultRow: 'Holiday|Closed',
        columns: [
          { key: '0', label: 'Day(s)', type: 'text', placeholder: 'Monday' },
          { key: '1', label: 'Hours', type: 'text', placeholder: '9:00 AM – 5:00 PM or Closed' },
        ],
      },
    ],
  },

  breadcrumb: {
    shortSlug: 'breadcrumb',
    icon: 'ellipsis',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      separator: { type: 'string', default: '/' },
    },
    controls: [
      { attr: 'separator', label: 'Separator Character', type: 'text', panel: 'content', placeholder: '/ or › or →' },
    ],
  },

  'header-info': {
    shortSlug: 'header-info',
    icon: 'phone',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      itemsText: { type: 'string', default: 'hello@example.com|mailto:hello@example.com\n+1 (555) 123-4567|tel:+15551234567' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Top-Bar Items',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Info Item',
        defaultRow: 'New Location|',
        columns: [
          { key: '0', label: 'Display Text', type: 'text', placeholder: 'Email, phone, or notice' },
          { key: '1', label: 'Link URL (Optional)', type: 'url', placeholder: 'mailto:, tel:, or https://' },
        ],
      },
      { attr: 'accentColor', label: 'Hover Link Color', type: 'color', panel: 'style' },
    ],
  },

  'page-list': {
    shortSlug: 'page-list',
    icon: 'admin-page',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      perPage: { type: 'number', default: 10 },
      inline: { type: 'boolean', default: false },
    },
    controls: [
      { attr: 'perPage', label: 'Maximum Pages', type: 'range', panel: 'content', min: 1, max: 50, step: 1 },
      { attr: 'inline', label: 'Inline Horizontal List', type: 'toggle', panel: 'layout' },
    ],
  },

  'post-grid': {
    shortSlug: 'post-grid',
    icon: 'grid-view',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      postType: { type: 'string', default: 'post' },
      columns: { type: 'number', default: 3 },
      perPage: { type: 'number', default: 6 },
    },
    controls: [
      {
        attr: 'postType',
        label: 'Post Type',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Posts (post)', value: 'post' },
          { label: 'Pages (page)', value: 'page' },
          { label: 'Products (product)', value: 'product' },
        ],
      },
      { attr: 'columns', label: 'Columns', type: 'range', panel: 'layout', min: 1, max: 4, step: 1 },
      { attr: 'perPage', label: 'Posts to Show', type: 'range', panel: 'content', min: 1, max: 24, step: 1 },
    ],
  },

  'post-tab': {
    shortSlug: 'post-tab',
    icon: 'category',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      perPage: { type: 'number', default: 3 },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'perPage', label: 'Posts Per Category Tab', type: 'range', panel: 'content', min: 1, max: 12, step: 1 },
      { attr: 'accentColor', label: 'Active Tab Color', type: 'color', panel: 'style' },
    ],
  },

  'image-gallery': {
    shortSlug: 'image-gallery',
    icon: 'format-gallery',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      columns: { type: 'number', default: 3 },
      itemsText: {
        type: 'string',
        default:
          'https://placehold.co/600x400/e2e8f0/0f172a?text=Photo+1|Caption One\nhttps://placehold.co/600x400/dbeafe/1e3a8a?text=Photo+2|Caption Two\nhttps://placehold.co/600x400/dcfce7/14532d?text=Photo+3|Caption Three',
      },
    },
    controls: [
      { attr: 'columns', label: 'Grid Columns', type: 'range', panel: 'layout', min: 1, max: 6, step: 1 },
      {
        attr: 'itemsText',
        label: 'Gallery Photos',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Photo',
        defaultRow: 'https://placehold.co/600x400/e2e8f0/0f172a?text=Photo|Caption',
        columns: [
          { key: '0', label: 'Image', type: 'media', placeholder: 'Image URL' },
          { key: '1', label: 'Caption', type: 'text', placeholder: 'Optional caption' },
        ],
      },
    ],
  },

  'advanced-masonry': {
    shortSlug: 'advanced-masonry',
    icon: 'layout',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      columns: { type: 'number', default: 3 },
      itemsText: {
        type: 'string',
        default:
          'https://placehold.co/400x520/e2e8f0/0f172a?text=Tall|Tall card\nhttps://placehold.co/400x300/dbeafe/1e3a8a?text=Wide|Wide card\nhttps://placehold.co/400x440/dcfce7/14532d?text=Mid|Medium card',
      },
    },
    controls: [
      { attr: 'columns', label: 'Masonry Columns', type: 'range', panel: 'layout', min: 2, max: 5, step: 1 },
      {
        attr: 'itemsText',
        label: 'Masonry Photos',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Masonry Item',
        defaultRow: 'https://placehold.co/400x440/e2e8f0/0f172a?text=Photo|Caption',
        columns: [
          { key: '0', label: 'Image', type: 'media', placeholder: 'Image URL' },
          { key: '1', label: 'Caption', type: 'text', placeholder: 'Optional caption' },
        ],
      },
    ],
  },

  'video-embed': {
    shortSlug: 'video-embed',
    icon: 'format-video',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      url: { type: 'string', default: '' },
      imageUrl: { type: 'string', default: '' },
      title: { type: 'string', default: 'Video player' },
    },
    controls: [
      { attr: 'url', label: 'YouTube, Vimeo, or MP4 URL', type: 'url', panel: 'content', placeholder: 'https://www.youtube.com/watch?v=...' },
      { attr: 'imageUrl', label: 'Poster Image (Click-to-Play Facade)', type: 'media', panel: 'content' },
      { attr: 'title', label: 'Accessible Video Title', type: 'text', panel: 'content' },
    ],
  },

  'table-builder': {
    shortSlug: 'table-builder',
    icon: 'editor-table',
    editorMode: 'ssr',
    interactive: true,
    attributes: {
      itemsText: { type: 'string', default: 'Feature|Free|Pro\nBlocks|10|59\nPerformance|Core|Full' },
      sortable: { type: 'boolean', default: false },
    },
    controls: [
      { attr: 'sortable', label: 'Enable Click-to-Sort Columns', type: 'toggle', panel: 'layout' },
      {
        attr: 'itemsText',
        label: 'Table Rows (First Row = Header, Pipe-Separated)',
        type: 'textarea',
        panel: 'content',
        help: 'Separate columns with | and rows with a new line.',
      },
    ],
  },

  timeline: {
    shortSlug: 'timeline',
    icon: 'backup',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      itemsText: {
        type: 'string',
        default: '2024|Foundation|Launched core layout system.\n2025|Expansion|Added snippets, performance, and animations.\n2026|Unified Suite|59 live blocks plus Mega Menu Pro.',
      },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Milestones',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Milestone',
        defaultRow: '2026|Milestone|Key update summary.',
        columns: [
          { key: '0', label: 'Date / Year', type: 'text', placeholder: '2026' },
          { key: '1', label: 'Title', type: 'text', placeholder: 'Milestone title' },
          { key: '2', label: 'Description', type: 'text', placeholder: 'Milestone details' },
        ],
      },
      { attr: 'accentColor', label: 'Timeline Dot Color', type: 'color', panel: 'style' },
    ],
  },

  chart: {
    shortSlug: 'chart',
    icon: 'chart-line',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      chartType: { type: 'string', default: 'bar' },
      title: { type: 'string', default: 'Performance Overview' },
      itemsText: { type: 'string', default: 'Q1|42\nQ2|68\nQ3|84\nQ4|96' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Chart Title', type: 'text', panel: 'content' },
      {
        attr: 'chartType',
        label: 'Chart Type',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Bar Chart', value: 'bar' },
          { label: 'Line Chart', value: 'line' },
          { label: 'Pie / Donut Chart', value: 'pie' },
        ],
      },
      {
        attr: 'itemsText',
        label: 'Data Points',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Data Point',
        defaultRow: 'Q5|100',
        columns: [
          { key: '0', label: 'Label', type: 'text', placeholder: 'Q1' },
          { key: '1', label: 'Value', type: 'number', placeholder: '50' },
        ],
      },
      { attr: 'accentColor', label: 'Primary Series Color', type: 'color', panel: 'style' },
    ],
  },

  'social-icons': {
    shortSlug: 'social-icons',
    icon: 'share',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      itemsText: { type: 'string', default: 'X|https://x.com\nLinkedIn|https://linkedin.com\nGitHub|https://github.com' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'itemsText',
        label: 'Social Profiles',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Profile',
        defaultRow: 'YouTube|https://youtube.com',
        columns: [
          { key: '0', label: 'Network Name', type: 'text', placeholder: 'LinkedIn' },
          { key: '1', label: 'Profile URL', type: 'url', placeholder: 'https://...' },
        ],
      },
      { attr: 'accentColor', label: 'Hover Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'social-share': {
    shortSlug: 'social-share',
    icon: 'share-alt2',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'accentColor', label: 'Button Hover Accent', type: 'color', panel: 'style', help: 'Automatically shares the current page or post permalink.' },
    ],
  },

  'google-map': {
    shortSlug: 'google-map',
    icon: 'location-alt',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      content: { type: 'string', default: 'San Francisco, CA' },
      zoom: { type: 'number', default: 13 },
      height: { type: 'number', default: 360 },
    },
    controls: [
      { attr: 'content', label: 'Address or Place Query', type: 'text', panel: 'content', placeholder: 'San Francisco, CA' },
      { attr: 'zoom', label: 'Zoom Level', type: 'range', panel: 'layout', min: 1, max: 20, step: 1 },
      { attr: 'height', label: 'Map Height (px)', type: 'range', panel: 'layout', min: 180, max: 720, step: 20 },
    ],
  },

  lottie: {
    shortSlug: 'lottie',
    icon: 'video-alt3',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      url: { type: 'string', default: '' },
      imageUrl: { type: 'string', default: '' },
      title: { type: 'string', default: 'Animation' },
    },
    controls: [
      { attr: 'url', label: 'Lottie JSON URL', type: 'url', panel: 'content', placeholder: 'https://example.com/animation.json' },
      { attr: 'imageUrl', label: 'Poster / Reduced-Motion Fallback Image', type: 'media', panel: 'content' },
      { attr: 'title', label: 'Accessible Label', type: 'text', panel: 'content' },
    ],
  },

  // =========================================================================
  // 7 OTTER PRO BLOCKS
  // =========================================================================
  modal: {
    shortSlug: 'modal',
    icon: 'external',
    editorMode: 'innerBlocks',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      buttonLabel: { type: 'string', default: 'Open Details' },
      title: { type: 'string', default: 'Modal Dialog' },
      content: { type: 'string', default: 'Add modal content or drop any Gutenberg blocks inside.' },
      maxWidth: { type: 'number', default: 560 },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'buttonLabel', label: 'Trigger Button Label', type: 'text', panel: 'content' },
      { attr: 'title', label: 'Modal Heading', type: 'text', panel: 'content' },
      { attr: 'content', label: 'Fallback Body Copy (when no inner blocks)', type: 'textarea', panel: 'content' },
      { attr: 'maxWidth', label: 'Dialog Max Width (px)', type: 'range', panel: 'layout', min: 320, max: 960, step: 20 },
      { attr: 'accentColor', label: 'Button Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'product-review': {
    shortSlug: 'product-review',
    icon: 'star-half',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Product Review' },
      price: { type: 'string', default: '$49' },
      currency: { type: 'string', default: 'USD' },
      description: { type: 'string', default: 'Hands-on evaluation highlighting key strengths and trade-offs.' },
      imageUrl: { type: 'string', default: '' },
      itemsText: { type: 'string', default: 'Build Quality|9.2\nPerformance|9.5\nEase of Use|9.0\nValue|8.8' },
      prosText: { type: 'string', default: 'Fast, clean semantic output\nZero external runtime bloat\nAccessible out of the box' },
      consText: { type: 'string', default: 'Requires WordPress 6.6 or newer' },
      ctaLabel: { type: 'string', default: 'Check Price' },
      url: { type: 'string', default: '' },
      wcProductId: { type: 'number', default: 0 },
      enableSchema: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Product Name', type: 'text', panel: 'content' },
      { attr: 'imageUrl', label: 'Product Image', type: 'media', panel: 'content' },
      { attr: 'price', label: 'Price Display', type: 'text', panel: 'content', placeholder: '$49' },
      { attr: 'currency', label: 'Schema Currency Code', type: 'text', panel: 'content', placeholder: 'USD' },
      { attr: 'description', label: 'Summary Verdict', type: 'textarea', panel: 'content' },
      {
        attr: 'itemsText',
        label: 'Scoring Criteria (0–10)',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Criterion',
        defaultRow: 'Design|9.0',
        columns: [
          { key: '0', label: 'Criterion', type: 'text', placeholder: 'Build Quality' },
          { key: '1', label: 'Score (0–10)', type: 'number', placeholder: '9.0' },
        ],
      },
      {
        attr: 'prosText',
        label: 'Pros',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Pro',
        defaultRow: 'Key strength',
        columns: [{ key: '0', label: 'Pro Point', type: 'text', placeholder: 'Advantage' }],
      },
      {
        attr: 'consText',
        label: 'Cons',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Con',
        defaultRow: 'Trade-off',
        columns: [{ key: '0', label: 'Con Point', type: 'text', placeholder: 'Limitation' }],
      },
      { attr: 'ctaLabel', label: 'Buy Button Label', type: 'text', panel: 'content' },
      { attr: 'url', label: 'Affiliate / Buy URL', type: 'url', panel: 'content' },
      { attr: 'wcProductId', label: 'WooCommerce Product ID Sync (Optional)', type: 'number', panel: 'layout', min: 0 },
      { attr: 'enableSchema', label: 'Output Schema.org Review JSON-LD', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Score & Button Accent', type: 'color', panel: 'style' },
    ],
  },

  'review-comparison': {
    shortSlug: 'review-comparison',
    icon: 'editor-table',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Product Comparison' },
      itemsText: {
        type: 'string',
        default:
          'BlockCraft Pro|Best Overall|4.9|$49/yr|59 native blocks, zero bloat|Get Started|#\nStandard Suite|Budget Pick|4.4|$29/yr|Core blocks and global styles|View Plan|#\nAgency Kit|For Teams|4.8|$99/yr|Unlimited sites & snippets|Explore|#',
      },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Table Heading', type: 'text', panel: 'content' },
      {
        attr: 'itemsText',
        label: 'Compared Products',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Product Row',
        defaultRow: 'Option|Pick|4.7|$39/yr|Fast & clean|View|#',
        columns: [
          { key: '0', label: 'Product', type: 'text', placeholder: 'Name' },
          { key: '1', label: 'Badge', type: 'text', placeholder: 'Best Overall' },
          { key: '2', label: 'Rating (0–5)', type: 'number', placeholder: '4.8' },
          { key: '3', label: 'Price', type: 'text', placeholder: '$49/yr' },
          { key: '4', label: 'Highlights', type: 'text', placeholder: 'Key pros' },
          { key: '5', label: 'CTA Label', type: 'text', placeholder: 'View' },
          { key: '6', label: 'URL', type: 'url', placeholder: 'https://' },
        ],
      },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'stripe-checkout': {
    shortSlug: 'stripe-checkout',
    icon: 'cart',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Pro License' },
      price: { type: 'string', default: '$49' },
      period: { type: 'string', default: 'one-time' },
      description: { type: 'string', default: 'Instant digital access via Stripe Hosted Checkout.' },
      ctaLabel: { type: 'string', default: 'Buy Now with Stripe' },
      url: { type: 'string', default: '' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'title', label: 'Product / Offer Title', type: 'text', panel: 'content' },
      { attr: 'price', label: 'Price', type: 'text', panel: 'content', placeholder: '$49' },
      { attr: 'period', label: 'Billing Interval', type: 'text', panel: 'content', placeholder: 'one-time or /month' },
      { attr: 'description', label: 'Description', type: 'textarea', panel: 'content' },
      { attr: 'ctaLabel', label: 'Checkout Button Text', type: 'text', panel: 'content' },
      { attr: 'url', label: 'Stripe Payment Link URL', type: 'url', panel: 'content', placeholder: 'https://buy.stripe.com/...', help: 'Must start with https://buy.stripe.com/ or https://checkout.stripe.com/' },
      { attr: 'accentColor', label: 'Button Color', type: 'color', panel: 'style' },
    ],
  },

  'wc-add-to-cart': {
    shortSlug: 'wc-add-to-cart',
    icon: 'products',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      wcProductId: { type: 'number', default: 0 },
      buttonLabel: { type: 'string', default: '' },
      showPrice: { type: 'boolean', default: true },
      showQuantity: { type: 'boolean', default: false },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'wcProductId', label: 'WooCommerce Product ID', type: 'number', panel: 'content', min: 0, help: 'Enter a published WooCommerce product ID.' },
      { attr: 'buttonLabel', label: 'Custom Button Label (Optional)', type: 'text', panel: 'content', placeholder: 'Defaults to WooCommerce label' },
      { attr: 'showPrice', label: 'Show Live Product Price', type: 'toggle', panel: 'layout' },
      { attr: 'showQuantity', label: 'Show Quantity Selector', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Button Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'wc-comparison': {
    shortSlug: 'wc-comparison',
    icon: 'grid-view',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      productIds: { type: 'string', default: '' },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      { attr: 'productIds', label: 'WooCommerce Product IDs (Comma-Separated)', type: 'text', panel: 'content', placeholder: '101, 102, 103', help: 'Up to 6 product IDs separated by commas.' },
      { attr: 'accentColor', label: 'Button Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'leaflet-map': {
    shortSlug: 'leaflet-map',
    icon: 'admin-site-alt3',
    editorMode: 'ssr',
    interactive: false,
    attributes: {
      title: { type: 'string', default: 'Location Map' },
      latitude: { type: 'number', default: 37.7749 },
      longitude: { type: 'number', default: -122.4194 },
      zoom: { type: 'number', default: 13 },
      height: { type: 'number', default: 380 },
    },
    controls: [
      { attr: 'title', label: 'Map Caption & Pin Label', type: 'text', panel: 'content' },
      { attr: 'latitude', label: 'Latitude', type: 'number', panel: 'content', min: -85, max: 85, step: 0.0001 },
      { attr: 'longitude', label: 'Longitude', type: 'number', panel: 'content', min: -180, max: 180, step: 0.0001 },
      { attr: 'zoom', label: 'Zoom Level', type: 'range', panel: 'layout', min: 2, max: 18, step: 1 },
      { attr: 'height', label: 'Map Height (px)', type: 'range', panel: 'layout', min: 200, max: 720, step: 20 },
    ],
  },
  // =========================================================================
  // 14 NEW ESSENTIAL BLOCKS BY WPDEVELOPER (ZERO FORM / EXTERNAL-API BLOCKS)
  // =========================================================================
  row: {
    shortSlug: 'row',
    icon: 'columns',
    editorMode: 'innerBlocks',
    interactive: false,
    hasAccentColor: false,
    attributes: {
      columns: { type: 'number', default: 2 },
      columnLayout: { type: 'string', default: '50-50' },
      gap: { type: 'number', default: 24 },
      verticalAlign: { type: 'string', default: 'stretch' },
      maxWidth: { type: 'number', default: 1200 },
      padding: { type: 'number', default: 20 },
      stackOnMobile: { type: 'boolean', default: true },
    },
    controls: [
      {
        attr: 'columnLayout',
        label: 'Column Ratio Preset',
        type: 'select',
        panel: 'content',
        options: [
          { label: '1 Column (100%)', value: '100' },
          { label: '2 Columns (50 / 50)', value: '50-50' },
          { label: '2 Columns (33 / 67)', value: '33-67' },
          { label: '2 Columns (67 / 33)', value: '67-33' },
          { label: '2 Columns (25 / 75)', value: '25-75' },
          { label: '2 Columns (75 / 25)', value: '75-25' },
          { label: '3 Columns (33 / 33 / 33)', value: '33-33-33' },
          { label: '4 Columns (25 / 25 / 25 / 25)', value: '25-25-25-25' },
        ],
      },
      { attr: 'gap', label: 'Column Gap (px)', type: 'range', min: 0, max: 64, panel: 'layout' },
      {
        attr: 'verticalAlign',
        label: 'Vertical Alignment',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Stretch', value: 'stretch' },
          { label: 'Top', value: 'start' },
          { label: 'Center', value: 'center' },
          { label: 'Bottom', value: 'end' },
        ],
      },
      { attr: 'maxWidth', label: 'Content Max Width (px)', type: 'range', min: 640, max: 1600, step: 20, panel: 'layout' },
      { attr: 'padding', label: 'Inner Padding (px)', type: 'range', min: 0, max: 80, panel: 'style' },
      { attr: 'stackOnMobile', label: 'Stack Columns on Mobile', type: 'toggle', panel: 'layout' },
    ],
  },

  'flex-container': {
    shortSlug: 'flex-container',
    icon: 'align-pull-left',
    editorMode: 'innerBlocks',
    interactive: false,
    hasAccentColor: false,
    attributes: {
      direction: { type: 'string', default: 'row' },
      wrap: { type: 'string', default: 'wrap' },
      justifyContent: { type: 'string', default: 'flex-start' },
      alignItems: { type: 'string', default: 'center' },
      gap: { type: 'number', default: 16 },
      padding: { type: 'number', default: 20 },
      minHeight: { type: 'number', default: 0 },
    },
    controls: [
      {
        attr: 'direction',
        label: 'Flex Direction',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Row (Horizontal)', value: 'row' },
          { label: 'Column (Vertical)', value: 'column' },
          { label: 'Row Reverse', value: 'row-reverse' },
          { label: 'Column Reverse', value: 'column-reverse' },
        ],
      },
      {
        attr: 'justifyContent',
        label: 'Justify Content',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Start', value: 'flex-start' },
          { label: 'Center', value: 'center' },
          { label: 'End', value: 'flex-end' },
          { label: 'Space Between', value: 'space-between' },
          { label: 'Space Around', value: 'space-around' },
          { label: 'Space Evenly', value: 'space-evenly' },
        ],
      },
      {
        attr: 'alignItems',
        label: 'Align Items',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Stretch', value: 'stretch' },
          { label: 'Start', value: 'flex-start' },
          { label: 'Center', value: 'center' },
          { label: 'End', value: 'flex-end' },
        ],
      },
      {
        attr: 'wrap',
        label: 'Flex Wrap',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Wrap', value: 'wrap' },
          { label: 'No Wrap', value: 'nowrap' },
        ],
      },
      { attr: 'gap', label: 'Gap (px)', type: 'range', min: 0, max: 64, panel: 'layout' },
      { attr: 'padding', label: 'Padding (px)', type: 'range', min: 0, max: 80, panel: 'style' },
      { attr: 'minHeight', label: 'Min Height (px)', type: 'range', min: 0, max: 600, step: 20, panel: 'style' },
    ],
  },

  'call-to-action': {
    shortSlug: 'call-to-action',
    icon: 'megaphone',
    editorMode: 'native',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      badge: { type: 'string', default: 'Limited Release' },
      title: { type: 'string', default: 'Build Faster WordPress Pages with Essential Blocks' },
      description: { type: 'string', default: 'Launch responsive, high-converting sections with instant style presets and zero bloat.' },
      btnText: { type: 'string', default: 'Get Started Now' },
      btnUrl: { type: 'string', default: '#' },
      secondaryBtnText: { type: 'string', default: 'View Demos' },
      secondaryBtnUrl: { type: 'string', default: '' },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'badge', label: 'Eyebrow Badge', type: 'text', panel: 'content' },
      { attr: 'title', label: 'Headline', type: 'text', panel: 'content' },
      { attr: 'description', label: 'Description', type: 'textarea', panel: 'content' },
      { attr: 'btnText', label: 'Primary Button Text', type: 'text', panel: 'content' },
      { attr: 'btnUrl', label: 'Primary Button URL', type: 'url', panel: 'content' },
      { attr: 'secondaryBtnText', label: 'Secondary Button Text', type: 'text', panel: 'layout' },
      { attr: 'secondaryBtnUrl', label: 'Secondary Button URL', type: 'url', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  notice: {
    shortSlug: 'notice',
    icon: 'info-outline',
    editorMode: 'native',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      noticeType: { type: 'string', default: 'info' },
      title: { type: 'string', default: 'Heads up — Update Available' },
      message: { type: 'string', default: 'Highlight key announcements, promo codes, or system notices with clean dismissible alerts.' },
      dismissible: { type: 'boolean', default: true },
      showIcon: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '' },
    },
    controls: [
      {
        attr: 'noticeType',
        label: 'Notice Variant',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Info (Blue)', value: 'info' },
          { label: 'Success (Green)', value: 'success' },
          { label: 'Warning (Amber)', value: 'warning' },
          { label: 'Danger (Red)', value: 'danger' },
        ],
      },
      { attr: 'title', label: 'Notice Title', type: 'text', panel: 'content' },
      { attr: 'message', label: 'Notice Body', type: 'textarea', panel: 'content' },
      { attr: 'dismissible', label: 'Allow Visitors to Dismiss', type: 'toggle', panel: 'layout' },
      { attr: 'showIcon', label: 'Show Status Icon', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Custom Accent Override', type: 'color', panel: 'style' },
    ],
  },

  'interactive-promo': {
    shortSlug: 'interactive-promo',
    icon: 'format-image',
    editorMode: 'native',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      effect: { type: 'string', default: 'apollo' },
      imageUrl: { type: 'string', default: '' },
      title: { type: 'string', default: 'Interactive Promo Showcase' },
      description: { type: 'string', default: 'Hover to reveal smooth motion captions and high-impact visual storytelling.' },
      url: { type: 'string', default: '#' },
      height: { type: 'number', default: 320 },
      overlayColor: { type: 'string', default: '#0f172a' },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      {
        attr: 'effect',
        label: 'Hover Effect',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Apollo (Diagonal Sweep)', value: 'apollo' },
          { label: 'Lily (Zoom Slide)', value: 'lily' },
          { label: 'Sadie (Gradient Lift)', value: 'sadie' },
          { label: 'Layla (Frame Reveal)', value: 'layla' },
          { label: 'Oscar (Border Box)', value: 'oscar' },
          { label: 'Jazz (Zoom Tilt)', value: 'jazz' },
        ],
      },
      { attr: 'imageUrl', label: 'Promo Image', type: 'media', panel: 'content' },
      { attr: 'title', label: 'Promo Title', type: 'text', panel: 'content' },
      { attr: 'description', label: 'Promo Caption', type: 'textarea', panel: 'content' },
      { attr: 'url', label: 'Destination Link URL', type: 'url', panel: 'content' },
      { attr: 'height', label: 'Card Height (px)', type: 'range', min: 180, max: 560, step: 10, panel: 'layout' },
      { attr: 'overlayColor', label: 'Overlay Color', type: 'color', panel: 'style' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'interactive-cards': {
    shortSlug: 'interactive-cards',
    icon: 'grid-view',
    editorMode: 'native',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      columns: { type: 'number', default: 3 },
      hoverEffect: { type: 'string', default: 'lift' },
      items: {
        type: 'string',
        default:
          '01|Lightning Performance|Modular assets load strictly on demand for sub-second pages.|Explore|#\n02|Responsive Design|Fine-tune Desktop, Tablet, and Mobile layouts with one click.|Customize|#\n03|Visual Presets|Switch between polished Essential Blocks layouts effortlessly.|Preview|#',
      },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'columns', label: 'Columns', type: 'range', min: 1, max: 4, panel: 'layout' },
      {
        attr: 'hoverEffect',
        label: 'Card Hover Effect',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Elevate Lift', value: 'lift' },
          { label: 'Accent Border Glow', value: 'glow' },
          { label: 'Slide Highlight Bar', value: 'bar' },
          { label: 'Subtle Zoom', value: 'zoom' },
        ],
      },
      {
        attr: 'items',
        label: 'Interactive Cards',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Card',
        defaultRow: '04|New Feature|Describe the key benefit clearly.|Learn More|#',
        columns: [
          { key: 'badge', label: 'Badge', type: 'text', placeholder: '01' },
          { key: 'title', label: 'Title', type: 'text', placeholder: 'Card title' },
          { key: 'desc', label: 'Description', type: 'text', placeholder: 'Summary copy' },
          { key: 'cta', label: 'CTA Text', type: 'text', placeholder: 'Learn More' },
          { key: 'url', label: 'URL', type: 'url', placeholder: '#' },
        ],
      },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'parallax-slider': {
    shortSlug: 'parallax-slider',
    icon: 'images-alt2',
    editorMode: 'native',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      height: { type: 'number', default: 420 },
      intensity: { type: 'number', default: 35 },
      showArrows: { type: 'boolean', default: true },
      showDots: { type: 'boolean', default: true },
      slides: {
        type: 'string',
        default:
          'Craft Extraordinary Layouts|Layered parallax slides with crisp typography and smooth motion.|Start Building|#|\nBuilt for WordPress 7.2|Native Block API v3 visual editing with zero external bloat.|Explore Features|#|\nResponsive Across Every Screen|Desktop, Tablet, and Mobile controls right in the Inspector.|Learn More|#|',
      },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      {
        attr: 'slides',
        label: 'Parallax Slides',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Slide',
        defaultRow: 'New Slide Headline|Supporting subtitle copy.|Explore|#|',
        columns: [
          { key: 'title', label: 'Headline', type: 'text', placeholder: 'Slide headline' },
          { key: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'Supporting copy' },
          { key: 'btn', label: 'Button Text', type: 'text', placeholder: 'Learn More' },
          { key: 'url', label: 'Button URL', type: 'url', placeholder: '#' },
          { key: 'img', label: 'Background Image', type: 'media', placeholder: 'https://...' },
        ],
      },
      { attr: 'height', label: 'Slider Height (px)', type: 'range', min: 260, max: 720, step: 20, panel: 'layout' },
      { attr: 'intensity', label: 'Parallax Depth (%)', type: 'range', min: 0, max: 80, step: 5, panel: 'layout' },
      { attr: 'showArrows', label: 'Show Prev / Next Arrows', type: 'toggle', panel: 'layout' },
      { attr: 'showDots', label: 'Show Pagination Dots', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'table-of-contents': {
    shortSlug: 'table-of-contents',
    icon: 'list-view',
    editorMode: 'native',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      title: { type: 'string', default: 'Table of Contents' },
      headingLevels: { type: 'string', default: 'h2,h3' },
      listStyle: { type: 'string', default: 'numbered' },
      collapsible: { type: 'boolean', default: true },
      sticky: { type: 'boolean', default: false },
      smoothScroll: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'title', label: 'Heading Title', type: 'text', panel: 'content' },
      {
        attr: 'headingLevels',
        label: 'Include Heading Levels',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'H2 & H3 (Recommended)', value: 'h2,h3' },
          { label: 'H2 Only', value: 'h2' },
          { label: 'H2, H3 & H4', value: 'h2,h3,h4' },
          { label: 'All Headings (H1–H6)', value: 'h1,h2,h3,h4,h5,h6' },
        ],
      },
      {
        attr: 'listStyle',
        label: 'List Marker Style',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Numbered (1, 2, 3)', value: 'numbered' },
          { label: 'Bulleted Dots', value: 'bulleted' },
          { label: 'Clean Minimal', value: 'minimal' },
        ],
      },
      { attr: 'collapsible', label: 'Collapsible Toggle Header', type: 'toggle', panel: 'layout' },
      { attr: 'sticky', label: 'Sticky on Scroll', type: 'toggle', panel: 'layout' },
      { attr: 'smoothScroll', label: 'Smooth Anchor Scroll', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'post-carousel': {
    shortSlug: 'post-carousel',
    icon: 'slides',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      postType: { type: 'string', default: 'post' },
      count: { type: 'number', default: 6 },
      slidesToShow: { type: 'number', default: 3 },
      category: { type: 'string', default: '' },
      showImage: { type: 'boolean', default: true },
      showDate: { type: 'boolean', default: true },
      showExcerpt: { type: 'boolean', default: true },
      showArrows: { type: 'boolean', default: true },
      showDots: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'postType', label: 'Post Type Slug', type: 'text', panel: 'content', placeholder: 'post' },
      { attr: 'category', label: 'Filter by Category Slug', type: 'text', panel: 'content', placeholder: 'Optional category slug' },
      { attr: 'count', label: 'Posts to Query', type: 'range', min: 2, max: 18, panel: 'content' },
      { attr: 'slidesToShow', label: 'Visible Slides (Desktop)', type: 'range', min: 1, max: 4, panel: 'layout' },
      { attr: 'showImage', label: 'Show Featured Image', type: 'toggle', panel: 'layout' },
      { attr: 'showDate', label: 'Show Published Date', type: 'toggle', panel: 'layout' },
      { attr: 'showExcerpt', label: 'Show Post Excerpt', type: 'toggle', panel: 'layout' },
      { attr: 'showArrows', label: 'Show Arrows', type: 'toggle', panel: 'layout' },
      { attr: 'showDots', label: 'Show Dots', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  taxonomy: {
    shortSlug: 'taxonomy',
    icon: 'category',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      taxonomy: { type: 'string', default: 'category' },
      layout: { type: 'string', default: 'pills' },
      showCount: { type: 'boolean', default: true },
      hideEmpty: { type: 'boolean', default: true },
      limit: { type: 'number', default: 12 },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      {
        attr: 'taxonomy',
        label: 'Taxonomy Source',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Post Categories', value: 'category' },
          { label: 'Post Tags', value: 'post_tag' },
          { label: 'WooCommerce Categories', value: 'product_cat' },
          { label: 'WooCommerce Tags', value: 'product_tag' },
        ],
      },
      {
        attr: 'layout',
        label: 'Display Layout',
        type: 'select',
        panel: 'layout',
        options: [
          { label: 'Inline Pills', value: 'pills' },
          { label: 'Card Grid', value: 'grid' },
          { label: 'Vertical List', value: 'list' },
        ],
      },
      { attr: 'limit', label: 'Maximum Terms', type: 'range', min: 2, max: 40, panel: 'content' },
      { attr: 'showCount', label: 'Show Post Count', type: 'toggle', panel: 'layout' },
      { attr: 'hideEmpty', label: 'Hide Empty Terms', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'testimonial-slider': {
    shortSlug: 'testimonial-slider',
    icon: 'format-quote',
    editorMode: 'native',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      slidesToShow: { type: 'number', default: 2 },
      showArrows: { type: 'boolean', default: true },
      showDots: { type: 'boolean', default: true },
      showRating: { type: 'boolean', default: true },
      items: {
        type: 'string',
        default:
          'Elena Rostova|VP of Design, Horizon|Switching to BlockCraft Essential Blocks cut our page-building time in half while boosting Lighthouse scores to 99.|5|\nMarcus Vance|Founder, PixelForge|The 3-tab Inspector and instant style presets make our entire editorial team feel like senior designers.|5|\nSora Takahashi|Lead Engineer, Northstar|Zero bloated frameworks on the frontend—every block renders clean semantic HTML and scoped CSS.|5|',
      },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      {
        attr: 'items',
        label: 'Testimonials',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Testimonial',
        defaultRow: 'Alex Rivera|Product Lead|Clean, fast, and intuitive right inside Gutenberg.|5|',
        columns: [
          { key: 'name', label: 'Author', type: 'text', placeholder: 'Name' },
          { key: 'role', label: 'Role / Company', type: 'text', placeholder: 'Role' },
          { key: 'quote', label: 'Quote', type: 'text', placeholder: 'Customer quote...' },
          { key: 'rating', label: 'Stars (1–5)', type: 'number', placeholder: '5' },
          { key: 'avatar', label: 'Avatar Image', type: 'media', placeholder: 'https://...' },
        ],
      },
      { attr: 'slidesToShow', label: 'Slides Visible (Desktop)', type: 'range', min: 1, max: 3, panel: 'layout' },
      { attr: 'showRating', label: 'Show Star Ratings', type: 'toggle', panel: 'layout' },
      { attr: 'showArrows', label: 'Show Arrows', type: 'toggle', panel: 'layout' },
      { attr: 'showDots', label: 'Show Dots', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'stack-cards': {
    shortSlug: 'stack-cards',
    icon: 'screenoptions',
    editorMode: 'native',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      stickyOffset: { type: 'number', default: 88 },
      cardGap: { type: 'number', default: 28 },
      items: {
        type: 'string',
        default:
          'Step 01|Design Visually in Gutenberg|Edit text, presets, responsive spacing, and hover states live on canvas with zero code.|Explore Editor|#\nStep 02|Publish Clean Semantic Markup|Only the CSS and JS needed for blocks on the current page are loaded.|View Speed|#\nStep 03|Scale Across Sites Effortlessly|Sync updates directly from Google Drive with SHA-256 verification.|Learn More|#',
      },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      {
        attr: 'items',
        label: 'Stacked Cards',
        type: 'repeater',
        panel: 'content',
        addLabel: 'Add Stack Card',
        defaultRow: 'Step 04|New Milestone|Explain what makes this step stand out.|Learn More|#',
        columns: [
          { key: 'badge', label: 'Badge', type: 'text', placeholder: 'Step 01' },
          { key: 'title', label: 'Title', type: 'text', placeholder: 'Card heading' },
          { key: 'desc', label: 'Description', type: 'text', placeholder: 'Details...' },
          { key: 'cta', label: 'Button Text', type: 'text', placeholder: 'Learn More' },
          { key: 'url', label: 'Button URL', type: 'url', placeholder: '#' },
        ],
      },
      { attr: 'stickyOffset', label: 'Sticky Top Offset (px)', type: 'range', min: 24, max: 200, step: 4, panel: 'layout' },
      { attr: 'cardGap', label: 'Vertical Stack Gap (px)', type: 'range', min: 12, max: 64, step: 4, panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'woo-product-grid': {
    shortSlug: 'woo-product-grid',
    icon: 'products',
    editorMode: 'ssr',
    interactive: false,
    hasAccentColor: true,
    attributes: {
      count: { type: 'number', default: 4 },
      columns: { type: 'number', default: 4 },
      orderby: { type: 'string', default: 'date' },
      category: { type: 'string', default: '' },
      showPrice: { type: 'boolean', default: true },
      showRating: { type: 'boolean', default: true },
      showSaleBadge: { type: 'boolean', default: true },
      showAddToCart: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'count', label: 'Products to Show', type: 'range', min: 1, max: 24, panel: 'content' },
      { attr: 'columns', label: 'Grid Columns', type: 'range', min: 1, max: 4, panel: 'layout' },
      {
        attr: 'orderby',
        label: 'Sort By',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Newest', value: 'date' },
          { label: 'Title (A–Z)', value: 'title' },
          { label: 'Menu Order', value: 'menu_order' },
          { label: 'Random', value: 'rand' },
        ],
      },
      { attr: 'category', label: 'Product Category Slug', type: 'text', panel: 'content', placeholder: 'Optional product_cat slug' },
      { attr: 'showPrice', label: 'Show Price', type: 'toggle', panel: 'layout' },
      { attr: 'showRating', label: 'Show Star Rating', type: 'toggle', panel: 'layout' },
      { attr: 'showSaleBadge', label: 'Show Sale Badge', type: 'toggle', panel: 'layout' },
      { attr: 'showAddToCart', label: 'Show Add to Cart Button', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },

  'woo-product-carousel': {
    shortSlug: 'woo-product-carousel',
    icon: 'cart',
    editorMode: 'ssr',
    interactive: true,
    hasAccentColor: true,
    attributes: {
      count: { type: 'number', default: 8 },
      slidesToShow: { type: 'number', default: 3 },
      orderby: { type: 'string', default: 'date' },
      category: { type: 'string', default: '' },
      showPrice: { type: 'boolean', default: true },
      showRating: { type: 'boolean', default: true },
      showSaleBadge: { type: 'boolean', default: true },
      showAddToCart: { type: 'boolean', default: true },
      showArrows: { type: 'boolean', default: true },
      showDots: { type: 'boolean', default: true },
      accentColor: { type: 'string', default: '#2563eb' },
    },
    controls: [
      { attr: 'count', label: 'Products to Query', type: 'range', min: 2, max: 20, panel: 'content' },
      { attr: 'slidesToShow', label: 'Visible Slides (Desktop)', type: 'range', min: 1, max: 4, panel: 'layout' },
      {
        attr: 'orderby',
        label: 'Sort By',
        type: 'select',
        panel: 'content',
        options: [
          { label: 'Newest', value: 'date' },
          { label: 'Title (A–Z)', value: 'title' },
          { label: 'Menu Order', value: 'menu_order' },
          { label: 'Random', value: 'rand' },
        ],
      },
      { attr: 'category', label: 'Product Category Slug', type: 'text', panel: 'content', placeholder: 'Optional product_cat slug' },
      { attr: 'showPrice', label: 'Show Price', type: 'toggle', panel: 'layout' },
      { attr: 'showRating', label: 'Show Star Rating', type: 'toggle', panel: 'layout' },
      { attr: 'showSaleBadge', label: 'Show Sale Badge', type: 'toggle', panel: 'layout' },
      { attr: 'showAddToCart', label: 'Show Add to Cart Button', type: 'toggle', panel: 'layout' },
      { attr: 'showArrows', label: 'Show Arrows', type: 'toggle', panel: 'layout' },
      { attr: 'showDots', label: 'Show Dots', type: 'toggle', panel: 'layout' },
      { attr: 'accentColor', label: 'Accent Color', type: 'color', panel: 'style' },
    ],
  },
};

export function getBlockAttributesForJson(shortSlug: string): Record<string, BlockAttributeSpec> {
  const schema = BLOCK_SCHEMAS[shortSlug];
  if (!schema) {
    return { ...UNIVERSAL_BLOCK_ATTRIBUTES };
  }
  return {
    ...schema.attributes,
    ...UNIVERSAL_BLOCK_ATTRIBUTES,
  };
}

export function getResolvedBlockEditorMode(shortSlug: string): 'innerBlocks' | 'native' | 'ssr' {
  if (INNER_BLOCKS_SHORT_SLUGS.has(shortSlug)) return 'innerBlocks';
  if (LIVE_SSR_SHORT_SLUGS.has(shortSlug)) return 'ssr';
  return 'native';
}

export function getBlockSupportsForJson(shortSlug: string): Record<string, unknown> {
  const isMedia = MEDIA_SUPPORT_SLUGS.has(shortSlug);
  const isTypo = TYPOGRAPHY_SUPPORT_SLUGS.has(shortSlug);
  const isLayout = shortSlug === 'element' || shortSlug === 'row' || shortSlug === 'flex-container';

  return {
    html: false,
    anchor: true,
    customClassName: true,
    align: isMedia ? ['left', 'center', 'right', 'wide', 'full'] : ['wide', 'full'],
    ...(isLayout
      ? {
          layout: {
            allowSwitching: true,
            allowInheriting: true,
            allowSizingOnChildren: true,
            allowEditing: true,
          },
          dimensions: {
            minHeight: true,
          },
        }
      : {}),
    color: {
      background: true,
      gradients: !isMedia,
      text: true,
      link: !isMedia,
    },
    typography: isMedia
      ? {
          fontSize: true,
          lineHeight: true,
        }
      : {
          fontSize: true,
          lineHeight: true,
          ...(isTypo
            ? {
                __experimentalFontFamily: true,
                __experimentalFontWeight: true,
                __experimentalTextTransform: true,
                __experimentalLetterSpacing: true,
              }
            : {}),
        },
    spacing: {
      margin: true,
      padding: true,
      ...(isLayout ? { blockGap: true } : {}),
    },
    __experimentalBorder: {
      color: true,
      radius: true,
      style: true,
      width: true,
    },
    shadow: !isTypo,
  };
}

export function getBlockNativeCapabilities(shortSlug: string): {
  mode: 'innerBlocks' | 'native' | 'ssr';
  modeLabel: string;
  capabilities: string[];
} {
  const mode = getResolvedBlockEditorMode(shortSlug);
  if (mode === 'innerBlocks') {
    return {
      mode,
      modeLabel: 'EB InnerBlocks',
      capabilities: ['3-Tab Inspector', 'Responsive', 'Normal/Hover', 'Presets'],
    };
  }
  if (mode === 'ssr') {
    return {
      mode,
      modeLabel: 'EB Live WP Query',
      capabilities: ['3-Tab Inspector', 'Responsive', 'Presets', 'Live Server'],
    };
  }
  const caps = ['3-Tab Inspector', 'Responsive', 'Normal/Hover', 'Presets'];
  if (
    MEDIA_SUPPORT_SLUGS.has(shortSlug) ||
    shortSlug === 'image-box' ||
    shortSlug === 'team-member' ||
    shortSlug === 'product-review' ||
    shortSlug === 'testimonial' ||
    shortSlug === 'testimonial-slider'
  ) {
    caps.push('Media Library');
  }
  return {
    mode,
    modeLabel: 'EB Native Canvas',
    capabilities: caps,
  };
}


