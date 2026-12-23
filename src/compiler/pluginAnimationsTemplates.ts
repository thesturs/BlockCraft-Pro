import { StudioConfig } from '../types/plugin';

export function generateAnimationsPhp(config: StudioConfig): string {
  return `<?php
namespace ${config.phpNamespace};

defined( 'ABSPATH' ) || exit;

/**
 * Lightweight Block Animations Engine (Blocks Animation-equivalent).
 * - Universal support across ALL Gutenberg blocks (core, BlockCraft, custom, third-party).
 * - Uses native WordPress WP_HTML_Tag_Processor to safely inject data-bc-* attributes.
 * - Strictly on-demand: enqueues CSS/JS ONLY when an animated block or inline count/typing
 *   effect actually renders on the current frontend page.
 */
final class Animations {
	private array $settings;

	public function __construct( array $settings ) {
		$this->settings = $settings;
	}

	public function register(): void {
		$anim = $this->settings['animations'] ?? array();
		if ( isset( $anim['enabled'] ) && ! $anim['enabled'] ) {
			return;
		}
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_filter( 'render_block', array( $this, 'inject_block_animation' ), 20, 2 );
	}

	public function register_assets(): void {
		wp_register_style(
			'blockcraft-animations',
			BLOCKCRAFT_URL . 'assets/css/blockcraft-animations.css',
			array(),
			BLOCKCRAFT_VERSION
		);
		wp_register_script(
			'blockcraft-animations',
			BLOCKCRAFT_URL . 'assets/js/blockcraft-animations.js',
			array(),
			BLOCKCRAFT_VERSION,
			array(
				'strategy'  => 'defer',
				'in_footer' => true,
			)
		);
	}

	public function inject_block_animation( $block_content, $block = array() ): string {
		$block_content = (string) $block_content;
		$block         = is_array( $block ) ? $block : array();
		if ( '' === trim( $block_content ) || is_admin() ) {
			return $block_content;
		}

		$has_inline = str_contains( $block_content, 'data-bc-count' )
			|| str_contains( $block_content, 'data-bc-typing' )
			|| str_contains( $block_content, 'data-bc-anim' );

		$attr   = is_array( $block['attrs']['bcAnimation'] ?? null ) ? $block['attrs']['bcAnimation'] : array();
		$effect = sanitize_key( (string) ( $attr['effect'] ?? '' ) );

		if ( '' === $effect && ! $has_inline ) {
			return $block_content;
		}

		wp_enqueue_style( 'blockcraft-animations' );
		wp_enqueue_script( 'blockcraft-animations' );

		if ( '' === $effect || ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
			return $block_content;
		}

		$defaults   = $this->settings['animations'] ?? array();
		$duration   = max( 100, min( 3000, (int) ( $attr['durationMs'] ?? $defaults['defaultDurationMs'] ?? 550 ) ) );
		$delay      = max( 0, min( 3000, (int) ( $attr['delayMs'] ?? $defaults['defaultDelayMs'] ?? 0 ) ) );
		$raw_easing = trim( (string) ( $attr['easing'] ?? 'cubic-bezier(0.16, 1, 0.3, 1)' ) );
		$safe_named = array( 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear' );
		if ( in_array( $raw_easing, $safe_named, true ) || 1 === preg_match( '/^cubic-bezier\\(\\s*-?\\d*\\.?\\d+\\s*,\\s*-?\\d*\\.?\\d+\\s*,\\s*-?\\d*\\.?\\d+\\s*,\\s*-?\\d*\\.?\\d+\\s*\\)$/', $raw_easing ) ) {
			$easing = $raw_easing;
		} else {
			$easing = 'cubic-bezier(0.16, 1, 0.3, 1)';
		}
		$trigger  = ( (string) ( $attr['trigger'] ?? 'viewport' ) ) === 'hover' ? 'hover' : 'viewport';

		$processor = new \\WP_HTML_Tag_Processor( $block_content );
		if ( $processor->next_tag() ) {
			$processor->set_attribute( 'data-bc-anim', $effect );
			$processor->set_attribute( 'data-bc-trigger', $trigger );
			$processor->set_attribute( 'data-bc-duration', (string) $duration );
			$processor->set_attribute( 'data-bc-delay', (string) $delay );
			$existing_style = (string) $processor->get_attribute( 'style' );
			$vars           = sprintf( '--bc-anim-dur:%dms;--bc-anim-delay:%dms;--bc-anim-ease:%s;', $duration, $delay, $easing );
			$processor->set_attribute( 'style', trim( $existing_style . ( '' !== $existing_style && ! str_ends_with( trim( $existing_style ), ';' ) ? ';' : '' ) . $vars ) );
			return $processor->get_updated_html();
		}

		return $block_content;
	}
}
`;
}

export function generateAnimationsCss(config: StudioConfig): string {
  const reducedGuard = config.animations.respectReducedMotion
    ? `
@media (prefers-reduced-motion: reduce) {
  [data-bc-anim] {
    opacity: 1 !important;
    transform: none !important;
    animation: none !important;
    transition: none !important;
  }
}`
    : '';

  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Lightweight Block Animations CSS
 * Pure GPU-composited transform & opacity keyframes (~2 KB). Loaded strictly on demand.
 */

[data-bc-anim]:not([data-bc-trigger="hover"]):not(.bc-anim-visible) {
  opacity: 0;
  will-change: transform, opacity;
}

[data-bc-anim].bc-anim-visible,
[data-bc-anim][data-bc-trigger="hover"]:hover {
  animation-duration: var(--bc-anim-dur, ${config.animations.defaultDurationMs}ms);
  animation-delay: var(--bc-anim-delay, ${config.animations.defaultDelayMs}ms);
  animation-timing-function: var(--bc-anim-ease, cubic-bezier(0.16, 1, 0.3, 1));
  animation-fill-mode: both;
}

[data-bc-anim="fade"].bc-anim-visible,
[data-bc-anim="fade"][data-bc-trigger="hover"]:hover { animation-name: bc-fade; }
[data-bc-anim="fade-up"].bc-anim-visible,
[data-bc-anim="fade-up"][data-bc-trigger="hover"]:hover { animation-name: bc-fade-up; }
[data-bc-anim="fade-down"].bc-anim-visible,
[data-bc-anim="fade-down"][data-bc-trigger="hover"]:hover { animation-name: bc-fade-down; }
[data-bc-anim="fade-left"].bc-anim-visible,
[data-bc-anim="fade-left"][data-bc-trigger="hover"]:hover { animation-name: bc-fade-left; }
[data-bc-anim="fade-right"].bc-anim-visible,
[data-bc-anim="fade-right"][data-bc-trigger="hover"]:hover { animation-name: bc-fade-right; }
[data-bc-anim="slide-up"].bc-anim-visible,
[data-bc-anim="slide-up"][data-bc-trigger="hover"]:hover { animation-name: bc-slide-up; }
[data-bc-anim="slide-down"].bc-anim-visible,
[data-bc-anim="slide-down"][data-bc-trigger="hover"]:hover { animation-name: bc-slide-down; }
[data-bc-anim="slide-left"].bc-anim-visible,
[data-bc-anim="slide-left"][data-bc-trigger="hover"]:hover { animation-name: bc-slide-left; }
[data-bc-anim="slide-right"].bc-anim-visible,
[data-bc-anim="slide-right"][data-bc-trigger="hover"]:hover { animation-name: bc-slide-right; }
[data-bc-anim="zoom-in"].bc-anim-visible,
[data-bc-anim="zoom-in"][data-bc-trigger="hover"]:hover { animation-name: bc-zoom-in; }
[data-bc-anim="zoom-out"].bc-anim-visible,
[data-bc-anim="zoom-out"][data-bc-trigger="hover"]:hover { animation-name: bc-zoom-out; }
[data-bc-anim="bounce-in"].bc-anim-visible,
[data-bc-anim="bounce-in"][data-bc-trigger="hover"]:hover { animation-name: bc-bounce-in; }
[data-bc-anim="flip-x"].bc-anim-visible,
[data-bc-anim="flip-x"][data-bc-trigger="hover"]:hover { animation-name: bc-flip-x; }
[data-bc-anim="flip-y"].bc-anim-visible,
[data-bc-anim="flip-y"][data-bc-trigger="hover"]:hover { animation-name: bc-flip-y; }
[data-bc-anim="rotate-in"].bc-anim-visible,
[data-bc-anim="rotate-in"][data-bc-trigger="hover"]:hover { animation-name: bc-rotate-in; }

@keyframes bc-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes bc-fade-up { from { opacity: 0; transform: translate3d(0, 22px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-fade-down { from { opacity: 0; transform: translate3d(0, -22px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-fade-left { from { opacity: 0; transform: translate3d(24px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-fade-right { from { opacity: 0; transform: translate3d(-24px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-slide-up { from { opacity: 0.2; transform: translate3d(0, 32px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-slide-down { from { opacity: 0.2; transform: translate3d(0, -32px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-slide-left { from { opacity: 0.2; transform: translate3d(32px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-slide-right { from { opacity: 0.2; transform: translate3d(-32px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes bc-zoom-in { from { opacity: 0; transform: scale3d(0.9, 0.9, 1); } to { opacity: 1; transform: scale3d(1, 1, 1); } }
@keyframes bc-zoom-out { from { opacity: 0; transform: scale3d(1.08, 1.08, 1); } to { opacity: 1; transform: scale3d(1, 1, 1); } }
@keyframes bc-bounce-in {
  0% { opacity: 0; transform: scale3d(0.88, 0.88, 1); }
  65% { opacity: 1; transform: scale3d(1.03, 1.03, 1); }
  100% { opacity: 1; transform: scale3d(1, 1, 1); }
}
@keyframes bc-flip-x { from { opacity: 0; transform: perspective(600px) rotateX(28deg); } to { opacity: 1; transform: perspective(600px) rotateX(0); } }
@keyframes bc-flip-y { from { opacity: 0; transform: perspective(600px) rotateY(28deg); } to { opacity: 1; transform: perspective(600px) rotateY(0); } }
@keyframes bc-rotate-in { from { opacity: 0; transform: rotate(-6deg) scale(0.96); } to { opacity: 1; transform: rotate(0) scale(1); } }

[data-bc-typing]::after {
  content: "|";
  margin-left: 2px;
  opacity: 0.7;
}
[data-bc-typing].bc-typing-done::after {
  display: none;
}
${reducedGuard}
`;
}

export function generateAnimationsJs(config: StudioConfig): string {
  const threshold = Math.max(0.05, Math.min(0.6, config.animations.viewportOffsetPercent / 100));
  return `/**
 * BlockCraft Pro v${config.pluginVersion} — Lightweight Block Animations Runtime
 * IntersectionObserver viewport trigger + Count-Up Number + Typing Text.
 * Zero dependencies; loaded strictly on pages with animated blocks.
 */
(function () {
  'use strict';

  var reduceMotion = ${config.animations.respectReducedMotion ? "window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches" : 'false'};
  var animateOnce = ${config.animations.animateOnce ? 'true' : 'false'};

  function revealAllImmediately() {
    document.querySelectorAll('[data-bc-anim]').forEach(function (el) {
      el.classList.add('bc-anim-visible');
    });
  }

  function runCountUp(el) {
    if (el.dataset.bcCounted === '1') return;
    el.dataset.bcCounted = '1';
    var target = parseFloat(el.getAttribute('data-bc-count') || el.textContent.replace(/[^0-9.-]/g, '')) || 0;
    var prefix = el.getAttribute('data-bc-prefix') || '';
    var suffix = el.getAttribute('data-bc-suffix') || '';
    var dur = parseInt(el.getAttribute('data-bc-duration') || '900', 10);
    if (reduceMotion) {
      el.textContent = prefix + target.toLocaleString() + suffix;
      return;
    }
    var start = performance.now();
    function step(now) {
      var progress = Math.min(1, (now - start) / Math.max(200, dur));
      var eased = 1 - Math.pow(1 - progress, 3);
      var val = Math.round(target * eased);
      el.textContent = prefix + val.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function runTyping(el) {
    if (el.dataset.bcTyped === '1') return;
    el.dataset.bcTyped = '1';
    var full = el.getAttribute('data-bc-typing') || el.textContent || '';
    var speed = Math.max(15, parseInt(el.getAttribute('data-bc-speed') || '45', 10));
    if (reduceMotion) {
      el.textContent = full;
      el.classList.add('bc-typing-done');
      return;
    }
    el.textContent = '';
    var idx = 0;
    var timer = window.setInterval(function () {
      idx += 1;
      el.textContent = full.slice(0, idx);
      if (idx >= full.length) {
        window.clearInterval(timer);
        el.classList.add('bc-typing-done');
      }
    }, speed);
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealAllImmediately();
      document.querySelectorAll('[data-bc-count]').forEach(runCountUp);
      document.querySelectorAll('[data-bc-typing]').forEach(runTyping);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.isIntersecting) {
          if (el.hasAttribute('data-bc-anim')) el.classList.add('bc-anim-visible');
          if (el.hasAttribute('data-bc-count')) runCountUp(el);
          if (el.hasAttribute('data-bc-typing')) runTyping(el);
          if (animateOnce) observer.unobserve(el);
        } else if (!animateOnce && el.hasAttribute('data-bc-anim')) {
          el.classList.remove('bc-anim-visible');
        }
      });
    }, { threshold: ${threshold.toFixed(2)} });

    document.querySelectorAll('[data-bc-anim]:not([data-bc-trigger="hover"]), [data-bc-count], [data-bc-typing]').forEach(function (el) {
      observer.observe(el);
    });
  });
})();
`;
}
