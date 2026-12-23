import { CoreBlockConfig } from '../types/plugin';

/**
 * 7 preserved Pro-level blocks:
 * - 2 overlapping duplicates upgraded in-place to Essential Blocks style (Popup, Woo Add to Cart)
 * - 5 unique non-duplicate BlockCraft blocks retained and upgraded to the unified
 *   Essential Blocks 3-tab Gutenberg editor experience.
 */
export const OTTER_PRO_BLOCKS: CoreBlockConfig[] = [
  // Pro Interactive (+1)
  {
    id: 'blk-modal',
    slug: 'blockcraft/modal',
    name: 'Popup',
    group: 'pro-interactive',
    source: 'essential-blocks',
    description: 'Essential Blocks style accessible Popup / Modal dialog with InnerBlocks content, customizable trigger button, backdrop close, and ESC support.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },

  // Content & Marketing (+3 unique)
  {
    id: 'blk-product-review',
    slug: 'blockcraft/product-review',
    name: 'Product Review',
    group: 'content-marketing',
    source: 'blockcraft-unique',
    description: 'Structured review card with criteria score bars, Pros & Cons columns, Schema.org Product/Review JSON-LD, buy links, and optional WooCommerce product sync.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-review-comparison',
    slug: 'blockcraft/review-comparison',
    name: 'Review Comparison Table',
    group: 'content-marketing',
    source: 'blockcraft-unique',
    description: 'Side-by-side product or service review comparison matrix with ratings, prices, highlight badges, key pros, and affiliate/buy CTAs.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-stripe-checkout',
    slug: 'blockcraft/stripe-checkout',
    name: 'Stripe Checkout',
    group: 'content-marketing',
    source: 'blockcraft-unique',
    description: 'Lightweight Buy Now checkout card powered by a validated Stripe Payment Link URL—no secret API keys stored in WordPress.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },

  // Media & Dynamic (+3: 1 EB upgraded + 2 unique)
  {
    id: 'blk-wc-add-to-cart',
    slug: 'blockcraft/wc-add-to-cart',
    name: 'Woo Add to Cart',
    group: 'dynamic-media',
    source: 'essential-blocks',
    description: 'Essential Blocks style WooCommerce Add to Cart button with product ID, live price display, quantity selector, and AJAX cart support. Auto-hides when WooCommerce is inactive.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-wc-comparison',
    slug: 'blockcraft/wc-comparison',
    name: 'WooCommerce Comparison Table',
    group: 'dynamic-media',
    source: 'blockcraft-unique',
    description: 'Dynamic side-by-side WooCommerce product comparison table pulling live prices, ratings, stock status, SKUs, and Add to Cart buttons. Auto-hides when WooCommerce is inactive.',
    enabled: true,
    supportsDynamicTags: false,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
  {
    id: 'blk-leaflet-map',
    slug: 'blockcraft/leaflet-map',
    name: 'OpenStreetMap (Leaflet)',
    group: 'dynamic-media',
    source: 'blockcraft-unique',
    description: 'Privacy-friendly interactive OpenStreetMap map block using latitude/longitude, zoom, and custom marker label with zero Google API keys or tracking.',
    enabled: true,
    supportsDynamicTags: true,
    supportsGlobalStyles: true,
    supportsConditions: true,
    apiVersion: 3,
  },
];
