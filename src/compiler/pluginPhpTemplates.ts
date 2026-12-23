import { GlobalStyle, StudioConfig, StyleDeclarations } from '../types/plugin';
import {
  compileSingleBlockThemeCss,
  generateBuiltinThemesAndAlignmentCss,
} from '../data/blockThemes';
import {
  ESSENTIAL_BLOCKS_INTERACTIVE_SLUGS,
  ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS,
} from '../data/essentialBlocks';
import { GUTENKIT_BLOCKS } from '../data/gutenkitBlocks';
import { OTTER_PRO_BLOCKS } from '../data/otterProBlocks';
import { generateEssentialBlocksPhpMethods } from './pluginEssentialBlocksTemplates';
import {
  GUTENKIT_INTERACTIVE_SLUGS,
  generateGutenKitRenderMethodsPhp,
} from './pluginGutenKitTemplates';
import {
  OTTER_INTERACTIVE_SLUGS,
  generateOtterProRenderMethodsPhp,
} from './pluginOtterProTemplates';

const GUTENKIT_ALL_SHORT_SLUGS = GUTENKIT_BLOCKS.map((b) =>
  b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug
);
const OTTER_ALL_SHORT_SLUGS = OTTER_PRO_BLOCKS.map((b) =>
  b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug
);

function sanitizeBuildCssValue(val: string): string {
  return String(val || '')
    .replace(/<\/?style\b[^>]*>/gi, '')
    .replace(/<\/?script\b[^>]*>/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/-moz-binding\s*:/gi, '')
    .replace(/behavior\s*:/gi, '');
}

function sanitizeBuildCssSelector(sel: string): string {
  return sanitizeBuildCssValue(sel).replace(/[{};]/g, '').trim() || '.bc-style';
}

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
    .map((k) => `  ${map[k]}: ${sanitizeBuildCssValue(String(decl[k])).replace(/[;{}]/g, '').trim()};`)
    .join('\n');
}

export function compileGlobalStylesCss(config: StudioConfig): string {
  const tokenLines = config.designTokens
    .map((t) => {
      const safeVar = String(t.variable || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const varName = safeVar.startsWith('--') ? safeVar : `--${safeVar.replace(/^-+/, '')}`;
      const safeVal = sanitizeBuildCssValue(String(t.value || '')).replace(/[;{}]/g, '').trim();
      return safeVar ? `  ${varName}: ${safeVal};` : '';
    })
    .filter(Boolean)
    .join('\n');

  const styleRules = config.globalStyles
    .map((gs: GlobalStyle) => {
      const blocks: string[] = [];
      const safeSel = sanitizeBuildCssSelector(gs.selector);
      const safeName = String(gs.name || '').replace(/\*\//g, '* /');
      const baseCss = compileDeclarationsToCss(gs.base);
      const extraCss = sanitizeBuildCssValue(gs.customCss)
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `  ${l}`)
        .join('\n');

      if (baseCss || extraCss) {
        blocks.push(`${safeSel} {\n${[baseCss, extraCss].filter(Boolean).join('\n')}\n}`);
      }
      const hoverCss = compileDeclarationsToCss(gs.hover);
      if (hoverCss) {
        blocks.push(`${safeSel}:hover,\n${safeSel}:focus-visible {\n${hoverCss}\n}`);
      }
      const tabletCss = compileDeclarationsToCss(gs.tablet);
      if (tabletCss) {
        blocks.push(`@media (max-width: 1024px) {\n  ${safeSel} {\n${tabletCss
          .split('\n')
          .map((l) => `  ${l}`)
          .join('\n')}\n  }\n}`);
      }
      const mobileCss = compileDeclarationsToCss(gs.mobile);
      if (mobileCss) {
        blocks.push(`@media (max-width: 767px) {\n  ${safeSel} {\n${mobileCss
          .split('\n')
          .map((l) => `  ${l}`)
          .join('\n')}\n  }\n}`);
      }
      return `/* Global Style: ${safeName} */\n${blocks.join('\n\n')}`;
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
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border-bottom: 1px solid var(--bc-border, #e2e8f0);
}

.bc-tabs__trigger {
  appearance: none;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  min-height: 44px;
  padding: 0.625rem 1rem;
  font-weight: 500;
  white-space: nowrap;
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
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 0;
  background: transparent;
  border: 0;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.bc-carousel__track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(min(260px, 82vw), 1fr);
  gap: 1.25rem;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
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
  padding: max(1rem, env(safe-area-inset-top, 0px)) max(1rem, env(safe-area-inset-right, 0px)) max(1rem, env(safe-area-inset-bottom, 0px)) max(1rem, env(safe-area-inset-left, 0px));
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
  max-height: 92dvh;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 1.5rem;
  box-sizing: border-box;
}

.bc-overlay-backdrop[data-type="drawer"] .bc-overlay-panel {
  height: 100vh;
  height: 100dvh;
  max-height: 100vh;
  max-height: 100dvh;
  border-radius: 0;
  padding-top: max(1.25rem, env(safe-area-inset-top, 0px));
  padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));
}

@media (max-width: 480px) {
  .bc-overlay-panel {
    padding: 1.125rem;
  }
}

@media (max-height: 500px) and (orientation: landscape) {
  .bc-overlay-backdrop {
    padding: 0.5rem;
  }
  .bc-overlay-panel {
    max-height: 94dvh;
    padding: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .bc-carousel__track {
    scroll-behavior: auto;
  }
}

${generateBuiltinThemesAndAlignmentCss()}
${(config.blockThemes || []).length > 0 ? `\n/* BlockCraft Pro v${config.pluginVersion} — Bundled Custom Block Themes */\n${(config.blockThemes || []).map((t) => compileSingleBlockThemeCss({ ...t, isBuiltIn: false })).join('\n\n')}\n` : ''}`;
}

export function generateMainPluginPhp(config: StudioConfig): string {
  return `<?php
/**
 * Plugin Name:       ${config.pluginName}
 * Plugin URI:        https://blockcraft.local/
 * Description:       Unified WordPress ${config.wpTestedUpTo} suite combining 73 live Gutenberg Block API v3 blocks (50 Essential Blocks + 23 Unique BlockCraft blocks with 3-Tab Inspector & 8 Built-In + Custom Block Themes), Companion Module Hub (ProSliders & FormaForge via Google Drive), Responsive Mega Menu, Block Manager, Lazy Blocks Pro, Flat-File Snippets, Block Animations, Frontend Performance Controls, and Google Drive Auto-Updates.
 * Version:           ${config.pluginVersion}
 * Requires at least: ${config.wpRequiresAtLeast}
 * Tested up to:      ${config.wpTestedUpTo}
 * Requires PHP:      ${config.phpRequires}
 * Author:            BlockCraft Pro Studio
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       ${config.pluginSlug}
 * Update URI:        https://drive.google.com/${config.pluginSlug}-pro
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

require_once BLOCKCRAFT_DIR . 'includes/class-performance.php';
require_once BLOCKCRAFT_DIR . 'includes/class-category-registry.php';
require_once BLOCKCRAFT_DIR . 'includes/class-global-styles.php';
require_once BLOCKCRAFT_DIR . 'includes/class-dynamic-tags.php';
require_once BLOCKCRAFT_DIR . 'includes/class-conditions.php';
require_once BLOCKCRAFT_DIR . 'includes/class-overlays.php';
require_once BLOCKCRAFT_DIR . 'includes/class-mega-menu.php';
require_once BLOCKCRAFT_DIR . 'includes/class-core-blocks.php';
require_once BLOCKCRAFT_DIR . 'includes/class-block-manager.php';
require_once BLOCKCRAFT_DIR . 'includes/class-handlebars-engine.php';
require_once BLOCKCRAFT_DIR . 'includes/class-custom-block-builder.php';
require_once BLOCKCRAFT_DIR . 'includes/class-field-groups.php';
require_once BLOCKCRAFT_DIR . 'includes/class-snippet-manager.php';
require_once BLOCKCRAFT_DIR . 'includes/class-animations.php';
require_once BLOCKCRAFT_DIR . 'includes/class-updater.php';
require_once BLOCKCRAFT_DIR . 'includes/class-companion-hub.php';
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
				add_option( BLOCKCRAFT_OPTION_KEY, $data, '', false );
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
	private ?Performance $performance = null;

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
		// Performance & Core Web Vitals engine (safe wins ON, aggressive toggles OFF)
		$this->performance = new Performance( $this->settings );
		$this->performance->register();

		( new CategoryRegistry( $this->settings ) )->register();
		( new FieldGroups( $this->settings ) )->register();
		( new GlobalStyles( $this->settings ) )->register();

		$dynamic_tags = new DynamicTags( $this->settings );
		$dynamic_tags->register();

		// Shared Conditions Engine used by Blocks, Navigation, Overlays, AND Code Snippets
		$conditions = new Conditions( $this->settings );
		$conditions->register();

		( new Overlays( $this->settings, $conditions ) )->register();
		// Responsive Mega Menu (disabled by default; leaves active theme navigation untouched until enabled)
		( new MegaMenu( $this->settings, $conditions ) )->register();
		( new CoreBlocks( $this->settings, $dynamic_tags ) )->register();
		( new BlockManager( $this->settings ) )->register();

		$handlebars = new HandlebarsEngine( $dynamic_tags );
		( new CustomBlockBuilder( $this->settings, $handlebars ) )->register();

		// Flat-file zero-DB Code Snippets Engine (FluentSnippets-equivalent)
		$snippet_manager = new SnippetManager( $this->settings, $conditions );
		$snippet_manager->register();

		// Lightweight Block Animations Engine (universal across all Gutenberg blocks)
		( new Animations( $this->settings ) )->register();

		// Self-hosted Google Drive Auto-Updater (admin, cron & authenticated REST only; zero frontend cost)
		( new Updater( $this->settings ) )->register();

		// Companion Module Hub for ProSliders & FormaForge Forms via Google Drive (admin & authenticated REST only)
		( new CompanionHub( $this->settings ) )->register();

		// Register AdminPage unconditionally so REST API endpoints register on REST_REQUEST
		( new AdminPage( $this->settings, $snippet_manager ) )->register();

		// Register BlockCraft universal attributes server-side across all Gutenberg blocks so
		// ServerSideRender (/wp/v2/block-renderer/*) never fails validation on third-party or
		// companion blocks (e.g. ProSliders, FormaForge Forms).
		add_filter( 'register_block_type_args', array( $this, 'register_universal_block_attributes' ), 999, 2 );
		add_filter( 'rest_pre_dispatch', array( $this, 'guard_block_renderer_attributes' ), 10, 3 );

		add_filter( 'body_class', array( $this, 'add_theme_compat_body_classes' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_frontend_assets' ), 25 );
		add_action( 'enqueue_block_assets', array( $this, 'enqueue_editor_iframe_assets' ) );
		add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_assets' ) );
	}

	/**
	 * Inspect the active WordPress theme, parent theme, theme.json presence, and page builders
	 * for live diagnostics in WP Admin -> Settings -> Theme Compatibility.
	 */
	public static function detect_theme_environment(): array {
		$theme        = function_exists( 'wp_get_theme' ) ? wp_get_theme() : null;
		$theme_name   = $theme ? (string) $theme->get( 'Name' ) : 'Unknown Theme';
		$theme_slug   = $theme ? strtolower( (string) $theme->get_stylesheet() ) : '';
		$parent_slug  = $theme ? strtolower( (string) $theme->get_template() ) : '';
		$has_tjson    = function_exists( 'wp_theme_has_theme_json' ) && wp_theme_has_theme_json();
		$is_block_thm = function_exists( 'wp_is_block_theme' ) && wp_is_block_theme();

		$builders = array();
		if ( defined( 'ELEMENTOR_VERSION' ) ) {
			$builders[] = 'Elementor ' . (string) ELEMENTOR_VERSION;
		}
		if ( defined( 'ET_BUILDER_VERSION' ) || function_exists( 'et_setup_theme' ) || 'divi' === $parent_slug ) {
			$builders[] = 'Divi';
		}
		if ( defined( 'BRICKS_VERSION' ) || 'bricks' === $parent_slug ) {
			$builders[] = 'Bricks';
		}
		if ( defined( 'FUSION_BUILDER_VERSION' ) || 'avada' === $parent_slug ) {
			$builders[] = 'Avada / Fusion Builder';
		}
		if ( class_exists( 'WooCommerce' ) ) {
			$builders[] = 'WooCommerce';
		}

		$master_slugs = array( 'astra', 'kadence', 'generatepress', 'blocksy', 'neve' );
		$woo_slugs    = array( 'oceanwp', 'storefront', 'avada', 'flatsome', 'woodmart' );
		$builder_thm  = array( 'divi', 'hello-elementor', 'bricks' );

		$family = 'Standard WordPress Theme';
		if ( $is_block_thm ) {
			$family = 'Block / FSE Theme';
		} elseif ( in_array( $parent_slug, $builder_thm, true ) || in_array( $theme_slug, $builder_thm, true ) ) {
			$family = 'Page Builder Theme';
		} elseif ( in_array( $parent_slug, $master_slugs, true ) || in_array( $theme_slug, $master_slugs, true ) ) {
			$family = 'Master Classic Theme';
		} elseif ( in_array( $parent_slug, $woo_slugs, true ) || in_array( $theme_slug, $woo_slugs, true ) ) {
			$family = 'Classic / WooCommerce Theme';
		}

		return array(
			'themeName'        => $theme_name,
			'themeSlug'        => $theme_slug,
			'parentSlug'       => $parent_slug,
			'family'           => $family,
			'isBlockTheme'     => $is_block_thm,
			'hasThemeJson'     => $has_tjson,
			'detectedBuilders' => $builders,
		);
	}

	/**
	 * Output lightweight body classes reflecting active Theme Compatibility settings.
	 */
	public function add_theme_compat_body_classes( array $classes ): array {
		$compat = is_array( $this->settings['themeCompat'] ?? null ) ? $this->settings['themeCompat'] : array();
		$mode   = (string) ( $compat['isolationMode'] ?? 'balanced' );
		$classes[] = 'strict' === $mode ? 'bc-theme-compat-strict' : 'bc-theme-compat-balanced';
		if ( ! isset( $compat['inheritThemeJsonTokens'] ) || ! empty( $compat['inheritThemeJsonTokens'] ) ) {
			$classes[] = 'bc-theme-json-bridge';
		}
		if ( ! isset( $compat['themeAwareAlignment'] ) || ! empty( $compat['themeAwareAlignment'] ) ) {
			$classes[] = 'bc-theme-align-compat';
		}
		if ( ! isset( $compat['wpautopGuard'] ) || ! empty( $compat['wpautopGuard'] ) ) {
			$classes[] = 'bc-wpautop-guard';
		}
		return array_values( array_unique( $classes ) );
	}

	/**
	 * Permanently register BlockCraft's universal editor attributes (animations & conditions)
	 * on every server-registered block type to prevent REST block-renderer schema rejections.
	 */
	public function register_universal_block_attributes( array $args, string $block_type = '' ): array {
		if ( ! isset( $args['attributes'] ) || ! is_array( $args['attributes'] ) ) {
			$args['attributes'] = array();
		}

		$universal = array(
			'bcAnimation'       => array(
				'type'    => 'object',
				'default' => array(),
			),
			'bcConditionId'     => array(
				'type'    => 'string',
				'default' => '',
			),
			'bcInlineCondition' => array(
				'type'    => 'string',
				'default' => '',
			),
			'bcConditionInvert' => array(
				'type'    => 'boolean',
				'default' => false,
			),
		);

		foreach ( $universal as $attr_key => $schema ) {
			if ( ! array_key_exists( $attr_key, $args['attributes'] ) ) {
				$args['attributes'][ $attr_key ] = $schema;
			}
		}

		return $args;
	}

	/**
	 * Defense-in-depth guard for /wp/v2/block-renderer/* requests in case a third-party block
	 * mutates its schema after registration and omits BlockCraft universal attributes.
	 */
	public function guard_block_renderer_attributes( $result, $server, $request ) {
		if ( ! ( $request instanceof \\WP_REST_Request ) ) {
			return $result;
		}
		$route = (string) $request->get_route();
		if ( 0 !== strpos( $route, '/wp/v2/block-renderer/' ) ) {
			return $result;
		}

		$attrs = $request->get_param( 'attributes' );
		if ( ! is_array( $attrs ) || empty( $attrs ) ) {
			return $result;
		}

		$block_name = ltrim( substr( $route, strlen( '/wp/v2/block-renderer/' ) ), '/' );
		$block_type = class_exists( '\\WP_Block_Type_Registry' )
			? \\WP_Block_Type_Registry::get_instance()->get_registered( $block_name )
			: null;
		$registered_attrs = ( $block_type && method_exists( $block_type, 'get_attributes' ) )
			? $block_type->get_attributes()
			: array();

		$changed = false;
		foreach ( array( 'bcAnimation', 'bcConditionId', 'bcInlineCondition', 'bcConditionInvert' ) as $key ) {
			if ( array_key_exists( $key, $attrs ) && ! array_key_exists( $key, $registered_attrs ) ) {
				unset( $attrs[ $key ] );
				$changed = true;
			}
		}

		if ( $changed ) {
			$request->set_param( 'attributes', $attrs );
		}

		return $result;
	}

	public function register_frontend_assets(): void {
		$defer_args = array(
			'strategy'  => 'defer',
			'in_footer' => true,
		);

		wp_register_script(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-frontend.js',
			array(),
			BLOCKCRAFT_VERSION,
			$defer_args
		);

		$compat = is_array( $this->settings['themeCompat'] ?? null ) ? $this->settings['themeCompat'] : array();
		$compat_runtime = array(
			'enableBodyPortals'   => ! isset( $compat['enableBodyPortals'] ) || ! empty( $compat['enableBodyPortals'] ),
			'dynamicRehydration'  => ! isset( $compat['dynamicRehydration'] ) || ! empty( $compat['dynamicRehydration'] ),
			'themeAwareAlignment' => ! isset( $compat['themeAwareAlignment'] ) || ! empty( $compat['themeAwareAlignment'] ),
			'stickyOffsetMode'    => ( 'custom' === (string) ( $compat['stickyOffsetMode'] ?? 'auto' ) ) ? 'custom' : 'auto',
			'stickyOffsetPx'      => max( 0, min( 200, (int) ( $compat['stickyOffsetPx'] ?? 0 ) ) ),
		);
		wp_add_inline_script(
			'blockcraft-frontend',
			'window.BlockCraftCompat=' . wp_json_encode( $compat_runtime ) . ';',
			'before'
		);

		wp_register_style(
			'blockcraft-theme-shield',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-theme-shield.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);

		wp_register_style(
			'blockcraft-eb',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-eb.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-eb',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-eb.js',
			array(),
			BLOCKCRAFT_VERSION,
			$defer_args
		);

		wp_register_style(
			'blockcraft-gutenkit',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-gutenkit.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-gutenkit',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-gutenkit.js',
			array(),
			BLOCKCRAFT_VERSION,
			$defer_args
		);

		wp_register_style(
			'blockcraft-otter',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-otter.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-otter',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-otter.js',
			array(),
			BLOCKCRAFT_VERSION,
			$defer_args
		);

		if ( null !== $this->performance ) {
			$this->performance->route_frontend_css();
		} else {
			wp_enqueue_style(
				'blockcraft-frontend',
				BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
				array(),
				BLOCKCRAFT_VERSION
			);
			wp_enqueue_style( 'blockcraft-theme-shield' );
		}
	}

	public function enqueue_editor_iframe_assets(): void {
		if ( ! is_admin() ) {
			return;
		}
		wp_enqueue_style(
			'blockcraft-frontend',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-frontend.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-theme-shield',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-theme-shield.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-eb',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-eb.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-gutenkit',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-gutenkit.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-otter',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-otter.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-megamenu',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-megamenu.css',
			array( 'blockcraft-frontend' ),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-animations',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-animations.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_enqueue_style(
			'blockcraft-editor-canvas',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-editor.css',
			array( 'blockcraft-frontend', 'blockcraft-theme-shield', 'blockcraft-eb', 'blockcraft-gutenkit', 'blockcraft-otter' ),
			BLOCKCRAFT_VERSION
		);
		$compiled_global = get_option( 'blockcraft_compiled_css', '' );
		if ( is_string( $compiled_global ) && '' !== trim( $compiled_global ) ) {
			wp_add_inline_style( 'blockcraft-frontend', $compiled_global );
		}
	}

	public function enqueue_editor_assets(): void {
		$current = $this->settings;

		wp_enqueue_script(
			'blockcraft-editor',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-editor.js',
			array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-block-editor', 'wp-server-side-render', 'wp-compose', 'wp-data', 'wp-dom-ready', 'wp-hooks', 'wp-i18n' ),
			BLOCKCRAFT_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => true,
			)
		);
		wp_localize_script(
			'blockcraft-editor',
			'BlockCraftEditorData',
			array(
				'version'         => BLOCKCRAFT_VERSION,
				'pluginSlug'      => '${config.pluginSlug}',
				'categories'      => $current['categories'] ?? array(),
				'globalStyles'    => $current['globalStyles'] ?? array(),
				'conditions'      => $current['conditions'] ?? array(),
				'overlays'        => $current['overlays'] ?? array(),
				'assets'          => $current['assets'] ?? array(),
				'blockManager'    => $current['blockManager'] ?? array(),
				'customBlocks'    => $current['customBlocks'] ?? array(),
				'fieldGroups'     => $current['fieldGroups'] ?? array(),
				'animations'      => $current['animations'] ?? array(),
				'megaMenu'        => $current['megaMenu'] ?? array(),
				'megaMenuPresets' => MegaMenu::get_style_presets(),
				'blockThemes'     => isset( $current['blockThemes'] ) && is_array( $current['blockThemes'] ) ? array_values( $current['blockThemes'] ) : array(),
				'restUrl'         => esc_url_raw( rest_url( '${config.pluginSlug}/v1' ) ),
				'nonce'           => wp_create_nonce( 'wp_rest' ),
				'canManageThemes' => current_user_can( 'edit_theme_options' ) || current_user_can( 'manage_options' ),
				'performance'     => $current['performance'] ?? array(),
				'hasWooCommerce'  => class_exists( 'WooCommerce' ),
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
		// Frontend CSS delivery is routed centrally by Performance::route_frontend_css()
		// to eliminate duplicate stylesheets and wasted upload-directory checks when empty.
		add_action( 'enqueue_block_editor_assets', array( $this, 'enqueue_editor_preview_styles' ) );
	}

	public static function minify_css( string $css ): string {
		if ( '' === $css ) {
			return '';
		}
		$strings = array();
		$out     = (string) preg_replace_callback(
			'~"(?:\\\\.|[^"\\\\])*"|\\'(?:\\\\.|[^\\'\\\\])*\\'~',
			static function ( array $m ) use ( &$strings ): string {
				$idx             = count( $strings );
				$strings[ $idx ] = $m[0];
				return '__BC_CSS_STR_' . $idx . '__';
			},
			$css
		);
		$out = (string) preg_replace( '~\\/\\*[\\s\\S]*?\\*\\/~', '', $out );
		$out = (string) preg_replace( '~\\s+~', ' ', $out );
		$out = (string) preg_replace( '~\\s*([{}:;,>~])\\s*~', '$1', $out );
		$out = (string) preg_replace( '~(^|[\\s(,])(and|or|not)\\(~i', '$1$2 (', $out );
		$out = str_replace( ';}', '}', $out );
		if ( ! empty( $strings ) ) {
			$out = (string) preg_replace_callback(
				'~__BC_CSS_STR_(\\d+)__~',
				static function ( array $m ) use ( $strings ): string {
					return $strings[ (int) $m[1] ] ?? '';
				},
				$out
			);
		}
		return trim( $out );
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

		$themes = isset( $settings['blockThemes'] ) && is_array( $settings['blockThemes'] ) ? $settings['blockThemes'] : array();
		if ( ! empty( $themes ) ) {
			$themes_css = self::compile_block_themes_css( $themes );
			if ( '' !== $themes_css ) {
				$parts[] = $themes_css;
			}
		}

		return implode( "\\n\\n", $parts );
	}

	public static function compile_block_themes_css( array $themes ): string {
		$shadows = array(
			'none'     => 'none',
			'soft'     => '0 6px 20px rgba(15, 23, 42, 0.07)',
			'elevated' => '0 14px 34px rgba(15, 23, 42, 0.14)',
			'strong'   => '0 22px 48px rgba(15, 23, 42, 0.22)',
			'crisp'    => '4px 4px 0 rgba(15, 23, 42, 0.12)',
		);
		$fonts   = array(
			'inherit' => 'inherit',
			'sans'    => 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
			'serif'   => 'Georgia, "Times New Roman", Cambria, serif',
			'mono'    => 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
		);
		$out     = array();

		foreach ( $themes as $t ) {
			if ( ! is_array( $t ) ) {
				continue;
			}
			$slug = sanitize_key( (string) ( $t['slug'] ?? '' ) );
			if ( '' === $slug ) {
				continue;
			}
			$sel      = '[class*="bc-preset-"].bc-preset-custom-' . $slug;
			$bg       = sanitize_hex_color( (string) ( $t['surfaceBg'] ?? '' ) ) ?: '#ffffff';
			$card     = sanitize_hex_color( (string) ( $t['cardBg'] ?? '' ) ) ?: '#ffffff';
			$text     = sanitize_hex_color( (string) ( $t['textColor'] ?? '' ) ) ?: '#0f172a';
			$muted    = sanitize_hex_color( (string) ( $t['mutedColor'] ?? '' ) ) ?: '#475569';
			$accent   = sanitize_hex_color( (string) ( $t['accentColor'] ?? '' ) ) ?: '#2563eb';
			$btn_text = sanitize_hex_color( (string) ( $t['buttonTextColor'] ?? '' ) ) ?: '#ffffff';
			$border   = sanitize_hex_color( (string) ( $t['borderColor'] ?? '' ) ) ?: '#e2e8f0';
			$grad_end = sanitize_hex_color( (string) ( $t['gradientEnd'] ?? '' ) ) ?: '#0f172a';
			$bw       = max( 0, min( 6, (int) ( $t['borderWidth'] ?? 1 ) ) );
			$rad      = max( 0, min( 40, (int) ( $t['borderRadius'] ?? 12 ) ) );
			$pad      = max( 0, min( 64, (int) ( $t['padding'] ?? 24 ) ) );
			$mode     = ( isset( $t['mode'] ) && 'dark' === $t['mode'] ) ? 'dark' : 'light';
			$sh_key   = isset( $t['shadow'] ) && isset( $shadows[ (string) $t['shadow'] ] ) ? (string) $t['shadow'] : 'soft';
			$ft_key   = isset( $t['fontStyle'] ) && isset( $fonts[ (string) $t['fontStyle'] ] ) ? (string) $t['fontStyle'] : 'inherit';
			$layout   = isset( $t['layoutVariant'] ) && in_array( (string) $t['layoutVariant'], array( 'default', 'centered', 'horizontal', 'editorial' ), true ) ? (string) $t['layoutVariant'] : 'default';
			$hover    = isset( $t['hoverEffect'] ) && in_array( (string) $t['hoverEffect'], array( 'none', 'lift', 'glow', 'scale' ), true ) ? (string) $t['hoverEffect'] : 'none';
			$grad_on  = ! empty( $t['gradientEnabled'] );
			$bg_decl  = $grad_on ? sprintf( 'linear-gradient(135deg, %s, %s)', $bg, $grad_end ) : $bg;
			$sh_val   = $shadows[ $sh_key ];
			$ft_val   = $fonts[ $ft_key ];
			$sec_col  = 'dark' === $mode ? $text : $accent;
			$sec_bdr  = 'dark' === $mode ? $border : $accent;
			$mix_pct  = 'dark' === $mode ? '22%' : '12%';

			$block_css  = $sel . '{';
			$block_css .= '--bc-th-bg:' . $bg . ';--bc-th-card:' . $card . ';--bc-th-text:' . $text . ';--bc-th-muted:' . $muted . ';--bc-th-border:' . $border . ';--bc-th-accent:' . $accent . ';--bc-accent:' . $accent . ';--bc-th-btn-text:' . $btn_text . ';--bc-th-radius:' . $rad . 'px;--bc-th-shadow:' . $sh_val . ';';
			$block_css .= 'background:' . $bg_decl . ';color:' . $text . ';border:' . ( $bw > 0 ? $bw . 'px solid ' . $border : '0 solid transparent' ) . ';border-radius:' . $rad . 'px;box-shadow:' . $sh_val . ';padding:' . $pad . 'px;font-family:' . $ft_val . ';transition:transform 180ms cubic-bezier(0.16,1,0.3,1),box-shadow 180ms ease,border-color 180ms ease;}';
			$block_css .= $sel . ' :where(h1,h2,h3,h4,h5,h6,strong,.bc-eb-cta__title,.bc-eb-notice__title,.bc-eb-icard__title,.bc-eb-stack__title,.bc-eb-toc__title,.bc-eb-woo-title,.bc-post-card__title,.bc-price__name,.bc-price__val,.bc-ff__num,.bc-cd__num,.bc-rc__title,.bc-accordion__trigger,.bc-tabs__trigger){color:' . $text . ';}';
			$block_css .= $sel . ' :where(p,li,small,figcaption,.bc-eb-cta__desc,.bc-eb-notice__msg,.bc-eb-icard__desc,.bc-eb-stack__desc,.bc-eb-ts-quote,.bc-post-card__excerpt,.bc-post-card__meta,.bc-team__role,.bc-team__bio,.bc-price__per,.bc-ff__lbl,.bc-cd__lbl,.bc-eb-toc__list a,.bc-stripe__note){color:' . $muted . ';}';
			$block_css .= $sel . ' :where(.bc-eb-icard,.bc-eb-ts-card,.bc-eb-stack__card,.bc-eb-woo-card,.bc-post-card,.bc-icon-box,.bc-img-box,.bc-price,.bc-team,.bc-testi,.bc-ff,.bc-hours,.bc-cd__cell,.bc-pr,.bc-rc,.bc-stripe,.bc-eb-tax__item,.bc-post-tab__item){background:' . $card . ';color:' . $text . ';border-color:' . $border . ';border-radius:max(6px,calc(' . $rad . 'px - 4px));}';
			$block_css .= $sel . ' :where(.bc-eb-cta__btn,.bc-eb-woo-btn,.bc-gk-btn--primary,.bc-creative-btn,.bc-rc__cta,.bc-btn-primary){background:' . $accent . ';color:' . $btn_text . ';border-color:' . $accent . ';}';
			$block_css .= $sel . ' :where(.bc-eb-cta__btn--sec,.bc-gk-btn--outline,.bc-share__btn,.bc-eb-toc__toggle){background:transparent;color:' . $sec_col . ';border-color:' . $sec_bdr . ';}';
			$block_css .= $sel . ' :where(.bc-eb-cta__badge,.bc-eb-icard__badge,.bc-eb-stack__badge,.bc-eb-tax__cnt,.bc-price__badge,.bc-ticker__badge,.bc-rc__tag){background:color-mix(in srgb,' . $accent . ' ' . $mix_pct . ',transparent);color:' . $sec_col . ';}';
			$block_css .= $sel . ' :where(.bc-tabs__list,.bc-accordion__item,table,th,td,hr,.bc-search__input){border-color:' . $border . ';}';

			if ( 'centered' === $layout ) {
				$block_css .= $sel . '{text-align:center;}' . $sel . '.bc-eb-cta,' . $sel . '.bc-icon-box,' . $sel . '.bc-testi,' . $sel . '.bc-team,' . $sel . '.bc-ff,' . $sel . '.bc-price{align-items:center;text-align:center;}' . $sel . ' :where(.bc-eb-cta__acts,.bc-dual-btn,.bc-social-icons,.bc-share,.bc-eb-tax,.bc-logos){justify-content:center;}';
			} elseif ( 'horizontal' === $layout ) {
				$block_css .= $sel . '.bc-eb-cta{flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;text-align:left;}' . $sel . '.bc-eb-cta .bc-eb-cta__body{flex:1 1 300px;}' . $sel . '.bc-icon-box{display:flex;flex-direction:row;align-items:flex-start;gap:16px;text-align:left;}';
			} elseif ( 'editorial' === $layout ) {
				$block_css .= $sel . ' :where(h1,h2,h3,h4,.bc-eb-cta__title,.bc-eb-icard__title,.bc-eb-stack__title,.bc-price__name,.bc-rc__title){font-family:Georgia,"Times New Roman",Cambria,serif;letter-spacing:-0.015em;}';
			}

			if ( 'lift' === $hover ) {
				$block_css .= '@media (hover:hover){' . $sel . ':hover{transform:translateY(-4px);box-shadow:0 16px 36px rgba(15,23,42,0.14);}}';
			} elseif ( 'glow' === $hover ) {
				$block_css .= '@media (hover:hover){' . $sel . ':hover{border-color:' . $accent . ';box-shadow:0 0 0 3px color-mix(in srgb,' . $accent . ' 24%,transparent);}}';
			} elseif ( 'scale' === $hover ) {
				$block_css .= '@media (hover:hover){' . $sel . ':hover{transform:scale(1.015);box-shadow:0 14px 30px rgba(15,23,42,0.12);}}';
			}

			$out[] = $block_css;
		}

		return implode( "\\n", $out );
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
				$source  = $m[1];
				$raw_key = (string) preg_replace( '/[^A-Za-z0-9_\\-]/', '', $m[2] );
				if ( '' === $raw_key ) {
					return '';
				}
				// Block private underscore-prefixed meta keys unless explicitly allowlisted via filter.
				if ( 'option_meta' !== $source && str_starts_with( $raw_key, '_' ) ) {
					$allowed_private = (array) apply_filters( 'blockcraft_allowed_private_meta_keys', array(), $source );
					if ( ! in_array( $raw_key, $allowed_private, true ) ) {
						return '';
					}
				}
				if ( 'post_meta' === $source && $post ) {
					$val = get_post_meta( $post->ID, $raw_key, true );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'user_meta' === $source && is_user_logged_in() ) {
					$val = get_user_meta( get_current_user_id(), $raw_key, true );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'option_meta' === $source ) {
					// Security: option_meta is opt-in allowlisted to prevent exposing sensitive wp_options values.
					$allowed_options = (array) apply_filters( 'blockcraft_allowed_option_meta_keys', array() );
					if ( ! in_array( $raw_key, $allowed_options, true ) ) {
						return '';
					}
					$val = get_option( $raw_key, '' );
					return is_scalar( $val ) ? esc_html( (string) $val ) : '';
				}
				if ( 'term_meta' === $source ) {
					$queried = get_queried_object();
					if ( $queried instanceof \\WP_Term ) {
						$val = get_term_meta( $queried->term_id, $raw_key, true );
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

	private function get_live_conditions(): array {
		$saved = get_option( BLOCKCRAFT_OPTION_KEY );
		$src   = is_array( $saved ) ? $saved : $this->settings;
		return is_array( $src['conditions'] ?? null ) ? $src['conditions'] : array();
	}

	public function apply_block_conditions( $block_content, $block = array() ): string {
		$block_content = (string) $block_content;
		$block         = is_array( $block ) ? $block : array();
		$attrs         = is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array();
		$condition_id  = (string) ( $attrs['bcConditionId'] ?? '' );
		$inline_rule   = (string) ( $attrs['bcInlineCondition'] ?? '' );
		$invert        = ! empty( $attrs['bcConditionInvert'] );

		if ( '' === $condition_id && '' === $inline_rule ) {
			return $block_content;
		}

		$matched = true;
		if ( '' !== $condition_id ) {
			$matched = $matched && $this->evaluate_by_id( $condition_id );
		}
		if ( '' !== $inline_rule ) {
			$matched = $matched && $this->evaluate_inline_rule( $inline_rule );
		}

		if ( $invert ) {
			$matched = ! $matched;
		}

		return $matched ? $block_content : '';
	}

	private function evaluate_inline_rule( string $rule ): bool {
		switch ( $rule ) {
			case 'logged_in':
				return is_user_logged_in();
			case 'logged_out':
				return ! is_user_logged_in();
			case 'mobile':
				return wp_is_mobile();
			case 'desktop':
				return ! wp_is_mobile();
			case 'wc_cart_not_empty':
				return function_exists( 'WC' ) && null !== WC()->cart && WC()->cart->get_cart_contents_count() > 0;
			case 'wc_cart_empty':
				return function_exists( 'WC' ) && null !== WC()->cart && 0 === (int) WC()->cart->get_cart_contents_count();
			default:
				return true;
		}
	}

	public function evaluate_by_id( string $condition_id ): bool {
		if ( '' === $condition_id ) {
			return true;
		}
		foreach ( $this->get_live_conditions() as $cond ) {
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
				$param_key = (string) preg_replace( '/[^A-Za-z0-9_\\-]/', '', $field );
				$actual    = ( '' !== $param_key && isset( $_GET[ $param_key ] ) ) ? sanitize_text_field( wp_unslash( (string) $_GET[ $param_key ] ) ) : '';
				break;
			case 'url_path':
				$actual = sanitize_text_field( wp_unslash( (string) ( $_SERVER['REQUEST_URI'] ?? '/' ) ) );
				break;
			case 'post_type':
				$actual = (string) get_post_type();
				break;
			case 'meta_compare':
				$post_id  = get_the_ID();
				$meta_key = (string) preg_replace( '/[^A-Za-z0-9_\\-]/', '', $field );
				$actual   = ( $post_id && '' !== $meta_key ) ? (string) get_post_meta( (int) $post_id, $meta_key, true ) : '';
				break;
			case 'schedule':
				$actual = current_time( 'Y-m-d' );
				break;
			case 'day_of_week':
				$actual = strtolower( current_time( 'l' ) );
				$expected = strtolower( $expected );
				break;
			case 'wc_cart_status':
				if ( ! function_exists( 'WC' ) || null === WC()->cart ) {
					return false;
				}
				$actual = WC()->cart->get_cart_contents_count() > 0 ? 'not_empty' : 'empty';
				break;
			case 'wc_has_product':
				if ( ! function_exists( 'WC' ) || null === WC()->cart ) {
					return false;
				}
				$target_id = absint( $expected );
				$found     = false;
				foreach ( WC()->cart->get_cart() as $cart_item ) {
					if (
						(int) ( $cart_item['product_id'] ?? 0 ) === $target_id ||
						(int) ( $cart_item['variation_id'] ?? 0 ) === $target_id
					) {
						$found = true;
						break;
					}
				}
				return 'is_not' === $operator ? ! $found : $found;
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
				<div class="bc-overlay-panel" style="width:min(<?php echo $width; ?>, 100%);">
					<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px;">
						<h3 id="bc-overlay-title-<?php echo esc_attr( $slug ); ?>" style="margin:0;font-size:1.125rem;font-weight:700;min-width:0;">
							<?php echo esc_html( (string) ( $overlay['title'] ?? '' ) ); ?>
						</h3>
						<button type="button" class="bc-overlay-close" aria-label="<?php esc_attr_e( 'Close overlay', '${config.pluginSlug}' ); ?>" style="background:transparent;border:1px solid #e2e8f0;border-radius:6px;min-width:44px;min-height:44px;font-size:20px;line-height:1;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer;">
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
	private array $queued_scoped_css = array();

	public function __construct( array $settings, DynamicTags $dynamic_tags ) {
		$this->settings     = $settings;
		$this->dynamic_tags = $dynamic_tags;
	}

	public function register(): void {
		add_action( 'init', array( $this, 'register_blocks' ) );
		add_action( 'init', array( $this, 'register_local_patterns' ), 20 );
		add_action( 'wp_footer', array( $this, 'output_queued_scoped_css' ), 5 );
	}

	/**
	 * Flush deduplicated per-block scoped CSS once in wp_footer for late-rendered FSE
	 * template parts, synced patterns, and widgets without injecting sibling <style> tags.
	 */
	public function output_queued_scoped_css(): void {
		if ( empty( $this->queued_scoped_css ) ) {
			return;
		}
		$css = implode( "\\n", $this->queued_scoped_css );
		$this->queued_scoped_css = array();
		if ( '' !== trim( $css ) ) {
			echo '<style id="blockcraft-scoped-styles">' . $css . '</style>' . "\\n";
		}
	}

	public function register_blocks(): void {
		$blocks_dir = BLOCKCRAFT_DIR . 'blocks';
		$manifest   = $blocks_dir . '/blocks-manifest.php';
		$has_coll   = function_exists( 'wp_register_block_metadata_collection' ) && file_exists( $manifest );
		if ( $has_coll ) {
			wp_register_block_metadata_collection( $blocks_dir, $manifest );
		}

		foreach ( (array) ( $this->settings['coreBlocks'] ?? array() ) as $block ) {
			if ( empty( $block['enabled'] ) ) {
				continue;
			}
			$slug      = sanitize_text_field( (string) ( $block['slug'] ?? '' ) );
			$slash_pos = strpos( $slug, '/' );
			$short     = sanitize_key( false !== $slash_pos ? substr( $slug, $slash_pos + 1 ) : $slug );
			$meta_path = $blocks_dir . '/' . $short;

			if ( $has_coll || file_exists( $meta_path . '/block.json' ) ) {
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
		$slash_pos  = strpos( $name, '/' );
		$short      = false !== $slash_pos ? substr( $name, $slash_pos + 1 ) : $name;

		$eb_slugs    = array( ${ESSENTIAL_BLOCKS_NEW_SHORT_SLUGS.map((s) => `'${s}'`).join(', ')} );
		$gk_slugs    = array( ${GUTENKIT_ALL_SHORT_SLUGS.map((s) => `'${s}'`).join(', ')} );
		$otter_slugs = array( ${OTTER_ALL_SHORT_SLUGS.map((s) => `'${s}'`).join(', ')} );

		$is_eb    = in_array( $short, $eb_slugs, true );
		$is_gk    = ! $is_eb && in_array( $short, $gk_slugs, true );
		$is_otter = ! $is_eb && ! $is_gk && in_array( $short, $otter_slugs, true );

		// Always ensure base + Theme Shield stylesheets enqueue on demand (FSE templates, synced patterns, widgets, builders)
		if ( ! wp_style_is( 'blockcraft-frontend', 'enqueued' ) && wp_style_is( 'blockcraft-frontend', 'registered' ) ) {
			wp_enqueue_style( 'blockcraft-frontend' );
		}
		if ( ! wp_style_is( 'blockcraft-theme-shield', 'enqueued' ) && wp_style_is( 'blockcraft-theme-shield', 'registered' ) ) {
			wp_enqueue_style( 'blockcraft-theme-shield' );
		}

		// Enqueue only the rendered block module's stylesheet on demand (including FSE template parts & widgets)
		$style_handle = $is_eb ? 'blockcraft-eb' : ( $is_gk ? 'blockcraft-gutenkit' : ( $is_otter ? 'blockcraft-otter' : 'blockcraft-frontend' ) );
		if ( ! wp_style_is( $style_handle, 'enqueued' ) && wp_style_is( $style_handle, 'registered' ) ) {
			wp_enqueue_style( $style_handle );
		}

		// Ensure Essential Blocks shared preset/responsive visibility styles load if any block uses EB presets or device hides
		$eb_st_attr   = isset( $attributes['ebStyle'] ) && is_array( $attributes['ebStyle'] ) ? $attributes['ebStyle'] : array();
		$uses_eb_util = ( ! empty( $attributes['ebPreset'] ) && 'preset-1' !== $attributes['ebPreset'] )
			|| ! empty( $eb_st_attr['hideDesktop'] )
			|| ! empty( $eb_st_attr['hideTablet'] )
			|| ! empty( $eb_st_attr['hideMobile'] );
		if ( $uses_eb_util && ! wp_style_is( 'blockcraft-eb', 'enqueued' ) && wp_style_is( 'blockcraft-eb', 'registered' ) ) {
			wp_enqueue_style( 'blockcraft-eb' );
		}

		// Ensure core frontend JS runtime loads for interactive blocks (portals, rehydration, duplicate-ID safety)
		$compat = is_array( $this->settings['themeCompat'] ?? null ) ? $this->settings['themeCompat'] : array();
		if ( ! isset( $compat['dynamicRehydration'] ) || ! empty( $compat['dynamicRehydration'] ) ) {
			$portal_or_id_blocks = array( 'tabs', 'accordion', 'carousel', 'navigation', 'off-canvas', 'modal', 'image-gallery', 'advanced-masonry', 'faq', 'advanced-toggle', 'parallax-slider', 'testimonial-slider', 'woo-product-carousel', 'post-carousel', 'post-tab', 'table-of-contents' );
			if ( in_array( $short, $portal_or_id_blocks, true ) ) {
				wp_enqueue_script( 'blockcraft-frontend' );
			}
		}

		// Enqueue only the matching module's deferred interactive script when needed
		if ( $is_eb ) {
			$eb_interactive = array( ${ESSENTIAL_BLOCKS_INTERACTIVE_SLUGS.map((s) => `'${s}'`).join(', ')} );
			if ( in_array( $short, $eb_interactive, true ) ) {
				wp_enqueue_script( 'blockcraft-eb' );
			}
		} elseif ( $is_gk ) {
			$gk_interactive = array( ${GUTENKIT_INTERACTIVE_SLUGS.map((s) => `'${s}'`).join(', ')} );
			if ( in_array( $short, $gk_interactive, true ) ) {
				wp_enqueue_script( 'blockcraft-gutenkit' );
			}
		} elseif ( $is_otter ) {
			$otter_interactive = array( ${OTTER_INTERACTIVE_SLUGS.map((s) => `'${s}'`).join(', ')} );
			if ( in_array( $short, $otter_interactive, true ) ) {
				wp_enqueue_script( 'blockcraft-otter' );
			}
		} else {
			$core_interactive = array( 'tabs', 'accordion', 'carousel', 'navigation' );
			if ( in_array( $short, $core_interactive, true ) ) {
				wp_enqueue_script( 'blockcraft-frontend' );
			}
		}

		$global_style = sanitize_html_class( (string) ( $attributes['globalStyle'] ?? '' ) );
		$raw_tag      = (string) ( $attributes['tagName'] ?? 'div' );
		$tag          = in_array( $raw_tag, array( 'div', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'main', 'figure', 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'a' ), true )
			? $raw_tag
			: 'div';

		if ( 'query' === $short ) {
			return $this->apply_block_wrapper_attributes( $this->render_query_block( $attributes, $content ), $attributes );
		}

		if ( $is_eb ) {
			$eb_rendered = $this->render_essential_block( $short, $attributes, $content );
			if ( null !== $eb_rendered ) {
				return $this->apply_block_wrapper_attributes( $eb_rendered, $attributes );
			}
		}

		$core_rendered = $this->render_foundation_block( $short, $attributes, $content, $global_style );
		if ( null !== $core_rendered ) {
			return $this->apply_block_wrapper_attributes( $core_rendered, $attributes );
		}

		$gk_rendered = $this->render_gutenkit_block( $short, $attributes, $content );
		if ( null !== $gk_rendered ) {
			return $this->apply_block_wrapper_attributes( $gk_rendered, $attributes );
		}

		$otter_rendered = $this->render_otter_pro_block( $short, $attributes, $content );
		if ( null !== $otter_rendered ) {
			return $this->apply_block_wrapper_attributes( $otter_rendered, $attributes );
		}

		if ( '' !== $content ) {
			return $this->dynamic_tags->resolve_string( $content );
		}

		$text  = $this->dynamic_tags->resolve_string( (string) ( $attributes['content'] ?? $attributes['title'] ?? '' ) );
		$class = trim( 'bc-block ' . $global_style );

		if ( 'a' === $tag ) {
			$url = esc_url( $this->dynamic_tags->resolve_string( (string) ( $attributes['url'] ?? '#' ) ) );
			return $this->apply_block_wrapper_attributes(
				sprintf( '<a class="%s" href="%s">%s</a>', esc_attr( $class ), $url, wp_kses_post( $text ) ),
				$attributes
			);
		}

		return $this->apply_block_wrapper_attributes(
			sprintf( '<%1$s class="%2$s">%3$s</%1$s>', tag_escape( $tag ), esc_attr( $class ), wp_kses_post( $text ) ),
			$attributes
		);
	}

	/**
	 * Merge WordPress native Block Supports wrapper attributes (Color, Typography, Spacing,
	 * Border, Shadow, Align, Anchor, Custom Class, Layout) plus textAlign and --bc-accent
	 * cleanly onto the single root HTML element using WP_HTML_Tag_Processor (zero sibling
	 * <style> tags so FSE .is-layout-constrained, CSS Grid, Flex, and :first-child stay intact).
	 */
	private function apply_block_wrapper_attributes( string $html, array $a ): string {
		$trimmed = ltrim( $html );
		if ( '' === $trimmed || '<' !== $trimmed[0] ) {
			return $html;
		}
		if ( ! preg_match( '/^<([a-z][a-z0-9-]*)([^>]*)>/is', $trimmed, $open_match ) ) {
			return $html;
		}

		$tag       = strtolower( $open_match[1] );
		$extra_cls = array( 'bc-compat-root' );
		$extra_sty = array();
		$anchor_id = '';

		// 1. Collect native WordPress block supports wrapper attributes when rendering a block.
		if (
			function_exists( 'get_block_wrapper_attributes' )
			&& class_exists( '\\WP_Block_Supports' )
			&& ! empty( \\WP_Block_Supports::$block_to_render )
		) {
			$wp_attrs = (string) get_block_wrapper_attributes();
			if ( preg_match( '/\\bclass="([^"]*)"/i', $wp_attrs, $cm ) && '' !== trim( $cm[1] ) ) {
				foreach ( preg_split( '/\\s+/', trim( $cm[1] ) ) ?: array() as $c ) {
					if ( '' !== $c ) {
						$extra_cls[] = $c;
					}
				}
			}
			if ( preg_match( '/\\bstyle="([^"]*)"/i', $wp_attrs, $sm ) && '' !== trim( $sm[1] ) ) {
				$extra_sty[] = rtrim( trim( $sm[1] ), ';' );
			}
			if ( preg_match( '/\\bid="([^"]*)"/i', $wp_attrs, $im ) && '' !== trim( $im[1] ) ) {
				$anchor_id = trim( $im[1] );
			}
		}

		// Also honor explicit anchor/className attributes if rendered outside WP_Block_Supports context.
		if ( '' === $anchor_id && ! empty( $a['anchor'] ) && is_string( $a['anchor'] ) ) {
			$anchor_id = sanitize_title( $a['anchor'] );
		}
		if ( ! empty( $a['className'] ) && is_string( $a['className'] ) ) {
			foreach ( preg_split( '/\\s+/', trim( $a['className'] ) ) ?: array() as $cn ) {
				$clean_cn = sanitize_html_class( $cn );
				if ( '' !== $clean_cn ) {
					$extra_cls[] = $clean_cn;
				}
			}
		}

		// 2. Native textAlign toolbar class (left, center, right).
		$text_align = isset( $a['textAlign'] ) ? strtolower( trim( (string) $a['textAlign'] ) ) : '';
		if ( in_array( $text_align, array( 'left', 'center', 'right' ), true ) ) {
			$extra_cls[] = 'has-text-align-' . $text_align;
		}

		// 3. Per-block accent CSS variable.
		$accent = sanitize_hex_color( (string) ( $a['accentColor'] ?? '' ) );
		if ( is_string( $accent ) && '' !== $accent ) {
			array_unshift( $extra_sty, '--bc-accent:' . $accent );
		}

		// 4. Visual Block Theme Preset & Responsive Visibility classes.
		$eb_preset = sanitize_key( (string) ( $a['ebPreset'] ?? 'clean' ) );
		if ( '' !== $eb_preset ) {
			$extra_cls[] = 'bc-preset-' . $eb_preset;
		}
		$eb_style   = isset( $a['ebStyle'] ) && is_array( $a['ebStyle'] ) ? $a['ebStyle'] : array();
		$align_desk = isset( $eb_style['alignDesktop'] ) ? strtolower( trim( (string) $eb_style['alignDesktop'] ) ) : '';
		if ( in_array( $align_desk, array( 'left', 'center', 'right' ), true ) ) {
			$extra_cls[] = 'bc-align-' . $align_desk;
		}
		if ( ! empty( $eb_style['hideDesktop'] ) ) {
			$extra_cls[] = 'bc-eb-hide-desktop';
		}
		if ( ! empty( $eb_style['hideTablet'] ) ) {
			$extra_cls[] = 'bc-eb-hide-tablet';
		}
		if ( ! empty( $eb_style['hideMobile'] ) ) {
			$extra_cls[] = 'bc-eb-hide-mobile';
		}

		// 5. Full-Width Breakout (Smart Guard vs Force Edge-to-Edge) + Inner Content Width.
		$bo_mode    = isset( $eb_style['breakoutMode'] ) ? strtolower( trim( (string) $eb_style['breakoutMode'] ) ) : '';
		$extra_data = array();
		if ( in_array( $bo_mode, array( 'smart', 'force' ), true ) ) {
			$bo_inner_raw = isset( $eb_style['breakoutInnerMode'] ) ? strtolower( trim( (string) $eb_style['breakoutInnerMode'] ) ) : 'boxed';
			$bo_inner     = 'full' === $bo_inner_raw ? 'full' : 'boxed';
			$bo_max       = isset( $eb_style['breakoutMaxWidth'] ) ? (int) $eb_style['breakoutMaxWidth'] : 1200;
			if ( $bo_max < 320 ) {
				$bo_max = 320;
			} elseif ( $bo_max > 2400 ) {
				$bo_max = 2400;
			}
			$extra_cls[]                          = 'bc-bo-' . $bo_mode;
			$extra_cls[]                          = 'bc-bo-inner-' . $bo_inner;
			$extra_sty[]                          = '--bc-bo-inner-max:' . $bo_max . 'px';
			$extra_data['data-bc-breakout']       = $bo_mode;
			$extra_data['data-bc-breakout-inner'] = $bo_inner;
			wp_enqueue_script( 'blockcraft-frontend' );
		}

		// 6. Queue deduplicated scoped CSS cleanly without injecting a sibling <style> tag before root.
		if ( ! empty( $eb_style ) ) {
			$scope_cls  = 'bc-eb-' . substr( md5( wp_json_encode( $eb_style ) . $tag ), 0, 10 );
			$scoped_css = $this->compile_eb_scoped_css( $scope_cls, $eb_style );
			if ( '' !== $scoped_css ) {
				$extra_cls[] = $scope_cls;
				if ( ! isset( $this->queued_scoped_css[ $scope_cls ] ) ) {
					if ( ! did_action( 'wp_head' ) && wp_style_is( 'blockcraft-frontend', 'registered' ) ) {
						wp_add_inline_style( 'blockcraft-frontend', $scoped_css );
					} elseif ( ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
						$this->queued_scoped_css[ $scope_cls ] = $scoped_css;
					}
				}
			}
		}

		// 7. Strip stray wpautop empty <p></p> tags if wpautopGuard is enabled.
		$compat = is_array( $this->settings['themeCompat'] ?? null ) ? $this->settings['themeCompat'] : array();
		if ( ! isset( $compat['wpautopGuard'] ) || ! empty( $compat['wpautopGuard'] ) ) {
			$trimmed = (string) preg_replace( '/<p>\\s*(?:&nbsp;|&#160;)?\\s*<\\/p>/i', '', $trimmed );
		}

		// 8. Merge attributes onto root element via WP_HTML_Tag_Processor (safe for multi-line tags & anchors).
		if ( class_exists( '\\WP_HTML_Tag_Processor' ) ) {
			$processor = new \\WP_HTML_Tag_Processor( $trimmed );
			if ( $processor->next_tag() ) {
				foreach ( array_unique( array_filter( $extra_cls ) ) as $cls ) {
					$processor->add_class( $cls );
				}
				if ( ! empty( $extra_sty ) ) {
					$existing_style = (string) $processor->get_attribute( 'style' );
					$base_style     = rtrim( trim( $existing_style ), ';' );
					$append_style   = implode( ';', array_filter( $extra_sty ) ) . ';';
					$combined       = ( '' !== $base_style ? $base_style . ';' : '' ) . $append_style;
					$processor->set_attribute( 'style', $combined );
				}
				if ( '' !== $anchor_id ) {
					$existing_id = (string) $processor->get_attribute( 'id' );
					if ( '' !== $existing_id && $existing_id !== $anchor_id && ! $processor->get_attribute( 'data-bc-uid' ) ) {
						$processor->set_attribute( 'data-bc-uid', $existing_id );
					}
					$processor->set_attribute( 'id', $anchor_id );
				}
				foreach ( $extra_data as $d_key => $d_val ) {
					if ( null === $processor->get_attribute( $d_key ) ) {
						$processor->set_attribute( $d_key, $d_val );
					}
				}
				return $processor->get_updated_html();
			}
		}

		// Regex fallback for legacy WP installations without WP_HTML_Tag_Processor.
		$attr_part = $open_match[2];
		if ( ! empty( $extra_cls ) ) {
			if ( preg_match( '/\\bclass="([^"]*)"/i', $attr_part, $existing_cls ) ) {
				$merged    = array_unique( array_filter( array_merge( preg_split( '/\\s+/', trim( $existing_cls[1] ) ) ?: array(), $extra_cls ) ) );
				$attr_part = (string) preg_replace( '/\\bclass="([^"]*)"/i', 'class="' . esc_attr( implode( ' ', $merged ) ) . '"', $attr_part, 1 );
			} else {
				$attr_part .= ' class="' . esc_attr( implode( ' ', array_unique( $extra_cls ) ) ) . '"';
			}
		}
		if ( ! empty( $extra_sty ) ) {
			$append_style = implode( ';', array_filter( $extra_sty ) ) . ';';
			if ( preg_match( '/\\bstyle="([^"]*)"/i', $attr_part, $existing_sty ) ) {
				$base_style = rtrim( trim( $existing_sty[1] ), ';' );
				$combined   = ( '' !== $base_style ? $base_style . ';' : '' ) . $append_style;
				$attr_part  = (string) preg_replace( '/\\bstyle="([^"]*)"/i', 'style="' . esc_attr( $combined ) . '"', $attr_part, 1 );
			} else {
				$attr_part .= ' style="' . esc_attr( $append_style ) . '"';
			}
		}
		if ( '' !== $anchor_id ) {
			if ( preg_match( '/\\bid="([^"]*)"/i', $attr_part ) ) {
				$attr_part = (string) preg_replace( '/\\bid="([^"]*)"/i', 'id="' . esc_attr( $anchor_id ) . '"', $attr_part, 1 );
			} else {
				$attr_part .= ' id="' . esc_attr( $anchor_id ) . '"';
			}
		}
		foreach ( $extra_data as $d_key => $d_val ) {
			if ( ! preg_match( '/\\b' . preg_quote( $d_key, '/' ) . '="/i', $attr_part ) ) {
				$attr_part .= ' ' . $d_key . '="' . esc_attr( $d_val ) . '"';
			}
		}

		return '<' . $open_match[1] . $attr_part . '>' . substr( $trimmed, strlen( $open_match[0] ) );
	}

	/**
	 * Compile Essential Blocks Normal/Hover/Responsive/Custom CSS scoped strictly to a block instance.
	 */
	private function compile_eb_scoped_css( string $scope_cls, array $st ): string {
		$sel      = '.' . sanitize_html_class( $scope_cls );
		$shadows  = array(
			'none'     => 'none',
			'soft'     => '0 4px 16px rgba(15,23,42,.07)',
			'elevated' => '0 12px 30px rgba(15,23,42,.12)',
			'strong'   => '0 20px 44px rgba(15,23,42,.18)',
			'inset'    => 'inset 0 2px 8px rgba(15,23,42,.08)',
		);
		$base     = array();
		$hover    = array();
		$tablet   = array();
		$mobile   = array();
		$aligns   = array( 'left', 'center', 'right' );

		$bg = sanitize_hex_color( (string) ( $st['bg'] ?? '' ) );
		if ( is_string( $bg ) && '' !== $bg ) {
			$base[] = 'background-color:' . $bg . '!important';
		}
		$col = sanitize_hex_color( (string) ( $st['color'] ?? '' ) );
		if ( is_string( $col ) && '' !== $col ) {
			$base[] = 'color:' . $col . '!important';
		}
		$bc = sanitize_hex_color( (string) ( $st['borderColor'] ?? '' ) );
		if ( is_string( $bc ) && '' !== $bc ) {
			$base[] = 'border-color:' . $bc . '!important';
		}
		if ( isset( $st['borderWidth'] ) && '' !== (string) $st['borderWidth'] && (int) $st['borderWidth'] > 0 ) {
			$base[] = 'border-width:' . min( 16, (int) $st['borderWidth'] ) . 'px!important';
			$base[] = 'border-style:solid!important';
		}
		if ( isset( $st['borderRadius'] ) && '' !== (string) $st['borderRadius'] && (int) $st['borderRadius'] > 0 ) {
			$base[] = 'border-radius:' . min( 80, (int) $st['borderRadius'] ) . 'px!important';
		}
		if ( ! empty( $st['boxShadow'] ) && isset( $shadows[ (string) $st['boxShadow'] ] ) ) {
			$base[] = 'box-shadow:' . $shadows[ (string) $st['boxShadow'] ] . '!important';
		}
		if ( isset( $st['zIndex'] ) && '' !== trim( (string) $st['zIndex'] ) && is_numeric( $st['zIndex'] ) ) {
			$base[] = 'position:relative;z-index:' . max( -10, min( 9999, (int) $st['zIndex'] ) );
		}
		if ( ! empty( $st['overflow'] ) && in_array( (string) $st['overflow'], array( 'visible', 'hidden', 'auto' ), true ) ) {
			$base[] = 'overflow:' . (string) $st['overflow'];
		}
		if ( isset( $st['padDesktop'] ) && '' !== (string) $st['padDesktop'] && (int) $st['padDesktop'] > 0 ) {
			$base[] = 'padding:' . min( 160, (int) $st['padDesktop'] ) . 'px!important';
		}
		if ( isset( $st['marDesktop'] ) && '' !== (string) $st['marDesktop'] && (int) $st['marDesktop'] > 0 ) {
			$mv     = min( 160, (int) $st['marDesktop'] );
			$base[] = 'margin-top:' . $mv . 'px!important;margin-bottom:' . $mv . 'px!important';
		}
		if ( isset( $st['fontDesktop'] ) && '' !== (string) $st['fontDesktop'] && (int) $st['fontDesktop'] > 0 ) {
			$base[] = 'font-size:' . max( 10, min( 96, (int) $st['fontDesktop'] ) ) . 'px!important';
		}
		$flex_map = array(
			'left'   => 'flex-start',
			'center' => 'center',
			'right'  => 'flex-end',
		);
		if ( ! empty( $st['alignDesktop'] ) && isset( $flex_map[ (string) $st['alignDesktop'] ] ) ) {
			$al_d   = (string) $st['alignDesktop'];
			$fl_d   = $flex_map[ $al_d ];
			$base[] = 'text-align:' . $al_d . '!important';
			$base[] = 'align-items:' . $fl_d;
			$base[] = 'justify-content:' . $fl_d;
		}

		// Tablet
		if ( isset( $st['padTablet'] ) && '' !== (string) $st['padTablet'] && (int) $st['padTablet'] > 0 ) {
			$tablet[] = 'padding:' . min( 160, (int) $st['padTablet'] ) . 'px!important';
		}
		if ( isset( $st['marTablet'] ) && '' !== (string) $st['marTablet'] && (int) $st['marTablet'] > 0 ) {
			$mv       = min( 160, (int) $st['marTablet'] );
			$tablet[] = 'margin-top:' . $mv . 'px!important;margin-bottom:' . $mv . 'px!important';
		}
		if ( isset( $st['fontTablet'] ) && '' !== (string) $st['fontTablet'] && (int) $st['fontTablet'] > 0 ) {
			$tablet[] = 'font-size:' . max( 10, min( 96, (int) $st['fontTablet'] ) ) . 'px!important';
		}
		if ( ! empty( $st['alignTablet'] ) && isset( $flex_map[ (string) $st['alignTablet'] ] ) ) {
			$al_t     = (string) $st['alignTablet'];
			$fl_t     = $flex_map[ $al_t ];
			$tablet[] = 'text-align:' . $al_t . '!important';
			$tablet[] = 'align-items:' . $fl_t;
			$tablet[] = 'justify-content:' . $fl_t;
		}

		// Mobile
		if ( isset( $st['padMobile'] ) && '' !== (string) $st['padMobile'] && (int) $st['padMobile'] > 0 ) {
			$mobile[] = 'padding:' . min( 160, (int) $st['padMobile'] ) . 'px!important';
		}
		if ( isset( $st['marMobile'] ) && '' !== (string) $st['marMobile'] && (int) $st['marMobile'] > 0 ) {
			$mv       = min( 160, (int) $st['marMobile'] );
			$mobile[] = 'margin-top:' . $mv . 'px!important;margin-bottom:' . $mv . 'px!important';
		}
		if ( isset( $st['fontMobile'] ) && '' !== (string) $st['fontMobile'] && (int) $st['fontMobile'] > 0 ) {
			$mobile[] = 'font-size:' . max( 10, min( 96, (int) $st['fontMobile'] ) ) . 'px!important';
		}
		if ( ! empty( $st['alignMobile'] ) && isset( $flex_map[ (string) $st['alignMobile'] ] ) ) {
			$al_m     = (string) $st['alignMobile'];
			$fl_m     = $flex_map[ $al_m ];
			$mobile[] = 'text-align:' . $al_m . '!important';
			$mobile[] = 'align-items:' . $fl_m;
			$mobile[] = 'justify-content:' . $fl_m;
		}

		// Hover
		$hbg = sanitize_hex_color( (string) ( $st['hoverBg'] ?? '' ) );
		if ( is_string( $hbg ) && '' !== $hbg ) {
			$hover[] = 'background-color:' . $hbg . '!important';
		}
		$hcol = sanitize_hex_color( (string) ( $st['hoverColor'] ?? '' ) );
		if ( is_string( $hcol ) && '' !== $hcol ) {
			$hover[] = 'color:' . $hcol . '!important';
		}
		$hbc = sanitize_hex_color( (string) ( $st['hoverBorderColor'] ?? '' ) );
		if ( is_string( $hbc ) && '' !== $hbc ) {
			$hover[] = 'border-color:' . $hbc . '!important';
		}
		if ( ! empty( $st['hoverShadow'] ) && isset( $shadows[ (string) $st['hoverShadow'] ] ) ) {
			$hover[] = 'box-shadow:' . $shadows[ (string) $st['hoverShadow'] ] . '!important';
		}
		$tf = array();
		if ( ! empty( $st['hoverLift'] ) && 0 !== (int) $st['hoverLift'] ) {
			$tf[] = 'translateY(' . max( -24, min( 24, (int) $st['hoverLift'] ) ) . 'px)';
		}
		if ( ! empty( $st['hoverScale'] ) && 100 !== (int) $st['hoverScale'] ) {
			$sc   = max( 85, min( 115, (int) $st['hoverScale'] ) ) / 100;
			$tf[] = 'scale(' . number_format( $sc, 2, '.', '' ) . ')';
		}
		if ( ! empty( $tf ) ) {
			$hover[] = 'transform:' . implode( ' ', $tf ) . '!important';
		}
		if ( ! empty( $hover ) ) {
			$ms     = max( 60, min( 1200, (int) ( $st['transitionMs'] ?? 220 ) ) );
			$base[] = 'transition:all ' . $ms . 'ms ease';
		}

		$css = '';
		if ( ! empty( $base ) ) {
			$css .= $sel . '{' . implode( ';', $base ) . '}';
		}
		if ( ! empty( $tablet ) ) {
			$css .= '@media (max-width:1024px){' . $sel . '{' . implode( ';', $tablet ) . '}}';
		}
		if ( ! empty( $mobile ) ) {
			$css .= '@media (max-width:767px){' . $sel . '{' . implode( ';', $mobile ) . '}}';
		}
		if ( ! empty( $hover ) ) {
			$css .= '@media (hover:hover){' . $sel . ':hover{' . implode( ';', $hover ) . '}}';
		}
		if ( ! empty( $st['customCss'] ) && is_string( $st['customCss'] ) ) {
			$raw_custom = wp_strip_all_tags( $st['customCss'] );
			$raw_custom = (string) preg_replace( '/@import\\b[^;]*;?|expression\\s*\\(|javascript\\s*:|vbscript\\s*:/i', '', $raw_custom );
			if ( '' !== trim( $raw_custom ) ) {
				$css .= (string) preg_replace( '/\\bselector\\b/', $sel, $raw_custom );
			}
		}

		return $css;
	}

	private function render_foundation_block( string $short, array $a, string $content, string $gs ): ?string {
		$cls = static function ( string $base ) use ( $gs ): string {
			return esc_attr( trim( $base . ' ' . $gs ) );
		};
		$lines = static function ( string $raw ): array {
			return array_values( array_filter( array_map( 'trim', preg_split( '/\\r\\n|\\r|\\n/', $raw ) ?: array() ) ) );
		};

		if ( 'element' === $short ) {
			$raw_etag = (string) ( $a['tagName'] ?? 'div' );
			$tag      = in_array( $raw_etag, array( 'div', 'section', 'article', 'header', 'footer', 'main', 'aside' ), true ) ? $raw_etag : 'div';
			$raw_elay = (string) ( $a['layout'] ?? 'block' );
			$layout   = in_array( $raw_elay, array( 'block', 'flex', 'grid' ), true ) ? $raw_elay : 'block';
			$cols   = max( 1, min( 6, (int) ( $a['columns'] ?? 2 ) ) );
			$gap    = max( 0, min( 64, (int) ( $a['gap'] ?? 20 ) ) );
			$pad    = max( 0, min( 96, (int) ( $a['padding'] ?? 24 ) ) );
			$rad    = max( 0, min( 48, (int) ( $a['borderRadius'] ?? 12 ) ) );
			$bg     = sanitize_hex_color( (string) ( $a['backgroundColor'] ?? '' ) );
			$tc     = sanitize_hex_color( (string) ( $a['textColor'] ?? '' ) );
			$styles = array();
			if ( 'flex' === $layout ) {
				$styles[] = 'display:flex;flex-wrap:wrap;gap:' . $gap . 'px';
			} elseif ( 'grid' === $layout ) {
				$styles[] = 'display:grid;grid-template-columns:repeat(' . $cols . ',minmax(0,1fr));gap:' . $gap . 'px';
			}
			if ( $pad > 0 ) {
				$styles[] = 'padding:' . $pad . 'px';
			}
			if ( $rad > 0 ) {
				$styles[] = 'border-radius:' . $rad . 'px';
			}
			if ( is_string( $bg ) && '' !== $bg ) {
				$styles[] = 'background-color:' . $bg;
			}
			if ( is_string( $tc ) && '' !== $tc ) {
				$styles[] = 'color:' . $tc;
			}
			$style_attr = ! empty( $styles ) ? ' style="' . esc_attr( implode( ';', $styles ) ) . '"' : '';
			$inner      = '' !== $content ? $this->dynamic_tags->resolve_string( $content ) : '';
			return sprintf( '<%1$s class="%2$s"%3$s>%4$s</%1$s>', tag_escape( $tag ), $cls( 'bc-element' ), $style_attr, $inner );
		}

		if ( 'text' === $short ) {
			$raw_ttag   = (string) ( $a['tagName'] ?? 'p' );
			$tag        = in_array( $raw_ttag, array( 'p', 'h1', 'h2', 'h3', 'h4', 'span', 'a' ), true ) ? $raw_ttag : 'p';
			$text       = $this->dynamic_tags->resolve_string( (string) ( $a['content'] ?? '' ) );
			$tc         = sanitize_hex_color( (string) ( $a['textColor'] ?? '' ) );
			$style_attr = is_string( $tc ) && '' !== $tc ? ' style="color:' . esc_attr( $tc ) . '"' : '';
			if ( 'a' === $tag ) {
				$url = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['url'] ?? '#' ) ) );
				return sprintf( '<a class="%s" href="%s"%s>%s</a>', $cls( 'bc-text' ), $url, $style_attr, wp_kses_post( $text ) );
			}
			return sprintf( '<%1$s class="%2$s"%3$s>%4$s</%1$s>', tag_escape( $tag ), $cls( 'bc-text' ), $style_attr, wp_kses_post( $text ) );
		}

		if ( 'media' === $short ) {
			$src = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['imageUrl'] ?? $a['url'] ?? '' ) ) );
			if ( '' === $src ) {
				if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
					return '<div class="bc-ed-notice"><strong>Responsive Media</strong><span>Choose an image from the Media Library in the block Inspector.</span></div>';
				}
				return '' !== $content ? $this->dynamic_tags->resolve_string( $content ) : '';
			}
			$cap = $this->dynamic_tags->resolve_string( (string) ( $a['title'] ?? $a['content'] ?? '' ) );
			$alt = sanitize_text_field( (string) ( $a['altText'] ?? '' ) );
			$rad = max( 0, min( 40, (int) ( $a['borderRadius'] ?? 8 ) ) );
			$fig = '<figure class="' . $cls( 'bc-media' ) . '"><img src="' . $src . '" alt="' . esc_attr( '' !== $alt ? $alt : wp_strip_all_tags( $cap ) ) . '" loading="lazy" decoding="async" style="max-width:100%;height:auto;border-radius:' . $rad . 'px;display:block;" />';
			if ( '' !== $cap ) {
				$fig .= '<figcaption style="margin-top:8px;font-size:.875rem;color:#475569;">' . esc_html( $cap ) . '</figcaption>';
			}
			return $fig . '</figure>';
		}

		if ( 'shape' === $short ) {
			$label     = esc_html( $this->dynamic_tags->resolve_string( (string) ( $a['title'] ?? '' ) ) );
			$raw_stype = (string) ( $a['shapeType'] ?? 'wave' );
			$stype     = in_array( $raw_stype, array( 'wave', 'slant', 'divider', 'dots' ), true ) ? $raw_stype : 'wave';
			$col   = sanitize_hex_color( (string) ( $a['accentColor'] ?? '' ) );
			$color = is_string( $col ) && '' !== $col ? $col : '#cbd5e1';
			if ( 'divider' === $stype ) {
				$svg = '<svg viewBox="0 0 1200 12" preserveAspectRatio="none" width="100%" height="12" fill="none" style="display:block;color:' . esc_attr( $color ) . ';"><line x1="0" y1="6" x2="1200" y2="6" stroke="currentColor" stroke-width="3" /></svg>';
			} elseif ( 'slant' === $stype ) {
				$svg = '<svg viewBox="0 0 1200 60" preserveAspectRatio="none" width="100%" height="36" fill="currentColor" style="display:block;color:' . esc_attr( $color ) . ';"><polygon points="0,60 1200,0 1200,60" /></svg>';
			} elseif ( 'dots' === $stype ) {
				$svg = '<svg viewBox="0 0 240 24" width="240" height="24" fill="currentColor" style="display:block;margin:0 auto;color:' . esc_attr( $color ) . ';"><circle cx="24" cy="12" r="5"/><circle cx="72" cy="12" r="5"/><circle cx="120" cy="12" r="5"/><circle cx="168" cy="12" r="5"/><circle cx="216" cy="12" r="5"/></svg>';
			} else {
				$svg = '<svg viewBox="0 0 1200 60" preserveAspectRatio="none" width="100%" height="36" fill="currentColor" style="display:block;color:' . esc_attr( $color ) . ';"><path d="M0,32 C300,64 900,0 1200,32 L1200,60 L0,60 Z"/></svg>';
			}
			return '<div class="' . $cls( 'bc-shape' ) . '" aria-hidden="' . ( '' === $label ? 'true' : 'false' ) . '">' . $svg . ( '' !== $label ? '<span class="screen-reader-text">' . $label . '</span>' : '' ) . '</div>';
		}

		if ( 'looper' === $short ) {
			$cols = max( 1, min( 4, (int) ( $a['columns'] ?? 3 ) ) );
			$rows = $lines( (string) ( $a['itemsText'] ?? "Item One|Reusable looper item\nItem Two|Structured dynamic grid" ) );
			$out  = '<div class="' . $cls( 'bc-query-grid' ) . '" style="grid-template-columns:repeat(' . $cols . ',minmax(0,1fr));">';
			foreach ( $rows as $row ) {
				$p = array_map( 'trim', explode( '|', $row ) );
				$out .= '<article class="bc-card"><h3>' . esc_html( $this->dynamic_tags->resolve_string( $p[0] ?? '' ) ) . '</h3>';
				if ( ! empty( $p[1] ) ) {
					$out .= '<p>' . wp_kses_post( $this->dynamic_tags->resolve_string( $p[1] ) ) . '</p>';
				}
				$out .= '</article>';
			}
			return $out . '</div>';
		}

		if ( 'tabs' === $short ) {
			$rows = $lines( (string) ( $a['itemsText'] ?? "Overview|Tab one content.\nDetails|Tab two content." ) );
			$uid  = wp_unique_id( 'bc-tab-' );
			$btns = '';
			$pans = '';
			foreach ( $rows as $idx => $row ) {
				$p   = array_map( 'trim', explode( '|', $row, 2 ) );
				$sel = 0 === $idx ? 'true' : 'false';
				$hid = 0 === $idx ? '' : ' hidden';
				$btns .= '<button type="button" role="tab" id="' . esc_attr( $uid . '-t-' . $idx ) . '" aria-selected="' . $sel . '" aria-controls="' . esc_attr( $uid . '-p-' . $idx ) . '" tabindex="' . ( 0 === $idx ? '0' : '-1' ) . '">' . esc_html( $this->dynamic_tags->resolve_string( $p[0] ?? '' ) ) . '</button>';
				$pans .= '<div role="tabpanel" id="' . esc_attr( $uid . '-p-' . $idx ) . '" aria-labelledby="' . esc_attr( $uid . '-t-' . $idx ) . '"' . $hid . '>' . wp_kses_post( $this->dynamic_tags->resolve_string( $p[1] ?? '' ) ) . '</div>';
			}
			return '<div class="' . $cls( 'bc-tabs' ) . '"><div role="tablist" class="bc-tabs__list">' . $btns . '</div><div class="bc-tabs__panels">' . $pans . '</div></div>';
		}

		if ( 'accordion' === $short ) {
			$rows  = $lines( (string) ( $a['itemsText'] ?? "Section One|Accordion panel content.\nSection Two|Additional details." ) );
			$uid   = wp_unique_id( 'bc-acc-' );
			$multi = ! empty( $a['allowMultiple'] ) ? 'true' : 'false';
			$out   = '<div class="' . $cls( 'bc-accordion' ) . '" data-allow-multiple="' . $multi . '">';
			foreach ( $rows as $idx => $row ) {
				$p   = array_map( 'trim', explode( '|', $row, 2 ) );
				$pid = $uid . '-' . $idx;
				$out .= '<div class="bc-accordion__item"><button type="button" class="bc-accordion__trigger" aria-expanded="false" aria-controls="' . esc_attr( $pid ) . '"><span>' . esc_html( $this->dynamic_tags->resolve_string( $p[0] ?? '' ) ) . '</span><span aria-hidden="true">+</span></button><div id="' . esc_attr( $pid ) . '" class="bc-accordion__panel" hidden>' . wp_kses_post( $this->dynamic_tags->resolve_string( $p[1] ?? '' ) ) . '</div></div>';
			}
			return $out . '</div>';
		}

		if ( 'carousel' === $short ) {
			$rows = $lines( (string) ( $a['itemsText'] ?? "Slide 1|Fast CSS scroll-snap carousel\nSlide 2|Accessible keyboard navigation" ) );
			$out  = '<div class="' . $cls( 'bc-carousel' ) . '"><div class="bc-carousel__track" style="display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;">';
			foreach ( $rows as $row ) {
				$p = array_map( 'trim', explode( '|', $row, 2 ) );
				$out .= '<div class="bc-card" style="min-width:min(280px, 85vw);scroll-snap-align:start;flex:0 0 auto;"><h3>' . esc_html( $this->dynamic_tags->resolve_string( $p[0] ?? '' ) ) . '</h3><p>' . wp_kses_post( $this->dynamic_tags->resolve_string( $p[1] ?? '' ) ) . '</p></div>';
			}
			$out .= '</div><div style="display:flex;gap:8px;margin-top:10px;"><button type="button" class="bc-btn" style="min-width:44px;min-height:44px;" data-bc-carousel-prev="true" aria-label="Previous slide">&larr;</button><button type="button" class="bc-btn" style="min-width:44px;min-height:44px;" data-bc-carousel-next="true" aria-label="Next slide">&rarr;</button></div></div>';
			return $out;
		}

		if ( 'navigation' === $short ) {
			$rows = $lines( (string) ( $a['itemsText'] ?? "Home|/\nAbout|/about\nContact|/contact" ) );
			$out  = '<nav class="' . $cls( 'bc-nav' ) . '" aria-label="' . esc_attr( (string) ( $a['title'] ?? 'Navigation' ) ) . '"><ul style="display:flex;flex-wrap:wrap;gap:16px;list-style:none;margin:0;padding:0;">';
			foreach ( $rows as $row ) {
				$p = array_map( 'trim', explode( '|', $row, 2 ) );
				$out .= '<li><a href="' . esc_url( $p[1] ?? '#' ) . '">' . esc_html( $this->dynamic_tags->resolve_string( $p[0] ?? '' ) ) . '</a></li>';
			}
			return $out . '</ul></nav>';
		}

		return null;
	}

	private function render_query_block( array $attributes, string $content ): string {
		$post_type = sanitize_key( (string) ( $attributes['postType'] ?? 'post' ) );
		$per_page  = max( 1, min( 48, (int) ( $attributes['perPage'] ?? 6 ) ) );
		$cols      = max( 1, min( 4, (int) ( $attributes['columns'] ?? 3 ) ) );
		$gs        = sanitize_html_class( (string) ( $attributes['globalStyle'] ?? '' ) );

		$query = new \\WP_Query(
			array(
				'post_type'              => $post_type,
				'posts_per_page'         => $per_page,
				'post_status'            => 'publish',
				'ignore_sticky_posts'    => true,
				'no_found_rows'          => true,
				'update_post_term_cache' => false,
			)
		);

		if ( ! $query->have_posts() ) {
			return '<div class="bc-query-empty">' . esc_html__( 'No matching items found.', '${config.pluginSlug}' ) . '</div>';
		}

		$html = '<div class="' . esc_attr( trim( 'bc-query-loop bc-query-grid ' . $gs ) ) . '" style="grid-template-columns:repeat(' . $cols . ',minmax(0,1fr));">';
		while ( $query->have_posts() ) {
			$query->the_post();
			if ( '' !== trim( $content ) ) {
				$html .= $this->dynamic_tags->resolve_string( $content, (int) get_the_ID() );
			} else {
				$html .= '<article class="bc-card"><h3><a href="' . esc_url( (string) get_permalink() ) . '">' . esc_html( get_the_title() ) . '</a></h3><p>' . esc_html( wp_trim_words( get_the_excerpt(), 18 ) ) . '</p></article>';
			}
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
${generateEssentialBlocksPhpMethods()}
${generateGutenKitRenderMethodsPhp(config.pluginSlug)}
${generateOtterProRenderMethodsPhp(config.pluginSlug)}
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
				'bcConditionId'     => array( 'type' => 'string', 'default' => '' ),
				'bcInlineCondition' => array( 'type' => 'string', 'default' => '' ),
				'bcConditionInvert' => array( 'type' => 'boolean', 'default' => false ),
				'bcAnimation'       => array( 'type' => 'object', 'default' => array() ),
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
					'html'            => false,
					'align'           => ! empty( $def['supportsAlign'] ) ? array( 'wide', 'full' ) : false,
					'anchor'          => ! isset( $def['supportsAnchor'] ) || ! empty( $def['supportsAnchor'] ),
					'customClassName' => ! isset( $def['supportsCustomClassName'] ) || ! empty( $def['supportsCustomClassName'] ),
					'spacing'         => array(
						'margin'  => true,
						'padding' => true,
					),
				),
				'render_callback' => function ( $attrs, $content = '', $block = null ) use ( $def, $style_handle, $script_handle ): string {
					if ( wp_style_is( 'blockcraft-frontend', 'registered' ) ) {
						wp_enqueue_style( 'blockcraft-frontend' );
					}
					if ( wp_style_is( 'blockcraft-theme-shield', 'registered' ) ) {
						wp_enqueue_style( 'blockcraft-theme-shield' );
					}
					if ( $style_handle ) {
						wp_enqueue_style( $style_handle );
					}
					if ( $script_handle ) {
						wp_enqueue_script( $script_handle );
					}
					$rendered = $this->render_custom_block( $def, is_array( $attrs ) ? $attrs : array(), (string) $content, $block );
					return $this->apply_custom_wrapper_attributes( $rendered );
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

	/**
	 * Merge native WordPress wrapper attributes (margin, padding, anchor, customClassName, align)
	 * onto rendered custom block output.
	 */
	private function apply_custom_wrapper_attributes( string $html ): string {
		if (
			'' === trim( $html )
			|| ! function_exists( 'get_block_wrapper_attributes' )
			|| ! class_exists( '\\WP_Block_Supports' )
			|| empty( \\WP_Block_Supports::$block_to_render )
		) {
			return $html;
		}
		$wp_attrs = (string) get_block_wrapper_attributes( array( 'class' => 'bc-compat-root bc-custom-block' ) );
		$trimmed  = ltrim( $html );
		if ( '' !== $trimmed && '<' === $trimmed[0] && class_exists( '\\WP_HTML_Tag_Processor' ) ) {
			$processor = new \\WP_HTML_Tag_Processor( $trimmed );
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
		return '<div ' . $wp_attrs . '>' . $html . '</div>';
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
		$safe_slug = sanitize_file_name( $slug );
		if ( '' === $safe_slug ) {
			return null;
		}
		$bases = array(
			trailingslashit( get_stylesheet_directory() ) . 'blockcraft-blocks',
			trailingslashit( get_template_directory() ) . 'blockcraft-blocks',
			BLOCKCRAFT_DIR . 'theme-templates-starter/blockcraft-blocks',
		);
		foreach ( $bases as $base ) {
			$real_base = realpath( $base );
			if ( false === $real_base ) {
				continue;
			}
			$candidate = $base . '/' . $safe_slug . '/block.php';
			$real      = realpath( $candidate );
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
