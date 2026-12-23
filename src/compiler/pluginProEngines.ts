import { CodeSnippet, StudioConfig } from '../types/plugin';

/**
 * Generates FluentSnippets-equivalent flat-file storage, zero-DB execution engine,
 * fatal-error quarantine, Safe Mode kill switch, shortcodes, REST API, and Standalone MU runner.
 */
export function generateSnippetManagerPhp(config: StudioConfig): string {
  const token = config.snippetSettings.safeModeToken.replace(/[^a-zA-Z0-9_-]/g, '') || 'bc-safe-mode';
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * File-Based Code Snippets Engine (FluentSnippets-equivalent).
 * - Zero frontend database queries: executes flat PHP/HTML/CSS/JS files via cached index.php map.
 * - Reuses the SINGLE shared BlockCraft Conditions engine (zero duplicate condition logic).
 * - Automatic fatal-error shutdown quarantine prevents White Screen of Death lockouts.
 * - Safe Mode kill switch via BLOCKCRAFT_SAFE_MODE constant or signed URL query token.
 * - Supports custom [blockcraft_snippet id="..."] shortcodes and REST API management.
 */
final class SnippetManager {
	private array $settings;
	private Conditions $conditions;
	private string $storage_dir;
	private ?string $executing_slug = null;

	public function __construct( array $settings, Conditions $conditions ) {
		$this->settings    = $settings;
		$this->conditions  = $conditions;
		$this->storage_dir = WP_CONTENT_DIR . '/blockcraft-snippets';
	}

	public function register(): void {
		$this->maybe_seed_storage_directory();

		if ( $this->is_safe_mode_active() ) {
			add_action( 'admin_notices', array( $this, 'render_safe_mode_notice' ) );
			return;
		}

		if ( ! empty( $this->settings['snippetSettings']['enableFatalErrorQuarantine'] ) ) {
			register_shutdown_function( array( $this, 'handle_fatal_shutdown' ) );
		}

		add_shortcode( 'blockcraft_snippet', array( $this, 'render_shortcode' ) );

		if ( ! empty( $this->settings['snippetSettings']['enableRestApi'] ) ) {
			add_action( 'rest_api_init', array( $this, 'register_rest_routes' ) );
		}

		$this->boot_flat_file_snippets();
	}

	public function is_safe_mode_active(): bool {
		if ( defined( 'BLOCKCRAFT_SAFE_MODE' ) && BLOCKCRAFT_SAFE_MODE ) {
			return true;
		}
		$expected = (string) ( $this->settings['snippetSettings']['safeModeToken'] ?? '${token}' );
		if ( '' !== $expected && isset( $_GET['bc_safe_mode'] ) ) {
			$provided = sanitize_text_field( wp_unslash( (string) $_GET['bc_safe_mode'] ) );
			return hash_equals( $expected, $provided );
		}
		return false;
	}

	public function render_safe_mode_notice(): void {
		echo '<div class="notice notice-warning"><p><strong>BlockCraft Pro Safe Mode Active:</strong> Flat-file code snippet execution is paused for recovery.</p></div>';
	}

	private function maybe_seed_storage_directory(): void {
		$index_file = $this->storage_dir . '/index.php';
		if ( file_exists( $index_file ) ) {
			return;
		}
		$bundled = BLOCKCRAFT_DIR . 'snippet-storage';
		if ( ! is_dir( $bundled ) ) {
			return;
		}
		if ( ! is_dir( $this->storage_dir ) ) {
			wp_mkdir_p( $this->storage_dir );
		}
		foreach ( glob( $bundled . '/*' ) ?: array() as $src ) {
			if ( is_file( $src ) ) {
				@copy( $src, $this->storage_dir . '/' . basename( $src ) );
			}
		}
	}

	private function load_index_map(): array {
		$index = $this->storage_dir . '/index.php';
		if ( ! file_exists( $index ) ) {
			$index = BLOCKCRAFT_DIR . 'snippet-storage/index.php';
		}
		if ( ! file_exists( $index ) ) {
			return array();
		}
		$map = include $index;
		return is_array( $map ) ? $map : array();
	}

	private function boot_flat_file_snippets(): void {
		$map = $this->load_index_map();
		if ( empty( $map ) ) {
			return;
		}

		foreach ( $map as $slug => $meta ) {
			if ( ( $meta['status'] ?? 'draft' ) !== 'published' ) {
				continue;
			}
			$location = (string) ( $meta['runLocation'] ?? 'everywhere' );
			if ( 'shortcode' === $location ) {
				continue;
			}
			if ( 'admin' === $location && ! is_admin() ) {
				continue;
			}
			if ( 'frontend' === $location && is_admin() ) {
				continue;
			}

			$priority = max( 1, min( 999, (int) ( $meta['priority'] ?? 10 ) ) );
			switch ( $location ) {
				case 'wp_head':
					$hook = 'wp_head';
					break;
				case 'wp_body_open':
					$hook = 'wp_body_open';
					break;
				case 'wp_footer':
					$hook = 'wp_footer';
					break;
				case 'the_content':
					$hook = 'the_content';
					break;
				default:
					$hook = 'init';
					break;
			}

			if ( 'the_content' === $hook ) {
				add_filter(
					'the_content',
					function ( $content ) use ( $slug, $meta ): string {
						$content = (string) $content;
						if ( ! $this->conditions->evaluate_by_id( (string) ( $meta['conditionId'] ?? '' ) ) ) {
							return $content;
						}
						return $content . $this->capture_snippet_output( (string) $slug, $meta );
					},
					$priority
				);
			} else {
				add_action(
					$hook,
					function () use ( $slug, $meta ): void {
						if ( ! $this->conditions->evaluate_by_id( (string) ( $meta['conditionId'] ?? '' ) ) ) {
							return;
						}
						$this->execute_snippet( (string) $slug, $meta );
					},
					$priority
				);
			}
		}
	}

	public function render_shortcode( $atts = array() ): string {
		$atts = is_array( $atts ) ? $atts : array();
		$id   = sanitize_title( (string) ( $atts['id'] ?? '' ) );
		$map  = $this->load_index_map();
		foreach ( $map as $slug => $meta ) {
			if ( ( $meta['status'] ?? '' ) !== 'published' ) {
				continue;
			}
			if ( $slug === $id || (string) ( $meta['shortcodeName'] ?? '' ) === $id ) {
				if ( ! $this->conditions->evaluate_by_id( (string) ( $meta['conditionId'] ?? '' ) ) ) {
					return '';
				}
				return $this->capture_snippet_output( (string) $slug, $meta, $atts );
			}
		}
		return '';
	}

	private function resolve_snippet_file( string $slug ): ?string {
		$safe = sanitize_file_name( $slug );
		if ( '' === $safe ) {
			return null;
		}
		$bases = array(
			$this->storage_dir,
			BLOCKCRAFT_DIR . 'snippet-storage',
		);
		foreach ( $bases as $base ) {
			$real_base = realpath( $base );
			if ( false === $real_base ) {
				continue;
			}
			$real = realpath( $base . '/' . $safe . '.php' );
			if (
				false !== $real &&
				str_starts_with( $real, $real_base . DIRECTORY_SEPARATOR ) &&
				is_readable( $real )
			) {
				return $real;
			}
		}
		return null;
	}

	private function execute_snippet( string $slug, array $meta, array $atts = array() ): void {
		$file = $this->resolve_snippet_file( $slug );
		if ( null === $file ) {
			return;
		}
		$type = (string) ( $meta['type'] ?? 'php' );
		$this->executing_slug = $slug;

		if ( 'css' === $type ) {
			echo '<style id="bc-snip-' . esc_attr( $slug ) . '">';
			include $file;
			echo '</style>';
		} elseif ( 'js' === $type ) {
			echo '<script id="bc-snip-' . esc_attr( $slug ) . '">';
			include $file;
			echo '</script>';
		} else {
			include $file;
		}

		$this->executing_slug = null;
	}

	private function capture_snippet_output( string $slug, array $meta, array $atts = array() ): string {
		ob_start();
		$this->execute_snippet( $slug, $meta, $atts );
		return (string) ob_get_clean();
	}

	/**
	 * Fatal Error Protection: quarantines the exact flat-file snippet that triggered a PHP fatal error.
	 */
	public function handle_fatal_shutdown(): void {
		$error = error_get_last();
		if ( null === $error || ! in_array( $error['type'], array( E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR ), true ) ) {
			return;
		}
		$file = (string) ( $error['file'] ?? '' );
		if ( null === $this->executing_slug && ! str_contains( $file, 'blockcraft-snippets' ) ) {
			return;
		}
		$offender = $this->executing_slug ?: basename( $file, '.php' );
		$map      = $this->load_index_map();
		if ( isset( $map[ $offender ] ) ) {
			$map[ $offender ]['status']    = 'quarantined';
			$map[ $offender ]['lastError'] = sprintf( '%s on line %d', (string) $error['message'], (int) $error['line'] );
			$this->write_index_map( $map );
		}
	}

	private function write_index_map( array $map ): void {
		if ( ! is_dir( $this->storage_dir ) ) {
			wp_mkdir_p( $this->storage_dir );
		}
		$export = "<?php\\ndefined( 'ABSPATH' ) || exit;\\nreturn " . var_export( $map, true ) . ";\\n";
		@file_put_contents( $this->storage_dir . '/index.php', $export );
	}

	public function get_quarantined_snippets(): array {
		$map         = $this->load_index_map();
		$quarantined = array();
		foreach ( $map as $slug => $meta ) {
			if ( is_array( $meta ) && ( $meta['status'] ?? '' ) === 'quarantined' ) {
				$quarantined[] = array(
					'slug'      => (string) $slug,
					'title'     => (string) ( $meta['title'] ?? $slug ),
					'lastError' => (string) ( $meta['lastError'] ?? '' ),
				);
			}
		}
		return $quarantined;
	}

	public function sync_from_settings( array $settings ): array {
		if ( ! is_dir( $this->storage_dir ) ) {
			wp_mkdir_p( $this->storage_dir );
		}
		$real_dir = realpath( $this->storage_dir );
		if ( false === $real_dir || ! is_writable( $real_dir ) ) {
			return array(
				'written'    => 0,
				'writable'   => false,
				'storageDir' => $this->storage_dir,
			);
		}

		$existing = $this->load_index_map();
		$new_map  = array();
		$written  = 0;

		foreach ( (array) ( $settings['snippets'] ?? array() ) as $snip ) {
			if ( ! is_array( $snip ) ) {
				continue;
			}
			$safe_slug = sanitize_file_name( sanitize_title( (string) ( $snip['slug'] ?? '' ) ) );
			if ( '' === $safe_slug || 'index' === $safe_slug ) {
				continue;
			}

			$target = $real_dir . DIRECTORY_SEPARATOR . $safe_slug . '.php';
			if ( ! str_starts_with( $target, $real_dir . DIRECTORY_SEPARATOR ) ) {
				continue;
			}

			$title    = sanitize_text_field( (string) ( $snip['title'] ?? $safe_slug ) );
			$type     = sanitize_key( (string) ( $snip['type'] ?? 'php' ) );
			$status   = sanitize_key( (string) ( $snip['status'] ?? 'draft' ) );
			$location = sanitize_key( (string) ( $snip['runLocation'] ?? 'everywhere' ) );
			$priority = max( 1, min( 999, (int) ( $snip['priority'] ?? 10 ) ) );
			$group    = sanitize_text_field( (string) ( $snip['group'] ?? 'General' ) );
			$cond_id  = sanitize_text_field( (string) ( $snip['conditionId'] ?? '' ) );
			$sc_name  = sanitize_title( (string) ( $snip['shortcodeName'] ?? '' ) );
			$code     = (string) ( $snip['code'] ?? '' );

			$header = "<?php\\n/**\\n * Snippet: " . str_replace( '*/', '* /', $title ) . "\\n */\\ndefined( 'ABSPATH' ) || exit;\\n";
			if ( 'php' === $type ) {
				$trimmed = trim( $code );
				$content = str_starts_with( $trimmed, '<?php' ) ? $trimmed . "\\n" : $header . "\\n" . $trimmed . "\\n";
			} else {
				$content = $header . "?>\\n" . $code . "\\n";
			}

			if ( false !== @file_put_contents( $target, $content ) ) {
				$written++;
			}

			$entry = array(
				'title'         => $title,
				'type'          => $type,
				'status'        => $status,
				'runLocation'   => $location,
				'priority'      => $priority,
				'group'         => $group,
				'conditionId'   => $cond_id,
				'shortcodeName' => $sc_name,
			);
			if ( 'quarantined' === $status ) {
				$last_err = (string) ( $snip['lastError'] ?? ( $existing[ $safe_slug ]['lastError'] ?? '' ) );
				if ( '' !== $last_err ) {
					$entry['lastError'] = $last_err;
				}
			}
			$new_map[ $safe_slug ] = $entry;
		}

		$this->write_index_map( $new_map );

		foreach ( glob( $real_dir . DIRECTORY_SEPARATOR . '*.php' ) ?: array() as $existing_file ) {
			$base = basename( $existing_file );
			if ( 'index.php' === $base ) {
				continue;
			}
			$slug_key = basename( $existing_file, '.php' );
			if ( ! isset( $new_map[ $slug_key ] ) ) {
				$real_existing = realpath( $existing_file );
				if ( false !== $real_existing && str_starts_with( $real_existing, $real_dir . DIRECTORY_SEPARATOR ) ) {
					@unlink( $real_existing );
				}
			}
		}

		return array(
			'written'    => $written,
			'writable'   => true,
			'storageDir' => $real_dir,
		);
	}

	public function unquarantine_snippet( string $target_slug = '' ): int {
		$map      = $this->load_index_map();
		$restored = 0;

		foreach ( $map as $slug => &$meta ) {
			if ( ! is_array( $meta ) || ( $meta['status'] ?? '' ) !== 'quarantined' ) {
				continue;
			}
			if ( '' === $target_slug || $slug === $target_slug ) {
				$meta['status']    = 'published';
				$meta['lastError'] = '';
				$restored++;
			}
		}
		unset( $meta );

		if ( $restored > 0 ) {
			$this->write_index_map( $map );
		}

		return $restored;
	}

	public function register_rest_routes(): void {
		register_rest_route(
			'${config.pluginSlug}/v1',
			'/snippets',
			array(
				'methods'             => 'GET',
				'permission_callback' => static function (): bool {
					return current_user_can( 'manage_options' );
				},
				'callback'            => function (): \\WP_REST_Response {
					return new \\WP_REST_Response( $this->load_index_map(), 200 );
				},
			)
		);
	}
}
`;
}

export function generateStandaloneMuPluginPhp(config: StudioConfig): string {
  const token = config.snippetSettings.safeModeToken.replace(/[^a-zA-Z0-9_-]/g, '') || 'bc-safe-mode';
  return `<?php
/**
 * Plugin Name: BlockCraft Pro — Standalone Flat-File Snippets Runner (MU-Plugin)
 * Description: Zero lock-in drop-in runner. Copy to wp-content/mu-plugins/ to keep active flat-file snippets running even if BlockCraft Pro is deactivated.
 * Version:     ${config.pluginVersion}
 * Requires PHP: ${config.phpRequires}
 */

defined( 'ABSPATH' ) || exit;

// Defer check until plugins_loaded so we accurately detect whether the main BlockCraft Pro plugin loaded.
add_action(
	'plugins_loaded',
	static function (): void {
		if ( defined( 'BLOCKCRAFT_VERSION' ) ) {
			return;
		}
		if ( defined( 'BLOCKCRAFT_SAFE_MODE' ) && BLOCKCRAFT_SAFE_MODE ) {
			return;
		}
		if ( isset( $_GET['bc_safe_mode'] ) && hash_equals( '${token}', sanitize_text_field( wp_unslash( (string) $_GET['bc_safe_mode'] ) ) ) ) {
			return;
		}

		$dir      = WP_CONTENT_DIR . '/blockcraft-snippets';
		$real_dir = realpath( $dir );
		$index    = $dir . '/index.php';
		if ( false === $real_dir || ! file_exists( $index ) ) {
			return;
		}
		$map = include $index;
		if ( ! is_array( $map ) ) {
			return;
		}
		foreach ( $map as $slug => $meta ) {
			if ( ( $meta['status'] ?? 'draft' ) !== 'published' ) {
				continue;
			}
			$safe_slug = sanitize_file_name( (string) $slug );
			if ( '' === $safe_slug ) {
				continue;
			}
			$file = realpath( $dir . '/' . $safe_slug . '.php' );
			if (
				false === $file ||
				! str_starts_with( $file, $real_dir . DIRECTORY_SEPARATOR ) ||
				! is_readable( $file )
			) {
				continue;
			}
			$loc  = (string) ( $meta['runLocation'] ?? 'everywhere' );
			$prio = max( 1, min( 999, (int) ( $meta['priority'] ?? 10 ) ) );
			if ( 'shortcode' === $loc ) {
				continue;
			}
			if ( 'admin' === $loc && ! is_admin() ) {
				continue;
			}
			if ( 'frontend' === $loc && is_admin() ) {
				continue;
			}
			if ( 'the_content' === $loc ) {
				add_filter(
					'the_content',
					static function ( $content ) use ( $file ): string {
						ob_start();
						include $file;
						return (string) $content . (string) ob_get_clean();
					},
					$prio
				);
				continue;
			}
			$hook = in_array( $loc, array( 'wp_head', 'wp_body_open', 'wp_footer' ), true ) ? $loc : 'init';
			add_action(
				$hook,
				static function () use ( $file, $meta, $slug ): void {
					$type = (string) ( $meta['type'] ?? 'php' );
					if ( 'css' === $type ) {
						echo '<style id="bc-mu-' . esc_attr( (string) $slug ) . '">';
						include $file;
						echo '</style>';
					} elseif ( 'js' === $type ) {
						echo '<script id="bc-mu-' . esc_attr( (string) $slug ) . '">';
						include $file;
						echo '</script>';
					} else {
						include $file;
					}
				},
				$prio
			);
		}
	},
	20
);
`;
}

export function generateSnippetIndexPhp(snippets: CodeSnippet[]): string {
  const entries = snippets
    .map((s) => {
      const safeSlug = s.slug.replace(/[^a-z0-9-_]/gi, '') || 'snippet';
      const esc = (v: string) => v.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
      return `\t'${esc(safeSlug)}' => array(
\t\t'title'         => '${esc(s.title)}',
\t\t'type'          => '${esc(s.type)}',
\t\t'status'        => '${esc(s.status)}',
\t\t'runLocation'   => '${esc(s.runLocation)}',
\t\t'priority'      => ${Number(s.priority) || 10},
\t\t'group'         => '${esc(s.group)}',
\t\t'conditionId'   => '${esc(s.conditionId)}',
\t\t'shortcodeName' => '${esc(s.shortcodeName)}',
\t),`;
    })
    .join('\n');

  const body = entries ? `return array(\n${entries}\n);` : `return array();`;

  return `<?php
/**
 * BlockCraft Pro — Compiled Flat-File Snippet Registry Map (Zero DB Queries)
 * Auto-generated from BlockCraft Pro Studio.
 */
defined( 'ABSPATH' ) || exit;

${body}
`;
}

export function generateFlatSnippetFile(snippet: CodeSnippet): string {
  const safeComment = (v: unknown) =>
    String(v ?? '')
      .replace(/\*\//g, '* /')
      .replace(/[\r\n]+/g, ' ')
      .trim();
  const header = `<?php\n/**\n * Snippet: ${safeComment(snippet.title)}\n * Type: ${safeComment(snippet.type)} | Location: ${safeComment(snippet.runLocation)} | Priority: ${Number(snippet.priority) || 10}\n */\ndefined( 'ABSPATH' ) || exit;\n`;
  if (snippet.type === 'php') {
    const cleaned = snippet.code.trim();
    return cleaned.startsWith('<?php') ? cleaned : `${header}\n${cleaned}\n`;
  }
  return `${header}?>\n${snippet.code}\n`;
}
