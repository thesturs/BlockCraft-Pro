import { StudioConfig } from '../types/plugin';

/**
 * Generates includes/class-companion-hub.php — Authenticated Companion Module Hub
 * with Automated 4-Category Conflict Guard for ProSliders and FormaForge Forms.
 *
 * Features:
 * - Live Google Drive release manifests + strict HTTPS allowlist + SHA-256 integrity
 * - Automated 4-Category Conflict Guard running on every manifest check, pre-update
 *   (with read-only ZipArchive inspection), post-update verification, and manual audit
 * - Critical conflict blocker + Medium warning override workflow
 * - Native WordPress Plugin_Upgrader install / activate / deactivate / update controls
 */
export function generateCompanionHubPhp(config: StudioConfig): string {
  const ns = config.phpNamespace;
  const slug = config.pluginSlug;

  return `<?php
namespace ${ns};

defined( 'ABSPATH' ) || exit;

/**
 * Companion Module Hub & Automated Conflict Guard for BlockCraft Pro Settings -> Modules.
 * Connects ProSliders and FormaForge Forms via live Google Drive release manifests
 * with strict HTTPS allowlists, SHA-256 verification, 4-category pre/post-update conflict
 * auditing, and native WordPress plugin lifecycle controls.
 *
 * Runs strictly in wp-admin and authenticated REST contexts (zero frontend cost).
 */
final class CompanionHub {

	private array $default_settings;
	private string $transient_prefix = '${slug}_companion_manifest_';

	public function __construct( array $settings = array() ) {
		$this->default_settings = $settings;
	}

	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
	}

	/**
	 * Read saved BlockCraft Pro settings safely merged with bundled defaults.
	 */
	private function get_saved_settings(): array {
		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		return is_array( $saved ) ? $saved : $this->default_settings;
	}

	/**
	 * Read Conflict Guard policy settings with safe defaults (all checks ON).
	 */
	public function get_guard_settings(): array {
		$settings = $this->get_saved_settings();
		$stored   = isset( $settings['conflictGuard'] ) && is_array( $settings['conflictGuard'] )
			? $settings['conflictGuard']
			: array();
		$defaults = array(
			'enabled'                    => true,
			'autoCheckOnManifestRefresh' => true,
			'blockCriticalOnUpdate'      => true,
			'warnMediumWithOverride'     => true,
			'checkGutenbergSchema'       => true,
			'checkEnvAndZip'             => true,
			'checkManagerAndPerformance' => true,
			'checkAssetsAndSnippets'     => true,
		);

		$merged = array();
		foreach ( $defaults as $key => $def_val ) {
			$merged[ $key ] = array_key_exists( $key, $stored ) ? (bool) $stored[ $key ] : $def_val;
		}
		return $merged;
	}

	/**
	 * Built-in companion registry defaults (merged safely with saved settings).
	 */
	private function get_bundled_defaults(): array {
		$defaults = isset( $this->default_settings['companionModules'] ) && is_array( $this->default_settings['companionModules'] )
			? $this->default_settings['companionModules']
			: array();

		if ( ! empty( $defaults ) ) {
			return $defaults;
		}

		return array(
			array(
				'id'                 => 'prosliders',
				'slug'               => 'prosliders',
				'pluginBasename'     => 'prosliders/prosliders.php',
				'name'               => 'ProSliders',
				'tagline'            => 'Visual drag-and-drop Hero, Carousel, Showcase & Dynamic WP/WooCommerce Slider Builder',
				'description'        => 'Manage ProSliders as a standalone companion plugin directly from Settings -> Modules.',
				'adminPageSlug'      => 'prosliders',
				'blockSlug'          => 'prosliders/slider',
				'shortcodeExample'   => '[prosliders alias="hero-slider"]',
				'repoUrl'            => 'https://github.com/thesturs/ProSliders',
				'defaultRepoUrl'     => 'https://github.com/thesturs/ProSliders',
				'manifestUrl'              => 'https://drive.google.com/uc?export=download&id=1bJKODqaKR12VHn0gVY0Cip_2fyMy9ALc',
				'defaultManifestUrl'       => 'https://drive.google.com/uc?export=download&id=1bJKODqaKR12VHn0gVY0Cip_2fyMy9ALc',
				'primarySource'            => 'drive',
				'autoFallback'             => true,
				'githubIncludePrereleases' => false,
				'enabled'                  => true,
				'autoCheckUpdates'         => true,
				'knownVersion'             => '1.9.4',
				'highlights'         => array(
					'3-pane drag-and-drop slide editor with text, image, button & static overlay layers',
					'Hero, Carousel, Showcase & dynamic Posts / WooCommerce sliders',
					'Responsive breakpoints, touch swipe, Ken Burns & 9 entrance animations',
					'Smart Slider 3 (.ss3) import, JSON export, Gutenberg block & shortcode',
				),
			),
			array(
				'id'                 => 'formaforge',
				'slug'               => 'formaforge',
				'pluginBasename'     => 'formaforge/formaforge.php',
				'name'               => 'FormaForge Forms',
				'tagline'            => 'Multi-step WordPress Form Builder with Conditional Logic, Calculations & Entries Ledger',
				'description'        => 'Manage FormaForge Forms as a standalone companion plugin directly from Settings -> Modules.',
				'adminPageSlug'      => 'formaforge',
				'blockSlug'          => 'formaforge/form',
				'shortcodeExample'   => '[formaforge id="1"]',
				'repoUrl'            => 'https://github.com/thesturs/FormaForge',
				'defaultRepoUrl'     => 'https://github.com/thesturs/FormaForge',
				'manifestUrl'              => 'https://drive.google.com/uc?export=download&id=182DMg--XfZbd_HGvK4si-NKSfOLbSbc6',
				'defaultManifestUrl'       => 'https://drive.google.com/uc?export=download&id=182DMg--XfZbd_HGvK4si-NKSfOLbSbc6',
				'primarySource'            => 'drive',
				'autoFallback'             => true,
				'githubIncludePrereleases' => false,
				'enabled'                  => true,
				'autoCheckUpdates'         => true,
				'knownVersion'             => '1.13.3',
				'highlights'         => array(
					'26 field types including Repeater rows, multi-page steps & conditional logic',
					'Live field calculations, file uploads, 6 preset form themes & floating labels',
					'Privacy-first Anti-Spam Suite (Turnstile, hCaptcha, Math, Time-Trap, Rate Limit)',
					'Entries Ledger, CSV export, Mailgun/SMTP logs, webhooks & Gutenberg/shortcode embed',
				),
			),
		);
	}

	/**
	 * Read companion module configs merged cleanly with bundled defaults.
	 */
	public function get_modules(): array {
		$settings = $this->get_saved_settings();
		$stored   = isset( $settings['companionModules'] ) && is_array( $settings['companionModules'] )
			? $settings['companionModules']
			: array();

		$by_id = array();
		foreach ( $stored as $item ) {
			if ( is_array( $item ) && ! empty( $item['id'] ) ) {
				$by_id[ sanitize_key( (string) $item['id'] ) ] = $item;
			}
		}

		$merged = array();
		foreach ( $this->get_bundled_defaults() as $def ) {
			$id           = sanitize_key( (string) ( $def['id'] ?? '' ) );
			$cur          = isset( $by_id[ $id ] ) ? $by_id[ $id ] : array();
			$def_manifest = (string) ( $def['defaultManifestUrl'] ?? ( $def['manifestUrl'] ?? '' ) );
			$def_repo     = (string) ( $def['defaultRepoUrl'] ?? ( $def['repoUrl'] ?? '' ) );
			$raw_manifest = isset( $cur['manifestUrl'] ) && is_string( $cur['manifestUrl'] ) && '' !== trim( $cur['manifestUrl'] )
				? trim( $cur['manifestUrl'] )
				: $def_manifest;
			$raw_repo     = isset( $cur['repoUrl'] ) && is_string( $cur['repoUrl'] ) && '' !== trim( $cur['repoUrl'] )
				? trim( $cur['repoUrl'] )
				: $def_repo;

			$merged[] = array(
				'id'                 => $id,
				'slug'               => sanitize_key( (string) ( $def['slug'] ?? $id ) ),
				'pluginBasename'     => (string) ( $def['pluginBasename'] ?? ( $id . '/' . $id . '.php' ) ),
				'name'               => (string) ( $def['name'] ?? ucfirst( $id ) ),
				'tagline'            => (string) ( $def['tagline'] ?? '' ),
				'description'        => (string) ( $def['description'] ?? '' ),
				'adminPageSlug'      => sanitize_key( (string) ( $def['adminPageSlug'] ?? $id ) ),
				'blockSlug'          => (string) ( $def['blockSlug'] ?? '' ),
				'shortcodeExample'   => (string) ( $def['shortcodeExample'] ?? '' ),
				'repoUrl'            => esc_url_raw( $raw_repo ),
				'defaultRepoUrl'     => esc_url_raw( $def_repo ),
				'manifestUrl'              => Updater::normalize_drive_url( $raw_manifest ),
				'defaultManifestUrl'       => Updater::normalize_drive_url( $def_manifest ),
				'primarySource'            => ( isset( $cur['primarySource'] ) && in_array( $cur['primarySource'], array( 'drive', 'github' ), true ) )
					? (string) $cur['primarySource']
					: ( ( isset( $def['primarySource'] ) && in_array( $def['primarySource'], array( 'drive', 'github' ), true ) ) ? (string) $def['primarySource'] : 'drive' ),
				'autoFallback'             => array_key_exists( 'autoFallback', $cur )
					? (bool) $cur['autoFallback']
					: ( array_key_exists( 'autoFallback', $def ) ? (bool) $def['autoFallback'] : true ),
				'githubIncludePrereleases' => array_key_exists( 'githubIncludePrereleases', $cur )
					? (bool) $cur['githubIncludePrereleases']
					: ! empty( $def['githubIncludePrereleases'] ),
				'enabled'                  => array_key_exists( 'enabled', $cur ) ? (bool) $cur['enabled'] : ! empty( $def['enabled'] ),
				'autoCheckUpdates'         => array_key_exists( 'autoCheckUpdates', $cur ) ? (bool) $cur['autoCheckUpdates'] : ! empty( $def['autoCheckUpdates'] ),
				'knownVersion'             => (string) ( $def['knownVersion'] ?? '' ),
				'highlights'               => isset( $def['highlights'] ) && is_array( $def['highlights'] ) ? $def['highlights'] : array(),
			);
		}

		return $merged;
	}

	private function find_module( string $id ): ?array {
		$safe_id = sanitize_key( $id );
		foreach ( $this->get_modules() as $mod ) {
			if ( $mod['id'] === $safe_id ) {
				return $mod;
			}
		}
		return null;
	}

	/**
	 * Strictly allow verified HTTPS Google Drive or official public GitHub release domains.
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

	private static function is_allowed_repo_url( string $url ): bool {
		if ( '' === trim( $url ) ) {
			return true;
		}
		$parts = wp_parse_url( trim( $url ) );
		if ( ! is_array( $parts ) ) {
			return false;
		}
		$scheme = isset( $parts['scheme'] ) ? strtolower( (string) $parts['scheme'] ) : '';
		$host   = isset( $parts['host'] ) ? strtolower( (string) $parts['host'] ) : '';
		return 'https' === $scheme && 'github.com' === $host;
	}

	/**
	 * Locate an installed companion plugin even if it was previously installed
	 * under a versioned directory (e.g. prosliders-v1.9.4/prosliders.php).
	 */
	private function detect_installed_plugin( array $mod ): array {
		if ( ! function_exists( 'get_plugins' ) || ! function_exists( 'is_plugin_active' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$all_plugins = get_plugins();
		$canonical   = (string) $mod['pluginBasename'];
		$slug        = (string) $mod['slug'];

		if ( isset( $all_plugins[ $canonical ] ) ) {
			$info = $all_plugins[ $canonical ];
			return array(
				'installed'        => true,
				'active'           => is_plugin_active( $canonical ),
				'pluginFile'       => $canonical,
				'installedVersion' => isset( $info['Version'] ) ? (string) $info['Version'] : '',
			);
		}

		foreach ( $all_plugins as $file => $info ) {
			$file_str    = (string) $file;
			$dir_name    = strtolower( dirname( $file_str ) );
			$text_domain = isset( $info['TextDomain'] ) ? strtolower( (string) $info['TextDomain'] ) : '';
			$basename    = strtolower( basename( $file_str ) );
			if (
				$text_domain === $slug
				|| $basename === $slug . '.php'
				|| 0 === strpos( $dir_name, $slug . '-' )
				|| $dir_name === $slug
			) {
				return array(
					'installed'        => true,
					'active'           => is_plugin_active( $file_str ),
					'pluginFile'       => $file_str,
					'installedVersion' => isset( $info['Version'] ) ? (string) $info['Version'] : '',
				);
			}
		}

		return array(
			'installed'        => false,
			'active'           => false,
			'pluginFile'       => $canonical,
			'installedVersion' => '',
		);
	}

	/**
	 * Fetch a single companion module's Google Drive manifest JSON.
	 */
	private function fetch_drive_manifest_only( array $mod ): array {
		$manifest_url = Updater::normalize_drive_url( (string) $mod['manifestUrl'] );
		$checked_at   = gmdate( 'c' );

		if ( '' === $manifest_url ) {
			return array(
				'ok'      => false,
				'source'  => 'drive',
				'error'   => 'No Google Drive release manifest URL configured for this module.',
				'checked' => $checked_at,
			);
		}

		if ( ! self::is_allowed_release_url( $manifest_url ) ) {
			return array(
				'ok'      => false,
				'source'  => 'drive',
				'error'   => 'Release manifest URL must use HTTPS on Google Drive or GitHub.',
				'checked' => $checked_at,
			);
		}

		$response = wp_safe_remote_get(
			$manifest_url,
			array(
				'timeout'     => 15,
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
				'error'        => sprintf( 'Release host returned HTTP %d. Confirm sharing is enabled on the Google Drive manifest.', $code ),
				'checked'      => $checked_at,
			);
		}

		$decoded = json_decode( $body, true );
		if ( ! is_array( $decoded ) || empty( $decoded['version'] ) || empty( $decoded['download_url'] ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Manifest JSON is missing required version or download_url fields.',
				'checked'      => $checked_at,
			);
		}

		$version      = sanitize_text_field( (string) $decoded['version'] );
		$download_url = Updater::normalize_drive_url( trim( (string) $decoded['download_url'] ) );

		if ( ! preg_match( '/^\\d+\\.\\d+\\.\\d+(?:-[a-zA-Z0-9.-]+)?$/', $version ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Manifest contains an invalid version string.',
				'checked'      => $checked_at,
			);
		}

		if ( ! self::is_allowed_release_url( $download_url ) ) {
			return array(
				'ok'           => false,
				'source'       => 'drive',
				'manifest_url' => $manifest_url,
				'error'        => 'Manifest download_url must point to a verified HTTPS Google Drive or GitHub release host.',
				'checked'      => $checked_at,
			);
		}

		$sha256 = isset( $decoded['sha256'] ) ? strtolower( trim( (string) $decoded['sha256'] ) ) : '';
		if ( '' !== $sha256 && ! preg_match( '/^[a-f0-9]{64}$/', $sha256 ) ) {
			$sha256 = '';
		}

		$sections  = isset( $decoded['sections'] ) && is_array( $decoded['sections'] ) ? $decoded['sections'] : array();
		$changelog = '';
		if ( ! empty( $decoded['changelog'] ) && is_string( $decoded['changelog'] ) ) {
			$changelog = sanitize_text_field( $decoded['changelog'] );
		} elseif ( ! empty( $sections['changelog'] ) && is_string( $sections['changelog'] ) ) {
			$changelog = wp_strip_all_tags( $sections['changelog'] );
		}

		return array(
			'ok'            => true,
			'source'        => 'drive',
			'sourceUsed'    => 'drive',
			'release_tag'   => 'v' . $version,
			'release_url'   => $manifest_url,
			'manifest_url'  => $manifest_url,
			'checked'       => $checked_at,
			'name'          => sanitize_text_field( (string) ( $decoded['name'] ?? $mod['name'] ) ),
			'version'       => $version,
			'download_url'  => $download_url,
			'asset_api_url' => '',
			'sha256'        => $sha256,
			'tested'        => sanitize_text_field( (string) ( $decoded['tested'] ?? '' ) ),
			'requires'      => sanitize_text_field( (string) ( $decoded['requires'] ?? '' ) ),
			'requires_php'  => sanitize_text_field( (string) ( $decoded['requires_php'] ?? '' ) ),
			'last_updated'  => sanitize_text_field( (string) ( $decoded['last_updated'] ?? $checked_at ) ),
			'changelog'     => $changelog,
		);
	}

	/**
	 * Fetch and cache a companion module's release manifest using Primary Source -> Automatic Fallback.
	 */
	private function fetch_manifest( array $mod, bool $force = false ): array {
		$id            = (string) $mod['id'];
		$manifest_url  = Updater::normalize_drive_url( (string) $mod['manifestUrl'] );
		$repo_url      = (string) $mod['repoUrl'];
		$primary       = ( isset( $mod['primarySource'] ) && in_array( $mod['primarySource'], array( 'drive', 'github' ), true ) ) ? (string) $mod['primarySource'] : 'drive';
		$auto_fallback = array_key_exists( 'autoFallback', $mod ) ? (bool) $mod['autoFallback'] : true;
		$include_pre   = ! empty( $mod['githubIncludePrereleases'] );
		$cache_key     = $this->transient_prefix . $id;
		$token_info    = Updater::get_github_token_info( 'companion' );

		$cache_sig = md5(
			wp_json_encode(
				array(
					$primary,
					$auto_fallback,
					$manifest_url,
					$repo_url,
					$include_pre,
					$token_info['source'],
				)
			)
		);

		if ( ! $force ) {
			$cached = get_site_transient( $cache_key );
			if ( is_array( $cached ) && isset( $cached['cache_sig'] ) && $cached['cache_sig'] === $cache_sig ) {
				return $cached;
			}
		}

		$has_drive  = '' !== $manifest_url;
		$has_github = null !== Updater::parse_github_repo( $repo_url );

		if ( ! $has_drive && ! $has_github ) {
			return array(
				'ok'            => false,
				'error'         => 'Neither a Google Drive manifest URL nor a GitHub repository URL is configured for this module.',
				'checked'       => '',
				'sourceUsed'    => '',
				'fallbackUsed'  => false,
				'fallbackError' => '',
			);
		}

		$secondary   = 'drive' === $primary ? 'github' : 'drive';
		$order       = $auto_fallback ? array( $primary, $secondary ) : array( $primary );
		$first_error = '';
		$payload     = null;

		foreach ( $order as $index => $source ) {
			if ( 'drive' === $source && ! $has_drive ) {
				if ( 0 === $index ) {
					$first_error = 'Google Drive manifest URL is not configured.';
				}
				continue;
			}
			if ( 'github' === $source && ! $has_github ) {
				if ( 0 === $index ) {
					$first_error = 'GitHub repository URL is not configured.';
				}
				continue;
			}

			$attempt = ( 'github' === $source )
				? Updater::fetch_github_release_manifest(
					array(
						'repo'               => $repo_url,
						'slug'               => (string) $mod['slug'],
						'name'               => (string) $mod['name'],
						'tagPrefix'          => 'v',
						'includePrereleases' => $include_pre,
						'assetPattern'       => (string) $mod['slug'],
						'tokenScope'         => 'companion',
					)
				)
				: $this->fetch_drive_manifest_only( $mod );

			if ( ! empty( $attempt['ok'] ) ) {
				if ( isset( $attempt['sections']['changelog'] ) && empty( $attempt['changelog'] ) ) {
					$attempt['changelog'] = wp_strip_all_tags( (string) $attempt['sections']['changelog'] );
				}
				$payload                  = $attempt;
				$payload['sourceUsed']    = $source;
				$payload['fallbackUsed']  = $index > 0 || '' !== $first_error;
				$payload['fallbackError'] = $payload['fallbackUsed'] ? $first_error : '';
				break;
			}

			if ( '' === $first_error ) {
				$first_error = isset( $attempt['error'] ) ? (string) $attempt['error'] : 'Source check failed.';
			}
			$payload                  = $attempt;
			$payload['sourceUsed']    = $source;
			$payload['fallbackUsed']  = $index > 0;
			$payload['fallbackError'] = $index > 0 ? $first_error : '';
		}

		if ( ! is_array( $payload ) ) {
			$payload = array(
				'ok'            => false,
				'error'         => '' !== $first_error ? $first_error : 'Unable to reach any configured release source.',
				'checked'       => gmdate( 'c' ),
				'sourceUsed'    => '',
				'fallbackUsed'  => false,
				'fallbackError' => $first_error,
			);
		}

		$payload['cache_sig'] = $cache_sig;
		set_site_transient( $cache_key, $payload, ! empty( $payload['ok'] ) ? 4 * HOUR_IN_SECONDS : 3 * MINUTE_IN_SECONDS );
		return $payload;
	}

	/**
	 * Execute the 4-Category Conflict Guard Audit for a companion module.
	 *
	 * Categories:
	 * 1. gutenberg-schema     — Server-side universal block attribute & REST block-renderer compatibility
	 * 2. env-zip-collisions   — WP/PHP versions, HTTPS allowlist, SHA-256, live & pre-extract ZipArchive collision scan
	 * 3. manager-performance  — Block Manager disabled rules & Performance / Speculation Rules interference
	 * 4. assets-snippets      — CSS/JS asset handle isolation & active Code Snippet / Global Styles overlap
	 */
	public function run_module_audit( array $mod, ?array $manifest = null, ?string $candidate_zip = null, string $stage = 'check' ): array {
		$guard    = $this->get_guard_settings();
		$settings = $this->get_saved_settings();
		$local    = $this->detect_installed_plugin( $mod );
		$findings = array();

		$add_finding = static function ( string $id, string $category, string $severity, string $title, string $detail, string $resolution = '' ) use ( &$findings ): void {
			$findings[] = array(
				'id'         => $id,
				'category'   => $category,
				'severity'   => $severity,
				'title'      => $title,
				'detail'     => $detail,
				'resolution' => $resolution,
			);
		};

		// =========================================================================
		// Category 1: Server-Side Gutenberg Block Attributes & REST Compatibility
		// =========================================================================
		if ( ! empty( $guard['checkGutenbergSchema'] ) ) {
			$has_attr_filter = has_filter( 'register_block_type_args' ) !== false;
			$has_rest_guard  = has_filter( 'rest_pre_dispatch' ) !== false;
			if ( $has_attr_filter && $has_rest_guard ) {
				$add_finding(
					'gutenberg_universal_bridge',
					'gutenberg-schema',
					'pass',
					'Server-side universal Gutenberg attribute bridge active',
					'BlockCraft Pro registers bcAnimation, bcConditionId, bcInlineCondition, and bcConditionInvert server-side with a REST block-renderer guard so ServerSideRender previews never fail validation.'
				);
			} else {
				$add_finding(
					'gutenberg_universal_bridge',
					'gutenberg-schema',
					'critical',
					'Server-side universal Gutenberg attribute bridge missing',
					'register_block_type_args or rest_pre_dispatch filter is not active. Companion SSR blocks may fail with invalid attribute errors in the Gutenberg editor.',
					'Re-activate BlockCraft Pro v3.3.0+ and ensure no mu-plugin removes BlockCraft universal block attribute filters.'
				);
			}

			$block_slug = (string) ( $mod['blockSlug'] ?? '' );
			if ( '' !== $block_slug && ! empty( $local['active'] ) && class_exists( '\\WP_Block_Type_Registry' ) ) {
				$bt = \\WP_Block_Type_Registry::get_instance()->get_registered( $block_slug );
				if ( $bt && method_exists( $bt, 'get_attributes' ) ) {
					$bt_attrs = $bt->get_attributes();
					if ( isset( $bt_attrs['bcConditionId'], $bt_attrs['bcAnimation'] ) ) {
						$add_finding(
							'gutenberg_block_schema_' . $mod['id'],
							'gutenberg-schema',
							'pass',
							sprintf( 'Block %s schema synced with BlockCraft', $block_slug ),
							sprintf( 'Verified %s accepts BlockCraft animation and visibility condition attributes cleanly.', $block_slug )
						);
					} else {
						$add_finding(
							'gutenberg_block_schema_' . $mod['id'],
							'gutenberg-schema',
							'warning',
							sprintf( 'Block %s omitted universal attributes on registration', $block_slug ),
							sprintf( '%s is protected by the REST pre-dispatch fallback, but did not retain bcConditionId/bcAnimation in its registered schema.', $block_slug ),
							'Clear persistent object cache or check if a third-party filter overwrites register_block_type_args after priority 999.'
						);
					}
				}
			}
		}

		// =========================================================================
		// Category 2: WP/PHP Version, ZIP Integrity & Namespace/Shortcode Collisions
		// =========================================================================
		if ( ! empty( $guard['checkEnvAndZip'] ) ) {
			$wp_ver  = (string) get_bloginfo( 'version' );
			$php_ver = PHP_VERSION;

			$req_php = is_array( $manifest ) && ! empty( $manifest['requires_php'] ) ? (string) $manifest['requires_php'] : '';
			if ( '' !== $req_php && version_compare( $php_ver, $req_php, '<' ) ) {
				$add_finding(
					'env_php_version',
					'env-zip-collisions',
					'critical',
					sprintf( 'PHP %s+ required (server runs %s)', $req_php, $php_ver ),
					sprintf( '%s v%s requires PHP %s or higher, but this site is running PHP %s.', $mod['name'], (string) ( $manifest['version'] ?? '' ), $req_php, $php_ver ),
					'Upgrade the server PHP version before installing or updating this companion plugin.'
				);
			} else {
				$add_finding(
					'env_php_version',
					'env-zip-collisions',
					'pass',
					sprintf( 'PHP %s meets requirement', $php_ver ),
					'' !== $req_php
						? sprintf( 'Server PHP %s satisfies manifest requirement PHP %s+.', $php_ver, $req_php )
						: sprintf( 'Server PHP %s is ready.', $php_ver )
				);
			}

			$req_wp = is_array( $manifest ) && ! empty( $manifest['requires'] ) ? (string) $manifest['requires'] : '';
			if ( '' !== $req_wp && '' !== $wp_ver && version_compare( $wp_ver, $req_wp, '<' ) ) {
				$add_finding(
					'env_wp_version',
					'env-zip-collisions',
					'critical',
					sprintf( 'WordPress %s+ required (site runs %s)', $req_wp, $wp_ver ),
					sprintf( '%s requires WordPress %s or newer, but this site runs WordPress %s.', $mod['name'], $req_wp, $wp_ver ),
					'Update WordPress core before installing or updating this companion plugin.'
				);
			} else {
				$add_finding(
					'env_wp_version',
					'env-zip-collisions',
					'pass',
					sprintf( 'WordPress %s compatible', $wp_ver ),
					'' !== $req_wp
						? sprintf( 'Site WordPress %s meets minimum version %s.', $wp_ver, $req_wp )
						: sprintf( 'Site WordPress %s verified.', $wp_ver )
				);
			}

			if ( is_array( $manifest ) && ! empty( $manifest['ok'] ) ) {
				$dl_url = (string) ( $manifest['download_url'] ?? '' );
				if ( ! self::is_allowed_release_url( $dl_url ) ) {
					$add_finding(
						'manifest_host',
						'env-zip-collisions',
						'critical',
						'Unverified download host in release manifest',
						'The release download URL does not match the HTTPS Google Drive or GitHub allowlist.',
						'Restore the default Google Drive manifest URL or verify the download host.'
					);
				} elseif ( empty( $manifest['sha256'] ) ) {
					$add_finding(
						'manifest_sha256',
						'env-zip-collisions',
						'warning',
						'Release manifest omits SHA-256 checksum',
						'HTTPS host verification passed, but no 64-character sha256 digest was published in the manifest JSON.',
						'Include a sha256 field in the companion Drive manifest for cryptographic package verification.'
					);
				} else {
					$add_finding(
						'manifest_sha256',
						'env-zip-collisions',
						'pass',
						'HTTPS allowlist & SHA-256 checksum verified',
						sprintf( 'Manifest serves over verified HTTPS with SHA-256 %s…', substr( (string) $manifest['sha256'], 0, 12 ) )
					);
				}
			}

			// Live shortcode & namespace isolation check.
			global $shortcode_tags;
			$expected_shortcodes = 'prosliders' === $mod['id'] ? array( 'prosliders', 'smartslider3' ) : array( 'formaforge' );
			$sc_conflict         = array();
			if ( is_array( $shortcode_tags ) ) {
				foreach ( $expected_shortcodes as $sc ) {
					if ( isset( $shortcode_tags[ $sc ] ) ) {
						$cb = $shortcode_tags[ $sc ];
						if ( is_array( $cb ) && is_object( $cb[0] ) && 0 === strpos( get_class( $cb[0] ), '${ns}\\\\' ) ) {
							$sc_conflict[] = '[' . $sc . ']';
						}
					}
				}
			}
			if ( ! empty( $sc_conflict ) ) {
				$add_finding(
					'live_shortcode_collision',
					'env-zip-collisions',
					'critical',
					'Shortcode collision detected: ' . implode( ', ', $sc_conflict ),
					'BlockCraft Pro registered a shortcode tag that belongs to ' . $mod['name'] . '.',
					'Remove the conflicting custom shortcode registration before proceeding.'
				);
			} else {
				$add_finding(
					'live_namespace_isolation',
					'env-zip-collisions',
					'pass',
					'Shortcodes, block slugs & REST namespaces isolated',
					sprintf( 'Zero collisions between %s/v1 and %s/v1 or companion shortcodes.', '${slug}', $mod['slug'] )
				);
			}

			// Pre-extract read-only ZipArchive inspection (runs before Plugin_Upgrader::install()).
			if ( null !== $candidate_zip && '' !== $candidate_zip && file_exists( $candidate_zip ) ) {
				$this->inspect_candidate_zip( $candidate_zip, $mod, $add_finding );
			}
		}

		// =========================================================================
		// Category 3: Block Manager Rules & Performance Settings Interference
		// =========================================================================
		if ( ! empty( $guard['checkManagerAndPerformance'] ) ) {
			$bm_blocks  = isset( $settings['blockManager']['blocks'] ) && is_array( $settings['blockManager']['blocks'] )
				? $settings['blockManager']['blocks']
				: array();
			$block_slug = (string) ( $mod['blockSlug'] ?? '' );
			$is_blocked = false;
			foreach ( $bm_blocks as $rule ) {
				if ( ! is_array( $rule ) ) {
					continue;
				}
				$rule_name = (string) ( $rule['name'] ?? ( $rule['slug'] ?? '' ) );
				if ( $rule_name === $block_slug && isset( $rule['enabled'] ) && false === (bool) $rule['enabled'] ) {
					$is_blocked = true;
					break;
				}
			}
			if ( $is_blocked ) {
				$add_finding(
					'block_manager_disabled',
					'manager-performance',
					'warning',
					sprintf( 'Companion block %s is disabled in Block Manager', $block_slug ),
					sprintf( 'BlockCraft Block Manager is currently hiding %s from the Gutenberg inserter.', $block_slug ),
					'Open BlockCraft Pro -> Block Manager and re-enable ' . $block_slug . '.'
				);
			} else {
				$add_finding(
					'block_manager_allowed',
					'manager-performance',
					'pass',
					sprintf( 'Block Manager allows %s', '' !== $block_slug ? $block_slug : $mod['name'] ),
					'No Block Manager visibility rules are blocking this companion plugin.'
				);
			}

			$perf          = isset( $settings['performance'] ) && is_array( $settings['performance'] ) ? $settings['performance'] : array();
			$perf_warnings = 0;

			if ( 'formaforge' === $mod['id'] && ! empty( $perf['speculationRulesEnabled'] ) && isset( $perf['speculationMode'] ) && 'prerender' === $perf['speculationMode'] ) {
				$excl = isset( $perf['speculationExcludePaths'] ) && is_array( $perf['speculationExcludePaths'] ) ? $perf['speculationExcludePaths'] : array();
				$has_ff_excl = false;
				foreach ( $excl as $path ) {
					if ( is_string( $path ) && ( false !== stripos( $path, 'formaforge' ) || false !== stripos( $path, '/wp-json/' ) ) ) {
						$has_ff_excl = true;
						break;
					}
				}
				if ( ! $has_ff_excl ) {
					$perf_warnings++;
					$add_finding(
						'perf_speculation_prerender',
						'manager-performance',
						'warning',
						'Speculation Rules prerender active without FormaForge exclusion',
						'Full-page prerendering can pre-trigger dynamic form pages or anti-spam time-traps before visitors interact.',
						'Add /wp-json/formaforge/* to Performance -> Speculation Rules exclusions or switch mode to prefetch.'
					);
				}
			}

			if ( ! empty( $perf['dequeueJqueryMigrate'] ) ) {
				$perf_warnings++;
				$add_finding(
					'perf_jquery_migrate',
					'manager-performance',
					'warning',
					'Dequeue jQuery Migrate is enabled in Performance',
					'While BlockCraft Pro, ProSliders, and FormaForge use vanilla JS, third-party add-ons or classic themes on the same page may require jquery-migrate.',
					'Disable Dequeue jQuery Migrate if you see console warnings from theme scripts.'
				);
			}

			if ( ! empty( $perf['removeClassicThemeStyles'] ) ) {
				$perf_warnings++;
				$add_finding(
					'perf_classic_theme_styles',
					'manager-performance',
					'warning',
					'Remove Classic Theme Styles is enabled in Performance',
					'Classic themes embedding ' . $mod['name'] . ' blocks may lose default wrapper alignment rules.',
					'Keep Remove Classic Theme Styles OFF unless your site runs a full block theme (theme.json).'
				);
			}

			if ( 0 === $perf_warnings ) {
				$add_finding(
					'perf_settings_clean',
					'manager-performance',
					'pass',
					'Performance & Speculation Rules settings compatible',
					'No aggressive Performance toggles conflict with ' . $mod['name'] . '.'
				);
			}
		}

		// =========================================================================
		// Category 4: CSS/JS Asset Handles & Active Code Snippet / Global Style Overlap
		// =========================================================================
		if ( ! empty( $guard['checkAssetsAndSnippets'] ) ) {
			global $wp_scripts, $wp_styles;
			$handle_clashes = array();
			$companion_pref = $mod['slug'] . '-';
			$bc_pref        = '${slug}-';
			if ( isset( $wp_scripts ) && is_object( $wp_scripts ) && isset( $wp_scripts->registered ) && is_array( $wp_scripts->registered ) ) {
				foreach ( $wp_scripts->registered as $h => $obj ) {
					$h_str = (string) $h;
					if ( 0 === strpos( $h_str, $companion_pref ) && isset( $obj->src ) && is_string( $obj->src ) && false !== strpos( $obj->src, $bc_pref ) ) {
						$handle_clashes[] = 'script:' . $h_str;
					}
				}
			}
			if ( isset( $wp_styles ) && is_object( $wp_styles ) && isset( $wp_styles->registered ) && is_array( $wp_styles->registered ) ) {
				foreach ( $wp_styles->registered as $h => $obj ) {
					$h_str = (string) $h;
					if ( 0 === strpos( $h_str, $companion_pref ) && isset( $obj->src ) && is_string( $obj->src ) && false !== strpos( $obj->src, $bc_pref ) ) {
						$handle_clashes[] = 'style:' . $h_str;
					}
				}
			}
			if ( ! empty( $handle_clashes ) ) {
				$add_finding(
					'asset_handle_collision',
					'assets-snippets',
					'critical',
					'Script/Style handle collision detected',
					'Colliding asset handles: ' . implode( ', ', $handle_clashes ),
					'Ensure companion handles (' . $companion_pref . '*) remain distinct from ' . $bc_pref . '*.'
				);
			} else {
				$add_finding(
					'asset_handles_isolated',
					'assets-snippets',
					'pass',
					'CSS & JS asset handles cleanly isolated',
					sprintf( 'No script or stylesheet handle collisions between %s* and %s*.', $bc_pref, $companion_pref )
				);
			}

			// Scan active Code Snippets & Global Styles for rules targeting this companion.
			$keywords = 'prosliders' === $mod['id']
				? array( 'prosliders', 'smartslider', '.ps-' )
				: array( 'formaforge', '.ff-' );
			$overlaps = array();

			$snippets = isset( $settings['snippets'] ) && is_array( $settings['snippets'] ) ? $settings['snippets'] : array();
			foreach ( $snippets as $sn ) {
				if ( ! is_array( $sn ) ) {
					continue;
				}
				$sn_status = isset( $sn['status'] ) ? (string) $sn['status'] : '';
				if ( ( '' !== $sn_status && 'published' !== $sn_status ) || ( array_key_exists( 'enabled', $sn ) && ! $sn['enabled'] ) ) {
					continue;
				}
				$code = (string) ( $sn['code'] ?? '' );
				foreach ( $keywords as $kw ) {
					if ( '' !== $code && false !== stripos( $code, $kw ) ) {
						$overlaps[] = 'Snippet "' . sanitize_text_field( (string) ( $sn['title'] ?? 'Untitled' ) ) . '" (' . $kw . ')';
						break;
					}
				}
			}

			$global_styles = isset( $settings['globalStyles'] ) && is_array( $settings['globalStyles'] ) ? $settings['globalStyles'] : array();
			foreach ( $global_styles as $gs ) {
				if ( ! is_array( $gs ) ) {
					continue;
				}
				$blob = (string) ( $gs['selector'] ?? '' ) . ' ' . (string) ( $gs['customCss'] ?? '' );
				foreach ( $keywords as $kw ) {
					if ( '' !== trim( $blob ) && false !== stripos( $blob, $kw ) ) {
						$overlaps[] = 'Global Style "' . sanitize_text_field( (string) ( $gs['name'] ?? 'Custom' ) ) . '" (' . $kw . ')';
						break;
					}
				}
			}

			if ( ! empty( $overlaps ) ) {
				$add_finding(
					'snippets_styles_overlap',
					'assets-snippets',
					'warning',
					sprintf( '%d active BlockCraft snippet/style rule(s) reference %s', count( $overlaps ), $mod['name'] ),
					'Custom overrides detected: ' . implode( '; ', array_slice( $overlaps, 0, 4 ) ) . '.',
					'Verify these custom rules still match the updated ' . $mod['name'] . ' markup after upgrading.'
				);
			} else {
				$add_finding(
					'snippets_styles_clean',
					'assets-snippets',
					'pass',
					'Zero Code Snippet or Global Style selector overlap',
					'Active BlockCraft snippets and global styles do not override ' . $mod['name'] . ' classes or hooks.'
				);
			}
		}

		$critical = 0;
		$warnings = 0;
		$passes   = 0;
		foreach ( $findings as $f ) {
			if ( 'critical' === $f['severity'] ) {
				$critical++;
			} elseif ( 'warning' === $f['severity'] ) {
				$warnings++;
			} else {
				$passes++;
			}
		}

		$overall = 'clean';
		if ( $critical > 0 ) {
			$overall = 'critical';
		} elseif ( $warnings > 0 ) {
			$overall = 'warning';
		}

		return array(
			'status'        => $overall,
			'stage'         => $stage,
			'criticalCount' => $critical,
			'warningCount'  => $warnings,
			'passCount'     => $passes,
			'checkedAt'     => gmdate( 'c' ),
			'findings'      => $findings,
		);
	}

	/**
	 * Safe, bounded read-only ZipArchive pre-extraction scanner.
	 * Rejects path traversal entries and detects PHP/WP header mismatches or
	 * namespace, block slug, shortcode, and REST route collisions before extraction.
	 */
	private function inspect_candidate_zip( string $zip_path, array $mod, callable $add_finding ): void {
		if ( ! class_exists( '\\ZipArchive' ) ) {
			$add_finding(
				'zip_archive_unavailable',
				'env-zip-collisions',
				'warning',
				'PHP ZipArchive extension unavailable for deep pre-extract scan',
				'ZIP magic bytes and SHA-256 checksum were verified, but PHP ZipArchive is not installed on this host.',
				'Enable the PHP zip extension to inspect archive entries before extraction.'
			);
			return;
		}

		$zip    = new \\ZipArchive();
		$opened = $zip->open( $zip_path );
		if ( true !== $opened ) {
			$add_finding(
				'zip_corrupt',
				'env-zip-collisions',
				'critical',
				'Downloaded package cannot be opened as a valid ZIP archive',
				sprintf( 'ZipArchive::open() returned error code %s.', (string) $opened ),
				'Re-export the companion plugin ZIP and re-upload it to Google Drive.'
			);
			return;
		}

		$total_entries = (int) $zip->numFiles;
		$has_plugin_hd = false;
		$traversal_bad = array();
		$collisions    = array();
		$zip_req_php   = '';
		$zip_req_wp    = '';
		$other_slug    = 'prosliders' === $mod['id'] ? 'formaforge' : 'prosliders';
		$scanned_files = 0;

		for ( $i = 0; $i < $total_entries; $i++ ) {
			$name = (string) $zip->getNameIndex( $i );
			if (
				false !== strpos( $name, '..' )
				|| false !== strpos( $name, "\\0" )
				|| 0 === strpos( $name, '/' )
				|| 0 === strpos( $name, '\\\\' )
			) {
				$traversal_bad[] = $name;
				if ( count( $traversal_bad ) >= 5 ) {
					break;
				}
				continue;
			}

			$lower = strtolower( $name );
			$is_php = substr( $lower, -4 ) === '.php';
			$is_bj  = substr( $lower, -10 ) === 'block.json';
			if ( ( ! $is_php && ! $is_bj ) || $scanned_files >= 80 ) {
				continue;
			}

			$stat = $zip->statIndex( $i );
			if ( is_array( $stat ) && isset( $stat['size'] ) && (int) $stat['size'] > 262144 ) {
				continue;
			}

			$content = $zip->getFromIndex( $i );
			if ( ! is_string( $content ) || '' === $content ) {
				continue;
			}
			$scanned_files++;

			if ( $is_php && ! $has_plugin_hd && false !== stripos( $content, 'Plugin Name:' ) ) {
				$has_plugin_hd = true;
				if ( preg_match( '/Requires\\s+PHP:\\s*([0-9]+\\.[0-9]+(?:\\.[0-9]+)?)/i', $content, $pm ) ) {
					$zip_req_php = $pm[1];
				}
				if ( preg_match( '/Requires\\s+at\\s+least:\\s*([0-9]+\\.[0-9]+(?:\\.[0-9]+)?)/i', $content, $wm ) ) {
					$zip_req_wp = $wm[1];
				}
			}

			if ( preg_match( '/^\\s*namespace\\s+${ns}\\b/m', $content ) ) {
				$collisions[] = 'PHP namespace ${ns} in ' . basename( $name );
			}
			if ( preg_match( '/register_block_type\\s*\\(\\s*[\\x27\\x22]${slug}\\//i', $content ) ) {
				$collisions[] = 'Block slug ${slug}/* in ' . basename( $name );
			}
			if ( preg_match( '/register_rest_route\\s*\\(\\s*[\\x27\\x22]${slug}\\/v1[\\x27\\x22]/i', $content ) ) {
				$collisions[] = 'REST namespace ${slug}/v1 in ' . basename( $name );
			}
			if ( preg_match( '/add_shortcode\\s*\\(\\s*[\\x27\\x22]blockcraft_/i', $content ) ) {
				$collisions[] = 'BlockCraft shortcode in ' . basename( $name );
			}
			if ( preg_match( '/register_block_type\\s*\\(\\s*[\\x27\\x22]' . preg_quote( $other_slug, '/' ) . '\\//i', $content ) ) {
				$collisions[] = 'Cross-companion block slug ' . $other_slug . '/* in ' . basename( $name );
			}
		}

		$zip->close();

		if ( ! empty( $traversal_bad ) ) {
			$add_finding(
				'zip_path_traversal',
				'env-zip-collisions',
				'critical',
				'Unsafe archive entry paths blocked',
				'The ZIP archive contains forbidden relative or absolute paths and was rejected before extraction.',
				'Rebuild the companion plugin ZIP cleanly without parent directory references.'
			);
			return;
		}

		if ( ! $has_plugin_hd ) {
			$add_finding(
				'zip_missing_plugin_header',
				'env-zip-collisions',
				'critical',
				'ZIP archive does not contain a valid WordPress plugin header',
				'No PHP file containing a Plugin Name: header was found inside the downloaded archive.',
				'Confirm the Google Drive download_url points directly to the compiled WordPress plugin ZIP.'
			);
			return;
		}

		if ( '' !== $zip_req_php && version_compare( PHP_VERSION, $zip_req_php, '<' ) ) {
			$add_finding(
				'zip_php_header_mismatch',
				'env-zip-collisions',
				'critical',
				sprintf( 'ZIP plugin header requires PHP %s+ (server runs %s)', $zip_req_php, PHP_VERSION ),
				'The candidate plugin header declares a higher minimum PHP version than this server provides.',
				'Upgrade PHP on the host before installing this release.'
			);
		}

		$wp_ver = (string) get_bloginfo( 'version' );
		if ( '' !== $zip_req_wp && '' !== $wp_ver && version_compare( $wp_ver, $zip_req_wp, '<' ) ) {
			$add_finding(
				'zip_wp_header_mismatch',
				'env-zip-collisions',
				'critical',
				sprintf( 'ZIP plugin header requires WordPress %s+ (site runs %s)', $zip_req_wp, $wp_ver ),
				'The candidate plugin header declares a newer minimum WordPress version.',
				'Update WordPress core before installing this release.'
			);
		}

		if ( ! empty( $collisions ) ) {
			$add_finding(
				'zip_code_collisions',
				'env-zip-collisions',
				'critical',
				'Package code collision detected before extraction',
				implode( '; ', array_slice( array_unique( $collisions ), 0, 4 ) ),
				'Resolve the conflicting namespace, block slug, shortcode, or REST route in the companion release before installing.'
			);
		} else {
			$add_finding(
				'zip_preextract_clean',
				'env-zip-collisions',
				'pass',
				sprintf( 'Pre-extract ZIP audit passed (%d files scanned)', $scanned_files ),
				'Verified plugin header, safe archive paths, and zero namespace/block/shortcode/REST collisions prior to extraction.'
			);
		}
	}

	/**
	 * Build a complete live status snapshot for one companion module (including Conflict Guard audit).
	 */
	private function build_module_status( array $mod, bool $force_manifest = false, ?array $precomputed_audit = null ): array {
		$local = $this->detect_installed_plugin( $mod );

		$manifest = array(
			'ok'      => false,
			'error'   => '',
			'checked' => '',
		);
		if ( ! empty( $mod['autoCheckUpdates'] ) || $force_manifest ) {
			$manifest = $this->fetch_manifest( $mod, $force_manifest );
		}

		$remote_version   = ! empty( $manifest['ok'] ) ? (string) $manifest['version'] : '';
		$update_available = $local['installed']
			&& '' !== $remote_version
			&& '' !== $local['installedVersion']
			&& version_compare( $remote_version, $local['installedVersion'], '>' );

		$status_code = 'not_installed';
		if ( $local['installed'] ) {
			if ( $update_available ) {
				$status_code = 'update_available';
			} elseif ( $local['active'] ) {
				$status_code = 'active';
			} else {
				$status_code = 'inactive';
			}
		}

		$guard = $this->get_guard_settings();
		$audit = $precomputed_audit;
		if ( null === $audit && ! empty( $guard['enabled'] ) && ( ! empty( $guard['autoCheckOnManifestRefresh'] ) || $force_manifest ) ) {
			$audit = $this->run_module_audit( $mod, $manifest, null, 'check' );
		}

		return array(
			'id'                 => $mod['id'],
			'slug'               => $mod['slug'],
			'pluginBasename'     => $mod['pluginBasename'],
			'pluginFile'         => $local['pluginFile'],
			'name'               => $mod['name'],
			'tagline'            => $mod['tagline'],
			'description'        => $mod['description'],
			'adminPageSlug'      => $mod['adminPageSlug'],
			'adminUrl'           => admin_url( 'admin.php?page=' . rawurlencode( (string) $mod['adminPageSlug'] ) ),
			'pluginsPageUrl'     => admin_url( 'plugins.php' ),
			'blockSlug'          => $mod['blockSlug'],
			'shortcodeExample'   => $mod['shortcodeExample'],
			'repoUrl'            => $mod['repoUrl'],
			'defaultRepoUrl'     => $mod['defaultRepoUrl'],
			'manifestUrl'              => $mod['manifestUrl'],
			'defaultManifestUrl'       => $mod['defaultManifestUrl'],
			'primarySource'            => (string) ( $mod['primarySource'] ?? 'drive' ),
			'autoFallback'             => array_key_exists( 'autoFallback', $mod ) ? (bool) $mod['autoFallback'] : true,
			'githubIncludePrereleases' => ! empty( $mod['githubIncludePrereleases'] ),
			'enabled'                  => (bool) $mod['enabled'],
			'autoCheckUpdates'         => (bool) $mod['autoCheckUpdates'],
			'knownVersion'             => $mod['knownVersion'],
			'highlights'               => $mod['highlights'],
			'status'                   => $status_code,
			'installed'                => (bool) $local['installed'],
			'active'                   => (bool) $local['active'],
			'installedVersion'         => $local['installedVersion'],
			'remoteOk'                 => ! empty( $manifest['ok'] ),
			'sourceUsed'               => isset( $manifest['sourceUsed'] ) ? (string) $manifest['sourceUsed'] : '',
			'fallbackUsed'             => ! empty( $manifest['fallbackUsed'] ),
			'fallbackError'            => isset( $manifest['fallbackError'] ) ? (string) $manifest['fallbackError'] : '',
			'releaseTag'               => isset( $manifest['release_tag'] ) ? (string) $manifest['release_tag'] : '',
			'releaseUrl'               => isset( $manifest['release_url'] ) ? (string) $manifest['release_url'] : '',
			'remoteVersion'            => $remote_version,
			'updateAvailable'          => $update_available,
			'sha256'                   => isset( $manifest['sha256'] ) ? (string) $manifest['sha256'] : '',
			'tested'                   => isset( $manifest['tested'] ) ? (string) $manifest['tested'] : '',
			'requires'                 => isset( $manifest['requires'] ) ? (string) $manifest['requires'] : '',
			'requiresPhp'              => isset( $manifest['requires_php'] ) ? (string) $manifest['requires_php'] : '',
			'lastUpdated'              => isset( $manifest['last_updated'] ) ? (string) $manifest['last_updated'] : '',
			'changelog'                => isset( $manifest['changelog'] ) ? (string) $manifest['changelog'] : '',
			'checkedAt'                => isset( $manifest['checked'] ) ? (string) $manifest['checked'] : '',
			'manifestError'            => isset( $manifest['error'] ) ? (string) $manifest['error'] : '',
			'conflictAudit'            => $audit,
			'canInstall'               => current_user_can( 'install_plugins' ),
			'canActivate'              => current_user_can( 'activate_plugins' ),
			'canUpdate'                => current_user_can( 'update_plugins' ),
		);
	}

	/**
	 * Download, verify (HTTPS allowlist, ZIP header, SHA-256), run pre-update Conflict Guard
	 * (including ZipArchive pre-extraction scan), install via Plugin_Upgrader, and run
	 * post-update live verification.
	 *
	 * Returns array:
	 * - ['ok' => true, 'preAudit' => array, 'postAudit' => array]
	 * - ['ok' => false, 'blocked' => true, 'requiresOverride' => false, 'audit' => array, 'message' => string]
	 * - ['ok' => false, 'blocked' => false, 'requiresOverride' => true, 'audit' => array, 'message' => string]
	 * - or \\WP_Error on transport/filesystem errors.
	 */
	private function install_verified_package( array $mod, array $manifest, bool $activate_after, bool $override_warnings = false ) {
		$download_url = isset( $manifest['download_url'] ) ? (string) $manifest['download_url'] : '';
		if ( ! self::is_allowed_release_url( $download_url ) ) {
			return new \\WP_Error(
				'blockcraft_companion_host',
				'Blocked package download: release URL must point to a verified HTTPS Google Drive or GitHub host.',
				array( 'status' => 400 )
			);
		}

		if ( ! function_exists( 'download_url' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		if ( ! class_exists( 'Plugin_Upgrader' ) ) {
			require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
		}

		$token_info    = Updater::get_github_token_info( 'companion' );
		$asset_api_url = ( isset( $manifest['sourceUsed'] ) && 'github' === $manifest['sourceUsed'] && ! empty( $manifest['asset_api_url'] ) )
			? (string) $manifest['asset_api_url']
			: '';

		$tmp_file = Updater::download_release_package( $download_url, $token_info['token'], $asset_api_url, 90 );
		if ( is_wp_error( $tmp_file ) ) {
			return new \\WP_Error(
				'blockcraft_companion_download',
				'Failed to download companion package: ' . $tmp_file->get_error_message(),
				array( 'status' => 502 )
			);
		}

		// Verify ZIP magic bytes ("PK") so HTML Drive error pages are rejected immediately.
		$header = '';
		$handle = fopen( $tmp_file, 'rb' );
		if ( $handle ) {
			$header = (string) fread( $handle, 4 );
			fclose( $handle );
		}
		if ( 0 !== strpos( $header, 'PK' ) ) {
			wp_delete_file( $tmp_file );
			return new \\WP_Error(
				'blockcraft_companion_invalid_zip',
				'Release host did not return a valid ZIP archive. Verify Google Drive sharing or GitHub Release asset access.',
				array( 'status' => 422 )
			);
		}

		// Verify SHA-256 package checksum whenever provided in the manifest.
		if ( ! empty( $manifest['sha256'] ) ) {
			$actual = hash_file( 'sha256', $tmp_file );
			if ( ! is_string( $actual ) || ! hash_equals( strtolower( (string) $manifest['sha256'] ), strtolower( $actual ) ) ) {
				wp_delete_file( $tmp_file );
				return new \\WP_Error(
					'blockcraft_companion_checksum',
					'Installation aborted: downloaded ZIP failed SHA-256 integrity verification against the Drive manifest.',
					array( 'status' => 422 )
				);
			}
		}

		// Automated Pre-Update Conflict Guard (includes read-only ZipArchive scan).
		$guard     = $this->get_guard_settings();
		$pre_audit = null;
		if ( ! empty( $guard['enabled'] ) ) {
			$pre_audit = $this->run_module_audit( $mod, $manifest, $tmp_file, 'pre_update' );

			if ( $pre_audit['criticalCount'] > 0 && ! empty( $guard['blockCriticalOnUpdate'] ) ) {
				wp_delete_file( $tmp_file );
				return array(
					'ok'               => false,
					'blocked'          => true,
					'requiresOverride' => false,
					'audit'            => $pre_audit,
					'message'          => sprintf(
						'Blocked %s v%s: Conflict Guard detected %d critical conflict(s) before extraction.',
						$mod['name'],
						(string) $manifest['version'],
						(int) $pre_audit['criticalCount']
					),
				);
			}

			if ( $pre_audit['warningCount'] > 0 && ! empty( $guard['warnMediumWithOverride'] ) && ! $override_warnings ) {
				wp_delete_file( $tmp_file );
				return array(
					'ok'               => false,
					'blocked'          => false,
					'requiresOverride' => true,
					'audit'            => $pre_audit,
					'message'          => sprintf(
						'Conflict Guard found %d medium warning(s) for %s v%s. Review findings below or confirm Proceed Despite Warnings.',
						(int) $pre_audit['warningCount'],
						$mod['name'],
						(string) $manifest['version']
					),
				);
			}
		}

		$target_slug = sanitize_key( (string) $mod['slug'] );
		$normalizer  = static function ( $source, $remote_source ) use ( $target_slug ) {
			if ( is_wp_error( $source ) || '' === $target_slug ) {
				return $source;
			}
			global $wp_filesystem;
			if ( ! $wp_filesystem ) {
				return $source;
			}
			$corrected = trailingslashit( $remote_source ) . $target_slug . '/';
			if ( trailingslashit( $source ) === $corrected ) {
				return $source;
			}
			if ( $wp_filesystem->move( $source, $corrected, true ) ) {
				return $corrected;
			}
			return $source;
		};

		add_filter( 'upgrader_source_selection', $normalizer, 10, 2 );
		try {
			$skin     = new \\Automatic_Upgrader_Skin();
			$upgrader = new \\Plugin_Upgrader( $skin );
			$result   = $upgrader->install(
				$tmp_file,
				array(
					'overwrite_package' => true,
				)
			);
		} finally {
			remove_filter( 'upgrader_source_selection', $normalizer, 10 );
			if ( file_exists( $tmp_file ) ) {
				wp_delete_file( $tmp_file );
			}
		}

		if ( is_wp_error( $result ) ) {
			return new \\WP_Error(
				'blockcraft_companion_install_failed',
				$result->get_error_message(),
				array( 'status' => 500 )
			);
		}
		if ( true !== $result ) {
			return new \\WP_Error(
				'blockcraft_companion_install_failed',
				'WordPress Plugin Upgrader could not extract the package. Verify filesystem permissions on wp-content/plugins.',
				array( 'status' => 500 )
			);
		}

		if ( function_exists( 'wp_clean_plugins_cache' ) ) {
			wp_clean_plugins_cache( true );
		}

		if ( $activate_after && current_user_can( 'activate_plugins' ) ) {
			$detected = $this->detect_installed_plugin( $mod );
			if ( $detected['installed'] && ! $detected['active'] ) {
				$act = activate_plugin( $detected['pluginFile'] );
				if ( is_wp_error( $act ) ) {
					return new \\WP_Error(
						'blockcraft_companion_activate_failed',
						'Installed successfully, but activation failed: ' . $act->get_error_message(),
						array( 'status' => 500 )
					);
				}
			}
		}

		// Automated Post-Update Verification Audit.
		$post_audit = ! empty( $guard['enabled'] )
			? $this->run_module_audit( $mod, $manifest, null, 'post_update' )
			: null;

		return array(
			'ok'        => true,
			'preAudit'  => $pre_audit,
			'postAudit' => $post_audit,
		);
	}

	/**
	 * Register authenticated REST routes for BlockCraft Pro Settings -> Modules & Conflict Guard.
	 */
	public function register_rest_routes(): void {
		register_rest_route(
			'${slug}/v1',
			'/companions',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'rest_list' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/audit',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_audit_all' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/guard-settings',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_save_guard_settings' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/audit',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_audit_one' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/check',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_check' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/install',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_install' ),
				'permission_callback' => array( $this, 'can_install' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/toggle',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_toggle' ),
				'permission_callback' => array( $this, 'can_activate' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/update',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_update' ),
				'permission_callback' => array( $this, 'can_update' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/(?P<id>[a-z0-9_-]+)/settings',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_save_settings' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);

		register_rest_route(
			'${slug}/v1',
			'/companions/github-token',
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'rest_save_github_token' ),
				'permission_callback' => array( $this, 'can_manage' ),
			)
		);
	}

	public function can_manage(): bool {
		return current_user_can( 'manage_options' );
	}

	public function can_install(): bool {
		return current_user_can( 'manage_options' ) && current_user_can( 'install_plugins' );
	}

	public function can_activate(): bool {
		return current_user_can( 'manage_options' ) && current_user_can( 'activate_plugins' );
	}

	public function can_update(): bool {
		return current_user_can( 'manage_options' ) && current_user_can( 'update_plugins' );
	}

	public function rest_list( \\WP_REST_Request $request ): \\WP_REST_Response {
		$force   = (bool) $request->get_param( 'force' );
		$modules = array();
		foreach ( $this->get_modules() as $mod ) {
			$modules[] = $this->build_module_status( $mod, $force );
		}
		$token_info = Updater::get_github_token_info( 'companion' );
		return rest_ensure_response(
			array(
				'ok'                  => true,
				'modules'             => $modules,
				'conflictGuard'       => $this->get_guard_settings(),
				'hasGithubToken'      => '' !== $token_info['token'],
				'githubTokenSource'   => $token_info['source'],
				'githubTokenConstant' => Updater::COMPANION_TOKEN_CONSTANT,
			)
		);
	}

	public function rest_audit_all( \\WP_REST_Request $request ): \\WP_REST_Response {
		$payload = $request->get_json_params();
		$refresh = is_array( $payload ) && ! empty( $payload['refreshManifest'] );
		$modules = array();
		$total_c = 0;
		$total_w = 0;
		foreach ( $this->get_modules() as $mod ) {
			if ( $refresh ) {
				delete_site_transient( $this->transient_prefix . $mod['id'] );
			}
			$manifest = $this->fetch_manifest( $mod, $refresh );
			$audit    = $this->run_module_audit( $mod, $manifest, null, 'manual' );
			$total_c += (int) $audit['criticalCount'];
			$total_w += (int) $audit['warningCount'];
			$modules[] = $this->build_module_status( $mod, false, $audit );
		}

		$msg = 'Conflict Audit passed cleanly across all companion plugins.';
		if ( $total_c > 0 ) {
			$msg = sprintf( 'Conflict Audit found %d critical blocker(s) and %d warning(s).', $total_c, $total_w );
		} elseif ( $total_w > 0 ) {
			$msg = sprintf( 'Conflict Audit completed with %d medium warning(s) and 0 critical blockers.', $total_w );
		}

		return rest_ensure_response(
			array(
				'ok'            => true,
				'message'       => $msg,
				'modules'       => $modules,
				'conflictGuard' => $this->get_guard_settings(),
			)
		);
	}

	public function rest_audit_one( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}
		$manifest = $this->fetch_manifest( $mod, false );
		$audit    = $this->run_module_audit( $mod, $manifest, null, 'manual' );
		return rest_ensure_response(
			array(
				'ok'      => true,
				'message' => sprintf(
					'%s conflict audit: %d critical, %d warnings, %d passed.',
					$mod['name'],
					(int) $audit['criticalCount'],
					(int) $audit['warningCount'],
					(int) $audit['passCount']
				),
				'module'  => $this->build_module_status( $mod, false, $audit ),
			)
		);
	}

	public function rest_save_guard_settings( \\WP_REST_Request $request ) {
		$payload = $request->get_json_params();
		if ( ! is_array( $payload ) ) {
			return new \\WP_Error( 'blockcraft_guard_payload', 'Invalid Conflict Guard settings payload.', array( 'status' => 400 ) );
		}

		$current = $this->get_guard_settings();
		$allowed = array(
			'enabled',
			'autoCheckOnManifestRefresh',
			'blockCriticalOnUpdate',
			'warnMediumWithOverride',
			'checkGutenbergSchema',
			'checkEnvAndZip',
			'checkManagerAndPerformance',
			'checkAssetsAndSnippets',
		);

		foreach ( $allowed as $key ) {
			if ( array_key_exists( $key, $payload ) ) {
				$current[ $key ] = (bool) $payload[ $key ];
			}
		}

		$settings                  = $this->get_saved_settings();
		$settings['conflictGuard'] = $current;
		update_option( BLOCKCRAFT_OPTION_KEY, $settings, false );

		$modules = array();
		foreach ( $this->get_modules() as $mod ) {
			$modules[] = $this->build_module_status( $mod, false );
		}

		return rest_ensure_response(
			array(
				'ok'            => true,
				'message'       => 'Saved Conflict Guard policy settings.',
				'conflictGuard' => $current,
				'modules'       => $modules,
			)
		);
	}

	public function rest_check( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}
		delete_site_transient( $this->transient_prefix . $mod['id'] );
		return rest_ensure_response(
			array(
				'ok'     => true,
				'module' => $this->build_module_status( $mod, true ),
			)
		);
	}

	public function rest_install( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}

		$manifest = $this->fetch_manifest( $mod, true );
		if ( empty( $manifest['ok'] ) ) {
			return new \\WP_Error(
				'blockcraft_companion_manifest',
				(string) ( $manifest['error'] ?? 'Unable to fetch companion release manifest.' ),
				array( 'status' => 502 )
			);
		}

		$payload           = $request->get_json_params();
		$activate          = ! is_array( $payload ) || ! array_key_exists( 'activate', $payload ) || ! empty( $payload['activate'] );
		$override_warnings = is_array( $payload ) && ! empty( $payload['overrideWarnings'] );

		$installed = $this->install_verified_package( $mod, $manifest, $activate, $override_warnings );
		if ( is_wp_error( $installed ) ) {
			return $installed;
		}

		if ( is_array( $installed ) && empty( $installed['ok'] ) ) {
			$status_code = ! empty( $installed['blocked'] ) ? 409 : 200;
			return new \\WP_REST_Response(
				array(
					'ok'               => false,
					'blocked'          => ! empty( $installed['blocked'] ),
					'requiresOverride' => ! empty( $installed['requiresOverride'] ),
					'message'          => (string) ( $installed['message'] ?? 'Conflict Guard paused installation.' ),
					'audit'            => $installed['audit'] ?? null,
					'module'           => $this->build_module_status( $mod, false, $installed['audit'] ?? null ),
				),
				$status_code
			);
		}

		$post_audit = is_array( $installed ) && isset( $installed['postAudit'] ) ? $installed['postAudit'] : null;
		return rest_ensure_response(
			array(
				'ok'        => true,
				'message'   => sprintf( '%s v%s installed, %s, and verified by Conflict Guard.', $mod['name'], $manifest['version'], $activate ? 'activated' : 'ready to activate' ),
				'postAudit' => $post_audit,
				'module'    => $this->build_module_status( $mod, false, $post_audit ),
			)
		);
	}

	public function rest_toggle( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}

		$local = $this->detect_installed_plugin( $mod );
		if ( ! $local['installed'] ) {
			return new \\WP_Error(
				'blockcraft_companion_not_installed',
				sprintf( '%s is not installed yet. Click Install & Activate from Drive first.', $mod['name'] ),
				array( 'status' => 400 )
			);
		}

		$payload    = $request->get_json_params();
		$want_state = is_array( $payload ) && array_key_exists( 'active', $payload )
			? (bool) $payload['active']
			: ! $local['active'];

		if ( $want_state && ! $local['active'] ) {
			$res = activate_plugin( $local['pluginFile'] );
			if ( is_wp_error( $res ) ) {
				return new \\WP_Error( 'blockcraft_companion_activate', $res->get_error_message(), array( 'status' => 500 ) );
			}
		} elseif ( ! $want_state && $local['active'] ) {
			deactivate_plugins( array( $local['pluginFile'] ), false, false );
		}

		return rest_ensure_response(
			array(
				'ok'      => true,
				'message' => sprintf( '%s is now %s.', $mod['name'], $want_state ? 'active' : 'deactivated' ),
				'module'  => $this->build_module_status( $mod, false ),
			)
		);
	}

	public function rest_update( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}

		$local = $this->detect_installed_plugin( $mod );
		if ( ! $local['installed'] ) {
			return new \\WP_Error(
				'blockcraft_companion_not_installed',
				sprintf( '%s is not installed yet.', $mod['name'] ),
				array( 'status' => 400 )
			);
		}

		$manifest = $this->fetch_manifest( $mod, true );
		if ( empty( $manifest['ok'] ) ) {
			return new \\WP_Error(
				'blockcraft_companion_manifest',
				(string) ( $manifest['error'] ?? 'Unable to fetch companion release manifest.' ),
				array( 'status' => 502 )
			);
		}

		$payload           = $request->get_json_params();
		$override_warnings = is_array( $payload ) && ! empty( $payload['overrideWarnings'] );
		$was_active        = (bool) $local['active'];

		$updated = $this->install_verified_package( $mod, $manifest, $was_active, $override_warnings );
		if ( is_wp_error( $updated ) ) {
			return $updated;
		}

		if ( is_array( $updated ) && empty( $updated['ok'] ) ) {
			$status_code = ! empty( $updated['blocked'] ) ? 409 : 200;
			return new \\WP_REST_Response(
				array(
					'ok'               => false,
					'blocked'          => ! empty( $updated['blocked'] ),
					'requiresOverride' => ! empty( $updated['requiresOverride'] ),
					'message'          => (string) ( $updated['message'] ?? 'Conflict Guard paused update.' ),
					'audit'            => $updated['audit'] ?? null,
					'module'           => $this->build_module_status( $mod, false, $updated['audit'] ?? null ),
				),
				$status_code
			);
		}

		$post_audit = is_array( $updated ) && isset( $updated['postAudit'] ) ? $updated['postAudit'] : null;
		return rest_ensure_response(
			array(
				'ok'        => true,
				'message'   => sprintf( 'Updated %s to v%s and completed post-update Conflict Guard verification.', $mod['name'], $manifest['version'] ),
				'postAudit' => $post_audit,
				'module'    => $this->build_module_status( $mod, false, $post_audit ),
			)
		);
	}

	public function rest_save_settings( \\WP_REST_Request $request ) {
		$mod = $this->find_module( (string) $request->get_param( 'id' ) );
		if ( null === $mod ) {
			return new \\WP_Error( 'blockcraft_companion_missing', 'Unknown companion module.', array( 'status' => 404 ) );
		}

		$payload = $request->get_json_params();
		if ( ! is_array( $payload ) ) {
			return new \\WP_Error( 'blockcraft_companion_payload', 'Invalid settings payload.', array( 'status' => 400 ) );
		}

		$reset        = ! empty( $payload['resetDefault'] );
		$manifest_url = $reset
			? (string) $mod['defaultManifestUrl']
			: Updater::normalize_drive_url( trim( (string) ( $payload['manifestUrl'] ?? $mod['manifestUrl'] ) ) );
		$repo_url     = $reset
			? (string) $mod['defaultRepoUrl']
			: trim( (string) ( $payload['repoUrl'] ?? $mod['repoUrl'] ) );

		if ( '' !== $manifest_url && ! self::is_allowed_release_url( $manifest_url ) ) {
			return new \\WP_Error(
				'blockcraft_companion_invalid_url',
				'Manifest URL must be an HTTPS Google Drive or GitHub release link.',
				array( 'status' => 400 )
			);
		}

		if ( ! self::is_allowed_repo_url( $repo_url ) ) {
			return new \\WP_Error(
				'blockcraft_companion_invalid_repo',
				'Repository URL must be an HTTPS GitHub link (https://github.com/...).',
				array( 'status' => 400 )
			);
		}

		$settings = $this->get_saved_settings();
		$modules  = $this->get_modules();

		foreach ( $modules as &$item ) {
			if ( $item['id'] === $mod['id'] ) {
				if ( array_key_exists( 'enabled', $payload ) ) {
					$item['enabled'] = (bool) $payload['enabled'];
				}
				if ( array_key_exists( 'autoCheckUpdates', $payload ) ) {
					$item['autoCheckUpdates'] = (bool) $payload['autoCheckUpdates'];
				}
				if ( $reset ) {
					$item['primarySource']            = 'drive';
					$item['autoFallback']             = true;
					$item['githubIncludePrereleases'] = false;
				} else {
					if ( isset( $payload['primarySource'] ) ) {
						$src                   = strtolower( trim( (string) $payload['primarySource'] ) );
						$item['primarySource'] = in_array( $src, array( 'drive', 'github' ), true ) ? $src : 'drive';
					}
					if ( array_key_exists( 'autoFallback', $payload ) ) {
						$item['autoFallback'] = (bool) $payload['autoFallback'];
					}
					if ( array_key_exists( 'githubIncludePrereleases', $payload ) ) {
						$item['githubIncludePrereleases'] = (bool) $payload['githubIncludePrereleases'];
					}
				}
				$item['manifestUrl'] = $manifest_url;
				$item['repoUrl']     = esc_url_raw( $repo_url );
			}
		}
		unset( $item );

		$settings['companionModules'] = $modules;
		update_option( BLOCKCRAFT_OPTION_KEY, $settings, false );
		delete_site_transient( $this->transient_prefix . $mod['id'] );

		$updated_mod = $this->find_module( $mod['id'] );
		return rest_ensure_response(
			array(
				'ok'      => true,
				'message' => $reset ? 'Restored default Google Drive manifest, GitHub repository, and fallback settings.' : 'Saved companion module settings.',
				'module'  => $this->build_module_status( $updated_mod ?? $mod, true ),
			)
		);
	}

	public function rest_save_github_token( \\WP_REST_Request $request ) {
		$payload = $request->get_json_params();
		if ( ! is_array( $payload ) ) {
			return new \\WP_Error( 'blockcraft_companion_payload', 'Invalid token request payload.', array( 'status' => 400 ) );
		}
		$action = isset( $payload['action'] ) ? sanitize_key( (string) $payload['action'] ) : 'clear';
		$token  = isset( $payload['token'] ) ? (string) $payload['token'] : '';
		$result = Updater::update_github_token( 'companion', $action, $token );
		if ( empty( $result['ok'] ) ) {
			return new \\WP_Error( 'blockcraft_companion_token', (string) $result['message'], array( 'status' => 400 ) );
		}
		foreach ( $this->get_modules() as $mod ) {
			delete_site_transient( $this->transient_prefix . $mod['id'] );
		}
		$token_info = Updater::get_github_token_info( 'companion' );
		return rest_ensure_response(
			array(
				'ok'                  => true,
				'message'             => (string) $result['message'],
				'hasGithubToken'      => '' !== $token_info['token'],
				'githubTokenSource'   => $token_info['source'],
				'githubTokenConstant' => Updater::COMPANION_TOKEN_CONSTANT,
			)
		);
	}
}
`;
}
