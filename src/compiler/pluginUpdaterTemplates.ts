import { StudioConfig } from '../types/plugin';

/**
 * Generates includes/class-updater.php — lightweight self-hosted WordPress
 * plugin updater backed by a Google Drive JSON manifest + SHA-256 package
 * verification and full WordPress Plugins page + Auto-Updates support.
 */
export function generateUpdaterPhp(config: StudioConfig): string {
  const ns = config.phpNamespace;
  const slug = config.pluginSlug;
  const pluginDirSlug = `${slug}-pro`;
  const safeName = config.pluginName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  return `<?php
namespace ${ns};

defined( 'ABSPATH' ) || exit;

/**
 * Self-hosted Google Drive plugin updater with SHA-256 integrity checks
 * and native WordPress Plugins Auto-Updates support.
 *
 * Runs strictly in wp-admin, WP-Cron, and authenticated REST contexts
 * so frontend page rendering incurs zero overhead.
 */
final class Updater {

	private string $plugin_file;
	private string $plugin_basename;
	private string $plugin_slug;
	private array $default_settings;
	private string $transient_key = '${slug}_drive_update_manifest';
	private string $check_action = '${slug}_check_updates';
	private string $notice_transient_prefix = '${slug}_update_notice_';

	public function __construct( array $settings = array() ) {
		$this->default_settings = $settings;
		$this->plugin_file      = BLOCKCRAFT_FILE;
		$this->plugin_basename  = plugin_basename( BLOCKCRAFT_FILE );
		$dir_slug               = dirname( $this->plugin_basename );
		$this->plugin_slug      = ( '.' === $dir_slug || '' === $dir_slug ) ? '${pluginDirSlug}' : $dir_slug;
	}

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );

		if ( ! is_admin() && ! wp_doing_cron() && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return;
		}

		add_filter( 'pre_set_site_transient_update_plugins', array( $this, 'inject_update_transient' ) );
		add_filter( 'plugins_api', array( $this, 'filter_plugin_info' ), 20, 3 );
		add_filter( 'upgrader_pre_download', array( $this, 'verify_drive_package_download' ), 10, 4 );
		add_filter( 'upgrader_source_selection', array( $this, 'normalize_extracted_directory' ), 10, 4 );
		add_action( 'upgrader_process_complete', array( $this, 'purge_cache_after_upgrade' ), 10, 2 );

		if ( is_admin() ) {
			add_filter( 'plugin_action_links_' . $this->plugin_basename, array( $this, 'filter_plugin_action_links' ) );
			add_filter( 'network_admin_plugin_action_links_' . $this->plugin_basename, array( $this, 'filter_network_plugin_action_links' ) );
			add_filter( 'plugin_row_meta', array( $this, 'filter_plugin_row_meta' ), 10, 2 );
			add_action( 'admin_post_' . $this->check_action, array( $this, 'handle_manual_check_redirect' ) );
			add_action( 'admin_notices', array( $this, 'render_check_notice' ) );
			add_action( 'network_admin_notices', array( $this, 'render_check_notice' ) );
		}
	}

	/**
	 * Read updater settings from the unified non-autoloaded plugin option (with studio-defaults fallback).
	 */
	private function get_updater_settings(): array {
		$saved    = get_option( BLOCKCRAFT_OPTION_KEY );
		$settings = is_array( $saved ) ? $saved : $this->default_settings;
		$updater  = is_array( $settings ) && isset( $settings['updater'] ) && is_array( $settings['updater'] )
			? $settings['updater']
			: array();

		$raw_url = isset( $updater['manifestUrl'] ) ? trim( (string) $updater['manifestUrl'] ) : '';

		return array(
			'enabled'     => ! empty( $updater['enabled'] ),
			'manifestUrl' => self::normalize_drive_url( $raw_url ),
		);
	}

	/**
	 * Convert standard Google Drive share URLs (e.g. /file/d/<ID>/view or /open?id=<ID>)
	 * into the canonical HTTPS direct-download URL when hosted on trusted Google Drive domains.
	 */
	public static function normalize_drive_url( string $url ): string {
		$trimmed = trim( $url );
		if ( '' === $trimmed ) {
			return '';
		}
		$parts = wp_parse_url( $trimmed );
		if ( ! is_array( $parts ) ) {
			return $trimmed;
		}
		$scheme = isset( $parts['scheme'] ) ? strtolower( (string) $parts['scheme'] ) : '';
		$host   = isset( $parts['host'] ) ? strtolower( (string) $parts['host'] ) : '';
		$allowed_hosts = array(
			'drive.google.com',
			'drive.usercontent.google.com',
			'docs.google.com',
		);
		if ( 'https' !== $scheme || ! in_array( $host, $allowed_hosts, true ) ) {
			return $trimmed;
		}

		$file_id = '';
		$path    = isset( $parts['path'] ) ? (string) $parts['path'] : '';
		if ( preg_match( '#/file/d/([a-zA-Z0-9_-]{10,128})(?:/|$)#', $path, $matches ) ) {
			$file_id = $matches[1];
		} elseif ( ! empty( $parts['query'] ) ) {
			$query_args = array();
			parse_str( (string) $parts['query'], $query_args );
			if ( isset( $query_args['id'] ) && is_string( $query_args['id'] ) && preg_match( '/^[a-zA-Z0-9_-]{10,128}$/', trim( $query_args['id'] ) ) ) {
				$file_id = trim( $query_args['id'] );
			}
		}

		if ( '' !== $file_id ) {
			return 'https://drive.google.com/uc?export=download&id=' . rawurlencode( $file_id );
		}

		return $trimmed;
	}

	/**
	 * Strictly allow HTTPS URLs on trusted Google Drive download hosts only.
	 */
	public function is_allowed_drive_url( string $url ): bool {
		if ( '' === $url ) {
			return false;
		}
		$parts = wp_parse_url( $url );
		if ( ! is_array( $parts ) ) {
			return false;
		}
		$scheme = isset( $parts['scheme'] ) ? strtolower( (string) $parts['scheme'] ) : '';
		$host   = isset( $parts['host'] ) ? strtolower( (string) $parts['host'] ) : '';
		if ( 'https' !== $scheme ) {
			return false;
		}
		$allowed_hosts = array(
			'drive.google.com',
			'drive.usercontent.google.com',
			'docs.google.com',
		);
		return in_array( $host, $allowed_hosts, true );
	}

	/**
	 * Fetch and cache the remote JSON update manifest from Google Drive.
	 */
	public function get_remote_manifest( bool $force = false ): array {
		$cfg = $this->get_updater_settings();
		if ( ! $cfg['enabled'] || '' === $cfg['manifestUrl'] ) {
			return array(
				'ok'      => false,
				'error'   => 'Updater is disabled or no Google Drive Manifest URL is configured.',
				'checked' => '',
			);
		}

		if ( ! $this->is_allowed_drive_url( $cfg['manifestUrl'] ) ) {
			return array(
				'ok'      => false,
				'error'   => 'Manifest URL must be an HTTPS Google Drive link (drive.google.com).',
				'checked' => gmdate( 'c' ),
			);
		}

		if ( ! $force ) {
			$cached = get_site_transient( $this->transient_key );
			if ( is_array( $cached ) && isset( $cached['manifest_url'] ) && $cached['manifest_url'] === $cfg['manifestUrl'] ) {
				return $cached;
			}
		}

		$response = wp_safe_remote_get(
			$cfg['manifestUrl'],
			array(
				'timeout'     => 12,
				'redirection' => 5,
				'sslverify'   => true,
				'headers'     => array(
					'Accept' => 'application/json',
				),
			)
		);

		$checked_at = gmdate( 'c' );

		if ( is_wp_error( $response ) ) {
			$err_payload = array(
				'ok'           => false,
				'manifest_url' => $cfg['manifestUrl'],
				'error'        => $response->get_error_message(),
				'checked'      => $checked_at,
			);
			set_site_transient( $this->transient_key, $err_payload, 5 * MINUTE_IN_SECONDS );
			return $err_payload;
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		$body = (string) wp_remote_retrieve_body( $response );

		if ( $code < 200 || $code >= 300 ) {
			$err_payload = array(
				'ok'           => false,
				'manifest_url' => $cfg['manifestUrl'],
				'error'        => sprintf( 'Google Drive returned HTTP %d. Verify unlisted read-only sharing on the manifest file.', $code ),
				'checked'      => $checked_at,
			);
			set_site_transient( $this->transient_key, $err_payload, 5 * MINUTE_IN_SECONDS );
			return $err_payload;
		}

		$decoded = json_decode( $body, true );
		if ( ! is_array( $decoded ) || empty( $decoded['version'] ) || empty( $decoded['download_url'] ) ) {
			$err_payload = array(
				'ok'           => false,
				'manifest_url' => $cfg['manifestUrl'],
				'error'        => 'Update manifest JSON is missing required version or download_url fields.',
				'checked'      => $checked_at,
			);
			set_site_transient( $this->transient_key, $err_payload, 5 * MINUTE_IN_SECONDS );
			return $err_payload;
		}

		$version      = sanitize_text_field( (string) $decoded['version'] );
		$download_url = self::normalize_drive_url( trim( (string) $decoded['download_url'] ) );

		if ( ! preg_match( '/^\\d+\\.\\d+\\.\\d+$/', $version ) ) {
			$err_payload = array(
				'ok'           => false,
				'manifest_url' => $cfg['manifestUrl'],
				'error'        => 'Manifest contains an invalid semantic version number.',
				'checked'      => $checked_at,
			);
			set_site_transient( $this->transient_key, $err_payload, 5 * MINUTE_IN_SECONDS );
			return $err_payload;
		}

		if ( ! $this->is_allowed_drive_url( $download_url ) ) {
			$err_payload = array(
				'ok'           => false,
				'manifest_url' => $cfg['manifestUrl'],
				'error'        => 'Manifest download_url must point to an HTTPS Google Drive host.',
				'checked'      => $checked_at,
			);
			set_site_transient( $this->transient_key, $err_payload, 5 * MINUTE_IN_SECONDS );
			return $err_payload;
		}

		$sha256 = isset( $decoded['sha256'] ) ? strtolower( trim( (string) $decoded['sha256'] ) ) : '';
		if ( '' !== $sha256 && ! preg_match( '/^[a-f0-9]{64}$/', $sha256 ) ) {
			$sha256 = '';
		}

		$sections = isset( $decoded['sections'] ) && is_array( $decoded['sections'] ) ? $decoded['sections'] : array();

		$payload = array(
			'ok'           => true,
			'manifest_url' => $cfg['manifestUrl'],
			'checked'      => $checked_at,
			'name'         => sanitize_text_field( (string) ( $decoded['name'] ?? '${safeName}' ) ),
			'slug'         => $this->plugin_slug,
			'version'      => $version,
			'tested'       => sanitize_text_field( (string) ( $decoded['tested'] ?? '${config.wpTestedUpTo}' ) ),
			'requires'     => sanitize_text_field( (string) ( $decoded['requires'] ?? '${config.wpRequiresAtLeast}' ) ),
			'requires_php' => sanitize_text_field( (string) ( $decoded['requires_php'] ?? '${config.phpRequires}' ) ),
			'last_updated' => sanitize_text_field( (string) ( $decoded['last_updated'] ?? $checked_at ) ),
			'download_url' => $download_url,
			'sha256'       => $sha256,
			'homepage'     => esc_url_raw( (string) ( $decoded['homepage'] ?? 'https://blockcraft.local/' ) ),
			'sections'     => array(
				'description' => wp_kses_post( (string) ( $sections['description'] ?? '' ) ),
				'changelog'   => wp_kses_post( (string) ( $sections['changelog'] ?? '' ) ),
			),
		);

		set_site_transient( $this->transient_key, $payload, 6 * HOUR_IN_SECONDS );
		return $payload;
	}

	/**
	 * Populate WordPress update_plugins transient (response + no_update for Auto-Updates).
	 */
	public function inject_update_transient( $transient ) {
		if ( ! is_object( $transient ) ) {
			return $transient;
		}

		$cfg = $this->get_updater_settings();
		if ( ! $cfg['enabled'] || '' === $cfg['manifestUrl'] ) {
			return $transient;
		}

		$force = isset( $_GET['force-check'] ) && current_user_can( 'update_plugins' );
		$data  = $this->get_remote_manifest( $force );

		if ( empty( $data['ok'] ) ) {
			return $transient;
		}

		$item = (object) array(
			'id'           => 'drive.google.com/' . $this->plugin_slug,
			'slug'         => $this->plugin_slug,
			'plugin'       => $this->plugin_basename,
			'new_version'  => $data['version'],
			'url'          => $data['homepage'],
			'package'      => $data['download_url'],
			'tested'       => $data['tested'],
			'requires'     => $data['requires'],
			'requires_php' => $data['requires_php'],
		);

		if ( version_compare( $data['version'], BLOCKCRAFT_VERSION, '>' ) ) {
			if ( ! isset( $transient->response ) || ! is_array( $transient->response ) ) {
				$transient->response = array();
			}
			$transient->response[ $this->plugin_basename ] = $item;
			if ( isset( $transient->no_update[ $this->plugin_basename ] ) ) {
				unset( $transient->no_update[ $this->plugin_basename ] );
			}
		} else {
			if ( ! isset( $transient->no_update ) || ! is_array( $transient->no_update ) ) {
				$transient->no_update = array();
			}
			$transient->no_update[ $this->plugin_basename ] = $item;
			if ( isset( $transient->response[ $this->plugin_basename ] ) ) {
				unset( $transient->response[ $this->plugin_basename ] );
			}
		}

		return $transient;
	}

	/**
	 * Populate WordPress native "View version X.Y.Z details" modal.
	 */
	public function filter_plugin_info( $result, string $action, $args ) {
		if ( 'plugin_information' !== $action || ! is_object( $args ) || empty( $args->slug ) ) {
			return $result;
		}
		if ( $args->slug !== $this->plugin_slug ) {
			return $result;
		}

		$data = $this->get_remote_manifest( false );
		if ( empty( $data['ok'] ) ) {
			return $result;
		}

		return (object) array(
			'name'          => $data['name'],
			'slug'          => $this->plugin_slug,
			'version'       => $data['version'],
			'author'        => '<a href="https://blockcraft.local/">BlockCraft Pro Studio</a>',
			'homepage'      => $data['homepage'],
			'requires'      => $data['requires'],
			'tested'        => $data['tested'],
			'requires_php'  => $data['requires_php'],
			'last_updated'  => $data['last_updated'],
			'download_link' => $data['download_url'],
			'sections'      => array(
				'description' => '' !== $data['sections']['description']
					? $data['sections']['description']
					: 'Unified WordPress suite published from BlockCraft Pro Studio.',
				'changelog'   => '' !== $data['sections']['changelog']
					? $data['sections']['changelog']
					: '<p>Release ' . esc_html( $data['version'] ) . ' published via Google Drive.</p>',
			),
		);
	}

	/**
	 * Intercept download for our plugin package to verify ZIP format and SHA-256 digest
	 * before WordPress extracts or replaces any files.
	 */
	public function verify_drive_package_download( $reply, string $package, $upgrader, array $hook_extra = array() ) {
		if ( false !== $reply || '' === $package ) {
			return $reply;
		}

		$is_our_plugin = isset( $hook_extra['plugin'] ) && $hook_extra['plugin'] === $this->plugin_basename;
		$data          = $this->get_remote_manifest( false );
		$matches_url   = ! empty( $data['ok'] ) && isset( $data['download_url'] ) && $package === $data['download_url'];

		if ( ! $is_our_plugin && ! $matches_url ) {
			return $reply;
		}

		if ( ! $this->is_allowed_drive_url( $package ) ) {
			return new \\WP_Error(
				'blockcraft_invalid_package_host',
				'Blocked plugin update download: package URL must be an HTTPS Google Drive link.'
			);
		}

		if ( ! function_exists( 'download_url' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}

		$tmp_file = download_url( $package, 60 );
		if ( is_wp_error( $tmp_file ) ) {
			return $tmp_file;
		}

		// Verify the downloaded file starts with ZIP magic header ("PK") and is not an HTML warning page.
		$header = '';
		$handle = fopen( $tmp_file, 'rb' );
		if ( $handle ) {
			$header = (string) fread( $handle, 4 );
			fclose( $handle );
		}
		if ( 0 !== strpos( $header, 'PK' ) ) {
			wp_delete_file( $tmp_file );
			return new \\WP_Error(
				'blockcraft_invalid_zip',
				'Google Drive did not return a valid ZIP archive. Confirm unlisted read-only sharing is enabled on the plugin ZIP file.'
			);
		}

		// Cryptographic SHA-256 verification when digest is present in the manifest.
		if ( ! empty( $data['sha256'] ) ) {
			$actual = hash_file( 'sha256', $tmp_file );
			if ( ! is_string( $actual ) || ! hash_equals( strtolower( $data['sha256'] ), strtolower( $actual ) ) ) {
				wp_delete_file( $tmp_file );
				return new \\WP_Error(
					'blockcraft_checksum_mismatch',
					'Plugin update aborted: downloaded ZIP failed SHA-256 integrity verification against the Drive manifest.'
				);
			}
		}

		return $tmp_file;
	}

	/**
	 * Ensure the extracted directory matches the installed plugin directory slug so
	 * WordPress upgrades the plugin cleanly in place without deactivating it.
	 */
	public function normalize_extracted_directory( $source, $remote_source, $upgrader, array $hook_extra = array() ) {
		if ( is_wp_error( $source ) ) {
			return $source;
		}
		if ( empty( $hook_extra['plugin'] ) || $hook_extra['plugin'] !== $this->plugin_basename ) {
			return $source;
		}

		global $wp_filesystem;
		if ( ! $wp_filesystem ) {
			return $source;
		}

		$corrected = trailingslashit( $remote_source ) . $this->plugin_slug . '/';
		if ( trailingslashit( $source ) === $corrected ) {
			return $source;
		}

		if ( $wp_filesystem->move( $source, $corrected, true ) ) {
			return $corrected;
		}

		return $source;
	}

	public function purge_cache_after_upgrade( $upgrader, array $options ): void {
		if ( empty( $options['type'] ) || 'plugin' !== $options['type'] ) {
			return;
		}
		delete_site_transient( $this->transient_key );
	}

	/**
	 * Register authenticated REST routes for WP Admin -> Updates panel.
	 */
	public function register_rest_routes(): void {
		register_rest_route(
			'${slug}/v1',
			'/updater/status',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'rest_status' ),
				'permission_callback' => array( $this, 'can_manage_updates' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/updater/check',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_force_check' ),
				'permission_callback' => array( $this, 'can_manage_updates' ),
			)
		);
	}

	public function can_manage_updates(): bool {
		return current_user_can( 'update_plugins' );
	}

	public function rest_status(): \\WP_REST_Response {
		return rest_ensure_response( $this->build_status_payload( false ) );
	}

	public function rest_force_check(): \\WP_REST_Response {
		delete_site_transient( $this->transient_key );
		delete_site_transient( 'update_plugins' );
		$payload = $this->build_status_payload( true );
		if ( function_exists( 'wp_update_plugins' ) ) {
			wp_update_plugins();
		}
		return rest_ensure_response( $payload );
	}

	private function build_status_payload( bool $force ): array {
		$cfg  = $this->get_updater_settings();
		$data = ( $cfg['enabled'] && '' !== $cfg['manifestUrl'] )
			? $this->get_remote_manifest( $force )
			: array( 'ok' => false, 'error' => '', 'checked' => '' );

		$remote_version   = ! empty( $data['ok'] ) ? (string) $data['version'] : '';
		$update_available = '' !== $remote_version && version_compare( $remote_version, BLOCKCRAFT_VERSION, '>' );

		$auto_updates = (array) get_site_option( 'auto_update_plugins', array() );
		$auto_enabled = in_array( $this->plugin_basename, $auto_updates, true );

		return array(
			'installedVersion' => BLOCKCRAFT_VERSION,
			'enabled'          => $cfg['enabled'],
			'manifestUrl'      => $cfg['manifestUrl'],
			'ok'               => ! empty( $data['ok'] ),
			'remoteVersion'    => $remote_version,
			'updateAvailable'  => $update_available,
			'checkedAt'        => isset( $data['checked'] ) ? (string) $data['checked'] : '',
			'lastUpdated'      => isset( $data['last_updated'] ) ? (string) $data['last_updated'] : '',
			'sha256'           => isset( $data['sha256'] ) ? (string) $data['sha256'] : '',
			'error'            => isset( $data['error'] ) ? (string) $data['error'] : '',
			'autoUpdateOn'     => $auto_enabled,
			'pluginsPageUrl'   => admin_url( 'plugins.php' ),
		);
	}

	/**
	 * Build a nonce-protected admin-post URL that triggers an immediate Google Drive update check.
	 */
	private function get_check_updates_url( bool $is_network = false ): string {
		$args = array(
			'action' => $this->check_action,
		);
		if ( $is_network && is_multisite() ) {
			$args['network'] = '1';
		}
		$base_url = add_query_arg( $args, admin_url( 'admin-post.php' ) );
		return wp_nonce_url( $base_url, $this->check_action );
	}

	/**
	 * Add "Open ${safeName}" and "Check for updates" links beside Deactivate on Plugins -> Installed Plugins.
	 */
	public function filter_plugin_action_links( $links ) {
		if ( ! is_array( $links ) ) {
			$links = array();
		}

		$custom = array();

		if ( current_user_can( 'manage_options' ) ) {
			$admin_url              = admin_url( 'admin.php?page=${slug}-studio' );
			$custom['${slug}_open'] = '<a href="' . esc_url( $admin_url ) . '" style="font-weight:600;">' . esc_html( 'Open ${safeName}' ) . '</a>';
		}

		if ( current_user_can( 'update_plugins' ) ) {
			$check_url                       = $this->get_check_updates_url( false );
			$custom['${slug}_check_updates'] = '<a href="' . esc_url( $check_url ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>';
		}

		return array_merge( $custom, $links );
	}

	/**
	 * Add "Check for updates" link on Multisite Network Admin -> Plugins.
	 */
	public function filter_network_plugin_action_links( $links ) {
		if ( ! is_array( $links ) ) {
			$links = array();
		}
		if ( ! current_user_can( 'update_plugins' ) ) {
			return $links;
		}

		$check_url = $this->get_check_updates_url( true );
		$custom    = array(
			'${slug}_check_updates' => '<a href="' . esc_url( $check_url ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>',
		);

		return array_merge( $custom, $links );
	}

	/**
	 * Append "Check for updates" to the right-hand plugin meta row alongside Version and View details.
	 */
	public function filter_plugin_row_meta( $links, $file ) {
		if ( ! is_array( $links ) ) {
			$links = array();
		}
		if ( $file !== $this->plugin_basename || ! current_user_can( 'update_plugins' ) ) {
			return $links;
		}

		$is_network = function_exists( 'is_network_admin' ) && is_network_admin();
		$check_url  = $this->get_check_updates_url( $is_network );
		$links[]    = '<a href="' . esc_url( $check_url ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>';

		return $links;
	}

	/**
	 * Handle nonce-verified "Check for updates" clicks from Installed Plugins, refresh Drive + WP cache,
	 * store a short-lived per-user notice, and redirect safely back to plugins.php.
	 */
	public function handle_manual_check_redirect(): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			wp_die(
				esc_html__( 'You do not have permission to check for plugin updates.', '${slug}' ),
				esc_html__( 'Permission Denied', '${slug}' ),
				array( 'response' => 403 )
			);
		}

		check_admin_referer( $this->check_action );

		$is_network = is_multisite() && isset( $_GET['network'] ) && '1' === (string) $_GET['network'];

		delete_site_transient( $this->transient_key );
		delete_site_transient( 'update_plugins' );

		$payload = $this->build_status_payload( true );

		if ( function_exists( 'wp_update_plugins' ) ) {
			wp_update_plugins();
		}

		$configured = ! empty( $payload['enabled'] ) && '' !== (string) $payload['manifestUrl'];

		$notice = array(
			'type'      => 'info',
			'status'    => 'up_to_date',
			'installed' => (string) $payload['installedVersion'],
			'remote'    => (string) $payload['remoteVersion'],
			'error'     => (string) $payload['error'],
		);

		if ( ! $configured ) {
			$notice['type']   = 'warning';
			$notice['status'] = 'not_configured';
		} elseif ( ! empty( $payload['ok'] ) && ! empty( $payload['updateAvailable'] ) ) {
			$notice['type']   = 'info';
			$notice['status'] = 'update_available';
		} elseif ( ! empty( $payload['ok'] ) ) {
			$notice['type']   = 'success';
			$notice['status'] = 'up_to_date';
		} else {
			$notice['type']   = 'error';
			$notice['status'] = 'error';
		}

		$user_id = get_current_user_id();
		if ( $user_id > 0 ) {
			set_site_transient( $this->notice_transient_prefix . $user_id, $notice, 60 );
		}

		$redirect_base = $is_network ? network_admin_url( 'plugins.php' ) : admin_url( 'plugins.php' );
		$redirect_url  = add_query_arg( '${slug}_checked', '1', $redirect_base );

		wp_safe_redirect( $redirect_url );
		exit;
	}

	/**
	 * Render a dismissible WordPress admin status notice on plugins.php after a manual update check.
	 */
	public function render_check_notice(): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}

		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || ! in_array( $screen->base, array( 'plugins', 'plugins-network' ), true ) ) {
			return;
		}

		$user_id = get_current_user_id();
		if ( $user_id <= 0 ) {
			return;
		}

		$key    = $this->notice_transient_prefix . $user_id;
		$notice = get_site_transient( $key );
		if ( ! is_array( $notice ) || empty( $notice['status'] ) ) {
			return;
		}

		delete_site_transient( $key );

		$allowed_types = array( 'success', 'info', 'warning', 'error' );
		$type          = isset( $notice['type'] ) && in_array( $notice['type'], $allowed_types, true ) ? $notice['type'] : 'info';
		$status        = (string) $notice['status'];
		$installed     = isset( $notice['installed'] ) ? (string) $notice['installed'] : BLOCKCRAFT_VERSION;
		$remote        = isset( $notice['remote'] ) ? (string) $notice['remote'] : '';
		$error         = isset( $notice['error'] ) ? (string) $notice['error'] : '';
		$updates_url   = admin_url( 'admin.php?page=${slug}-updates' );
		$can_configure = current_user_can( 'manage_options' ) && ! ( function_exists( 'is_network_admin' ) && is_network_admin() );
		$plugin_name   = '${safeName}';

		echo '<div class="notice notice-' . esc_attr( $type ) . ' is-dismissible"><p>';

		if ( 'update_available' === $status && '' !== $remote ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html(
				sprintf(
					'Version %1$s is available (installed: v%2$s). Use the Update Now link below to install it.',
					$remote,
					$installed
				)
			);
		} elseif ( 'up_to_date' === $status ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html(
				sprintf(
					'You are running the latest version (v%s).',
					$installed
				)
			);
		} elseif ( 'not_configured' === $status ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html__( 'Google Drive auto-updates are not configured yet. Connect your Drive Update Manifest HTTPS link to enable update checks.', '${slug}' );
			if ( $can_configure ) {
				echo ' <a href="' . esc_url( $updates_url ) . '">' . esc_html__( 'Configure Updates', '${slug}' ) . '</a>';
			}
		} else {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			$msg = '' !== $error ? $error : 'Unable to reach the Google Drive update manifest. Please verify the manifest URL and sharing permissions.';
			echo esc_html( 'Update check failed — ' . $msg );
			if ( $can_configure ) {
				echo ' <a href="' . esc_url( $updates_url ) . '">' . esc_html__( 'Open Updates Settings', '${slug}' ) . '</a>';
			}
		}

		echo '</p></div>';
	}
}
`;
}
