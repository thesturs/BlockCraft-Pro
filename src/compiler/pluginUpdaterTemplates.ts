import { StudioConfig } from '../types/plugin';

/**
 * Generates includes/class-updater.php — lightweight dual-source WordPress
 * plugin updater supporting Google Drive manifests AND GitHub Releases API v3
 * (public repos + optional private-repo token), primary/fallback resolution,
 * SHA-256 package verification, and native Plugins Auto-Updates support.
 */
export function generateUpdaterPhp(config: StudioConfig): string {
  const ns = config.phpNamespace;
  const slug = config.pluginSlug;
  const pluginDirSlug = `${slug}-pro`;
  const safeName = config.pluginName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const upperSlug = slug.toUpperCase().replace(/[^A-Z0-9]/g, '_');

  return `<?php
namespace ${ns};

defined( 'ABSPATH' ) || exit;

/**
 * Dual-Source Self-Hosted WordPress Plugin Updater (Google Drive + GitHub Releases)
 * with automatic fallback, optional private-repo token handling, SHA-256 verification,
 * and native WordPress Plugins Auto-Updates support.
 *
 * Runs strictly in wp-admin, WP-Cron, and authenticated REST contexts
 * so frontend page rendering incurs zero overhead.
 */
final class Updater {

	public const TOKEN_OPTION_KEY           = '${slug}_github_token';
	public const COMPANION_TOKEN_OPTION_KEY = '${slug}_companion_github_token';
	public const UPDATE_SOURCE_CONSTANT     = '${upperSlug}_UPDATE_SOURCE';
	public const GITHUB_REPO_CONSTANT       = '${upperSlug}_GITHUB_REPO';
	public const TOKEN_CONSTANT             = '${upperSlug}_GITHUB_TOKEN';
	public const COMPANION_TOKEN_CONSTANT   = '${upperSlug}_COMPANION_GITHUB_TOKEN';

	private string $plugin_file;
	private string $plugin_basename;
	private string $plugin_slug;
	private array $default_settings;
	private string $transient_key = '${slug}_dual_update_manifest';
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
		add_filter( 'upgrader_pre_download', array( $this, 'verify_release_package_download' ), 10, 4 );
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

		$raw_url       = isset( $updater['manifestUrl'] ) ? trim( (string) $updater['manifestUrl'] ) : '';
		$primary_raw   = isset( $updater['primarySource'] ) ? strtolower( trim( (string) $updater['primarySource'] ) ) : 'drive';
		$primary       = in_array( $primary_raw, array( 'drive', 'github' ), true ) ? $primary_raw : 'drive';
		$source_locked = false;
		if ( defined( self::UPDATE_SOURCE_CONSTANT ) && is_string( constant( self::UPDATE_SOURCE_CONSTANT ) ) ) {
			$const_src = strtolower( trim( (string) constant( self::UPDATE_SOURCE_CONSTANT ) ) );
			if ( in_array( $const_src, array( 'drive', 'github' ), true ) ) {
				$primary       = $const_src;
				$source_locked = true;
			}
		}

		$parsed_repo = self::parse_github_repo( isset( $updater['githubRepo'] ) ? (string) $updater['githubRepo'] : '' );
		$repo_locked = false;
		if ( defined( self::GITHUB_REPO_CONSTANT ) && is_string( constant( self::GITHUB_REPO_CONSTANT ) ) ) {
			$const_repo = self::parse_github_repo( (string) constant( self::GITHUB_REPO_CONSTANT ) );
			if ( $const_repo ) {
				$parsed_repo = $const_repo;
				$repo_locked = true;
			}
		}

		$tag_prefix = isset( $updater['githubTagPrefix'] ) ? preg_replace( '/[^A-Za-z0-9._-]/', '', (string) $updater['githubTagPrefix'] ) : 'v';

		return array(
			'enabled'                  => ! empty( $updater['enabled'] ),
			'primarySource'            => $primary,
			'sourceLocked'             => $source_locked,
			'autoFallback'             => array_key_exists( 'autoFallback', $updater ) ? (bool) $updater['autoFallback'] : true,
			'requireSha256'            => ! empty( $updater['requireSha256'] ),
			'manifestUrl'              => self::normalize_drive_url( $raw_url ),
			'githubRepo'               => $parsed_repo ? $parsed_repo['fullName'] : '',
			'repoLocked'               => $repo_locked,
			'githubTagPrefix'          => is_string( $tag_prefix ) ? $tag_prefix : 'v',
			'githubIncludePrereleases' => ! empty( $updater['githubIncludePrereleases'] ),
			'githubAssetPattern'       => isset( $updater['githubAssetPattern'] ) ? sanitize_text_field( (string) $updater['githubAssetPattern'] ) : '',
		);
	}

	/**
	 * Read optional GitHub Personal Access Token from wp-config.php constant or non-autoloaded WP option.
	 * Never returned to browser REST payloads.
	 */
	public static function get_github_token_info( string $scope = 'self' ): array {
		if ( 'companion' === $scope ) {
			if ( defined( self::COMPANION_TOKEN_CONSTANT ) && is_string( constant( self::COMPANION_TOKEN_CONSTANT ) ) && '' !== trim( (string) constant( self::COMPANION_TOKEN_CONSTANT ) ) ) {
				return array( 'token' => trim( (string) constant( self::COMPANION_TOKEN_CONSTANT ) ), 'source' => 'constant' );
			}
			$opt = get_option( self::COMPANION_TOKEN_OPTION_KEY, '' );
			if ( is_string( $opt ) && '' !== trim( $opt ) ) {
				return array( 'token' => trim( $opt ), 'source' => 'option' );
			}
		}

		if ( defined( self::TOKEN_CONSTANT ) && is_string( constant( self::TOKEN_CONSTANT ) ) && '' !== trim( (string) constant( self::TOKEN_CONSTANT ) ) ) {
			return array( 'token' => trim( (string) constant( self::TOKEN_CONSTANT ) ), 'source' => 'constant' );
		}

		$opt = get_option( self::TOKEN_OPTION_KEY, '' );
		if ( is_string( $opt ) && '' !== trim( $opt ) ) {
			return array( 'token' => trim( $opt ), 'source' => 'option' );
		}

		return array( 'token' => '', 'source' => 'none' );
	}

	/**
	 * Save or clear an optional GitHub token in a dedicated non-autoloaded option.
	 */
	public static function update_github_token( string $scope, string $action, string $token ): array {
		$is_companion = 'companion' === $scope;
		$constant     = $is_companion ? self::COMPANION_TOKEN_CONSTANT : self::TOKEN_CONSTANT;
		$option_key   = $is_companion ? self::COMPANION_TOKEN_OPTION_KEY : self::TOKEN_OPTION_KEY;

		if ( defined( $constant ) && '' !== trim( (string) constant( $constant ) ) ) {
			return array(
				'ok'      => false,
				'message' => sprintf( 'Token is locked by wp-config.php constant %s.', $constant ),
			);
		}

		if ( 'clear' === $action ) {
			delete_option( $option_key );
			return array( 'ok' => true, 'message' => 'Saved GitHub token cleared.' );
		}

		if ( 'set' === $action ) {
			$clean = trim( $token );
			if ( strlen( $clean ) < 12 || strlen( $clean ) > 256 || preg_match( '/\\s/', $clean ) ) {
				return array( 'ok' => false, 'message' => 'Enter a valid GitHub Personal Access Token.' );
			}
			update_option( $option_key, $clean, false );
			return array( 'ok' => true, 'message' => 'GitHub token saved securely (non-autoloaded, masked on read).' );
		}

		return array( 'ok' => true, 'message' => '' );
	}

	/**
	 * Parse "owner/repo" or "https://github.com/owner/repo" safely.
	 */
	public static function parse_github_repo( string $input ): ?array {
		$trimmed = trim( $input );
		if ( '' === $trimmed ) {
			return null;
		}

		$owner = '';
		$repo  = '';

		if ( preg_match( '#^https?://#i', $trimmed ) ) {
			$parts = wp_parse_url( $trimmed );
			if ( ! is_array( $parts ) || empty( $parts['host'] ) || empty( $parts['path'] ) ) {
				return null;
			}
			$host = strtolower( (string) $parts['host'] );
			if ( 'github.com' !== $host && 'www.github.com' !== $host ) {
				return null;
			}
			$segments = array_values( array_filter( explode( '/', trim( (string) $parts['path'], '/' ) ) ) );
			if ( count( $segments ) < 2 ) {
				return null;
			}
			$owner = $segments[0];
			$repo  = preg_replace( '/\\.git$/i', '', $segments[1] );
		} else {
			$cleaned = preg_replace( '#^github\\.com/#i', '', trim( $trimmed, '/' ) );
			$parts   = array_values( array_filter( explode( '/', (string) $cleaned ) ) );
			if ( count( $parts ) !== 2 ) {
				return null;
			}
			$owner = $parts[0];
			$repo  = preg_replace( '/\\.git$/i', '', $parts[1] );
		}

		if (
			! is_string( $owner ) || ! is_string( $repo )
			|| ! preg_match( '/^[A-Za-z0-9_.-]{1,100}$/', $owner )
			|| ! preg_match( '/^[A-Za-z0-9_.-]{1,100}$/', $repo )
		) {
			return null;
		}

		return array(
			'owner'    => $owner,
			'repo'     => $repo,
			'fullName' => $owner . '/' . $repo,
			'url'      => 'https://github.com/' . $owner . '/' . $repo,
		);
	}

	/**
	 * Convert standard Google Drive share URLs into canonical HTTPS direct-download URLs.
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
		$scheme        = isset( $parts['scheme'] ) ? strtolower( (string) $parts['scheme'] ) : '';
		$host          = isset( $parts['host'] ) ? strtolower( (string) $parts['host'] ) : '';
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
	 * Strictly allow HTTPS URLs on trusted Google Drive download hosts.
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
	 * Strictly allow HTTPS URLs on verified Google Drive or official GitHub release hosts.
	 */
	public static function is_allowed_release_url( string $url ): bool {
		if ( '' === trim( $url ) ) {
			return false;
		}
		$parts = wp_parse_url( trim( $url ) );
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
			'github.com',
			'api.github.com',
			'objects.githubusercontent.com',
			'release-assets.githubusercontent.com',
		);
		return in_array( $host, $allowed_hosts, true );
	}

	/**
	 * Convert a release tag (e.g. "v3.5.0" or "3.5.0-beta.1") into strict semver X.Y.Z.
	 */
	private static function extract_semver_from_tag( string $tag, string $prefix = 'v' ): string {
		$candidate = trim( $tag );
		if ( '' !== $prefix && 0 === strpos( $candidate, $prefix ) ) {
			$candidate = substr( $candidate, strlen( $prefix ) );
		}
		if ( preg_match( '/^v?(\\d+\\.\\d+\\.\\d+)/', $candidate, $m ) ) {
			return $m[1];
		}
		return '';
	}

	/**
	 * Convert plain release notes markdown lines into safe HTML changelog markup.
	 */
	private static function format_release_notes_html( string $notes, string $version ): string {
		$trimmed = trim( $notes );
		if ( '' === $trimmed ) {
			return '<p>Release ' . esc_html( $version ) . ' published via GitHub Releases.</p>';
		}
		$lines = array_filter( array_map( 'trim', preg_split( '/\\r?\\n/', $trimmed ) ?: array() ) );
		$items = array();
		foreach ( $lines as $line ) {
			$clean   = preg_replace( '/^[-*•]\\s*/', '', $line );
			$items[] = '<li>' . esc_html( (string) $clean ) . '</li>';
		}
		return '<h4>Version ' . esc_html( $version ) . '</h4><ul>' . implode( '', $items ) . '</ul>';
	}

	/**
	 * Fetch a GitHub Release asset body using Bearer auth only on api.github.com and
	 * dropping Authorization when following the redirect to GitHub's asset CDN.
	 */
	private static function fetch_github_asset_text( string $api_url, string $browser_url, string $token ): ?string {
		$headers = array(
			'Accept'               => 'application/octet-stream',
			'X-GitHub-Api-Version' => '2022-11-28',
			'User-Agent'           => 'BlockCraft-Pro-Updater/' . BLOCKCRAFT_VERSION,
		);
		$target_url = '' !== $token && '' !== $api_url ? $api_url : $browser_url;
		if ( '' === $target_url || ! self::is_allowed_release_url( $target_url ) ) {
			return null;
		}
		if ( '' !== $token && 0 === strpos( $target_url, 'https://api.github.com/' ) ) {
			$headers['Authorization'] = 'Bearer ' . $token;
		}

		$response = wp_safe_remote_get(
			$target_url,
			array(
				'timeout'     => 12,
				'redirection' => 0,
				'sslverify'   => true,
				'headers'     => $headers,
			)
		);
		if ( is_wp_error( $response ) ) {
			return null;
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( in_array( $code, array( 301, 302, 303, 307, 308 ), true ) ) {
			$location = trim( (string) wp_remote_retrieve_header( $response, 'location' ) );
			if ( '' === $location || ! self::is_allowed_release_url( $location ) ) {
				return null;
			}
			// Never forward Authorization header to redirected storage hosts.
			$response = wp_safe_remote_get(
				$location,
				array(
					'timeout'     => 12,
					'redirection' => 3,
					'sslverify'   => true,
					'headers'     => array(
						'User-Agent' => 'BlockCraft-Pro-Updater/' . BLOCKCRAFT_VERSION,
					),
				)
			);
			if ( is_wp_error( $response ) ) {
				return null;
			}
			$code = (int) wp_remote_retrieve_response_code( $response );
		}

		if ( $code < 200 || $code >= 300 ) {
			return null;
		}
		return (string) wp_remote_retrieve_body( $response );
	}

	/**
	 * Fetch and normalize the latest matching GitHub Release into the standard update manifest shape.
	 * Works for public repos without a token and private repos when an optional token is configured.
	 */
	public static function fetch_github_release_manifest( array $params ): array {
		$repo_input    = isset( $params['repo'] ) ? (string) $params['repo'] : '';
		$slug          = isset( $params['slug'] ) ? sanitize_key( (string) $params['slug'] ) : 'blockcraft';
		$default_name  = isset( $params['name'] ) ? (string) $params['name'] : '${safeName}';
		$tag_prefix    = isset( $params['tagPrefix'] ) ? (string) $params['tagPrefix'] : 'v';
		$include_pre   = ! empty( $params['includePrereleases'] );
		$asset_pattern = isset( $params['assetPattern'] ) ? strtolower( trim( (string) $params['assetPattern'] ) ) : '';
		$token_scope   = isset( $params['tokenScope'] ) ? (string) $params['tokenScope'] : 'self';
		$checked_at    = gmdate( 'c' );

		$parsed = self::parse_github_repo( $repo_input );
		if ( ! $parsed ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => 'GitHub repository is not configured. Enter owner/repo or https://github.com/owner/repo.',
				'checked' => $checked_at,
			);
		}

		$token_info = self::get_github_token_info( $token_scope );
		$token      = (string) $token_info['token'];
		$headers    = array(
			'Accept'               => 'application/vnd.github+json',
			'X-GitHub-Api-Version' => '2022-11-28',
			'User-Agent'           => 'BlockCraft-Pro-Updater/' . BLOCKCRAFT_VERSION,
		);
		if ( '' !== $token ) {
			$headers['Authorization'] = 'Bearer ' . $token;
		}

		$endpoint = $include_pre
			? 'https://api.github.com/repos/' . rawurlencode( $parsed['owner'] ) . '/' . rawurlencode( $parsed['repo'] ) . '/releases?per_page=10'
			: 'https://api.github.com/repos/' . rawurlencode( $parsed['owner'] ) . '/' . rawurlencode( $parsed['repo'] ) . '/releases/latest';

		$response = wp_safe_remote_get(
			$endpoint,
			array(
				'timeout'     => 14,
				'redirection' => 3,
				'sslverify'   => true,
				'headers'     => $headers,
			)
		);

		if ( is_wp_error( $response ) ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => 'GitHub API request failed: ' . $response->get_error_message(),
				'checked' => $checked_at,
			);
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( 401 === $code ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => 'GitHub rejected the configured access token (HTTP 401).',
				'checked' => $checked_at,
			);
		}
		if ( 403 === $code ) {
			$rem = wp_remote_retrieve_header( $response, 'x-ratelimit-remaining' );
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => ( '0' === (string) $rem )
					? 'GitHub API rate limit reached (HTTP 403). Add an optional token or enable Google Drive fallback.'
					: 'GitHub denied access to releases (HTTP 403). Verify token Contents: Read permission.',
				'checked' => $checked_at,
			);
		}
		if ( 404 === $code ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => '' !== $token
					? 'No published release found for ' . $parsed['fullName'] . ' (HTTP 404).'
					: 'Repository or published release not found for ' . $parsed['fullName'] . ' (HTTP 404). Private repos require a GitHub token.',
				'checked' => $checked_at,
			);
		}
		if ( $code < 200 || $code >= 300 ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => sprintf( 'GitHub returned HTTP %d while checking releases for %s.', $code, $parsed['fullName'] ),
				'checked' => $checked_at,
			);
		}

		$decoded = json_decode( (string) wp_remote_retrieve_body( $response ), true );
		$release = null;
		if ( $include_pre && is_array( $decoded ) ) {
			foreach ( $decoded as $candidate ) {
				if ( is_array( $candidate ) && empty( $candidate['draft'] ) ) {
					$release = $candidate;
					break;
				}
			}
		} elseif ( is_array( $decoded ) && isset( $decoded['tag_name'] ) ) {
			$release = $decoded;
		}

		if ( ! is_array( $release ) ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => 'No published GitHub Release was found for ' . $parsed['fullName'] . '.',
				'checked' => $checked_at,
			);
		}

		$tag_name     = isset( $release['tag_name'] ) ? sanitize_text_field( (string) $release['tag_name'] ) : '';
		$release_url  = isset( $release['html_url'] ) ? esc_url_raw( (string) $release['html_url'] ) : $parsed['url'];
		$published_at = isset( $release['published_at'] ) ? sanitize_text_field( (string) $release['published_at'] ) : $checked_at;
		$body         = isset( $release['body'] ) ? (string) $release['body'] : '';
		$assets       = isset( $release['assets'] ) && is_array( $release['assets'] ) ? $release['assets'] : array();

		$manifest_asset = null;
		$zip_asset      = null;
		$checksum_asset = null;
		$first_zip      = null;

		foreach ( $assets as $asset ) {
			if ( ! is_array( $asset ) || empty( $asset['name'] ) ) {
				continue;
			}
			$name_lower = strtolower( (string) $asset['name'] );

			if ( null === $manifest_asset && ( false !== strpos( $name_lower, 'manifest' ) && '.json' === substr( $name_lower, -5 ) ) ) {
				$manifest_asset = $asset;
			}
			if ( '.sha256' === substr( $name_lower, -7 ) ) {
				$checksum_asset = $asset;
			}
			if ( '.zip' === substr( $name_lower, -4 ) ) {
				if ( null === $first_zip ) {
					$first_zip = $asset;
				}
				if ( '' !== $asset_pattern && false !== strpos( $name_lower, $asset_pattern ) ) {
					$zip_asset = $asset;
				} elseif ( null === $zip_asset && false !== strpos( $name_lower, strtolower( $slug ) ) ) {
					$zip_asset = $asset;
				}
			}
		}

		if ( null === $zip_asset ) {
			$zip_asset = $first_zip;
		}

		$manifest_data = array();
		if ( is_array( $manifest_asset ) ) {
			$raw_manifest = self::fetch_github_asset_text(
				isset( $manifest_asset['url'] ) ? (string) $manifest_asset['url'] : '',
				isset( $manifest_asset['browser_download_url'] ) ? (string) $manifest_asset['browser_download_url'] : '',
				$token
			);
			if ( is_string( $raw_manifest ) && '' !== $raw_manifest ) {
				$parsed_manifest = json_decode( $raw_manifest, true );
				if ( is_array( $parsed_manifest ) ) {
					$manifest_data = $parsed_manifest;
				}
			}
		}

		$version = '';
		if ( ! empty( $manifest_data['version'] ) && preg_match( '/^\\d+\\.\\d+\\.\\d+$/', trim( (string) $manifest_data['version'] ) ) ) {
			$version = trim( (string) $manifest_data['version'] );
		} else {
			$version = self::extract_semver_from_tag( $tag_name, $tag_prefix );
		}

		if ( '' === $version ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => sprintf( 'GitHub Release tag "%s" does not contain a valid semantic version (X.Y.Z).', $tag_name ),
				'checked' => $checked_at,
			);
		}

		$download_url  = '';
		$asset_api_url = '';
		if ( is_array( $zip_asset ) ) {
			$download_url  = isset( $zip_asset['browser_download_url'] ) ? trim( (string) $zip_asset['browser_download_url'] ) : '';
			$asset_api_url = isset( $zip_asset['url'] ) ? trim( (string) $zip_asset['url'] ) : '';
		}
		if ( '' === $download_url && ! empty( $manifest_data['download_url'] ) ) {
			$download_url = trim( (string) $manifest_data['download_url'] );
		}

		if ( '' === $download_url || ! self::is_allowed_release_url( $download_url ) ) {
			return array(
				'ok'      => false,
				'source'  => 'github',
				'error'   => sprintf( 'GitHub Release "%s" has no attached .zip plugin asset.', $tag_name ),
				'checked' => $checked_at,
			);
		}

		$sha256 = '';
		if ( ! empty( $manifest_data['sha256'] ) ) {
			$candidate_sha = strtolower( trim( (string) $manifest_data['sha256'] ) );
			if ( preg_match( '/^[a-f0-9]{64}$/', $candidate_sha ) ) {
				$sha256 = $candidate_sha;
			}
		}
		if ( '' === $sha256 && is_array( $checksum_asset ) ) {
			$raw_sum = self::fetch_github_asset_text(
				isset( $checksum_asset['url'] ) ? (string) $checksum_asset['url'] : '',
				isset( $checksum_asset['browser_download_url'] ) ? (string) $checksum_asset['browser_download_url'] : '',
				$token
			);
			if ( is_string( $raw_sum ) && preg_match( '/\\b([a-fA-F0-9]{64})\\b/', $raw_sum, $sm ) ) {
				$sha256 = strtolower( $sm[1] );
			}
		}
		if ( '' === $sha256 && preg_match( '/SHA-256[^a-fA-F0-9]*([a-fA-F0-9]{64})/i', $body, $bm ) ) {
			$sha256 = strtolower( $bm[1] );
		}

		$sections = isset( $manifest_data['sections'] ) && is_array( $manifest_data['sections'] ) ? $manifest_data['sections'] : array();

		return array(
			'ok'            => true,
			'source'        => 'github',
			'sourceUsed'    => 'github',
			'release_tag'   => $tag_name,
			'release_url'   => $release_url,
			'manifest_url'  => $release_url,
			'checked'       => $checked_at,
			'name'          => sanitize_text_field( (string) ( $manifest_data['name'] ?? $default_name ) ),
			'slug'          => $slug,
			'version'       => $version,
			'tested'        => sanitize_text_field( (string) ( $manifest_data['tested'] ?? '${config.wpTestedUpTo}' ) ),
			'requires'      => sanitize_text_field( (string) ( $manifest_data['requires'] ?? '${config.wpRequiresAtLeast}' ) ),
			'requires_php'  => sanitize_text_field( (string) ( $manifest_data['requires_php'] ?? '${config.phpRequires}' ) ),
			'last_updated'  => sanitize_text_field( (string) ( $manifest_data['last_updated'] ?? $published_at ) ),
			'download_url'  => $download_url,
			'asset_api_url' => $asset_api_url,
			'sha256'        => $sha256,
			'homepage'      => esc_url_raw( (string) ( $manifest_data['homepage'] ?? $parsed['url'] ) ),
			'sections'      => array(
				'description' => wp_kses_post( (string) ( $sections['description'] ?? '' ) ),
				'changelog'   => '' !== trim( (string) ( $sections['changelog'] ?? '' ) )
					? wp_kses_post( (string) $sections['changelog'] )
					: self::format_release_notes_html( $body, $version ),
			),
		);
	}

	/**
	 * Securely download a plugin ZIP from Google Drive or GitHub Releases (public or private).
	 * Sends Bearer auth strictly to api.github.com and strips credentials on CDN redirect.
	 */
	public static function download_release_package( string $package_url, string $token = '', string $asset_api_url = '', int $timeout = 60 ) {
		if ( ! self::is_allowed_release_url( $package_url ) ) {
			return new \\WP_Error(
				'blockcraft_invalid_package_host',
				'Blocked plugin download: URL must point to a verified HTTPS Google Drive or GitHub release host.'
			);
		}

		if ( ! function_exists( 'download_url' ) || ! function_exists( 'wp_tempnam' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}

		$use_github_api = '' !== $token
			&& '' !== $asset_api_url
			&& 0 === strpos( $asset_api_url, 'https://api.github.com/' )
			&& self::is_allowed_release_url( $asset_api_url );

		if ( ! $use_github_api ) {
			return download_url( $package_url, $timeout );
		}

		// Step 1: Request asset redirect from GitHub API with Bearer auth (no auto-redirect).
		$probe = wp_safe_remote_get(
			$asset_api_url,
			array(
				'timeout'     => 20,
				'redirection' => 0,
				'sslverify'   => true,
				'headers'     => array(
					'Authorization'        => 'Bearer ' . $token,
					'Accept'               => 'application/octet-stream',
					'X-GitHub-Api-Version' => '2022-11-28',
					'User-Agent'           => 'BlockCraft-Pro-Updater/' . BLOCKCRAFT_VERSION,
				),
			)
		);

		if ( is_wp_error( $probe ) ) {
			return $probe;
		}

		$code = (int) wp_remote_retrieve_response_code( $probe );
		if ( in_array( $code, array( 301, 302, 303, 307, 308 ), true ) ) {
			$location = trim( (string) wp_remote_retrieve_header( $probe, 'location' ) );
			if ( '' === $location || ! self::is_allowed_release_url( $location ) ) {
				return new \\WP_Error(
					'blockcraft_invalid_redirect',
					'Blocked GitHub asset redirect to an unverified host.'
				);
			}
			// Step 2: Stream the ZIP from the signed CDN URL with zero Authorization header.
			return download_url( $location, $timeout );
		}

		if ( $code < 200 || $code >= 300 ) {
			return new \\WP_Error(
				'blockcraft_github_download_failed',
				sprintf( 'GitHub private asset download failed (HTTP %d). Check token Contents: Read permission.', $code )
			);
		}

		$tmp = wp_tempnam( 'blockcraft-gh-release.zip' );
		if ( ! $tmp ) {
			return new \\WP_Error( 'blockcraft_tmp_failed', 'Unable to allocate a temporary file for the GitHub release download.' );
		}
		$written = file_put_contents( $tmp, (string) wp_remote_retrieve_body( $probe ) );
		if ( false === $written || $written <= 0 ) {
			wp_delete_file( $tmp );
			return new \\WP_Error( 'blockcraft_tmp_write_failed', 'Failed writing downloaded GitHub release archive to disk.' );
		}

		return $tmp;
	}

	/**
	 * Fetch and normalize the Google Drive JSON manifest.
	 */
	private function fetch_drive_manifest( string $manifest_url ): array {
		$checked_at = gmdate( 'c' );
		if ( '' === $manifest_url ) {
			return array(
				'ok'      => false,
				'source'  => 'drive',
				'error'   => 'No Google Drive Manifest URL is configured.',
				'checked' => $checked_at,
			);
		}

		if ( ! $this->is_allowed_drive_url( $manifest_url ) ) {
			return array(
				'ok'      => false,
				'source'  => 'drive',
				'error'   => 'Manifest URL must be an HTTPS Google Drive link (drive.google.com).',
				'checked' => $checked_at,
			);
		}

		$response = wp_safe_remote_get(
			$manifest_url,
			array(
				'timeout'     => 12,
				'redirection' => 5,
				'sslverify'   => true,
				'headers'     => array( 'Accept' => 'application/json' ),
			)
		);

		if ( is_wp_error( $response ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => $response->get_error_message(),
				'checked'      => $checked_at,
			);
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		$body = (string) wp_remote_retrieve_body( $response );

		if ( $code < 200 || $code >= 300 ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => sprintf( 'Google Drive returned HTTP %d. Verify unlisted read-only sharing on the manifest file.', $code ),
				'checked'      => $checked_at,
			);
		}

		$decoded = json_decode( $body, true );
		if ( ! is_array( $decoded ) || empty( $decoded['version'] ) || empty( $decoded['download_url'] ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Update manifest JSON is missing required version or download_url fields.',
				'checked'      => $checked_at,
			);
		}

		$version      = sanitize_text_field( (string) $decoded['version'] );
		$download_url = self::normalize_drive_url( trim( (string) $decoded['download_url'] ) );

		if ( ! preg_match( '/^\\d+\\.\\d+\\.\\d+$/', $version ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Manifest contains an invalid semantic version number.',
				'checked'      => $checked_at,
			);
		}

		if ( ! $this->is_allowed_drive_url( $download_url ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Manifest download_url must point to an HTTPS Google Drive host.',
				'checked'      => $checked_at,
			);
		}

		$sha256 = isset( $decoded['sha256'] ) ? strtolower( trim( (string) $decoded['sha256'] ) ) : '';
		if ( '' !== $sha256 && ! preg_match( '/^[a-f0-9]{64}$/', $sha256 ) ) {
			$sha256 = '';
		}

		$sections = isset( $decoded['sections'] ) && is_array( $decoded['sections'] ) ? $decoded['sections'] : array();

		return array(
			'ok'            => true,
			'source'        => 'drive',
			'sourceUsed'    => 'drive',
			'release_tag'   => 'v' . $version,
			'release_url'   => $manifest_url,
			'manifest_url'  => $manifest_url,
			'checked'       => $checked_at,
			'name'          => sanitize_text_field( (string) ( $decoded['name'] ?? '${safeName}' ) ),
			'slug'          => $this->plugin_slug,
			'version'       => $version,
			'tested'        => sanitize_text_field( (string) ( $decoded['tested'] ?? '${config.wpTestedUpTo}' ) ),
			'requires'      => sanitize_text_field( (string) ( $decoded['requires'] ?? '${config.wpRequiresAtLeast}' ) ),
			'requires_php'  => sanitize_text_field( (string) ( $decoded['requires_php'] ?? '${config.phpRequires}' ) ),
			'last_updated'  => sanitize_text_field( (string) ( $decoded['last_updated'] ?? $checked_at ) ),
			'download_url'  => $download_url,
			'asset_api_url' => '',
			'sha256'        => $sha256,
			'homepage'      => esc_url_raw( (string) ( $decoded['homepage'] ?? 'https://blockcraft.local/' ) ),
			'sections'      => array(
				'description' => wp_kses_post( (string) ( $sections['description'] ?? '' ) ),
				'changelog'   => wp_kses_post( (string) ( $sections['changelog'] ?? '' ) ),
			),
		);
	}

	/**
	 * Fetch and cache update metadata using Primary Source -> Automatic Fallback resolution.
	 */
	public function get_remote_manifest( bool $force = false ): array {
		$cfg             = $this->get_updater_settings();
		$has_drive       = '' !== $cfg['manifestUrl'];
		$has_github      = '' !== $cfg['githubRepo'];

		if ( ! $cfg['enabled'] || ( ! $has_drive && ! $has_github ) ) {
			return array(
				'ok'            => false,
				'error'         => 'Updater is disabled or neither Google Drive nor GitHub Releases is configured.',
				'checked'       => '',
				'sourceUsed'    => '',
				'fallbackUsed'  => false,
				'fallbackError' => '',
			);
		}

		$token_info = self::get_github_token_info( 'self' );
		$cache_sig  = md5(
			wp_json_encode(
				array(
					$cfg['primarySource'],
					$cfg['autoFallback'],
					$cfg['manifestUrl'],
					$cfg['githubRepo'],
					$cfg['githubTagPrefix'],
					$cfg['githubIncludePrereleases'],
					$cfg['githubAssetPattern'],
					$token_info['source'],
				)
			)
		);

		if ( ! $force ) {
			$cached = get_site_transient( $this->transient_key );
			if ( is_array( $cached ) && isset( $cached['cache_sig'] ) && $cached['cache_sig'] === $cache_sig ) {
				return $cached;
			}
		}

		$primary   = $cfg['primarySource'];
		$secondary = 'drive' === $primary ? 'github' : 'drive';
		$order     = array( $primary );
		if ( $cfg['autoFallback'] ) {
			$order[] = $secondary;
		}

		$first_error   = '';
		$fallback_used = false;
		$final_payload = null;

		foreach ( $order as $index => $source ) {
			if ( 'drive' === $source && ! $has_drive ) {
				if ( 0 === $index ) {
					$first_error = 'Google Drive Manifest URL is not configured.';
				}
				continue;
			}
			if ( 'github' === $source && ! $has_github ) {
				if ( 0 === $index ) {
					$first_error = 'GitHub repository is not configured.';
				}
				continue;
			}

			$attempt = ( 'github' === $source )
				? self::fetch_github_release_manifest(
					array(
						'repo'               => $cfg['githubRepo'],
						'slug'               => $this->plugin_slug,
						'name'               => '${safeName}',
						'tagPrefix'          => $cfg['githubTagPrefix'],
						'includePrereleases' => $cfg['githubIncludePrereleases'],
						'assetPattern'       => $cfg['githubAssetPattern'],
						'tokenScope'         => 'self',
					)
				)
				: $this->fetch_drive_manifest( $cfg['manifestUrl'] );

			if ( ! empty( $attempt['ok'] ) ) {
				$final_payload                  = $attempt;
				$final_payload['sourceUsed']    = $source;
				$final_payload['fallbackUsed']  = $index > 0 || '' !== $first_error;
				$final_payload['fallbackError'] = $final_payload['fallbackUsed'] ? $first_error : '';
				break;
			}

			if ( '' === $first_error ) {
				$first_error = isset( $attempt['error'] ) ? (string) $attempt['error'] : 'Source check failed.';
			}
			$final_payload                  = $attempt;
			$final_payload['sourceUsed']    = $source;
			$final_payload['fallbackUsed']  = $index > 0;
			$final_payload['fallbackError'] = $index > 0 ? $first_error : '';
		}

		if ( ! is_array( $final_payload ) ) {
			$final_payload = array(
				'ok'            => false,
				'error'         => '' !== $first_error ? $first_error : 'No configured update source could be reached.',
				'checked'       => gmdate( 'c' ),
				'sourceUsed'    => '',
				'fallbackUsed'  => $fallback_used,
				'fallbackError' => $first_error,
			);
		}

		$final_payload['cache_sig'] = $cache_sig;
		$ttl = ! empty( $final_payload['ok'] ) ? 6 * HOUR_IN_SECONDS : 5 * MINUTE_IN_SECONDS;
		set_site_transient( $this->transient_key, $final_payload, $ttl );

		return $final_payload;
	}

	/**
	 * Populate WordPress update_plugins transient (response + no_update for Auto-Updates).
	 */
	public function inject_update_transient( $transient ) {
		if ( ! is_object( $transient ) ) {
			return $transient;
		}

		$cfg = $this->get_updater_settings();
		if ( ! $cfg['enabled'] || ( '' === $cfg['manifestUrl'] && '' === $cfg['githubRepo'] ) ) {
			return $transient;
		}

		$force = isset( $_GET['force-check'] ) && current_user_can( 'update_plugins' );
		$data  = $this->get_remote_manifest( $force );

		if ( empty( $data['ok'] ) ) {
			return $transient;
		}

		$source_host = ( isset( $data['sourceUsed'] ) && 'github' === $data['sourceUsed'] )
			? 'github.com/'
			: 'drive.google.com/';

		$item = (object) array(
			'id'           => $source_host . $this->plugin_slug,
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

		$source_label = ( isset( $data['sourceUsed'] ) && 'github' === $data['sourceUsed'] )
			? 'GitHub Releases'
			: 'Google Drive';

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
					: '<p>Release ' . esc_html( $data['version'] ) . ' delivered via ' . esc_html( $source_label ) . '.</p>',
			),
		);
	}

	/**
	 * Intercept download for our plugin package to verify host allowlist, optional GitHub private-repo
	 * auth (with credential-stripped redirect), ZIP magic bytes, and SHA-256 digest.
	 */
	public function verify_release_package_download( $reply, string $package, $upgrader, array $hook_extra = array() ) {
		if ( false !== $reply || '' === $package ) {
			return $reply;
		}

		$is_our_plugin = isset( $hook_extra['plugin'] ) && $hook_extra['plugin'] === $this->plugin_basename;
		$data          = $this->get_remote_manifest( false );
		$matches_url   = ! empty( $data['ok'] ) && isset( $data['download_url'] ) && $package === $data['download_url'];

		if ( ! $is_our_plugin && ! $matches_url ) {
			return $reply;
		}

		if ( ! self::is_allowed_release_url( $package ) ) {
			return new \\WP_Error(
				'blockcraft_invalid_package_host',
				'Blocked plugin update download: package URL must be a verified HTTPS Google Drive or GitHub release link.'
			);
		}

		$token_info    = self::get_github_token_info( 'self' );
		$asset_api_url = ( isset( $data['sourceUsed'] ) && 'github' === $data['sourceUsed'] && ! empty( $data['asset_api_url'] ) )
			? (string) $data['asset_api_url']
			: '';

		$tmp_file = self::download_release_package( $package, $token_info['token'], $asset_api_url, 60 );
		if ( is_wp_error( $tmp_file ) ) {
			return $tmp_file;
		}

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
				'Release host did not return a valid ZIP archive. Check Google Drive sharing or GitHub Release asset permissions.'
			);
		}

		$cfg          = $this->get_updater_settings();
		$expected_sha = isset( $data['sha256'] ) ? strtolower( trim( (string) $data['sha256'] ) ) : '';

		if ( ! empty( $cfg['requireSha256'] ) && '' === $expected_sha ) {
			wp_delete_file( $tmp_file );
			return new \\WP_Error(
				'blockcraft_missing_checksum',
				'Plugin update aborted: SHA-256 checksum verification is required, but this release did not provide a digest.'
			);
		}

		if ( '' !== $expected_sha ) {
			$actual = hash_file( 'sha256', $tmp_file );
			if ( ! is_string( $actual ) || ! hash_equals( $expected_sha, strtolower( $actual ) ) ) {
				wp_delete_file( $tmp_file );
				return new \\WP_Error(
					'blockcraft_checksum_mismatch',
					'Plugin update aborted: downloaded ZIP failed SHA-256 integrity verification.'
				);
			}
		}

		return $tmp_file;
	}

	/**
	 * Ensure extracted directory matches installed plugin slug for clean in-place upgrades.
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

		register_rest_route(
			'${slug}/v1',
			'/updater/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_save_settings' ),
				'permission_callback' => array( $this, 'can_configure_updater' ),
			)
		);
	}

	public function can_manage_updates(): bool {
		return current_user_can( 'update_plugins' );
	}

	public function can_configure_updater(): bool {
		return current_user_can( 'manage_options' );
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

	public function rest_save_settings( \\WP_REST_Request $request ) {
		$body = $request->get_json_params();
		if ( ! is_array( $body ) ) {
			return new \\WP_Error( 'invalid_payload', 'Invalid updater settings payload.', array( 'status' => 400 ) );
		}

		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		if ( ! is_array( $saved ) ) {
			$saved = $this->default_settings;
		}
		$current = isset( $saved['updater'] ) && is_array( $saved['updater'] ) ? $saved['updater'] : array();

		$effective = $this->get_updater_settings();

		if ( array_key_exists( 'enabled', $body ) ) {
			$current['enabled'] = (bool) $body['enabled'];
		}
		if ( isset( $body['primarySource'] ) && empty( $effective['sourceLocked'] ) ) {
			$src                      = strtolower( trim( (string) $body['primarySource'] ) );
			$current['primarySource'] = in_array( $src, array( 'drive', 'github' ), true ) ? $src : 'drive';
		}
		if ( array_key_exists( 'autoFallback', $body ) ) {
			$current['autoFallback'] = (bool) $body['autoFallback'];
		}
		if ( array_key_exists( 'requireSha256', $body ) ) {
			$current['requireSha256'] = (bool) $body['requireSha256'];
		}
		if ( array_key_exists( 'manifestUrl', $body ) ) {
			$raw_manifest = trim( (string) $body['manifestUrl'] );
			if ( '' !== $raw_manifest ) {
				$normalized = self::normalize_drive_url( $raw_manifest );
				if ( ! $this->is_allowed_drive_url( $normalized ) ) {
					return new \\WP_Error(
						'invalid_manifest_url',
						'Google Drive Manifest URL must be a valid HTTPS drive.google.com link.',
						array( 'status' => 400 )
					);
				}
				$current['manifestUrl'] = $normalized;
			} else {
				$current['manifestUrl'] = '';
			}
		}
		if ( array_key_exists( 'githubRepo', $body ) && empty( $effective['repoLocked'] ) ) {
			$raw_repo = trim( (string) $body['githubRepo'] );
			if ( '' !== $raw_repo ) {
				$parsed = self::parse_github_repo( $raw_repo );
				if ( ! $parsed ) {
					return new \\WP_Error(
						'invalid_github_repo',
						'GitHub repository must be owner/repo or https://github.com/owner/repo.',
						array( 'status' => 400 )
					);
				}
				$current['githubRepo'] = $parsed['fullName'];
			} else {
				$current['githubRepo'] = '';
			}
		}
		if ( array_key_exists( 'githubTagPrefix', $body ) ) {
			$prefix                     = preg_replace( '/[^A-Za-z0-9._-]/', '', (string) $body['githubTagPrefix'] );
			$current['githubTagPrefix'] = is_string( $prefix ) ? $prefix : 'v';
		}
		if ( array_key_exists( 'githubIncludePrereleases', $body ) ) {
			$current['githubIncludePrereleases'] = (bool) $body['githubIncludePrereleases'];
		}
		if ( array_key_exists( 'githubAssetPattern', $body ) ) {
			$current['githubAssetPattern'] = sanitize_text_field( (string) $body['githubAssetPattern'] );
		}

		$token_message = '';
		$token_action  = isset( $body['githubTokenAction'] ) ? sanitize_key( (string) $body['githubTokenAction'] ) : 'keep';
		if ( in_array( $token_action, array( 'set', 'clear' ), true ) ) {
			$token_result = self::update_github_token( 'self', $token_action, isset( $body['githubToken'] ) ? (string) $body['githubToken'] : '' );
			if ( empty( $token_result['ok'] ) ) {
				return new \\WP_Error( 'token_update_failed', (string) $token_result['message'], array( 'status' => 400 ) );
			}
			$token_message = (string) $token_result['message'];
		}

		$saved['updater'] = $current;
		update_option( BLOCKCRAFT_OPTION_KEY, $saved, false );
		delete_site_transient( $this->transient_key );
		delete_site_transient( 'update_plugins' );

		$payload            = $this->build_status_payload( false );
		$payload['message'] = '' !== $token_message ? $token_message : 'Updater settings saved.';
		return rest_ensure_response( $payload );
	}

	private function build_status_payload( bool $force ): array {
		$cfg        = $this->get_updater_settings();
		$configured = $cfg['enabled'] && ( '' !== $cfg['manifestUrl'] || '' !== $cfg['githubRepo'] );
		$data       = $configured
			? $this->get_remote_manifest( $force )
			: array( 'ok' => false, 'error' => '', 'checked' => '', 'sourceUsed' => '', 'fallbackUsed' => false, 'fallbackError' => '' );

		$remote_version   = ! empty( $data['ok'] ) ? (string) $data['version'] : '';
		$update_available = '' !== $remote_version && version_compare( $remote_version, BLOCKCRAFT_VERSION, '>' );

		$auto_updates = (array) get_site_option( 'auto_update_plugins', array() );
		$auto_enabled = in_array( $this->plugin_basename, $auto_updates, true );
		$token_info   = self::get_github_token_info( 'self' );

		return array(
			'installedVersion'         => BLOCKCRAFT_VERSION,
			'enabled'                  => $cfg['enabled'],
			'primarySource'            => $cfg['primarySource'],
			'sourceLocked'             => $cfg['sourceLocked'],
			'autoFallback'             => $cfg['autoFallback'],
			'requireSha256'            => $cfg['requireSha256'],
			'manifestUrl'              => $cfg['manifestUrl'],
			'githubRepo'               => $cfg['githubRepo'],
			'repoLocked'               => $cfg['repoLocked'],
			'githubTagPrefix'          => $cfg['githubTagPrefix'],
			'githubIncludePrereleases' => $cfg['githubIncludePrereleases'],
			'githubAssetPattern'       => $cfg['githubAssetPattern'],
			'updateSourceConstant'     => self::UPDATE_SOURCE_CONSTANT,
			'githubRepoConstant'       => self::GITHUB_REPO_CONSTANT,
			'hasGithubToken'           => '' !== $token_info['token'],
			'githubTokenSource'        => $token_info['source'],
			'githubTokenConstant'      => self::TOKEN_CONSTANT,
			'ok'                       => ! empty( $data['ok'] ),
			'sourceUsed'               => isset( $data['sourceUsed'] ) ? (string) $data['sourceUsed'] : '',
			'fallbackUsed'             => ! empty( $data['fallbackUsed'] ),
			'fallbackError'            => isset( $data['fallbackError'] ) ? (string) $data['fallbackError'] : '',
			'releaseTag'               => isset( $data['release_tag'] ) ? (string) $data['release_tag'] : '',
			'releaseUrl'               => isset( $data['release_url'] ) ? (string) $data['release_url'] : '',
			'remoteVersion'            => $remote_version,
			'updateAvailable'          => $update_available,
			'checkedAt'                => isset( $data['checked'] ) ? (string) $data['checked'] : '',
			'lastUpdated'              => isset( $data['last_updated'] ) ? (string) $data['last_updated'] : '',
			'sha256'                   => isset( $data['sha256'] ) ? (string) $data['sha256'] : '',
			'error'                    => isset( $data['error'] ) ? (string) $data['error'] : '',
			'autoUpdateOn'             => $auto_enabled,
			'pluginsPageUrl'           => admin_url( 'plugins.php' ),
		);
	}

	private function get_check_updates_url( bool $is_network = false ): string {
		$args = array( 'action' => $this->check_action );
		if ( $is_network && is_multisite() ) {
			$args['network'] = '1';
		}
		return wp_nonce_url( add_query_arg( $args, admin_url( 'admin-post.php' ) ), $this->check_action );
	}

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
			$custom['${slug}_check_updates'] = '<a href="' . esc_url( $this->get_check_updates_url( false ) ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>';
		}
		return array_merge( $custom, $links );
	}

	public function filter_network_plugin_action_links( $links ) {
		if ( ! is_array( $links ) ) {
			$links = array();
		}
		if ( ! current_user_can( 'update_plugins' ) ) {
			return $links;
		}
		return array_merge(
			array( '${slug}_check_updates' => '<a href="' . esc_url( $this->get_check_updates_url( true ) ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>' ),
			$links
		);
	}

	public function filter_plugin_row_meta( $links, $file ) {
		if ( ! is_array( $links ) ) {
			$links = array();
		}
		if ( $file !== $this->plugin_basename || ! current_user_can( 'update_plugins' ) ) {
			return $links;
		}
		$is_network = function_exists( 'is_network_admin' ) && is_network_admin();
		$links[]    = '<a href="' . esc_url( $this->get_check_updates_url( $is_network ) ) . '">' . esc_html__( 'Check for updates', '${slug}' ) . '</a>';
		return $links;
	}

	public function handle_manual_check_redirect(): void {
		if ( ! current_user_can( 'update_plugins' ) ) {
			wp_die( esc_html__( 'You do not have permission to check for plugin updates.', '${slug}' ), esc_html__( 'Permission Denied', '${slug}' ), array( 'response' => 403 ) );
		}
		check_admin_referer( $this->check_action );

		$is_network = is_multisite() && isset( $_GET['network'] ) && '1' === (string) $_GET['network'];

		delete_site_transient( $this->transient_key );
		delete_site_transient( 'update_plugins' );
		$payload = $this->build_status_payload( true );
		if ( function_exists( 'wp_update_plugins' ) ) {
			wp_update_plugins();
		}

		$configured = ! empty( $payload['enabled'] ) && ( '' !== (string) $payload['manifestUrl'] || '' !== (string) $payload['githubRepo'] );
		$notice     = array(
			'type'         => 'info',
			'status'       => 'up_to_date',
			'installed'    => (string) $payload['installedVersion'],
			'remote'       => (string) $payload['remoteVersion'],
			'sourceUsed'   => (string) $payload['sourceUsed'],
			'fallbackUsed' => ! empty( $payload['fallbackUsed'] ),
			'error'        => (string) $payload['error'],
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
		wp_safe_redirect( add_query_arg( '${slug}_checked', '1', $redirect_base ) );
		exit;
	}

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
		$source_label  = ( isset( $notice['sourceUsed'] ) && 'github' === $notice['sourceUsed'] ) ? 'GitHub Releases' : 'Google Drive';
		$fb_note       = ! empty( $notice['fallbackUsed'] ) ? ' (via automatic fallback)' : '';
		$updates_url   = admin_url( 'admin.php?page=${slug}-updates' );
		$can_configure = current_user_can( 'manage_options' ) && ! ( function_exists( 'is_network_admin' ) && is_network_admin() );
		$plugin_name   = '${safeName}';

		echo '<div class="notice notice-' . esc_attr( $type ) . ' is-dismissible"><p>';

		if ( 'update_available' === $status && '' !== $remote ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html( sprintf( 'Version %1$s is available via %2$s%3$s (installed: v%4$s). Use the Update Now link below to install it.', $remote, $source_label, $fb_note, $installed ) );
		} elseif ( 'up_to_date' === $status ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html( sprintf( 'You are running the latest version (v%1$s) — verified via %2$s%3$s.', $installed, $source_label, $fb_note ) );
		} elseif ( 'not_configured' === $status ) {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			echo esc_html__( 'Auto-updates are not configured yet. Connect Google Drive and/or a GitHub repository to enable update checks.', '${slug}' );
			if ( $can_configure ) {
				echo ' <a href="' . esc_url( $updates_url ) . '">' . esc_html__( 'Configure Updates', '${slug}' ) . '</a>';
			}
		} else {
			echo '<strong>' . esc_html( $plugin_name ) . ':</strong> ';
			$msg = '' !== $error ? $error : 'Unable to reach your configured update sources. Check Google Drive sharing or GitHub repository settings.';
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
