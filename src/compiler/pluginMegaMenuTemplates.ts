import { StudioConfig } from '../types/plugin';
import { MEGA_MENU_STYLE_PRESETS } from '../utils/megaMenuHelpers';

/**
 * Generates includes/class-mega-menu.php:
 * - Disabled by default: when megaMenu.enabled is false, WordPress theme navigation
 *   is left 100% untouched and zero mega menu CSS/JS is enqueued.
 * - Supports 6 display modes (horizontal sticky/transparent, vertical-sidebar,
 *   icon-rail, fullscreen overlay, desktop push-drawer, one-page smooth-scroll).
 * - Supports dual logos (default + sticky/mobile alt), item badges & subtitles,
 *   dropdown background images with scrim overlay, and 11 widget types including
 *   live search, shortcode embed, dynamic posts/categories auto-grid, and
 *   WooCommerce mini-cart (gracefully hidden if WC inactive).
 * - Evaluates shared Conditions engine, sanitizes URLs/HTML/SVGs strictly,
 *   and enqueues CSS/JS strictly on demand.
 */
export function generateMegaMenuPhp(config: StudioConfig): string {
  const slug = config.pluginSlug;
  const presetsJson = JSON.stringify(MEGA_MENU_STYLE_PRESETS)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'");

  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Responsive Mega Menu Runtime.
 * Short-circuits completely when disabled so the active theme navigation remains untouched.
 */
final class MegaMenu {
	private array $settings;
	private Conditions $conditions;
	private bool $assets_enqueued = false;

	private const PRIMARY_LOCATION_HINTS = array(
		'primary',
		'main',
		'header',
		'menu-1',
		'primary-menu',
		'main-menu',
		'top',
		'navigation',
	);

	private const DISPLAY_MODES = array(
		'horizontal',
		'vertical-sidebar',
		'icon-rail',
		'fullscreen',
		'push-drawer',
		'one-page',
	);

	private const BUILTIN_ICONS = array(
		'builtin-layers'    => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
		'builtin-bolt'      => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
		'builtin-shield'    => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
		'builtin-compass'   => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
		'builtin-book'      => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
		'builtin-briefcase' => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
		'builtin-sparkles'  => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9L12 3z"/></svg>',
		'builtin-globe'     => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
		'builtin-grid'      => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
		'builtin-star'      => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
	);

	public function __construct( array $settings, Conditions $conditions ) {
		$this->settings   = $settings;
		$this->conditions = $conditions;
	}

	public static function get_style_presets(): array {
		$raw     = '${presetsJson}';
		$decoded = json_decode( $raw, true );
		return is_array( $decoded ) ? $decoded : array();
	}

	private function get_live_settings(): array {
		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		return is_array( $saved ) ? $saved : $this->settings;
	}

	private function get_mega_menu_config(): array {
		$live = $this->get_live_settings();
		return is_array( $live['megaMenu'] ?? null ) ? $live['megaMenu'] : array();
	}

	private function is_enabled(): bool {
		$mm = $this->get_mega_menu_config();
		return ! empty( $mm['enabled'] );
	}

	public function register(): void {
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_action( 'init', array( $this, 'register_block_and_shortcode' ), 20 );
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
		add_filter( 'pre_wp_nav_menu', array( $this, 'maybe_replace_wp_nav_menu' ), 10, 2 );
		add_action( 'wp_footer', array( $this, 'render_overlay_panels' ), 15 );
		add_filter( 'woocommerce_add_to_cart_fragments', array( $this, 'filter_wc_cart_fragments' ) );
	}

	public function register_rest_routes(): void {
		register_rest_route(
			'${slug}/v1',
			'/mega-menu/search',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'rest_live_search' ),
				'permission_callback' => '__return_true',
				'args'                => array(
					'q' => array(
						'type'              => 'string',
						'required'          => false,
						'sanitize_callback' => 'sanitize_text_field',
					),
				),
			)
		);
	}

	public function rest_live_search( $request ) {
		if ( ! $this->is_enabled() ) {
			return rest_ensure_response( array( 'results' => array() ) );
		}
		$term = '';
		if ( is_object( $request ) && method_exists( $request, 'get_param' ) ) {
			$term = trim( (string) $request->get_param( 'q' ) );
		}
		if ( strlen( $term ) < 2 ) {
			return rest_ensure_response( array( 'results' => array() ) );
		}

		$query = new \\WP_Query(
			array(
				's'                   => $term,
				'post_type'           => array( 'post', 'page' ),
				'post_status'         => 'publish',
				'posts_per_page'      => 6,
				'no_found_rows'       => true,
				'ignore_sticky_posts' => true,
			)
		);

		$results = array();
		if ( $query->have_posts() ) {
			while ( $query->have_posts() ) {
				$query->the_post();
				$ptype     = (string) get_post_type();
				$results[] = array(
					'title' => html_entity_decode( wp_strip_all_tags( (string) get_the_title() ), ENT_QUOTES, 'UTF-8' ),
					'url'   => esc_url_raw( (string) get_permalink() ),
					'type'  => $ptype,
				);
			}
			wp_reset_postdata();
		}

		return rest_ensure_response( array( 'results' => $results ) );
	}

	public function filter_wc_cart_fragments( $fragments ) {
		if ( ! is_array( $fragments ) || ! $this->is_wc_active() ) {
			return $fragments;
		}
		$fragments['.bc-mm__wc-cart'] = $this->render_wc_cart_markup( array( 'showSubtotal' => true, 'emptyLabel' => 'Cart (0)' ) );
		return $fragments;
	}

	private function is_wc_active(): bool {
		return class_exists( 'WooCommerce' ) && function_exists( 'WC' ) && null !== WC() && null !== WC()->cart;
	}

	public function register_assets(): void {
		wp_register_style(
			'blockcraft-megamenu',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-megamenu.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-megamenu',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-megamenu.js',
			array(),
			BLOCKCRAFT_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => true,
			)
		);
	}

	private function enqueue_assets(): void {
		if ( $this->assets_enqueued ) {
			return;
		}
		$this->assets_enqueued = true;
		wp_enqueue_style( 'blockcraft-megamenu' );
		wp_enqueue_script( 'blockcraft-megamenu' );
		wp_localize_script(
			'blockcraft-megamenu',
			'BlockCraftMegaMenuData',
			array(
				'searchUrl' => esc_url_raw( rest_url( '${slug}/v1/mega-menu/search' ) ),
				'homeUrl'   => esc_url_raw( home_url( '/' ) ),
			)
		);
	}

	public function register_block_and_shortcode(): void {
		add_shortcode( 'blockcraft_mega_menu', array( $this, 'render_shortcode' ) );

		if ( function_exists( 'register_block_type' ) ) {
			register_block_type(
				'${slug}/mega-menu',
				array(
					'api_version'     => 3,
					'title'           => 'Mega Menu (BlockCraft)',
					'description'     => 'Render a responsive BlockCraft Pro mega menu with 6 display modes and mobile drawer.',
					'category'        => 'blockcraft-interactive',
					'supports'        => array(
						'html'            => false,
						'anchor'          => true,
						'customClassName' => true,
						'align'           => array( 'wide', 'full' ),
						'spacing'         => array(
							'margin'  => true,
							'padding' => true,
						),
					),
					'attributes'      => array(
						'menuSlug'          => array( 'type' => 'string', 'default' => '' ),
						'bcConditionId'     => array( 'type' => 'string', 'default' => '' ),
						'bcInlineCondition' => array( 'type' => 'string', 'default' => '' ),
						'bcConditionInvert' => array( 'type' => 'boolean', 'default' => false ),
						'bcAnimation'       => array( 'type' => 'object', 'default' => array() ),
					),
					'render_callback' => array( $this, 'render_block' ),
				)
			);
		}
	}

	public function maybe_replace_wp_nav_menu( $output, $args ) {
		if ( null !== $output || is_admin() || ! $this->is_enabled() ) {
			return $output;
		}

		$location = '';
		if ( is_object( $args ) && isset( $args->theme_location ) ) {
			$location = (string) $args->theme_location;
		} elseif ( is_array( $args ) && isset( $args['theme_location'] ) ) {
			$location = (string) $args['theme_location'];
		}
		if ( '' === $location ) {
			return $output;
		}

		$mm    = $this->get_mega_menu_config();
		$menus = is_array( $mm['menus'] ?? null ) ? $mm['menus'] : array();
		if ( empty( $menus ) ) {
			return $output;
		}

		foreach ( $menus as $menu ) {
			if ( ! is_array( $menu ) ) {
				continue;
			}
			$conn      = is_array( $menu['connection'] ?? null ) ? $menu['connection'] : array();
			$locations = is_array( $conn['replaceLocations'] ?? null ) ? $conn['replaceLocations'] : array();
			if ( in_array( $location, $locations, true ) ) {
				$rendered = $this->render_menu_html( $menu, $mm );
				if ( '' !== $rendered ) {
					return $rendered;
				}
			}
		}

		$lower = strtolower( $location );
		foreach ( $menus as $menu ) {
			if ( ! is_array( $menu ) ) {
				continue;
			}
			$conn = is_array( $menu['connection'] ?? null ) ? $menu['connection'] : array();
			if ( ! empty( $conn['autoReplacePrimary'] ) && in_array( $lower, self::PRIMARY_LOCATION_HINTS, true ) ) {
				$rendered = $this->render_menu_html( $menu, $mm );
				if ( '' !== $rendered ) {
					return $rendered;
				}
			}
		}

		return $output;
	}

	public function render_shortcode( $atts ): string {
		if ( ! $this->is_enabled() ) {
			return '';
		}
		$atts = shortcode_atts(
			array(
				'id'   => '',
				'slug' => '',
			),
			is_array( $atts ) ? $atts : array(),
			'blockcraft_mega_menu'
		);
		$target = '' !== $atts['id'] ? (string) $atts['id'] : (string) $atts['slug'];
		$mm     = $this->get_mega_menu_config();
		$menu   = $this->find_menu( $mm, $target );
		if ( null === $menu ) {
			return '';
		}
		$conn = is_array( $menu['connection'] ?? null ) ? $menu['connection'] : array();
		if ( isset( $conn['enableShortcode'] ) && false === (bool) $conn['enableShortcode'] ) {
			return '';
		}
		$html = $this->render_menu_html( $menu, $mm );
		if (
			'' !== trim( $html )
			&& function_exists( 'get_block_wrapper_attributes' )
			&& class_exists( '\\WP_Block_Supports' )
			&& ! empty( \\WP_Block_Supports::$block_to_render )
			&& class_exists( '\\WP_HTML_Tag_Processor' )
		) {
			$wp_attrs  = (string) get_block_wrapper_attributes( array( 'class' => 'bc-compat-root' ) );
			$processor = new \\WP_HTML_Tag_Processor( ltrim( $html ) );
			if ( $processor->next_tag() ) {
				if ( preg_match( '/\\bclass="([^"]*)"/i', $wp_attrs, $cm ) ) {
					foreach ( preg_split( '/\\s+/', trim( $cm[1] ) ) ?: array() as $cls ) {
						if ( '' !== $cls ) {
							$processor->add_class( $cls );
						}
					}
				}
				if ( preg_match( '/\\bstyle="([^"]*)"/i', $wp_attrs, $sm ) && '' !== trim( $sm[1] ) ) {
					$existing = rtrim( trim( (string) $processor->get_attribute( 'style' ) ), ';' );
					$append   = rtrim( trim( $sm[1] ), ';' ) . ';';
					$processor->set_attribute( 'style', ( '' !== $existing ? $existing . ';' : '' ) . $append );
				}
				if ( preg_match( '/\\bid="([^"]*)"/i', $wp_attrs, $im ) && '' !== trim( $im[1] ) ) {
					$processor->set_attribute( 'id', trim( $im[1] ) );
				}
				return $processor->get_updated_html();
			}
		}
		return $html;
	}

	public function render_block( $attributes = array() ): string {
		$is_editor_rest = defined( 'REST_REQUEST' ) && REST_REQUEST;
		$attrs          = is_array( $attributes ) ? $attributes : array();
		$target         = (string) ( $attrs['menuSlug'] ?? '' );
		$mm             = $this->get_mega_menu_config();
		$menu           = $this->find_menu( $mm, $target );

		if ( ! $this->is_enabled() ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>Mega Menu (Disabled)</strong><span>Enable the Mega Menu module in BlockCraft Pro &rarr; Mega Menu to activate live navigation on the frontend.</span></div>';
			}
			return '';
		}
		if ( null === $menu ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>Mega Menu</strong><span>No mega menu found yet. Create a menu in BlockCraft Pro &rarr; Mega Menu and select it in the Inspector.</span></div>';
			}
			return '';
		}
		$conn = is_array( $menu['connection'] ?? null ) ? $menu['connection'] : array();
		if ( isset( $conn['enableBlock'] ) && false === (bool) $conn['enableBlock'] ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>Mega Menu Block Disabled</strong><span>Enable "Gutenberg Block" output for this menu in BlockCraft Pro &rarr; Mega Menu.</span></div>';
			}
			return '';
		}
		return $this->render_menu_html( $menu, $mm );
	}

	public function render_overlay_panels(): void {
		if ( is_admin() || ! $this->is_enabled() ) {
			return;
		}
		$mm    = $this->get_mega_menu_config();
		$menus = is_array( $mm['menus'] ?? null ) ? $mm['menus'] : array();
		foreach ( $menus as $menu ) {
			if ( ! is_array( $menu ) ) {
				continue;
			}
			$conn     = is_array( $menu['connection'] ?? null ) ? $menu['connection'] : array();
			$selector = trim( (string) ( $conn['overlayTriggerSelector'] ?? '' ) );
			if ( '' === $selector ) {
				continue;
			}
			if ( ! $this->conditions->evaluate_by_id( (string) ( $menu['conditionId'] ?? '' ) ) ) {
				continue;
			}
			$this->enqueue_assets();
			$style_vars = $this->build_theme_css_vars( $menu, $mm );
			$slug       = sanitize_title( (string) ( $menu['slug'] ?? 'menu' ) );
			echo '<div class="bc-mm bc-mm-overlay-root" data-bc-mm-overlay="true" data-bc-mm-trigger-selector="' . esc_attr( $selector ) . '" data-bc-mm-slug="' . esc_attr( $slug ) . '" style="' . esc_attr( $style_vars ) . '" hidden>';
			$items = is_array( $menu['items'] ?? null ) ? $menu['items'] : array();
			foreach ( $items as $idx => $item ) {
				if ( ! is_array( $item ) || ! $this->item_has_dropdown( $item ) ) {
					continue;
				}
				if ( ! $this->conditions->evaluate_by_id( (string) ( $item['conditionId'] ?? '' ) ) ) {
					continue;
				}
				echo $this->render_dropdown_panel( $item, 'bc-mm-ov-' . $slug . '-' . $idx );
				break;
			}
			echo '</div>';
		}
	}

	private function find_menu( array $mm, string $target ): ?array {
		$menus = is_array( $mm['menus'] ?? null ) ? $mm['menus'] : array();
		if ( empty( $menus ) ) {
			return null;
		}
		if ( '' === trim( $target ) ) {
			return is_array( $menus[0] ) ? $menus[0] : null;
		}
		foreach ( $menus as $menu ) {
			if ( ! is_array( $menu ) ) {
				continue;
			}
			if ( (string) ( $menu['slug'] ?? '' ) === $target || (string) ( $menu['id'] ?? '' ) === $target ) {
				return $menu;
			}
		}
		return null;
	}

	private function build_theme_css_vars( array $menu, array $mm ): string {
		$t     = is_array( $menu['theme'] ?? null ) ? $menu['theme'] : array();
		$hb    = is_array( $menu['headerBehavior'] ?? null ) ? $menu['headerBehavior'] : array();
		$logos = is_array( $menu['logos'] ?? null ) ? $menu['logos'] : array();
		$bp    = max( 600, min( 1440, (int) ( $mm['mobileBreakpoint'] ?? 1024 ) ) );

		$shadow_key = (string) ( $t['shadow'] ?? 'elevated' );
		$shadow_val = '0 18px 42px -12px rgba(15, 23, 42, 0.16), 0 4px 12px -4px rgba(15, 23, 42, 0.08)';
		if ( 'none' === $shadow_key ) {
			$shadow_val = 'none';
		} elseif ( 'subtle' === $shadow_key ) {
			$shadow_val = '0 10px 25px -8px rgba(15, 23, 42, 0.10)';
		}

		$surface     = $this->safe_color( (string) ( $t['surfaceColor'] ?? '#ffffff' ), '#ffffff' );
		$sticky_bg   = $this->safe_color( (string) ( $hb['stickySolidBg'] ?? $surface ), $surface );
		$text        = $this->safe_color( (string) ( $t['textColor'] ?? '#0f172a' ), '#0f172a' );
		$border      = $this->safe_color( (string) ( $t['borderColor'] ?? '#e2e8f0' ), '#e2e8f0' );
		$radius      = $this->safe_dim( (string) ( $t['borderRadius'] ?? '12px' ), '12px' );
		$max_w       = $this->safe_dim( (string) ( $t['maxWidth'] ?? '1120px' ), '1120px' );
		$gap         = $this->safe_dim( (string) ( $t['itemGap'] ?? '24px' ), '24px' );
		$rail_w      = max( 52, min( 120, (int) ( $hb['iconRailWidthPx'] ?? 68 ) ) );
		$logo_h      = max( 20, min( 96, (int) ( $logos['maxHeightPx'] ?? 36 ) ) );

		$vars = array(
			'--bc-mm-bar-bg'       => $surface,
			'--bc-mm-sticky-bg'    => $sticky_bg,
			'--bc-mm-bar-text'     => $text,
			'--bc-mm-bar-height'   => '64px',
			'--bc-mm-bar-border'   => $border,
			'--bc-mm-panel-bg'     => $surface,
			'--bc-mm-panel-border' => $border,
			'--bc-mm-panel-radius' => $radius,
			'--bc-mm-panel-shadow' => $shadow_val,
			'--bc-mm-panel-max'    => $max_w,
			'--bc-mm-accent'       => $this->safe_color( (string) ( $t['accentColor'] ?? '#2563eb' ), '#2563eb' ),
			'--bc-mm-muted'        => $this->safe_color( (string) ( $t['mutedColor'] ?? '#64748b' ), '#64748b' ),
			'--bc-mm-hover'        => 'rgba(148, 163, 184, 0.14)',
			'--bc-mm-font-size'    => '14px',
			'--bc-mm-link-py'      => '8px',
			'--bc-mm-gap'          => $gap,
			'--bc-mm-drawer-width' => '340px',
			'--bc-mm-rail-width'   => $rail_w . 'px',
			'--bc-mm-logo-max-h'   => $logo_h . 'px',
			'--bc-mm-breakpoint'   => $bp . 'px',
		);

		$out = array();
		foreach ( $vars as $k => $v ) {
			$out[] = $k . ':' . $v;
		}
		return implode( ';', $out );
	}

	private function safe_dim( string $val, string $fallback ): string {
		$clean = trim( $val );
		return preg_match( '/^[0-9.]+(px|rem|em|%|vw)$/', $clean ) ? $clean : $fallback;
	}

	private function safe_color( string $val, string $fallback ): string {
		$clean = trim( $val );
		if ( preg_match( '/^#[0-9a-fA-F]{3,8}$/', $clean ) ) {
			return $clean;
		}
		if ( preg_match( '/^(rgb|rgba|hsl|hsla)\\([0-9.,\\s%]+\\)$/', $clean ) ) {
			return $clean;
		}
		if ( preg_match( '/^var\\(--[a-zA-Z0-9_-]+\\)$/', $clean ) ) {
			return $clean;
		}
		return $fallback;
	}

	private function safe_visibility_class( string $vis ): string {
		if ( 'desktop' === $vis || 'desktop-only' === $vis ) {
			return 'bc-mm-hide-mobile';
		}
		if ( 'mobile' === $vis || 'mobile-only' === $vis ) {
			return 'bc-mm-hide-desktop';
		}
		return '';
	}

	private function item_has_dropdown( array $item ): bool {
		if ( isset( $item['hasMegaPanel'] ) && false === (bool) $item['hasMegaPanel'] ) {
			return false;
		}
		$layout = (string) ( $item['layout'] ?? 'multi-column' );
		if ( 'sidebar-tabs' === $layout ) {
			return ! empty( $item['tabs'] );
		}
		if ( 'featured-split' === $layout ) {
			$fc = is_array( $item['featuredCard'] ?? null ) ? $item['featuredCard'] : array();
			return ! empty( $item['columns'] ) || ! empty( $fc['enabled'] );
		}
		return ! empty( $item['columns'] );
	}

	private function resolve_icon_svg( string $icon_id ): string {
		if ( '' === $icon_id ) {
			return '';
		}
		if ( isset( self::BUILTIN_ICONS[ $icon_id ] ) ) {
			return self::BUILTIN_ICONS[ $icon_id ];
		}
		$live   = $this->get_live_settings();
		$assets = is_array( $live['assets'] ?? null ) ? $live['assets'] : array();
		foreach ( $assets as $asset ) {
			if ( is_array( $asset ) && (string) ( $asset['id'] ?? '' ) === $icon_id ) {
				return $this->sanitize_svg( (string) ( $asset['svg'] ?? '' ) );
			}
		}
		return '';
	}

	private function sanitize_svg( string $raw ): string {
		if ( '' === trim( $raw ) ) {
			return '';
		}
		if ( ! function_exists( 'wp_kses' ) ) {
			return '';
		}
		$allowed = array(
			'svg'      => array(
				'xmlns'           => true,
				'viewbox'         => true,
				'viewBox'         => true,
				'width'           => true,
				'height'          => true,
				'fill'            => true,
				'stroke'          => true,
				'stroke-width'    => true,
				'stroke-linecap'  => true,
				'stroke-linejoin' => true,
				'class'           => true,
				'aria-hidden'     => true,
			),
			'path'     => array( 'd' => true, 'fill' => true, 'stroke' => true, 'stroke-width' => true, 'stroke-linecap' => true, 'stroke-linejoin' => true ),
			'circle'   => array( 'cx' => true, 'cy' => true, 'r' => true, 'fill' => true, 'stroke' => true, 'stroke-width' => true ),
			'rect'     => array( 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true, 'fill' => true, 'stroke' => true, 'stroke-width' => true ),
			'line'     => array( 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true, 'stroke' => true, 'stroke-width' => true ),
			'polygon'  => array( 'points' => true, 'fill' => true, 'stroke' => true, 'stroke-width' => true ),
			'polyline' => array( 'points' => true, 'fill' => true, 'stroke' => true, 'stroke-width' => true ),
			'g'        => array( 'fill' => true, 'stroke' => true, 'stroke-width' => true ),
		);
		$clean = wp_kses( $raw, $allowed );
		return str_contains( $clean, '<svg' ) ? $clean : '';
	}

	private function render_logos_html( array $menu ): string {
		$logos       = is_array( $menu['logos'] ?? null ) ? $menu['logos'] : array();
		$default_url = trim( (string) ( $logos['defaultUrl'] ?? '' ) );
		$alt_url     = trim( (string) ( $logos['altLogoUrl'] ?? '' ) );
		if ( '' === $default_url && '' === $alt_url ) {
			return '';
		}
		$alt_text = (string) ( $logos['altText'] ?? ( $menu['name'] ?? get_bloginfo( 'name' ) ) );
		$html     = '<a class="bc-mm__brand" href="' . esc_url( home_url( '/' ) ) . '">';
		if ( '' !== $default_url ) {
			$cls   = '' !== $alt_url ? 'bc-mm__logo-img bc-mm__logo-img--default' : 'bc-mm__logo-img';
			$html .= '<img class="' . esc_attr( $cls ) . '" src="' . esc_url( $default_url ) . '" alt="' . esc_attr( $alt_text ) . '" />';
		}
		if ( '' !== $alt_url ) {
			$cls   = '' !== $default_url ? 'bc-mm__logo-img bc-mm__logo-img--alt' : 'bc-mm__logo-img';
			$html .= '<img class="' . esc_attr( $cls ) . '" src="' . esc_url( $alt_url ) . '" alt="' . esc_attr( $alt_text ) . '" />';
		}
		$html .= '</a>';
		return $html;
	}

	private function render_badge_html( array $item ): string {
		$badge = is_array( $item['badge'] ?? null ) ? $item['badge'] : array();
		$text  = trim( (string) ( $badge['text'] ?? '' ) );
		if ( '' === $text ) {
			return '';
		}
		$color = $this->safe_color( (string) ( $badge['color'] ?? '#2563eb' ), '#2563eb' );
		return '<span class="bc-mm__badge" style="background:' . esc_attr( $color ) . ';color:#ffffff;">' . esc_html( $text ) . '</span>';
	}

	private function render_menu_html( array $menu, array $mm ): string {
		if ( ! $this->conditions->evaluate_by_id( (string) ( $menu['conditionId'] ?? '' ) ) ) {
			return '';
		}
		$items = is_array( $menu['items'] ?? null ) ? $menu['items'] : array();
		if ( empty( $items ) ) {
			return '';
		}

		$this->enqueue_assets();

		$t            = is_array( $menu['theme'] ?? null ) ? $menu['theme'] : array();
		$hb           = is_array( $menu['headerBehavior'] ?? null ) ? $menu['headerBehavior'] : array();
		$raw_mode     = (string) ( $menu['displayMode'] ?? 'horizontal' );
		$mode         = in_array( $raw_mode, self::DISPLAY_MODES, true ) ? $raw_mode : 'horizontal';
		$slug         = sanitize_title( (string) ( $menu['slug'] ?? 'menu' ) );
		$trigger      = in_array( $t['trigger'] ?? '', array( 'hover', 'click' ), true ) ? (string) $t['trigger'] : (string) ( $mm['defaultTrigger'] ?? 'hover' );
		$anim_raw     = (string) ( $t['animation'] ?? 'slide-down' );
		$animation    = in_array( $anim_raw, array( 'none', 'fade', 'slide-down', 'slide-fade' ), true ) ? ( 'slide-down' === $anim_raw ? 'slide-fade' : $anim_raw ) : 'slide-fade';
		$align_raw    = (string) ( $t['alignment'] ?? 'container' );
		$alignment    = 'full' === $align_raw ? 'full' : ( 'container' === $align_raw ? 'center' : 'left' );
		$bp           = max( 600, min( 1440, (int) ( $mm['mobileBreakpoint'] ?? 1024 ) ) );
		$close_out    = isset( $mm['closeOnOutsideClick'] ) ? (bool) $mm['closeOnOutsideClick'] : true;
		$mobile       = is_array( $menu['mobile'] ?? null ) ? $menu['mobile'] : array();
		$drawer_pos   = ( $mobile['drawerSide'] ?? 'right' ) === 'left' ? 'left' : 'right';
		$sidebar_pos  = ( $hb['sidebarPosition'] ?? 'left' ) === 'right' ? 'right' : 'left';
		$swipe        = ! isset( $mobile['swipeToClose'] ) || ! empty( $mobile['swipeToClose'] );
		$sticky       = ! empty( $hb['sticky'] );
		$sticky_off   = max( 0, min( 400, (int) ( $hb['stickyScrollOffsetPx'] ?? 48 ) ) );
		$transparent  = ! empty( $hb['transparentOverHero'] ) && in_array( $mode, array( 'horizontal', 'one-page' ), true );
		$push_content = ! empty( $hb['drawerPushContent'] ) && 'push-drawer' === $mode;
		$smooth       = 'one-page' === $mode && ( ! isset( $hb['smoothScroll'] ) || ! empty( $hb['smoothScroll'] ) );
		$scroll_spy   = 'one-page' === $mode && ! empty( $hb['scrollSpy'] );
		$toggle_lbl   = sanitize_text_field( (string) ( $mobile['toggleLabel'] ?? 'Menu' ) );
		$brand_lbl    = ! empty( $mobile['showBrandHeader'] ) && ! empty( $mobile['brandTitle'] ) ? (string) $mobile['brandTitle'] : (string) ( $menu['name'] ?? 'Menu' );
		$style_vars   = $this->build_theme_css_vars( $menu, $mm );
		$logos_html   = $this->render_logos_html( $menu );
		$is_modal_nav = in_array( $mode, array( 'fullscreen', 'push-drawer' ), true );

		$classes = array(
			'bc-mm',
			'bc-mm--mode-' . $mode,
			'bc-mm-align-' . $alignment,
			'bc-mm-anim-' . $animation,
		);
		if ( $sticky ) {
			$classes[] = 'bc-mm--sticky';
		}
		if ( $transparent ) {
			$classes[] = 'bc-mm--transparent';
		}
		if ( in_array( $mode, array( 'vertical-sidebar', 'icon-rail' ), true ) ) {
			$classes[] = 'bc-mm--side-' . $sidebar_pos;
		}
		if ( $push_content ) {
			$classes[] = 'bc-mm--push';
		}

		ob_start();
		?>
		<nav
			class="<?php echo esc_attr( implode( ' ', $classes ) ); ?>"
			aria-label="<?php echo esc_attr( (string) ( $menu['name'] ?? 'Site Navigation' ) ); ?>"
			data-bc-mm="true"
			data-bc-mm-mode="<?php echo esc_attr( $mode ); ?>"
			data-bc-mm-slug="<?php echo esc_attr( $slug ); ?>"
			data-bc-mm-trigger="<?php echo esc_attr( $trigger ); ?>"
			data-bc-mm-breakpoint="<?php echo esc_attr( (string) $bp ); ?>"
			data-bc-mm-outside="<?php echo $close_out ? 'true' : 'false'; ?>"
			data-bc-mm-drawer-pos="<?php echo esc_attr( $drawer_pos ); ?>"
			data-bc-mm-swipe="<?php echo $swipe ? 'true' : 'false'; ?>"
			data-bc-mm-sticky="<?php echo $sticky ? 'true' : 'false'; ?>"
			data-bc-mm-sticky-offset="<?php echo esc_attr( (string) $sticky_off ); ?>"
			data-bc-mm-transparent="<?php echo $transparent ? 'true' : 'false'; ?>"
			data-bc-mm-push="<?php echo $push_content ? 'true' : 'false'; ?>"
			data-bc-mm-smooth-scroll="<?php echo $smooth ? 'true' : 'false'; ?>"
			data-bc-mm-scroll-spy="<?php echo $scroll_spy ? 'true' : 'false'; ?>"
			data-bc-mm-accordion="single"
			style="<?php echo esc_attr( $style_vars ); ?>"
		>
			<div class="bc-mm__bar">
				<?php if ( '' !== $logos_html ) : ?>
					<?php echo $logos_html; ?>
				<?php endif; ?>

				<?php if ( ! $is_modal_nav ) : ?>
					<ul class="bc-mm__list bc-mm-hide-mobile" role="menubar">
						<?php foreach ( $items as $idx => $item ) : ?>
							<?php
							if ( ! is_array( $item ) ) {
								continue;
							}
							if ( ! $this->conditions->evaluate_by_id( (string) ( $item['conditionId'] ?? '' ) ) ) {
								continue;
							}
							$has_drop   = $this->item_has_dropdown( $item );
							$vis_class  = $this->safe_visibility_class( (string) ( $item['visibility'] ?? 'all' ) );
							$panel_id   = 'bc-mm-panel-' . $slug . '-' . $idx;
							$icon_svg   = $this->resolve_icon_svg( (string) ( $item['iconId'] ?? '' ) );
							$target_att = ( (string) ( $item['target'] ?? '_self' ) === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';
							$label      = (string) ( $item['label'] ?? 'Menu Item' );
							$subtitle   = trim( (string) ( $item['subtitle'] ?? '' ) );
							$badge_html = $this->render_badge_html( $item );
							$url        = (string) ( $item['url'] ?? '#' );
							?>
							<li class="bc-mm__item <?php echo esc_attr( $vis_class ); ?>" role="none" data-has-dropdown="<?php echo $has_drop ? 'true' : 'false'; ?>" data-open="false">
								<?php if ( $has_drop ) : ?>
									<button
										type="button"
										class="bc-mm__trigger"
										aria-expanded="false"
										aria-controls="<?php echo esc_attr( $panel_id ); ?>"
										aria-haspopup="true"
									>
										<?php if ( '' !== $icon_svg ) : ?>
											<span class="bc-mm__icon" aria-hidden="true"><?php echo $icon_svg; ?></span>
										<?php endif; ?>
										<span class="bc-mm__label-wrap">
											<span class="bc-mm__label"><?php echo esc_html( $label ); ?><?php echo $badge_html; ?></span>
											<?php if ( '' !== $subtitle ) : ?>
												<span class="bc-mm__subtext"><?php echo esc_html( $subtitle ); ?></span>
											<?php endif; ?>
										</span>
										<span class="bc-mm__chevron" aria-hidden="true">&#9662;</span>
									</button>
									<?php echo $this->render_dropdown_panel( $item, $panel_id ); ?>
								<?php else : ?>
									<a class="bc-mm__link" href="<?php echo esc_url( $url ); ?>"<?php echo $target_att; ?>>
										<?php if ( '' !== $icon_svg ) : ?>
											<span class="bc-mm__icon" aria-hidden="true"><?php echo $icon_svg; ?></span>
										<?php endif; ?>
										<span class="bc-mm__label-wrap">
											<span class="bc-mm__label"><?php echo esc_html( $label ); ?><?php echo $badge_html; ?></span>
											<?php if ( '' !== $subtitle ) : ?>
												<span class="bc-mm__subtext"><?php echo esc_html( $subtitle ); ?></span>
											<?php endif; ?>
										</span>
									</a>
								<?php endif; ?>
							</li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>

				<button
					type="button"
					class="bc-mm__mobile-toggle<?php echo $is_modal_nav ? ' bc-mm__desktop-trigger' : ' bc-mm-hide-desktop'; ?>"
					aria-expanded="false"
					aria-controls="bc-mm-drawer-<?php echo esc_attr( $slug ); ?>"
					aria-label="<?php echo esc_attr( $toggle_lbl ); ?>"
				>
					<span class="bc-mm__hamburger" aria-hidden="true"><span></span><span></span><span></span></span>
					<span class="bc-mm__toggle-label"><?php echo esc_html( $toggle_lbl ); ?></span>
				</button>
			</div>

			<div class="bc-mm__backdrop" data-bc-mm-backdrop="true" hidden></div>

			<?php if ( 'fullscreen' === $mode ) : ?>
				<div
					id="bc-mm-drawer-<?php echo esc_attr( $slug ); ?>"
					class="bc-mm__fullscreen"
					role="dialog"
					aria-modal="true"
					aria-label="<?php echo esc_attr( (string) ( $menu['name'] ?? 'Navigation Overlay' ) ); ?>"
					data-bc-mm-drawer="true"
					data-open="false"
					hidden
				>
					<div class="bc-mm__fullscreen-head">
						<span class="bc-mm__drawer-title"><?php echo '' !== $logos_html ? $logos_html : esc_html( $brand_lbl ); ?></span>
						<button type="button" class="bc-mm__drawer-close" data-bc-mm-close="true" aria-label="<?php esc_attr_e( 'Close menu', '${slug}' ); ?>">&times;</button>
					</div>
					<div class="bc-mm__fullscreen-body">
						<?php foreach ( $items as $idx => $item ) : ?>
							<?php
							if ( ! is_array( $item ) || ! $this->conditions->evaluate_by_id( (string) ( $item['conditionId'] ?? '' ) ) ) {
								continue;
							}
							$has_drop   = $this->item_has_dropdown( $item );
							$acc_id     = 'bc-mm-fs-' . $slug . '-' . $idx;
							$label      = (string) ( $item['label'] ?? 'Menu Item' );
							$subtitle   = trim( (string) ( $item['subtitle'] ?? '' ) );
							$badge_html = $this->render_badge_html( $item );
							$url        = (string) ( $item['url'] ?? '#' );
							?>
							<div class="bc-mm__fs-item">
								<?php if ( $has_drop ) : ?>
									<button type="button" class="bc-mm__fs-link bc-mm__acc-trigger" aria-expanded="false" aria-controls="<?php echo esc_attr( $acc_id ); ?>">
										<span>
											<?php echo esc_html( $label ); ?><?php echo $badge_html; ?>
											<?php if ( '' !== $subtitle ) : ?>
												<small class="bc-mm__fs-subtext"><?php echo esc_html( $subtitle ); ?></small>
											<?php endif; ?>
										</span>
										<span class="bc-mm__acc-chevron" aria-hidden="true">+</span>
									</button>
									<div id="<?php echo esc_attr( $acc_id ); ?>" class="bc-mm__fs-panel" hidden>
										<?php echo $this->render_mobile_item_content( $item ); ?>
									</div>
								<?php else : ?>
									<a class="bc-mm__fs-link" href="<?php echo esc_url( $url ); ?>">
										<span>
											<?php echo esc_html( $label ); ?><?php echo $badge_html; ?>
											<?php if ( '' !== $subtitle ) : ?>
												<small class="bc-mm__fs-subtext"><?php echo esc_html( $subtitle ); ?></small>
											<?php endif; ?>
										</span>
									</a>
								<?php endif; ?>
							</div>
						<?php endforeach; ?>
					</div>
				</div>
			<?php else : ?>
				<aside
					id="bc-mm-drawer-<?php echo esc_attr( $slug ); ?>"
					class="bc-mm__drawer bc-mm__drawer--<?php echo esc_attr( $drawer_pos ); ?>"
					role="dialog"
					aria-modal="true"
					aria-label="<?php echo esc_attr( (string) ( $menu['name'] ?? 'Navigation Menu' ) ); ?>"
					data-bc-mm-drawer="true"
					data-open="false"
					hidden
				>
					<div class="bc-mm__drawer-head">
						<span class="bc-mm__drawer-title"><?php echo '' !== $logos_html ? $logos_html : esc_html( $brand_lbl ); ?></span>
						<button type="button" class="bc-mm__drawer-close" data-bc-mm-close="true" aria-label="<?php esc_attr_e( 'Close menu', '${slug}' ); ?>">&times;</button>
					</div>

					<div class="bc-mm__drawer-body">
						<?php foreach ( $items as $idx => $item ) : ?>
							<?php
							if ( ! is_array( $item ) ) {
								continue;
							}
							if ( ! $this->conditions->evaluate_by_id( (string) ( $item['conditionId'] ?? '' ) ) ) {
								continue;
							}
							$vis = (string) ( $item['visibility'] ?? 'all' );
							if ( 'push-drawer' !== $mode && ( 'desktop' === $vis || 'desktop-only' === $vis ) ) {
								continue;
							}
							$has_drop   = $this->item_has_dropdown( $item );
							$acc_id     = 'bc-mm-acc-' . $slug . '-' . $idx;
							$label      = (string) ( $item['label'] ?? 'Menu Item' );
							$subtitle   = trim( (string) ( $item['subtitle'] ?? '' ) );
							$badge_html = $this->render_badge_html( $item );
							$url        = (string) ( $item['url'] ?? '#' );
							?>
							<div class="bc-mm__acc-item">
								<?php if ( $has_drop ) : ?>
									<button
										type="button"
										class="bc-mm__acc-trigger"
										aria-expanded="false"
										aria-controls="<?php echo esc_attr( $acc_id ); ?>"
									>
										<span class="bc-mm__label-wrap">
											<span><?php echo esc_html( $label ); ?><?php echo $badge_html; ?></span>
											<?php if ( '' !== $subtitle ) : ?>
												<span class="bc-mm__subtext"><?php echo esc_html( $subtitle ); ?></span>
											<?php endif; ?>
										</span>
										<span class="bc-mm__acc-chevron" aria-hidden="true">+</span>
									</button>
									<div id="<?php echo esc_attr( $acc_id ); ?>" class="bc-mm__acc-panel" hidden>
										<?php echo $this->render_mobile_item_content( $item ); ?>
									</div>
								<?php else : ?>
									<a class="bc-mm__acc-link" href="<?php echo esc_url( $url ); ?>">
										<span class="bc-mm__label-wrap">
											<span><?php echo esc_html( $label ); ?><?php echo $badge_html; ?></span>
											<?php if ( '' !== $subtitle ) : ?>
												<span class="bc-mm__subtext"><?php echo esc_html( $subtitle ); ?></span>
											<?php endif; ?>
										</span>
									</a>
								<?php endif; ?>
							</div>
						<?php endforeach; ?>
					</div>

					<?php if ( ! empty( $mobile['footerCtaLabel'] ) ) : ?>
						<div class="bc-mm__drawer-foot">
							<a class="bc-mm__btn bc-mm__btn--primary bc-mm__btn--block" href="<?php echo esc_url( (string) ( $mobile['footerCtaUrl'] ?? '#' ) ); ?>">
								<?php echo esc_html( (string) $mobile['footerCtaLabel'] ); ?>
							</a>
						</div>
					<?php endif; ?>
				</aside>
			<?php endif; ?>
		</nav>
		<?php
		return (string) ob_get_clean();
	}

	private function render_dropdown_panel( array $item, string $panel_id ): string {
		$layout      = (string) ( $item['layout'] ?? 'multi-column' );
		$panel_width = $this->safe_dim( (string) ( $item['panelWidth'] ?? '' ), '' );
		$panel_bg    = is_array( $item['panelBackground'] ?? null ) ? $item['panelBackground'] : array();
		$bg_url      = trim( (string) ( $panel_bg['imageUrl'] ?? '' ) );
		$scrim_color = $this->safe_color( (string) ( $panel_bg['scrimColor'] ?? '#ffffff' ), '#ffffff' );
		$scrim_raw   = isset( $panel_bg['scrimOpacity'] ) ? (float) $panel_bg['scrimOpacity'] : 0.85;
		$scrim_op    = max( 0.0, min( 1.0, $scrim_raw > 1 ? $scrim_raw / 100 : $scrim_raw ) );

		$style = '';
		if ( 'compact-flyout' === $layout ) {
			$style = 'width:' . ( '' !== $panel_width ? $panel_width : '300px' ) . ';';
		} elseif ( '' !== $panel_width ) {
			$style = 'width:min(' . $panel_width . ', 94vw);';
		}
		if ( '' !== $bg_url ) {
			$style .= 'background-image:url(' . esc_url( $bg_url ) . ');background-size:cover;background-position:center;';
		}

		ob_start();
		?>
		<div
			id="<?php echo esc_attr( $panel_id ); ?>"
			class="bc-mm__panel bc-mm__panel--<?php echo esc_attr( $layout ); ?><?php echo '' !== $bg_url ? ' bc-mm__panel--has-bg' : ''; ?>"
			role="region"
			aria-label="<?php echo esc_attr( (string) ( $item['label'] ?? 'Submenu' ) ); ?>"
			<?php if ( '' !== $style ) : ?>style="<?php echo esc_attr( $style ); ?>"<?php endif; ?>
		>
			<?php if ( '' !== $bg_url ) : ?>
				<span class="bc-mm__panel-scrim" aria-hidden="true" style="background:<?php echo esc_attr( $scrim_color ); ?>;opacity:<?php echo esc_attr( (string) $scrim_op ); ?>;"></span>
			<?php endif; ?>
			<div class="bc-mm__panel-inner">
				<?php if ( 'sidebar-tabs' === $layout ) : ?>
					<?php $tabs = is_array( $item['tabs'] ?? null ) ? array_values( $item['tabs'] ) : array(); ?>
					<div class="bc-mm__tabs" data-bc-mm-tabs="true">
						<div class="bc-mm__tablist" role="tablist">
							<?php foreach ( $tabs as $t_idx => $tab ) : ?>
								<?php
								if ( ! is_array( $tab ) ) {
									continue;
								}
								$tab_icon = $this->resolve_icon_svg( (string) ( $tab['iconId'] ?? '' ) );
								$tp_id    = $panel_id . '-tp-' . $t_idx;
								?>
								<button
									type="button"
									role="tab"
									class="bc-mm__tab"
									aria-selected="<?php echo 0 === $t_idx ? 'true' : 'false'; ?>"
									aria-controls="<?php echo esc_attr( $tp_id ); ?>"
									data-tab-index="<?php echo esc_attr( (string) $t_idx ); ?>"
								>
									<?php if ( '' !== $tab_icon ) : ?>
										<span class="bc-mm__icon" aria-hidden="true"><?php echo $tab_icon; ?></span>
									<?php endif; ?>
									<span>
										<strong><?php echo esc_html( (string) ( $tab['label'] ?? 'Tab' ) ); ?></strong>
										<?php if ( ! empty( $tab['description'] ) ) : ?>
											<small><?php echo esc_html( (string) $tab['description'] ); ?></small>
										<?php endif; ?>
									</span>
								</button>
							<?php endforeach; ?>
						</div>
						<div class="bc-mm__tabpanels">
							<?php foreach ( $tabs as $t_idx => $tab ) : ?>
								<?php
								if ( ! is_array( $tab ) ) {
									continue;
								}
								$tp_id = $panel_id . '-tp-' . $t_idx;
								?>
								<div
									id="<?php echo esc_attr( $tp_id ); ?>"
									class="bc-mm__tabpanel"
									role="tabpanel"
									<?php if ( 0 !== $t_idx ) : ?>hidden<?php endif; ?>
								>
									<?php echo $this->render_columns_grid( is_array( $tab['columns'] ?? null ) ? $tab['columns'] : array() ); ?>
								</div>
							<?php endforeach; ?>
						</div>
					</div>
				<?php elseif ( 'featured-split' === $layout ) : ?>
					<?php $fc = is_array( $item['featuredCard'] ?? null ) ? $item['featuredCard'] : array(); ?>
					<div class="bc-mm__split">
						<div class="bc-mm__split-main">
							<?php echo $this->render_columns_grid( is_array( $item['columns'] ?? null ) ? $item['columns'] : array() ); ?>
						</div>
						<?php if ( ! empty( $fc['enabled'] ) ) : ?>
							<div class="bc-mm__featured">
								<?php if ( ! empty( $fc['imageUrl'] ) ) : ?>
									<img class="bc-mm__featured-img" src="<?php echo esc_url( (string) $fc['imageUrl'] ); ?>" alt="<?php echo esc_attr( (string) ( $fc['title'] ?? '' ) ); ?>" loading="lazy" />
								<?php endif; ?>
								<?php if ( ! empty( $fc['eyebrow'] ) ) : ?>
									<div class="bc-mm__eyebrow"><?php echo esc_html( (string) $fc['eyebrow'] ); ?></div>
								<?php endif; ?>
								<?php if ( ! empty( $fc['title'] ) ) : ?>
									<div class="bc-mm__featured-title"><?php echo esc_html( (string) $fc['title'] ); ?></div>
								<?php endif; ?>
								<?php if ( ! empty( $fc['description'] ) ) : ?>
									<p class="bc-mm__featured-desc"><?php echo esc_html( (string) $fc['description'] ); ?></p>
								<?php endif; ?>
								<?php if ( ! empty( $fc['ctaLabel'] ) ) : ?>
									<a class="bc-mm__btn bc-mm__btn--primary" href="<?php echo esc_url( (string) ( $fc['ctaUrl'] ?? '#' ) ); ?>">
										<?php echo esc_html( (string) $fc['ctaLabel'] ); ?>
									</a>
								<?php endif; ?>
							</div>
						<?php endif; ?>
					</div>
				<?php else : ?>
					<?php echo $this->render_columns_grid( is_array( $item['columns'] ?? null ) ? $item['columns'] : array() ); ?>
				<?php endif; ?>
			</div>
		</div>
		<?php
		return (string) ob_get_clean();
	}

	private function render_columns_grid( array $columns ): string {
		if ( empty( $columns ) ) {
			return '';
		}
		$html = '<div class="bc-mm__grid">';
		foreach ( $columns as $col ) {
			if ( ! is_array( $col ) ) {
				continue;
			}
			$span    = max( 1, min( 12, (int) ( $col['span'] ?? 12 ) ) );
			$bg      = in_array( $col['background'] ?? '', array( 'transparent', 'subtle', 'accent' ), true ) ? (string) $col['background'] : 'transparent';
			$widgets = is_array( $col['widgets'] ?? null ) ? $col['widgets'] : array();
			$html   .= '<div class="bc-mm__col bc-mm__span-' . $span . ' bc-mm__col-bg-' . esc_attr( $bg ) . '">';
			foreach ( $widgets as $w ) {
				if ( is_array( $w ) ) {
					$html .= $this->render_widget( $w );
				}
			}
			$html .= '</div>';
		}
		$html .= '</div>';
		return $html;
	}

	private function render_mobile_item_content( array $item ): string {
		$layout = (string) ( $item['layout'] ?? 'multi-column' );
		$html   = '';
		if ( 'sidebar-tabs' === $layout ) {
			foreach ( (array) ( $item['tabs'] ?? array() ) as $tab ) {
				if ( ! is_array( $tab ) ) {
					continue;
				}
				$html .= '<div class="bc-mm__acc-group">';
				$html .= '<div class="bc-mm__acc-heading">' . esc_html( (string) ( $tab['label'] ?? '' ) ) . '</div>';
				foreach ( (array) ( $tab['columns'] ?? array() ) as $col ) {
					foreach ( (array) ( $col['widgets'] ?? array() ) as $w ) {
						if ( is_array( $w ) && ( $w['visibility'] ?? 'all' ) !== 'desktop' && ( $w['visibility'] ?? 'all' ) !== 'desktop-only' ) {
							$html .= $this->render_widget( $w );
						}
					}
				}
				$html .= '</div>';
			}
			return $html;
		}
		foreach ( (array) ( $item['columns'] ?? array() ) as $col ) {
			foreach ( (array) ( $col['widgets'] ?? array() ) as $w ) {
				if ( is_array( $w ) && ( $w['visibility'] ?? 'all' ) !== 'desktop' && ( $w['visibility'] ?? 'all' ) !== 'desktop-only' ) {
					$html .= $this->render_widget( $w );
				}
			}
		}
		$fc = is_array( $item['featuredCard'] ?? null ) ? $item['featuredCard'] : array();
		if ( 'featured-split' === $layout && ! empty( $fc['enabled'] ) && ! empty( $fc['title'] ) ) {
			$html .= '<div class="bc-mm__featured bc-mm__featured--mobile">';
			$html .= '<div class="bc-mm__featured-title">' . esc_html( (string) $fc['title'] ) . '</div>';
			if ( ! empty( $fc['ctaLabel'] ) ) {
				$html .= '<a class="bc-mm__btn bc-mm__btn--primary bc-mm__btn--block" href="' . esc_url( (string) ( $fc['ctaUrl'] ?? '#' ) ) . '">' . esc_html( (string) $fc['ctaLabel'] ) . '</a>';
			}
			$html .= '</div>';
		}
		return $html;
	}

	private function render_wc_cart_markup( array $w ): string {
		if ( ! $this->is_wc_active() ) {
			return '';
		}
		$cart_url      = function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/cart/' );
		$count         = (int) WC()->cart->get_cart_contents_count();
		$show_subtotal = ! isset( $w['showSubtotal'] ) || ! empty( $w['showSubtotal'] );
		$empty_label   = (string) ( $w['emptyLabel'] ?? 'Cart (0)' );
		$text          = $count > 0
			? sprintf( '%d %s', $count, 1 === $count ? 'item' : 'items' ) . ( $show_subtotal ? ' · ' . wp_strip_all_tags( (string) WC()->cart->get_cart_subtotal() ) : '' )
			: $empty_label;

		return '<a class="bc-mm__wc-cart" href="' . esc_url( (string) $cart_url ) . '">'
			. '<span class="bc-mm__wc-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></span>'
			. '<span class="bc-mm__wc-count">' . esc_html( $text ) . '</span>'
			. '</a>';
	}

	private function render_dynamic_posts_widget( array $w, string $vis_class ): string {
		$source   = (string) ( $w['dynamicSource'] ?? 'posts' );
		$count    = max( 1, min( 12, (int) ( $w['itemCount'] ?? 3 ) ) );
		$cols     = max( 1, min( 4, (int) ( $w['gridColumns'] ?? 1 ) ) );
		$heading  = trim( (string) ( $w['label'] ?? '' ) );
		$show_img = ! empty( $w['showThumb'] );
		$show_exc = ! empty( $w['showExcerpt'] );

		$html = '<div class="bc-mm__w-dynamic ' . esc_attr( $vis_class ) . '">';
		if ( '' !== $heading ) {
			$html .= '<div class="bc-mm__w-heading">' . esc_html( $heading ) . '</div>';
		}

		if ( 'categories' === $source ) {
			$terms = get_terms(
				array(
					'taxonomy'   => 'category',
					'hide_empty' => true,
					'number'     => $count,
				)
			);
			if ( is_wp_error( $terms ) || empty( $terms ) ) {
				return '';
			}
			$html .= '<div class="bc-mm__dyn-grid bc-mm__dyn-grid--' . $cols . '">';
			foreach ( $terms as $term ) {
				$tlink = get_term_link( $term );
				if ( is_wp_error( $tlink ) ) {
					continue;
				}
				$html .= '<a class="bc-mm__dyn-card" href="' . esc_url( (string) $tlink ) . '">'
					. '<span class="bc-mm__w-title">' . esc_html( (string) $term->name ) . '</span>'
					. '<span class="bc-mm__w-desc">' . esc_html( sprintf( '%d posts', (int) $term->count ) ) . '</span>'
					. '</a>';
			}
			$html .= '</div></div>';
			return $html;
		}

		$post_type = sanitize_key( (string) ( $w['postType'] ?? 'post' ) );
		if ( '' === $post_type ) {
			$post_type = 'post';
		}
		$q_args = array(
			'post_type'           => $post_type,
			'post_status'         => 'publish',
			'posts_per_page'      => $count,
			'no_found_rows'       => true,
			'ignore_sticky_posts' => true,
		);
		$cat_slug = sanitize_title( (string) ( $w['categorySlug'] ?? '' ) );
		if ( '' !== $cat_slug && 'post' === $post_type ) {
			$q_args['category_name'] = $cat_slug;
		}

		$query = new \\WP_Query( $q_args );
		if ( ! $query->have_posts() ) {
			return '';
		}
		$html .= '<div class="bc-mm__dyn-grid bc-mm__dyn-grid--' . $cols . '">';
		while ( $query->have_posts() ) {
			$query->the_post();
			$thumb = $show_img ? (string) get_the_post_thumbnail_url( get_the_ID(), 'thumbnail' ) : '';
			$html .= '<a class="bc-mm__dyn-card" href="' . esc_url( (string) get_permalink() ) . '">';
			if ( '' !== $thumb ) {
				$html .= '<img class="bc-mm__dyn-thumb" src="' . esc_url( $thumb ) . '" alt="' . esc_attr( (string) get_the_title() ) . '" loading="lazy" />';
			}
			$html .= '<span class="bc-mm__w-body">';
			$html .= '<span class="bc-mm__w-title">' . esc_html( (string) get_the_title() ) . '</span>';
			if ( $show_exc ) {
				$html .= '<span class="bc-mm__w-desc">' . esc_html( wp_trim_words( (string) get_the_excerpt(), 12 ) ) . '</span>';
			}
			$html .= '</span></a>';
		}
		wp_reset_postdata();
		$html .= '</div></div>';
		return $html;
	}

	private function render_widget( array $w ): string {
		$type      = (string) ( $w['type'] ?? 'link' );
		$vis_class = $this->safe_visibility_class( (string) ( $w['visibility'] ?? 'all' ) );
		$label     = (string) ( $w['label'] ?? '' );
		$desc      = (string) ( $w['description'] ?? '' );
		$url       = (string) ( $w['url'] ?? '#' );
		$icon_svg  = $this->resolve_icon_svg( (string) ( $w['iconId'] ?? '' ) );
		$target    = ( (string) ( $w['target'] ?? '_self' ) === '_blank' ) ? ' target="_blank" rel="noopener noreferrer"' : '';

		if ( 'divider' === $type ) {
			return '<hr class="bc-mm__w-divider ' . esc_attr( $vis_class ) . '" />';
		}
		if ( 'heading' === $type ) {
			return '<div class="bc-mm__w-heading ' . esc_attr( $vis_class ) . '">' . esc_html( $label ) . '</div>';
		}
		if ( 'search' === $type ) {
			$ph   = (string) ( $w['placeholder'] ?? 'Search…' );
			$btn  = '' !== (string) ( $w['ctaLabel'] ?? '' ) ? (string) $w['ctaLabel'] : 'Search';
			$live = ! isset( $w['showLiveResults'] ) || ! empty( $w['showLiveResults'] );
			return '<div class="bc-mm__w-search ' . esc_attr( $vis_class ) . '" data-bc-mm-search="' . ( $live ? 'live' : 'basic' ) . '">'
				. '<form class="bc-mm__search-form" role="search" method="get" action="' . esc_url( home_url( '/' ) ) . '">'
				. '<input type="search" class="bc-mm__search-input" name="s" placeholder="' . esc_attr( $ph ) . '" aria-label="' . esc_attr( '' !== $label ? $label : $ph ) . '" autocomplete="off" />'
				. '<button type="submit" class="bc-mm__search-submit">' . esc_html( $btn ) . '</button>'
				. '</form>'
				. ( $live ? '<div class="bc-mm__search-results" role="region" aria-live="polite" hidden></div>' : '' )
				. '</div>';
		}
		if ( 'shortcode' === $type ) {
			$sc = trim( (string) ( $w['shortcode'] ?? '' ) );
			if ( '' === $sc ) {
				return '';
			}
			return '<div class="bc-mm__w-shortcode ' . esc_attr( $vis_class ) . '">' . do_shortcode( $sc ) . '</div>';
		}
		if ( 'dynamic-posts' === $type ) {
			return $this->render_dynamic_posts_widget( $w, $vis_class );
		}
		if ( 'wc-cart' === $type ) {
			$cart_html = $this->render_wc_cart_markup( $w );
			if ( '' === $cart_html ) {
				return '';
			}
			return '<div class="bc-mm__w-wc ' . esc_attr( $vis_class ) . '">' . $cart_html . '</div>';
		}
		if ( 'image' === $type ) {
			$img = (string) ( $w['imageUrl'] ?? '' );
			if ( '' === $img ) {
				return '';
			}
			$img_tag = '<img src="' . esc_url( $img ) . '" alt="' . esc_attr( (string) ( $w['altText'] ?? $label ) ) . '" loading="lazy" />';
			$caption = '' !== $label ? '<span>' . esc_html( $label ) . '</span>' : '';
			return '<a class="bc-mm__w-image ' . esc_attr( $vis_class ) . '" href="' . esc_url( $url ) . '"' . $target . '>' . $img_tag . $caption . '</a>';
		}
		if ( 'cta' === $type ) {
			$variant = in_array( $w['ctaVariant'] ?? '', array( 'primary', 'secondary', 'ghost' ), true ) ? (string) $w['ctaVariant'] : 'primary';
			$btn_txt = '' !== (string) ( $w['ctaLabel'] ?? '' ) ? (string) $w['ctaLabel'] : $label;
			return '<div class="bc-mm__w-cta ' . esc_attr( $vis_class ) . '">'
				. ( '' !== $label ? '<div class="bc-mm__w-cta-title">' . esc_html( $label ) . '</div>' : '' )
				. ( '' !== $desc ? '<p class="bc-mm__w-desc">' . esc_html( $desc ) . '</p>' : '' )
				. '<a class="bc-mm__btn bc-mm__btn--' . esc_attr( $variant ) . '" href="' . esc_url( $url ) . '"' . $target . '>' . esc_html( $btn_txt ) . '</a>'
				. '</div>';
		}
		if ( 'card' === $type ) {
			return '<a class="bc-mm__w-card ' . esc_attr( $vis_class ) . '" href="' . esc_url( $url ) . '"' . $target . '>'
				. ( '' !== $icon_svg ? '<span class="bc-mm__w-icon" aria-hidden="true">' . $icon_svg . '</span>' : '' )
				. '<span class="bc-mm__w-body">'
				. '<span class="bc-mm__w-title">' . esc_html( $label ) . '</span>'
				. ( '' !== $desc ? '<span class="bc-mm__w-desc">' . esc_html( $desc ) . '</span>' : '' )
				. ( ! empty( $w['ctaLabel'] ) ? '<span class="bc-mm__eyebrow" style="margin-top:4px;">' . esc_html( (string) $w['ctaLabel'] ) . ' &rarr;</span>' : '' )
				. '</span></a>';
		}
		if ( 'icon' === $type ) {
			return '<a class="bc-mm__w-iconrow ' . esc_attr( $vis_class ) . '" href="' . esc_url( $url ) . '"' . $target . '>'
				. ( '' !== $icon_svg ? '<span class="bc-mm__w-icon bc-mm__w-icon--boxed" aria-hidden="true">' . $icon_svg . '</span>' : '' )
				. '<span class="bc-mm__w-body">'
				. '<span class="bc-mm__w-title">' . esc_html( $label ) . '</span>'
				. ( '' !== $desc ? '<span class="bc-mm__w-desc">' . esc_html( $desc ) . '</span>' : '' )
				. '</span></a>';
		}

		return '<a class="bc-mm__w-link ' . esc_attr( $vis_class ) . '" href="' . esc_url( $url ) . '"' . $target . '>'
			. ( '' !== $icon_svg ? '<span class="bc-mm__w-icon" aria-hidden="true">' . $icon_svg . '</span>' : '' )
			. '<span class="bc-mm__w-body">'
			. '<span class="bc-mm__w-title">' . esc_html( $label ) . '</span>'
			. ( '' !== $desc ? '<span class="bc-mm__w-desc">' . esc_html( $desc ) . '</span>' : '' )
			. '</span></a>';
	}
}
`;
}

/**
 * Generates assets/css/blockcraft-megamenu.css:
 * - Covers all 6 display modes, sticky/transparent solidification, dual logo swaps,
 *   icon rail expansion, fullscreen overlay, desktop push drawer, dropdown background scrim,
 *   badges, second-row subtitles, and all 12 widgets.
 * - Respects prefers-reduced-motion and >=44px mobile touch targets.
 */
export function generateMegaMenuCss(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Responsive Mega Menu Stylesheet
 * Loaded strictly on demand when a mega menu actually renders.
 */
.bc-mm {
  position: relative;
  font-family: inherit;
  font-size: var(--bc-mm-font-size, 14px);
  color: var(--bc-mm-bar-text, #0f172a);
  z-index: 40;
}

.bc-mm *,
.bc-mm *::before,
.bc-mm *::after {
  box-sizing: border-box;
}

.bc-mm__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: var(--bc-mm-bar-height, 64px);
  padding: 0 16px;
  background: var(--bc-mm-bar-bg, #ffffff);
  border-bottom: 1px solid var(--bc-mm-bar-border, #e2e8f0);
  transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
}

/* Sticky & transparent header states */
.bc-mm--sticky {
  position: sticky;
  top: 0;
  z-index: 90;
}

body.admin-bar .bc-mm--sticky {
  top: 32px;
}

@media (max-width: 782px) {
  body.admin-bar .bc-mm--sticky {
    top: 46px;
  }
}

.bc-mm--transparent .bc-mm__bar {
  background: transparent;
  border-bottom-color: transparent;
}

.bc-mm--transparent.is-scrolled .bc-mm__bar,
.bc-mm--sticky.is-scrolled .bc-mm__bar {
  background: var(--bc-mm-sticky-bg, var(--bc-mm-bar-bg, #ffffff));
  border-bottom-color: var(--bc-mm-bar-border, #e2e8f0);
  box-shadow: 0 8px 24px -14px rgba(15, 23, 42, 0.22);
}

/* Dual logos */
.bc-mm__brand {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  flex-shrink: 0;
}

.bc-mm__logo-img {
  display: block;
  max-height: var(--bc-mm-logo-max-h, 36px);
  width: auto;
  object-fit: contain;
}

.bc-mm__logo-img--alt {
  display: none;
}

.bc-mm.is-scrolled .bc-mm__logo-img--default {
  display: none;
}

.bc-mm.is-scrolled .bc-mm__logo-img--alt {
  display: block;
}

.bc-mm__list {
  display: flex;
  align-items: center;
  gap: 4px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.bc-mm__item {
  position: relative;
}

.bc-mm-align-full .bc-mm__item {
  position: static;
}

.bc-mm__trigger,
.bc-mm__link {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 8px 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--bc-mm-bar-text, #0f172a);
  font: inherit;
  font-weight: 500;
  line-height: 1.25;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, color 140ms ease;
}

.bc-mm__trigger:hover,
.bc-mm__link:hover,
.bc-mm__item[data-open="true"] > .bc-mm__trigger,
.bc-mm__link.is-active {
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
  color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__label-wrap {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  line-height: 1.2;
}

.bc-mm__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.bc-mm__subtext {
  font-size: 11px;
  font-weight: 400;
  color: var(--bc-mm-muted, #64748b);
  margin-top: 2px;
}

.bc-mm__trigger:focus-visible,
.bc-mm__link:focus-visible,
.bc-mm__mobile-toggle:focus-visible,
.bc-mm__drawer-close:focus-visible,
.bc-mm__acc-trigger:focus-visible,
.bc-mm__search-input:focus-visible,
.bc-mm__search-submit:focus-visible {
  outline: 2px solid var(--bc-mm-accent, #2563eb);
  outline-offset: 2px;
}

.bc-mm__icon,
.bc-mm__w-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__icon svg,
.bc-mm__w-icon svg {
  width: 100%;
  height: 100%;
}

.bc-mm__w-icon--boxed {
  width: 34px;
  height: 34px;
  padding: 7px;
  border-radius: 8px;
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
}

.bc-mm__chevron {
  font-size: 10px;
  opacity: 0.7;
  transition: transform 160ms ease;
}

.bc-mm__item[data-open="true"] > .bc-mm__trigger .bc-mm__chevron {
  transform: rotate(180deg);
}

.bc-mm__badge {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  line-height: 1.4;
}

/* Vertical Static Sidebar & Compact Icon Rail (Superfly) */
.bc-mm--mode-vertical-sidebar .bc-mm__bar,
.bc-mm--mode-icon-rail .bc-mm__bar {
  position: fixed;
  top: 0;
  bottom: 0;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  width: 248px;
  padding: 20px 12px;
  border-bottom: 0;
  overflow-y: auto;
  overflow-x: visible;
  z-index: 80;
}

body.admin-bar .bc-mm--mode-vertical-sidebar .bc-mm__bar,
body.admin-bar .bc-mm--mode-icon-rail .bc-mm__bar {
  top: 32px;
}

.bc-mm--mode-vertical-sidebar.bc-mm--side-left .bc-mm__bar,
.bc-mm--mode-icon-rail.bc-mm--side-left .bc-mm__bar {
  left: 0;
  border-right: 1px solid var(--bc-mm-bar-border, #e2e8f0);
}

.bc-mm--mode-vertical-sidebar.bc-mm--side-right .bc-mm__bar,
.bc-mm--mode-icon-rail.bc-mm--side-right .bc-mm__bar {
  right: 0;
  border-left: 1px solid var(--bc-mm-bar-border, #e2e8f0);
}

.bc-mm--mode-vertical-sidebar .bc-mm__list,
.bc-mm--mode-icon-rail .bc-mm__list {
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  margin-top: 12px;
}

.bc-mm--mode-vertical-sidebar .bc-mm__trigger,
.bc-mm--mode-vertical-sidebar .bc-mm__link,
.bc-mm--mode-icon-rail .bc-mm__trigger,
.bc-mm--mode-icon-rail .bc-mm__link {
  width: 100%;
  justify-content: flex-start;
}

.bc-mm--mode-vertical-sidebar .bc-mm__panel,
.bc-mm--mode-icon-rail .bc-mm__panel {
  top: 0;
  left: calc(100% + 10px);
  margin-top: 0;
  width: min(var(--bc-mm-panel-max, 760px), calc(100vw - 290px));
}

.bc-mm--mode-vertical-sidebar.bc-mm--side-right .bc-mm__panel,
.bc-mm--mode-icon-rail.bc-mm--side-right .bc-mm__panel {
  left: auto;
  right: calc(100% + 10px);
}

.bc-mm--mode-icon-rail .bc-mm__bar {
  width: var(--bc-mm-rail-width, 68px);
  transition: width 200ms ease;
}

.bc-mm--mode-icon-rail .bc-mm__label-wrap,
.bc-mm--mode-icon-rail .bc-mm__chevron {
  opacity: 0;
  width: 0;
  overflow: hidden;
  transition: opacity 150ms ease;
}

.bc-mm--mode-icon-rail:hover .bc-mm__bar,
.bc-mm--mode-icon-rail:focus-within .bc-mm__bar {
  width: 248px;
}

.bc-mm--mode-icon-rail:hover .bc-mm__label-wrap,
.bc-mm--mode-icon-rail:focus-within .bc-mm__label-wrap,
.bc-mm--mode-icon-rail:hover .bc-mm__chevron,
.bc-mm--mode-icon-rail:focus-within .bc-mm__chevron {
  opacity: 1;
  width: auto;
}

/* Fullscreen Overlay Menu */
.bc-mm__desktop-trigger {
  display: inline-flex !important;
}

.bc-mm__fullscreen {
  position: fixed;
  inset: 0;
  height: 100vh;
  height: 100dvh;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  background: var(--bc-mm-panel-bg, #0f172a);
  color: var(--bc-mm-bar-text, #f8fafc);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  opacity: 0;
  visibility: hidden;
  transition: opacity 220ms ease, visibility 220ms ease;
}

.bc-mm__fullscreen[data-open="true"] {
  opacity: 1;
  visibility: visible;
}

.bc-mm__fullscreen-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px clamp(20px, 5vw, 64px);
  border-bottom: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__fullscreen-body {
  width: min(920px, 100%);
  margin: auto;
  padding: 32px clamp(20px, 5vw, 64px);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bc-mm__fs-item {
  border-bottom: 1px solid rgba(148, 163, 184, 0.2);
}

.bc-mm__fs-link {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 18px 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: clamp(22px, 3.4vw, 38px);
  font-weight: 700;
  letter-spacing: -0.02em;
  text-decoration: none;
  text-align: left;
  cursor: pointer;
}

.bc-mm__fs-link:hover {
  color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__fs-subtext {
  display: block;
  font-size: 13px;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--bc-mm-muted, #94a3b8);
  margin-top: 4px;
}

.bc-mm__fs-panel {
  padding: 0 0 24px;
}

/* Desktop Push Drawer helper */
body.bc-mm-pushed-right {
  overflow-x: hidden;
  transition: transform 220ms ease;
  transform: translateX(-340px);
}

body.bc-mm-pushed-left {
  overflow-x: hidden;
  transition: transform 220ms ease;
  transform: translateX(340px);
}

/* Dropdown panel */
.bc-mm__panel {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 60;
  width: min(var(--bc-mm-panel-max, 1120px), 94vw);
  margin-top: 8px;
  background: var(--bc-mm-panel-bg, #ffffff);
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  border-radius: var(--bc-mm-panel-radius, 12px);
  box-shadow: var(--bc-mm-panel-shadow);
  overflow: hidden;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(6px);
  transition: opacity 180ms ease, transform 180ms ease, visibility 180ms ease;
}

.bc-mm__panel--has-bg {
  position: absolute;
}

.bc-mm__panel-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.bc-mm-anim-none .bc-mm__panel {
  transition: none;
  transform: none;
}

.bc-mm-anim-fade .bc-mm__panel {
  transform: none;
}

.bc-mm-align-center .bc-mm__panel {
  left: 50%;
  transform: translate(-50%, 6px);
}

.bc-mm-align-center .bc-mm__item[data-open="true"] > .bc-mm__panel {
  transform: translate(-50%, 0);
}

.bc-mm-align-full .bc-mm__panel {
  left: 0;
  right: 0;
  width: 100%;
}

.bc-mm__panel--compact-flyout {
  width: min(280px, calc(100vw - 24px));
}

.bc-mm__item[data-open="true"] > .bc-mm__panel,
.bc-mm-overlay-root[data-open="true"] .bc-mm__panel {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0);
}

.bc-mm__panel-inner {
  position: relative;
  z-index: 1;
  padding: 20px;
}

/* 12-column grid */
.bc-mm__grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--bc-mm-gap, 24px);
}

.bc-mm__span-1  { grid-column: span 1; }
.bc-mm__span-2  { grid-column: span 2; }
.bc-mm__span-3  { grid-column: span 3; }
.bc-mm__span-4  { grid-column: span 4; }
.bc-mm__span-5  { grid-column: span 5; }
.bc-mm__span-6  { grid-column: span 6; }
.bc-mm__span-7  { grid-column: span 7; }
.bc-mm__span-8  { grid-column: span 8; }
.bc-mm__span-9  { grid-column: span 9; }
.bc-mm__span-10 { grid-column: span 10; }
.bc-mm__span-11 { grid-column: span 11; }
.bc-mm__span-12 { grid-column: span 12; }

.bc-mm__col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  border-radius: 8px;
}

.bc-mm__col-bg-subtle {
  padding: 14px;
  background: rgba(148, 163, 184, 0.08);
}

.bc-mm__col-bg-accent {
  padding: 14px;
  background: color-mix(in srgb, var(--bc-mm-accent, #2563eb) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--bc-mm-accent, #2563eb) 22%, transparent);
}

/* Sidebar Tabs layout */
.bc-mm__tabs {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 20px;
}

.bc-mm__tablist {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 14px;
  border-right: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__tab {
  appearance: none;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--bc-mm-bar-text, #0f172a);
  text-align: left;
  cursor: pointer;
  font: inherit;
}

.bc-mm__tab strong {
  display: block;
  font-size: 13px;
  font-weight: 600;
}

.bc-mm__tab small {
  display: block;
  font-size: 11px;
  color: var(--bc-mm-muted, #64748b);
  margin-top: 2px;
}

.bc-mm__tab:hover,
.bc-mm__tab[aria-selected="true"] {
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
  color: var(--bc-mm-accent, #2563eb);
}

/* Featured Split layout */
.bc-mm__split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 24px;
}

.bc-mm__featured {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.08);
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__featured-img {
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 6px;
}

.bc-mm__eyebrow {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__featured-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--bc-mm-bar-text, #0f172a);
}

.bc-mm__featured-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--bc-mm-muted, #64748b);
}

/* Widgets */
.bc-mm__w-heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--bc-mm-muted, #64748b);
  padding: 4px 0 2px;
}

.bc-mm__w-link,
.bc-mm__w-card,
.bc-mm__w-iconrow,
.bc-mm__dyn-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: var(--bc-mm-link-py, 8px) 10px;
  border-radius: 7px;
  text-decoration: none;
  color: inherit;
  transition: background-color 140ms ease;
}

.bc-mm__w-link:hover,
.bc-mm__w-iconrow:hover,
.bc-mm__dyn-card:hover {
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
}

.bc-mm__w-card {
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  padding: 12px;
}

.bc-mm__w-card:hover {
  border-color: var(--bc-mm-accent, #2563eb);
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
}

.bc-mm__w-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.bc-mm__w-title {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--bc-mm-bar-text, #0f172a);
}

.bc-mm__w-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--bc-mm-muted, #64748b);
}

.bc-mm__w-divider {
  border: 0;
  border-top: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  margin: 6px 0;
}

.bc-mm__w-image {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-decoration: none;
  color: inherit;
  font-size: 12px;
  font-weight: 500;
}

.bc-mm__w-image img {
  width: 100%;
  height: auto;
  border-radius: 7px;
  display: block;
}

/* Search widget */
.bc-mm__search-form {
  display: flex;
  gap: 6px;
}

.bc-mm__search-input {
  flex: 1;
  min-width: 0;
  min-height: 38px;
  padding: 7px 10px;
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  border-radius: 7px;
  background: #ffffff;
  color: #0f172a;
  font: inherit;
  font-size: 13px;
}

.bc-mm__search-submit {
  min-height: 38px;
  padding: 7px 12px;
  border: 0;
  border-radius: 7px;
  background: var(--bc-mm-accent, #2563eb);
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.bc-mm__search-results {
  margin-top: 6px;
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  border-radius: 7px;
  background: #ffffff;
  overflow: hidden;
}

.bc-mm__search-result {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  color: #0f172a;
  font-size: 12px;
  text-decoration: none;
  border-bottom: 1px solid #f1f5f9;
}

.bc-mm__search-result:last-child {
  border-bottom: 0;
}

.bc-mm__search-result:hover {
  background: #f8fafc;
}

.bc-mm__search-type {
  font-size: 10px;
  text-transform: uppercase;
  color: #64748b;
}

/* Dynamic Posts Grid */
.bc-mm__dyn-grid {
  display: grid;
  gap: 8px;
  grid-template-columns: 1fr;
}

.bc-mm__dyn-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.bc-mm__dyn-grid--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.bc-mm__dyn-grid--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }

.bc-mm__dyn-thumb {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 6px;
  flex-shrink: 0;
}

/* WooCommerce Mini-Cart */
.bc-mm__wc-cart {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 8px 12px;
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
}

.bc-mm__wc-cart:hover {
  border-color: var(--bc-mm-accent, #2563eb);
  color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__wc-icon {
  display: inline-flex;
  width: 16px;
  height: 16px;
}

.bc-mm__w-cta {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bc-mm__w-cta-title {
  font-size: 14px;
  font-weight: 700;
}

.bc-mm__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 8px 14px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
  transition: opacity 140ms ease, background-color 140ms ease;
}

.bc-mm__btn--primary {
  background: var(--bc-mm-accent, #2563eb);
  color: #ffffff;
}

.bc-mm__btn--secondary {
  background: var(--bc-mm-hover, rgba(148, 163, 184, 0.14));
  color: var(--bc-mm-bar-text, #0f172a);
  border-color: var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__btn--ghost {
  background: transparent;
  color: var(--bc-mm-accent, #2563eb);
  border-color: var(--bc-mm-accent, #2563eb);
}

.bc-mm__btn--block {
  width: 100%;
  min-height: 44px;
}

/* Mobile toggle & slide-in drawer */
.bc-mm__mobile-toggle {
  appearance: none;
  display: none;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  min-width: 44px;
  padding: 8px 12px;
  border: 1px solid var(--bc-mm-bar-border, #e2e8f0);
  border-radius: 8px;
  background: var(--bc-mm-bar-bg, #ffffff);
  color: var(--bc-mm-bar-text, #0f172a);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.bc-mm__hamburger {
  display: inline-flex;
  flex-direction: column;
  gap: 4px;
  width: 18px;
}

.bc-mm__hamburger span {
  display: block;
  height: 2px;
  width: 100%;
  background: currentColor;
  border-radius: 2px;
}

.bc-mm__backdrop {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(15, 23, 42, 0.45);
}

.bc-mm__drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  width: min(var(--bc-mm-drawer-width, 340px), 88vw);
  background: var(--bc-mm-panel-bg, #ffffff);
  color: var(--bc-mm-bar-text, #0f172a);
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
  padding-top: env(safe-area-inset-top, 0);
  padding-bottom: env(safe-area-inset-bottom, 0);
  transition: transform 200ms ease;
}

.bc-mm__drawer--right {
  right: 0;
  transform: translateX(100%);
  padding-right: env(safe-area-inset-right, 0);
}

.bc-mm__drawer--left {
  left: 0;
  transform: translateX(-100%);
  padding-left: env(safe-area-inset-left, 0);
}

.bc-mm__drawer[data-open="true"] {
  transform: translateX(0);
}

.bc-mm__drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__drawer-title {
  font-size: 15px;
  font-weight: 700;
}

.bc-mm__drawer-close {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border: 1px solid var(--bc-mm-panel-border, #e2e8f0);
  border-radius: 8px;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  color: inherit;
  cursor: pointer;
}

.bc-mm__drawer-body {
  flex: 1;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 8px 16px 24px;
}

.bc-mm__acc-item {
  border-bottom: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm__acc-trigger,
.bc-mm__acc-link {
  appearance: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 48px;
  padding: 12px 4px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.bc-mm__acc-panel {
  padding: 4px 0 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bc-mm__acc-heading {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--bc-mm-muted, #64748b);
  padding: 8px 4px 2px;
}

.bc-mm__drawer-foot {
  padding: 14px 16px;
  border-top: 1px solid var(--bc-mm-panel-border, #e2e8f0);
}

.bc-mm-scroll-locked {
  overflow: hidden;
}

.bc-mm-hide-desktop {
  display: none;
}

/* Dynamic custom-breakpoint state classes (managed by JS via data-bc-mm-breakpoint) */
.bc-mm--is-mobile .bc-mm-hide-mobile { display: none !important; }
.bc-mm--is-mobile .bc-mm-hide-desktop { display: inline-flex; }
.bc-mm--is-mobile .bc-mm__mobile-toggle { display: inline-flex; }
.bc-mm--is-mobile .bc-mm__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.bc-mm--is-mobile .bc-mm__col { grid-column: span 1 !important; }
.bc-mm--is-mobile .bc-mm__tabs { grid-template-columns: 1fr; }
.bc-mm--is-mobile .bc-mm__tablist { border-right: 0; border-bottom: 1px solid var(--bc-mm-panel-border, #e2e8f0); padding: 0 0 10px; }
.bc-mm--is-mobile .bc-mm__split { grid-template-columns: 1fr; }
.bc-mm--is-mobile .bc-mm__dyn-grid--3,
.bc-mm--is-mobile .bc-mm__dyn-grid--4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.bc-mm--is-mobile.bc-mm--mode-vertical-sidebar .bc-mm__bar,
.bc-mm--is-mobile.bc-mm--mode-icon-rail .bc-mm__bar {
  position: relative;
  top: 0 !important;
  width: 100%;
  height: auto;
  bottom: auto;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-right: 0;
  border-left: 0;
  border-bottom: 1px solid var(--bc-mm-bar-border, #e2e8f0);
}
.bc-mm--is-mobile .bc-mm__logo-img--default { display: none; }
.bc-mm--is-mobile .bc-mm__logo-img--alt { display: block; }

@media (max-width: 1024px) {
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm-hide-mobile { display: none !important; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm-hide-desktop { display: inline-flex; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__mobile-toggle { display: inline-flex; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__col { grid-column: span 1 !important; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__tabs { grid-template-columns: 1fr; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__tablist { border-right: 0; border-bottom: 1px solid var(--bc-mm-panel-border, #e2e8f0); padding: 0 0 10px; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__split { grid-template-columns: 1fr; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__dyn-grid--3,
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__dyn-grid--4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-mm__mode-reset,
  .bc-mm:not(.bc-mm--is-desktop).bc-mm--mode-vertical-sidebar .bc-mm__bar,
  .bc-mm:not(.bc-mm--is-desktop).bc-mm--mode-icon-rail .bc-mm__bar {
    position: relative;
    top: 0 !important;
    width: 100%;
    height: auto;
    bottom: auto;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    border-right: 0;
    border-left: 0;
    border-bottom: 1px solid var(--bc-mm-bar-border, #e2e8f0);
  }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__logo-img--default { display: none; }
  .bc-mm:not(.bc-mm--is-desktop) .bc-mm__logo-img--alt { display: block; }
  body.bc-mm-pushed-right,
  body.bc-mm-pushed-left { transform: none; }
}

@media (max-width: 768px) {
  .bc-mm__search-input { font-size: 16px; }
}

@media (max-width: 640px) {
  .bc-mm__grid,
  .bc-mm__dyn-grid--2,
  .bc-mm__dyn-grid--3,
  .bc-mm__dyn-grid--4 { grid-template-columns: 1fr; }
  .bc-mm__w-link,
  .bc-mm__w-card,
  .bc-mm__w-iconrow,
  .bc-mm__search-input,
  .bc-mm__search-submit { min-height: 44px; }
}

@media (max-height: 500px) and (orientation: landscape) {
  .bc-mm__bar { min-height: 48px; padding: 0 12px; }
  .bc-mm__fullscreen-head { padding: 10px 20px; }
  .bc-mm__fullscreen-body { padding: 14px 20px; }
  .bc-mm__fs-link { padding: 10px 0; font-size: clamp(18px, 3vw, 26px); }
}

@media (prefers-reduced-motion: reduce) {
  .bc-mm__panel,
  .bc-mm__drawer,
  .bc-mm__fullscreen,
  .bc-mm__chevron,
  .bc-mm__bar,
  body.bc-mm-pushed-right,
  body.bc-mm-pushed-left {
    transition: none !important;
  }
}
`;
}

/**
 * Generates assets/js/blockcraft-megamenu.js:
 * Vanilla accessible frontend runtime for desktop hover/click/ESC/Arrow keys,
 * Sidebar Tabs, sticky/transparent scroll solidification, fullscreen overlay,
 * desktop push drawer, one-page smooth scroll & scroll-spy, live AJAX search,
 * overlay trigger selector binding, mobile slide-in drawer with swipe-to-close,
 * body scroll lock, and expandable accordion submenus.
 */
export function generateMegaMenuJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Accessible Responsive Mega Menu Runtime
 */
(function () {
  'use strict';

  function closeAllItems(nav, except) {
    nav.querySelectorAll('.bc-mm__item[data-has-dropdown="true"]').forEach(function (li) {
      if (li === except) return;
      li.setAttribute('data-open', 'false');
      var btn = li.querySelector('.bc-mm__trigger');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  function initTabs(scope) {
    scope.querySelectorAll('[data-bc-mm-tabs="true"]').forEach(function (tabsRoot) {
      var triggers = Array.from(tabsRoot.querySelectorAll('[role="tab"]'));
      var panels = Array.from(tabsRoot.querySelectorAll('[role="tabpanel"]'));
      function activate(idx) {
        triggers.forEach(function (t, i) {
          t.setAttribute('aria-selected', i === idx ? 'true' : 'false');
        });
        panels.forEach(function (p, i) {
          p.hidden = i !== idx;
        });
      }
      var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      triggers.forEach(function (btn, idx) {
        btn.addEventListener('click', function () { activate(idx); });
        if (canHover) {
          btn.addEventListener('mouseenter', function () { activate(idx); });
        }
        btn.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            var next = (idx + 1) % triggers.length;
            activate(next);
            triggers[next].focus();
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            var prev = (idx - 1 + triggers.length) % triggers.length;
            activate(prev);
            triggers[prev].focus();
          }
        });
      });
    });
  }

  function initLiveSearch(scope) {
    var runtimeData = window.BlockCraftMegaMenuData || {};
    var searchUrl = runtimeData.searchUrl || '';
    if (!searchUrl) return;

    scope.querySelectorAll('[data-bc-mm-search="live"]').forEach(function (wrap) {
      var input = wrap.querySelector('.bc-mm__search-input');
      var resultsBox = wrap.querySelector('.bc-mm__search-results');
      if (!input || !resultsBox) return;

      var timer = null;
      var activeController = null;

      function clearResults() {
        while (resultsBox.firstChild) {
          resultsBox.removeChild(resultsBox.firstChild);
        }
        resultsBox.hidden = true;
      }

      input.addEventListener('input', function () {
        var q = (input.value || '').trim();
        if (timer) window.clearTimeout(timer);
        if (q.length < 2) {
          clearResults();
          return;
        }
        timer = window.setTimeout(function () {
          if (activeController && typeof activeController.abort === 'function') {
            activeController.abort();
          }
          if (typeof window.AbortController === 'function') {
            activeController = new window.AbortController();
          }
          var sep = searchUrl.indexOf('?') === -1 ? '?' : '&';
          var url = searchUrl + sep + 'q=' + encodeURIComponent(q);
          var fetchOpts = activeController ? { signal: activeController.signal } : {};
          window.fetch(url, fetchOpts)
            .then(function (res) { return res.ok ? res.json() : { results: [] }; })
            .then(function (payload) {
              while (resultsBox.firstChild) {
                resultsBox.removeChild(resultsBox.firstChild);
              }
              var list = Array.isArray(payload && payload.results) ? payload.results : [];
              if (!list.length) {
                var empty = document.createElement('div');
                empty.className = 'bc-mm__search-result';
                empty.textContent = 'No matching results found.';
                resultsBox.appendChild(empty);
              } else {
                list.forEach(function (item) {
                  var rawUrl = String(item.url || '#').trim();
                  var safeUrl = /^(https?:|\\/|#)/i.test(rawUrl) ? rawUrl : '#';
                  var link = document.createElement('a');
                  link.className = 'bc-mm__search-result';
                  link.href = safeUrl;
                  var titleSpan = document.createElement('span');
                  titleSpan.textContent = String(item.title || '');
                  var typeSpan = document.createElement('span');
                  typeSpan.className = 'bc-mm__search-type';
                  typeSpan.textContent = String(item.type || '');
                  link.appendChild(titleSpan);
                  link.appendChild(typeSpan);
                  resultsBox.appendChild(link);
                });
              }
              resultsBox.hidden = false;
            })
            .catch(function () {});
        }, 220);
      });

      document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) clearResults();
      });
    });
  }

  function initOnePageNav(nav) {
    var smooth = nav.getAttribute('data-bc-mm-smooth-scroll') === 'true';
    var spy = nav.getAttribute('data-bc-mm-scroll-spy') === 'true';
    if (!smooth && !spy) return;

    var links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    if (!links.length) return;

    if (smooth) {
      links.forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href') || '';
          if (id.length < 2) return;
          var target = document.getElementById(id.slice(1));
          if (!target) return;
          e.preventDefault();
          var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
          if (window.history && window.history.replaceState) {
            window.history.replaceState(null, '', id);
          }
        });
      });
    }

    if (spy && typeof window.IntersectionObserver === 'function') {
      var sectionMap = {};
      links.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        if (href.length > 1) {
          var el = document.getElementById(href.slice(1));
          if (el) sectionMap[el.id] = a;
        }
      });
      var ids = Object.keys(sectionMap);
      if (ids.length) {
        var obs = new window.IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && entry.target.id && sectionMap[entry.target.id]) {
              links.forEach(function (l) { l.classList.remove('is-active'); });
              sectionMap[entry.target.id].classList.add('is-active');
            }
          });
        }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
        ids.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) obs.observe(el);
        });
      }
    }
  }

  function initMenu(nav) {
    var triggerMode = nav.getAttribute('data-bc-mm-trigger') || 'hover';
    var closeOutside = nav.getAttribute('data-bc-mm-outside') !== 'false';
    var drawerPos = nav.getAttribute('data-bc-mm-drawer-pos') || 'right';
    var allowSwipe = nav.getAttribute('data-bc-mm-swipe') !== 'false';
    var accMode = nav.getAttribute('data-bc-mm-accordion') || 'single';
    var isSticky = nav.getAttribute('data-bc-mm-sticky') === 'true';
    var isTransparent = nav.getAttribute('data-bc-mm-transparent') === 'true';
    var stickyOffset = parseInt(nav.getAttribute('data-bc-mm-sticky-offset') || '48', 10) || 48;
    var isPush = nav.getAttribute('data-bc-mm-push') === 'true';

    var breakpointPx = Math.max(600, Math.min(1440, parseInt(nav.getAttribute('data-bc-mm-breakpoint') || '1024', 10) || 1024));
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    var syncBreakpoint = function () {
      var mobile = window.innerWidth <= breakpointPx;
      var wasMobile = nav.classList.contains('bc-mm--is-mobile');
      nav.classList.toggle('bc-mm--is-mobile', mobile);
      nav.classList.toggle('bc-mm--is-desktop', !mobile);
      if (mobile !== wasMobile) {
        closeAllItems(nav, null);
      }
    };
    var bpRaf = 0;
    var onResizeBp = function () {
      if (bpRaf) return;
      bpRaf = window.requestAnimationFrame(function () {
        bpRaf = 0;
        syncBreakpoint();
      });
    };
    syncBreakpoint();
    window.addEventListener('resize', onResizeBp, { passive: true });
    window.addEventListener('orientationchange', onResizeBp, { passive: true });

    // Sticky / transparent scroll state
    if (isSticky || isTransparent) {
      var scrollRaf = 0;
      var syncScroll = function () {
        if (window.scrollY >= stickyOffset) {
          nav.classList.add('is-scrolled');
        } else {
          nav.classList.remove('is-scrolled');
        }
      };
      var onScrollSticky = function () {
        if (scrollRaf) return;
        scrollRaf = window.requestAnimationFrame(function () {
          scrollRaf = 0;
          syncScroll();
        });
      };
      window.addEventListener('scroll', onScrollSticky, { passive: true });
      syncScroll();
    }

    var items = Array.from(nav.querySelectorAll('.bc-mm__item[data-has-dropdown="true"]'));
    items.forEach(function (li) {
      var btn = li.querySelector('.bc-mm__trigger');
      if (!btn) return;
      var hoverTimer = null;

      function setOpen(open) {
        if (open) closeAllItems(nav, li);
        li.setAttribute('data-open', open ? 'true' : 'false');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        setOpen(li.getAttribute('data-open') !== 'true');
      });

      if (triggerMode === 'hover' && canHover) {
        li.addEventListener('mouseenter', function () {
          if (hoverTimer) window.clearTimeout(hoverTimer);
          setOpen(true);
        });
        li.addEventListener('mouseleave', function () {
          hoverTimer = window.setTimeout(function () { setOpen(false); }, 140);
        });
      }

      li.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          setOpen(false);
          btn.focus();
        }
      });
    });

    if (closeOutside) {
      document.addEventListener('click', function (e) {
        if (!nav.contains(e.target)) closeAllItems(nav, null);
      });
    }

    initTabs(nav);
    initLiveSearch(nav);
    initOnePageNav(nav);

    // Drawer / Fullscreen overlay
    var toggleBtn = nav.querySelector('.bc-mm__mobile-toggle');
    var drawer = nav.querySelector('[data-bc-mm-drawer="true"]');
    var backdrop = nav.querySelector('[data-bc-mm-backdrop="true"]');
    var closeBtn = nav.querySelector('[data-bc-mm-close="true"]');
    var lastFocused = null;
    var closeTimer = null;
    var drawerOpen = false;
    var pushClass = 'bc-mm-pushed-' + drawerPos;

    function openDrawer() {
      if (!drawer || drawerOpen) return;
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      drawerOpen = true;
      lastFocused = document.activeElement;
      drawer.hidden = false;
      if (backdrop) backdrop.hidden = false;
      window.requestAnimationFrame(function () {
        drawer.setAttribute('data-open', 'true');
      });
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('bc-mm-scroll-locked');
      if (window.__bcLockScroll) window.__bcLockScroll(true);
      if (isPush) document.body.classList.add(pushClass);
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      if (!drawer || !drawerOpen) return;
      drawerOpen = false;
      drawer.setAttribute('data-open', 'false');
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('bc-mm-scroll-locked');
      if (window.__bcLockScroll) window.__bcLockScroll(false);
      if (isPush) document.body.classList.remove(pushClass);
      closeTimer = window.setTimeout(function () {
        if (!drawerOpen) {
          drawer.hidden = true;
          if (backdrop) backdrop.hidden = true;
        }
      }, 220);
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    if (toggleBtn) toggleBtn.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && drawer.getAttribute('data-open') === 'true') {
        closeDrawer();
      }
    });

    if (drawer && allowSwipe) {
      var startX = 0;
      var startY = 0;
      drawer.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });
      drawer.addEventListener('touchend', function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dy) > Math.abs(dx)) return;
        if (drawerPos === 'right' && dx > 60) closeDrawer();
        if (drawerPos === 'left' && dx < -60) closeDrawer();
      }, { passive: true });
    }

    // Accordion submenus inside mobile drawer / fullscreen overlay
    var accTriggers = Array.from(nav.querySelectorAll('.bc-mm__acc-trigger'));
    accTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var expanded = btn.getAttribute('aria-expanded') === 'true';
        var panelId = btn.getAttribute('aria-controls');
        var panel = panelId ? document.getElementById(panelId) : null;
        if (accMode === 'single' && !expanded) {
          accTriggers.forEach(function (other) {
            if (other === btn) return;
            other.setAttribute('aria-expanded', 'false');
            var oid = other.getAttribute('aria-controls');
            var op = oid ? document.getElementById(oid) : null;
            if (op) op.hidden = true;
            var och = other.querySelector('.bc-mm__acc-chevron');
            if (och) och.textContent = '+';
          });
        }
        btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        if (panel) panel.hidden = expanded;
        var chev = btn.querySelector('.bc-mm__acc-chevron');
        if (chev) chev.textContent = expanded ? '+' : '−';
      });
    });
  }

  function initOverlayBindings() {
    document.querySelectorAll('[data-bc-mm-overlay="true"]').forEach(function (root) {
      var selector = root.getAttribute('data-bc-mm-trigger-selector') || '';
      if (!selector) return;
      var targets;
      try {
        targets = document.querySelectorAll(selector);
      } catch (_e) {
        return;
      }
      if (!targets || !targets.length) return;
      initTabs(root);
      initLiveSearch(root);

      var activeTrigger = null;
      function positionNear(el) {
        var rect = el.getBoundingClientRect();
        var maxW = Math.max(240, window.innerWidth - 24);
        var panelW = Math.min(360, maxW);
        var leftPos = Math.max(12, Math.min(rect.left, window.innerWidth - panelW - 12));
        var topPos = Math.min(rect.bottom + 4, Math.max(12, window.innerHeight - 160));
        root.style.position = 'fixed';
        root.style.top = topPos + 'px';
        root.style.left = leftPos + 'px';
        root.style.maxWidth = maxW + 'px';
        root.style.maxHeight = 'calc(100dvh - ' + Math.round(topPos + 16) + 'px)';
        root.style.overflowY = 'auto';
        root.style.zIndex = '9990';
      }

      targets.forEach(function (el) {
        el.addEventListener('click', function (e) {
          e.preventDefault();
          var isOpen = root.getAttribute('data-open') === 'true';
          if (isOpen && activeTrigger === el) {
            root.setAttribute('data-open', 'false');
            root.hidden = true;
            activeTrigger = null;
          } else {
            activeTrigger = el;
            positionNear(el);
            root.hidden = false;
            root.setAttribute('data-open', 'true');
          }
        });
      });

      var overlayRaf = 0;
      var repositionOpen = function () {
        if (overlayRaf) return;
        overlayRaf = window.requestAnimationFrame(function () {
          overlayRaf = 0;
          if (root.getAttribute('data-open') === 'true' && activeTrigger) {
            positionNear(activeTrigger);
          }
        });
      };
      window.addEventListener('resize', repositionOpen, { passive: true });
      window.addEventListener('orientationchange', repositionOpen, { passive: true });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.getAttribute('data-open') === 'true') {
          root.setAttribute('data-open', 'false');
          root.hidden = true;
        }
      });
      document.addEventListener('click', function (e) {
        if (root.getAttribute('data-open') !== 'true') return;
        if (root.contains(e.target)) return;
        var hit = false;
        targets.forEach(function (t) { if (t.contains(e.target)) hit = true; });
        if (!hit) {
          root.setAttribute('data-open', 'false');
          root.hidden = true;
        }
      });
    });
  }

  function bootMegaMenu() {
    document.querySelectorAll('[data-bc-mm="true"]').forEach(initMenu);
    initOverlayBindings();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootMegaMenu);
  } else {
    bootMegaMenu();
  }
})();
`;
}
