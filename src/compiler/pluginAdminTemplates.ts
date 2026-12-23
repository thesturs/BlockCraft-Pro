import { StudioConfig } from '../types/plugin';
import { BUILTIN_BLOCK_THEMES } from '../data/blockThemes';

/**
 * Generates includes/class-admin-page.php:
 * - Single tabbed WordPress Admin dashboard with WP left-sidebar submenu shortcuts
 * - Authenticated REST API controller (/blockcraft/v1/settings, /reset, /snippets/unquarantine)
 * - Automatic server-side compilation of Global Styles CSS, Custom Block scoped assets,
 *   and FluentSnippets flat-file storage on every save.
 */
export function generateAdminPagePhp(config: StudioConfig): string {
  const safeName = config.pluginName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const slug = config.pluginSlug;

  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Unified BlockCraft Pro Admin Portal & REST Settings Controller.
 * Exposes 100% of BlockCraft Pro options natively inside WordPress Admin.
 */
final class AdminPage {
	private array $settings;
	private SnippetManager $snippet_manager;

	private const PAGE_TAB_MAP = array(
		'${slug}-studio'        => 'overview',
		'${slug}-blocks'        => 'blocks-styles',
		'${slug}-mega-menu'     => 'mega-menu',
		'${slug}-conditions'    => 'conditions-overlays',
		'${slug}-animations'    => 'animations',
		'${slug}-block-manager' => 'block-manager',
		'${slug}-custom-blocks' => 'custom-blocks',
		'${slug}-snippets'      => 'snippets',
		'${slug}-performance'   => 'performance',
		'${slug}-updates'       => 'updates',
		'${slug}-settings'      => 'settings-modules',
		'${slug}-backup'        => 'assets-backup',
	);

	public function __construct( array $settings, SnippetManager $snippet_manager ) {
		$this->settings        = $settings;
		$this->snippet_manager = $snippet_manager;
	}

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
		if ( is_admin() ) {
			add_action( 'admin_menu', array( $this, 'register_menu' ) );
			add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		}
	}

	public function register_menu(): void {
		add_menu_page(
			'${safeName}',
			'${safeName}',
			'manage_options',
			'${slug}-studio',
			array( $this, 'render_page' ),
			'dashicons-layout',
			58
		);

		$submenus = array(
			array( '${slug}-studio', 'Overview' ),
			array( '${slug}-blocks', 'Blocks & Styles' ),
			array( '${slug}-mega-menu', 'Mega Menu' ),
			array( '${slug}-conditions', 'Conditions & Overlays' ),
			array( '${slug}-animations', 'Animations' ),
			array( '${slug}-block-manager', 'Block Manager' ),
			array( '${slug}-custom-blocks', 'Custom Blocks & Meta' ),
			array( '${slug}-snippets', 'Code Snippets' ),
			array( '${slug}-performance', 'Performance' ),
			array( '${slug}-updates', 'Updates' ),
			array( '${slug}-settings', 'Settings & Modules' ),
			array( '${slug}-backup', 'Assets & Backup' ),
		);

		foreach ( $submenus as $item ) {
			add_submenu_page(
				'${slug}-studio',
				'${safeName} — ' . $item[1],
				$item[1],
				'manage_options',
				$item[0],
				array( $this, 'render_page' )
			);
		}
	}

	public function enqueue_admin_assets(): void {
		$page = isset( $_GET['page'] ) ? sanitize_key( wp_unslash( (string) $_GET['page'] ) ) : '';
		if ( ! isset( self::PAGE_TAB_MAP[ $page ] ) ) {
			return;
		}

		wp_enqueue_style(
			'blockcraft-admin',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-admin.css',
			array(),
			BLOCKCRAFT_VERSION
		);

		wp_enqueue_script(
			'blockcraft-admin',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-admin.js',
			array( 'wp-element' ),
			BLOCKCRAFT_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => true,
			)
		);

		$current = $this->settings;
		$token = (string) ( $current['snippetSettings']['safeModeToken'] ?? 'bc-safe-mode' );

		wp_localize_script(
			'blockcraft-admin',
			'BlockCraftAdminData',
			array(
				'pluginName'   => '${safeName}',
				'pluginSlug'   => '${slug}',
				'version'      => BLOCKCRAFT_VERSION,
				'wpTestedUpTo' => '${config.wpTestedUpTo}',
				'restUrl'      => esc_url_raw( rest_url( '${slug}/v1' ) ),
				'nonce'        => wp_create_nonce( 'wp_rest' ),
				'initialTab'   => self::PAGE_TAB_MAP[ $page ],
				'settings'     => $current,
				'quarantined'      => $this->snippet_manager->get_quarantined_snippets(),
				'safeModeUrl'      => esc_url_raw( admin_url( '?bc_safe_mode=' . rawurlencode( $token ) ) ),
				'siteUrl'          => esc_url_raw( home_url( '/' ) ),
				'navMenuLocations' => function_exists( 'get_registered_nav_menus' ) ? get_registered_nav_menus() : array(),
				'megaMenuPresets'  => MegaMenu::get_style_presets(),
				'themeEnvironment' => Plugin::detect_theme_environment(),
			)
		);
	}

	public function render_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Insufficient permissions.', '${slug}' ) );
		}
		echo '<div class="wrap bc-admin-wrap"><div id="blockcraft-admin-root" class="bc-admin-app"><p style="padding:24px;color:#64748b;">Loading ${safeName} Control Panel&hellip;</p></div></div>';
	}

	public function register_rest_routes(): void {
		$permission = static function (): bool {
			return current_user_can( 'manage_options' );
		};

		register_rest_route(
			'${slug}/v1',
			'/settings',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $permission,
					'callback'            => array( $this, 'rest_get_settings' ),
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $permission,
					'callback'            => array( $this, 'rest_save_settings' ),
				),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/reset',
			array(
				'methods'             => 'POST',
				'permission_callback' => $permission,
				'callback'            => array( $this, 'rest_reset_settings' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/snippets/unquarantine',
			array(
				'methods'             => 'POST',
				'permission_callback' => $permission,
				'callback'            => array( $this, 'rest_unquarantine_snippets' ),
			)
		);

		$theme_read_perm  = static function (): bool {
			return current_user_can( 'edit_posts' ) || current_user_can( 'manage_options' );
		};
		$theme_write_perm = static function (): bool {
			return current_user_can( 'edit_theme_options' ) || current_user_can( 'manage_options' );
		};

		register_rest_route(
			'${slug}/v1',
			'/themes',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $theme_read_perm,
					'callback'            => array( $this, 'rest_get_themes' ),
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $theme_write_perm,
					'callback'            => array( $this, 'rest_save_theme' ),
				),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/themes/(?P<id>[a-zA-Z0-9_-]+)',
			array(
				'methods'             => 'DELETE',
				'permission_callback' => $theme_write_perm,
				'callback'            => array( $this, 'rest_delete_theme' ),
			)
		);
	}

	public function rest_get_settings(): \\WP_REST_Response {
		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
		return new \\WP_REST_Response(
			array(
				'settings'    => $current,
				'quarantined' => $this->snippet_manager->get_quarantined_snippets(),
			),
			200
		);
	}

	public function rest_save_settings( \\WP_REST_Request $request ): \\WP_REST_Response {
		$payload = $request->get_json_params();
		if ( ! is_array( $payload ) || ! isset( $payload['coreBlocks'] ) || ! is_array( $payload['coreBlocks'] ) ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Invalid configuration payload. Expected BlockCraft Pro settings object.',
				),
				400
			);
		}

		$payload['pluginVersion'] = BLOCKCRAFT_VERSION;
		$payload['pluginSlug']    = '${slug}';
		$payload['phpNamespace']  = '${config.phpNamespace}';

		if ( isset( $payload['updater'] ) && is_array( $payload['updater'] ) ) {
			$payload['updater']['enabled'] = ! empty( $payload['updater']['enabled'] );
			$raw_manifest                  = isset( $payload['updater']['manifestUrl'] )
				? trim( (string) $payload['updater']['manifestUrl'] )
				: '';
			$payload['updater']['manifestUrl'] = '' !== $raw_manifest
				? esc_url_raw( Updater::normalize_drive_url( $raw_manifest ) )
				: '';
			delete_site_transient( '${slug}_drive_update_manifest' );
		}

		if ( isset( $payload['blockThemes'] ) && is_array( $payload['blockThemes'] ) ) {
			$sanitized_themes = array();
			foreach ( $payload['blockThemes'] as $raw_theme ) {
				if ( is_array( $raw_theme ) ) {
					$sanitized_themes[] = self::sanitize_block_theme( $raw_theme );
				}
			}
			$payload['blockThemes'] = $sanitized_themes;
		} else {
			$payload['blockThemes'] = array();
		}

		if ( isset( $payload['themeCompat'] ) && is_array( $payload['themeCompat'] ) ) {
			$raw_tc = $payload['themeCompat'];
			$payload['themeCompat'] = array(
				'isolationMode'          => ( isset( $raw_tc['isolationMode'] ) && 'strict' === $raw_tc['isolationMode'] ) ? 'strict' : 'balanced',
				'inheritThemeJsonTokens' => ! isset( $raw_tc['inheritThemeJsonTokens'] ) || ! empty( $raw_tc['inheritThemeJsonTokens'] ),
				'enableBodyPortals'      => ! isset( $raw_tc['enableBodyPortals'] ) || ! empty( $raw_tc['enableBodyPortals'] ),
				'wpautopGuard'           => ! isset( $raw_tc['wpautopGuard'] ) || ! empty( $raw_tc['wpautopGuard'] ),
				'dynamicRehydration'     => ! isset( $raw_tc['dynamicRehydration'] ) || ! empty( $raw_tc['dynamicRehydration'] ),
				'themeAwareAlignment'    => ! isset( $raw_tc['themeAwareAlignment'] ) || ! empty( $raw_tc['themeAwareAlignment'] ),
				'stickyOffsetMode'       => ( isset( $raw_tc['stickyOffsetMode'] ) && 'custom' === $raw_tc['stickyOffsetMode'] ) ? 'custom' : 'auto',
				'stickyOffsetPx'         => max( 0, min( 200, (int) ( $raw_tc['stickyOffsetPx'] ?? 0 ) ) ),
			);
		}

		update_option( BLOCKCRAFT_OPTION_KEY, $payload, false );
		$this->settings = $payload;

		$sync_report = $this->compile_and_sync_all( $payload );

		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'settings'    => $payload,
				'syncReport'  => $sync_report,
				'quarantined' => $this->snippet_manager->get_quarantined_snippets(),
			),
			200
		);
	}

	public function rest_reset_settings(): \\WP_REST_Response {
		$defaults_path = BLOCKCRAFT_DIR . 'config/studio-defaults.json';
		if ( ! file_exists( $defaults_path ) ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Bundled studio-defaults.json not found.',
				),
				404
			);
		}

		$decoded = json_decode( (string) file_get_contents( $defaults_path ), true );
		if ( ! is_array( $decoded ) ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Failed to decode bundled studio-defaults.json.',
				),
				500
			);
		}

		update_option( BLOCKCRAFT_OPTION_KEY, $decoded, false );
		$this->settings = $decoded;
		$sync_report    = $this->compile_and_sync_all( $decoded );

		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'settings'    => $decoded,
				'syncReport'  => $sync_report,
				'quarantined' => $this->snippet_manager->get_quarantined_snippets(),
			),
			200
		);
	}

	public function rest_unquarantine_snippets( \\WP_REST_Request $request ): \\WP_REST_Response {
		$body = $request->get_json_params();
		$slug = is_array( $body ) ? sanitize_title( (string) ( $body['slug'] ?? '' ) ) : '';

		$restored = $this->snippet_manager->unquarantine_snippet( $slug );

		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
		if ( isset( $current['snippets'] ) && is_array( $current['snippets'] ) ) {
			foreach ( $current['snippets'] as &$snip ) {
				$s_slug = sanitize_title( (string) ( $snip['slug'] ?? '' ) );
				if ( '' === $slug || $s_slug === $slug ) {
					if ( ( $snip['status'] ?? '' ) === 'quarantined' ) {
						$snip['status']    = 'published';
						$snip['lastError'] = '';
					}
				}
			}
			unset( $snip );
			update_option( BLOCKCRAFT_OPTION_KEY, $current, false );
			$this->settings = $current;
		}

		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'restored'    => $restored,
				'settings'    => $current,
				'quarantined' => $this->snippet_manager->get_quarantined_snippets(),
			),
			200
		);
	}

	public function rest_get_themes(): \\WP_REST_Response {
		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
		$themes  = isset( $current['blockThemes'] ) && is_array( $current['blockThemes'] ) ? array_values( $current['blockThemes'] ) : array();
		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'blockThemes' => $themes,
			),
			200
		);
	}

	public function rest_save_theme( \\WP_REST_Request $request ): \\WP_REST_Response {
		$raw = $request->get_json_params();
		if ( ! is_array( $raw ) ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Invalid theme payload. Expected JSON object.',
				),
				400
			);
		}
		$theme = self::sanitize_block_theme( $raw );
		if ( '' === $theme['slug'] || '' === $theme['name'] ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Please enter a valid theme name before saving.',
				),
				400
			);
		}

		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
		$list    = isset( $current['blockThemes'] ) && is_array( $current['blockThemes'] ) ? array_values( $current['blockThemes'] ) : array();
		$updated = false;
		foreach ( $list as $idx => $existing ) {
			if ( is_array( $existing ) && ( ( $existing['id'] ?? '' ) === $theme['id'] || ( $existing['slug'] ?? '' ) === $theme['slug'] ) ) {
				$list[ $idx ] = $theme;
				$updated      = true;
				break;
			}
		}
		if ( ! $updated ) {
			$list[] = $theme;
		}
		$current['blockThemes'] = array_values( $list );
		update_option( BLOCKCRAFT_OPTION_KEY, $current, false );
		$this->settings = $current;
		$this->compile_and_sync_all( $current );

		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'theme'       => $theme,
				'blockThemes' => $current['blockThemes'],
			),
			200
		);
	}

	public function rest_delete_theme( \\WP_REST_Request $request ): \\WP_REST_Response {
		$id = sanitize_key( (string) $request->get_param( 'id' ) );
		if ( '' === $id ) {
			return new \\WP_REST_Response(
				array(
					'ok'      => false,
					'message' => 'Missing theme identifier.',
				),
				400
			);
		}
		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
		$list    = isset( $current['blockThemes'] ) && is_array( $current['blockThemes'] ) ? array_values( $current['blockThemes'] ) : array();
		$filtered = array();
		foreach ( $list as $existing ) {
			if ( ! is_array( $existing ) ) {
				continue;
			}
			$ex_id   = sanitize_key( (string) ( $existing['id'] ?? '' ) );
			$ex_slug = sanitize_key( (string) ( $existing['slug'] ?? '' ) );
			if ( $ex_id === $id || $ex_slug === $id ) {
				continue;
			}
			$filtered[] = $existing;
		}
		$current['blockThemes'] = $filtered;
		update_option( BLOCKCRAFT_OPTION_KEY, $current, false );
		$this->settings = $current;
		$this->compile_and_sync_all( $current );

		return new \\WP_REST_Response(
			array(
				'ok'          => true,
				'blockThemes' => $current['blockThemes'],
			),
			200
		);
	}

	private static function sanitize_block_theme( array $raw ): array {
		$name = sanitize_text_field( (string) ( $raw['name'] ?? 'Custom Theme' ) );
		$slug = sanitize_key( (string) ( $raw['slug'] ?? sanitize_title( $name ) ) );
		if ( '' === $slug ) {
			$slug = 'custom-' . substr( md5( $name . wp_rand() ), 0, 6 );
		}
		$id      = sanitize_key( (string) ( $raw['id'] ?? 'custom-' . $slug ) );
		$mode    = ( isset( $raw['mode'] ) && 'dark' === $raw['mode'] ) ? 'dark' : 'light';
		$shadows = array( 'none', 'soft', 'elevated', 'strong', 'crisp' );
		$layouts = array( 'default', 'centered', 'horizontal', 'editorial' );
		$fonts   = array( 'inherit', 'sans', 'serif', 'mono' );
		$hovers  = array( 'none', 'lift', 'glow', 'scale' );

		$raw_shadow = (string) ( $raw['shadow'] ?? 'soft' );
		$raw_layout = (string) ( $raw['layoutVariant'] ?? 'default' );
		$raw_font   = (string) ( $raw['fontStyle'] ?? 'inherit' );
		$raw_hover  = (string) ( $raw['hoverEffect'] ?? 'none' );

		return array(
			'id'              => $id,
			'slug'            => $slug,
			'name'            => '' !== $name ? $name : 'Custom Theme',
			'description'     => sanitize_text_field( (string) ( $raw['description'] ?? 'Live-synced custom block theme.' ) ),
			'isBuiltIn'       => false,
			'mode'            => $mode,
			'surfaceBg'       => sanitize_hex_color( (string) ( $raw['surfaceBg'] ?? '' ) ) ?: '#ffffff',
			'cardBg'          => sanitize_hex_color( (string) ( $raw['cardBg'] ?? '' ) ) ?: '#ffffff',
			'textColor'       => sanitize_hex_color( (string) ( $raw['textColor'] ?? '' ) ) ?: '#0f172a',
			'mutedColor'      => sanitize_hex_color( (string) ( $raw['mutedColor'] ?? '' ) ) ?: '#475569',
			'accentColor'     => sanitize_hex_color( (string) ( $raw['accentColor'] ?? '' ) ) ?: '#2563eb',
			'buttonTextColor' => sanitize_hex_color( (string) ( $raw['buttonTextColor'] ?? '' ) ) ?: '#ffffff',
			'borderColor'     => sanitize_hex_color( (string) ( $raw['borderColor'] ?? '' ) ) ?: '#e2e8f0',
			'borderWidth'     => max( 0, min( 6, (int) ( $raw['borderWidth'] ?? 1 ) ) ),
			'borderRadius'    => max( 0, min( 40, (int) ( $raw['borderRadius'] ?? 12 ) ) ),
			'shadow'          => in_array( $raw_shadow, $shadows, true ) ? $raw_shadow : 'soft',
			'padding'         => max( 0, min( 64, (int) ( $raw['padding'] ?? 24 ) ) ),
			'layoutVariant'   => in_array( $raw_layout, $layouts, true ) ? $raw_layout : 'default',
			'fontStyle'       => in_array( $raw_font, $fonts, true ) ? $raw_font : 'inherit',
			'gradientEnabled' => ! empty( $raw['gradientEnabled'] ),
			'gradientEnd'     => sanitize_hex_color( (string) ( $raw['gradientEnd'] ?? '' ) ) ?: '#0f172a',
			'hoverEffect'     => in_array( $raw_hover, $hovers, true ) ? $raw_hover : 'none',
		);
	}

	/**
	 * Auto-compiles Global Styles CSS, Custom Block scoped assets, and Flat-File Snippets on save.
	 */
	public function compile_and_sync_all( array $settings ): array {
		$css_compiled = GlobalStyles::compile_full_css( $settings );
		$should_min   = ! isset( $settings['performance']['minifyAssets'] ) || ! empty( $settings['performance']['minifyAssets'] );
		if ( $should_min && '' !== $css_compiled ) {
			$css_compiled = GlobalStyles::minify_css( $css_compiled );
		}
		update_option( 'blockcraft_compiled_css', $css_compiled, false );
		update_option( 'blockcraft_compiled_css_bytes', strlen( $css_compiled ), false );

		$uploads      = wp_upload_dir();
		$css_written  = false;
		$blocks_count = 0;

		if ( empty( $uploads['error'] ) && ! empty( $uploads['basedir'] ) ) {
			$base_dir = trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro';
			if ( wp_mkdir_p( $base_dir ) ) {
				$real_base = realpath( $base_dir );
				if ( false !== $real_base ) {
					$css_target = $real_base . DIRECTORY_SEPARATOR . 'compiled-styles.css';
					if ( '' !== $css_compiled ) {
						$css_written = false !== @file_put_contents( $css_target, $css_compiled );
					} elseif ( file_exists( $css_target ) ) {
						@unlink( $css_target );
					}

					$cb_dir = $real_base . DIRECTORY_SEPARATOR . 'custom-blocks';
					if ( wp_mkdir_p( $cb_dir ) ) {
						$real_cb = realpath( $cb_dir );
						if ( false !== $real_cb ) {
							$active_cb_files = array();
							foreach ( (array) ( $settings['customBlocks'] ?? array() ) as $cb ) {
								$safe_slug = sanitize_file_name( sanitize_title( (string) ( $cb['slug'] ?? '' ) ) );
								if ( '' === $safe_slug ) {
									continue;
								}
								$fe_css = trim( (string) ( $cb['scopedFrontendCss'] ?? '' ) );
								$ed_css = trim( (string) ( $cb['scopedEditorCss'] ?? '' ) );
								$fe_js  = trim( (string) ( $cb['scopedFrontendJs'] ?? '' ) );

								$fe_css_name = $safe_slug . '.css';
								$ed_css_name = $safe_slug . '-editor.css';
								$fe_js_name  = $safe_slug . '.js';

								$fe_css_path = $real_cb . DIRECTORY_SEPARATOR . $fe_css_name;
								$ed_css_path = $real_cb . DIRECTORY_SEPARATOR . $ed_css_name;
								$fe_js_path  = $real_cb . DIRECTORY_SEPARATOR . $fe_js_name;

								if ( '' !== $fe_css ) {
									@file_put_contents( $fe_css_path, $fe_css );
									$active_cb_files[ $fe_css_name ] = true;
								} elseif ( file_exists( $fe_css_path ) ) {
									@unlink( $fe_css_path );
								}
								if ( '' !== $ed_css ) {
									@file_put_contents( $ed_css_path, $ed_css );
									$active_cb_files[ $ed_css_name ] = true;
								} elseif ( file_exists( $ed_css_path ) ) {
									@unlink( $ed_css_path );
								}
								if ( '' !== $fe_js ) {
									@file_put_contents( $fe_js_path, $fe_js );
									$active_cb_files[ $fe_js_name ] = true;
								} elseif ( file_exists( $fe_js_path ) ) {
									@unlink( $fe_js_path );
								}
								$blocks_count++;
							}

							$existing_cb_files = array_merge(
								glob( $real_cb . DIRECTORY_SEPARATOR . '*.css' ) ?: array(),
								glob( $real_cb . DIRECTORY_SEPARATOR . '*.js' ) ?: array()
							);
							foreach ( $existing_cb_files as $existing_asset ) {
								$base_asset = basename( $existing_asset );
								if ( ! isset( $active_cb_files[ $base_asset ] ) ) {
									$real_asset = realpath( $existing_asset );
									if ( false !== $real_asset && str_starts_with( $real_asset, $real_cb . DIRECTORY_SEPARATOR ) ) {
										@unlink( $real_asset );
									}
								}
							}
						}
					}
				}
			}
		}

		$snippet_sync = $this->snippet_manager->sync_from_settings( $settings );

		return array(
			'cssFileWritten'   => $css_written,
			'customBlocksSync' => $blocks_count,
			'snippetsWritten'  => (int) ( $snippet_sync['written'] ?? 0 ),
			'snippetsWritable' => (bool) ( $snippet_sync['writable'] ?? false ),
			'timestamp'        => current_time( 'mysql' ),
		);
	}
}
`;
}

/**
 * Generates assets/css/blockcraft-admin.css:
 * Clean Light Studio stylesheet scoped strictly to .bc-admin-app so WP Core Admin stays untouched.
 */
export function generateAdminCss(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Clean Light Studio WordPress Admin UI
 * Scoped strictly to .bc-admin-app. WCAG AA contrast, responsive desktop/tablet/mobile.
 */

.bc-admin-wrap {
  margin: 16px 20px 32px 0;
}

.bc-admin-app,
.bc-admin-app * {
  box-sizing: border-box;
}

.bc-admin-app {
  max-width: 1440px;
  width: 100%;
  color: #0f172a;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.5;
}

.bc-admin-app :focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}

.bc-admin-topbar {
  position: sticky;
  top: 32px;
  z-index: 20;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 20px;
  margin-bottom: 18px;
}

.bc-admin-brand {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}

.bc-admin-brand h1 {
  margin: 0;
  padding: 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
}

.bc-admin-meta {
  font-size: 12px;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.bc-admin-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.bc-admin-dirty {
  font-size: 12px;
  font-weight: 600;
  color: #b45309;
}

.bc-admin-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 12px;
  margin-bottom: 20px;
}

.bc-tab-btn {
  appearance: none;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 7px;
  padding: 8px 13px;
  min-height: 36px;
  font-size: 13px;
  font-weight: 500;
  color: #475569;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}

.bc-tab-btn:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.bc-tab-btn.is-active {
  background: #ffffff;
  border-color: #cbd5e1;
  color: #2563eb;
  font-weight: 600;
}

.bc-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 7px 14px;
  border-radius: 7px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.bc-btn:hover {
  background: #f8fafc;
  border-color: #94a3b8;
}

.bc-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.bc-btn-primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.bc-btn-primary:hover {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #ffffff;
}

.bc-btn-danger {
  color: #dc2626;
  border-color: #fecaca;
  background: #ffffff;
}

.bc-btn-danger:hover {
  background: #fef2f2;
  border-color: #f87171;
}

.bc-btn-sm {
  min-height: 30px;
  padding: 4px 10px;
  font-size: 12px;
}

.bc-btn-on {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #1d4ed8;
}

.bc-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
  min-width: 0;
}

.bc-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.bc-card-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
}

.bc-card-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #64748b;
}

.bc-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 20px;
}

.bc-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.bc-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.bc-split {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.bc-kpi {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 16px 18px;
  text-align: left;
  cursor: pointer;
  width: 100%;
  transition: border-color 140ms ease;
}

.bc-kpi:hover {
  border-color: #94a3b8;
}

.bc-kpi-label {
  font-size: 12px;
  color: #64748b;
}

.bc-kpi-value {
  margin-top: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}

.bc-kpi-sub {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}

.bc-table-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.bc-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}

.bc-table th {
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
  padding: 10px 14px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

.bc-table td {
  padding: 10px 14px;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: middle;
}

.bc-table tr:last-child td {
  border-bottom: 0;
}

.bc-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 12px;
  min-width: 0;
}

.bc-field label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}

.bc-input,
.bc-select,
.bc-textarea {
  width: 100%;
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #ffffff;
  color: #0f172a;
  font-size: 13px;
}

.bc-textarea {
  min-height: 84px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.bc-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-variant-numeric: tabular-nums;
}

.bc-list {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  background: #ffffff;
}

.bc-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
  cursor: pointer;
}

.bc-list-item:last-child {
  border-bottom: 0;
}

.bc-list-item.is-selected {
  background: #eff6ff;
}

.bc-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.bc-divider {
  border: 0;
  border-top: 1px solid #e2e8f0;
  margin: 18px 0;
}

.bc-banner {
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  margin-bottom: 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.bc-banner.is-success {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}

.bc-banner.is-warning {
  background: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

.bc-banner.is-error {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}

.bc-seg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 8px;
}

.bc-seg button {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #475569;
  cursor: pointer;
  white-space: nowrap;
}

.bc-seg button.is-active {
  background: #ffffff;
  color: #0f172a;
  font-weight: 600;
}

.bc-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}

.bc-subbox {
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  margin-bottom: 12px;
}

/* Mega Menu Builder (responsive & touch-friendly) */
.bc-mm-admin-cols {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;
}
.bc-mm-admin-col {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 12px;
  background: #f8fafc;
  min-width: 0;
}
.bc-mm-admin-col.is-drop {
  border-color: #2563eb;
  background: #eff6ff;
}
.bc-mm-widget-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 7px;
  padding: 10px;
  margin-bottom: 8px;
}
.bc-mm-widget-card.is-selected {
  border-color: #2563eb;
  background: #f8fbff;
}
.bc-mm-topbar-strip {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 6px;
  scroll-snap-type: x mandatory;
}
.bc-mm-topbar-chip {
  scroll-snap-align: start;
  flex-shrink: 0;
}

@media (max-width: 1024px) {
  .bc-mm-admin-cols { grid-template-columns: 1fr; }
  .bc-mm-admin-col { grid-column: span 1 !important; }
  .bc-mm-touch-btn { min-height: 44px; min-width: 44px; padding: 8px 12px; }
  .bc-admin-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scroll-snap-type: x proximity;
  }
  .bc-tab-btn { flex-shrink: 0; scroll-snap-align: start; }
}

@media (max-width: 1024px), (pointer: coarse) {
  .bc-tab-btn,
  .bc-btn,
  .bc-btn-sm,
  .bc-seg button,
  .bc-input,
  .bc-select,
  .bc-list-item,
  .bc-toggle-row {
    min-height: 44px;
  }
  .bc-btn-sm {
    padding: 8px 12px;
    font-size: 13px;
  }
  .bc-seg button {
    padding: 8px 12px;
  }
}

@media (max-width: 960px) {
  .bc-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-split { grid-template-columns: 1fr; }
  .bc-admin-topbar { position: static; }
}

@media (max-width: 782px) {
  .bc-input,
  .bc-select,
  .bc-textarea {
    font-size: 16px;
  }
}

@media (max-width: 640px) {
  .bc-admin-wrap { margin: 8px 10px 24px 0; }
  .bc-admin-topbar { padding: 12px 14px; gap: 10px; }
  .bc-admin-actions { width: 100%; }
  .bc-admin-actions .bc-btn { flex: 1 1 auto; }
  .bc-card { padding: 14px; margin-bottom: 14px; }
  .bc-subbox { padding: 12px; }
  .bc-grid-4,
  .bc-grid-3,
  .bc-grid-2 { grid-template-columns: 1fr; }
  .bc-toggle-row { flex-wrap: wrap; }
  .bc-table th,
  .bc-table td { padding: 8px 10px; font-size: 12px; }
  .bc-admin-app .bc-input,
  .bc-admin-app .bc-select,
  .bc-admin-app .bc-textarea {
    max-width: 100% !important;
    min-width: 0 !important;
  }
  .bc-row > .bc-input,
  .bc-row > .bc-select {
    width: 100% !important;
    flex: 1 1 100% !important;
  }
}

@media (max-width: 420px) {
  .bc-admin-wrap { margin: 6px 6px 20px 0; }
  .bc-admin-brand h1 { font-size: 16px; }
  .bc-kpi { padding: 12px 14px; }
  .bc-kpi-value { font-size: 19px; }
}

@media (max-height: 500px) and (orientation: landscape) {
  .bc-admin-topbar { position: static; padding: 10px 14px; gap: 10px; }
  .bc-admin-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; }
}
`;
}

/**
 * Generates assets/js/blockcraft-admin.js:
 * Complete, zero-build WordPress Admin SPA powered by WordPress Core's wp.element (React).
 * Every single BlockCraft Pro option is visually editable and synced via REST API.
 */
export function generateAdminJs(config: StudioConfig): string {
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Complete Native WordPress Admin Dashboard
 * Uses WordPress Core wp.element (React) with zero external dependencies.
 */
(function (wp) {
  'use strict';

  var boot = window.BlockCraftAdminData || {};
  var rootEl = document.getElementById('blockcraft-admin-root');
  if (!rootEl || !wp || !wp.element) return;

  var el = wp.element.createElement;
  var useState = wp.element.useState;
  var useEffect = wp.element.useEffect;

  var TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'blocks-styles', label: 'Blocks & Styles' },
    { id: 'mega-menu', label: 'Mega Menu' },
    { id: 'conditions-overlays', label: 'Conditions & Overlays' },
    { id: 'animations', label: 'Animations' },
    { id: 'block-manager', label: 'Block Manager' },
    { id: 'custom-blocks', label: 'Custom Blocks & Meta' },
    { id: 'snippets', label: 'Code Snippets' },
    { id: 'performance', label: 'Performance' },
    { id: 'updates', label: 'Updates' },
    { id: 'settings-modules', label: 'Settings & Modules' },
    { id: 'assets-backup', label: 'Assets & Backup' },
  ];

  var CONTROL_TYPES = [
    'text', 'textarea', 'number', 'range', 'url', 'email', 'password',
    'image', 'gallery', 'file', 'rich_text', 'classic_editor', 'code_editor', 'inner_blocks',
    'select', 'radio', 'checkbox', 'toggle', 'color', 'date_time', 'repeater',
    'posts', 'taxonomy', 'users', 'link', 'units', 'token', 'panel', 'divider', 'message',
  ];

  var ANIMATION_EFFECTS = [
    'fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right',
    'slide-up', 'slide-down', 'slide-left', 'slide-right',
    'zoom-in', 'zoom-out', 'bounce-in', 'flip-x', 'flip-y', 'rotate-in',
  ];

  var ANIMATION_EASINGS = [
    { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'Smooth Out (Expo)' },
    { value: 'ease-out', label: 'Ease Out' },
    { value: 'ease', label: 'Ease' },
    { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'Spring Overshoot' },
  ];

  var RULE_TYPES = [
    { value: 'user_auth', label: 'User Auth' },
    { value: 'user_role', label: 'User Role' },
    { value: 'device', label: 'Device' },
    { value: 'url_param', label: 'URL Param' },
    { value: 'url_path', label: 'URL Path' },
    { value: 'post_type', label: 'Post Type' },
    { value: 'meta_compare', label: 'Post Meta' },
    { value: 'schedule', label: 'Schedule Date' },
    { value: 'day_of_week', label: 'Day of Week' },
    { value: 'wc_cart_status', label: 'WC Cart Status' },
    { value: 'wc_has_product', label: 'WC Cart Has Product ID' },
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj || {}));
  }

  function apiRequest(path, method, body) {
    var opts = {
      method: method || 'GET',
      credentials: 'same-origin',
      headers: {
        'X-WP-Nonce': boot.nonce || '',
        'Content-Type': 'application/json',
      },
    };
    if (body !== undefined) {
      opts.body = JSON.stringify(body);
    }
    return window.fetch((boot.restUrl || '') + path, opts).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.message) || 'Request failed (' + res.status + ')');
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function normalizeSettings(raw) {
    var s = deepClone(raw || {});
    s.categories = Array.isArray(s.categories) ? s.categories : [];
    s.assets = Array.isArray(s.assets) ? s.assets : [];
    s.coreBlocks = Array.isArray(s.coreBlocks) ? s.coreBlocks : [];
    s.designTokens = Array.isArray(s.designTokens) ? s.designTokens : [];
    s.globalStyles = Array.isArray(s.globalStyles) ? s.globalStyles : [];
    s.blockThemes = Array.isArray(s.blockThemes) ? s.blockThemes : [];
    s.conditions = Array.isArray(s.conditions) ? s.conditions : [];
    s.overlays = Array.isArray(s.overlays) ? s.overlays : [];
    s.patterns = Array.isArray(s.patterns) ? s.patterns : [];
    s.blockManager = s.blockManager || {};
    s.blockManager.blocks = Array.isArray(s.blockManager.blocks) ? s.blockManager.blocks : [];
    s.blockManager.embedVariations = Array.isArray(s.blockManager.embedVariations) ? s.blockManager.embedVariations : [];
    s.blockManager.corePatterns = Array.isArray(s.blockManager.corePatterns) ? s.blockManager.corePatterns : [];
    s.customBlocks = Array.isArray(s.customBlocks) ? s.customBlocks : [];
    s.fieldGroups = Array.isArray(s.fieldGroups) ? s.fieldGroups : [];
    s.snippets = Array.isArray(s.snippets) ? s.snippets : [];
    s.snippetSettings = s.snippetSettings || {
      storageDir: 'wp-content/blockcraft-snippets',
      enableStandaloneMuPlugin: true,
      enableFatalErrorQuarantine: true,
      enableRestApi: true,
      safeModeToken: 'bc-safe-mode',
    };
    s.animations = s.animations || {
      enabled: true,
      applyToAllBlocks: true,
      enableCountUp: true,
      enableTyping: true,
      respectReducedMotion: true,
      animateOnce: true,
      viewportOffsetPercent: 15,
      defaultDurationMs: 550,
      defaultDelayMs: 0,
      presets: [],
    };
    if (!Array.isArray(s.animations.presets)) s.animations.presets = [];
    s.megaMenu = s.megaMenu || {
      enabled: false,
      mobileBreakpoint: 1024,
      defaultTrigger: 'hover',
      closeOnOutsideClick: true,
      menus: [],
    };
    if (!Array.isArray(s.megaMenu.menus)) s.megaMenu.menus = [];
    s.megaMenu.menus = s.megaMenu.menus.map(function (m) {
      if (!m || typeof m !== 'object') return m;
      m.displayMode = m.displayMode || 'horizontal';
      m.headerBehavior = Object.assign({
        sticky: false,
        stickyOffsetPx: 0,
        transparentOverHero: false,
        solidBgOnScroll: '#ffffff',
        sidebarSide: 'left',
        iconRailWidthPx: 72,
        pushContent: true,
        smoothScroll: true,
        scrollSpy: true,
      }, m.headerBehavior || {});
      m.logos = Object.assign({
        defaultUrl: '',
        altLogoUrl: '',
        altText: '',
        maxHeightPx: 36,
      }, m.logos || {});
      return m;
    });
    s.performance = Object.assign({
      minifyAssets: true,
      smartInlineCss: true,
      inlineCssThresholdKb: 16,
      conditionalFrontendCss: true,
      disableEmojis: true,
      cleanHeadTags: true,
      disableEmbeds: false,
      dequeueDashiconsGuests: false,
      disableXmlRpc: false,
      removeClassicThemeStyles: false,
      speculationRulesEnabled: true,
      speculationMode: 'prefetch',
      speculationEagerness: 'conservative',
      speculationExcludePaths: [],
      asyncImageDecoding: true,
      smartLazyAndLcp: true,
      lcpSkipCount: 1,
      preconnectOrigins: [],
      dnsPrefetchOrigins: [],
      preloadImages: [],
      dequeueJqueryMigrate: false,
      heartbeatFrontendMode: 'default',
      heartbeatEditorMode: 'default',
      heartbeatIntervalSec: 60,
    }, s.performance || {});
    if (!Array.isArray(s.performance.speculationExcludePaths)) s.performance.speculationExcludePaths = [];
    if (!Array.isArray(s.performance.preconnectOrigins)) s.performance.preconnectOrigins = [];
    if (!Array.isArray(s.performance.dnsPrefetchOrigins)) s.performance.dnsPrefetchOrigins = [];
    if (!Array.isArray(s.performance.preloadImages)) s.performance.preloadImages = [];
    s.updater = Object.assign({
      enabled: false,
      primarySource: 'drive',
      autoFallback: true,
      driveFolderId: '',
      driveFolderName: '',
      manifestFileId: '',
      manifestUrl: '',
      latestZipFileId: '',
      keepVersionedArchives: true,
      releaseNotes: '',
      lastPublishedVersion: '',
      lastPublishedAt: '',
      lastPublishedSha256: '',
      githubRepo: '',
      githubTagPrefix: 'v',
      githubIncludePrereleases: false,
      githubAssetPattern: '',
      githubUploadVersionedArchive: true,
      requireSha256: false,
      lastGithubReleaseTag: '',
      lastGithubReleaseUrl: '',
      lastGithubPublishedAt: '',
      lastGithubSha256: '',
    }, s.updater || {});
    s.companionModules = Array.isArray(s.companionModules) ? s.companionModules : [];
    s.themeCompat = Object.assign({
      isolationMode: 'balanced',
      inheritThemeJsonTokens: true,
      enableBodyPortals: true,
      wpautopGuard: true,
      dynamicRehydration: true,
      themeAwareAlignment: true,
      stickyOffsetMode: 'auto',
      stickyOffsetPx: 0,
    }, s.themeCompat || {});
    delete s.forms;
    return s;
  }

  function ToggleBtn(props) {
    return el(
      'button',
      {
        type: 'button',
        role: 'switch',
        'aria-checked': Boolean(props.checked),
        onClick: function () { props.onChange(!props.checked); },
        className: 'bc-btn bc-btn-sm' + (props.checked ? ' bc-btn-on' : ''),
      },
      props.checked ? (props.onLabel || 'Enabled') : (props.offLabel || 'Disabled')
    );
  }

  function AdminApp() {
    var _tab = useState(boot.initialTab || 'overview');
    var activeTab = _tab[0];
    var setActiveTab = _tab[1];

    var _cfg = useState(function () { return normalizeSettings(boot.settings); });
    var config = _cfg[0];
    var setConfigState = _cfg[1];

    var _dirty = useState(false);
    var isDirty = _dirty[0];
    var setIsDirty = _dirty[1];

    var _saving = useState(false);
    var isSaving = _saving[0];
    var setIsSaving = _saving[1];

    var _notice = useState(null);
    var notice = _notice[0];
    var setNotice = _notice[1];

    var _quarantined = useState(Array.isArray(boot.quarantined) ? boot.quarantined : []);
    var quarantined = _quarantined[0];
    var setQuarantined = _quarantined[1];

    var _updaterStatus = useState(null);
    var updaterStatus = _updaterStatus[0];
    var setUpdaterStatus = _updaterStatus[1];

    var _updaterBusy = useState(false);
    var updaterBusy = _updaterBusy[0];
    var setUpdaterBusy = _updaterBusy[1];

    var _companionList = useState(null);
    var companionList = _companionList[0];
    var setCompanionList = _companionList[1];

    var _companionLoading = useState(false);
    var companionLoading = _companionLoading[0];
    var setCompanionLoading = _companionLoading[1];

    var _companionBusyId = useState('');
    var companionBusyId = _companionBusyId[0];
    var setCompanionBusyId = _companionBusyId[1];

    var _companionEditId = useState('');
    var companionEditId = _companionEditId[0];
    var setCompanionEditId = _companionEditId[1];

    var _updaterTokenDraft = useState('');
    var updaterTokenDraft = _updaterTokenDraft[0];
    var setUpdaterTokenDraft = _updaterTokenDraft[1];

    var _companionTokenDraft = useState('');
    var companionTokenDraft = _companionTokenDraft[0];
    var setCompanionTokenDraft = _companionTokenDraft[1];

    var _companionTokenInfo = useState({ hasToken: false, source: 'none', constant: 'BLOCKCRAFT_COMPANION_GITHUB_TOKEN' });
    var companionTokenInfo = _companionTokenInfo[0];
    var setCompanionTokenInfo = _companionTokenInfo[1];

    var _companionDraft = useState({ manifestUrl: '', repoUrl: '', primarySource: 'drive', autoFallback: true, githubIncludePrereleases: false, autoCheckUpdates: true, enabled: true });
    var companionDraft = _companionDraft[0];
    var setCompanionDraft = _companionDraft[1];

    var _guardPolicy = useState(
      (config && config.conflictGuard) || {
        enabled: true,
        autoCheckOnManifestRefresh: true,
        blockCriticalOnUpdate: true,
        warnMediumWithOverride: true,
        checkGutenbergSchema: true,
        checkEnvAndZip: true,
        checkManagerAndPerformance: true,
        checkAssetsAndSnippets: true,
      }
    );
    var guardPolicy = _guardPolicy[0];
    var setGuardPolicy = _guardPolicy[1];

    var _companionAuditBusy = useState(false);
    var companionAuditBusy = _companionAuditBusy[0];
    var setCompanionAuditBusy = _companionAuditBusy[1];

    var _companionAuditOpenId = useState('');
    var companionAuditOpenId = _companionAuditOpenId[0];
    var setCompanionAuditOpenId = _companionAuditOpenId[1];

    var _companionGuardConfigOpen = useState(false);
    var companionGuardConfigOpen = _companionGuardConfigOpen[0];
    var setCompanionGuardConfigOpen = _companionGuardConfigOpen[1];

    var _companionOverridePrompt = useState(null);
    var companionOverridePrompt = _companionOverridePrompt[0];
    var setCompanionOverridePrompt = _companionOverridePrompt[1];

    // Local selection states
    var _styleId = useState(config.globalStyles[0] ? config.globalStyles[0].id : '');
    var selectedStyleId = _styleId[0];
    var setSelectedStyleId = _styleId[1];

    var _themeId = useState(config.blockThemes && config.blockThemes[0] ? config.blockThemes[0].id : 'builtin-soft-card');
    var selectedThemeId = _themeId[0];
    var setSelectedThemeId = _themeId[1];

    var _bp = useState('base');
    var styleBp = _bp[0];
    var setStyleBp = _bp[1];

    var _blockFilter = useState('all');
    var blockFilter = _blockFilter[0];
    var setBlockFilter = _blockFilter[1];

    var _blockSourceFilter = useState('all');
    var blockSourceFilter = _blockSourceFilter[0];
    var setBlockSourceFilter = _blockSourceFilter[1];

    var _blockSearch = useState('');
    var blockSearch = _blockSearch[0];
    var setBlockSearch = _blockSearch[1];

    var _bmSearch = useState('');
    var bmSearch = _bmSearch[0];
    var setBmSearch = _bmSearch[1];

    var _cbId = useState(config.customBlocks[0] ? config.customBlocks[0].id : '');
    var selectedCbId = _cbId[0];
    var setSelectedCbId = _cbId[1];

    var _snipId = useState(config.snippets[0] ? config.snippets[0].id : '');
    var selectedSnipId = _snipId[0];
    var setSelectedSnipId = _snipId[1];

    // Performance local UI states
    var _perfPreconnect = useState('');
    var perfPreconnectDraft = _perfPreconnect[0];
    var setPerfPreconnectDraft = _perfPreconnect[1];

    var _perfPreload = useState('');
    var perfPreloadDraft = _perfPreload[0];
    var setPerfPreloadDraft = _perfPreload[1];

    var _perfExclude = useState('');
    var perfExcludeDraft = _perfExclude[0];
    var setPerfExcludeDraft = _perfExclude[1];

    var _importText = useState('');
    var importText = _importText[0];
    var setImportText = _importText[1];

    var _confirmReset = useState(false);
    var confirmReset = _confirmReset[0];
    var setConfirmReset = _confirmReset[1];

    var _newCatSlug = useState('');
    var newCatSlug = _newCatSlug[0];
    var setNewCatSlug = _newCatSlug[1];

    var _newCatTitle = useState('');
    var newCatTitle = _newCatTitle[0];
    var setNewCatTitle = _newCatTitle[1];

    // Mega Menu builder local states
    var _mmId = useState(config.megaMenu.menus[0] ? config.megaMenu.menus[0].id : '');
    var selectedMmId = _mmId[0];
    var setSelectedMmId = _mmId[1];

    var _mmSub = useState('builder');
    var mmSubTab = _mmSub[0];
    var setMmSubTab = _mmSub[1];

    var _mmItemId = useState('');
    var selectedMmItemId = _mmItemId[0];
    var setSelectedMmItemId = _mmItemId[1];

    var _mmTabIdx = useState(0);
    var selectedMmTabIdx = _mmTabIdx[0];
    var setSelectedMmTabIdx = _mmTabIdx[1];

    var _mmDrag = useState(null);
    var mmDrag = _mmDrag[0];
    var setMmDrag = _mmDrag[1];

    var _mmDropCol = useState('');
    var mmDropCol = _mmDropCol[0];
    var setMmDropCol = _mmDropCol[1];

    function updateConfig(updater) {
      setConfigState(function (prev) {
        var next = typeof updater === 'function' ? updater(prev) : updater;
        return normalizeSettings(next);
      });
      setIsDirty(true);
    }

    function showNotice(type, text) {
      setNotice({ type: type, text: text });
    }

    function handleSave(overrideConfig) {
      var toSave = overrideConfig ? normalizeSettings(overrideConfig) : config;
      setIsSaving(true);
      apiRequest('/settings', 'POST', toSave)
        .then(function (res) {
          setConfigState(normalizeSettings(res.settings || toSave));
          setQuarantined(Array.isArray(res.quarantined) ? res.quarantined : []);
          setIsDirty(false);
          var r = res.syncReport || {};
          var msg = 'Settings saved. Global Styles CSS ' +
            (r.cssFileWritten ? 'compiled to uploads' : 'served inline') +
            ' · ' + (r.snippetsWritten || 0) + ' flat-file snippets synced.';
          showNotice('success', msg);
        })
        .catch(function (err) {
          showNotice('error', 'Save failed: ' + err.message);
        })
        .finally(function () {
          setIsSaving(false);
        });
    }

    function handleReset() {
      setIsSaving(true);
      setConfirmReset(false);
      apiRequest('/reset', 'POST', {})
        .then(function (res) {
          var next = normalizeSettings(res.settings);
          setConfigState(next);
          setQuarantined(Array.isArray(res.quarantined) ? res.quarantined : []);
          setIsDirty(false);
          showNotice('success', 'Restored bundled BlockCraft Pro defaults and recompiled assets.');
        })
        .catch(function (err) {
          showNotice('error', 'Reset failed: ' + err.message);
        })
        .finally(function () {
          setIsSaving(false);
        });
    }

    function handleUnquarantine(slug) {
      setIsSaving(true);
      apiRequest('/snippets/unquarantine', 'POST', { slug: slug || '' })
        .then(function (res) {
          if (res.settings) setConfigState(normalizeSettings(res.settings));
          setQuarantined(Array.isArray(res.quarantined) ? res.quarantined : []);
          showNotice('success', slug ? 'Restored snippet "' + slug + '" from quarantine.' : 'Restored all quarantined snippets.');
        })
        .catch(function (err) {
          showNotice('error', 'Recovery failed: ' + err.message);
        })
        .finally(function () {
          setIsSaving(false);
        });
    }

    function handleDownloadJson() {
      var blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = (boot.pluginSlug || 'blockcraft') + '-pro-settings.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotice('success', 'Downloaded JSON backup compatible with BlockCraft Pro Studio.');
    }

    function handleImportJsonText(raw) {
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.coreBlocks)) {
          showNotice('error', 'Invalid JSON: missing coreBlocks array.');
          return;
        }
        handleSave(parsed);
        setImportText('');
      } catch (e) {
        showNotice('error', 'Invalid JSON syntax: ' + e.message);
      }
    }

    function copyToClipboard(text, label) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showNotice('success', label + ' copied to clipboard.');
        }).catch(function () {
          showNotice('warning', 'Copy manually: ' + text);
        });
      } else {
        showNotice('warning', 'Copy manually: ' + text);
      }
    }

    useEffect(function () {
      function onKey(e) {
        if ((e.metaKey || e.ctrlKey) && e.key === 's') {
          e.preventDefault();
          handleSave();
        }
      }
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    });

    // Computed counts
    var activeCoreCount = config.coreBlocks.filter(function (b) { return b.enabled; }).length;
    var disabledBmCount = config.blockManager.blocks.filter(function (b) { return !b.enabled; }).length;
    var activeSnipCount = config.snippets.filter(function (s) { return s.status === 'published'; }).length;

    // -------------------------------------------------------------------------
    // TAB 1: OVERVIEW
    // -------------------------------------------------------------------------
    function renderOverview() {
      return el('div', null,
        quarantined.length > 0 && el('div', { className: 'bc-banner is-warning' },
          el('div', null,
            el('strong', null, quarantined.length + ' Code Snippet(s) Quarantined: '),
            quarantined.map(function (q) { return q.slug + (q.lastError ? ' (' + q.lastError + ')' : ''); }).join(' · ')
          ),
          el('button', {
            type: 'button',
            className: 'bc-btn bc-btn-sm',
            onClick: function () { handleUnquarantine(''); },
          }, 'Restore All Quarantined')
        ),
        el('div', { className: 'bc-grid-4' },
          el('button', { type: 'button', className: 'bc-kpi', onClick: function () { setActiveTab('blocks-styles'); } },
            el('div', { className: 'bc-kpi-label' }, 'Blocks & Global Styles'),
            el('div', { className: 'bc-kpi-value' }, activeCoreCount + ' / ' + config.coreBlocks.length),
            el('div', { className: 'bc-kpi-sub' }, config.globalStyles.length + ' classes · ' + config.designTokens.length + ' tokens')
          ),
          el('button', { type: 'button', className: 'bc-kpi', onClick: function () { setActiveTab('animations'); } },
            el('div', { className: 'bc-kpi-label' }, 'Animations & Overlays'),
            el('div', { className: 'bc-kpi-value' }, config.animations.presets.length + ' presets'),
            el('div', { className: 'bc-kpi-sub' }, config.overlays.length + ' overlays · ' + config.conditions.length + ' conditions')
          ),
          el('button', { type: 'button', className: 'bc-kpi', onClick: function () { setActiveTab('custom-blocks'); } },
            el('div', { className: 'bc-kpi-label' }, 'Custom Blocks & Meta'),
            el('div', { className: 'bc-kpi-value' }, config.customBlocks.length + ' blocks'),
            el('div', { className: 'bc-kpi-sub' }, config.fieldGroups.length + ' field groups · ' + disabledBmCount + ' hidden blocks')
          ),
          el('button', { type: 'button', className: 'bc-kpi', onClick: function () { setActiveTab('snippets'); } },
            el('div', { className: 'bc-kpi-label' }, 'Flat-File Code Snippets'),
            el('div', { className: 'bc-kpi-value' }, activeSnipCount + ' / ' + config.snippets.length),
            el('div', { className: 'bc-kpi-sub' }, 'Zero DB queries · Auto quarantine')
          )
        ),
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Unified 5-in-1 WordPress Control Panel'),
              el('p', { className: 'bc-card-sub' }, 'Every option from BlockCraft Pro Studio is editable right here. Saving automatically recompiles Global Styles CSS, Custom Block scoped assets, and flat-file snippets.')
            ),
            el('div', { className: 'bc-row' },
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () { copyToClipboard(boot.safeModeUrl || '', 'Safe Mode URL'); },
              }, 'Copy Safe Mode URL'),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: handleDownloadJson,
              }, 'Download JSON Backup')
            )
          ),
          el('div', { className: 'bc-grid-3' },
            [
              { tab: 'blocks-styles', title: 'Blocks & Global Styles', desc: 'Toggle structural & interactive blocks, edit CSS tokens, and manage responsive Global Style classes.' },
              { tab: 'mega-menu', title: 'Responsive Mega Menu', desc: 'Disabled by default (uses theme nav). Build multi-column, sidebar tab, featured split, and flyout menus with a mobile swipe drawer.' },
              { tab: 'conditions-overlays', title: 'Conditions & Overlays', desc: 'Build shared AND/OR visibility rules and configure Modal, Drawer, Mega-Menu, and Popover panels.' },
              { tab: 'animations', title: 'Lightweight Animations', desc: 'Configure universal Gutenberg entrance animations, Count-Up, Typing Text, and Quick Presets.' },
              { tab: 'block-manager', title: 'Block Manager', desc: 'Disable core or third-party blocks, hide embed variations & core patterns, and switch block categories.' },
              { tab: 'custom-blocks', title: 'Custom Blocks Pro & Meta', desc: 'Create visual custom blocks with 30 field types, conditional logic, scoped CSS/JS, and Post Meta groups.' },
              { tab: 'snippets', title: 'Flat-File Code Snippets', desc: 'Author zero-DB PHP, HTML, CSS, and JS snippets with shared Conditions, shortcodes, and quarantine recovery.' },
              { tab: 'performance', title: 'Performance & Speed', desc: 'Smart inline CSS, minification, WP bloat cleanup, Speculation Rules prefetch, LCP hints, and Heartbeat controls.' },
            ].map(function (item) {
              return el('div', { key: item.tab, className: 'bc-subbox', style: { marginBottom: 0 } },
                el('div', { style: { fontWeight: 600, marginBottom: '4px' } }, item.title),
                el('div', { style: { fontSize: '12px', color: '#64748b', marginBottom: '10px' } }, item.desc),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  onClick: function () { setActiveTab(item.tab); },
                }, 'Configure →')
              );
            })
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 2: BLOCKS & GLOBAL STYLES
    // -------------------------------------------------------------------------
    function renderBlocksAndStyles() {
      var groupLabelMap = {
        'core-layout': 'Core Layout',
        'pro-interactive': 'Pro Interactive',
        'content-marketing': 'Content & Marketing',
        'dynamic-media': 'Media & Dynamic',
      };
      var groupCounts = { 'core-layout': 0, 'pro-interactive': 0, 'content-marketing': 0, 'dynamic-media': 0 };
      var ebCount = 0;
      var uniqueCount = 0;
      config.coreBlocks.forEach(function (b) {
        if (groupCounts.hasOwnProperty(b.group)) groupCounts[b.group]++;
        if (b.source === 'blockcraft-unique') uniqueCount++;
        else ebCount++;
      });
      var bq = String(blockSearch || '').trim().toLowerCase();
      var visibleBlocks = config.coreBlocks.filter(function (b) {
        if (blockFilter !== 'all' && b.group !== blockFilter) return false;
        var src = b.source === 'blockcraft-unique' ? 'blockcraft-unique' : 'essential-blocks';
        if (blockSourceFilter !== 'all' && src !== blockSourceFilter) return false;
        if (!bq) return true;
        return String(b.name || '').toLowerCase().indexOf(bq) !== -1
          || String(b.slug || '').toLowerCase().indexOf(bq) !== -1
          || String(b.description || '').toLowerCase().indexOf(bq) !== -1;
      });
      var selectedStyle = config.globalStyles.find(function (s) { return s.id === selectedStyleId; }) || config.globalStyles[0];

      function updateStyle(mutator) {
        if (!selectedStyle) return;
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.globalStyles = next.globalStyles.map(function (s) {
            return s.id === selectedStyle.id ? mutator(s) : s;
          });
          return next;
        });
      }

      return el('div', null,
        // Core Blocks
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Built-In Gutenberg Blocks (' + activeCoreCount + '/' + config.coreBlocks.length + ')'),
              el('p', { className: 'bc-card-sub' }, ebCount + ' Essential Blocks + ' + uniqueCount + ' BlockCraft Unique · 58 Instant Native & InnerBlocks · 15 Live WP/Woo Query · 3-Tab General/Style/Advanced Inspector.')
            ),
            el('div', { className: 'bc-row', style: { gap: '8px' } },
              el('input', {
                type: 'search',
                className: 'bc-input',
                style: { width: '180px', minHeight: '34px', fontSize: '12px' },
                placeholder: 'Filter blocks…',
                value: blockSearch,
                onChange: function (e) { setBlockSearch(e.target.value); },
              }),
              el('div', { className: 'bc-row', style: { gap: '6px' } },
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  onClick: function () {
                    var ids = {};
                    visibleBlocks.forEach(function (vb) { ids[vb.id] = true; });
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.coreBlocks = next.coreBlocks.map(function (item) {
                        return ids[item.id] ? Object.assign({}, item, { enabled: true }) : item;
                      });
                      return next;
                    });
                  },
                }, 'Enable Visible'),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  onClick: function () {
                    var ids = {};
                    visibleBlocks.forEach(function (vb) { ids[vb.id] = true; });
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.coreBlocks = next.coreBlocks.map(function (item) {
                        return ids[item.id] ? Object.assign({}, item, { enabled: false }) : item;
                      });
                      return next;
                    });
                  },
                }, 'Disable Visible')
              ),
              el('div', { className: 'bc-seg', style: { flexWrap: 'wrap' } },
                [
                  ['all', 'All Sources (' + config.coreBlocks.length + ')'],
                  ['essential-blocks', 'Essential Blocks (' + ebCount + ')'],
                  ['blockcraft-unique', 'BlockCraft Unique (' + uniqueCount + ')'],
                ].map(function (pair) {
                  return el('button', {
                    key: pair[0],
                    type: 'button',
                    className: blockSourceFilter === pair[0] ? 'is-active' : '',
                    onClick: function () { setBlockSourceFilter(pair[0]); },
                  }, pair[1]);
                })
              ),
              el('div', { className: 'bc-seg', style: { flexWrap: 'wrap' } },
                [
                  ['all', 'All (' + config.coreBlocks.length + ')'],
                  ['core-layout', 'Layout (' + groupCounts['core-layout'] + ')'],
                  ['pro-interactive', 'Interactive (' + groupCounts['pro-interactive'] + ')'],
                  ['content-marketing', 'Content (' + groupCounts['content-marketing'] + ')'],
                  ['dynamic-media', 'Media (' + groupCounts['dynamic-media'] + ')'],
                ].map(function (pair) {
                  return el('button', {
                    key: pair[0],
                    type: 'button',
                    className: blockFilter === pair[0] ? 'is-active' : '',
                    onClick: function () { setBlockFilter(pair[0]); },
                  }, pair[1]);
                })
              )
            )
          ),
          el('div', { className: 'bc-table-wrap' },
            el('table', { className: 'bc-table' },
              el('thead', null, el('tr', null,
                el('th', null, 'Block'),
                el('th', null, 'Editor Mode & Group'),
                el('th', null, 'Description'),
                el('th', { style: { textAlign: 'right' } }, 'Status')
              )),
              el('tbody', null, visibleBlocks.map(function (b) {
                var shortSlug = b.slug && b.slug.indexOf('/') !== -1 ? b.slug.split('/').pop() : b.slug;
                var isSsr = ['query', 'looper', 'navigation', 'breadcrumb', 'page-list', 'post-grid', 'post-tab', 'post-carousel', 'taxonomy', 'woo-product-grid', 'woo-product-carousel', 'wc-add-to-cart', 'wc-comparison', 'leaflet-map', 'lottie'].indexOf(shortSlug) !== -1;
                var isInner = ['element', 'row', 'flex-container', 'off-canvas', 'modal'].indexOf(shortSlug) !== -1;
                var modeTxt = isInner ? 'EB InnerBlocks · 3-Tab Inspector' : (isSsr ? 'EB Live WP Query · 3-Tab Inspector' : 'EB Native Canvas · 3-Tab Inspector');
                var isUnique = b.source === 'blockcraft-unique';
                return el('tr', { key: b.id },
                  el('td', null,
                    el('div', { style: { fontWeight: 600 } }, b.name),
                    el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#64748b' } },
                      b.slug + ' · ' + (isUnique ? 'BlockCraft Unique' : 'Essential Blocks')
                    )
                  ),
                  el('td', null,
                    el('div', { style: { fontSize: '12px', fontWeight: 600, color: '#1e293b' } }, modeTxt),
                    el('div', { style: { fontSize: '11px', color: '#64748b' } }, groupLabelMap[b.group] || 'Core Layout')
                  ),
                  el('td', { style: { color: '#475569', fontSize: '12px' } }, b.description),
                  el('td', { style: { textAlign: 'right' } },
                    el(ToggleBtn, {
                      checked: Boolean(b.enabled),
                      onChange: function (val) {
                        updateConfig(function (prev) {
                          var next = deepClone(prev);
                          next.coreBlocks = next.coreBlocks.map(function (item) {
                            return item.id === b.id ? Object.assign({}, item, { enabled: val }) : item;
                          });
                          return next;
                        });
                      },
                    })
                  )
                );
              }))
            )
          )
        ),

        // Design Tokens
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Design Tokens (:root CSS Variables)'),
              el('p', { className: 'bc-card-sub' }, 'Compiled automatically into the live site stylesheet on save.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () {
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.designTokens.push({
                    id: 'tok-' + Date.now(),
                    name: 'Custom Token',
                    variable: '--bc-custom-' + (next.designTokens.length + 1),
                    value: '#2563eb',
                    category: 'color',
                  });
                  return next;
                });
              },
            }, '+ Add Token')
          ),
          config.designTokens.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No CSS custom property tokens defined yet. Click "+ Add Token" to add :root variables.')
            : el('div', { className: 'bc-grid-3' },
            config.designTokens.map(function (tok) {
              return el('div', { key: tok.id, className: 'bc-subbox', style: { marginBottom: 0 } },
                el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '8px' } },
                  el('input', {
                    type: 'text',
                    className: 'bc-input',
                    style: { flex: 1, minHeight: '30px' },
                    value: tok.name || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.designTokens = next.designTokens.map(function (t) { return t.id === tok.id ? Object.assign({}, t, { name: v }) : t; });
                        return next;
                      });
                    },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.designTokens = next.designTokens.filter(function (t) { return t.id !== tok.id; });
                        return next;
                      });
                    },
                  }, '×')
                ),
                el('div', { className: 'bc-row' },
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    style: { flex: 1, minHeight: '30px', fontSize: '12px' },
                    value: tok.variable || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.designTokens = next.designTokens.map(function (t) { return t.id === tok.id ? Object.assign({}, t, { variable: v }) : t; });
                        return next;
                      });
                    },
                  }),
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    style: { width: '96px', minHeight: '30px', fontSize: '12px' },
                    value: tok.value || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.designTokens = next.designTokens.map(function (t) { return t.id === tok.id ? Object.assign({}, t, { value: v }) : t; });
                        return next;
                      });
                    },
                  })
                )
              );
            })
          )
        ),

        // Block Themes (8 Built-In + Live-Synced Custom Themes — Mirrored with Studio)
        (function renderBlockThemesCard() {
          var builtinThemes = ${JSON.stringify(BUILTIN_BLOCK_THEMES)};
          var customThemes = Array.isArray(config.blockThemes) ? config.blockThemes : [];
          var selCustom = customThemes.find(function (t) { return t.id === selectedThemeId; }) || null;
          var previewTheme = selCustom || builtinThemes.find(function (t) { return t.id === selectedThemeId; }) || builtinThemes[1];
          var shadowCssMap = {
            none: 'none',
            soft: '0 6px 20px rgba(15,23,42,.07)',
            elevated: '0 14px 34px rgba(15,23,42,.14)',
            strong: '0 22px 48px rgba(15,23,42,.22)',
            crisp: '4px 4px 0 rgba(15,23,42,.12)',
          };
          var fontCssMap = {
            inherit: 'inherit',
            sans: 'system-ui,-apple-system,sans-serif',
            serif: 'Georgia,"Times New Roman",serif',
            mono: 'ui-monospace,SFMono-Regular,Menlo,monospace',
          };

          function addCustomTheme(seed) {
            var idx = customThemes.length + 1;
            var baseName = seed ? (seed.name + ' Custom') : ('Brand Theme ' + idx);
            var slug = String(baseName).toLowerCase().replace(new RegExp('[^a-z0-9]+', 'g'), '-').replace(new RegExp('^-+|-+$', 'g'), '') || ('theme-' + idx);
            if (customThemes.some(function (x) { return x.slug === slug; })) slug = slug + '-' + idx;
            var created = {
              id: 'custom-theme-' + Date.now(),
              slug: slug,
              name: baseName,
              description: seed ? ('Customized from ' + seed.name + '. Live-synced across all blocks.') : 'Live-synced custom block theme.',
              isBuiltIn: false,
              mode: (seed && seed.mode) || 'light',
              surfaceBg: (seed && seed.surfaceBg) || '#f8fafc',
              cardBg: (seed && seed.cardBg) || '#ffffff',
              textColor: (seed && seed.textColor) || '#0f172a',
              mutedColor: (seed && seed.mutedColor) || '#475569',
              accentColor: (seed && seed.accentColor) || '#2563eb',
              buttonTextColor: (seed && seed.buttonTextColor) || '#ffffff',
              borderColor: (seed && seed.borderColor) || '#cbd5e1',
              borderWidth: (seed && seed.borderWidth !== undefined) ? seed.borderWidth : 1,
              borderRadius: (seed && seed.borderRadius !== undefined) ? seed.borderRadius : 12,
              shadow: (seed && seed.shadow) || 'soft',
              padding: (seed && seed.padding !== undefined) ? seed.padding : 24,
              layoutVariant: (seed && seed.layoutVariant) || 'default',
              fontStyle: (seed && seed.fontStyle) || 'sans',
              gradientEnabled: Boolean(seed && seed.gradientEnabled),
              gradientEnd: (seed && seed.gradientEnd) || '#0f172a',
              hoverEffect: (seed && seed.hoverEffect) || 'lift',
            };
            updateConfig(function (prev) {
              var next = deepClone(prev);
              next.blockThemes = Array.isArray(next.blockThemes) ? next.blockThemes : [];
              next.blockThemes.push(created);
              return next;
            });
            setSelectedThemeId(created.id);
          }

          function patchCustomTheme(id, patch) {
            updateConfig(function (prev) {
              var next = deepClone(prev);
              next.blockThemes = (next.blockThemes || []).map(function (t) {
                return t.id === id ? Object.assign({}, t, patch, { isBuiltIn: false }) : t;
              });
              return next;
            });
          }

          var prevBg = previewTheme.gradientEnabled
            ? ('linear-gradient(135deg,' + previewTheme.surfaceBg + ',' + (previewTheme.gradientEnd || '#0f172a') + ')')
            : previewTheme.surfaceBg;

          return el('div', { className: 'bc-card' },
            el('div', { className: 'bc-card-header' },
              el('div', null,
                el('h2', { className: 'bc-card-title' }, 'Block Themes (' + builtinThemes.length + ' Built-In + ' + customThemes.length + ' Custom)'),
                el('p', { className: 'bc-card-sub' }, 'Full-surface themes available on every block in Gutenberg. Editing a Custom Theme live-syncs across all blocks using it.')
              ),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-primary bc-btn-sm',
                onClick: function () { addCustomTheme(null); },
              }, '+ New Custom Theme')
            ),
            el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: '10px', marginBottom: '16px' } },
              builtinThemes.map(function (th) {
                var isSel = previewTheme.id === th.id;
                var swBg = th.gradientEnabled ? ('linear-gradient(135deg,' + th.surfaceBg + ',' + th.gradientEnd + ')') : th.surfaceBg;
                return el('div', {
                  key: th.id,
                  style: {
                    border: isSel ? '2px solid #2563eb' : '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '10px',
                    background: isSel ? '#eff6ff' : '#fff',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px',
                  },
                },
                  el('div', { style: { cursor: 'pointer' }, onClick: function () { setSelectedThemeId(th.id); } },
                    el('div', {
                      style: {
                        height: '44px',
                        borderRadius: '6px',
                        background: swBg,
                        border: th.borderWidth > 0 ? (Math.min(2, th.borderWidth) + 'px solid ' + th.borderColor) : '1px solid rgba(15,23,42,.1)',
                        padding: '8px',
                        boxSizing: 'border-box',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        marginBottom: '8px',
                      },
                    },
                      el('span', { style: { display: 'block', height: '4px', width: '65%', borderRadius: '2px', background: th.textColor } }),
                      el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                        el('span', { style: { display: 'block', height: '3px', width: '40%', borderRadius: '2px', background: th.mutedColor, opacity: 0.75 } }),
                        el('span', { style: { display: 'block', height: '8px', width: '24px', borderRadius: '3px', background: th.accentColor } })
                      )
                    ),
                    el('div', { style: { fontWeight: 700, fontSize: '12.5px', color: '#0f172a' } }, th.name),
                    el('div', { style: { fontSize: '11px', color: '#64748b', marginTop: '2px' } }, th.mode + ' · ' + th.layoutVariant)
                  ),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm',
                    onClick: function () { addCustomTheme(th); },
                  }, 'Duplicate to Custom')
                );
              })
            ),
            el('div', { className: 'bc-split' },
              el('div', { className: 'bc-list' },
                customThemes.length === 0
                  ? el('div', { style: { padding: '16px', fontSize: '12px', color: '#64748b', textAlign: 'center' } }, 'No custom themes yet. Click Duplicate on any built-in theme or + New Custom Theme above.')
                  : customThemes.map(function (ct) {
                      return el('div', {
                        key: ct.id,
                        className: 'bc-list-item' + (selCustom && selCustom.id === ct.id ? ' is-selected' : ''),
                        onClick: function () { setSelectedThemeId(ct.id); },
                      },
                        el('div', null,
                          el('div', { style: { fontWeight: 600 } }, ct.name),
                          el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#2563eb' } }, '.bc-preset-custom-' + ct.slug)
                        ),
                        el('button', {
                          type: 'button',
                          className: 'bc-btn bc-btn-sm bc-btn-danger',
                          onClick: function (e) {
                            e.stopPropagation();
                            updateConfig(function (prev) {
                              var next = deepClone(prev);
                              next.blockThemes = (next.blockThemes || []).filter(function (x) { return x.id !== ct.id; });
                              return next;
                            });
                            setSelectedThemeId('builtin-clean');
                          },
                        }, '×')
                      );
                    })
              ),
              el('div', null,
                selCustom && el('div', { style: { marginBottom: '14px' } },
                  el('div', { className: 'bc-grid-3' },
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Theme Name'),
                      el('input', {
                        type: 'text',
                        className: 'bc-input',
                        value: selCustom.name || '',
                        onChange: function (e) { patchCustomTheme(selCustom.id, { name: e.target.value }); },
                      })
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Theme Slug'),
                      el('input', {
                        type: 'text',
                        className: 'bc-input bc-mono',
                        value: selCustom.slug || '',
                        onChange: function (e) {
                          var s = String(e.target.value || '').toLowerCase().replace(new RegExp('[^a-z0-9-]+', 'g'), '-').replace(new RegExp('^-+|-+$', 'g'), '');
                          patchCustomTheme(selCustom.id, { slug: s || 'custom' });
                        },
                      })
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Surface Mode'),
                      el('select', {
                        className: 'bc-select',
                        value: selCustom.mode || 'light',
                        onChange: function (e) { patchCustomTheme(selCustom.id, { mode: e.target.value }); },
                      },
                        el('option', { value: 'light' }, 'Light'),
                        el('option', { value: 'dark' }, 'Dark')
                      )
                    )
                  ),
                  el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: '8px', marginBottom: '12px' } },
                    [
                      ['surfaceBg', 'Surface Bg'],
                      ['cardBg', 'Card Bg'],
                      ['textColor', 'Text'],
                      ['mutedColor', 'Muted'],
                      ['accentColor', 'Accent'],
                      ['buttonTextColor', 'Btn Text'],
                      ['borderColor', 'Border'],
                      ['gradientEnd', 'Grad End'],
                    ].map(function (pair) {
                      return el('label', { key: pair[0], style: { fontSize: '11px', fontWeight: 600, color: '#475569', display: 'flex', flexDirection: 'column', gap: '4px' } },
                        pair[1],
                        el('input', {
                          type: 'color',
                          value: selCustom[pair[0]] || '#ffffff',
                          style: { width: '100%', height: '30px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff', padding: '2px' },
                          onChange: function (e) {
                            var p = {};
                            p[pair[0]] = e.target.value;
                            patchCustomTheme(selCustom.id, p);
                          },
                        })
                      );
                    })
                  ),
                  el('div', { className: 'bc-grid-3' },
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Shadow'),
                      el('select', {
                        className: 'bc-select',
                        value: selCustom.shadow || 'soft',
                        onChange: function (e) { patchCustomTheme(selCustom.id, { shadow: e.target.value }); },
                      },
                        el('option', { value: 'none' }, 'None'),
                        el('option', { value: 'soft' }, 'Soft'),
                        el('option', { value: 'elevated' }, 'Elevated'),
                        el('option', { value: 'strong' }, 'Strong'),
                        el('option', { value: 'crisp' }, 'Crisp')
                      )
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Layout Rhythm'),
                      el('select', {
                        className: 'bc-select',
                        value: selCustom.layoutVariant || 'default',
                        onChange: function (e) { patchCustomTheme(selCustom.id, { layoutVariant: e.target.value }); },
                      },
                        el('option', { value: 'default' }, 'Default'),
                        el('option', { value: 'centered' }, 'Centered'),
                        el('option', { value: 'horizontal' }, 'Horizontal'),
                        el('option', { value: 'editorial' }, 'Editorial')
                      )
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Hover Motion'),
                      el('select', {
                        className: 'bc-select',
                        value: selCustom.hoverEffect || 'none',
                        onChange: function (e) { patchCustomTheme(selCustom.id, { hoverEffect: e.target.value }); },
                      },
                        el('option', { value: 'none' }, 'None'),
                        el('option', { value: 'lift' }, 'Lift'),
                        el('option', { value: 'glow' }, 'Glow'),
                        el('option', { value: 'scale' }, 'Scale')
                      )
                    )
                  ),
                  el('div', { className: 'bc-grid-3' },
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Border Width (0-6px)'),
                      el('input', {
                        type: 'number',
                        min: 0,
                        max: 6,
                        className: 'bc-input',
                        value: Number(selCustom.borderWidth || 0),
                        onChange: function (e) { patchCustomTheme(selCustom.id, { borderWidth: Number(e.target.value) }); },
                      })
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Radius (0-40px)'),
                      el('input', {
                        type: 'number',
                        min: 0,
                        max: 40,
                        className: 'bc-input',
                        value: Number(selCustom.borderRadius || 0),
                        onChange: function (e) { patchCustomTheme(selCustom.id, { borderRadius: Number(e.target.value) }); },
                      })
                    ),
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Padding (0-64px)'),
                      el('input', {
                        type: 'number',
                        min: 0,
                        max: 64,
                        className: 'bc-input',
                        value: Number(selCustom.padding || 20),
                        onChange: function (e) { patchCustomTheme(selCustom.id, { padding: Number(e.target.value) }); },
                      })
                    )
                  ),
                  el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 600, color: '#334155', marginBottom: '8px' } },
                    el('input', {
                      type: 'checkbox',
                      checked: Boolean(selCustom.gradientEnabled),
                      onChange: function (e) { patchCustomTheme(selCustom.id, { gradientEnabled: e.target.checked }); },
                    }),
                    'Enable diagonal gradient surface'
                  )
                ),
                // Live Preview Stage
                el('div', {
                  style: {
                    padding: '16px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    background: '#f8fafc',
                  },
                },
                  el('div', { style: { fontSize: '11px', fontWeight: 600, color: '#64748b', marginBottom: '10px' } }, 'Live Theme Preview: ' + previewTheme.name),
                  el('div', {
                    style: {
                      background: prevBg,
                      color: previewTheme.textColor,
                      border: previewTheme.borderWidth > 0 ? (previewTheme.borderWidth + 'px solid ' + previewTheme.borderColor) : '0 solid transparent',
                      borderRadius: previewTheme.borderRadius + 'px',
                      boxShadow: shadowCssMap[previewTheme.shadow] || 'none',
                      padding: previewTheme.padding + 'px',
                      fontFamily: fontCssMap[previewTheme.fontStyle] || 'inherit',
                      textAlign: previewTheme.layoutVariant === 'centered' ? 'center' : 'left',
                    },
                  },
                    el('div', { style: { fontWeight: 800, fontSize: '16px', color: previewTheme.textColor, marginBottom: '6px' } }, 'Live-Synced Block Theme Preview'),
                    el('p', { style: { margin: '0 0 12px', fontSize: '12.5px', color: previewTheme.mutedColor } }, 'Surface, inner cards, buttons, borders, and typography update automatically everywhere this theme is selected.'),
                    el('div', { style: { display: 'flex', gap: '8px', justifyContent: previewTheme.layoutVariant === 'centered' ? 'center' : 'flex-start', flexWrap: 'wrap' } },
                      el('span', { style: { display: 'inline-flex', alignItems: 'center', padding: '7px 14px', borderRadius: '6px', background: previewTheme.accentColor, color: previewTheme.buttonTextColor, fontSize: '12px', fontWeight: 600 } }, 'Primary Button'),
                      el('span', { style: { display: 'inline-flex', alignItems: 'center', padding: '7px 14px', borderRadius: '6px', border: '1.5px solid ' + (previewTheme.mode === 'dark' ? previewTheme.borderColor : previewTheme.accentColor), color: previewTheme.mode === 'dark' ? previewTheme.textColor : previewTheme.accentColor, fontSize: '12px', fontWeight: 600 } }, 'Secondary')
                    )
                  )
                )
              )
            )
          );
        })(),

        // Global Styles Editor
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Global Style Classes (' + config.globalStyles.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Reusable responsive CSS classes across Desktop, :hover, Tablet (<=1024px), and Mobile (<=767px).')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                var id = 'gs-' + Date.now();
                var idx = config.globalStyles.length + 1;
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.globalStyles.push({
                    id: id,
                    name: 'Global Class ' + idx,
                    selector: '.bc-style-' + idx,
                    description: 'Reusable style class.',
                    base: { backgroundColor: '#ffffff', color: '#0f172a', padding: '16px 20px', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '15px' },
                    hover: {},
                    tablet: {},
                    mobile: {},
                    customCss: '',
                  });
                  return next;
                });
                setSelectedStyleId(id);
              },
            }, '+ Add Global Style')
          ),
          el('div', { className: 'bc-split' },
            el('div', { className: 'bc-list' },
              config.globalStyles.length === 0
                ? el('div', { style: { padding: '16px', fontSize: '12px', color: '#64748b', textAlign: 'center' } }, 'No global styles yet.')
                : config.globalStyles.map(function (gs) {
                    return el('div', {
                      key: gs.id,
                      className: 'bc-list-item' + (selectedStyle && selectedStyle.id === gs.id ? ' is-selected' : ''),
                      onClick: function () { setSelectedStyleId(gs.id); },
                    },
                      el('div', null,
                        el('div', { style: { fontWeight: 600 } }, gs.name),
                        el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#2563eb' } }, gs.selector)
                      ),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-btn-danger',
                        onClick: function (e) {
                          e.stopPropagation();
                          updateConfig(function (prev) {
                            var next = deepClone(prev);
                            next.globalStyles = next.globalStyles.filter(function (x) { return x.id !== gs.id; });
                            return next;
                          });
                        },
                      }, '×')
                    );
                  })
            ),
            selectedStyle ? el('div', null,
              el('div', { className: 'bc-grid-2' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Style Name'),
                  el('input', {
                    type: 'text',
                    className: 'bc-input',
                    value: selectedStyle.name || '',
                    onChange: function (e) { var v = e.target.value; updateStyle(function (s) { s.name = v; return s; }); },
                  })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'CSS Selector'),
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    value: selectedStyle.selector || '',
                    onChange: function (e) { var v = e.target.value; updateStyle(function (s) { s.selector = v; return s; }); },
                  })
                )
              ),
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '12px' } },
                el('span', { style: { fontSize: '12px', fontWeight: 600, color: '#475569' } }, 'Breakpoint / State Scope'),
                el('div', { className: 'bc-seg' },
                  [['base', 'Desktop Base'], ['hover', ':hover'], ['tablet', 'Tablet <=1024px'], ['mobile', 'Mobile <=767px']].map(function (p) {
                    return el('button', {
                      key: p[0],
                      type: 'button',
                      className: styleBp === p[0] ? 'is-active' : '',
                      onClick: function () { setStyleBp(p[0]); },
                    }, p[1]);
                  })
                )
              ),
              el('div', { className: 'bc-grid-3' },
                [
                  ['backgroundColor', 'Background'],
                  ['color', 'Text Color'],
                  ['padding', 'Padding'],
                  ['borderRadius', 'Border Radius'],
                  ['border', 'Border'],
                  ['fontSize', 'Font Size'],
                ].map(function (pair) {
                  var prop = pair[0];
                  var bpObj = selectedStyle[styleBp] || {};
                  return el('div', { key: prop, className: 'bc-field' },
                    el('label', null, pair[1]),
                    el('input', {
                      type: 'text',
                      className: 'bc-input bc-mono',
                      placeholder: (selectedStyle.base && selectedStyle.base[prop]) || 'inherit',
                      value: bpObj[prop] || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        updateStyle(function (s) {
                          s[styleBp] = s[styleBp] || {};
                          s[styleBp][prop] = v;
                          return s;
                        });
                      },
                    })
                  );
                })
              ),
              el('div', { className: 'bc-field' },
                el('label', null, 'Additional CSS Declarations'),
                el('textarea', {
                  className: 'bc-textarea',
                  value: selectedStyle.customCss || '',
                  onChange: function (e) { var v = e.target.value; updateStyle(function (s) { s.customCss = v; return s; }); },
                })
              )
            ) : el('p', null, 'Add a Global Style to begin editing.')
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 3: CONDITIONS & OVERLAYS
    // -------------------------------------------------------------------------
    function renderConditionsAndOverlays() {
      return el('div', null,
        // Shared Display Conditions
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Shared Display Conditions (' + config.conditions.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Evaluated server-side for Blocks, Navigation items, Overlay Panels, and Code Snippets.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.conditions.push({
                    id: 'cond-' + Date.now(),
                    name: 'New Condition Rule',
                    description: 'Reusable visibility condition.',
                    match: 'all',
                    rules: [{ id: 'r-' + Date.now(), type: 'user_auth', operator: 'is', field: 'status', value: 'logged_in' }],
                  });
                  return next;
                });
              },
            }, '+ Add Condition')
          ),
          el('div', { className: 'bc-banner', style: { marginBottom: '14px' } },
            el('div', { style: { fontSize: '12px', color: '#334155', lineHeight: 1.5 } },
              el('strong', null, 'Universal Block Visibility Conditions: '),
              'Every Gutenberg block (BlockCraft, WordPress core, custom, and third-party) includes a Visibility Conditions panel supporting Shared Presets below, Quick Inline Rules (Logged-In, Logged-Out, Mobile, Desktop, WooCommerce Cart Empty/Not Empty), and Invert Logic.'
            )
          ),
          config.conditions.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No display conditions configured yet. Click "+ Add Condition" to create reusable visibility rules.')
            : config.conditions.map(function (cond) {
            return el('div', { key: cond.id, className: 'bc-subbox' },
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '10px' } },
                el('div', { className: 'bc-row', style: { flex: 1 } },
                  el('input', {
                    type: 'text',
                    className: 'bc-input',
                    style: { maxWidth: '280px' },
                    value: cond.name || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.conditions = next.conditions.map(function (c) { return c.id === cond.id ? Object.assign({}, c, { name: v }) : c; });
                        return next;
                      });
                    },
                  }),
                  el('select', {
                    className: 'bc-select',
                    style: { maxWidth: '200px' },
                    value: cond.match || 'all',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.conditions = next.conditions.map(function (c) { return c.id === cond.id ? Object.assign({}, c, { match: v }) : c; });
                        return next;
                      });
                    },
                  },
                    el('option', { value: 'all' }, 'Match ALL rules (AND)'),
                    el('option', { value: 'any' }, 'Match ANY rule (OR)')
                  )
                ),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm bc-btn-danger',
                  onClick: function () {
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.conditions = next.conditions.filter(function (c) { return c.id !== cond.id; });
                      return next;
                    });
                  },
                }, 'Delete')
              ),
              (cond.rules || []).map(function (rule) {
                function patchRule(patch) {
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    next.conditions = next.conditions.map(function (c) {
                      if (c.id !== cond.id) return c;
                      c.rules = (c.rules || []).map(function (r) { return r.id === rule.id ? Object.assign({}, r, patch) : r; });
                      return c;
                    });
                    return next;
                  });
                }
                return el('div', { key: rule.id, className: 'bc-row', style: { marginBottom: '8px' } },
                  el('select', {
                    className: 'bc-select',
                    style: { width: '140px' },
                    value: rule.type || 'user_auth',
                    onChange: function (e) { patchRule({ type: e.target.value }); },
                  }, RULE_TYPES.map(function (rt) { return el('option', { key: rt.value, value: rt.value }, rt.label); })),
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    style: { width: '150px' },
                    placeholder: 'field / key',
                    value: rule.field || '',
                    onChange: function (e) { patchRule({ field: e.target.value }); },
                  }),
                  el('select', {
                    className: 'bc-select',
                    style: { width: '110px' },
                    value: rule.operator || 'is',
                    onChange: function (e) { patchRule({ operator: e.target.value }); },
                  },
                    el('option', { value: 'is' }, 'is'),
                    el('option', { value: 'is_not' }, 'is not'),
                    el('option', { value: 'contains' }, 'contains'),
                    el('option', { value: 'gt' }, '>'),
                    el('option', { value: 'lt' }, '<')
                  ),
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    style: { flex: 1, minWidth: '140px' },
                    placeholder: 'value',
                    value: rule.value || '',
                    onChange: function (e) { patchRule({ value: e.target.value }); },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.conditions = next.conditions.map(function (c) {
                          if (c.id !== cond.id) return c;
                          c.rules = (c.rules || []).filter(function (r) { return r.id !== rule.id; });
                          return c;
                        });
                        return next;
                      });
                    },
                  }, '×')
                );
              }),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () {
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    next.conditions = next.conditions.map(function (c) {
                      if (c.id !== cond.id) return c;
                      c.rules = c.rules || [];
                      c.rules.push({ id: 'r-' + Date.now(), type: 'device', operator: 'is', field: 'breakpoint', value: 'desktop' });
                      return c;
                    });
                    return next;
                  });
                },
              }, '+ Add Rule')
            );
          })
        ),

        // Overlay Panels
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Overlay Panels (' + config.overlays.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Accessible Modals, Off-Canvas Drawers, Mega-Menus, and Popovers.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                var idx = config.overlays.length + 1;
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.overlays.push({
                    id: 'ov-' + Date.now(),
                    name: 'Overlay Panel ' + idx,
                    slug: 'overlay-panel-' + idx,
                    type: 'modal',
                    trigger: 'click',
                    triggerValue: '[data-bc-overlay="overlay-panel-' + idx + '"]',
                    conditionId: '',
                    width: '540px',
                    closeOnBackdrop: true,
                    enabled: true,
                    title: 'Overlay Heading',
                    bodyText: 'Add announcement or navigation panel content here.',
                    ctaLabel: 'Learn More',
                    ctaUrl: '#',
                  });
                  return next;
                });
              },
            }, '+ Add Overlay Panel')
          ),
          config.overlays.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No overlay panels configured. Click "+ Add Overlay Panel" whenever you need a modal, drawer, mega-menu, or popover.')
            : config.overlays.map(function (ov) {
            function patchOv(patch) {
              updateConfig(function (prev) {
                var next = deepClone(prev);
                next.overlays = next.overlays.map(function (x) { return x.id === ov.id ? Object.assign({}, x, patch) : x; });
                return next;
              });
            }
            return el('div', { key: ov.id, className: 'bc-subbox' },
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '10px' } },
                el('strong', null, ov.name + ' · ' + ov.slug),
                el('div', { className: 'bc-row' },
                  el(ToggleBtn, { checked: Boolean(ov.enabled), onLabel: 'Active', offLabel: 'Paused', onChange: function (v) { patchOv({ enabled: v }); } }),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.overlays = next.overlays.filter(function (x) { return x.id !== ov.id; });
                        return next;
                      });
                    },
                  }, 'Delete')
                )
              ),
              el('div', { className: 'bc-grid-3' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Panel Name'),
                  el('input', { type: 'text', className: 'bc-input', value: ov.name || '', onChange: function (e) { patchOv({ name: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Type'),
                  el('select', { className: 'bc-select', value: ov.type || 'modal', onChange: function (e) { patchOv({ type: e.target.value }); } },
                    el('option', { value: 'modal' }, 'Modal'),
                    el('option', { value: 'drawer' }, 'Off-Canvas Drawer'),
                    el('option', { value: 'megamenu' }, 'Mega-Menu'),
                    el('option', { value: 'popover' }, 'Popover')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Trigger'),
                  el('select', { className: 'bc-select', value: ov.trigger || 'click', onChange: function (e) { patchOv({ trigger: e.target.value }); } },
                    el('option', { value: 'click' }, 'Click Selector'),
                    el('option', { value: 'hover' }, 'Hover Selector'),
                    el('option', { value: 'scroll' }, 'Scroll %'),
                    el('option', { value: 'delay' }, 'Delay (ms)'),
                    el('option', { value: 'exit_intent' }, 'Exit Intent')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Selector / Value'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: ov.triggerValue || '', onChange: function (e) { patchOv({ triggerValue: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Display Condition'),
                  el('select', { className: 'bc-select', value: ov.conditionId || '', onChange: function (e) { patchOv({ conditionId: e.target.value }); } },
                    el('option', { value: '' }, 'Always Eligible'),
                    config.conditions.map(function (c) { return el('option', { key: c.id, value: c.id }, c.name); })
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Panel Width'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: ov.width || '540px', onChange: function (e) { patchOv({ width: e.target.value }); } })
                )
              ),
              el('div', { className: 'bc-grid-2' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Heading'),
                  el('input', { type: 'text', className: 'bc-input', value: ov.title || '', onChange: function (e) { patchOv({ title: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'CTA Label / URL'),
                  el('div', { className: 'bc-row' },
                    el('input', { type: 'text', className: 'bc-input', style: { flex: 1 }, placeholder: 'Label', value: ov.ctaLabel || '', onChange: function (e) { patchOv({ ctaLabel: e.target.value }); } }),
                    el('input', { type: 'text', className: 'bc-input bc-mono', style: { flex: 1 }, placeholder: 'URL', value: ov.ctaUrl || '', onChange: function (e) { patchOv({ ctaUrl: e.target.value }); } })
                  )
                )
              ),
              el('div', { className: 'bc-field', style: { marginBottom: 0 } },
                el('label', null, 'Body Copy'),
                el('textarea', { className: 'bc-textarea', style: { minHeight: '60px' }, value: ov.bodyText || '', onChange: function (e) { patchOv({ bodyText: e.target.value }); } })
              )
            );
          })
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 4: LIGHTWEIGHT ANIMATIONS
    // -------------------------------------------------------------------------
    function renderAnimations() {
      var a = config.animations;
      function patchAnim(patch) {
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.animations = Object.assign({}, next.animations, patch);
          return next;
        });
      }

      return el('div', null,
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Lightweight Block Animations Engine'),
              el('p', { className: 'bc-card-sub' }, 'Universal Gutenberg Inspector panel across all blocks. Loaded strictly on-demand via WP_HTML_Tag_Processor.')
            )
          ),
          el('div', { className: 'bc-grid-3', style: { marginBottom: '16px' } },
            [
              ['enabled', 'Enable Animations Engine', 'Activate entrance keyframes & lazy enqueue'],
              ['applyToAllBlocks', 'Universal Gutenberg Panel', 'Show inspector controls on ALL blocks'],
              ['enableCountUp', 'Count-Up Numbers', 'Animate inline [data-bc-count] numbers'],
              ['enableTyping', 'Typing Text Effect', 'Animate inline [data-bc-typing] text'],
              ['respectReducedMotion', 'Reduced Motion Guard', 'Respect prefers-reduced-motion automatically'],
              ['animateOnce', 'Animate Once', 'Play entrance once per viewport entry'],
            ].map(function (item) {
              return el('div', { key: item[0], className: 'bc-toggle-row' },
                el('div', null,
                  el('div', { style: { fontWeight: 600, fontSize: '12px' } }, item[1]),
                  el('div', { style: { fontSize: '11px', color: '#64748b' } }, item[2])
                ),
                el(ToggleBtn, {
                  checked: Boolean(a[item[0]]),
                  onLabel: 'On',
                  offLabel: 'Off',
                  onChange: function (val) {
                    var p = {};
                    p[item[0]] = val;
                    patchAnim(p);
                  },
                })
              );
            })
          ),
          el('div', { className: 'bc-grid-3' },
            el('div', { className: 'bc-field' },
              el('label', null, 'Viewport Offset (%)'),
              el('input', { type: 'number', className: 'bc-input bc-mono', min: 0, max: 60, value: a.viewportOffsetPercent || 15, onChange: function (e) { patchAnim({ viewportOffsetPercent: parseInt(e.target.value, 10) || 15 }); } })
            ),
            el('div', { className: 'bc-field' },
              el('label', null, 'Default Duration (ms)'),
              el('input', { type: 'number', className: 'bc-input bc-mono', min: 100, max: 3000, step: 50, value: a.defaultDurationMs || 550, onChange: function (e) { patchAnim({ defaultDurationMs: parseInt(e.target.value, 10) || 550 }); } })
            ),
            el('div', { className: 'bc-field' },
              el('label', null, 'Default Delay (ms)'),
              el('input', { type: 'number', className: 'bc-input bc-mono', min: 0, max: 3000, step: 50, value: a.defaultDelayMs || 0, onChange: function (e) { patchAnim({ defaultDelayMs: parseInt(e.target.value, 10) || 0 }); } })
            )
          )
        ),

        // Animation Presets CRUD
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Gutenberg Quick Presets (' + a.presets.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Available in the Quick Preset selector inside the Gutenberg block sidebar.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                patchAnim({
                  presets: a.presets.concat([{
                    id: 'anim-' + Date.now(),
                    name: 'Custom Preset ' + (a.presets.length + 1),
                    effect: 'fade-up',
                    durationMs: a.defaultDurationMs || 550,
                    delayMs: 0,
                    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                    trigger: 'viewport',
                  }]),
                });
              },
            }, '+ Add Preset')
          ),
          el('div', { className: 'bc-table-wrap' },
            el('table', { className: 'bc-table' },
              el('thead', null, el('tr', null,
                el('th', null, 'Name'),
                el('th', null, 'Effect'),
                el('th', null, 'Duration (ms)'),
                el('th', null, 'Delay (ms)'),
                el('th', null, 'Easing'),
                el('th', null, 'Trigger'),
                el('th', { style: { textAlign: 'right' } }, '')
              )),
              el('tbody', null, a.presets.length === 0
                ? el('tr', null, el('td', { colSpan: 7, style: { textAlign: 'center', color: '#64748b', padding: '18px' } }, 'No animation presets configured yet. Click "+ Add Preset" to add quick presets for the Gutenberg sidebar.'))
                : a.presets.map(function (p) {
                    function patchPreset(patch) {
                      patchAnim({
                        presets: a.presets.map(function (x) { return x.id === p.id ? Object.assign({}, x, patch) : x; }),
                      });
                    }
                    return el('tr', { key: p.id },
                      el('td', null, el('input', { type: 'text', className: 'bc-input', value: p.name || '', onChange: function (e) { patchPreset({ name: e.target.value }); } })),
                      el('td', null, el('select', { className: 'bc-select', value: p.effect || 'fade-up', onChange: function (e) { patchPreset({ effect: e.target.value }); } },
                        ANIMATION_EFFECTS.map(function (ef) { return el('option', { key: ef, value: ef }, ef); })
                      )),
                      el('td', null, el('input', { type: 'number', className: 'bc-input bc-mono', style: { width: '88px' }, value: p.durationMs || 550, onChange: function (e) { patchPreset({ durationMs: parseInt(e.target.value, 10) || 550 }); } })),
                      el('td', null, el('input', { type: 'number', className: 'bc-input bc-mono', style: { width: '84px' }, value: p.delayMs || 0, onChange: function (e) { patchPreset({ delayMs: parseInt(e.target.value, 10) || 0 }); } })),
                      el('td', null, el('select', { className: 'bc-select', value: p.easing || 'ease-out', onChange: function (e) { patchPreset({ easing: e.target.value }); } },
                        ANIMATION_EASINGS.map(function (es) { return el('option', { key: es.value, value: es.value }, es.label); })
                      )),
                      el('td', null, el('select', { className: 'bc-select', value: p.trigger || 'viewport', onChange: function (e) { patchPreset({ trigger: e.target.value }); } },
                        el('option', { value: 'viewport' }, 'Viewport'),
                        el('option', { value: 'hover' }, 'Hover')
                      )),
                      el('td', { style: { textAlign: 'right' } },
                        el('button', {
                          type: 'button',
                          className: 'bc-btn bc-btn-sm bc-btn-danger',
                          onClick: function () { patchAnim({ presets: a.presets.filter(function (x) { return x.id !== p.id; }) }); },
                        }, '×')
                      )
                    );
                  }))
            )
          ),
          el('div', { style: { marginTop: '14px', fontSize: '12px', color: '#475569' } },
            el('strong', null, 'Inline Effects Markup: '),
            el('code', { className: 'bc-mono' }, '<span data-bc-count="1420" data-bc-suffix="+">1,420+</span>'),
            ' · ',
            el('code', { className: 'bc-mono' }, '<span data-bc-typing="Built for WordPress">Built for WordPress</span>')
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 5: BLOCK MANAGER & CATEGORY REGISTRY
    // -------------------------------------------------------------------------
    function renderBlockManager() {
      var q = bmSearch.trim().toLowerCase();
      var filteredBlocks = config.blockManager.blocks.filter(function (b) {
        return !q || (b.title || '').toLowerCase().indexOf(q) !== -1 || (b.name || '').toLowerCase().indexOf(q) !== -1;
      });

      return el('div', null,
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Gutenberg Block Governance & Category Switcher'),
              el('p', { className: 'bc-card-sub' }, 'Disable unused blocks from the editor inserter or move them between shared categories.')
            ),
            el('div', { className: 'bc-row' },
              el('input', {
                type: 'search',
                className: 'bc-input',
                style: { width: '220px' },
                placeholder: 'Search blocks…',
                value: bmSearch,
                onChange: function (e) { setBmSearch(e.target.value); },
              }),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () {
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    next.blockManager.blocks = next.blockManager.blocks.map(function (b) { b.enabled = true; return b; });
                    return next;
                  });
                },
              }, 'Enable All')
            )
          ),
          el('div', { className: 'bc-table-wrap' },
            el('table', { className: 'bc-table' },
              el('thead', null, el('tr', null,
                el('th', null, 'Block'),
                el('th', null, 'Source'),
                el('th', null, 'Assigned Category'),
                el('th', { style: { textAlign: 'right' } }, 'Editor Status')
              )),
              el('tbody', null, filteredBlocks.map(function (b) {
                return el('tr', { key: b.name },
                  el('td', null,
                    el('div', { style: { fontWeight: 600 } }, b.title),
                    el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#64748b' } }, b.name)
                  ),
                  el('td', { style: { fontSize: '12px', color: '#64748b' } }, b.source),
                  el('td', null,
                    el('select', {
                      className: 'bc-select',
                      style: { maxWidth: '210px', minHeight: '32px' },
                      value: b.assignedCategory || b.originalCategory,
                      onChange: function (e) {
                        var cat = e.target.value;
                        updateConfig(function (prev) {
                          var next = deepClone(prev);
                          next.blockManager.blocks = next.blockManager.blocks.map(function (x) {
                            return x.name === b.name ? Object.assign({}, x, { assignedCategory: cat }) : x;
                          });
                          return next;
                        });
                      },
                    }, config.categories.map(function (c) {
                      return el('option', { key: c.slug, value: c.slug }, c.title);
                    }))
                  ),
                  el('td', { style: { textAlign: 'right' } },
                    el(ToggleBtn, {
                      checked: Boolean(b.enabled),
                      onLabel: 'Allowed',
                      offLabel: 'Disabled',
                      onChange: function (val) {
                        updateConfig(function (prev) {
                          var next = deepClone(prev);
                          next.blockManager.blocks = next.blockManager.blocks.map(function (x) {
                            return x.name === b.name ? Object.assign({}, x, { enabled: val }) : x;
                          });
                          return next;
                        });
                      },
                    })
                  )
                );
              }))
            )
          )
        ),

        // Shared Categories, Embed Variations & Core Patterns
        el('div', { className: 'bc-grid-2' },
          el('div', { className: 'bc-card' },
            el('h2', { className: 'bc-card-title', style: { marginBottom: '12px' } }, 'Embed Variations (core/embed)'),
            el('div', { className: 'bc-grid-2' },
              config.blockManager.embedVariations.map(function (v) {
                return el('div', { key: v.slug, className: 'bc-toggle-row' },
                  el('span', { style: { fontWeight: 500 } }, v.title),
                  el(ToggleBtn, {
                    checked: Boolean(v.enabled),
                    onLabel: 'Shown',
                    offLabel: 'Hidden',
                    onChange: function (val) {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.blockManager.embedVariations = next.blockManager.embedVariations.map(function (x) {
                          return x.slug === v.slug ? Object.assign({}, x, { enabled: val }) : x;
                        });
                        return next;
                      });
                    },
                  })
                );
              })
            )
          ),
          el('div', { className: 'bc-card' },
            el('h2', { className: 'bc-card-title', style: { marginBottom: '12px' } }, 'Core & Theme Patterns'),
            config.blockManager.corePatterns.map(function (p) {
              return el('div', { key: p.slug, className: 'bc-toggle-row', style: { marginBottom: '8px' } },
                el('div', null,
                  el('div', { style: { fontWeight: 500 } }, p.title),
                  el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#64748b' } }, p.slug)
                ),
                el(ToggleBtn, {
                  checked: Boolean(p.enabled),
                  onLabel: 'Shown',
                  offLabel: 'Hidden',
                  onChange: function (val) {
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.blockManager.corePatterns = next.blockManager.corePatterns.map(function (x) {
                        return x.slug === p.slug ? Object.assign({}, x, { enabled: val }) : x;
                      });
                      return next;
                    });
                  },
                })
              );
            }),
            el('hr', { className: 'bc-divider' }),
            el('div', { style: { fontWeight: 600, marginBottom: '8px' } }, 'Add Shared Block Category'),
            el('div', { className: 'bc-row' },
              el('input', { type: 'text', className: 'bc-input bc-mono', style: { flex: 1 }, placeholder: 'slug (e.g. marketing)', value: newCatSlug, onChange: function (e) { setNewCatSlug(e.target.value); } }),
              el('input', { type: 'text', className: 'bc-input', style: { flex: 1 }, placeholder: 'Display Title', value: newCatTitle, onChange: function (e) { setNewCatTitle(e.target.value); } }),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () {
                  var s = newCatSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
                  var t = newCatTitle.trim();
                  if (!s || !t) return;
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    if (!next.categories.some(function (c) { return c.slug === s; })) {
                      next.categories.unshift({ slug: s, title: t, description: 'Custom block category.' });
                    }
                    return next;
                  });
                  setNewCatSlug('');
                  setNewCatTitle('');
                },
              }, 'Add')
            )
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 6: CUSTOM BLOCKS PRO & FIELD GROUPS
    // -------------------------------------------------------------------------
    function renderCustomBlocksAndMeta() {
      var selectedCb = config.customBlocks.find(function (b) { return b.id === selectedCbId; }) || config.customBlocks[0];

      function updateCb(mutator) {
        if (!selectedCb) return;
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.customBlocks = next.customBlocks.map(function (b) {
            return b.id === selectedCb.id ? mutator(b) : b;
          });
          return next;
        });
      }

      return el('div', null,
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Custom Block Builder Pro (' + config.customBlocks.length + ')'),
              el('p', { className: 'bc-card-sub' }, '30 control types, conditional logic, scoped per-block CSS/JS, Block Context, preloading, SEO indexing, and Handlebars / PHP templates.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                var id = 'cb-' + Date.now();
                var idx = config.customBlocks.length + 1;
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.customBlocks.push({
                    id: id,
                    title: 'Custom Block ' + idx,
                    slug: 'custom-block-' + idx,
                    namespace: boot.pluginSlug || 'blockcraft',
                    description: 'Visual custom block.',
                    category: 'blockcraft-custom',
                    iconId: 'asset-grid',
                    keywords: ['custom'],
                    supportsAlign: true,
                    supportsAnchor: true,
                    supportsCustomClassName: true,
                    preloadPreview: true,
                    seoIndexing: true,
                    allowedParentBlocks: [],
                    providesContext: '',
                    usesContext: [],
                    scopedFrontendCss: '',
                    scopedEditorCss: '',
                    scopedFrontendJs: '',
                    outputMethod: 'handlebars',
                    handlebarsTemplate: '<div class="bc-custom-block"><h3>{{heading}}</h3></div>',
                    phpTemplatePath: 'blockcraft-blocks/custom-block-' + idx + '/block.php',
                    phpTemplateStarter: '',
                    controls: [{ id: 'ctrl-' + Date.now(), label: 'Heading', name: 'heading', type: 'text', placement: 'content', defaultValue: 'Hello World', help: '', required: false, editInPlace: true }],
                    previewValues: {},
                  });
                  return next;
                });
                setSelectedCbId(id);
              },
            }, '+ New Custom Block')
          ),
          el('div', { className: 'bc-split' },
            el('div', { className: 'bc-list' },
              config.customBlocks.length === 0
                ? el('div', { style: { padding: '16px', fontSize: '12px', color: '#64748b', textAlign: 'center' } }, 'No custom blocks yet.')
                : config.customBlocks.map(function (cb) {
                    return el('div', {
                      key: cb.id,
                      className: 'bc-list-item' + (selectedCb && selectedCb.id === cb.id ? ' is-selected' : ''),
                      onClick: function () { setSelectedCbId(cb.id); },
                    },
                      el('div', null,
                        el('div', { style: { fontWeight: 600 } }, cb.title),
                        el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#64748b' } }, (cb.namespace || 'blockcraft') + '/' + cb.slug)
                      ),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-btn-danger',
                        onClick: function (e) {
                          e.stopPropagation();
                          updateConfig(function (prev) {
                            var next = deepClone(prev);
                            next.customBlocks = next.customBlocks.filter(function (x) { return x.id !== cb.id; });
                            return next;
                          });
                        },
                      }, '×')
                    );
                  })
            ),
            selectedCb ? el('div', null,
              el('div', { className: 'bc-grid-3' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Title'),
                  el('input', { type: 'text', className: 'bc-input', value: selectedCb.title || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.title = v; return b; }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Slug'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: selectedCb.slug || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.slug = v; return b; }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Namespace'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: selectedCb.namespace || 'blockcraft', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.namespace = v; return b; }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Category'),
                  el('select', { className: 'bc-select', value: selectedCb.category || 'blockcraft-custom', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.category = v; return b; }); } },
                    config.categories.map(function (c) { return el('option', { key: c.slug, value: c.slug }, c.title); })
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Template Engine'),
                  el('select', { className: 'bc-select', value: selectedCb.outputMethod || 'handlebars', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.outputMethod = v; return b; }); } },
                    el('option', { value: 'handlebars' }, 'Handlebars HTML'),
                    el('option', { value: 'php-theme' }, 'PHP Theme Template')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Provides Context (key:attr)'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: selectedCb.providesContext || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.providesContext = v; return b; }); } })
                )
              ),
              el('div', { className: 'bc-row', style: { marginBottom: '14px' } },
                [
                  ['preloadPreview', 'Preload Preview'],
                  ['seoIndexing', 'Yoast / Rank Math SEO'],
                  ['supportsAlign', 'Align'],
                  ['supportsAnchor', 'Anchor'],
                  ['supportsCustomClassName', 'Custom CSS Class'],
                ].map(function (pair) {
                  return el('label', { key: pair[0], style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' } },
                    el('input', {
                      type: 'checkbox',
                      checked: Boolean(selectedCb[pair[0]]),
                      onChange: function (e) { var v = e.target.checked; updateCb(function (b) { b[pair[0]] = v; return b; }); },
                    }),
                    pair[1]
                  );
                })
              ),
              // Controls CRUD
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '8px' } },
                el('strong', null, 'Block Controls (' + (selectedCb.controls || []).length + ')'),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  onClick: function () {
                    updateCb(function (b) {
                      b.controls = b.controls || [];
                      b.controls.push({
                        id: 'ctrl-' + Date.now(),
                        label: 'Field ' + (b.controls.length + 1),
                        name: 'field_' + (b.controls.length + 1),
                        type: 'text',
                        placement: 'inspector',
                        defaultValue: '',
                        help: '',
                        required: false,
                      });
                      return b;
                    });
                  },
                }, '+ Add Control')
              ),
              (selectedCb.controls || []).map(function (ctrl) {
                function patchCtrl(patch) {
                  updateCb(function (b) {
                    b.controls = (b.controls || []).map(function (c) { return c.id === ctrl.id ? Object.assign({}, c, patch) : c; });
                    return b;
                  });
                }
                return el('div', { key: ctrl.id, className: 'bc-subbox', style: { padding: '10px' } },
                  el('div', { className: 'bc-row' },
                    el('input', { type: 'text', className: 'bc-input', style: { flex: 1, minWidth: '120px' }, placeholder: 'Label', value: ctrl.label || '', onChange: function (e) { patchCtrl({ label: e.target.value }); } }),
                    el('input', { type: 'text', className: 'bc-input bc-mono', style: { width: '130px' }, placeholder: 'attr_name', value: ctrl.name || '', onChange: function (e) { patchCtrl({ name: e.target.value }); } }),
                    el('select', { className: 'bc-select', style: { width: '125px' }, value: ctrl.type || 'text', onChange: function (e) { patchCtrl({ type: e.target.value }); } },
                      CONTROL_TYPES.map(function (ct) { return el('option', { key: ct, value: ct }, ct); })
                    ),
                    el('select', { className: 'bc-select', style: { width: '105px' }, value: ctrl.placement || 'inspector', onChange: function (e) { patchCtrl({ placement: e.target.value }); } },
                      el('option', { value: 'content' }, 'Content'),
                      el('option', { value: 'inspector' }, 'Inspector'),
                      el('option', { value: 'both' }, 'Both')
                    ),
                    el('input', { type: 'text', className: 'bc-input', style: { width: '115px' }, placeholder: 'Default', value: ctrl.defaultValue || '', onChange: function (e) { patchCtrl({ defaultValue: e.target.value }); } }),
                    el('button', {
                      type: 'button',
                      className: 'bc-btn bc-btn-sm bc-btn-danger',
                      onClick: function () {
                        updateCb(function (b) { b.controls = (b.controls || []).filter(function (c) { return c.id !== ctrl.id; }); return b; });
                      },
                    }, '×')
                  )
                );
              }),
              el('div', { className: 'bc-field' },
                el('label', null, 'Handlebars HTML Template'),
                el('textarea', { className: 'bc-textarea', style: { minHeight: '110px' }, value: selectedCb.handlebarsTemplate || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.handlebarsTemplate = v; return b; }); } })
              ),
              el('div', { className: 'bc-grid-2' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Scoped Frontend CSS (auto-compiled on save)'),
                  el('textarea', { className: 'bc-textarea', value: selectedCb.scopedFrontendCss || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.scopedFrontendCss = v; return b; }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Scoped Frontend JS (deferred, on-demand)'),
                  el('textarea', { className: 'bc-textarea', value: selectedCb.scopedFrontendJs || '', onChange: function (e) { var v = e.target.value; updateCb(function (b) { b.scopedFrontendJs = v; return b; }); } })
                )
              )
            ) : el('p', null, 'Create a custom block to configure controls and templates.')
          )
        ),

        // Post Meta Field Groups
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Post Meta Field Groups (' + config.fieldGroups.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Registered with WordPress REST API and synced automatically to {{post_meta key="..."}} Dynamic Tags.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () {
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.fieldGroups.push({
                    id: 'fg-' + Date.now(),
                    title: 'Custom Meta Group ' + (next.fieldGroups.length + 1),
                    slug: 'meta-group-' + (next.fieldGroups.length + 1),
                    postTypes: ['post'],
                    showInRest: true,
                    exposeToDynamicTags: true,
                    fields: [{ id: 'mf-' + Date.now(), label: 'Custom Field', metaKey: 'bc_custom_field', type: 'string', defaultValue: '', description: '' }],
                  });
                  return next;
                });
              },
            }, '+ Add Field Group')
          ),
          config.fieldGroups.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No post meta field groups defined yet. Click "+ Add Field Group" to register custom post metadata.')
            : config.fieldGroups.map(function (fg) {
            function patchFg(patch) {
              updateConfig(function (prev) {
                var next = deepClone(prev);
                next.fieldGroups = next.fieldGroups.map(function (g) { return g.id === fg.id ? Object.assign({}, g, patch) : g; });
                return next;
              });
            }
            return el('div', { key: fg.id, className: 'bc-subbox' },
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '10px' } },
                el('div', { className: 'bc-row', style: { flex: 1 } },
                  el('input', { type: 'text', className: 'bc-input', style: { maxWidth: '220px' }, value: fg.title || '', onChange: function (e) { patchFg({ title: e.target.value }); } }),
                  el('input', { type: 'text', className: 'bc-input bc-mono', style: { maxWidth: '180px' }, placeholder: 'post,page', value: (fg.postTypes || []).join(','), onChange: function (e) { patchFg({ postTypes: e.target.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean) }); } })
                ),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm bc-btn-danger',
                  onClick: function () {
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.fieldGroups = next.fieldGroups.filter(function (g) { return g.id !== fg.id; });
                      return next;
                    });
                  },
                }, 'Delete Group')
              ),
              (fg.fields || []).map(function (f) {
                return el('div', { key: f.id, className: 'bc-row', style: { marginBottom: '6px' } },
                  el('input', {
                    type: 'text',
                    className: 'bc-input',
                    style: { flex: 1 },
                    placeholder: 'Label',
                    value: f.label || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      patchFg({ fields: fg.fields.map(function (x) { return x.id === f.id ? Object.assign({}, x, { label: v }) : x; }) });
                    },
                  }),
                  el('input', {
                    type: 'text',
                    className: 'bc-input bc-mono',
                    style: { flex: 1 },
                    placeholder: 'bc_meta_key',
                    value: f.metaKey || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      patchFg({ fields: fg.fields.map(function (x) { return x.id === f.id ? Object.assign({}, x, { metaKey: v }) : x; }) });
                    },
                  }),
                  el('select', {
                    className: 'bc-select',
                    style: { width: '110px' },
                    value: f.type || 'string',
                    onChange: function (e) {
                      var v = e.target.value;
                      patchFg({ fields: fg.fields.map(function (x) { return x.id === f.id ? Object.assign({}, x, { type: v }) : x; }) });
                    },
                  },
                    ['string', 'number', 'boolean', 'textarea', 'url', 'date', 'color', 'posts', 'taxonomy', 'users', 'link', 'units'].map(function (t) {
                      return el('option', { key: t, value: t }, t);
                    })
                  ),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () { patchFg({ fields: fg.fields.filter(function (x) { return x.id !== f.id; }) }); },
                  }, '×')
                );
              }),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () {
                  patchFg({ fields: (fg.fields || []).concat([{ id: 'mf-' + Date.now(), label: 'New Field', metaKey: 'bc_field_' + ((fg.fields || []).length + 1), type: 'string', defaultValue: '', description: '' }]) });
                },
              }, '+ Add Meta Field')
            );
          })
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 7: FLAT-FILE CODE SNIPPETS
    // -------------------------------------------------------------------------
    function renderCodeSnippets() {
      var selectedSnip = config.snippets.find(function (s) { return s.id === selectedSnipId; }) || config.snippets[0];
      var ss = config.snippetSettings;

      function patchSnip(patch) {
        if (!selectedSnip) return;
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.snippets = next.snippets.map(function (s) {
            return s.id === selectedSnip.id ? Object.assign({}, s, patch) : s;
          });
          return next;
        });
      }

      function patchSnipSettings(patch) {
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.snippetSettings = Object.assign({}, next.snippetSettings, patch);
          return next;
        });
      }

      return el('div', null,
        quarantined.length > 0 && el('div', { className: 'bc-banner is-warning' },
          el('div', null,
            el('strong', null, 'Fatal-Error Quarantine Active: '),
            quarantined.map(function (q) { return q.slug + ' (' + (q.lastError || 'fatal error') + ')'; }).join(' · ')
          ),
          el('div', { className: 'bc-row' },
            quarantined.map(function (q) {
              return el('button', {
                key: q.slug,
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                onClick: function () { handleUnquarantine(q.slug); },
              }, 'Restore ' + q.slug);
            })
          )
        ),

        // Safety & Runner Settings
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Flat-File Snippet Safety & Execution Settings'),
              el('p', { className: 'bc-card-sub' }, 'Snippets sync to wp-content/blockcraft-snippets/ on every save with zero frontend database queries.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () { copyToClipboard(boot.safeModeUrl || '', 'Safe Mode Recovery URL'); },
            }, 'Copy Safe Mode URL')
          ),
          el('div', { className: 'bc-grid-3' },
            el('div', { className: 'bc-toggle-row' },
              el('span', { style: { fontWeight: 600, fontSize: '12px' } }, 'Auto Fatal-Error Quarantine'),
              el(ToggleBtn, { checked: Boolean(ss.enableFatalErrorQuarantine), onLabel: 'On', offLabel: 'Off', onChange: function (v) { patchSnipSettings({ enableFatalErrorQuarantine: v }); } })
            ),
            el('div', { className: 'bc-toggle-row' },
              el('span', { style: { fontWeight: 600, fontSize: '12px' } }, 'REST Snippets Endpoint'),
              el(ToggleBtn, { checked: Boolean(ss.enableRestApi), onLabel: 'On', offLabel: 'Off', onChange: function (v) { patchSnipSettings({ enableRestApi: v }); } })
            ),
            el('div', { className: 'bc-field', style: { marginBottom: 0 } },
              el('label', null, 'Safe Mode Recovery Token'),
              el('input', { type: 'text', className: 'bc-input bc-mono', value: ss.safeModeToken || '', onChange: function (e) { patchSnipSettings({ safeModeToken: e.target.value }); } })
            )
          )
        ),

        // Snippets Split Editor
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Code Snippets (' + config.snippets.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Supports PHP, HTML, CSS, and JS snippets targeted with the single shared Conditions engine.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              onClick: function () {
                var id = 'snip-' + Date.now();
                var idx = config.snippets.length + 1;
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.snippets.push({
                    id: id,
                    title: 'New Snippet ' + idx,
                    slug: 'custom-snippet-' + idx,
                    description: '',
                    type: 'php',
                    status: 'draft',
                    runLocation: 'frontend',
                    priority: 10,
                    group: 'General',
                    tags: [],
                    conditionId: '',
                    shortcodeName: '',
                    code: "<?php\\ndefined( 'ABSPATH' ) || exit;\\n\\n// Write snippet code here\\n",
                  });
                  return next;
                });
                setSelectedSnipId(id);
              },
            }, '+ New Snippet')
          ),
          el('div', { className: 'bc-split' },
            el('div', { className: 'bc-list' },
              config.snippets.length === 0
                ? el('div', { style: { padding: '16px', fontSize: '12px', color: '#64748b', textAlign: 'center' } }, 'No code snippets yet.')
                : config.snippets.map(function (s) {
                    return el('div', {
                      key: s.id,
                      className: 'bc-list-item' + (selectedSnip && selectedSnip.id === s.id ? ' is-selected' : ''),
                      onClick: function () { setSelectedSnipId(s.id); },
                    },
                      el('div', null,
                        el('div', { style: { fontWeight: 600 } }, s.title),
                        el('div', { className: 'bc-mono', style: { fontSize: '11px', color: s.status === 'quarantined' ? '#dc2626' : '#64748b' } },
                          (s.type || 'php').toUpperCase() + ' · ' + (s.status || 'draft') + ' · ' + (s.runLocation || 'everywhere')
                        )
                      ),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-btn-danger',
                        onClick: function (e) {
                          e.stopPropagation();
                          updateConfig(function (prev) {
                            var next = deepClone(prev);
                            next.snippets = next.snippets.filter(function (x) { return x.id !== s.id; });
                            return next;
                          });
                        },
                      }, '×')
                    );
                  })
            ),
            selectedSnip ? el('div', null,
              el('div', { className: 'bc-grid-3' },
                el('div', { className: 'bc-field' },
                  el('label', null, 'Snippet Title'),
                  el('input', { type: 'text', className: 'bc-input', value: selectedSnip.title || '', onChange: function (e) { patchSnip({ title: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'File Slug'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', value: selectedSnip.slug || '', onChange: function (e) { patchSnip({ slug: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Status'),
                  el('select', { className: 'bc-select', value: selectedSnip.status || 'draft', onChange: function (e) { patchSnip({ status: e.target.value }); } },
                    el('option', { value: 'published' }, 'Published (Active)'),
                    el('option', { value: 'draft' }, 'Draft (Paused)'),
                    el('option', { value: 'quarantined' }, 'Quarantined')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Language'),
                  el('select', { className: 'bc-select', value: selectedSnip.type || 'php', onChange: function (e) { patchSnip({ type: e.target.value }); } },
                    el('option', { value: 'php' }, 'PHP'),
                    el('option', { value: 'html' }, 'HTML'),
                    el('option', { value: 'css' }, 'CSS'),
                    el('option', { value: 'js' }, 'JavaScript')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Run Location'),
                  el('select', { className: 'bc-select', value: selectedSnip.runLocation || 'everywhere', onChange: function (e) { patchSnip({ runLocation: e.target.value }); } },
                    el('option', { value: 'everywhere' }, 'Everywhere (init)'),
                    el('option', { value: 'frontend' }, 'Frontend Only'),
                    el('option', { value: 'admin' }, 'WP Admin Only'),
                    el('option', { value: 'wp_head' }, 'Site Head (wp_head)'),
                    el('option', { value: 'wp_body_open' }, 'Body Open (wp_body_open)'),
                    el('option', { value: 'wp_footer' }, 'Site Footer (wp_footer)'),
                    el('option', { value: 'the_content' }, 'After Post Content'),
                    el('option', { value: 'shortcode' }, 'Shortcode Only')
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Priority'),
                  el('input', { type: 'number', className: 'bc-input bc-mono', min: 1, max: 999, value: selectedSnip.priority || 10, onChange: function (e) { patchSnip({ priority: parseInt(e.target.value, 10) || 10 }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Shared Display Condition'),
                  el('select', { className: 'bc-select', value: selectedSnip.conditionId || '', onChange: function (e) { patchSnip({ conditionId: e.target.value }); } },
                    el('option', { value: '' }, 'Always Run'),
                    config.conditions.map(function (c) { return el('option', { key: c.id, value: c.id }, c.name); })
                  )
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Shortcode ID (optional)'),
                  el('input', { type: 'text', className: 'bc-input bc-mono', placeholder: 'e.g. copyright-year', value: selectedSnip.shortcodeName || '', onChange: function (e) { patchSnip({ shortcodeName: e.target.value }); } })
                ),
                el('div', { className: 'bc-field' },
                  el('label', null, 'Group'),
                  el('input', { type: 'text', className: 'bc-input', value: selectedSnip.group || '', onChange: function (e) { patchSnip({ group: e.target.value }); } })
                )
              ),
              el('div', { className: 'bc-field' },
                el('label', null, 'Snippet Source Code'),
                el('textarea', {
                  className: 'bc-textarea',
                  style: { minHeight: '190px' },
                  value: selectedSnip.code || '',
                  onChange: function (e) { patchSnip({ code: e.target.value }); },
                })
              )
            ) : el('p', null, 'Create a snippet to begin editing.')
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB 8: ASSETS, PATTERNS & BACKUP
    // -------------------------------------------------------------------------
    function renderAssetsAndBackup() {
      return el('div', null,
        // Local Patterns
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Local Block Patterns (' + config.patterns.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Registered in the Gutenberg Pattern Inserter under BlockCraft categories.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () {
                var idx = config.patterns.length + 1;
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.patterns.push({
                    id: 'pat-' + Date.now(),
                    title: 'Custom Pattern ' + idx,
                    slug: '${config.pluginSlug}/custom-pattern-' + idx,
                    category: 'blockcraft-layout',
                    description: 'Reusable block pattern.',
                    enabled: true,
                    blockMarkup: '<!-- wp:paragraph --><p>Pattern content</p><!-- /wp:paragraph -->',
                  });
                  return next;
                });
              },
            }, '+ Add Pattern')
          ),
          config.patterns.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No local patterns registered yet. Click "+ Add Pattern" to create reusable Gutenberg patterns.')
            : config.patterns.map(function (pat) {
            return el('div', { key: pat.id, className: 'bc-subbox' },
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '8px' } },
                el('strong', null, pat.title + ' · ' + pat.slug),
                el('div', { className: 'bc-row' },
                  el(ToggleBtn, {
                    checked: Boolean(pat.enabled),
                    onLabel: 'Registered',
                    offLabel: 'Hidden',
                    onChange: function (val) {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.patterns = next.patterns.map(function (p) { return p.id === pat.id ? Object.assign({}, p, { enabled: val }) : p; });
                        return next;
                      });
                    },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.patterns = next.patterns.filter(function (p) { return p.id !== pat.id; });
                        return next;
                      });
                    },
                  }, '×')
                )
              ),
              el('textarea', {
                className: 'bc-textarea',
                style: { minHeight: '64px' },
                value: pat.blockMarkup || '',
                onChange: function (e) {
                  var v = e.target.value;
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    next.patterns = next.patterns.map(function (p) { return p.id === pat.id ? Object.assign({}, p, { blockMarkup: v }) : p; });
                    return next;
                  });
                },
              })
            );
          })
        ),

        // SVG Assets
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Unified SVG Asset Library (' + config.assets.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'Shared across Shape/Text blocks, Site Navigation, and Custom Blocks.')
            ),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () {
                updateConfig(function (prev) {
                  var next = deepClone(prev);
                  next.assets.push({
                    id: 'asset-' + Date.now(),
                    name: 'Custom SVG ' + (next.assets.length + 1),
                    category: 'icon',
                    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/></svg>',
                  });
                  return next;
                });
              },
            }, '+ Add SVG Asset')
          ),
          config.assets.length === 0
            ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No custom SVG assets added yet. Click "+ Add SVG Asset" to register icons, shapes, or dividers.')
            : el('div', { className: 'bc-grid-2' },
            config.assets.map(function (asset) {
              return el('div', { key: asset.id, className: 'bc-subbox', style: { marginBottom: 0 } },
                el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '6px' } },
                  el('input', {
                    type: 'text',
                    className: 'bc-input',
                    style: { flex: 1, minHeight: '30px' },
                    value: asset.name || '',
                    onChange: function (e) {
                      var v = e.target.value;
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.assets = next.assets.map(function (a) { return a.id === asset.id ? Object.assign({}, a, { name: v }) : a; });
                        return next;
                      });
                    },
                  }),
                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-btn-danger',
                    onClick: function () {
                      updateConfig(function (prev) {
                        var next = deepClone(prev);
                        next.assets = next.assets.filter(function (a) { return a.id !== asset.id; });
                        return next;
                      });
                    },
                  }, '×')
                ),
                el('textarea', {
                  className: 'bc-textarea',
                  style: { minHeight: '54px' },
                  value: asset.svg || '',
                  onChange: function (e) {
                    var v = e.target.value;
                    updateConfig(function (prev) {
                      var next = deepClone(prev);
                      next.assets = next.assets.map(function (a) { return a.id === asset.id ? Object.assign({}, a, { svg: v }) : a; });
                      return next;
                    });
                  },
                })
              );
            })
          )
        ),

        // JSON Backup, Import & Reset
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'JSON Backup, Studio Sync & Factory Reset'),
              el('p', { className: 'bc-card-sub' }, 'Export or import configurations seamlessly between WordPress Admin and BlockCraft Pro Studio.')
            ),
            el('div', { className: 'bc-row' },
              el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: handleDownloadJson }, 'Download JSON Backup'),
              el('label', { className: 'bc-btn bc-btn-sm', style: { cursor: 'pointer' } },
                'Upload JSON File',
                el('input', {
                  type: 'file',
                  accept: '.json,application/json',
                  style: { display: 'none' },
                  onChange: function (e) {
                    var file = e.target.files && e.target.files[0];
                    if (!file) return;
                    var reader = new FileReader();
                    reader.onload = function () { handleImportJsonText(String(reader.result || '')); };
                    reader.readAsText(file);
                    e.target.value = '';
                  },
                })
              )
            )
          ),
          el('div', { className: 'bc-field' },
            el('label', null, 'Paste Studio JSON Backup to Import'),
            el('textarea', {
              className: 'bc-textarea',
              placeholder: 'Paste exported BlockCraft Pro Studio JSON here…',
              value: importText,
              onChange: function (e) { setImportText(e.target.value); },
            })
          ),
          el('div', { className: 'bc-row', style: { justifyContent: 'space-between' } },
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              disabled: !importText.trim() || isSaving,
              onClick: function () { handleImportJsonText(importText); },
            }, 'Import & Apply JSON'),
            confirmReset
              ? el('div', { className: 'bc-row' },
                  el('span', { style: { fontSize: '12px', color: '#dc2626', fontWeight: 600 } }, 'Restore all bundled defaults?'),
                  el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-btn-danger', onClick: handleReset }, 'Confirm Reset'),
                  el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { setConfirmReset(false); } }, 'Cancel')
                )
              : el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm bc-btn-danger',
                  onClick: function () { setConfirmReset(true); },
                }, 'Reset to Bundled Defaults')
          )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB: RESPONSIVE MEGA MENU BUILDER
    // -------------------------------------------------------------------------
    function renderMegaMenu() {
      var mm = config.megaMenu || { enabled: false, mobileBreakpoint: 1024, defaultTrigger: 'hover', closeOnOutsideClick: true, menus: [] };
      var menus = Array.isArray(mm.menus) ? mm.menus : [];
      var activeMenu = menus.find(function (m) { return m.id === selectedMmId; }) || menus[0] || null;
      var items = activeMenu && Array.isArray(activeMenu.items) ? activeMenu.items : [];
      var activeItem = items.find(function (it) { return it.id === selectedMmItemId; }) || items[0] || null;

      var registeredLocs = boot.navMenuLocations && typeof boot.navMenuLocations === 'object'
        ? Object.keys(boot.navMenuLocations).map(function (k) { return { slug: k, label: boot.navMenuLocations[k] }; })
        : [];

      var WIDGET_PALETTE = [
        { type: 'link', label: 'Link', group: 'core' },
        { type: 'heading', label: 'Heading', group: 'core' },
        { type: 'card', label: 'Card', group: 'core' },
        { type: 'image', label: 'Image', group: 'core' },
        { type: 'cta', label: 'CTA', group: 'core' },
        { type: 'icon', label: 'Icon Row', group: 'core' },
        { type: 'divider', label: 'Divider', group: 'core' },
        { type: 'search', label: 'Live Search', group: 'pro' },
        { type: 'shortcode', label: 'Shortcode', group: 'pro' },
        { type: 'dynamic-posts', label: 'Dynamic Grid', group: 'pro' },
        { type: 'wc-cart', label: 'WC Mini-Cart', group: 'pro' },
      ];

      var DISPLAY_MODES = [
        { id: 'horizontal', label: 'Horizontal Navbar' },
        { id: 'vertical-sidebar', label: 'Vertical Sidebar (Superfly)' },
        { id: 'icon-rail', label: 'Expandable Icon Rail (Superfly)' },
        { id: 'fullscreen-overlay', label: 'Fullscreen Overlay' },
        { id: 'push-drawer', label: 'Desktop Push Drawer' },
        { id: 'one-page', label: 'One-Page Scroll-Spy' },
      ];

      var BADGE_PRESETS = [
        { text: 'NEW', color: '#2563eb' },
        { text: 'HOT', color: '#dc2626' },
        { text: 'SALE', color: '#16a34a' },
        { text: 'BETA', color: '#7c3aed' },
      ];

      var STYLE_PRESETS = Array.isArray(boot.megaMenuPresets) ? boot.megaMenuPresets : [];

      var COLUMN_PRESETS = {
        '1-full': [12],
        '2-equal': [6, 6],
        '3-equal': [4, 4, 4],
        '4-equal': [3, 3, 3, 3],
        '1-2-1': [3, 6, 3],
      };

      function defaultHeaderBehavior() {
        return {
          sticky: false,
          stickyOffsetPx: 0,
          transparentOverHero: false,
          solidBgOnScroll: '#ffffff',
          sidebarSide: 'left',
          iconRailWidthPx: 72,
          pushContent: true,
          smoothScroll: true,
          scrollSpy: true,
        };
      }

      function defaultLogos() {
        return { defaultUrl: '', altLogoUrl: '', altText: '', maxHeightPx: 36 };
      }

      function createMenuFromPreset(preset) {
        if (!preset || !preset.menu) {
          createNewMenu();
          return;
        }
        var stamp = Date.now();
        var baseSlug = String(preset.menu.slug || preset.id || 'mega-menu').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
        var slug = baseSlug;
        var suffix = 2;
        while (menus.some(function (m) { return m.slug === slug; })) {
          slug = baseSlug + '-' + suffix;
          suffix++;
        }
        var cloned = deepClone(preset.menu);
        var mId = 'mm-' + stamp;
        cloned.id = mId;
        cloned.slug = slug;
        cloned.displayMode = cloned.displayMode || preset.displayMode || 'horizontal';
        cloned.headerBehavior = Object.assign(defaultHeaderBehavior(), cloned.headerBehavior || {});
        cloned.logos = Object.assign(defaultLogos(), cloned.logos || {});
        cloned.items = Array.isArray(cloned.items) ? cloned.items.map(function (it, ii) {
          var newIt = Object.assign({}, it, { id: 'mmi-' + stamp + '-' + ii });
          newIt.columns = Array.isArray(it.columns) ? it.columns.map(function (c, ci) {
            return Object.assign({}, c, {
              id: 'col-' + stamp + '-' + ii + '-' + ci,
              widgets: Array.isArray(c.widgets) ? c.widgets.map(function (w, wi) {
                return Object.assign({}, w, { id: 'w-' + stamp + '-' + ii + '-' + ci + '-' + wi });
              }) : [],
            });
          }) : [];
          newIt.tabs = Array.isArray(it.tabs) ? it.tabs.map(function (t, ti) {
            return Object.assign({}, t, {
              id: 'tab-' + stamp + '-' + ii + '-' + ti,
              columns: Array.isArray(t.columns) ? t.columns.map(function (c, ci) {
                return Object.assign({}, c, {
                  id: 'tcol-' + stamp + '-' + ii + '-' + ti + '-' + ci,
                  widgets: Array.isArray(c.widgets) ? c.widgets.map(function (w, wi) {
                    return Object.assign({}, w, { id: 'tw-' + stamp + '-' + ii + '-' + ti + '-' + ci + '-' + wi });
                  }) : [],
                });
              }) : [],
            });
          }) : [];
          return newIt;
        }) : [];
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.megaMenu.menus.push(cloned);
          return next;
        });
        setSelectedMmId(mId);
        setSelectedMmItemId(cloned.items[0] ? cloned.items[0].id : '');
        setNotice({ type: 'success', text: 'Created "' + cloned.name + '" from preset.' });
      }

      function createNewMenu() {
        var idx = menus.length + 1;
        var mId = 'mm-' + Date.now();
        var itemId = 'mmi-' + Date.now();
        var newMenu = {
          id: mId,
          name: 'Mega Menu ' + idx,
          slug: 'mega-menu-' + idx,
          displayMode: 'horizontal',
          headerBehavior: defaultHeaderBehavior(),
          logos: defaultLogos(),
          connection: { replaceLocations: [], autoReplacePrimary: false, enableBlock: true, enableShortcode: true, overlayTriggerSelector: '' },
          theme: {
            alignment: 'container', maxWidth: '1120px', surfaceColor: '#ffffff', textColor: '#0f172a',
            mutedColor: '#64748b', accentColor: '#2563eb', borderColor: '#e2e8f0', borderRadius: '12px',
            shadow: 'elevated', animation: 'slide-down', trigger: mm.defaultTrigger || 'hover', itemGap: '24px',
          },
          mobile: {
            drawerSide: 'right', toggleLabel: 'Menu', showBrandHeader: true, brandTitle: 'Menu',
            swipeToClose: true, closeOnLinkClick: true, stickyDrawerHeader: true,
            footerCtaLabel: '', footerCtaUrl: '#',
          },
          items: [
            {
              id: itemId, label: 'Products', subtitle: '', url: '#', target: '_self', iconId: '', conditionId: '',
              visibility: 'all', hasMegaPanel: true, layout: 'multi-column', columnPreset: '2-equal', panelWidth: '1080px',
              columns: [
                { id: 'col-' + Date.now() + '-1', title: 'Column 1', span: 6, visibility: 'all', widgets: [makeWidget('heading', 'Core'), makeWidget('link', 'Overview')] },
                { id: 'col-' + Date.now() + '-2', title: 'Column 2', span: 6, visibility: 'all', widgets: [makeWidget('cta', 'Ready to start?')] },
              ],
              tabs: [],
              featuredCard: { enabled: false, eyebrow: 'Featured', title: '', description: '', imageUrl: '', altText: '', ctaLabel: 'Learn more', ctaUrl: '#', target: '_self' },
            },
          ],
        };
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.megaMenu.menus.push(newMenu);
          return next;
        });
        setSelectedMmId(mId);
        setSelectedMmItemId(itemId);
      }

      function mutateMenu(fn) {
        if (!activeMenu) return;
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.megaMenu.menus = next.megaMenu.menus.map(function (m) {
            return m.id === activeMenu.id ? fn(m) : m;
          });
          return next;
        });
      }

      function mutateItem(fn) {
        if (!activeItem) return;
        mutateMenu(function (m) {
          m.items = (m.items || []).map(function (it) {
            return it.id === activeItem.id ? fn(it) : it;
          });
          return m;
        });
      }

      function applyPreset(cols, presetKey) {
        var spans = COLUMN_PRESETS[presetKey] || [12];
        return spans.map(function (span, idx) {
          var existing = cols[idx];
          return existing
            ? Object.assign({}, existing, { span: span })
            : { id: 'col-' + Date.now() + '-' + idx, title: 'Column ' + (idx + 1), span: span, visibility: 'all', widgets: [] };
        });
      }

      function makeWidget(type, customLabel) {
        var base = {
          id: 'w-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
          type: type, label: customLabel || '', url: '#', target: '_self',
          description: '', imageUrl: '', altText: '', ctaLabel: '', ctaVariant: 'primary',
          iconId: '', align: 'left', spacing: 'normal', visibility: 'all',
        };
        if (type === 'heading') return Object.assign(base, { label: customLabel || 'Section Heading', url: '' });
        if (type === 'divider') return Object.assign(base, { label: '', url: '', spacing: 'compact' });
        if (type === 'image') return Object.assign(base, { label: customLabel || 'Promo Image', altText: 'Promo' });
        if (type === 'cta') return Object.assign(base, { label: customLabel || 'Call to Action', description: 'Add a short value statement.', ctaLabel: 'Learn More' });
        if (type === 'card') return Object.assign(base, { label: customLabel || 'Feature Card', description: 'Short card description.', ctaLabel: 'Explore' });
        if (type === 'icon') return Object.assign(base, { label: customLabel || 'Icon Callout', description: 'Highlight with icon.', iconId: 'builtin-sparkles' });
        if (type === 'search') return Object.assign(base, { label: customLabel || 'Search', url: '', placeholder: 'Search documentation...', ctaLabel: 'Search', showLiveResults: true });
        if (type === 'shortcode') return Object.assign(base, { label: customLabel || 'Shortcode Embed', url: '', shortcode: '' });
        if (type === 'dynamic-posts') return Object.assign(base, { label: customLabel || 'Latest Posts', url: '', dynamicSource: 'posts', postType: 'post', categorySlug: '', itemCount: 4, gridColumns: 2, showThumb: true, showExcerpt: false });
        if (type === 'wc-cart') return Object.assign(base, { label: customLabel || 'Cart', url: '/cart/', emptyLabel: '0 items', showSubtotal: true });
        return Object.assign(base, { label: customLabel || 'New Link' });
      }

      function moveWidget(colId, wId, dir) {
        mutateItem(function (it) {
          var targetCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
          targetCols.forEach(function (c) {
            if (c.id !== colId) return;
            var idx = c.widgets.findIndex(function (w) { return w.id === wId; });
            var to = idx + dir;
            if (idx < 0 || to < 0 || to >= c.widgets.length) return;
            var tmp = c.widgets[idx];
            c.widgets[idx] = c.widgets[to];
            c.widgets[to] = tmp;
          });
          return it;
        });
      }

      function dropWidgetIntoCol(toColId) {
        if (!mmDrag) return;
        mutateItem(function (it) {
          var targetCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
          if (mmDrag.kind === 'new') {
            var c = targetCols.find(function (col) { return col.id === toColId; });
            if (c) c.widgets.push(makeWidget(mmDrag.type));
          } else if (mmDrag.kind === 'move') {
            var moved = null;
            targetCols.forEach(function (col) {
              if (col.id !== mmDrag.fromColId) return;
              var idx = col.widgets.findIndex(function (w) { return w.id === mmDrag.widgetId; });
              if (idx >= 0) moved = col.widgets.splice(idx, 1)[0];
            });
            if (moved) {
              var dest = targetCols.find(function (col) { return col.id === toColId; });
              if (dest) dest.widgets.push(moved);
            }
          }
          return it;
        });
        setMmDrag(null);
        setMmDropCol('');
      }

      function renderColumnsEditor(cols) {
        return el('div', { className: 'bc-mm-admin-cols' },
          cols.map(function (col, cIdx) {
            return el('div', {
              key: col.id,
              className: 'bc-mm-admin-col' + (mmDropCol === col.id ? ' is-drop' : ''),
              style: { gridColumn: 'span ' + (col.span || 12) },
              onDragOver: function (e) { e.preventDefault(); if (mmDropCol !== col.id) setMmDropCol(col.id); },
              onDragLeave: function () { setMmDropCol(''); },
              onDrop: function (e) { e.preventDefault(); dropWidgetIntoCol(col.id); },
            },
              el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '8px' } },
                el('strong', { style: { fontSize: '12px' } }, (col.title || ('Col ' + (cIdx + 1))) + ' (' + (col.span || 12) + '/12)'),
                el('select', {
                  className: 'bc-select',
                  style: { width: 'auto', minHeight: '30px', fontSize: '11px' },
                  value: col.visibility || 'all',
                  onChange: function (e) {
                    var vis = e.target.value;
                    mutateItem(function (it) {
                      var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                      tCols.forEach(function (c) { if (c.id === col.id) c.visibility = vis; });
                      return it;
                    });
                  },
                },
                  el('option', { value: 'all' }, 'All'),
                  el('option', { value: 'desktop' }, 'Desktop'),
                  el('option', { value: 'mobile' }, 'Mobile')
                )
              ),
              (col.widgets || []).map(function (w, wIdx) {
                return el('div', {
                  key: w.id,
                  className: 'bc-mm-widget-card',
                  draggable: true,
                  onDragStart: function () { setMmDrag({ kind: 'move', fromColId: col.id, widgetId: w.id }); },
                  onDragEnd: function () { setMmDrag(null); setMmDropCol(''); },
                },
                  el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '6px' } },
                    el('span', { style: { fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#475569' } }, w.type),
                    el('div', { className: 'bc-row', style: { gap: '4px' } },
                      el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-mm-touch-btn', disabled: wIdx === 0, onClick: function () { moveWidget(col.id, w.id, -1); } }, '↑'),
                      el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-mm-touch-btn', disabled: wIdx === col.widgets.length - 1, onClick: function () { moveWidget(col.id, w.id, 1); } }, '↓'),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-btn-danger bc-mm-touch-btn',
                        onClick: function () {
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) {
                              if (c.id === col.id) c.widgets = c.widgets.filter(function (x) { return x.id !== w.id; });
                            });
                            return it;
                          });
                        },
                      }, '×')
                    )
                  ),
                  w.type !== 'divider' && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Label',
                      value: w.label || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.label = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  (w.type === 'link' || w.type === 'card' || w.type === 'cta' || w.type === 'icon' || w.type === 'image') && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'URL (https:// or #)',
                      value: w.url || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.url = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  (w.type === 'link' || w.type === 'card' || w.type === 'cta' || w.type === 'icon') && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Description (optional)',
                      value: w.description || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.description = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  w.type === 'image' && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Image URL',
                      value: w.imageUrl || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.imageUrl = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  (w.type === 'cta' || w.type === 'card') && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'CTA Button Label',
                      value: w.ctaLabel || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.ctaLabel = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  w.type === 'search' && el('div', { style: { display: 'grid', gap: '6px', marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Search placeholder...',
                      value: w.placeholder || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.placeholder = v; }); });
                          return it;
                        });
                      },
                    }),
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Submit button label',
                      value: w.ctaLabel || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.ctaLabel = v; }); });
                          return it;
                        });
                      },
                    }),
                    el('div', { className: 'bc-toggle-row' },
                      el('span', { style: { fontSize: '11px' } }, 'Live REST search dropdown'),
                      el(ToggleBtn, {
                        checked: w.showLiveResults !== false,
                        onChange: function (val) {
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.showLiveResults = val; }); });
                            return it;
                          });
                        },
                      })
                    )
                  ),
                  w.type === 'shortcode' && el('div', { className: 'bc-field', style: { marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input bc-mono',
                      placeholder: '[your_shortcode attr="value"]',
                      value: w.shortcode || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.shortcode = v; }); });
                          return it;
                        });
                      },
                    })
                  ),
                  w.type === 'dynamic-posts' && el('div', { style: { display: 'grid', gap: '6px', marginBottom: '6px' } },
                    el('div', { className: 'bc-grid-2' },
                      el('select', {
                        className: 'bc-select',
                        style: { minHeight: '30px', fontSize: '11px' },
                        value: w.dynamicSource || 'posts',
                        onChange: function (e) {
                          var v = e.target.value;
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.dynamicSource = v; }); });
                            return it;
                          });
                        },
                      },
                        el('option', { value: 'posts' }, 'Latest Posts'),
                        el('option', { value: 'categories' }, 'Categories')
                      ),
                      el('input', {
                        type: 'text',
                        className: 'bc-input bc-mono',
                        placeholder: 'Post type (post)',
                        value: w.postType || 'post',
                        onChange: function (e) {
                          var v = e.target.value;
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.postType = v; }); });
                            return it;
                          });
                        },
                      })
                    ),
                    el('div', { className: 'bc-grid-2' },
                      el('input', {
                        type: 'number',
                        min: 1,
                        max: 12,
                        className: 'bc-input',
                        placeholder: 'Count',
                        value: w.itemCount || 4,
                        onChange: function (e) {
                          var v = Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 4));
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.itemCount = v; }); });
                            return it;
                          });
                        },
                      }),
                      el('select', {
                        className: 'bc-select',
                        style: { minHeight: '30px', fontSize: '11px' },
                        value: String(w.gridColumns || 2),
                        onChange: function (e) {
                          var v = parseInt(e.target.value, 10) || 2;
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.gridColumns = v; }); });
                            return it;
                          });
                        },
                      },
                        el('option', { value: '1' }, '1 col'),
                        el('option', { value: '2' }, '2 cols'),
                        el('option', { value: '3' }, '3 cols'),
                        el('option', { value: '4' }, '4 cols')
                      )
                    ),
                    el('input', {
                      type: 'text',
                      className: 'bc-input bc-mono',
                      placeholder: 'Category slug filter (optional)',
                      value: w.categorySlug || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.categorySlug = v; }); });
                          return it;
                        });
                      },
                    }),
                    el('div', { className: 'bc-row', style: { gap: '8px' } },
                      el('label', { style: { fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' } },
                        el('input', {
                          type: 'checkbox',
                          checked: w.showThumb !== false,
                          onChange: function (e) {
                            var val = e.target.checked;
                            mutateItem(function (it) {
                              var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                              tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.showThumb = val; }); });
                              return it;
                            });
                          },
                        }), 'Thumbnail'
                      ),
                      el('label', { style: { fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' } },
                        el('input', {
                          type: 'checkbox',
                          checked: Boolean(w.showExcerpt),
                          onChange: function (e) {
                            var val = e.target.checked;
                            mutateItem(function (it) {
                              var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                              tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.showExcerpt = val; }); });
                              return it;
                            });
                          },
                        }), 'Excerpt'
                      )
                    )
                  ),
                  w.type === 'wc-cart' && el('div', { style: { display: 'grid', gap: '6px', marginBottom: '6px' } },
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      placeholder: 'Empty label (e.g. 0 items)',
                      value: w.emptyLabel || '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateItem(function (it) {
                          var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                          tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.emptyLabel = v; }); });
                          return it;
                        });
                      },
                    }),
                    el('div', { className: 'bc-toggle-row' },
                      el('span', { style: { fontSize: '11px' } }, 'Show WC subtotal (auto-hides if WC inactive)'),
                      el(ToggleBtn, {
                        checked: w.showSubtotal !== false,
                        onChange: function (val) {
                          mutateItem(function (it) {
                            var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                            tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.showSubtotal = val; }); });
                            return it;
                          });
                        },
                      })
                    )
                  ),
                  el('select', {
                    className: 'bc-select',
                    style: { minHeight: '30px', fontSize: '11px' },
                    value: w.visibility || 'all',
                    onChange: function (e) {
                      var v = e.target.value;
                      mutateItem(function (it) {
                        var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                        tCols.forEach(function (c) { c.widgets.forEach(function (x) { if (x.id === w.id) x.visibility = v; }); });
                        return it;
                      });
                    },
                  },
                    el('option', { value: 'all' }, 'All devices'),
                    el('option', { value: 'desktop' }, 'Desktop only'),
                    el('option', { value: 'mobile' }, 'Mobile only')
                  )
                );
              }),
              el('div', { className: 'bc-row', style: { gap: '4px', marginTop: '6px' } },
                WIDGET_PALETTE.map(function (wpItem) {
                  return el('button', {
                    key: wpItem.type,
                    type: 'button',
                    className: 'bc-btn bc-btn-sm bc-mm-touch-btn',
                    draggable: true,
                    onDragStart: function () { setMmDrag({ kind: 'new', type: wpItem.type }); },
                    onClick: function () {
                      mutateItem(function (it) {
                        var tCols = it.layout === 'sidebar-tabs' && it.tabs[selectedMmTabIdx] ? it.tabs[selectedMmTabIdx].columns : it.columns;
                        var target = tCols.find(function (c) { return c.id === col.id; });
                        if (target) target.widgets.push(makeWidget(wpItem.type));
                        return it;
                      });
                    },
                  }, '+ ' + wpItem.label);
                })
              )
            );
          })
        );
      }

      return el('div', null,
        el('div', { className: 'bc-card' },
          el('div', { className: 'bc-card-header' },
            el('div', null,
              el('h2', { className: 'bc-card-title' }, 'Responsive Mega Menu Builder'),
              el('p', { className: 'bc-card-sub' },
                mm.enabled
                  ? 'Active — connected mega menus override matching theme locations and expose blocks/shortcodes.'
                  : 'Disabled by default — your active WordPress theme navigation stays untouched and zero mega menu assets load.'
              )
            ),
            el('div', { className: 'bc-row' },
              el(ToggleBtn, {
                checked: Boolean(mm.enabled),
                onLabel: 'Enabled · Active',
                offLabel: 'Disabled · Using Theme Nav',
                onChange: function (val) {
                  updateConfig(function (prev) {
                    var next = deepClone(prev);
                    next.megaMenu.enabled = val;
                    return next;
                  });
                },
              }),
              el('button', { type: 'button', className: 'bc-btn bc-btn-primary bc-btn-sm bc-mm-touch-btn', onClick: createNewMenu }, '+ New Mega Menu')
            )
          ),
          menus.length === 0
            ? el('div', { className: 'bc-subbox', style: { padding: '24px 16px' } },
                el('div', { style: { textAlign: 'center', marginBottom: STYLE_PRESETS.length ? '20px' : '0' } },
                  el('strong', { style: { display: 'block', marginBottom: '6px' } }, 'No mega menus created yet'),
                  el('p', { style: { fontSize: '12px', color: '#64748b', margin: '0 0 14px' } }, 'Your theme navigation remains active until you create a menu (or pick a style preset below) and enable this module.'),
                  el('button', { type: 'button', className: 'bc-btn bc-btn-primary bc-mm-touch-btn', onClick: createNewMenu }, 'Create Blank Mega Menu')
                ),
                STYLE_PRESETS.length > 0 && el('div', null,
                  el('strong', { style: { display: 'block', fontSize: '12px', marginBottom: '10px', color: '#334155' } }, 'Or start from a curated Style Preset'),
                  el('div', { className: 'bc-grid-2' },
                    STYLE_PRESETS.map(function (preset) {
                      return el('div', { key: preset.id, style: { background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' } },
                        el('div', { className: 'bc-row', style: { justifyContent: 'space-between' } },
                          el('strong', { style: { fontSize: '13px' } }, preset.name),
                          el('span', { className: 'bc-mono', style: { fontSize: '10px', color: '#64748b' } }, preset.displayMode)
                        ),
                        el('p', { style: { fontSize: '11px', color: '#64748b', margin: 0 } }, preset.description),
                        el('div', { style: { marginTop: '4px' } },
                          el('button', {
                            type: 'button',
                            className: 'bc-btn bc-btn-sm bc-mm-touch-btn',
                            onClick: function () { createMenuFromPreset(preset); },
                          }, 'Use Preset')
                        )
                      );
                    })
                  )
                )
              )
            : el('div', null,
                el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '14px' } },
                  el('div', { className: 'bc-row' },
                    el('select', {
                      className: 'bc-select',
                      style: { width: 'auto', minWidth: '200px' },
                      value: activeMenu ? activeMenu.id : '',
                      onChange: function (e) { setSelectedMmId(e.target.value); setSelectedMmItemId(''); },
                    }, menus.map(function (m) { return el('option', { key: m.id, value: m.id }, m.name + ' (' + m.slug + ')'); })),
                    el('input', {
                      type: 'text',
                      className: 'bc-input',
                      style: { width: '180px' },
                      value: activeMenu ? activeMenu.name : '',
                      onChange: function (e) {
                        var v = e.target.value;
                        mutateMenu(function (m) { m.name = v; return m; });
                      },
                    }),
                    el('input', {
                      type: 'text',
                      className: 'bc-input bc-mono',
                      style: { width: '150px' },
                      value: activeMenu ? activeMenu.slug : '',
                      onChange: function (e) {
                        var v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-');
                        mutateMenu(function (m) { m.slug = v; return m; });
                      },
                    })
                  ),
                  el('div', { className: 'bc-row' },
                    el('div', { className: 'bc-seg' },
                      ['builder', 'connections', 'theme'].map(function (sub) {
                        var lbl = sub === 'builder' ? 'Builder' : sub === 'connections' ? 'Connections' : 'Theme & Mobile';
                        return el('button', {
                          key: sub,
                          type: 'button',
                          className: mmSubTab === sub ? 'is-active' : '',
                          onClick: function () { setMmSubTab(sub); },
                        }, lbl);
                      })
                    ),
                    el('button', {
                      type: 'button',
                      className: 'bc-btn bc-btn-sm bc-btn-danger bc-mm-touch-btn',
                      onClick: function () {
                        updateConfig(function (prev) {
                          var next = deepClone(prev);
                          next.megaMenu.menus = next.megaMenu.menus.filter(function (m) { return m.id !== activeMenu.id; });
                          return next;
                        });
                        setSelectedMmId('');
                      },
                    }, 'Delete Menu')
                  )
                ),

                mmSubTab === 'builder' && activeMenu && el('div', null,
                  el('div', { className: 'bc-subbox' },
                    el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '8px' } },
                      el('strong', { style: { fontSize: '12px' } }, 'Top-Level Navigation Items (' + items.length + ')'),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-mm-touch-btn',
                        onClick: function () {
                          var newId = 'mmi-' + Date.now();
                          mutateMenu(function (m) {
                            m.items.push({
                              id: newId, label: 'Item ' + (m.items.length + 1), url: '#', target: '_self',
                              iconId: '', conditionId: '', visibility: 'all', hasMegaPanel: true,
                              layout: 'multi-column', columnPreset: '2-equal', panelWidth: '1080px',
                              columns: [{ id: 'col-' + Date.now(), title: 'Column 1', span: 6, visibility: 'all', widgets: [] }, { id: 'col-' + Date.now() + 'b', title: 'Column 2', span: 6, visibility: 'all', widgets: [] }],
                              tabs: [],
                              featuredCard: { enabled: false, eyebrow: 'Featured', title: '', description: '', imageUrl: '', altText: '', ctaLabel: 'Learn more', ctaUrl: '#', target: '_self' },
                            });
                            return m;
                          });
                          setSelectedMmItemId(newId);
                        },
                      }, '+ Add Top Item')
                    ),
                    el('div', { className: 'bc-mm-topbar-strip' },
                      items.map(function (it) {
                        var isSel = activeItem && activeItem.id === it.id;
                        return el('button', {
                          key: it.id,
                          type: 'button',
                          className: 'bc-btn bc-btn-sm bc-mm-topbar-chip bc-mm-touch-btn' + (isSel ? ' bc-btn-on' : ''),
                          onClick: function () { setSelectedMmItemId(it.id); setSelectedMmTabIdx(0); },
                        }, it.label + ' (' + (it.layout || 'multi-column') + ')');
                      })
                    )
                  ),

                  activeItem && el('div', { className: 'bc-subbox' },
                    el('div', { className: 'bc-grid-4' },
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Item Label'),
                        el('input', { type: 'text', className: 'bc-input', value: activeItem.label || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.label = v; return it; }); } })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Link URL'),
                        el('input', { type: 'text', className: 'bc-input', value: activeItem.url || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.url = v; return it; }); } })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Dropdown Layout'),
                        el('select', {
                          className: 'bc-select',
                          value: activeItem.layout || 'multi-column',
                          onChange: function (e) {
                            var v = e.target.value;
                            mutateItem(function (it) {
                              it.layout = v;
                              if (v === 'sidebar-tabs' && (!it.tabs || !it.tabs.length)) {
                                it.tabs = [{ id: 'tab-' + Date.now(), label: 'Overview', description: '', iconId: 'builtin-layers', url: '#', columns: [{ id: 'tcol-' + Date.now(), title: 'Column 1', span: 12, visibility: 'all', widgets: [] }] }];
                              }
                              if (v === 'featured-split' && it.featuredCard) {
                                it.featuredCard.enabled = true;
                              }
                              if (v === 'compact-flyout') {
                                it.panelWidth = '300px';
                                it.columns = applyPreset(it.columns || [], '1-full');
                              }
                              return it;
                            });
                          },
                        },
                          el('option', { value: 'multi-column' }, 'Multi-Column'),
                          el('option', { value: 'sidebar-tabs' }, 'Sidebar Tabs'),
                          el('option', { value: 'featured-split' }, 'Featured Split'),
                          el('option', { value: 'compact-flyout' }, 'Compact Flyout')
                        )
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Columns Preset'),
                        el('select', {
                          className: 'bc-select',
                          disabled: activeItem.layout === 'sidebar-tabs',
                          value: activeItem.columnPreset || '2-equal',
                          onChange: function (e) {
                            var p = e.target.value;
                            mutateItem(function (it) {
                              it.columnPreset = p;
                              it.columns = applyPreset(it.columns || [], p);
                              return it;
                            });
                          },
                        },
                          Object.keys(COLUMN_PRESETS).map(function (k) { return el('option', { key: k, value: k }, k); })
                        )
                      )
                    ),

                    el('div', { className: 'bc-grid-2', style: { marginTop: '10px', marginBottom: '12px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' } },
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Second-Row Subtext (optional)'),
                        el('input', { type: 'text', className: 'bc-input', placeholder: 'e.g. Explore tools', value: activeItem.subtitle || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.subtitle = v; return it; }); } })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Highlight Badge (text + color)'),
                        el('div', { className: 'bc-row', style: { gap: '6px' } },
                          el('input', {
                            type: 'text',
                            className: 'bc-input',
                            style: { width: '110px' },
                            placeholder: 'NEW',
                            value: (activeItem.badge && activeItem.badge.text) || '',
                            onChange: function (e) {
                              var v = e.target.value;
                              mutateItem(function (it) {
                                if (!v.trim()) { it.badge = undefined; } else { it.badge = { text: v, color: (it.badge && it.badge.color) || '#2563eb' }; }
                                return it;
                              });
                            },
                          }),
                          el('input', {
                            type: 'text',
                            className: 'bc-input bc-mono',
                            style: { width: '96px' },
                            placeholder: '#2563eb',
                            value: (activeItem.badge && activeItem.badge.color) || '#2563eb',
                            onChange: function (e) {
                              var c = e.target.value;
                              mutateItem(function (it) {
                                it.badge = { text: (it.badge && it.badge.text) || 'NEW', color: c };
                                return it;
                              });
                            },
                          }),
                          BADGE_PRESETS.map(function (bp) {
                            return el('button', {
                              key: bp.text,
                              type: 'button',
                              className: 'bc-btn bc-btn-sm',
                              style: { padding: '2px 7px', fontSize: '10px', color: bp.color, borderColor: bp.color },
                              onClick: function () { mutateItem(function (it) { it.badge = { text: bp.text, color: bp.color }; return it; }); },
                            }, bp.text);
                          })
                        )
                      )
                    ),

                    el('div', { className: 'bc-grid-3', style: { marginBottom: '12px' } },
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Dropdown BG Image URL (optional)'),
                        el('input', {
                          type: 'text',
                          className: 'bc-input',
                          placeholder: 'https://…/bg.jpg',
                          value: (activeItem.panelBackground && activeItem.panelBackground.imageUrl) || '',
                          onChange: function (e) {
                            var v = e.target.value;
                            mutateItem(function (it) {
                              it.panelBackground = Object.assign({ imageUrl: '', scrimColor: '#0f172a', scrimOpacity: 0.72 }, it.panelBackground || {}, { imageUrl: v });
                              return it;
                            });
                          },
                        })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'BG Scrim Color'),
                        el('input', {
                          type: 'text',
                          className: 'bc-input bc-mono',
                          placeholder: '#0f172a',
                          value: (activeItem.panelBackground && activeItem.panelBackground.scrimColor) || '#0f172a',
                          onChange: function (e) {
                            var v = e.target.value;
                            mutateItem(function (it) {
                              it.panelBackground = Object.assign({ imageUrl: '', scrimColor: '#0f172a', scrimOpacity: 0.72 }, it.panelBackground || {}, { scrimColor: v });
                              return it;
                            });
                          },
                        })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Scrim Opacity (' + Math.round(((activeItem.panelBackground && typeof activeItem.panelBackground.scrimOpacity === 'number') ? activeItem.panelBackground.scrimOpacity : 0.72) * 100) + '%)'),
                        el('input', {
                          type: 'range',
                          min: 0,
                          max: 1,
                          step: 0.05,
                          value: (activeItem.panelBackground && typeof activeItem.panelBackground.scrimOpacity === 'number') ? activeItem.panelBackground.scrimOpacity : 0.72,
                          onChange: function (e) {
                            var v = parseFloat(e.target.value);
                            mutateItem(function (it) {
                              it.panelBackground = Object.assign({ imageUrl: '', scrimColor: '#0f172a', scrimOpacity: 0.72 }, it.panelBackground || {}, { scrimOpacity: isNaN(v) ? 0.72 : v });
                              return it;
                            });
                          },
                        })
                      )
                    ),

                    el('div', { className: 'bc-row', style: { justifyContent: 'space-between', marginBottom: '12px' } },
                      el('span', { style: { fontSize: '12px', color: '#64748b' } }, 'Drag widgets between columns or tap + buttons below.'),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm bc-btn-danger bc-mm-touch-btn',
                        onClick: function () {
                          mutateMenu(function (m) { m.items = m.items.filter(function (x) { return x.id !== activeItem.id; }); return m; });
                          setSelectedMmItemId('');
                        },
                      }, 'Remove Top Item')
                    ),

                    activeItem.layout === 'sidebar-tabs'
                      ? el('div', null,
                          el('div', { className: 'bc-row', style: { marginBottom: '10px' } },
                            (activeItem.tabs || []).map(function (t, ti) {
                              return el('button', {
                                key: t.id,
                                type: 'button',
                                className: 'bc-btn bc-btn-sm bc-mm-touch-btn' + (selectedMmTabIdx === ti ? ' bc-btn-on' : ''),
                                onClick: function () { setSelectedMmTabIdx(ti); },
                              }, t.label);
                            }),
                            el('button', {
                              type: 'button',
                              className: 'bc-btn bc-btn-sm bc-mm-touch-btn',
                              onClick: function () {
                                mutateItem(function (it) {
                                  it.tabs.push({ id: 'tab-' + Date.now(), label: 'Tab ' + (it.tabs.length + 1), description: '', iconId: '', url: '#', columns: [{ id: 'tc-' + Date.now(), title: 'Column 1', span: 12, visibility: 'all', widgets: [] }] });
                                  return it;
                                });
                              },
                            }, '+ Add Tab')
                          ),
                          activeItem.tabs && activeItem.tabs[selectedMmTabIdx] && renderColumnsEditor(activeItem.tabs[selectedMmTabIdx].columns || [])
                        )
                      : el('div', null,
                          renderColumnsEditor(activeItem.columns || []),
                          activeItem.layout === 'featured-split' && el('div', { className: 'bc-subbox', style: { marginTop: '12px', background: '#ffffff' } },
                            el('strong', { style: { display: 'block', marginBottom: '8px', fontSize: '12px' } }, 'Featured Highlight Card'),
                            el('div', { className: 'bc-grid-2' },
                              el('div', { className: 'bc-field' },
                                el('label', null, 'Title'),
                                el('input', { type: 'text', className: 'bc-input', value: (activeItem.featuredCard && activeItem.featuredCard.title) || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.featuredCard.enabled = true; it.featuredCard.title = v; return it; }); } })
                              ),
                              el('div', { className: 'bc-field' },
                                el('label', null, 'CTA Label'),
                                el('input', { type: 'text', className: 'bc-input', value: (activeItem.featuredCard && activeItem.featuredCard.ctaLabel) || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.featuredCard.ctaLabel = v; return it; }); } })
                              ),
                              el('div', { className: 'bc-field' },
                                el('label', null, 'Image URL'),
                                el('input', { type: 'text', className: 'bc-input', value: (activeItem.featuredCard && activeItem.featuredCard.imageUrl) || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.featuredCard.imageUrl = v; return it; }); } })
                              ),
                              el('div', { className: 'bc-field' },
                                el('label', null, 'CTA URL'),
                                el('input', { type: 'text', className: 'bc-input', value: (activeItem.featuredCard && activeItem.featuredCard.ctaUrl) || '', onChange: function (e) { var v = e.target.value; mutateItem(function (it) { it.featuredCard.ctaUrl = v; return it; }); } })
                              )
                            )
                          )
                        )
                  )
                ),

                mmSubTab === 'connections' && activeMenu && el('div', { className: 'bc-subbox' },
                  el('h3', { style: { margin: '0 0 10px', fontSize: '14px' } }, 'All 5 WordPress Connection Modes'),
                  el('div', { className: 'bc-toggle-row', style: { marginBottom: '10px' } },
                    el('span', null, 'Auto-replace primary theme menu location (primary / main / header / menu-1)'),
                    el(ToggleBtn, {
                      checked: Boolean(activeMenu.connection && activeMenu.connection.autoReplacePrimary),
                      onChange: function (val) { mutateMenu(function (m) { m.connection.autoReplacePrimary = val; return m; }); },
                    })
                  ),
                  el('div', { className: 'bc-field' },
                    el('label', null, 'Replace Specific Registered Theme Locations'),
                    registeredLocs.length === 0
                      ? el('p', { style: { fontSize: '12px', color: '#64748b', margin: 0 } }, 'No registered WP nav menu locations reported by active theme.')
                      : el('div', { className: 'bc-row' },
                          registeredLocs.map(function (loc) {
                            var locs = (activeMenu.connection && activeMenu.connection.replaceLocations) || [];
                            var active = locs.indexOf(loc.slug) !== -1;
                            return el('button', {
                              key: loc.slug,
                              type: 'button',
                              className: 'bc-btn bc-btn-sm bc-mm-touch-btn' + (active ? ' bc-btn-on' : ''),
                              onClick: function () {
                                mutateMenu(function (m) {
                                  var arr = m.connection.replaceLocations || [];
                                  m.connection.replaceLocations = active ? arr.filter(function (x) { return x !== loc.slug; }) : arr.concat([loc.slug]);
                                  return m;
                                });
                              },
                            }, (active ? '✓ ' : '') + loc.label + ' (' + loc.slug + ')');
                          })
                        )
                  ),
                  el('div', { className: 'bc-grid-2' },
                    el('div', { className: 'bc-toggle-row' },
                      el('span', null, 'Gutenberg Block (' + (boot.pluginSlug || 'blockcraft') + '/mega-menu)'),
                      el(ToggleBtn, {
                        checked: activeMenu.connection ? activeMenu.connection.enableBlock !== false : true,
                        onChange: function (val) { mutateMenu(function (m) { m.connection.enableBlock = val; return m; }); },
                      })
                    ),
                    el('div', { className: 'bc-toggle-row' },
                      el('span', null, 'Shortcode: [blockcraft_mega_menu id="' + activeMenu.slug + '"]'),
                      el('div', { className: 'bc-row', style: { gap: '6px' } },
                        el('button', {
                          type: 'button',
                          className: 'bc-btn bc-btn-sm',
                          onClick: function () { copyToClipboard('[blockcraft_mega_menu id="' + activeMenu.slug + '"]', 'Shortcode'); },
                        }, 'Copy'),
                        el(ToggleBtn, {
                          checked: activeMenu.connection ? activeMenu.connection.enableShortcode !== false : true,
                          onChange: function (val) { mutateMenu(function (m) { m.connection.enableShortcode = val; return m; }); },
                        })
                      )
                    )
                  ),
                  el('div', { className: 'bc-field', style: { marginTop: '12px' } },
                    el('label', null, 'Overlay Trigger CSS Selector (binds panel to existing theme link)'),
                    el('input', {
                      type: 'text',
                      className: 'bc-input bc-mono',
                      placeholder: 'e.g. #menu-item-42 > a, .nav-products-trigger',
                      value: (activeMenu.connection && activeMenu.connection.overlayTriggerSelector) || '',
                      onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.connection.overlayTriggerSelector = v; return m; }); },
                    })
                  )
                ),

                mmSubTab === 'theme' && activeMenu && el('div', { style: { display: 'grid', gap: '16px' } },
                  el('div', { className: 'bc-subbox' },
                    el('h3', { style: { margin: '0 0 10px', fontSize: '14px' } }, 'Display Mode & Header Behavior'),
                    el('div', { className: 'bc-grid-2', style: { marginBottom: '12px' } },
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Navigation Display Mode'),
                        el('select', {
                          className: 'bc-select',
                          value: activeMenu.displayMode || 'horizontal',
                          onChange: function (e) {
                            var mode = e.target.value;
                            mutateMenu(function (m) {
                              m.displayMode = mode;
                              m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {});
                              return m;
                            });
                          },
                        }, DISPLAY_MODES.map(function (dm) { return el('option', { key: dm.id, value: dm.id }, dm.label); }))
                      ),
                      (activeMenu.displayMode === 'vertical-sidebar' || activeMenu.displayMode === 'icon-rail' || activeMenu.displayMode === 'push-drawer') && el('div', { className: 'bc-field' },
                        el('label', null, 'Sidebar / Drawer Side'),
                        el('select', {
                          className: 'bc-select',
                          value: (activeMenu.headerBehavior && activeMenu.headerBehavior.sidebarSide) || 'left',
                          onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { sidebarSide: v }); return m; }); },
                        }, el('option', { value: 'left' }, 'Left'), el('option', { value: 'right' }, 'Right'))
                      )
                    ),
                    (activeMenu.displayMode === 'horizontal' || !activeMenu.displayMode || activeMenu.displayMode === 'one-page') && el('div', { className: 'bc-grid-2', style: { marginBottom: '8px' } },
                      el('div', { className: 'bc-toggle-row' },
                        el('span', null, 'Sticky header on scroll'),
                        el(ToggleBtn, {
                          checked: Boolean(activeMenu.headerBehavior && activeMenu.headerBehavior.sticky),
                          onChange: function (val) { mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { sticky: val }); return m; }); },
                        })
                      ),
                      el('div', { className: 'bc-toggle-row' },
                        el('span', null, 'Transparent over hero'),
                        el(ToggleBtn, {
                          checked: Boolean(activeMenu.headerBehavior && activeMenu.headerBehavior.transparentOverHero),
                          onChange: function (val) { mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { transparentOverHero: val }); return m; }); },
                        })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Sticky Offset (px)'),
                        el('input', { type: 'number', min: 0, className: 'bc-input', value: (activeMenu.headerBehavior && activeMenu.headerBehavior.stickyOffsetPx) || 0, onChange: function (e) { var v = Math.max(0, parseInt(e.target.value, 10) || 0); mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { stickyOffsetPx: v }); return m; }); } })
                      ),
                      el('div', { className: 'bc-field' },
                        el('label', null, 'Solid BG on Scroll'),
                        el('input', { type: 'text', className: 'bc-input bc-mono', value: (activeMenu.headerBehavior && activeMenu.headerBehavior.solidBgOnScroll) || '#ffffff', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { solidBgOnScroll: v }); return m; }); } })
                      )
                    ),
                    activeMenu.displayMode === 'icon-rail' && el('div', { className: 'bc-field', style: { maxWidth: '220px' } },
                      el('label', null, 'Collapsed Icon Rail Width (px)'),
                      el('input', { type: 'number', min: 48, max: 120, className: 'bc-input', value: (activeMenu.headerBehavior && activeMenu.headerBehavior.iconRailWidthPx) || 72, onChange: function (e) { var v = Math.max(48, Math.min(120, parseInt(e.target.value, 10) || 72)); mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { iconRailWidthPx: v }); return m; }); } })
                    ),
                    activeMenu.displayMode === 'push-drawer' && el('div', { className: 'bc-toggle-row' },
                      el('span', null, 'Push page content aside when open'),
                      el(ToggleBtn, {
                        checked: activeMenu.headerBehavior ? activeMenu.headerBehavior.pushContent !== false : true,
                        onChange: function (val) { mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { pushContent: val }); return m; }); },
                      })
                    ),
                    activeMenu.displayMode === 'one-page' && el('div', { className: 'bc-grid-2' },
                      el('div', { className: 'bc-toggle-row' },
                        el('span', null, 'Smooth anchor scrolling'),
                        el(ToggleBtn, {
                          checked: activeMenu.headerBehavior ? activeMenu.headerBehavior.smoothScroll !== false : true,
                          onChange: function (val) { mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { smoothScroll: val }); return m; }); },
                        })
                      ),
                      el('div', { className: 'bc-toggle-row' },
                        el('span', null, 'Active section Scroll-Spy'),
                        el(ToggleBtn, {
                          checked: activeMenu.headerBehavior ? activeMenu.headerBehavior.scrollSpy !== false : true,
                          onChange: function (val) { mutateMenu(function (m) { m.headerBehavior = Object.assign(defaultHeaderBehavior(), m.headerBehavior || {}, { scrollSpy: val }); return m; }); },
                        })
                      )
                    )
                  ),

                  el('div', { className: 'bc-subbox' },
                    el('h3', { style: { margin: '0 0 10px', fontSize: '14px' } }, 'Dual Logos (Default + Sticky / Mobile Alt)'),
                    el('div', { className: 'bc-grid-2' },
                      el('div', { className: 'bc-field' }, el('label', null, 'Default Logo URL'), el('input', { type: 'text', className: 'bc-input', placeholder: 'https://…/logo.svg', value: (activeMenu.logos && activeMenu.logos.defaultUrl) || '', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.logos = Object.assign(defaultLogos(), m.logos || {}, { defaultUrl: v }); return m; }); } })),
                      el('div', { className: 'bc-field' }, el('label', null, 'Sticky / Mobile Alt Logo URL'), el('input', { type: 'text', className: 'bc-input', placeholder: 'https://…/logo-dark.svg', value: (activeMenu.logos && activeMenu.logos.altLogoUrl) || '', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.logos = Object.assign(defaultLogos(), m.logos || {}, { altLogoUrl: v }); return m; }); } })),
                      el('div', { className: 'bc-field' }, el('label', null, 'Logo Alt Text'), el('input', { type: 'text', className: 'bc-input', placeholder: 'Brand Name', value: (activeMenu.logos && activeMenu.logos.altText) || '', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.logos = Object.assign(defaultLogos(), m.logos || {}, { altText: v }); return m; }); } })),
                      el('div', { className: 'bc-field' }, el('label', null, 'Max Logo Height (px)'), el('input', { type: 'number', min: 16, max: 120, className: 'bc-input', value: (activeMenu.logos && activeMenu.logos.maxHeightPx) || 36, onChange: function (e) { var v = Math.max(16, Math.min(120, parseInt(e.target.value, 10) || 36)); mutateMenu(function (m) { m.logos = Object.assign(defaultLogos(), m.logos || {}, { maxHeightPx: v }); return m; }); } }))
                    )
                  ),

                  el('div', { className: 'bc-grid-2' },
                    el('div', { className: 'bc-subbox' },
                      el('h3', { style: { margin: '0 0 10px', fontSize: '14px' } }, 'Desktop Appearance'),
                      el('div', { className: 'bc-grid-2' },
                        el('div', { className: 'bc-field' }, el('label', null, 'Accent Color'), el('input', { type: 'text', className: 'bc-input bc-mono', value: activeMenu.theme.accentColor || '#2563eb', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.accentColor = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Surface Color'), el('input', { type: 'text', className: 'bc-input bc-mono', value: activeMenu.theme.surfaceColor || '#ffffff', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.surfaceColor = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Max Width'), el('input', { type: 'text', className: 'bc-input bc-mono', value: activeMenu.theme.maxWidth || '1120px', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.maxWidth = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Border Radius'), el('input', { type: 'text', className: 'bc-input bc-mono', value: activeMenu.theme.borderRadius || '12px', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.borderRadius = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Trigger Mode'), el('select', { className: 'bc-select', value: activeMenu.theme.trigger || 'hover', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.trigger = v; return m; }); } }, el('option', { value: 'hover' }, 'Hover'), el('option', { value: 'click' }, 'Click'))),
                        el('div', { className: 'bc-field' }, el('label', null, 'Animation'), el('select', { className: 'bc-select', value: activeMenu.theme.animation || 'slide-down', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.theme.animation = v; return m; }); } }, el('option', { value: 'slide-down' }, 'Slide Down'), el('option', { value: 'fade' }, 'Fade'), el('option', { value: 'none' }, 'None')))
                      )
                    ),
                    el('div', { className: 'bc-subbox' },
                      el('h3', { style: { margin: '0 0 10px', fontSize: '14px' } }, 'Mobile Slide-In Drawer'),
                      el('div', { className: 'bc-grid-2' },
                        el('div', { className: 'bc-field' }, el('label', null, 'Drawer Side'), el('select', { className: 'bc-select', value: activeMenu.mobile.drawerSide || 'right', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.mobile.drawerSide = v; return m; }); } }, el('option', { value: 'right' }, 'Right'), el('option', { value: 'left' }, 'Left'))),
                        el('div', { className: 'bc-field' }, el('label', null, 'Toggle Label'), el('input', { type: 'text', className: 'bc-input', value: activeMenu.mobile.toggleLabel || 'Menu', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.mobile.toggleLabel = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Footer CTA Label'), el('input', { type: 'text', className: 'bc-input', value: activeMenu.mobile.footerCtaLabel || '', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.mobile.footerCtaLabel = v; return m; }); } })),
                        el('div', { className: 'bc-field' }, el('label', null, 'Footer CTA URL'), el('input', { type: 'text', className: 'bc-input', value: activeMenu.mobile.footerCtaUrl || '#', onChange: function (e) { var v = e.target.value; mutateMenu(function (m) { m.mobile.footerCtaUrl = v; return m; }); } }))
                      ),
                      el('div', { className: 'bc-toggle-row', style: { marginBottom: '8px' } },
                        el('span', null, 'Swipe-to-close gesture'),
                        el(ToggleBtn, { checked: activeMenu.mobile.swipeToClose !== false, onChange: function (val) { mutateMenu(function (m) { m.mobile.swipeToClose = val; return m; }); } })
                      ),
                      el('div', { className: 'bc-toggle-row' },
                        el('span', null, 'Show brand header inside drawer'),
                        el(ToggleBtn, { checked: activeMenu.mobile.showBrandHeader !== false, onChange: function (val) { mutateMenu(function (m) { m.mobile.showBrandHeader = val; return m; }); } })
                      )
                    )
                  ),

                  STYLE_PRESETS.length > 0 && el('div', { className: 'bc-subbox' },
                    el('h3', { style: { margin: '0 0 8px', fontSize: '14px' } }, 'Style Presets (Creates a New Menu)'),
                    el('div', { className: 'bc-row', style: { gap: '8px' } },
                      STYLE_PRESETS.map(function (preset) {
                        return el('button', {
                          key: preset.id,
                          type: 'button',
                          className: 'bc-btn bc-btn-sm bc-mm-touch-btn',
                          onClick: function () { createMenuFromPreset(preset); },
                        }, '+ ' + preset.name);
                      })
                    )
                  )
                )
              )
        )
      );
    }

    // -------------------------------------------------------------------------
    // TAB: FRONTEND SPEED & PERFORMANCE CONTROLS
    // -------------------------------------------------------------------------
    function renderPerformance() {
      var perf = config.performance || {};
      function patchPerf(patch) {
        updateConfig(Object.assign({}, config, { performance: Object.assign({}, perf, patch) }));
      }
      function applyPreset(name) {
        if (name === 'clean') {
          patchPerf({ minifyAssets: true, smartInlineCss: true, inlineCssThresholdKb: 16, conditionalFrontendCss: true, disableEmojis: true, cleanHeadTags: true, disableEmbeds: false, dequeueDashiconsGuests: false, disableXmlRpc: false, removeClassicThemeStyles: false, speculationRulesEnabled: true, speculationMode: 'prefetch', speculationEagerness: 'conservative', asyncImageDecoding: true, smartLazyAndLcp: true, lcpSkipCount: 1, dequeueJqueryMigrate: false, heartbeatFrontendMode: 'default', heartbeatEditorMode: 'default', heartbeatIntervalSec: 60 });
        } else if (name === 'balanced') {
          patchPerf({ minifyAssets: true, smartInlineCss: true, inlineCssThresholdKb: 24, conditionalFrontendCss: true, disableEmojis: true, cleanHeadTags: true, disableEmbeds: true, dequeueDashiconsGuests: true, disableXmlRpc: true, removeClassicThemeStyles: false, speculationRulesEnabled: true, speculationMode: 'prefetch', speculationEagerness: 'moderate', asyncImageDecoding: true, smartLazyAndLcp: true, lcpSkipCount: 1, dequeueJqueryMigrate: false, heartbeatFrontendMode: 'throttle', heartbeatEditorMode: 'default', heartbeatIntervalSec: 60 });
        } else {
          patchPerf({ minifyAssets: true, smartInlineCss: true, inlineCssThresholdKb: 32, conditionalFrontendCss: true, disableEmojis: true, cleanHeadTags: true, disableEmbeds: true, dequeueDashiconsGuests: true, disableXmlRpc: true, removeClassicThemeStyles: true, speculationRulesEnabled: true, speculationMode: 'prerender', speculationEagerness: 'moderate', asyncImageDecoding: true, smartLazyAndLcp: true, lcpSkipCount: 1, dequeueJqueryMigrate: true, heartbeatFrontendMode: 'disable', heartbeatEditorMode: 'throttle', heartbeatIntervalSec: 120 });
        }
        setNotice({ type: 'success', text: 'Applied speed profile. Click Save Changes to activate.' });
      }
      function addHint(key, draft, reset) {
        var clean = String(draft || '').trim();
        if (!clean) return;
        var list = Array.isArray(perf[key]) ? perf[key].slice() : [];
        if (list.indexOf(clean) === -1) {
          list.push(clean);
          var patch = {};
          patch[key] = list;
          patchPerf(patch);
        }
        reset('');
      }
      function removeHint(key, val) {
        var list = Array.isArray(perf[key]) ? perf[key].filter(function (x) { return x !== val; }) : [];
        var patch = {};
        patch[key] = list;
        patchPerf(patch);
      }

      return el('div', { className: 'bc-card' },
        el('div', { className: 'bc-card-head' },
          el('div', null,
            el('h2', null, 'Frontend Speed & Performance Controls'),
            el('p', { className: 'bc-muted' }, 'Safe Core Web Vitals wins are ON by default; aggressive toggles stay OFF until opted in.')
          ),
          el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-mm-touch-btn', onClick: function () { applyPreset('clean'); } }, 'Clean Default'),
            el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-mm-touch-btn', onClick: function () { applyPreset('balanced'); } }, 'Balanced Speed'),
            el('button', { type: 'button', className: 'bc-btn bc-btn-sm bc-mm-touch-btn', onClick: function () { applyPreset('max'); } }, 'Maximum Speed')
          )
        ),

        el('div', { className: 'bc-grid-2' },
          el('div', { className: 'bc-subbox' },
            el('h3', { style: { marginTop: 0 } }, 'CSS & JS Delivery'),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, el('span', null, 'Minify CSS & JS output (Safe)'), el(ToggleBtn, { checked: perf.minifyAssets, onChange: function (v) { patchPerf({ minifyAssets: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, el('span', null, 'Smart inline small CSS (Safe)'), el(ToggleBtn, { checked: perf.smartInlineCss, onChange: function (v) { patchPerf({ smartInlineCss: v }); } })),
            el('div', { style: { marginBottom: '10px' } },
              el('label', { className: 'bc-label' }, 'Inline CSS Threshold (KB): ' + (perf.inlineCssThresholdKb || 16) + ' KB'),
              el('input', { type: 'range', min: 2, max: 64, step: 2, value: perf.inlineCssThresholdKb || 16, onChange: function (e) { patchPerf({ inlineCssThresholdKb: Number(e.target.value) }); } })
            ),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, el('span', null, 'Conditional frontend CSS loading (Safe)'), el(ToggleBtn, { checked: perf.conditionalFrontendCss, onChange: function (v) { patchPerf({ conditionalFrontendCss: v }); } }))
          ),

          el('div', { className: 'bc-subbox' },
            el('h3', { style: { marginTop: 0 } }, 'WordPress Bloat Cleanup'),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Disable WP emojis (Safe)'), el(ToggleBtn, { checked: perf.disableEmojis, onChange: function (v) { patchPerf({ disableEmojis: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Clean <head> discovery tags (Safe)'), el(ToggleBtn, { checked: perf.cleanHeadTags, onChange: function (v) { patchPerf({ cleanHeadTags: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Disable oEmbed / wp-embed.js (Moderate)'), el(ToggleBtn, { checked: perf.disableEmbeds, onChange: function (v) { patchPerf({ disableEmbeds: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Dequeue Dashicons for guests (Moderate)'), el(ToggleBtn, { checked: perf.dequeueDashiconsGuests, onChange: function (v) { patchPerf({ dequeueDashiconsGuests: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Disable XML-RPC & pingbacks (Moderate)'), el(ToggleBtn, { checked: perf.disableXmlRpc, onChange: function (v) { patchPerf({ disableXmlRpc: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, el('span', null, 'Remove classic theme styles (Aggressive)'), el(ToggleBtn, { checked: perf.removeClassicThemeStyles, onChange: function (v) { patchPerf({ removeClassicThemeStyles: v }); } }))
          ),

          el('div', { className: 'bc-subbox' },
            el('h3', { style: { marginTop: 0 } }, 'Instant Navigation (Speculation Rules)'),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, el('span', null, 'Enable Speculation Rules (Safe)'), el(ToggleBtn, { checked: perf.speculationRulesEnabled, onChange: function (v) { patchPerf({ speculationRulesEnabled: v }); } })),
            el('div', { className: 'bc-grid-2', style: { marginBottom: '10px' } },
              el('div', null, el('label', { className: 'bc-label' }, 'Mode'), el('select', { className: 'bc-input', value: perf.speculationMode || 'prefetch', onChange: function (e) { patchPerf({ speculationMode: e.target.value }); } }, el('option', { value: 'prefetch' }, 'Prefetch'), el('option', { value: 'prerender' }, 'Prerender'))),
              el('div', null, el('label', { className: 'bc-label' }, 'Eagerness'), el('select', { className: 'bc-input', value: perf.speculationEagerness || 'conservative', onChange: function (e) { patchPerf({ speculationEagerness: e.target.value }); } }, el('option', { value: 'conservative' }, 'Conservative'), el('option', { value: 'moderate' }, 'Moderate'), el('option', { value: 'eager' }, 'Eager')))
            ),
            el('label', { className: 'bc-label' }, 'Exclude Paths'),
            el('div', { style: { display: 'flex', gap: '6px' } },
              el('input', { type: 'text', className: 'bc-input bc-mono', placeholder: '/checkout/*', value: perfExcludeDraft, onChange: function (e) { setPerfExcludeDraft(e.target.value); } }),
              el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { addHint('speculationExcludePaths', perfExcludeDraft, setPerfExcludeDraft); } }, 'Add')
            ),
            (perf.speculationExcludePaths || []).map(function (p) {
              return el('div', { key: p, style: { display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '12px' } }, el('code', { className: 'bc-mono' }, p), el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { removeHint('speculationExcludePaths', p); } }, 'Remove'));
            })
          ),

          el('div', { className: 'bc-subbox' },
            el('h3', { style: { marginTop: 0 } }, 'Media, LCP Hints & Scripts'),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Async image decoding (Safe)'), el(ToggleBtn, { checked: perf.asyncImageDecoding, onChange: function (v) { patchPerf({ asyncImageDecoding: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } }, el('span', null, 'Smart lazy & hero LCP priority (Safe)'), el(ToggleBtn, { checked: perf.smartLazyAndLcp, onChange: function (v) { patchPerf({ smartLazyAndLcp: v }); } })),
            el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } }, el('span', null, 'Dequeue jQuery Migrate (Aggressive)'), el(ToggleBtn, { checked: perf.dequeueJqueryMigrate, onChange: function (v) { patchPerf({ dequeueJqueryMigrate: v }); } })),
            el('div', { className: 'bc-grid-2', style: { marginBottom: '10px' } },
              el('div', null, el('label', { className: 'bc-label' }, 'Frontend Heartbeat'), el('select', { className: 'bc-input', value: perf.heartbeatFrontendMode || 'default', onChange: function (e) { patchPerf({ heartbeatFrontendMode: e.target.value }); } }, el('option', { value: 'default' }, 'Default'), el('option', { value: 'throttle' }, 'Throttle'), el('option', { value: 'disable' }, 'Disable'))),
              el('div', null, el('label', { className: 'bc-label' }, 'Editor Heartbeat'), el('select', { className: 'bc-input', value: perf.heartbeatEditorMode || 'default', onChange: function (e) { patchPerf({ heartbeatEditorMode: e.target.value }); } }, el('option', { value: 'default' }, 'Default'), el('option', { value: 'throttle' }, 'Throttle')))
            ),
            el('label', { className: 'bc-label' }, 'Preconnect Origins'),
            el('div', { style: { display: 'flex', gap: '6px', marginBottom: '8px' } },
              el('input', { type: 'text', className: 'bc-input bc-mono', placeholder: 'https://fonts.gstatic.com', value: perfPreconnectDraft, onChange: function (e) { setPerfPreconnectDraft(e.target.value); } }),
              el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { addHint('preconnectOrigins', perfPreconnectDraft, setPerfPreconnectDraft); } }, 'Add')
            ),
            (perf.preconnectOrigins || []).map(function (o) {
              return el('div', { key: o, style: { display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '12px' } }, el('code', { className: 'bc-mono' }, o), el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { removeHint('preconnectOrigins', o); } }, 'Remove'));
            }),
            el('label', { className: 'bc-label', style: { marginTop: '8px' } }, 'LCP Preload Images'),
            el('div', { style: { display: 'flex', gap: '6px' } },
              el('input', { type: 'text', className: 'bc-input bc-mono', placeholder: 'https://example.com/hero.webp', value: perfPreloadDraft, onChange: function (e) { setPerfPreloadDraft(e.target.value); } }),
              el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { addHint('preloadImages', perfPreloadDraft, setPerfPreloadDraft); } }, 'Add')
            ),
            (perf.preloadImages || []).map(function (u) {
              return el('div', { key: u, style: { display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '12px' } }, el('code', { className: 'bc-mono' }, u), el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { removeHint('preloadImages', u); } }, 'Remove'));
            })
          )
        )
      );
    }

    useEffect(function () {
      if (activeTab !== 'updates' || updaterStatus !== null) return;
      setUpdaterBusy(true);
      apiRequest('/updater/status', 'GET')
        .then(function (data) {
          setUpdaterStatus(data);
        })
        .catch(function (err) {
          setUpdaterStatus({ error: err.message || 'Could not load updater status.' });
        })
        .finally(function () {
          setUpdaterBusy(false);
        });
    }, [activeTab]);

    function saveUpdaterSettings(tokenAction) {
      setUpdaterBusy(true);
      var upd = config.updater || {};
      var payload = {
        enabled: Boolean(upd.enabled),
        primarySource: upd.primarySource === 'github' ? 'github' : 'drive',
        autoFallback: upd.autoFallback !== false,
        requireSha256: Boolean(upd.requireSha256),
        manifestUrl: upd.manifestUrl || '',
        githubRepo: upd.githubRepo || '',
        githubTagPrefix: upd.githubTagPrefix || 'v',
        githubIncludePrereleases: Boolean(upd.githubIncludePrereleases),
        githubAssetPattern: upd.githubAssetPattern || '',
        githubTokenAction: tokenAction || 'keep',
        githubToken: tokenAction === 'set' ? updaterTokenDraft : '',
      };
      return apiRequest('/updater/settings', 'POST', payload)
        .then(function (data) {
          setUpdaterStatus(data);
          setUpdaterTokenDraft('');
          setIsDirty(false);
          setNotice({ type: 'success', text: (data && data.message) || 'Saved dual-source updater settings.' });
          return data;
        })
        .catch(function (err) {
          setNotice({ type: 'error', text: err.message || 'Could not save updater settings.' });
        })
        .finally(function () {
          setUpdaterBusy(false);
        });
    }

    function handleCheckUpdatesNow() {
      setUpdaterBusy(true);
      var upd = config.updater || {};
      var savePromise = isDirty ? apiRequest('/updater/settings', 'POST', {
        enabled: Boolean(upd.enabled),
        primarySource: upd.primarySource === 'github' ? 'github' : 'drive',
        autoFallback: upd.autoFallback !== false,
        requireSha256: Boolean(upd.requireSha256),
        manifestUrl: upd.manifestUrl || '',
        githubRepo: upd.githubRepo || '',
        githubTagPrefix: upd.githubTagPrefix || 'v',
        githubIncludePrereleases: Boolean(upd.githubIncludePrereleases),
        githubAssetPattern: upd.githubAssetPattern || '',
        githubTokenAction: 'keep',
      }).then(function (res) {
        if (res) setUpdaterStatus(res);
        setIsDirty(false);
      }) : Promise.resolve();

      savePromise
        .then(function () { return apiRequest('/updater/check', 'POST'); })
        .then(function (data) {
          setUpdaterStatus(data);
          var srcLabel = data && data.sourceUsed === 'github' ? 'GitHub Releases' : 'Google Drive';
          var fbNote = data && data.fallbackUsed ? ' (via automatic fallback)' : '';
          if (data && data.updateAvailable) {
            setNotice({ type: 'success', text: 'Update available: v' + data.remoteVersion + ' via ' + srcLabel + fbNote + '. Visit the WordPress Plugins page to update now.' });
          } else if (data && data.ok) {
            setNotice({ type: 'success', text: 'Up to date (v' + (data.installedVersion || boot.version) + ') — verified via ' + srcLabel + fbNote + '.' });
          } else if (data && data.error) {
            setNotice({ type: 'error', text: data.error });
          }
        })
        .catch(function (err) {
          setNotice({ type: 'error', text: err.message || 'Update check failed.' });
        })
        .finally(function () {
          setUpdaterBusy(false);
        });
    }

    function normalizeDriveShareUrl(raw) {
      var trimmed = String(raw || '').trim();
      if (!trimmed) return { url: '', converted: false };
      try {
        var u = new URL(trimmed);
        var host = (u.hostname || '').toLowerCase();
        var allowed = host === 'drive.google.com' || host === 'drive.usercontent.google.com' || host === 'docs.google.com';
        if (u.protocol !== 'https:' || !allowed) return { url: trimmed, converted: false };
        var id = '';
        var m = u.pathname.match(new RegExp('/file/d/([a-zA-Z0-9_-]{10,128})(?:/|$)'));
        if (m && m[1]) {
          id = m[1];
        } else {
          var qId = (u.searchParams.get('id') || '').trim();
          if (/^[a-zA-Z0-9_-]{10,128}$/.test(qId)) id = qId;
        }
        if (!id) return { url: trimmed, converted: false };
        var canonical = 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
        return { url: canonical, converted: canonical !== trimmed };
      } catch (e) {
        return { url: trimmed, converted: false };
      }
    }

    function renderUpdates() {
      var upd = config.updater || {};
      var st = updaterStatus || {};
      var srcLabel = st.sourceUsed === 'github' ? 'GitHub Releases' : (st.sourceUsed === 'drive' ? 'Google Drive' : '');
      var tokenLocked = st.githubTokenSource === 'constant';
      var sourceLocked = Boolean(st.sourceLocked);
      var repoLocked = Boolean(st.repoLocked);
      var hasToken = Boolean(st.hasGithubToken);

      function patchUpd(patch) {
        updateConfig(function (prev) {
          var next = deepClone(prev);
          next.updater = Object.assign({}, next.updater || {}, patch);
          return next;
        });
      }
      function handleManifestInput(val) {
        var res = normalizeDriveShareUrl(val);
        patchUpd({ manifestUrl: res.url, enabled: res.url ? true : Boolean(upd.enabled) });
        if (res.converted) {
          setNotice({ type: 'success', text: 'Converted standard Google Drive share link to direct HTTPS download URL.' });
        }
      }

      return el('div', { className: 'bc-card' },
        el('div', { className: 'bc-card-header' },
          el('div', null,
            el('h2', { className: 'bc-card-title' }, 'Dual-Source Auto-Updater (Google Drive & GitHub Releases)'),
            el('p', { className: 'bc-card-sub' }, 'Receive SHA-256 verified plugin updates from Google Drive, GitHub Releases (public or private repos), or both with automatic fallback.')
          ),
          el('div', { className: 'bc-row' },
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              disabled: updaterBusy,
              onClick: function () { saveUpdaterSettings('keep'); },
            }, 'Save Updater Settings'),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              disabled: updaterBusy,
              onClick: handleCheckUpdatesNow,
            }, updaterBusy ? 'Checking…' : 'Check for Updates Now'),
            st.pluginsPageUrl && el('a', {
              href: st.pluginsPageUrl,
              className: 'bc-btn bc-btn-sm',
            }, 'Open WP Plugins Page')
          )
        ),

        el('div', { className: 'bc-grid-3', style: { marginBottom: '16px' } },
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'Installed Version'),
            el('div', { className: 'bc-mono', style: { fontSize: '18px', fontWeight: 700 } }, 'v' + (st.installedVersion || boot.version || '${config.pluginVersion}'))
          ),
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, srcLabel ? ('Latest via ' + srcLabel) : 'Latest Available'),
            el('div', { className: 'bc-mono', style: { fontSize: '18px', fontWeight: 700, color: st.updateAvailable ? '#d97706' : '#0f172a' } },
              st.remoteVersion ? ('v' + st.remoteVersion + (st.updateAvailable ? ' (Update ready)' : ' (Up to date)')) : 'Not checked yet'
            ),
            st.fallbackUsed && el('div', { style: { fontSize: '11px', color: '#b45309', marginTop: '4px' } }, 'Automatic fallback used')
          ),
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'WP Plugins Auto-Updates'),
            el('div', { style: { fontSize: '14px', fontWeight: 600, color: st.autoUpdateOn ? '#16a34a' : '#475569' } },
              st.autoUpdateOn ? 'Enabled on Plugins page' : 'Manual (toggle on Plugins page)'
            )
          )
        ),

        st.fallbackUsed && st.fallbackError && el('div', { className: 'bc-banner is-warning', style: { marginBottom: '14px' } },
          el('span', null, 'Primary source failed (' + st.fallbackError + ') — fell back cleanly to ' + (srcLabel || 'secondary source') + '.')
        ),

        st.error && el('div', { className: 'bc-banner is-error', style: { marginBottom: '14px' } },
          el('span', null, st.error)
        ),

        el('div', { className: 'bc-subbox', style: { marginBottom: '14px' } },
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '12px', flexWrap: 'wrap' } },
            el('div', null,
              el('strong', null, 'Enable Automatic Update Checks'),
              el('div', { style: { fontSize: '12px', color: '#64748b' } }, 'Checks your primary source (and optional fallback) every 6 hours in wp-admin/cron.')
            ),
            el(ToggleBtn, {
              checked: Boolean(upd.enabled),
              onChange: function (v) { patchUpd({ enabled: v }); },
            })
          ),

          el('div', { className: 'bc-grid-2', style: { gap: '12px', alignItems: 'end' } },
            el('div', { className: 'bc-field' },
              el('label', null, 'Primary Update Source' + (sourceLocked ? (' (Locked via ' + (st.updateSourceConstant || 'wp-config.php') + ')') : '')),
              el('select', {
                className: 'bc-input',
                disabled: sourceLocked,
                value: sourceLocked ? (st.primarySource === 'github' ? 'github' : 'drive') : (upd.primarySource === 'github' ? 'github' : 'drive'),
                onChange: function (e) { patchUpd({ primarySource: e.target.value === 'github' ? 'github' : 'drive' }); },
              },
                el('option', { value: 'drive' }, 'Google Drive (Manifest + ZIP)'),
                el('option', { value: 'github' }, 'GitHub Releases (API + Assets)')
              )
            ),
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '38px', fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer' } },
              el('input', {
                type: 'checkbox',
                checked: upd.autoFallback !== false,
                onChange: function (e) { patchUpd({ autoFallback: e.target.checked }); },
              }),
              'Automatic fallback to secondary source when primary fails'
            )
          ),

          el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '12px', fontWeight: 600, color: '#334155', cursor: 'pointer' } },
            el('input', {
              type: 'checkbox',
              checked: Boolean(upd.requireSha256),
              onChange: function (e) { patchUpd({ requireSha256: e.target.checked }); },
            }),
            'Require SHA-256 checksum verification before WordPress installs updates'
          )
        ),

        el('div', { className: 'bc-grid-2', style: { gap: '14px', marginBottom: '14px' } },
          el('div', { className: 'bc-subbox' },
            el('strong', { style: { display: 'block', marginBottom: '8px' } }, 'Google Drive Source'),
            el('div', { className: 'bc-field' },
              el('label', null, 'Update Manifest URL (share links auto-convert)'),
              el('input', {
                type: 'url',
                className: 'bc-input bc-mono',
                placeholder: 'https://drive.google.com/uc?export=download&id=...',
                value: upd.manifestUrl || '',
                onChange: function (e) { handleManifestInput(e.target.value); },
                onBlur: function (e) { handleManifestInput(e.target.value); },
              })
            )
          ),

          el('div', { className: 'bc-subbox' },
            el('strong', { style: { display: 'block', marginBottom: '8px' } }, 'GitHub Releases Source'),
            el('div', { className: 'bc-field', style: { marginBottom: '10px' } },
              el('label', null, 'Repository (owner/repo or https://github.com/owner/repo)' + (repoLocked ? (' — Locked via ' + (st.githubRepoConstant || 'wp-config.php')) : '')),
              el('input', {
                type: 'text',
                className: 'bc-input bc-mono',
                disabled: repoLocked,
                placeholder: 'owner/repo',
                value: repoLocked ? (st.githubRepo || '') : (upd.githubRepo || ''),
                onChange: function (e) { patchUpd({ githubRepo: e.target.value }); },
              })
            ),
            el('div', { className: 'bc-grid-2', style: { gap: '10px', marginBottom: '10px' } },
              el('div', { className: 'bc-field' },
                el('label', null, 'Tag Prefix'),
                el('input', {
                  type: 'text',
                  className: 'bc-input bc-mono',
                  placeholder: 'v',
                  value: upd.githubTagPrefix || 'v',
                  onChange: function (e) { patchUpd({ githubTagPrefix: e.target.value }); },
                })
              ),
              el('div', { className: 'bc-field' },
                el('label', null, 'ZIP Asset Filter (optional)'),
                el('input', {
                  type: 'text',
                  className: 'bc-input bc-mono',
                  placeholder: '${config.pluginSlug}-pro',
                  value: upd.githubAssetPattern || '',
                  onChange: function (e) { patchUpd({ githubAssetPattern: e.target.value }); },
                })
              )
            ),
            el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#334155', cursor: 'pointer', marginBottom: '10px' } },
              el('input', {
                type: 'checkbox',
                checked: Boolean(upd.githubIncludePrereleases),
                onChange: function (e) { patchUpd({ githubIncludePrereleases: e.target.checked }); },
              }),
              'Include GitHub pre-releases'
            ),
            el('div', { className: 'bc-field', style: { borderTop: '1px solid #e2e8f0', paddingTop: '10px' } },
              el('label', null, 'Optional GitHub Token (private repos only · ' + (tokenLocked ? ('Locked via ' + (st.githubTokenConstant || 'wp-config.php')) : (hasToken ? 'Saved (masked)' : 'Not set — public mode')) + ')'),
              !tokenLocked && el('div', { style: { display: 'flex', gap: '8px', marginTop: '4px', flexWrap: 'wrap' } },
                el('input', {
                  type: 'password',
                  className: 'bc-input bc-mono',
                  style: { flex: '1 1 200px' },
                  autoComplete: 'new-password',
                  placeholder: hasToken ? 'Enter new token to replace…' : 'github_pat_...',
                  value: updaterTokenDraft,
                  onChange: function (e) { setUpdaterTokenDraft(e.target.value); },
                }),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  disabled: updaterBusy || !updaterTokenDraft.trim(),
                  onClick: function () { saveUpdaterSettings('set'); },
                }, 'Save Token'),
                hasToken && el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm',
                  disabled: updaterBusy,
                  onClick: function () { saveUpdaterSettings('clear'); },
                }, 'Clear Token')
              )
            )
          )
        ),

        (st.sha256 || st.checkedAt || st.releaseTag) && el('div', { className: 'bc-subbox', style: { fontSize: '11px', color: '#475569' } },
          st.releaseTag && el('div', { style: { marginBottom: '4px' } },
            'Release tag: ', el('code', { className: 'bc-mono' }, st.releaseTag),
            st.releaseUrl ? el('a', { href: st.releaseUrl, target: '_blank', rel: 'noopener noreferrer', style: { marginLeft: '8px' } }, 'View Release') : null
          ),
          st.sha256 && el('div', { style: { marginBottom: '4px' } },
            el('span', null, 'Verified SHA-256: '),
            el('code', { className: 'bc-mono' }, st.sha256)
          ),
          st.checkedAt && el('div', { style: { color: '#64748b' } }, 'Last checked: ' + st.checkedAt)
        )
      );
    }

    // -------------------------------------------------------------------------
    // Settings & Companion Modules Hub + 4-Category Conflict Guard
    // -------------------------------------------------------------------------
    function loadCompanions(force) {
      setCompanionLoading(true);
      apiRequest('/companions' + (force ? '?force=1' : ''), 'GET')
        .then(function (data) {
          if (data && Array.isArray(data.modules)) {
            setCompanionList(data.modules);
          }
          if (data && data.conflictGuard) {
            setGuardPolicy(data.conflictGuard);
          }
          if (data) {
            setCompanionTokenInfo({
              hasToken: Boolean(data.hasGithubToken),
              source: data.githubTokenSource || 'none',
              constant: data.githubTokenConstant || 'BLOCKCRAFT_COMPANION_GITHUB_TOKEN',
            });
          }
        })
        .catch(function (err) {
          showNotice('error', 'Unable to load Companion Modules: ' + (err.message || 'Request failed.'));
        })
        .finally(function () {
          setCompanionLoading(false);
        });
    }

    useEffect(function () {
      if (activeTab !== 'settings-modules' || companionList !== null) return;
      loadCompanions(false);
    }, [activeTab]);

    function patchCompanionInState(updatedMod) {
      if (!updatedMod || !updatedMod.id) return;
      setCompanionList(function (prev) {
        if (!Array.isArray(prev)) return [updatedMod];
        return prev.map(function (item) {
          return item.id === updatedMod.id ? updatedMod : item;
        });
      });
    }

    function runConflictAuditAll() {
      setCompanionAuditBusy(true);
      apiRequest('/companions/audit', 'POST', { refreshManifest: false })
        .then(function (res) {
          if (res && Array.isArray(res.modules)) {
            setCompanionList(res.modules);
          }
          if (res && res.conflictGuard) {
            setGuardPolicy(res.conflictGuard);
          }
          showNotice('success', (res && res.message) || 'Conflict audit completed.');
        })
        .catch(function (err) {
          showNotice('error', err.message || 'Conflict audit failed.');
        })
        .finally(function () {
          setCompanionAuditBusy(false);
        });
    }

    function saveGuardPolicy(nextPolicy) {
      setGuardPolicy(nextPolicy);
      setCompanionAuditBusy(true);
      apiRequest('/companions/guard-settings', 'POST', nextPolicy)
        .then(function (res) {
          if (res && res.conflictGuard) {
            setGuardPolicy(res.conflictGuard);
          }
          if (res && Array.isArray(res.modules)) {
            setCompanionList(res.modules);
          }
          showNotice('success', (res && res.message) || 'Saved Conflict Guard policy.');
        })
        .catch(function (err) {
          showNotice('error', err.message || 'Could not save Conflict Guard policy.');
        })
        .finally(function () {
          setCompanionAuditBusy(false);
        });
    }

    function runCompanionAction(id, endpoint, payload, fallbackMsg) {
      setCompanionBusyId(id);
      if (endpoint === 'install' || endpoint === 'update') {
        setCompanionOverridePrompt(null);
      }
      apiRequest('/companions/' + encodeURIComponent(id) + '/' + endpoint, 'POST', payload || {})
        .then(function (res) {
          if (res && res.module) {
            patchCompanionInState(res.module);
          }
          if (res && res.requiresOverride) {
            var targetMod = (Array.isArray(companionList) ? companionList : []).filter(function (m) { return m.id === id; })[0];
            setCompanionOverridePrompt({
              id: id,
              name: (targetMod && targetMod.name) || id,
              endpoint: endpoint,
              payload: payload || {},
              audit: res.audit || (res.module && res.module.conflictAudit) || null,
              message: res.message || 'Medium warnings detected before updating.',
            });
            setCompanionAuditOpenId(id);
            showNotice('error', res.message || 'Conflict Guard paused for medium warning review.');
            return;
          }
          showNotice('success', (res && res.message) || fallbackMsg);
        })
        .catch(function (err) {
          if (err && err.data && err.data.module) {
            patchCompanionInState(err.data.module);
            setCompanionAuditOpenId(id);
          }
          showNotice('error', err.message || 'Companion module action failed.');
        })
        .finally(function () {
          setCompanionBusyId('');
        });
    }

    function saveCompanionGithubToken(action) {
      setCompanionAuditBusy(true);
      apiRequest('/companions/github-token', 'POST', {
        action: action,
        token: action === 'set' ? companionTokenDraft : '',
      })
        .then(function (res) {
          setCompanionTokenDraft('');
          setCompanionTokenInfo({
            hasToken: Boolean(res && res.hasGithubToken),
            source: (res && res.githubTokenSource) || 'none',
            constant: (res && res.githubTokenConstant) || 'BLOCKCRAFT_COMPANION_GITHUB_TOKEN',
          });
          showNotice('success', (res && res.message) || 'Updated Companion GitHub token.');
        })
        .catch(function (err) {
          showNotice('error', err.message || 'Could not update Companion GitHub token.');
        })
        .finally(function () {
          setCompanionAuditBusy(false);
        });
    }

    function openCompanionEditor(mod) {
      if (companionEditId === mod.id) {
        setCompanionEditId('');
        return;
      }
      setCompanionEditId(mod.id);
      setCompanionDraft({
        manifestUrl: mod.manifestUrl || mod.defaultManifestUrl || '',
        repoUrl: mod.repoUrl || mod.defaultRepoUrl || '',
        primarySource: mod.primarySource === 'github' ? 'github' : 'drive',
        autoFallback: mod.autoFallback !== false,
        githubIncludePrereleases: Boolean(mod.githubIncludePrereleases),
        autoCheckUpdates: mod.autoCheckUpdates !== false,
        enabled: mod.enabled !== false,
      });
    }

    function renderSettingsModules() {
      var list = Array.isArray(companionList) ? companionList : [];
      var activeCount = list.filter(function (m) { return m.active; }).length;
      var updateCount = list.filter(function (m) { return m.updateAvailable; }).length;
      var totalCritical = 0;
      var totalWarnings = 0;
      list.forEach(function (m) {
        if (m.conflictAudit) {
          totalCritical += Number(m.conflictAudit.criticalCount || 0);
          totalWarnings += Number(m.conflictAudit.warningCount || 0);
        }
      });

      var auditStageLabel = function (stage) {
        if (stage === 'pre_update') return 'Pre-Update Gate';
        if (stage === 'post_update') return 'Post-Update Verified';
        if (stage === 'manual') return 'Manual Audit';
        return 'Auto-Check';
      };

      return el('div', { className: 'bc-card' },
        el('div', { className: 'bc-card-header' },
          el('div', null,
            el('h2', { className: 'bc-card-title' }, 'Settings & Companion Modules'),
            el('p', { className: 'bc-card-sub' }, 'Install, toggle, and update ProSliders and FormaForge Forms from verified Google Drive manifests with automated 4-category Conflict Guard checks before and after every update.')
          ),
          el('div', { className: 'bc-row', style: { gap: '8px', flexWrap: 'wrap' } },
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              disabled: companionAuditBusy || companionLoading || Boolean(companionBusyId),
              onClick: function () { runConflictAuditAll(); },
            }, companionAuditBusy ? 'Auditing…' : 'Run Conflict Audit'),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () { setCompanionGuardConfigOpen(!companionGuardConfigOpen); },
            }, companionGuardConfigOpen ? 'Hide Guard Policy' : 'Guard Policy'),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              disabled: companionLoading || Boolean(companionBusyId),
              onClick: function () { loadCompanions(true); },
            }, companionLoading ? 'Refreshing Drive…' : 'Check All for Updates')
          )
        ),

        el('div', { className: 'bc-grid-4', style: { marginBottom: '18px' } },
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'Active Companions'),
            el('div', { className: 'bc-mono', style: { fontSize: '18px', fontWeight: 700 } }, activeCount + ' / ' + (list.length || 2))
          ),
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'Updates Available'),
            el('div', { className: 'bc-mono', style: { fontSize: '18px', fontWeight: 700, color: updateCount > 0 ? '#d97706' : '#16a34a' } }, updateCount > 0 ? (updateCount + ' ready') : 'All up to date')
          ),
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'Conflict Guard Status'),
            el('div', {
              style: {
                fontSize: '15px',
                fontWeight: 700,
                color: !guardPolicy.enabled ? '#64748b' : (totalCritical > 0 ? '#b91c1c' : (totalWarnings > 0 ? '#b45309' : '#15803d')),
              },
            }, !guardPolicy.enabled ? 'Paused' : (totalCritical > 0 ? (totalCritical + ' Critical') : (totalWarnings > 0 ? (totalWarnings + ' Warnings') : 'All Clean')))
          ),
          el('div', { className: 'bc-subbox' },
            el('div', { style: { fontSize: '11px', color: '#64748b', marginBottom: '4px' } }, 'Integrity Policy'),
            el('div', { style: { fontSize: '13px', fontWeight: 600, color: '#0f172a' } }, 'HTTPS + SHA-256 + ZipScan')
          )
        ),

        companionGuardConfigOpen && el('div', { className: 'bc-subbox', style: { marginBottom: '16px', background: '#f8fafc' } },
          el('div', { style: { fontWeight: 700, fontSize: '13px', marginBottom: '10px', color: '#0f172a' } }, 'Automated Conflict Guard Policy'),
          el('div', { className: 'bc-grid-2', style: { gap: '10px' } },
            [
              ['enabled', 'Enable Automated Conflict Guard'],
              ['autoCheckOnManifestRefresh', 'Auto-run on every update check'],
              ['blockCriticalOnUpdate', 'Block install/update on Critical conflicts'],
              ['warnMediumWithOverride', 'Warn on Medium conflicts with Proceed override'],
              ['checkGutenbergSchema', '1. Gutenberg block attributes & REST schema'],
              ['checkEnvAndZip', '2. WP/PHP, SHA-256 & pre-extract ZIP scan'],
              ['checkManagerAndPerformance', '3. Block Manager & Performance rules'],
              ['checkAssetsAndSnippets', '4. CSS/JS handles & Code Snippets / Styles'],
            ].map(function (item) {
              var k = item[0];
              return el('label', { key: k, style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#334155', cursor: 'pointer' } },
                el('input', {
                  type: 'checkbox',
                  checked: Boolean(guardPolicy[k]),
                  disabled: companionAuditBusy,
                  onChange: function (e) {
                    var next = Object.assign({}, guardPolicy);
                    next[k] = e.target.checked;
                    saveGuardPolicy(next);
                  },
                }),
                item[1]
              );
            })
          )
        ),

        el('div', { className: 'bc-subbox', style: { marginBottom: '16px' } },
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' } },
            el('div', null,
              el('strong', { style: { fontSize: '12px', color: '#0f172a' } }, 'Optional GitHub Token for Private Companion Repos'),
              el('div', { style: { fontSize: '11px', color: '#64748b' } },
                companionTokenInfo.source === 'constant'
                  ? ('Locked by wp-config.php constant ' + companionTokenInfo.constant + '.')
                  : (companionTokenInfo.hasToken
                    ? 'Saved securely (non-autoloaded, masked on read). Public repos work with zero token.'
                    : 'Public repos (ProSliders, FormaForge) work with zero token. Add one only for private repos or higher rate limits.')
              )
            ),
            companionTokenInfo.source !== 'constant' && el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
              el('input', {
                type: 'password',
                className: 'bc-input bc-mono',
                style: { minWidth: '210px' },
                autoComplete: 'new-password',
                placeholder: companionTokenInfo.hasToken ? 'Replace token…' : 'github_pat_...',
                value: companionTokenDraft,
                onChange: function (e) { setCompanionTokenDraft(e.target.value); },
              }),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                disabled: companionAuditBusy || !companionTokenDraft.trim(),
                onClick: function () { saveCompanionGithubToken('set'); },
              }, 'Save Token'),
              companionTokenInfo.hasToken && el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-sm',
                disabled: companionAuditBusy,
                onClick: function () { saveCompanionGithubToken('clear'); },
              }, 'Clear')
            )
          )
        ),

        companionOverridePrompt && el('div', {
          className: 'bc-subbox',
          style: {
            marginBottom: '16px',
            background: '#fffbeb',
            borderColor: '#f59e0b',
          },
        },
          el('div', { style: { fontWeight: 700, fontSize: '14px', color: '#92400e', marginBottom: '6px' } },
            'Medium Conflict Warnings Detected — ' + companionOverridePrompt.name
          ),
          el('p', { style: { margin: '0 0 10px', fontSize: '12px', color: '#78350f' } }, companionOverridePrompt.message),
          companionOverridePrompt.audit && Array.isArray(companionOverridePrompt.audit.findings) && el('ul', { style: { margin: '0 0 12px', paddingLeft: '18px', fontSize: '12px', color: '#78350f' } },
            companionOverridePrompt.audit.findings
              .filter(function (f) { return f.severity === 'warning' || f.severity === 'critical'; })
              .map(function (f, idx) {
                return el('li', { key: f.id || idx, style: { marginBottom: '4px' } },
                  el('strong', null, f.title + ': '),
                  f.detail,
                  f.resolution ? (' — Fix: ' + f.resolution) : ''
                );
              })
          ),
          el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-sm',
              onClick: function () { setCompanionOverridePrompt(null); },
            }, 'Cancel'),
            el('button', {
              type: 'button',
              className: 'bc-btn bc-btn-primary bc-btn-sm',
              disabled: Boolean(companionBusyId),
              onClick: function () {
                var p = companionOverridePrompt;
                runCompanionAction(
                  p.id,
                  p.endpoint,
                  Object.assign({}, p.payload || {}, { overrideWarnings: true }),
                  p.name + ' completed with warning override.'
                );
              },
            }, 'Proceed Despite Warnings')
          )
        ),

        companionLoading && list.length === 0 && el('div', { className: 'bc-subbox', style: { textAlign: 'center', padding: '28px', color: '#64748b' } },
          'Checking installed plugins, Google Drive release manifests, and Conflict Guard audits…'
        ),

        el('div', { className: 'bc-grid-2' },
          list.map(function (mod) {
            var isBusy = companionBusyId === mod.id;
            var isEditing = companionEditId === mod.id;
            var isAuditOpen = companionAuditOpenId === mod.id;
            var audit = mod.conflictAudit || null;
            var statusLabel = mod.updateAvailable
              ? 'Update Available'
              : mod.active
                ? 'Active'
                : mod.installed
                  ? 'Installed (Inactive)'
                  : 'Not Installed';
            var statusColor = mod.updateAvailable
              ? '#b45309'
              : mod.active
                ? '#15803d'
                : mod.installed
                  ? '#475569'
                  : '#64748b';
            var statusBg = mod.updateAvailable
              ? '#fef3c7'
              : mod.active
                ? '#dcfce7'
                : '#f1f5f9';

            var auditBadgeBg = '#dcfce7';
            var auditBadgeColor = '#166534';
            var auditSummaryText = 'Audit Clean';
            if (audit) {
              if (audit.criticalCount > 0) {
                auditBadgeBg = '#fee2e2';
                auditBadgeColor = '#991b1b';
                auditSummaryText = audit.criticalCount + ' Critical Blocker(s)';
              } else if (audit.warningCount > 0) {
                auditBadgeBg = '#fef3c7';
                auditBadgeColor = '#92400e';
                auditSummaryText = audit.warningCount + ' Medium Warning(s)';
              } else {
                auditSummaryText = 'All ' + (audit.passCount || 0) + ' Checks Passed';
              }
            }

            return el('div', { key: mod.id, className: 'bc-subbox', style: { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px', background: '#ffffff' } },
              el('div', null,
                el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' } },
                  el('div', null,
                    el('h3', { style: { margin: '0 0 3px', fontSize: '16px', fontWeight: 700, color: '#0f172a' } }, mod.name),
                    el('div', { style: { fontSize: '12px', color: '#64748b' } }, mod.tagline)
                  ),
                  el('span', {
                    style: {
                      display: 'inline-block',
                      padding: '3px 9px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: statusColor,
                      background: statusBg,
                      whiteSpace: 'nowrap',
                    },
                  }, statusLabel)
                ),

                el('div', { className: 'bc-grid-2', style: { marginTop: '12px', marginBottom: '12px', padding: '10px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0' } },
                  el('div', null,
                    el('div', { style: { fontSize: '11px', color: '#64748b' } }, 'Installed on Site'),
                    el('div', { className: 'bc-mono', style: { fontSize: '13px', fontWeight: 700, color: '#0f172a' } },
                      mod.installed ? ('v' + (mod.installedVersion || '?')) : 'Not installed'
                    )
                  ),
                  el('div', null,
                    el('div', { style: { fontSize: '11px', color: '#64748b' } }, 'Latest on Google Drive'),
                    el('div', { className: 'bc-mono', style: { fontSize: '13px', fontWeight: 700, color: mod.updateAvailable ? '#d97706' : '#0f172a' } },
                      mod.remoteVersion ? ('v' + mod.remoteVersion) : (mod.knownVersion ? ('v' + mod.knownVersion + ' (cached)') : 'Not checked')
                    )
                  )
                ),

                audit && el('div', { style: { marginBottom: '10px', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc' } },
                  el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                    el('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                      el('span', {
                        style: {
                          display: 'inline-block',
                          padding: '2px 8px',
                          borderRadius: '5px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: auditBadgeBg,
                          color: auditBadgeColor,
                        },
                      }, auditSummaryText),
                      el('span', { style: { fontSize: '11px', color: '#64748b' } }, auditStageLabel(audit.stage))
                    ),
                    el('div', { style: { display: 'flex', gap: '6px' } },
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm',
                        disabled: isBusy,
                        onClick: function () { runCompanionAction(mod.id, 'audit', {}, 'Conflict audit completed for ' + mod.name + '.'); },
                      }, 'Audit Now'),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm',
                        onClick: function () { setCompanionAuditOpenId(isAuditOpen ? '' : mod.id); },
                      }, isAuditOpen ? 'Hide Details' : 'View Report')
                    )
                  ),
                  isAuditOpen && Array.isArray(audit.findings) && el('div', { style: { marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' } },
                    audit.findings.map(function (f, idx) {
                      var fBg = f.severity === 'critical' ? '#fef2f2' : (f.severity === 'warning' ? '#fffbeb' : '#ffffff');
                      var fBorder = f.severity === 'critical' ? '#fecaca' : (f.severity === 'warning' ? '#fde68a' : '#e2e8f0');
                      var fColor = f.severity === 'critical' ? '#991b1b' : (f.severity === 'warning' ? '#92400e' : '#166534');
                      return el('div', { key: f.id || idx, style: { padding: '8px', borderRadius: '6px', background: fBg, border: '1px solid ' + fBorder, fontSize: '11.5px' } },
                        el('div', { style: { fontWeight: 700, color: fColor, marginBottom: '2px' } },
                          '[' + String(f.severity || 'pass').toUpperCase() + '] ' + f.title
                        ),
                        el('div', { style: { color: '#334155' } }, f.detail),
                        f.resolution && el('div', { style: { color: '#0f172a', fontWeight: 600, marginTop: '3px' } }, 'Fix: ' + f.resolution)
                      );
                    })
                  )
                ),

                mod.manifestError && el('div', { className: 'bc-banner is-error', style: { marginBottom: '10px', padding: '8px 10px', fontSize: '12px' } },
                  el('span', null, mod.manifestError)
                ),

                mod.changelog && el('div', { style: { fontSize: '12px', color: '#334155', marginBottom: '10px', padding: '8px 10px', borderRadius: '6px', background: '#f8fafc', borderLeft: '3px solid #2563eb' } },
                  el('strong', null, 'Latest release: '),
                  mod.changelog
                ),

                Array.isArray(mod.highlights) && mod.highlights.length > 0 && el('ul', { style: { margin: '0 0 10px', paddingLeft: '18px', fontSize: '12px', color: '#475569' } },
                  mod.highlights.map(function (h, i) {
                    return el('li', { key: i, style: { marginBottom: '3px' } }, h);
                  })
                ),

                el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '11px', color: '#64748b', marginBottom: '8px' } },
                  mod.blockSlug && el('span', null, 'Block: ', el('code', { className: 'bc-mono' }, mod.blockSlug)),
                  mod.shortcodeExample && el('span', null, 'Shortcode: ', el('code', { className: 'bc-mono' }, mod.shortcodeExample))
                ),

                mod.sha256 && el('div', { style: { fontSize: '11px', color: '#64748b', wordBreak: 'break-all' } },
                  'SHA-256: ',
                  el('code', { className: 'bc-mono' }, mod.sha256.slice(0, 24) + '…')
                )
              ),

              el('div', { style: { borderTop: '1px solid #e2e8f0', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' } },
                el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' } },
                  !mod.installed && el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-primary bc-btn-sm',
                    disabled: isBusy || !mod.canInstall,
                    onClick: function () {
                      runCompanionAction(mod.id, 'install', { activate: true }, mod.name + ' installed, activated, and verified.');
                    },
                  }, isBusy ? 'Auditing & Installing…' : 'Install & Activate from Drive'),

                  mod.installed && mod.updateAvailable && el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-primary bc-btn-sm',
                    disabled: isBusy || !mod.canUpdate,
                    onClick: function () {
                      runCompanionAction(mod.id, 'update', {}, mod.name + ' updated and verified.');
                    },
                  }, isBusy ? 'Auditing & Updating…' : ('Update to v' + mod.remoteVersion)),

                  mod.installed && mod.active && mod.adminUrl && el('a', {
                    href: mod.adminUrl,
                    className: 'bc-btn ' + (mod.updateAvailable ? 'bc-btn-sm' : 'bc-btn-primary bc-btn-sm'),
                  }, 'Open ' + mod.name),

                  mod.installed && el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm' + (mod.active ? '' : ' bc-btn-on'),
                    disabled: isBusy || !mod.canActivate,
                    onClick: function () {
                      runCompanionAction(mod.id, 'toggle', { active: !mod.active }, mod.name + (mod.active ? ' deactivated.' : ' activated.'));
                    },
                  }, isBusy ? 'Working…' : (mod.active ? 'Deactivate' : 'Activate')),

                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm',
                    disabled: isBusy,
                    onClick: function () {
                      runCompanionAction(mod.id, 'check', {}, 'Checked latest Drive release & Conflict Guard for ' + mod.name + '.');
                    },
                  }, isBusy ? 'Checking…' : 'Check Updates'),

                  mod.repoUrl && el('a', {
                    href: mod.repoUrl,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    className: 'bc-btn bc-btn-sm',
                  }, 'GitHub Repo'),

                  el('button', {
                    type: 'button',
                    className: 'bc-btn bc-btn-sm',
                    onClick: function () { openCompanionEditor(mod); },
                  }, isEditing ? 'Close Source Settings' : 'Source Settings')
                ),

                isEditing && el('div', { style: { padding: '12px', borderRadius: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '10px' } },
                  el('div', { style: { fontSize: '11px', color: '#475569' } },
                    'Active check source: ',
                    el('strong', null, mod.sourceUsed === 'github' ? 'GitHub Releases' : (mod.sourceUsed === 'drive' ? 'Google Drive' : 'Not checked')),
                    mod.releaseTag ? (' · ' + mod.releaseTag) : '',
                    mod.fallbackUsed ? ' · Fallback used' : ''
                  ),
                  el('div', { className: 'bc-grid-2', style: { gap: '10px', alignItems: 'end' } },
                    el('div', { className: 'bc-field' },
                      el('label', null, 'Primary Update Source'),
                      el('select', {
                        className: 'bc-input',
                        value: companionDraft.primarySource === 'github' ? 'github' : 'drive',
                        onChange: function (e) {
                          setCompanionDraft(Object.assign({}, companionDraft, { primarySource: e.target.value === 'github' ? 'github' : 'drive' }));
                        },
                      },
                        el('option', { value: 'drive' }, 'Google Drive'),
                        el('option', { value: 'github' }, 'GitHub Releases')
                      )
                    ),
                    el('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap', paddingBottom: '6px' } },
                      el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' } },
                        el('input', {
                          type: 'checkbox',
                          checked: companionDraft.autoFallback !== false,
                          onChange: function (e) {
                            setCompanionDraft(Object.assign({}, companionDraft, { autoFallback: e.target.checked }));
                          },
                        }),
                        'Auto-fallback'
                      ),
                      el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' } },
                        el('input', {
                          type: 'checkbox',
                          checked: Boolean(companionDraft.githubIncludePrereleases),
                          onChange: function (e) {
                            setCompanionDraft(Object.assign({}, companionDraft, { githubIncludePrereleases: e.target.checked }));
                          },
                        }),
                        'Pre-releases'
                      )
                    )
                  ),
                  el('div', { className: 'bc-field' },
                    el('label', null, 'Google Drive Release Manifest URL (share links auto-convert)'),
                    el('input', {
                      type: 'url',
                      className: 'bc-input bc-mono',
                      value: companionDraft.manifestUrl,
                      onChange: function (e) {
                        var res = normalizeDriveShareUrl(e.target.value);
                        setCompanionDraft(Object.assign({}, companionDraft, { manifestUrl: res.url }));
                      },
                    })
                  ),
                  el('div', { className: 'bc-field' },
                    el('label', null, 'Linked GitHub Repository URL'),
                    el('input', {
                      type: 'url',
                      className: 'bc-input bc-mono',
                      value: companionDraft.repoUrl,
                      onChange: function (e) {
                        setCompanionDraft(Object.assign({}, companionDraft, { repoUrl: e.target.value }));
                      },
                    })
                  ),
                  el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' } },
                    el('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' } },
                      el('input', {
                        type: 'checkbox',
                        checked: Boolean(companionDraft.autoCheckUpdates),
                        onChange: function (e) {
                          setCompanionDraft(Object.assign({}, companionDraft, { autoCheckUpdates: e.target.checked }));
                        },
                      }),
                      'Auto-check release sources on page load'
                    ),
                    el('div', { style: { display: 'flex', gap: '8px' } },
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-sm',
                        disabled: isBusy,
                        onClick: function () {
                          runCompanionAction(mod.id, 'settings', { resetDefault: true }, 'Restored default Google Drive manifest, GitHub repository, and fallback settings.');
                          setCompanionEditId('');
                        },
                      }, 'Reset Default'),
                      el('button', {
                        type: 'button',
                        className: 'bc-btn bc-btn-primary bc-btn-sm',
                        disabled: isBusy,
                        onClick: function () {
                          runCompanionAction(mod.id, 'settings', companionDraft, 'Saved companion source settings.');
                          setCompanionEditId('');
                        },
                      }, 'Save Source')
                    )
                  )
                )
              )
            );
          })
        ),

        // Universal Theme & Master-Theme Compatibility Panel (Live Theme Detection + Controls)
        (function () {
          var tc = config.themeCompat || {};
          var env = boot.themeEnvironment || {};
          var buildersText = Array.isArray(env.detectedBuilders) && env.detectedBuilders.length > 0
            ? env.detectedBuilders.join(' · ')
            : 'None detected';
          var patchTc = function (patch) {
            updateConfig(function (prev) {
              var next = Object.assign({}, prev);
              next.themeCompat = Object.assign({}, prev.themeCompat || {}, patch);
              return next;
            });
          };
          var tcToggles = [
            ['inheritThemeJsonTokens', 'Bridge theme.json & Master palette tokens'],
            ['themeAwareAlignment', 'Theme-native alignwide & alignfull adapters'],
            ['enableBodyPortals', 'Body portal for Modals, Drawers & Lightboxes'],
            ['wpautopGuard', 'Protect flex & grid containers from wpautop'],
            ['dynamicRehydration', 'Dynamic re-hydration & duplicate-ID safety'],
          ];
          return el('div', { className: 'bc-subbox', style: { marginTop: '20px', background: '#f8fafc' } },
            el('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px' } },
              el('div', null,
                el('h3', { style: { margin: '0 0 4px', fontSize: '15px', fontWeight: 700, color: '#0f172a' } }, 'Universal Theme & Master-Theme Compatibility'),
                el('p', { style: { margin: 0, fontSize: '12px', color: '#475569' } },
                  'Active theme: ' + (env.themeName || 'Unknown') + ' · ' + (env.family || 'Standard WordPress Theme') +
                  ' · theme.json: ' + (env.hasThemeJson ? 'Yes' : 'No') +
                  ' · Builders: ' + buildersText
                )
              ),
              el('button', {
                type: 'button',
                className: 'bc-btn bc-btn-primary bc-btn-sm',
                disabled: isSaving,
                onClick: function () { handleSave(); },
              }, isSaving ? 'Saving…' : 'Save Compatibility Settings')
            ),
            el('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '14px', paddingBottom: '14px', borderBottom: '1px solid #e2e8f0' } },
              el('div', { style: { fontSize: '12px', fontWeight: 600, color: '#0f172a' } }, 'CSS Isolation Mode'),
              el('div', { style: { display: 'inline-flex', gap: '6px' } },
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm' + (tc.isolationMode !== 'strict' ? ' bc-btn-primary' : ''),
                  onClick: function () { patchTc({ isolationMode: 'balanced' }); },
                }, 'Balanced (Recommended)'),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm' + (tc.isolationMode === 'strict' ? ' bc-btn-primary' : ''),
                  onClick: function () { patchTc({ isolationMode: 'strict' }); },
                }, 'Strict Isolation')
              )
            ),
            el('div', { className: 'bc-grid-2', style: { gap: '10px', marginBottom: '14px' } },
              tcToggles.map(function (item) {
                var key = item[0];
                return el('label', { key: key, style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#334155', cursor: 'pointer', minHeight: '36px' } },
                  el('input', {
                    type: 'checkbox',
                    checked: tc[key] !== false,
                    onChange: function (e) {
                      var p = {};
                      p[key] = e.target.checked;
                      patchTc(p);
                    },
                  }),
                  item[1]
                );
              })
            ),
            el('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' } },
              el('div', { style: { fontSize: '12px', fontWeight: 600, color: '#0f172a' } }, 'Sticky Header & Admin Bar Anchor Offset'),
              el('div', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm' + (tc.stickyOffsetMode !== 'custom' ? ' bc-btn-primary' : ''),
                  onClick: function () { patchTc({ stickyOffsetMode: 'auto' }); },
                }, 'Auto-Detect'),
                el('button', {
                  type: 'button',
                  className: 'bc-btn bc-btn-sm' + (tc.stickyOffsetMode === 'custom' ? ' bc-btn-primary' : ''),
                  onClick: function () { patchTc({ stickyOffsetMode: 'custom' }); },
                }, 'Custom'),
                tc.stickyOffsetMode === 'custom' && el('input', {
                  type: 'number',
                  min: 0,
                  max: 200,
                  className: 'bc-input bc-mono',
                  style: { width: '78px', textAlign: 'right' },
                  value: Number(tc.stickyOffsetPx || 0),
                  onChange: function (e) {
                    var n = Math.max(0, Math.min(200, parseInt(e.target.value, 10) || 0));
                    patchTc({ stickyOffsetPx: n });
                  },
                })
              )
            )
          );
        })()
      );
    }

    // Main Shell Render
    return el('div', null,
      el('div', { className: 'bc-admin-topbar' },
        el('div', { className: 'bc-admin-brand' },
          el('h1', null, boot.pluginName || 'BlockCraft Pro'),
          el('span', { className: 'bc-admin-meta' }, 'v' + (boot.version || '${config.pluginVersion}') + ' · WordPress ' + (boot.wpTestedUpTo || '${config.wpTestedUpTo}') + ' Ready')
        ),
        el('div', { className: 'bc-admin-actions' },
          isDirty && el('span', { className: 'bc-admin-dirty' }, 'Unsaved changes'),
          el('button', {
            type: 'button',
            className: 'bc-btn bc-btn-primary',
            disabled: isSaving,
            onClick: function () { handleSave(); },
          }, isSaving ? 'Saving & Compiling…' : 'Save Changes')
        )
      ),

      notice && el('div', { className: 'bc-banner is-' + (notice.type || 'success') },
        el('span', null, notice.text),
        el('button', { type: 'button', className: 'bc-btn bc-btn-sm', onClick: function () { setNotice(null); } }, 'Dismiss')
      ),

      el('div', { className: 'bc-admin-tabs', role: 'tablist', 'aria-label': 'BlockCraft Pro Sections' },
        TABS.map(function (t) {
          return el('button', {
            key: t.id,
            type: 'button',
            role: 'tab',
            'aria-selected': activeTab === t.id,
            className: 'bc-tab-btn' + (activeTab === t.id ? ' is-active' : ''),
            onClick: function () { setActiveTab(t.id); },
          }, t.label);
        })
      ),

      activeTab === 'overview' && renderOverview(),
      activeTab === 'blocks-styles' && renderBlocksAndStyles(),
      activeTab === 'mega-menu' && renderMegaMenu(),
      activeTab === 'conditions-overlays' && renderConditionsAndOverlays(),
      activeTab === 'animations' && renderAnimations(),
      activeTab === 'block-manager' && renderBlockManager(),
      activeTab === 'custom-blocks' && renderCustomBlocksAndMeta(),
      activeTab === 'snippets' && renderCodeSnippets(),
      activeTab === 'performance' && renderPerformance(),
      activeTab === 'updates' && renderUpdates(),
      activeTab === 'settings-modules' && renderSettingsModules(),
      activeTab === 'assets-backup' && renderAssetsAndBackup()
    );
  }

  if (wp.element.createRoot) {
    wp.element.createRoot(rootEl).render(el(AdminApp));
  } else if (wp.element.render) {
    wp.element.render(el(AdminApp), rootEl);
  }
})(window.wp);
`;
}
