import { CoreBlockConfig } from '../types/plugin';

/**
 * 14 brand-new Essential Blocks by WPDeveloper-style blocks (zero form blocks,
 * zero external API-key feed widgets). Combined with the 36 existing duplicate
 * BlockCraft blocks upgraded in-place (preserving their exact slugs), this
 * delivers all 50 native Essential Blocks alongside 23 unique BlockCraft blocks
 * (73 unified Block API v3 blocks total).
 */
export const ESSENTIAL_BLOCKS_NEW: CoreBlockConfig[] = [
  // Core Layout (+2)
  {
    id: 'blk-row',
    slug: 'blockcraft/row',
    name: 'Row (Columns)',
    group: 'core-layout',
    source: 'essential-blocks',
    description:
      'Essential Blocks multi-column responsive layout container with InnerBlocks, column ratio presets (50/50, 33/33/33, 25/75), and Desktop/Tablet/Mobile stacking.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-flex-container',
    slug: 'blockcraft/flex-container',
    name: 'Flex Container',
    group: 'core-layout',
    source: 'essential-blocks',
    description:
      'Essential Blocks CSS Flexbox container with InnerBlocks, responsive direction, justify-content, align-items, wrapping, and gap controls.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },

  // Content & Marketing (+3)
  {
    id: 'blk-call-to-action',
    slug: 'blockcraft/call-to-action',
    name: 'Call to Action',
    group: 'content-marketing',
    source: 'essential-blocks',
    description:
      'Essential Blocks conversion banner with Stacked, Split Inline, and Highlight Box presets, eyebrow badge, headline, copy, and primary/secondary buttons.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-notice',
    slug: 'blockcraft/notice',
    name: 'Notice',
    group: 'content-marketing',
    source: 'essential-blocks',
    description:
      'Essential Blocks alert and announcement box with Info, Success, Warning, and Danger presets, status icon, inline RichText, and optional dismiss button.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-testimonial-slider',
    slug: 'blockcraft/testimonial-slider',
    name: 'Testimonial Slider',
    group: 'content-marketing',
    source: 'essential-blocks',
    description:
      'Essential Blocks interactive customer review carousel featuring star ratings, client avatars, multiple card presets, arrows, and pagination dots.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },

  // Pro Interactive (+4)
  {
    id: 'blk-interactive-promo',
    slug: 'blockcraft/interactive-promo',
    name: 'Interactive Promo',
    group: 'pro-interactive',
    source: 'essential-blocks',
    description:
      'Essential Blocks animated hover-reveal media showcase featuring 6 classic hover effects (Apollo, Lily, Sadie, Layla, Oscar, Jazz) and inline caption editing.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-interactive-cards',
    slug: 'blockcraft/interactive-cards',
    name: 'Interactive Cards',
    group: 'pro-interactive',
    source: 'essential-blocks',
    description:
      'Essential Blocks multi-card feature grid with interactive hover elevation, border glow, tilt effects, badges, and direct on-canvas editing.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-parallax-slider',
    slug: 'blockcraft/parallax-slider',
    name: 'Parallax Slider',
    group: 'pro-interactive',
    source: 'essential-blocks',
    description:
      'Essential Blocks layered depth hero slider with parallax motion intensity, slide title/subtitle/button overlays, arrows, and dot navigation.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-stack-cards',
    slug: 'blockcraft/stack-cards',
    name: 'Stack Cards',
    group: 'pro-interactive',
    source: 'essential-blocks',
    description:
      'Essential Blocks sticky scroll-stacking card showcase with configurable sticky offset, overlapping depth layers, and inline RichText editing.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },

  // Media & Dynamic (+5)
  {
    id: 'blk-table-of-contents',
    slug: 'blockcraft/table-of-contents',
    name: 'Table of Contents',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description:
      'Essential Blocks automatic heading outline (H1–H6) with collapsible header, numbered or bulleted presets, sticky sidebar mode, and smooth anchor scrolling.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-post-carousel',
    slug: 'blockcraft/post-carousel',
    name: 'Post Carousel',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description:
      'Essential Blocks live WordPress posts slider powered by WP_Query with responsive slides-per-view, card presets, meta toggles, arrows, and dots.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-taxonomy',
    slug: 'blockcraft/taxonomy',
    name: 'Taxonomy',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description:
      'Essential Blocks dynamic WordPress category, tag, and custom taxonomy browser with post count badges and Pill, Grid, or List presets.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-woo-product-grid',
    slug: 'blockcraft/woo-product-grid',
    name: 'Woo Product Grid',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description:
      'Essential Blocks live WooCommerce product grid with Preset 1–3 layouts, sale ribbons, star ratings, prices, and Add to Cart. Auto-hides when WooCommerce is inactive.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-woo-product-carousel',
    slug: 'blockcraft/woo-product-carousel',
    name: 'Woo Product Carousel',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description:
      'Essential Blocks live WooCommerce product slider with responsive columns, sale badges, ratings, prices, arrows/dots, and Add to Cart. Auto-hides when WooCommerce is inactive.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
];

/**
 * 36 existing BlockCraft short slugs upgraded in-place to Essential Blocks by WPDeveloper
 * style, presets, and editor parity while preserving their original slugs for zero breaks.
 */
export const ESSENTIAL_BLOCKS_UPGRADED_SHORT_SLUGS = new Set<string>([
  'element',
  'text',
  'media',
  'tabs',
  'accordion',
  'carousel',
  'navigation',
  'advanced-toggle',
  'image-accordion',
  'image-comparison',
  'flip-box',
  'hotspot',
  'countdown-timer',
  'content-ticker',
  'dual-button',
  'creative-button',
  'fancy-text',
  'icon-box',
  'icon-list',
  'pricing-table',
  'team-member',
  'testimonial',
  'client-logo',
  'fun-fact',
  'progress-bar',
  'breadcrumb',
  'post-grid',
  'image-gallery',
  'video-embed',
  'table-builder',
  'timeline',
  'social-icons',
  'social-share',
  'google-map',
  'modal',
  'wc-add-to-cart',
]);

export const ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS = ESSENTIAL_BLOCKS_NEW.map((b) =>
  b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug
);

export const ESSENTIAL_BLOCKS_ALL_SHORT_SLUGS = new Set<string>([
  ...Array.from(ESSENTIAL_BLOCKS_UPGRADED_SHORT_SLUGS),
  ...ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS,
]);

export const ESSENTIAL_BLOCKS_INTERACTIVE_SLUGS: string[] = [
  'notice',
  'interactive-promo',
  'parallax-slider',
  'table-of-contents',
  'post-carousel',
  'testimonial-slider',
  'woo-product-carousel',
];
