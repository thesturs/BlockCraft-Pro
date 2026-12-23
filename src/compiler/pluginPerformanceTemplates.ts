import { StudioConfig } from '../types/plugin';

/**
 * Generates includes/class-performance.php:
 * Zero-bloat WordPress 7.2 Performance & Core Web Vitals engine.
 * - Smart inline small CSS / external cached file above threshold (default 16 KB)
 * - Conditional frontend CSS loading (skips assets when no BlockCraft feature renders)
 * - Safe bloat cleanup (emojis, head discovery tags, embeds, Dashicons, XML-RPC, classic theme styles)
 * - Native Speculation Rules API filter (WP 6.8+/7.2) with safe fallback script
 * - Media & LCP hints via WP_HTML_Tag_Processor + preconnect/dns-prefetch/preload links
 * - jQuery Migrate dequeue (guests) & Heartbeat throttling/disable
 */
export function generatePerformancePhp(config: StudioConfig): string {
  const ns = config.phpNamespace;

  return `<?php
namespace ${ns};

defined( 'ABSPATH' ) || exit;

final class Performance {
	private array $settings;
	private array $perf;
	private bool $fallback_speculation_needed = false;

	public function __construct( array $settings ) {
		$this->settings = $settings;
		$this->perf     = $this->resolve_config( $settings );
	}

	private function resolve_config( array $settings ): array {
		$saved = isset( $settings['performance'] ) && is_array( $settings['performance'] )
			? $settings['performance']
			: array();

		$defaults = array(
			'minifyAssets'             => true,
			'smartInlineCss'           => true,
			'inlineCssThresholdKb'     => 16,
			'conditionalFrontendCss'   => true,
			'disableEmojis'            => true,
			'cleanHeadTags'            => true,
			'disableEmbeds'            => false,
			'dequeueDashiconsGuests'   => false,
			'disableXmlRpc'            => false,
			'removeClassicThemeStyles' => false,
			'speculationRulesEnabled'  => true,
			'speculationMode'          => 'prefetch',
			'speculationEagerness'     => 'conservative',
			'speculationExcludePaths'  => array(),
			'asyncImageDecoding'       => true,
			'smartLazyAndLcp'          => true,
			'lcpSkipCount'             => 1,
			'preconnectOrigins'        => array(),
			'dnsPrefetchOrigins'       => array(),
			'preloadImages'            => array(),
			'dequeueJqueryMigrate'     => false,
			'heartbeatFrontendMode'    => 'default',
			'heartbeatEditorMode'      => 'default',
			'heartbeatIntervalSec'     => 60,
		);

		return array_merge( $defaults, $saved );
	}

	public function is_enabled( string $key ): bool {
		return ! empty( $this->perf[ $key ] );
	}

	public function get_config(): array {
		return $this->perf;
	}

	public function register(): void {
		// Safe bloat cleanup & security hardening
		if ( ! empty( $this->perf['disableEmojis'] ) ) {
			add_action( 'init', array( $this, 'disable_emojis' ) );
		}
		if ( ! empty( $this->perf['cleanHeadTags'] ) ) {
			add_action( 'init', array( $this, 'clean_head_tags' ) );
		}
		if ( ! empty( $this->perf['disableEmbeds'] ) ) {
			add_action( 'init', array( $this, 'disable_embeds' ), 20 );
		}
		if ( ! empty( $this->perf['disableXmlRpc'] ) ) {
			add_filter( 'xmlrpc_enabled', '__return_false' );
			add_filter( 'wp_headers', array( $this, 'remove_pingback_header' ) );
		}

		// Frontend asset optimization & resource hints
		if ( ! is_admin() ) {
			add_action( 'wp_head', array( $this, 'output_resource_hints' ), 2 );
			add_action( 'wp_enqueue_scripts', array( $this, 'optimize_frontend_scripts' ), 100 );

			if ( ! empty( $this->perf['asyncImageDecoding'] ) || ! empty( $this->perf['smartLazyAndLcp'] ) ) {
				add_filter( 'the_content', array( $this, 'optimize_content_media' ), 20 );
				add_filter( 'post_thumbnail_html', array( $this, 'optimize_content_media' ), 20 );
			}
		}

		// Speculation Rules instant navigation
		if ( ! empty( $this->perf['speculationRulesEnabled'] ) ) {
			add_filter( 'wp_speculation_rules_configuration', array( $this, 'configure_speculation_rules' ) );
			add_filter( 'wp_speculation_rules_href_exclude_paths', array( $this, 'filter_speculation_excludes' ) );
			add_action( 'wp_footer', array( $this, 'maybe_output_speculation_fallback' ), 99 );
		}

		// Heartbeat throttling/disable
		if ( 'default' !== (string) ( $this->perf['heartbeatFrontendMode'] ?? 'default' ) ) {
			add_action( 'init', array( $this, 'maybe_disable_frontend_heartbeat' ), 1 );
		}
		if ( 'default' !== (string) ( $this->perf['heartbeatFrontendMode'] ?? 'default' ) || 'default' !== (string) ( $this->perf['heartbeatEditorMode'] ?? 'default' ) ) {
			add_filter( 'heartbeat_settings', array( $this, 'filter_heartbeat_settings' ) );
		}
	}

	/**
	 * Inspect raw content string (including referenced wp:block Synced Patterns) for BlockCraft markers.
	 */
	private function content_has_blockcraft_markup( string $content, int $depth = 0 ): bool {
		if ( '' === $content ) {
			return false;
		}
		$markers = array(
			'wp:${config.pluginSlug}/',
			'wp:blockcraft/',
			'bc-tabs',
			'bc-accordion',
			'bc-carousel',
			'bc-overlay',
			'blockcraft_mega_menu',
		);
		foreach ( $markers as $marker ) {
			if ( false !== strpos( $content, $marker ) ) {
				return true;
			}
		}

		// Scan referenced Synced Patterns (<!-- wp:block {"ref":123} /-->) up to 2 levels deep.
		if ( $depth < 2 && false !== strpos( $content, 'wp:block ' ) ) {
			if ( preg_match_all( '/<!--\\s+wp:block\\s+\\{[^}]*"ref"\\s*:\\s*(\\d+)/', $content, $ref_matches ) ) {
				$refs = array_slice( array_unique( array_map( 'intval', $ref_matches[1] ) ), 0, 16 );
				foreach ( $refs as $ref_id ) {
					if ( $ref_id <= 0 ) {
						continue;
					}
					$pattern_content = (string) get_post_field( 'post_content', $ref_id );
					if ( '' !== $pattern_content && $this->content_has_blockcraft_markup( $pattern_content, $depth + 1 ) ) {
						return true;
					}
				}
			}
		}

		return false;
	}

	/**
	 * Determines whether any BlockCraft frontend feature is active on the current request,
	 * including FSE block templates, synced patterns, and page builder templates.
	 */
	public function page_needs_frontend_css(): bool {
		if ( empty( $this->perf['conditionalFrontendCss'] ) ) {
			return true;
		}
		if ( is_admin() || is_customize_preview() ) {
			return true;
		}

		// Global Styles or Design Tokens always apply globally if defined
		if ( ! empty( $this->settings['globalStyles'] ) || ! empty( $this->settings['designTokens'] ) ) {
			return true;
		}

		// Enabled overlays require Core frontend overlay styles
		if ( ! empty( $this->settings['overlays'] ) && is_array( $this->settings['overlays'] ) ) {
			foreach ( $this->settings['overlays'] as $ov ) {
				if ( is_array( $ov ) && ! empty( $ov['enabled'] ) ) {
					return true;
				}
			}
		}

		global $post;
		if ( $post instanceof \\WP_Post && $this->content_has_blockcraft_markup( (string) $post->post_content ) ) {
			return true;
		}

		// Scan active FSE Block Template content (TT4, TT5, Ollie, Frost, etc.) to prevent FOUC
		global $_wp_current_template_content;
		if ( is_string( $_wp_current_template_content ) && '' !== $_wp_current_template_content ) {
			if ( $this->content_has_blockcraft_markup( $_wp_current_template_content ) ) {
				return true;
			}
		}

		return (bool) apply_filters( 'blockcraft_page_needs_frontend_css', false );
	}

	private int $lcp_image_index = 0;

	/**
	 * Smart CSS Router: always registers handles for on-demand FSE/pattern/widget enqueues,
	 * skips when unused, inlines when <= threshold KB, else enqueues external minified files.
	 */
	public function route_frontend_css(): void {
		wp_register_style(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		if ( ! wp_style_is( 'blockcraft-theme-shield', 'registered' ) ) {
			wp_register_style(
				'blockcraft-theme-shield',
				BLOCKCRAFT_URL . 'assets/css/blockcraft-theme-shield.css',
				array( 'blockcraft-frontend' ),
				BLOCKCRAFT_VERSION
			);
		}

		if ( ! $this->page_needs_frontend_css() ) {
			return;
		}

		$threshold_kb    = max( 2, min( 64, (int) ( $this->perf['inlineCssThresholdKb'] ?? 16 ) ) );
		$threshold_bytes = $threshold_kb * 1024;
		$smart_inline    = ! empty( $this->perf['smartInlineCss'] );

		$base_path = BLOCKCRAFT_DIR . 'assets/css/blockcraft-frontend.css';
		$base_size = file_exists( $base_path ) ? (int) filesize( $base_path ) : 0;

		$compiled_bytes = (int) get_option( 'blockcraft_compiled_css_bytes', 0 );
		$compiled_str   = '';
		if ( $compiled_bytes > 0 ) {
			$compiled_css = get_option( 'blockcraft_compiled_css', '' );
			$compiled_str = is_string( $compiled_css ) ? trim( $compiled_css ) : '';
			$compiled_bytes = strlen( $compiled_str );
		}

		$total_bytes = $base_size + $compiled_bytes;

		if ( $smart_inline && $total_bytes > 0 && $total_bytes <= $threshold_bytes ) {
			$base_css = ( $base_size > 0 && is_readable( $base_path ) ) ? (string) file_get_contents( $base_path ) : '';
			$merged   = trim( $base_css . ( '' !== $compiled_str ? "\\n" . $compiled_str : '' ) );
			if ( '' !== $merged ) {
				// Re-register as virtual style handle so dependencies & inline additions remain valid
				wp_deregister_style( 'blockcraft-frontend' );
				wp_register_style( 'blockcraft-frontend', false, array(), BLOCKCRAFT_VERSION );
				wp_enqueue_style( 'blockcraft-frontend' );
				wp_add_inline_style( 'blockcraft-frontend', $merged );
				wp_enqueue_style( 'blockcraft-theme-shield' );
				return;
			}
		}

		// Larger payloads: enqueue external cached minified files
		wp_enqueue_style(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style( 'blockcraft-theme-shield' );

		if ( $compiled_bytes > 0 ) {
			$uploads = wp_upload_dir();
			if ( empty( $uploads['error'] ) && ! empty( $uploads['basedir'] ) && ! empty( $uploads['baseurl'] ) ) {
				$compiled_path = trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro/compiled-styles.css';
				if ( file_exists( $compiled_path ) && is_readable( $compiled_path ) ) {
					wp_enqueue_style(
						'blockcraft-compiled-styles',
						trailingslashit( $uploads['baseurl'] ) . 'blockcraft-pro/compiled-styles.css',
						array( 'blockcraft-frontend' ),
						(string) ( @filemtime( $compiled_path ) ?: BLOCKCRAFT_VERSION )
					);
					return;
				}
			}
			if ( '' !== $compiled_str ) {
				wp_add_inline_style( 'blockcraft-frontend', $compiled_str );
			}
		}
	}

	public function disable_emojis(): void {
		remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
		remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
		remove_action( 'wp_print_styles', 'print_emoji_styles' );
		remove_action( 'admin_print_styles', 'print_emoji_styles' );
		remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
		remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
		remove_filter( 'wp_mail', 'wp_staticize_emoji_for_email' );
		add_filter( 'tiny_mce_plugins', array( $this, 'disable_emojis_tinymce' ) );
		add_filter( 'wp_resource_hints', array( $this, 'remove_emoji_dns_prefetch' ), 10, 2 );
	}

	public function disable_emojis_tinymce( $plugins ): array {
		return is_array( $plugins ) ? array_diff( $plugins, array( 'wpemoji' ) ) : array();
	}

	public function remove_emoji_dns_prefetch( $urls, string $relation_type ): array {
		if ( 'dns-prefetch' !== $relation_type || ! is_array( $urls ) ) {
			return is_array( $urls ) ? $urls : array();
		}
		return array_values(
			array_filter(
				$urls,
				static function ( $url ): bool {
					return ! is_string( $url ) || false === strpos( $url, 's.w.org' );
				}
			)
		);
	}

	public function clean_head_tags(): void {
		remove_action( 'wp_head', 'rsd_link' );
		remove_action( 'wp_head', 'wlwmanifest_link' );
		remove_action( 'wp_head', 'wp_generator' );
		remove_action( 'wp_head', 'wp_shortlink_wp_head', 10 );
		remove_action( 'wp_head', 'rest_output_link_wp_head', 10 );
		remove_action( 'template_redirect', 'rest_output_link_header', 11 );
		remove_action( 'wp_head', 'feed_links_extra', 3 );
	}

	public function disable_embeds(): void {
		remove_action( 'rest_api_init', 'wp_oembed_register_route' );
		add_filter( 'embed_oembed_discover', '__return_false' );
		remove_filter( 'oembed_dataparse', 'wp_filter_oembed_result', 10 );
		remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
		remove_action( 'wp_head', 'wp_oembed_add_host_js' );
		add_action(
			'wp_footer',
			static function (): void {
				wp_deregister_script( 'wp-embed' );
			}
		);
	}

	public function remove_pingback_header( $headers ): array {
		if ( is_array( $headers ) && isset( $headers['X-Pingback'] ) ) {
			unset( $headers['X-Pingback'] );
		}
		return is_array( $headers ) ? $headers : array();
	}

	public function optimize_frontend_scripts(): void {
		if ( ! empty( $this->perf['dequeueDashiconsGuests'] ) && ! is_user_logged_in() ) {
			wp_deregister_style( 'dashicons' );
		}

		if ( ! empty( $this->perf['removeClassicThemeStyles'] ) ) {
			// Only dequeue classic-theme-styles; keep global-styles intact for WordPress Block Themes (theme.json).
			wp_dequeue_style( 'classic-theme-styles' );
		}

		if ( ! empty( $this->perf['dequeueJqueryMigrate'] ) && ! is_user_logged_in() ) {
			$scripts = wp_scripts();
			if ( isset( $scripts->registered['jquery'] ) ) {
				$jquery = $scripts->registered['jquery'];
				if ( ! empty( $jquery->deps ) ) {
					$jquery->deps = array_values( array_diff( $jquery->deps, array( 'jquery-migrate' ) ) );
				}
			}
		}
	}

	public function output_resource_hints(): void {
		$preconnect = isset( $this->perf['preconnectOrigins'] ) && is_array( $this->perf['preconnectOrigins'] )
			? $this->perf['preconnectOrigins']
			: array();
		foreach ( $preconnect as $origin ) {
			$clean = esc_url( trim( (string) $origin ), array( 'https', 'http' ) );
			if ( '' !== $clean ) {
				echo '<link rel="preconnect" href="' . esc_url( $clean ) . '" crossorigin />' . "\\n";
			}
		}

		$dns = isset( $this->perf['dnsPrefetchOrigins'] ) && is_array( $this->perf['dnsPrefetchOrigins'] )
			? $this->perf['dnsPrefetchOrigins']
			: array();
		foreach ( $dns as $origin ) {
			$clean = esc_url( trim( (string) $origin ), array( 'https', 'http' ) );
			if ( '' !== $clean ) {
				echo '<link rel="dns-prefetch" href="' . esc_url( $clean ) . '" />' . "\\n";
			}
		}

		$preloads = isset( $this->perf['preloadImages'] ) && is_array( $this->perf['preloadImages'] )
			? $this->perf['preloadImages']
			: array();
		foreach ( $preloads as $img_url ) {
			$clean = esc_url( trim( (string) $img_url ), array( 'https', 'http' ) );
			if ( '' !== $clean ) {
				echo '<link rel="preload" as="image" href="' . esc_url( $clean ) . '" fetchpriority="high" />' . "\\n";
			}
		}
	}

	public function optimize_content_media( string $html ): string {
		if ( '' === $html || false === stripos( $html, '<img' ) ) {
			return $html;
		}
		if ( ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
			return $html;
		}

		$processor = new \\WP_HTML_Tag_Processor( $html );
		$skip_lcp  = ! empty( $this->perf['smartLazyAndLcp'] )
			? max( 0, min( 5, (int) ( $this->perf['lcpSkipCount'] ?? 1 ) ) )
			: 0;
		$async_dec = ! empty( $this->perf['asyncImageDecoding'] );
		$smart_lcp = ! empty( $this->perf['smartLazyAndLcp'] );

		while ( $processor->next_tag( 'IMG' ) ) {
			if ( $smart_lcp && $this->lcp_image_index < $skip_lcp ) {
				if ( null === $processor->get_attribute( 'fetchpriority' ) ) {
					$processor->set_attribute( 'fetchpriority', 'high' );
				}
				if ( null === $processor->get_attribute( 'loading' ) ) {
					$processor->set_attribute( 'loading', 'eager' );
				}
				if ( null === $processor->get_attribute( 'decoding' ) ) {
					$processor->set_attribute( 'decoding', 'sync' );
				}
			} else {
				if ( $smart_lcp && null === $processor->get_attribute( 'loading' ) ) {
					$processor->set_attribute( 'loading', 'lazy' );
				}
				if ( $async_dec && null === $processor->get_attribute( 'decoding' ) ) {
					$processor->set_attribute( 'decoding', 'async' );
				}
			}
			$this->lcp_image_index++;
		}

		return $processor->get_updated_html();
	}

	public function configure_speculation_rules( $config ) {
		if ( is_admin() || is_user_logged_in() ) {
			return null;
		}
		$mode      = ( (string) ( $this->perf['speculationMode'] ?? 'prefetch' ) ) === 'prerender' ? 'prerender' : 'prefetch';
		$eagerness = (string) ( $this->perf['speculationEagerness'] ?? 'conservative' );
		if ( ! in_array( $eagerness, array( 'conservative', 'moderate', 'eager' ), true ) ) {
			$eagerness = 'conservative';
		}

		return array(
			'mode'      => $mode,
			'eagerness' => $eagerness,
		);
	}

	public function filter_speculation_excludes( $paths ): array {
		$list   = is_array( $paths ) ? $paths : array();
		$custom = isset( $this->perf['speculationExcludePaths'] ) && is_array( $this->perf['speculationExcludePaths'] )
			? $this->perf['speculationExcludePaths']
			: array();

		foreach ( $custom as $path ) {
			$clean = trim( (string) $path );
			if ( '' !== $clean && '/' === substr( $clean, 0, 1 ) ) {
				$list[] = $clean;
			}
		}

		return array_values( array_unique( $list ) );
	}

	public function maybe_output_speculation_fallback(): void {
		// If WordPress 6.8+/7.2 native Speculation Rules API is present, let core print it cleanly.
		if ( function_exists( 'wp_print_speculation_rules' ) ) {
			return;
		}
		if ( is_admin() || is_user_logged_in() ) {
			return;
		}

		$mode      = ( (string) ( $this->perf['speculationMode'] ?? 'prefetch' ) ) === 'prerender' ? 'prerender' : 'prefetch';
		$eagerness = (string) ( $this->perf['speculationEagerness'] ?? 'conservative' );
		if ( ! in_array( $eagerness, array( 'conservative', 'moderate', 'eager' ), true ) ) {
			$eagerness = 'conservative';
		}

		$excludes = array( '/wp-admin/*', '/wp-login.php*', '/*\\?*' );
		$custom   = isset( $this->perf['speculationExcludePaths'] ) && is_array( $this->perf['speculationExcludePaths'] )
			? $this->perf['speculationExcludePaths']
			: array();
		foreach ( $custom as $p ) {
			$clean = trim( (string) $p );
			if ( '' !== $clean && '/' === substr( $clean, 0, 1 ) ) {
				$excludes[] = $clean;
			}
		}

		$rules = array(
			$mode => array(
				array(
					'source'    => 'document',
					'where'     => array(
						'and' => array(
							array( 'href_matches' => '/*' ),
							array( 'not' => array( 'href_matches' => $excludes ) ),
						),
					),
					'eagerness' => $eagerness,
				),
			),
		);

		echo '<script type="speculationrules">' . wp_json_encode( $rules, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE ) . '</script>' . "\\n";
	}

	public function maybe_disable_frontend_heartbeat(): void {
		if ( is_admin() ) {
			return;
		}
		$mode = (string) ( $this->perf['heartbeatFrontendMode'] ?? 'default' );
		if ( 'disable' === $mode ) {
			wp_deregister_script( 'heartbeat' );
		}
	}

	public function filter_heartbeat_settings( $settings ): array {
		$settings = is_array( $settings ) ? $settings : array();
		$interval = max( 15, min( 300, (int) ( $this->perf['heartbeatIntervalSec'] ?? 60 ) ) );

		if ( is_admin() && 'throttle' === (string) ( $this->perf['heartbeatEditorMode'] ?? 'default' ) ) {
			$settings['interval'] = $interval;
		} elseif ( ! is_admin() && 'throttle' === (string) ( $this->perf['heartbeatFrontendMode'] ?? 'default' ) ) {
			$settings['interval'] = $interval;
		}

		return $settings;
	}
}
`;
}
