import { CodeSnippet, StudioConfig } from '../types/plugin';

/**
 * Generates FluentSnippets-equivalent flat-file storage, zero-DB execution engine,
 * fatal-error quarantine, Safe Mode kill switch, shortcodes, REST API, and Standalone MU runner.
 */
export function generateSnippetManagerPhp(config: StudioConfig): string {
  const token = config.snippetSettings.safeModeToken.replace(/[^a-zA-Z0-9_-]/g, '') || 'bc-safe-mode';
  return `<?php
declare(strict_types=1);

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
			$hook     = match ( $location ) {
				'wp_head'      => 'wp_head',
				'wp_body_open' => 'wp_body_open',
				'wp_footer'    => 'wp_footer',
				'the_content'  => 'the_content',
				default        => 'init',
			};

			if ( 'the_content' === $hook ) {
				add_filter(
					'the_content',
					function ( string $content ) use ( $slug, $meta ): string {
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

	public function render_shortcode( array $atts = array() ): string {
		$id  = sanitize_title( (string) ( $atts['id'] ?? '' ) );
		$map = $this->load_index_map();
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
		$safe  = sanitize_file_name( $slug );
		$paths = array(
			$this->storage_dir . '/' . $safe . '.php',
			BLOCKCRAFT_DIR . 'snippet-storage/' . $safe . '.php',
		);
		foreach ( $paths as $p ) {
			$real = realpath( $p );
			if ( false !== $real && is_readable( $real ) ) {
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

	public function register_rest_routes(): void {
		register_rest_route(
			'${config.pluginSlug}/v1',
			'/snippets',
			array(
				'methods'             => 'GET',
				'permission_callback' => static fn(): bool => current_user_can( 'manage_options' ),
				'callback'            => fn(): \\WP_REST_Response => new \\WP_REST_Response( $this->load_index_map(), 200 ),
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

declare(strict_types=1);

defined( 'ABSPATH' ) || exit;

// Skip if main BlockCraft Pro plugin is already loaded and running snippets.
if ( defined( 'BLOCKCRAFT_VERSION' ) ) {
	return;
}

if ( defined( 'BLOCKCRAFT_SAFE_MODE' ) && BLOCKCRAFT_SAFE_MODE ) {
	return;
}

if ( isset( $_GET['bc_safe_mode'] ) && hash_equals( '${token}', sanitize_text_field( wp_unslash( (string) $_GET['bc_safe_mode'] ) ) ) ) {
	return;
}

(static function (): void {
	$dir   = WP_CONTENT_DIR . '/blockcraft-snippets';
	$index = $dir . '/index.php';
	if ( ! file_exists( $index ) ) {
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
		$file = realpath( $dir . '/' . sanitize_file_name( (string) $slug ) . '.php' );
		if ( false === $file || ! is_readable( $file ) ) {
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
})();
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

  return `<?php
/**
 * BlockCraft Pro — Compiled Flat-File Snippet Registry Map (Zero DB Queries)
 * Auto-generated from BlockCraft Pro Studio.
 */
defined( 'ABSPATH' ) || exit;

return array(
${entries}
);
`;
}

export function generateFlatSnippetFile(snippet: CodeSnippet): string {
  const header = `<?php\n/**\n * Snippet: ${snippet.title}\n * Type: ${snippet.type} | Location: ${snippet.runLocation} | Priority: ${snippet.priority}\n */\ndefined( 'ABSPATH' ) || exit;\n`;
  if (snippet.type === 'php') {
    const cleaned = snippet.code.trim();
    return cleaned.startsWith('<?php') ? cleaned : `${header}\n${cleaned}\n`;
  }
  return `${header}?>\n${snippet.code}\n`;
}
