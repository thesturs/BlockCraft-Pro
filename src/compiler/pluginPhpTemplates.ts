import { GlobalStyle, StudioConfig, StyleDeclarations } from '../types/plugin';

export function compileDeclarationsToCss(decl: StyleDeclarations): string {
  const map: Record<keyof StyleDeclarations, string> = {
    backgroundColor: 'background-color',
    color: 'color',
    padding: 'padding',
    borderRadius: 'border-radius',
    border: 'border',
    fontSize: 'font-size',
    fontWeight: 'font-weight',
    gap: 'gap',
    display: 'display',
    boxShadow: 'box-shadow',
    transform: 'transform',
    transition: 'transition',
  };
  return (Object.keys(decl) as Array<keyof StyleDeclarations>)
    .filter((k) => decl[k] && String(decl[k]).trim() !== '')
    .map((k) => `  ${map[k]}: ${decl[k]};`)
    .join('\n');
}

export function compileGlobalStylesCss(config: StudioConfig): string {
  const tokenLines = config.designTokens
    .map((t) => `  ${t.variable}: ${t.value};`)
    .join('\n');

  const styleRules = config.globalStyles
    .map((gs: GlobalStyle) => {
      const blocks: string[] = [];
      const baseCss = compileDeclarationsToCss(gs.base);
      const extraCss = gs.customCss
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `  ${l}`)
        .join('\n');

      if (baseCss || extraCss) {
        blocks.push(`${gs.selector} {\n${[baseCss, extraCss].filter(Boolean).join('\n')}\n}`);
      }
      const hoverCss = compileDeclarationsToCss(gs.hover);
      if (hoverCss) {
        blocks.push(`${gs.selector}:hover,\n${gs.selector}:focus-visible {\n${hoverCss}\n}`);
      }
      const tabletCss = compileDeclarationsToCss(gs.tablet);
      if (tabletCss) {
        blocks.push(`@media (max-width: 1024px) {\n  ${gs.selector} {\n${tabletCss
          .split('\n')
          .map((l) => `  ${l}`)
          .join('\n')}\n  }\n}`);
      }
      const mobileCss = compileDeclarationsToCss(gs.mobile);
      if (mobileCss) {
        blocks.push(`@media (max-width: 767px) {\n  ${gs.selector} {\n${mobileCss
          .split('\n')
          .map((l) => `  ${l}`)
          .join('\n')}\n  }\n}`);
      }
      return `/* Global Style: ${gs.name} */\n${blocks.join('\n\n')}`;
    })
    .join('\n\n');

  const customSections: string[] = [];
  if (tokenLines) {
    customSections.push(`:root {\n${tokenLines}\n}`);
  }
  if (styleRules) {
    customSections.push(styleRules);
  }
  const customBlock = customSections.length > 0 ? `${customSections.join('\n\n')}\n\n` : '';

  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Compiled Design Tokens & Global Styles
 * WordPress ${config.wpRequiresAtLeast}–${config.wpTestedUpTo} Ready · Zero Contact Form Overhead
 */

${customBlock}/* Core & Interactive Component Baselines */
.bc-element {
  box-sizing: border-box;
  position: relative;
}

.bc-tabs__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  border-bottom: 1px solid var(--bc-border, #e2e8f0);
}

.bc-tabs__trigger {
  appearance: none;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  padding: 0.625rem 1rem;
  font-weight: 500;
  cursor: pointer;
  color: inherit;
  transition: border-color 150ms ease, color 150ms ease;
}

.bc-tabs__trigger[aria-selected="true"] {
  border-bottom-color: var(--bc-accent, #2563eb);
  color: var(--bc-accent, #2563eb);
}

.bc-accordion__item {
  border-bottom: 1px solid var(--bc-border, #e2e8f0);
}

.bc-accordion__trigger {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
  background: transparent;
  border: 0;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.bc-carousel__track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(260px, 1fr);
  gap: 1.25rem;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
  scrollbar-width: none;
}

.bc-carousel__slide {
  scroll-snap-align: start;
}

.bc-overlay-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: none;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 1rem;
}

.bc-overlay-backdrop[data-open="true"] {
  display: flex;
}

.bc-overlay-backdrop[data-type="drawer"] {
  justify-content: flex-end;
  padding: 0;
}

.bc-overlay-panel {
  background: #ffffff;
  color: #0f172a;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  max-width: 100%;
  max-height: 92vh;
  overflow-y: auto;
  padding: 1.75rem;
}

.bc-overlay-backdrop[data-type="drawer"] .bc-overlay-panel {
  height: 100vh;
  max-height: 100vh;
  border-radius: 0;
}

@media (prefers-reduced-motion: reduce) {
  .bc-carousel__track {
    scroll-behavior: auto;
  }
}
`;
}

export function generateMainPluginPhp(config: StudioConfig): string {
  return `<?php
/**
 * Plugin Name:       ${config.pluginName}
 * Plugin URI:        https://blockcraft.local/
 * Description:       Unified 5-in-1 WordPress ${config.wpTestedUpTo} suite combining GenerateBlocks Pro (without contact forms), Block Manager, Lazy Blocks Pro, FluentSnippets flat-file engine, and Lightweight Block Animations.
 * Version:           ${config.pluginVersion}
 * Requires at least: ${config.wpRequiresAtLeast}
 * Tested up to:      ${config.wpTestedUpTo}
 * Requires PHP:      ${config.phpRequires}
 * Author:            BlockCraft Pro Studio
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       ${config.pluginSlug}
 */

namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

if ( ! defined( 'BLOCKCRAFT_VERSION' ) ) {
	define( 'BLOCKCRAFT_VERSION', '${config.pluginVersion}' );
}
if ( ! defined( 'BLOCKCRAFT_FILE' ) ) {
	define( 'BLOCKCRAFT_FILE', __FILE__ );
}
if ( ! defined( 'BLOCKCRAFT_DIR' ) ) {
	define( 'BLOCKCRAFT_DIR', plugin_dir_path( __FILE__ ) );
}
if ( ! defined( 'BLOCKCRAFT_URL' ) ) {
	define( 'BLOCKCRAFT_URL', plugin_dir_url( __FILE__ ) );
}
if ( ! defined( 'BLOCKCRAFT_OPTION_KEY' ) ) {
	define( 'BLOCKCRAFT_OPTION_KEY', '${config.pluginSlug}_studio_settings' );
}

require_once BLOCKCRAFT_DIR . 'includes/class-category-registry.php';
require_once BLOCKCRAFT_DIR . 'includes/class-global-styles.php';
require_once BLOCKCRAFT_DIR . 'includes/class-dynamic-tags.php';
require_once BLOCKCRAFT_DIR . 'includes/class-conditions.php';
require_once BLOCKCRAFT_DIR . 'includes/class-overlays.php';
require_once BLOCKCRAFT_DIR . 'includes/class-core-blocks.php';
require_once BLOCKCRAFT_DIR . 'includes/class-block-manager.php';
require_once BLOCKCRAFT_DIR . 'includes/class-handlebars-engine.php';
require_once BLOCKCRAFT_DIR . 'includes/class-custom-block-builder.php';
require_once BLOCKCRAFT_DIR . 'includes/class-field-groups.php';
require_once BLOCKCRAFT_DIR . 'includes/class-snippet-manager.php';
require_once BLOCKCRAFT_DIR . 'includes/class-animations.php';
require_once BLOCKCRAFT_DIR . 'includes/class-admin-page.php';
require_once BLOCKCRAFT_DIR . 'includes/class-plugin.php';

register_activation_hook(
	__FILE__,
	static function () {
		$defaults_path = BLOCKCRAFT_DIR . 'config/studio-defaults.json';
		if ( ! get_option( BLOCKCRAFT_OPTION_KEY ) && file_exists( $defaults_path ) ) {
			$json = file_get_contents( $defaults_path );
			$data = is_string( $json ) ? json_decode( $json, true ) : null;
			if ( is_array( $data ) ) {
				add_option( BLOCKCRAFT_OPTION_KEY, $data );
			}
		}
	}
);

add_action(
	'plugins_loaded',
	static function () {
		Plugin::instance()->boot();
	}
);
`;
}

export function generatePluginOrchestratorPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Unified BlockCraft Pro orchestrator.
 * Single-source registration across GenerateBlocks Pro, Block Manager, Lazy Blocks Pro, and FluentSnippets.
 */
final class Plugin {
	private static ?self $instance = null;
	private array $settings = array();

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		$this->settings = $this->load_settings();
	}

	private function load_settings(): array {
		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		if ( is_array( $saved ) ) {
			return $saved;
		}
		$defaults_path = BLOCKCRAFT_DIR . 'config/studio-defaults.json';
		if ( file_exists( $defaults_path ) ) {
			$decoded = json_decode( (string) file_get_contents( $defaults_path ), true );
			if ( is_array( $decoded ) ) {
				return $decoded;
			}
		}
		return array();
	}

	public function boot(): void {
		( new CategoryRegistry( $this->settings ) )->register();
		( new FieldGroups( $this->settings ) )->register();
		( new GlobalStyles( $this->settings ) )->register();

		$dynamic_tags = new DynamicTags( $this->settings );
		$dynamic_tags->register();

		// Shared Conditions Engine used by Blocks, Navigation, Overlays, AND Code Snippets
		$conditions = new Conditions( $this->settings );
		$conditions->register();

		( new Overlays( $this->settings, $conditions ) )->register();
		( new CoreBlocks( $this->settings, $dynamic_tags ) )->register();
		( new BlockManager( $this->settings ) )->register();

		$handlebars = new HandlebarsEngine( $dynamic_tags );
		( new CustomBlockBuilder( $this->settings, $handlebars ) )->register();

		// Flat-file zero-DB Code Snippets Engine (FluentSnippets-equivalent)
		$snippet_manager = new SnippetManager( $this->settings, $conditions );
		$snippet_manager->register();

		// Lightweight Block Animations Engine (universal across all Gutenberg blocks)
		( new Animations( $this->settings ) )->register();

		// Register AdminPage unconditionally so REST API endpoints register on REST_REQUEST
		( new AdminPage( $this->settings, $snippet_manager ) )->register();

		add_action( 'wp_enqueue_scripts', array( $this, 'register_frontend_assets' ) );
		add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_assets' ) );
	}

	public function register_frontend_assets(): void {
		wp_register_style(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-frontend.js',
			array(),
			BLOCKCRAFT_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => true,
			)
		);
		wp_enqueue_style( 'blockcraft-frontend' );
	}

	public function enqueue_editor_assets(): void {
		$saved   = get_option( BLOCKCRAFT_OPTION_KEY );
		$current = is_array( $saved ) ? $saved : $this->settings;

		wp_enqueue_script(
			'blockcraft-editor',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-editor.js',
			array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-block-editor', 'wp-compose', 'wp-data', 'wp-hooks', 'wp-i18n' ),
			BLOCKCRAFT_VERSION,
			true
		);
		wp_localize_script(
			'blockcraft-editor',
			'BlockCraftEditorData',
			array(
				'version'      => BLOCKCRAFT_VERSION,
				'categories'   => $current['categories'] ?? array(),
				'globalStyles' => $current['globalStyles'] ?? array(),
				'conditions'   => $current['conditions'] ?? array(),
				'overlays'     => $current['overlays'] ?? array(),
				'assets'       => $current['assets'] ?? array(),
				'blockManager' => $current['blockManager'] ?? array(),
				'customBlocks' => $current['customBlocks'] ?? array(),
				'fieldGroups'  => $current['fieldGroups'] ?? array(),
				'animations'   => $current['animations'] ?? array(),
			)
		);
	}
}
`;
}

export function generateCategoryRegistryPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class CategoryRegistry {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_filter( 'block_categories_all', array( $this, 'register_categories' ), 10, 2 );
	}

	public function register_categories( $categories, $editor_context = null ): array {
		$categories = is_array( $categories ) ? $categories : array();
		$configured = $this->settings['categories'] ?? array();
		$existing   = wp_list_pluck( $categories, 'slug' );
		$custom     = array();

		foreach ( $configured as $cat ) {
			$slug  = sanitize_key( $cat['slug'] ?? '' );
			$title = sanitize_text_field( $cat['title'] ?? '' );
			if ( '' === $slug || '' === $title || in_array( $slug, $existing, true ) ) {
				continue;
			}
			$custom[] = array(
				'slug'  => $slug,
				'title' => $title,
				'icon'  => null,
			);
		}

		return array_merge( $custom, $categories );
	}
}
`;
}

export function generateGlobalStylesPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class GlobalStyles {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_inline_overrides' ), 20 );
		add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_preview_styles' ) );
	}

	public function enqueue_inline_overrides(): void {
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

		$cached_css = get_option( 'blockcraft_compiled_css', '' );
		$css        = is_string( $cached_css ) && '' !== trim( $cached_css )
			? $cached_css
			: self::compile_full_css( $this->settings );
		if ( '' !== $css ) {
			wp_add_inline_style( 'blockcraft-frontend', $css );
		}
	}

	public function enqueue_editor_preview_styles(): void {
		wp_enqueue_style(
			'blockcraft-editor-preview',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
			array(),
			BLOCKCRAFT_VERSION
		);

		$uploads = wp_upload_dir();
		if ( empty( $uploads['error'] ) && ! empty( $uploads['basedir'] ) && ! empty( $uploads['baseurl'] ) ) {
			$compiled_path = trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro/compiled-styles.css';
			if ( file_exists( $compiled_path ) && is_readable( $compiled_path ) ) {
				wp_enqueue_style(
					'blockcraft-editor-compiled-styles',
					trailingslashit( $uploads['baseurl'] ) . 'blockcraft-pro/compiled-styles.css',
					array( 'blockcraft-editor-preview' ),
					(string) ( @filemtime( $compiled_path ) ?: BLOCKCRAFT_VERSION )
				);
				return;
			}
		}

		$cached_css = get_option( 'blockcraft_compiled_css', '' );
		$css        = is_string( $cached_css ) && '' !== trim( $cached_css )
			? $cached_css
			: self::compile_full_css( $this->settings );
		if ( '' !== $css ) {
			wp_add_inline_style( 'blockcraft-editor-preview', $css );
		}
	}

	public static function compile_full_css( array $settings ): string {
		$parts  = array();
		$tokens = (array) ( $settings['designTokens'] ?? array() );
		if ( ! empty( $tokens ) ) {
			$token_lines = array();
			foreach ( $tokens as $token ) {
				if ( ! is_array( $token ) ) {
					continue;
				}
				$var = (string) preg_replace( '/[^a-zA-Z0-9_-]/', '', (string) ( $token['variable'] ?? '' ) );
				$val = self::sanitize_css_value( (string) ( $token['value'] ?? '' ) );
				if ( str_starts_with( $var, '--' ) && '' !== $val ) {
					$token_lines[] = sprintf( '  %s: %s;', $var, $val );
				}
			}
			if ( ! empty( $token_lines ) ) {
				$parts[] = ":root {\\n" . implode( "\\n", $token_lines ) . "\\n}";
			}
		}

		$styles = (array) ( $settings['globalStyles'] ?? array() );
		foreach ( $styles as $gs ) {
			if ( ! is_array( $gs ) ) {
				continue;
			}
			$selector = self::sanitize_css_selector( (string) ( $gs['selector'] ?? '' ) );
			if ( '' === $selector ) {
				continue;
			}

			$base_lines  = self::compile_declarations( is_array( $gs['base'] ?? null ) ? $gs['base'] : array() );
			$extra_lines = self::sanitize_custom_css_lines( (string) ( $gs['customCss'] ?? '' ) );
			$merged_base = array_merge( $base_lines, $extra_lines );
			if ( ! empty( $merged_base ) ) {
				$parts[] = $selector . " {\\n" . implode( "\\n", $merged_base ) . "\\n}";
			}

			$hover_lines = self::compile_declarations( is_array( $gs['hover'] ?? null ) ? $gs['hover'] : array() );
			if ( ! empty( $hover_lines ) ) {
				$parts[] = $selector . ':hover, ' . $selector . ":focus-visible {\\n" . implode( "\\n", $hover_lines ) . "\\n}";
			}

			$tablet_lines = self::compile_declarations( is_array( $gs['tablet'] ?? null ) ? $gs['tablet'] : array() );
			if ( ! empty( $tablet_lines ) ) {
				$parts[] = "@media (max-width: 1024px) {\\n  " . $selector . " {\\n  " . implode( "\\n  ", $tablet_lines ) . "\\n  }\\n}";
			}

			$mobile_lines = self::compile_declarations( is_array( $gs['mobile'] ?? null ) ? $gs['mobile'] : array() );
			if ( ! empty( $mobile_lines ) ) {
				$parts[] = "@media (max-width: 767px) {\\n  " . $selector . " {\\n  " . implode( "\\n  ", $mobile_lines ) . "\\n  }\\n}";
			}
		}

		return implode( "\\n\\n", $parts );
	}

	private static function compile_declarations( array $decl ): array {
		$map = array(
			'backgroundColor' => 'background-color',
			'color'           => 'color',
			'padding'         => 'padding',
			'borderRadius'    => 'border-radius',
			'border'          => 'border',
			'fontSize'        => 'font-size',
			'fontWeight'      => 'font-weight',
			'gap'             => 'gap',
			'display'         => 'display',
			'boxShadow'       => 'box-shadow',
			'transform'       => 'transform',
			'transition'      => 'transition',
		);
		$lines = array();
		foreach ( $map as $key => $prop ) {
			if ( ! isset( $decl[ $key ] ) ) {
				continue;
			}
			$val = self::sanitize_css_value( (string) $decl[ $key ] );
			if ( '' !== $val ) {
				$lines[] = sprintf( '  %s: %s;', $prop, $val );
			}
		}
		return $lines;
	}

	private static function sanitize_css_selector( string $selector ): string {
		$clean = trim( (string) preg_replace( '/[^a-zA-Z0-9._\\-\\s,:>+~\\[\\]="()]/', '', $selector ) );
		return $clean;
	}

	private static function sanitize_css_value( string $value ): string {
		$clean = str_replace( array( '{', '}', ';', '<', '>' ), '', $value );
		return trim( sanitize_text_field( $clean ) );
	}

	private static function sanitize_custom_css_lines( string $raw ): array {
		$out = array();
		foreach ( preg_split( '/\\r\\n|\\r|\\n/', $raw ) ?: array() as $line ) {
			$trimmed = trim( str_replace( array( '{', '}', '<', '>' ), '', $line ) );
			if ( '' === $trimmed || ! str_contains( $trimmed, ':' ) ) {
				continue;
			}
			if ( ! str_ends_with( $trimmed, ';' ) ) {
				$trimmed .= ';';
			}
			$out[] = '  ' . $trimmed;
		}
		return $out;
	}
}
`;
}

export function generateDynamicTagsPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class DynamicTags {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_filter( 'render_block', array( $this, 'filter_block_output' ), 15, 2 );
	}

	public function filter_block_output( $block_content, $block = array() ): string {
		$block_content = (string) $block_content;
		if ( ! str_contains( $block_content, '{{' ) ) {
			return $block_content;
		}
		return $this->resolve_string( $block_content, (int) ( get_the_ID() ?: 0 ) );
	}

	public function resolve_string( string $content, int $post_id = 0 ): string {
		$post = $post_id > 0 ? get_post( $post_id ) : get_post();

		$content = (string) preg_replace_callback(
			'~\\{\\{(post_meta|user_meta|option_meta|term_meta)\\s+key=["\\\']([^"\\\']+)["\\\']\\}\\}~',
			static function ( array $m ) use ( $post ): string {
				$source = $m[1];
				$key    = sanitize_key( $m[2] );
				if ( 'post_meta' === $source && $post ) {
					$val = get_post_meta( $post->ID, $key, true );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'user_meta' === $source && is_user_logged_in() ) {
					$val = get_user_meta( get_current_user_id(), $key, true );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'option_meta' === $source ) {
					$val = get_option( $key, '' );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'term_meta' === $source ) {
					$queried = get_queried_object();
					if ( $queried instanceof \\WP_Term ) {
						$val = get_term_meta( $queried->term_id, $key, true );
						return is_scalar( $val ) ? esc_html( (string) $val ) : '';
					}
				}
				return '';
			},
			$content
		);

		$replacements = array(
			'{{post_title}}'     => $post ? esc_html( get_the_title( $post ) ) : '',
			'{{post_excerpt}}'   => $post ? wp_kses_post( get_the_excerpt( $post ) ) : '',
			'{{post_date}}'      => $post ? esc_html( (string) get_the_date( '', $post ) ) : '',
			'{{post_url}}'       => $post ? esc_url( (string) get_permalink( $post ) ) : '',
			'{{author_name}}'    => $post ? esc_html( (string) get_the_author_meta( 'display_name', (int) $post->post_author ) ) : '',
			'{{site_title}}'     => esc_html( (string) get_bloginfo( 'name' ) ),
			'{{featured_image}}' => $post ? esc_url( (string) get_the_post_thumbnail_url( $post, 'large' ) ) : '',
		);

		$replacements = (array) apply_filters( 'blockcraft_dynamic_tags', $replacements, $post );

		return strtr( $content, $replacements );
	}
}
`;
}

export function generateConditionsPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Unified Runtime Conditions Engine shared by:
 * 1) GenerateBlocks Pro blocks & navigation items
 * 2) Overlay Panels
 * 3) FluentSnippets flat-file Code Snippets
 */
final class Conditions {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_filter( 'render_block', array( $this, 'apply_block_conditions' ), 10, 2 );
	}

	public function apply_block_conditions( $block_content, $block = array() ): string {
		$block_content = (string) $block_content;
		$block         = is_array( $block ) ? $block : array();
		$condition_id  = (string) ( $block['attrs']['bcConditionId'] ?? '' );
		if ( '' === $condition_id ) {
			return $block_content;
		}
		return $this->evaluate_by_id( $condition_id ) ? $block_content : '';
	}

	public function evaluate_by_id( string $condition_id ): bool {
		if ( '' === $condition_id ) {
			return true;
		}
		foreach ( (array) ( $this->settings['conditions'] ?? array() ) as $cond ) {
			if ( (string) ( $cond['id'] ?? '' ) === $condition_id ) {
				return $this->evaluate_condition( $cond );
			}
		}
		return true;
	}

	public function evaluate_condition( array $condition ): bool {
		$rules = is_array( $condition['rules'] ?? null ) ? $condition['rules'] : array();
		if ( empty( $rules ) ) {
			return true;
		}
		$match = ( $condition['match'] ?? 'all' ) === 'any' ? 'any' : 'all';

		foreach ( $rules as $rule ) {
			$result = $this->evaluate_rule( $rule );
			if ( 'any' === $match && $result ) {
				return true;
			}
			if ( 'all' === $match && ! $result ) {
				return false;
			}
		}
		return 'all' === $match;
	}

	private function evaluate_rule( array $rule ): bool {
		$type     = (string) ( $rule['type'] ?? '' );
		$operator = (string) ( $rule['operator'] ?? 'is' );
		$field    = (string) ( $rule['field'] ?? '' );
		$expected = (string) ( $rule['value'] ?? '' );
		$actual   = '';

		switch ( $type ) {
			case 'user_auth':
				$actual = is_user_logged_in() ? 'logged_in' : 'logged_out';
				break;
			case 'user_role':
				$user   = wp_get_current_user();
				$roles  = is_array( $user->roles ) ? $user->roles : array();
				$passed = in_array( $expected, $roles, true );
				return 'is_not' === $operator ? ! $passed : $passed;
			case 'device':
				$actual = wp_is_mobile() ? 'mobile' : 'desktop';
				break;
			case 'url_param':
				$param_key = sanitize_key( $field );
				$actual    = isset( $_GET[ $param_key ] ) ? sanitize_text_field( wp_unslash( (string) $_GET[ $param_key ] ) ) : '';
				break;
			case 'url_path':
				$actual = sanitize_text_field( wp_unslash( (string) ( $_SERVER['REQUEST_URI'] ?? '/' ) ) );
				break;
			case 'post_type':
				$actual = (string) get_post_type();
				break;
			case 'meta_compare':
				$post_id = get_the_ID();
				$actual  = $post_id ? (string) get_post_meta( (int) $post_id, sanitize_key( $field ), true ) : '';
				break;
			case 'schedule':
				$actual = current_time( 'Y-m-d' );
				break;
			case 'day_of_week':
				$actual = strtolower( current_time( 'l' ) );
				$expected = strtolower( $expected );
				break;
			default:
				return true;
		}

		switch ( $operator ) {
			case 'is':
				return $actual === $expected;
			case 'is_not':
				return $actual !== $expected;
			case 'contains':
				return '' !== $expected && str_contains( $actual, $expected );
			case 'gt':
				return (float) $actual > (float) $expected;
			case 'lt':
				return (float) $actual < (float) $expected;
			default:
				return true;
		}
	}
}
`;
}

export function generateOverlaysPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class Overlays {
	private array $settings;
	private Conditions $conditions;

	public function __construct( array $settings, Conditions $conditions ) {
		$this->settings   = $settings;
		$this->conditions = $conditions;
	}

	public function register(): void {
		add_action( 'wp_footer', array( $this, 'render_overlays' ) );
	}

	public function render_overlays(): void {
		$overlays = $this->settings['overlays'] ?? array();
		if ( empty( $overlays ) || is_admin() ) {
			return;
		}
		$rendered_any = false;

		foreach ( $overlays as $overlay ) {
			if ( empty( $overlay['enabled'] ) ) {
				continue;
			}
			if ( ! $this->conditions->evaluate_by_id( (string) ( $overlay['conditionId'] ?? '' ) ) ) {
				continue;
			}
			$rendered_any = true;
			$slug         = sanitize_title( (string) ( $overlay['slug'] ?? 'overlay' ) );
			$type         = sanitize_key( (string) ( $overlay['type'] ?? 'modal' ) );
			$trigger      = sanitize_key( (string) ( $overlay['trigger'] ?? 'click' ) );
			$trigger_val  = esc_attr( (string) ( $overlay['triggerValue'] ?? '' ) );
			$width        = esc_attr( (string) ( $overlay['width'] ?? '540px' ) );
			$close_bg     = ! empty( $overlay['closeOnBackdrop'] ) ? 'true' : 'false';
			?>
			<div
				class="bc-overlay-backdrop"
				id="bc-overlay-<?php echo esc_attr( $slug ); ?>"
				role="dialog"
				aria-modal="true"
				aria-labelledby="bc-overlay-title-<?php echo esc_attr( $slug ); ?>"
				data-bc-overlay-panel="<?php echo esc_attr( $slug ); ?>"
				data-type="<?php echo esc_attr( $type ); ?>"
				data-trigger="<?php echo esc_attr( $trigger ); ?>"
				data-trigger-value="<?php echo $trigger_val; ?>"
				data-close-backdrop="<?php echo esc_attr( $close_bg ); ?>"
				data-open="false"
			>
				<div class="bc-overlay-panel" style="width:<?php echo $width; ?>;">
					<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px;">
						<h3 id="bc-overlay-title-<?php echo esc_attr( $slug ); ?>" style="margin:0;font-size:1.125rem;font-weight:700;">
							<?php echo esc_html( (string) ( $overlay['title'] ?? '' ) ); ?>
						</h3>
						<button type="button" class="bc-overlay-close" aria-label="<?php esc_attr_e( 'Close overlay', '${config.pluginSlug}' ); ?>" style="background:transparent;border:1px solid #e2e8f0;border-radius:6px;padding:6px 10px;cursor:pointer;">
							&times;
						</button>
					</div>
					<p style="margin:0 0 18px;line-height:1.6;color:#334155;">
						<?php echo wp_kses_post( (string) ( $overlay['bodyText'] ?? '' ) ); ?>
					</p>
					<?php if ( ! empty( $overlay['ctaLabel'] ) ) : ?>
						<a href="<?php echo esc_url( (string) ( $overlay['ctaUrl'] ?? '#' ) ); ?>" class="bc-btn-primary">
							<?php echo esc_html( (string) $overlay['ctaLabel'] ); ?>
						</a>
					<?php endif; ?>
				</div>
			</div>
			<?php
		}

		if ( $rendered_any ) {
			wp_enqueue_script( 'blockcraft-frontend' );
		}
	}
}
`;
}

export function generateCoreBlocksPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class CoreBlocks {
	private array $settings;
	private DynamicTags $dynamic_tags;

	public function __construct( array $settings, DynamicTags $dynamic_tags ) {
		$this->settings     = $settings;
		$this->dynamic_tags = $dynamic_tags;
	}

	public function register(): void {
		add_action( 'init', array( $this, 'register_blocks' ) );
		add_action( 'init', array( $this, 'register_local_patterns' ), 20 );
	}

	public function register_blocks(): void {
		foreach ( (array) ( $this->settings['coreBlocks'] ?? array() ) as $block ) {
			if ( empty( $block['enabled'] ) ) {
				continue;
			}
			$slug      = sanitize_text_field( (string) ( $block['slug'] ?? '' ) );
			$short     = str_replace( '${config.pluginSlug}/', '', $slug );
			$meta_path = BLOCKCRAFT_DIR . 'blocks/' . sanitize_key( $short );

			if ( file_exists( $meta_path . '/block.json' ) ) {
				register_block_type(
					$meta_path,
					array(
						'render_callback' => array( $this, 'render_core_block' ),
					)
				);
			}
		}
	}

	public function render_core_block( $attributes, $content = '', $block = null ): string {
		$attributes = is_array( $attributes ) ? $attributes : array();
		$content    = (string) $content;
		$name       = ( is_object( $block ) && isset( $block->name ) ) ? (string) $block->name : '';
		if ( in_array( $name, array( '${config.pluginSlug}/tabs', '${config.pluginSlug}/accordion', '${config.pluginSlug}/carousel', '${config.pluginSlug}/navigation' ), true ) ) {
			wp_enqueue_script( 'blockcraft-frontend' );
		}

		$global_style = sanitize_html_class( (string) ( $attributes['globalStyle'] ?? '' ) );
		$tag          = in_array( $attributes['tagName'] ?? 'div', array( 'div', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'a' ), true )
			? (string) $attributes['tagName']
			: 'div';

		if ( '${config.pluginSlug}/query' === $name ) {
			return $this->render_query_block( $attributes, $content );
		}

		if ( '' !== $content ) {
			return $this->dynamic_tags->resolve_string( $content );
		}

		$text  = $this->dynamic_tags->resolve_string( (string) ( $attributes['content'] ?? '' ) );
		$class = trim( 'bc-block ' . $global_style );

		if ( 'a' === $tag ) {
			$url = esc_url( $this->dynamic_tags->resolve_string( (string) ( $attributes['url'] ?? '#' ) ) );
			return sprintf( '<a class="%s" href="%s">%s</a>', esc_attr( $class ), $url, wp_kses_post( $text ) );
		}

		return sprintf( '<%1$s class="%2$s">%3$s</%1$s>', tag_escape( $tag ), esc_attr( $class ), wp_kses_post( $text ) );
	}

	private function render_query_block( array $attributes, string $content ): string {
		$post_type = sanitize_key( (string) ( $attributes['postType'] ?? 'post' ) );
		$per_page  = max( 1, min( 48, (int) ( $attributes['perPage'] ?? 6 ) ) );

		$query = new \\WP_Query(
			array(
				'post_type'           => $post_type,
				'posts_per_page'      => $per_page,
				'post_status'         => 'publish',
				'ignore_sticky_posts' => true,
			)
		);

		if ( ! $query->have_posts() ) {
			return '<div class="bc-query-empty">' . esc_html__( 'No matching items found.', '${config.pluginSlug}' ) . '</div>';
		}

		$html = '<div class="bc-query-loop">';
		while ( $query->have_posts() ) {
			$query->the_post();
			$html .= $this->dynamic_tags->resolve_string( $content, (int) get_the_ID() );
		}
		wp_reset_postdata();
		$html .= '</div>';

		return $html;
	}

	public function register_local_patterns(): void {
		if ( ! function_exists( 'register_block_pattern' ) ) {
			return;
		}
		foreach ( (array) ( $this->settings['patterns'] ?? array() ) as $pat ) {
			if ( empty( $pat['enabled'] ) ) {
				continue;
			}
			register_block_pattern(
				sanitize_text_field( (string) $pat['slug'] ),
				array(
					'title'       => sanitize_text_field( (string) $pat['title'] ),
					'description' => sanitize_text_field( (string) ( $pat['description'] ?? '' ) ),
					'categories'  => array( sanitize_key( (string) ( $pat['category'] ?? 'blockcraft-layout' ) ) ),
					'content'     => (string) ( $pat['blockMarkup'] ?? '' ),
				)
			);
		}
	}
}
`;
}

export function generateBlockManagerPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class BlockManager {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_filter( 'allowed_block_types_all', array( $this, 'filter_allowed_blocks' ), 99, 2 );
		add_action( 'init', array( $this, 'unregister_disabled_patterns' ), 99 );
	}

	public function get_disabled_blocks(): array {
		$disabled = array();
		foreach ( (array) ( $this->settings['blockManager']['blocks'] ?? array() ) as $item ) {
			if ( isset( $item['enabled'] ) && false === (bool) $item['enabled'] && ! empty( $item['name'] ) ) {
				$disabled[] = sanitize_text_field( (string) $item['name'] );
			}
		}
		return array_values( array_unique( (array) apply_filters( 'blockcraft_disabled_blocks', $disabled ) ) );
	}

	public function filter_allowed_blocks( $allowed_block_types, $editor_context = null ) {
		$disabled = $this->get_disabled_blocks();
		if ( empty( $disabled ) ) {
			return $allowed_block_types;
		}
		if ( true === $allowed_block_types ) {
			$all = array_keys( \\WP_Block_Type_Registry::get_instance()->get_all_registered() );
		} elseif ( is_array( $allowed_block_types ) ) {
			$all = $allowed_block_types;
		} else {
			return $allowed_block_types;
		}
		return array_values( array_diff( $all, $disabled ) );
	}

	public function unregister_disabled_patterns(): void {
		if ( ! function_exists( 'unregister_block_pattern' ) || ! class_exists( 'WP_Block_Patterns_Registry' ) ) {
			return;
		}
		$disabled = array();
		foreach ( (array) ( $this->settings['blockManager']['corePatterns'] ?? array() ) as $pat ) {
			if ( isset( $pat['enabled'] ) && false === (bool) $pat['enabled'] && ! empty( $pat['slug'] ) ) {
				$disabled[] = sanitize_text_field( (string) $pat['slug'] );
			}
		}
		$disabled = (array) apply_filters( 'blockcraft_disabled_patterns', $disabled );
		$registry = \\WP_Block_Patterns_Registry::get_instance();
		foreach ( $disabled as $slug ) {
			if ( $registry->is_registered( $slug ) ) {
				unregister_block_pattern( $slug );
			}
		}
	}
}
`;
}

export function generateHandlebarsEnginePhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

final class HandlebarsEngine {
	private DynamicTags $dynamic_tags;

	public function __construct( DynamicTags $dynamic_tags ) {
		$this->dynamic_tags = $dynamic_tags;
	}

	public function render( string $template, array $context ): string {
		$rendered = $this->process_block( $template, $context );
		return $this->dynamic_tags->resolve_string( $rendered );
	}

	private function process_block( string $template, array $ctx ): string {
		$template = (string) preg_replace_callback(
			'~\\{\\{#each\\s+([a-zA-Z0-9_.]+)\\}\\}([\\s\\S]*?)\\{\\{/each\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$list = $this->resolve_path( $ctx, $m[1] );
				if ( ! is_array( $list ) ) {
					return '';
				}
				$out = '';
				foreach ( array_values( $list ) as $idx => $item ) {
					$child           = is_array( $item ) ? array_merge( $ctx, $item ) : array_merge( $ctx, array( 'this' => $item ) );
					$child['@index'] = $idx;
					$out            .= $this->process_block( $m[2], $child );
				}
				return $out;
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{#compare\\s+([^\\s}]+)\\s+["\\\']?(===|==|!==|!=|>=|<=|>|<)["\\\']?\\s+([^\\s}]+)\\}\\}([\\s\\S]*?)\\{\\{/compare\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$left  = $this->parse_operand( $m[1], $ctx );
				$right = $this->parse_operand( $m[3], $ctx );
				switch ( $m[2] ) {
					case '===':
						$pass = $left === $right;
						break;
					case '==':
						$pass = (string) $left === (string) $right;
						break;
					case '!==':
						$pass = $left !== $right;
						break;
					case '!=':
						$pass = (string) $left !== (string) $right;
						break;
					case '>':
						$pass = (float) $left > (float) $right;
						break;
					case '>=':
						$pass = (float) $left >= (float) $right;
						break;
					case '<':
						$pass = (float) $left < (float) $right;
						break;
					case '<=':
						$pass = (float) $left <= (float) $right;
						break;
					default:
						$pass = false;
						break;
				}
				$parts = explode( '{{else}}', $m[4], 2 );
				return $this->process_block( $pass ? $parts[0] : ( $parts[1] ?? '' ), $ctx );
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{#if\\s+([a-zA-Z0-9_.]+)\\}\\}([\\s\\S]*?)\\{\\{/if\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$val   = $this->resolve_path( $ctx, $m[1] );
				$truth = is_array( $val ) ? count( $val ) > 0 : ( is_string( $val ) ? '' !== trim( $val ) && 'false' !== strtolower( $val ) : (bool) $val );
				$parts = explode( '{{else}}', $m[2], 2 );
				return $this->process_block( $truth ? $parts[0] : ( $parts[1] ?? '' ), $ctx );
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{truncate\\s+([a-zA-Z0-9_.]+)\\s+(\\d+)\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$text = (string) ( $this->resolve_path( $ctx, $m[1] ) ?? '' );
				$max  = max( 1, (int) $m[2] );
				$len  = function_exists( 'mb_strlen' ) ? mb_strlen( $text ) : strlen( $text );
				if ( $len <= $max ) {
					return esc_html( $text );
				}
				$slice = function_exists( 'mb_substr' ) ? mb_substr( $text, 0, $max - 1 ) : substr( $text, 0, $max - 1 );
				return esc_html( rtrim( $slice ) . '…' );
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{math\\s+([^\\s}]+)\\s+["\\\']?(\\+|-|\\*|/)["\\\']?\\s+([^\\s}]+)\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$a = (float) $this->parse_operand( $m[1], $ctx );
				$b = (float) $this->parse_operand( $m[3], $ctx );
				switch ( $m[2] ) {
					case '+':
						return (string) ( $a + $b );
					case '-':
						return (string) ( $a - $b );
					case '*':
						return (string) ( $a * $b );
					case '/':
						return (string) ( 0.0 !== $b ? round( $a / $b, 2 ) : 0 );
					default:
						return '0';
				}
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{date_i18n\\s+["\\\']([^"\\\']+)["\\\']\\s+([a-zA-Z0-9_.]+)\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$raw = (string) ( $this->resolve_path( $ctx, $m[2] ) ?? '' );
				$ts  = strtotime( $raw );
				if ( false !== $ts ) {
					$formatted = wp_date( $m[1], $ts );
					return esc_html( false !== $formatted ? $formatted : $raw );
				}
				return esc_html( $raw );
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{do_shortcode\\s+["\\\']([^"\\\']+)["\\\']\\}\\}~',
			static function ( array $m ): string {
				return do_shortcode( $m[1] );
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{wp_get_attachment_image\\s+([a-zA-Z0-9_.]+)\\s+["\\\']([^"\\\']+)["\\\']\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$id = (int) ( $this->resolve_path( $ctx, $m[1] ) ?? 0 );
				return $id > 0 ? wp_get_attachment_image( $id, sanitize_key( $m[2] ) ) : '';
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{\\{\\s*([a-zA-Z0-9_.@]+)\\s*\\}\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$val = $this->resolve_path( $ctx, $m[1] );
				return is_scalar( $val ) ? wp_kses_post( (string) $val ) : '';
			},
			$template
		);

		$template = (string) preg_replace_callback(
			'~\\{\\{\\s*([a-zA-Z0-9_.@]+)\\s*\\}\\}~',
			function ( array $m ) use ( $ctx ): string {
				$val = $this->resolve_path( $ctx, $m[1] );
				if ( null === $val ) {
					return $m[0];
				}
				return is_scalar( $val ) ? esc_html( (string) $val ) : '';
			},
			$template
		);

		return $template;
	}

	private function resolve_path( array $ctx, string $path ) {
		$clean = str_starts_with( $path, 'this.' ) ? substr( $path, 5 ) : $path;
		$curr  = $ctx;
		foreach ( explode( '.', $clean ) as $part ) {
			if ( is_array( $curr ) && array_key_exists( $part, $curr ) ) {
				$curr = $curr[ $part ];
			} else {
				return null;
			}
		}
		return $curr;
	}

	private function parse_operand( string $token, array $ctx ) {
		if ( ( str_starts_with( $token, '"' ) && str_ends_with( $token, '"' ) ) || ( str_starts_with( $token, "'" ) && str_ends_with( $token, "'" ) ) ) {
			return substr( $token, 1, -1 );
		}
		return is_numeric( $token ) ? (float) $token : $this->resolve_path( $ctx, $token );
	}
}
`;
}

export function generateCustomBlockBuilderPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Lazy Blocks Pro-equivalent Custom Block Builder:
 * - 30 control types (including Posts, Taxonomy, Users, Link, Units, Token, Panel, Divider, Message, Repeater)
 * - Scoped per-block CSS & deferred JS enqueued strictly when the block renders
 * - Parent-child nesting constraints (parent) & Block Context (provides_context / uses_context)
 * - REST API Block Preloading for instant editor previews
 * - Dual output: Safe Handlebars HTML + realpath()-validated PHP Theme Templates
 */
final class CustomBlockBuilder {
	private array $settings;
	private HandlebarsEngine $handlebars;

	public function __construct( array $settings, HandlebarsEngine $handlebars ) {
		$this->settings   = $settings;
		$this->handlebars = $handlebars;
	}

	public function register(): void {
		add_action( 'init', array( $this, 'register_custom_blocks' ), 15 );
		add_filter( 'block_editor_rest_api_preload_paths', array( $this, 'preload_custom_block_data' ) );
	}

	public function preload_custom_block_data( $paths ): array {
		$paths       = is_array( $paths ) ? $paths : array();
		$has_preload = false;
		foreach ( (array) ( $this->settings['customBlocks'] ?? array() ) as $def ) {
			if ( ! empty( $def['preloadPreview'] ) ) {
				$has_preload = true;
				break;
			}
		}
		if ( $has_preload ) {
			$paths[] = '/wp/v2/types?context=view';
			$paths[] = '/wp/v2/taxonomies?context=view';
		}
		return $paths;
	}

	public function register_custom_blocks(): void {
		$uploads     = wp_upload_dir();
		$has_uploads = empty( $uploads['error'] ) && ! empty( $uploads['basedir'] ) && ! empty( $uploads['baseurl'] );

		foreach ( (array) ( $this->settings['customBlocks'] ?? array() ) as $def ) {
			$slug      = sanitize_title( (string) ( $def['slug'] ?? '' ) );
			$safe_slug = sanitize_file_name( $slug );
			$namespace = sanitize_key( (string) ( $def['namespace'] ?? '${config.pluginSlug}' ) ) ?: '${config.pluginSlug}';
			if ( '' === $slug || '' === $safe_slug ) {
				continue;
			}

			// Register scoped per-block CSS/JS handles (uploads compiled file -> bundled plugin file -> inline fallback)
			$style_handle        = null;
			$editor_style_handle = null;
			$script_handle       = null;
			$css_rel             = 'assets/custom-blocks/' . $safe_slug . '.css';
			$ed_css_rel          = 'assets/custom-blocks/' . $safe_slug . '-editor.css';
			$js_rel              = 'assets/custom-blocks/' . $safe_slug . '.js';

			$up_css    = $has_uploads ? trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '.css' : '';
			$up_ed_css = $has_uploads ? trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '-editor.css' : '';
			$up_js     = $has_uploads ? trailingslashit( $uploads['basedir'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '.js' : '';

			$inline_fe_css = trim( (string) ( $def['scopedFrontendCss'] ?? '' ) );
			$inline_ed_css = trim( (string) ( $def['scopedEditorCss'] ?? '' ) );
			$inline_fe_js  = trim( (string) ( $def['scopedFrontendJs'] ?? '' ) );

			if ( '' !== $up_css && file_exists( $up_css ) ) {
				$style_handle = 'blockcraft-cb-' . $slug;
				wp_register_style(
					$style_handle,
					trailingslashit( $uploads['baseurl'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '.css',
					array(),
					(string) ( @filemtime( $up_css ) ?: BLOCKCRAFT_VERSION )
				);
			} elseif ( file_exists( BLOCKCRAFT_DIR . $css_rel ) ) {
				$style_handle = 'blockcraft-cb-' . $slug;
				wp_register_style( $style_handle, BLOCKCRAFT_URL . $css_rel, array(), BLOCKCRAFT_VERSION );
			} elseif ( '' !== $inline_fe_css ) {
				$style_handle = 'blockcraft-cb-' . $slug;
				wp_register_style( $style_handle, false, array(), BLOCKCRAFT_VERSION );
				wp_add_inline_style( $style_handle, $inline_fe_css );
			}

			if ( '' !== $up_ed_css && file_exists( $up_ed_css ) ) {
				$editor_style_handle = 'blockcraft-cb-ed-' . $slug;
				wp_register_style(
					$editor_style_handle,
					trailingslashit( $uploads['baseurl'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '-editor.css',
					array(),
					(string) ( @filemtime( $up_ed_css ) ?: BLOCKCRAFT_VERSION )
				);
			} elseif ( file_exists( BLOCKCRAFT_DIR . $ed_css_rel ) ) {
				$editor_style_handle = 'blockcraft-cb-ed-' . $slug;
				wp_register_style( $editor_style_handle, BLOCKCRAFT_URL . $ed_css_rel, array(), BLOCKCRAFT_VERSION );
			} elseif ( '' !== $inline_ed_css ) {
				$editor_style_handle = 'blockcraft-cb-ed-' . $slug;
				wp_register_style( $editor_style_handle, false, array(), BLOCKCRAFT_VERSION );
				wp_add_inline_style( $editor_style_handle, $inline_ed_css );
			}

			if ( '' !== $up_js && file_exists( $up_js ) ) {
				$script_handle = 'blockcraft-cb-js-' . $slug;
				wp_register_script(
					$script_handle,
					trailingslashit( $uploads['baseurl'] ) . 'blockcraft-pro/custom-blocks/' . $safe_slug . '.js',
					array(),
					(string) ( @filemtime( $up_js ) ?: BLOCKCRAFT_VERSION ),
					array( 'strategy' => 'defer', 'in_footer' => true )
				);
			} elseif ( file_exists( BLOCKCRAFT_DIR . $js_rel ) ) {
				$script_handle = 'blockcraft-cb-js-' . $slug;
				wp_register_script(
					$script_handle,
					BLOCKCRAFT_URL . $js_rel,
					array(),
					BLOCKCRAFT_VERSION,
					array( 'strategy' => 'defer', 'in_footer' => true )
				);
			} elseif ( '' !== $inline_fe_js ) {
				$script_handle = 'blockcraft-cb-js-' . $slug;
				wp_register_script( $script_handle, false, array(), BLOCKCRAFT_VERSION, true );
				wp_add_inline_script( $script_handle, $inline_fe_js );
			}

			$attributes = array(
				'bcConditionId' => array( 'type' => 'string', 'default' => '' ),
			);

			foreach ( (array) ( $def['controls'] ?? array() ) as $ctrl ) {
				$key  = sanitize_key( (string) ( $ctrl['name'] ?? '' ) );
				$type = (string) ( $ctrl['type'] ?? 'text' );
				if ( '' === $key || in_array( $type, array( 'panel', 'divider', 'message' ), true ) ) {
					continue;
				}
				switch ( $type ) {
					case 'number':
					case 'range':
						$schema_type = 'number';
						$default_val = (float) ( $ctrl['defaultValue'] ?? 0 );
						break;
					case 'toggle':
					case 'checkbox':
						$schema_type = 'boolean';
						$default_val = filter_var( $ctrl['defaultValue'] ?? false, FILTER_VALIDATE_BOOLEAN );
						break;
					case 'repeater':
					case 'gallery':
					case 'token':
						$schema_type = 'array';
						$default_val = array();
						break;
					default:
						$schema_type = 'string';
						$default_val = (string) ( $ctrl['defaultValue'] ?? '' );
						break;
				}
				$attributes[ $key ] = array( 'type' => $schema_type, 'default' => $default_val );
			}

			$args = array(
				'api_version'     => 3,
				'title'           => sanitize_text_field( (string) ( $def['title'] ?? $slug ) ),
				'category'        => sanitize_key( (string) ( $def['category'] ?? 'blockcraft-custom' ) ),
				'description'     => sanitize_text_field( (string) ( $def['description'] ?? '' ) ),
				'keywords'        => array_map( 'sanitize_text_field', (array) ( $def['keywords'] ?? array() ) ),
				'attributes'      => $attributes,
				'supports'        => array(
					'align'           => ! empty( $def['supportsAlign'] ),
					'anchor'          => ! empty( $def['supportsAnchor'] ),
					'customClassName' => ! empty( $def['supportsCustomClassName'] ),
				),
				'render_callback' => function ( $attrs, $content = '', $block = null ) use ( $def, $style_handle, $script_handle ): string {
					if ( $style_handle ) {
						wp_enqueue_style( $style_handle );
					}
					if ( $script_handle ) {
						wp_enqueue_script( $script_handle );
					}
					return $this->render_custom_block( $def, is_array( $attrs ) ? $attrs : array(), (string) $content, $block );
				},
			);

			if ( $editor_style_handle ) {
				$args['editor_style'] = $editor_style_handle;
			}

			if ( ! empty( $def['allowedParentBlocks'] ) && is_array( $def['allowedParentBlocks'] ) ) {
				$args['parent'] = array_map( 'sanitize_text_field', $def['allowedParentBlocks'] );
			}
			if ( ! empty( $def['usesContext'] ) && is_array( $def['usesContext'] ) ) {
				$args['uses_context'] = array_map( 'sanitize_text_field', $def['usesContext'] );
			}
			if ( ! empty( $def['providesContext'] ) && is_string( $def['providesContext'] ) ) {
				$provides = array();
				foreach ( explode( ',', $def['providesContext'] ) as $pair ) {
					$parts = array_map( 'trim', explode( ':', $pair, 2 ) );
					if ( count( $parts ) === 2 && '' !== $parts[0] && '' !== $parts[1] ) {
						$provides[ sanitize_text_field( $parts[0] ) ] = sanitize_key( $parts[1] );
					}
				}
				if ( ! empty( $provides ) ) {
					$args['provides_context'] = $provides;
				}
			}

			register_block_type( $namespace . '/' . $slug, $args );
		}
	}

	private function render_custom_block( array $def, array $attributes, string $content, $block = null ): string {
		$output_method = (string) ( $def['outputMethod'] ?? 'handlebars' );
		$slug          = sanitize_title( (string) ( $def['slug'] ?? '' ) );

		if ( 'php-theme' === $output_method ) {
			$template_file = $this->locate_safe_theme_template( $slug );
			if ( null !== $template_file ) {
				ob_start();
				include $template_file;
				return (string) ob_get_clean();
			}
		}

		$template = (string) ( $def['handlebarsTemplate'] ?? '' );
		$context  = array_merge( $attributes, array( 'inner_blocks' => $content ) );
		return $this->handlebars->render( $template, $context );
	}

	private function locate_safe_theme_template( string $slug ): ?string {
		$safe_slug  = sanitize_file_name( $slug );
		$candidates = array(
			trailingslashit( get_stylesheet_directory() ) . 'blockcraft-blocks/' . $safe_slug . '/block.php',
			trailingslashit( get_template_directory() ) . 'blockcraft-blocks/' . $safe_slug . '/block.php',
			BLOCKCRAFT_DIR . 'theme-templates-starter/blockcraft-blocks/' . $safe_slug . '/block.php',
		);
		foreach ( $candidates as $candidate ) {
			$real = realpath( $candidate );
			if ( false !== $real && is_readable( $real ) ) {
				return $real;
			}
		}
		return null;
	}
}
`;
}

export function generateFieldGroupsPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Lazy Blocks Pro-grade Custom Post Meta Field Groups:
 * - Registers REST-exposed post meta synced automatically to Dynamic Tags
 * - Renders conditional-logic-aware meta boxes inside the post editor
 */
final class FieldGroups {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		add_action( 'init', array( $this, 'register_meta_fields' ) );
		add_action( 'add_meta_boxes', array( $this, 'register_meta_boxes' ) );
		add_action( 'save_post', array( $this, 'save_meta_boxes' ) );
	}

	public function register_meta_fields(): void {
		foreach ( (array) ( $this->settings['fieldGroups'] ?? array() ) as $group ) {
			$post_types   = (array) ( $group['postTypes'] ?? array( 'post' ) );
			$show_in_rest = ! empty( $group['showInRest'] );

			foreach ( $post_types as $post_type ) {
				foreach ( (array) ( $group['fields'] ?? array() ) as $field ) {
					$key = sanitize_key( (string) ( $field['metaKey'] ?? '' ) );
					if ( '' === $key ) {
						continue;
					}
					$raw_type = (string) ( $field['type'] ?? 'string' );
					if ( 'number' === $raw_type ) {
						$meta_type = 'number';
					} elseif ( 'boolean' === $raw_type ) {
						$meta_type = 'boolean';
					} else {
						$meta_type = 'string';
					}
					register_post_meta(
						sanitize_key( (string) $post_type ),
						$key,
						array(
							'type'              => $meta_type,
							'single'            => true,
							'show_in_rest'      => $show_in_rest,
							'default'           => $field['defaultValue'] ?? '',
							'sanitize_callback' => static function ( $val ) {
								return is_scalar( $val ) ? sanitize_text_field( (string) $val ) : '';
							},
							'auth_callback'     => static function (): bool {
								return current_user_can( 'edit_posts' );
							},
						)
					);
				}
			}
		}
	}

	public function register_meta_boxes(): void {
		foreach ( (array) ( $this->settings['fieldGroups'] ?? array() ) as $group ) {
			$slug       = sanitize_key( (string) ( $group['slug'] ?? 'group' ) );
			$title      = sanitize_text_field( (string) ( $group['title'] ?? 'Custom Fields' ) );
			$post_types = (array) ( $group['postTypes'] ?? array( 'post' ) );

			foreach ( $post_types as $post_type ) {
				add_meta_box(
					'bc_fg_' . $slug,
					$title,
					function ( $post ) use ( $group, $slug ): void {
						wp_nonce_field( 'bc_save_fg_' . $slug, 'bc_fg_nonce_' . $slug );
						echo '<div class="bc-meta-group" data-group="' . esc_attr( $slug ) . '" style="display:grid;gap:12px;">';
						foreach ( (array) ( $group['fields'] ?? array() ) as $field ) {
							$key   = sanitize_key( (string) ( $field['metaKey'] ?? '' ) );
							$val   = get_post_meta( $post->ID, $key, true );
							$logic = ! empty( $field['conditionalLogic']['enabled'] ) ? wp_json_encode( $field['conditionalLogic'] ) : '';
							echo '<label class="bc-meta-field" data-meta-key="' . esc_attr( $key ) . '" data-logic="' . esc_attr( (string) $logic ) . '" style="display:block;"><strong>' . esc_html( (string) ( $field['label'] ?? $key ) ) . '</strong><br/>';
							echo '<input type="text" data-bc-meta-input="' . esc_attr( $key ) . '" name="bc_meta[' . esc_attr( $key ) . ']" value="' . esc_attr( (string) $val ) . '" class="widefat" style="margin-top:4px;" />';
							echo '</label>';
						}
						echo '</div>';
					},
					sanitize_key( (string) $post_type ),
					'normal',
					'default'
				);
			}
		}
	}

	public function save_meta_boxes( $post_id ): void {
		$post_id = (int) $post_id;
		if ( $post_id <= 0 || ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}
		if ( empty( $_POST['bc_meta'] ) || ! is_array( $_POST['bc_meta'] ) ) {
			return;
		}
		foreach ( (array) ( $this->settings['fieldGroups'] ?? array() ) as $group ) {
			$slug  = sanitize_key( (string) ( $group['slug'] ?? 'group' ) );
			$nonce = isset( $_POST[ 'bc_fg_nonce_' . $slug ] ) ? sanitize_text_field( wp_unslash( (string) $_POST[ 'bc_fg_nonce_' . $slug ] ) ) : '';
			if ( ! wp_verify_nonce( $nonce, 'bc_save_fg_' . $slug ) ) {
				continue;
			}
			foreach ( (array) ( $group['fields'] ?? array() ) as $field ) {
				$key = sanitize_key( (string) ( $field['metaKey'] ?? '' ) );
				if ( isset( $_POST['bc_meta'][ $key ] ) ) {
					update_post_meta( $post_id, $key, sanitize_text_field( wp_unslash( (string) $_POST['bc_meta'][ $key ] ) ) );
				}
			}
		}
	}
}
`;
}
