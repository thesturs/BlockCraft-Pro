import { StudioConfig } from '../types/plugin';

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
		'${slug}-conditions'    => 'conditions-overlays',
		'${slug}-animations'    => 'animations',
		'${slug}-block-manager' => 'block-manager',
		'${slug}-custom-blocks' => 'custom-blocks',
		'${slug}-snippets'      => 'snippets',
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
			array( '${slug}-conditions', 'Conditions & Overlays' ),
			array( '${slug}-animations', 'Animations' ),
			array( '${slug}-block-manager', 'Block Manager' ),
			array( '${slug}-custom-blocks', 'Custom Blocks & Meta' ),
			array( '${slug}-snippets', 'Code Snippets' ),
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
			true
		);

		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;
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
				'quarantined'  => $this->snippet_manager->get_quarantined_snippets(),
				'safeModeUrl'  => esc_url_raw( admin_url( '?bc_safe_mode=' . rawurlencode( $token ) ) ),
				'siteUrl'      => esc_url_raw( home_url( '/' ) ),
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

		update_option( BLOCKCRAFT_OPTION_KEY, $payload );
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

		update_option( BLOCKCRAFT_OPTION_KEY, $decoded );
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
			update_option( BLOCKCRAFT_OPTION_KEY, $current );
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

	/**
	 * Auto-compiles Global Styles CSS, Custom Block scoped assets, and Flat-File Snippets on save.
	 */
	public function compile_and_sync_all( array $settings ): array {
		$css_compiled = GlobalStyles::compile_full_css( $settings );
		update_option( 'blockcraft_compiled_css', $css_compiled, false );

		$uploads      = wp_upload_dir();
		$css_written  = false;
		$blocks_count = 0;

		if ( empty( $uploads['error'] ) && ! empty( $uploads['basedir'] ) ) {
			$base_dir = trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro';
			if ( wp_mkdir_p( $base_dir ) ) {
				$real_base = realpath( $base_dir );
				if ( false !== $real_base ) {
					$css_target = $real_base . DIRECTORY_SEPARATOR . 'compiled-styles.css';
					$css_written = false !== @file_put_contents( $css_target, $css_compiled );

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
  max-width: 1240px;
  color: #0f172a;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.5;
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

@media (max-width: 960px) {
  .bc-grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bc-split { grid-template-columns: 1fr; }
  .bc-admin-topbar { position: static; }
}

@media (max-width: 640px) {
  .bc-admin-wrap { margin: 10px 10px 24px 0; }
  .bc-grid-4,
  .bc-grid-3,
  .bc-grid-2 { grid-template-columns: 1fr; }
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
    { id: 'conditions-overlays', label: 'Conditions & Overlays' },
    { id: 'animations', label: 'Animations' },
    { id: 'block-manager', label: 'Block Manager' },
    { id: 'custom-blocks', label: 'Custom Blocks & Meta' },
    { id: 'snippets', label: 'Code Snippets' },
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
          throw new Error((data && data.message) || 'Request failed (' + res.status + ')');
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

    // Local selection states
    var _styleId = useState(config.globalStyles[0] ? config.globalStyles[0].id : '');
    var selectedStyleId = _styleId[0];
    var setSelectedStyleId = _styleId[1];

    var _bp = useState('base');
    var styleBp = _bp[0];
    var setStyleBp = _bp[1];

    var _blockFilter = useState('all');
    var blockFilter = _blockFilter[0];
    var setBlockFilter = _blockFilter[1];

    var _bmSearch = useState('');
    var bmSearch = _bmSearch[0];
    var setBmSearch = _bmSearch[1];

    var _cbId = useState(config.customBlocks[0] ? config.customBlocks[0].id : '');
    var selectedCbId = _cbId[0];
    var setSelectedCbId = _cbId[1];

    var _snipId = useState(config.snippets[0] ? config.snippets[0].id : '');
    var selectedSnipId = _snipId[0];
    var setSelectedSnipId = _snipId[1];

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
              { tab: 'conditions-overlays', title: 'Conditions & Overlays', desc: 'Build shared AND/OR visibility rules and configure Modal, Drawer, Mega-Menu, and Popover panels.' },
              { tab: 'animations', title: 'Lightweight Animations', desc: 'Configure universal Gutenberg entrance animations, Count-Up, Typing Text, and Quick Presets.' },
              { tab: 'block-manager', title: 'Block Manager', desc: 'Disable core or third-party blocks, hide embed variations & core patterns, and switch block categories.' },
              { tab: 'custom-blocks', title: 'Custom Blocks Pro & Meta', desc: 'Create visual custom blocks with 30 field types, conditional logic, scoped CSS/JS, and Post Meta groups.' },
              { tab: 'snippets', title: 'Flat-File Code Snippets', desc: 'Author zero-DB PHP, HTML, CSS, and JS snippets with shared Conditions, shortcodes, and quarantine recovery.' },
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
      var visibleBlocks = config.coreBlocks.filter(function (b) {
        return blockFilter === 'all' ? true : b.group === blockFilter;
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
              el('h2', { className: 'bc-card-title' }, 'Core & Pro Interactive Blocks (' + activeCoreCount + '/' + config.coreBlocks.length + ')'),
              el('p', { className: 'bc-card-sub' }, 'WordPress Block API v3 modules. Contact Form blocks are intentionally excluded.')
            ),
            el('div', { className: 'bc-seg' },
              [['all', 'All'], ['core-layout', 'Core Layout'], ['pro-interactive', 'Pro Interactive']].map(function (pair) {
                return el('button', {
                  key: pair[0],
                  type: 'button',
                  className: blockFilter === pair[0] ? 'is-active' : '',
                  onClick: function () { setBlockFilter(pair[0]); },
                }, pair[1]);
              })
            )
          ),
          el('div', { className: 'bc-table-wrap' },
            el('table', { className: 'bc-table' },
              el('thead', null, el('tr', null,
                el('th', null, 'Block'),
                el('th', null, 'Group'),
                el('th', null, 'Description'),
                el('th', { style: { textAlign: 'right' } }, 'Status')
              )),
              el('tbody', null, visibleBlocks.map(function (b) {
                return el('tr', { key: b.id },
                  el('td', null,
                    el('div', { style: { fontWeight: 600 } }, b.name),
                    el('div', { className: 'bc-mono', style: { fontSize: '11px', color: '#64748b' } }, b.slug)
                  ),
                  el('td', null, b.group === 'pro-interactive' ? 'Pro Interactive' : 'Core Layout'),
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
                    slug: 'blockcraft/custom-pattern-' + idx,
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
      activeTab === 'conditions-overlays' && renderConditionsAndOverlays(),
      activeTab === 'animations' && renderAnimations(),
      activeTab === 'block-manager' && renderBlockManager(),
      activeTab === 'custom-blocks' && renderCustomBlocksAndMeta(),
      activeTab === 'snippets' && renderCodeSnippets(),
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
