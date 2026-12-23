/**
 * BlockCraft Pro v3.0.0 — Modular Essential Blocks PHP Renderers, CSS & Deferred Vanilla JS
 *
 * Powers all 14 brand-new Essential Blocks by WPDeveloper-style blocks plus
 * shared Essential Blocks Preset 1/2/3 styles and responsive visibility classes.
 * Zero form blocks, zero external API-key widgets, PHP 7.4–8.4 compatible.
 */

export function generateEssentialBlocksFrontendCss(): string {
  return `/* BlockCraft Pro v3.0.0 — Essential Blocks Style Module (On-Demand) */
.bc-eb-row{width:100%;margin-inline:auto;display:grid;gap:var(--bc-row-gap,24px);box-sizing:border-box}
.bc-eb-row--100{grid-template-columns:1fr}
.bc-eb-row--50-50{grid-template-columns:repeat(2,minmax(0,1fr))}
.bc-eb-row--33-67{grid-template-columns:minmax(0,1fr) minmax(0,2fr)}
.bc-eb-row--67-33{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}
.bc-eb-row--25-75{grid-template-columns:minmax(0,1fr) minmax(0,3fr)}
.bc-eb-row--75-25{grid-template-columns:minmax(0,3fr) minmax(0,1fr)}
.bc-eb-row--33-33-33{grid-template-columns:repeat(3,minmax(0,1fr))}
.bc-eb-row--25-25-25-25{grid-template-columns:repeat(4,minmax(0,1fr))}
@media (max-width:900px){.bc-eb-row--33-33-33,.bc-eb-row--25-25-25-25{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:767px){.bc-eb-row.is-stack-mobile{grid-template-columns:1fr!important}}

.bc-eb-flex{display:flex;width:100%;box-sizing:border-box}

/* Call to Action */
.bc-eb-cta{padding:clamp(24px,4vw,44px);border-radius:14px;border:1px solid #e2e8f0;background:#fff;display:flex;flex-direction:column;gap:14px;align-items:flex-start;box-sizing:border-box}
.bc-eb-cta__badge{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;background:color-mix(in srgb,var(--bc-accent,#2563eb) 12%,transparent);color:var(--bc-accent,#2563eb)}
.bc-eb-cta__title{margin:0;font-size:clamp(1.35rem,2.4vw,1.95rem);line-height:1.2;font-weight:800;color:inherit}
.bc-eb-cta__desc{margin:0;font-size:.97rem;line-height:1.6;color:#475569;max-width:60ch}
.bc-eb-cta__acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.bc-eb-cta__btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 22px;border-radius:8px;font-size:.92rem;font-weight:600;text-decoration:none;background:var(--bc-accent,#2563eb);color:#fff;transition:transform .16s ease,opacity .16s ease}
.bc-eb-cta__btn:hover{opacity:.92;transform:translateY(-1px)}
.bc-eb-cta__btn--sec{background:transparent;color:var(--bc-accent,#2563eb);border:1.5px solid var(--bc-accent,#2563eb)}

/* Notice / Alert */
.bc-eb-notice{position:relative;display:flex;align-items:flex-start;gap:12px;padding:16px 18px;border-radius:10px;border:1px solid #bfdbfe;background:#eff6ff;color:#1e3a8a;box-sizing:border-box}
.bc-eb-notice--success{border-color:#bbf7d0;background:#f0fdf4;color:#14532d}
.bc-eb-notice--warning{border-color:#fde68a;background:#fffbeb;color:#78350f}
.bc-eb-notice--danger{border-color:#fecaca;background:#fef2f2;color:#7f1d1d}
.bc-eb-notice__ico{font-size:18px;line-height:1.2;flex-shrink:0}
.bc-eb-notice__body{flex:1 1 auto;min-width:0}
.bc-eb-notice__title{margin:0 0 4px;font-size:.98rem;font-weight:700;color:inherit}
.bc-eb-notice__msg{margin:0;font-size:.9rem;line-height:1.55;opacity:.92}
.bc-eb-notice__close{appearance:none;border:0;background:transparent;color:inherit;opacity:.65;cursor:pointer;min-width:34px;min-height:34px;border-radius:6px;font-size:18px;line-height:1;display:inline-flex;align-items:center;justify-content:center}
.bc-eb-notice__close:hover{opacity:1;background:rgba(15,23,42,.06)}

/* Interactive Promo */
.bc-eb-promo{position:relative;display:block;overflow:hidden;border-radius:14px;background:#0f172a;color:#fff;text-decoration:none;box-sizing:border-box}
.bc-eb-promo__img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .45s ease,opacity .45s ease;opacity:.82}
.bc-eb-promo__overlay{position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,23,42,.15) 0%,rgba(15,23,42,.78) 100%);display:flex;flex-direction:column;justify-content:flex-end;padding:24px;transition:background .3s ease}
.bc-eb-promo__title{margin:0 0 6px;font-size:1.35rem;font-weight:800;color:#fff;transition:transform .3s ease}
.bc-eb-promo__desc{margin:0;font-size:.92rem;line-height:1.5;color:rgba(255,255,255,.88);transition:transform .3s ease,opacity .3s ease}
.bc-eb-promo--apollo:hover .bc-eb-promo__img,.bc-eb-promo--lily:hover .bc-eb-promo__img{transform:scale(1.07);opacity:.65}
.bc-eb-promo--sadie:hover .bc-eb-promo__title{transform:translateY(-6px)}
.bc-eb-promo--layla .bc-eb-promo__overlay::after,.bc-eb-promo--oscar .bc-eb-promo__overlay::after{content:"";position:absolute;inset:14px;border:1.5px solid rgba(255,255,255,.55);border-radius:8px;opacity:0;transform:scale(.94);transition:opacity .3s ease,transform .3s ease;pointer-events:none}
.bc-eb-promo--layla:hover .bc-eb-promo__overlay::after,.bc-eb-promo--oscar:hover .bc-eb-promo__overlay::after{opacity:1;transform:scale(1)}
.bc-eb-promo--jazz:hover .bc-eb-promo__img{transform:scale(1.08) rotate(1.2deg)}

/* Interactive Cards */
.bc-eb-icards{display:grid;gap:20px;grid-template-columns:repeat(var(--bc-cols,3),minmax(0,1fr))}
@media (max-width:900px){.bc-eb-icards{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.bc-eb-icards{grid-template-columns:1fr}}
.bc-eb-icard{position:relative;padding:24px;border-radius:14px;border:1px solid #e2e8f0;background:#fff;display:flex;flex-direction:column;gap:10px;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;overflow:hidden}
.bc-eb-icards--lift .bc-eb-icard:hover{transform:translateY(-6px);box-shadow:0 16px 34px rgba(15,23,42,.1);border-color:var(--bc-accent,#2563eb)}
.bc-eb-icards--glow .bc-eb-icard:hover{border-color:var(--bc-accent,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--bc-accent,#2563eb) 18%,transparent)}
.bc-eb-icards--bar .bc-eb-icard::before{content:"";position:absolute;top:0;left:0;right:0;height:4px;background:var(--bc-accent,#2563eb);transform:scaleX(0);transform-origin:left;transition:transform .24s ease}
.bc-eb-icards--bar .bc-eb-icard:hover::before{transform:scaleX(1)}
.bc-eb-icards--zoom .bc-eb-icard:hover{transform:scale(1.025);box-shadow:0 14px 30px rgba(15,23,42,.09)}
.bc-eb-icard__badge{display:inline-flex;align-self:flex-start;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:700;background:color-mix(in srgb,var(--bc-accent,#2563eb) 12%,transparent);color:var(--bc-accent,#2563eb)}
.bc-eb-icard__title{margin:0;font-size:1.08rem;font-weight:700;color:#0f172a}
.bc-eb-icard__desc{margin:0;font-size:.9rem;line-height:1.55;color:#475569;flex:1 1 auto}
.bc-eb-icard__cta{font-size:.86rem;font-weight:600;color:var(--bc-accent,#2563eb);text-decoration:none}

/* Parallax Slider */
.bc-eb-pslider{position:relative;overflow:hidden;border-radius:16px;background:#0f172a;color:#fff;box-sizing:border-box}
.bc-eb-pslider__track{display:flex;transition:transform .5s cubic-bezier(.22,.61,.36,1);height:100%}
.bc-eb-pslider__slide{flex:0 0 100%;position:relative;min-height:100%;display:flex;align-items:center;justify-content:center;padding:clamp(28px,5vw,60px);box-sizing:border-box;background-size:cover;background-position:center}
.bc-eb-pslider__slide::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(15,23,42,.74),rgba(15,23,42,.42))}
.bc-eb-pslider__inner{position:relative;z-index:2;max-width:640px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px}
.bc-eb-pslider__title{margin:0;font-size:clamp(1.5rem,3vw,2.4rem);font-weight:800;line-height:1.15;color:#fff}
.bc-eb-pslider__sub{margin:0;font-size:1rem;line-height:1.6;color:rgba(255,255,255,.88)}
.bc-eb-pslider__nav{position:absolute;top:50%;transform:translateY(-50%);z-index:4;width:44px;height:44px;border-radius:999px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.55);color:#fff;cursor:pointer;font-size:20px;display:inline-flex;align-items:center;justify-content:center}
.bc-eb-pslider__nav--prev{left:14px}
.bc-eb-pslider__nav--next{right:14px}
.bc-eb-pslider__dots{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);z-index:4;display:flex;gap:8px}
.bc-eb-pslider__dot{width:10px;height:10px;border-radius:999px;border:0;padding:0;background:rgba(255,255,255,.45);cursor:pointer}
.bc-eb-pslider__dot.is-active{background:#fff;width:24px}

/* Table of Contents */
.bc-eb-toc{border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;padding:18px 20px;box-sizing:border-box}
.bc-eb-toc.is-sticky{position:sticky;top:24px}
.bc-eb-toc__head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.bc-eb-toc__title{margin:0;font-size:1rem;font-weight:700;color:#0f172a}
.bc-eb-toc__toggle{appearance:none;border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 10px;font-size:12px;font-weight:600;color:#334155;cursor:pointer}
.bc-eb-toc__list{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:.92rem}
.bc-eb-toc__list--minimal{list-style:none;padding-left:0}
.bc-eb-toc__list a{color:#334155;text-decoration:none}
.bc-eb-toc__list a:hover{color:var(--bc-accent,#2563eb);text-decoration:underline}

/* Taxonomy */
.bc-eb-tax{display:flex;flex-wrap:wrap;gap:10px}
.bc-eb-tax--grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.bc-eb-tax--list{display:flex;flex-direction:column;gap:8px}
.bc-eb-tax__item{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-radius:999px;border:1px solid #e2e8f0;background:#fff;color:#0f172a;font-size:.88rem;font-weight:600;text-decoration:none;transition:border-color .15s ease,color .15s ease,background-color .15s ease}
.bc-eb-tax--grid .bc-eb-tax__item,.bc-eb-tax--list .bc-eb-tax__item{border-radius:10px}
.bc-eb-tax__item:hover{border-color:var(--bc-accent,#2563eb);color:var(--bc-accent,#2563eb);background:color-mix(in srgb,var(--bc-accent,#2563eb) 6%,#fff)}
.bc-eb-tax__cnt{font-size:.78rem;padding:2px 7px;border-radius:999px;background:#f1f5f9;color:#475569}

/* Sliders (Post Carousel, Testimonial Slider, Woo Product Carousel) */
.bc-eb-slider{position:relative}
.bc-eb-slider__track{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - (var(--bc-slides,3) - 1) * 18px) / var(--bc-slides,3));gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;padding-bottom:6px;scrollbar-width:thin}
@media (max-width:960px){.bc-eb-slider__track{grid-auto-columns:calc((100% - 18px) / 2)}}
@media (max-width:640px){.bc-eb-slider__track{grid-auto-columns:100%}}
.bc-eb-slider__item{scroll-snap-align:start;min-width:0}
.bc-eb-slider__ctrls{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
.bc-eb-slider__arrows{display:flex;gap:8px}
.bc-eb-slider__btn{width:40px;height:40px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer;font-size:16px;display:inline-flex;align-items:center;justify-content:center}
.bc-eb-slider__btn:hover{border-color:var(--bc-accent,#2563eb);color:var(--bc-accent,#2563eb)}
.bc-eb-slider__dots{display:flex;gap:6px;align-items:center}
.bc-eb-slider__dot{width:8px;height:8px;border-radius:999px;border:0;padding:0;background:#cbd5e1;cursor:pointer}
.bc-eb-slider__dot.is-active{background:var(--bc-accent,#2563eb);width:20px}

/* Testimonial Slider Card */
.bc-eb-ts-card{height:100%;padding:22px;border-radius:14px;border:1px solid #e2e8f0;background:#fff;display:flex;flex-direction:column;gap:12px;box-sizing:border-box}
.bc-eb-ts-stars{color:#f59e0b;font-size:15px;letter-spacing:2px}
.bc-eb-ts-quote{margin:0;font-size:.94rem;line-height:1.65;color:#334155;flex:1 1 auto}
.bc-eb-ts-meta{display:flex;align-items:center;gap:10px}
.bc-eb-ts-avatar{width:40px;height:40px;border-radius:999px;object-fit:cover;background:#e2e8f0;display:inline-flex;align-items:center;justify-content:center;font-weight:700;color:#475569;flex-shrink:0}

/* Stack Cards */
.bc-eb-stack{display:flex;flex-direction:column;gap:var(--bc-stack-gap,28px)}
.bc-eb-stack__card{position:sticky;top:var(--bc-stack-top,88px);padding:clamp(22px,3.5vw,36px);border-radius:16px;border:1px solid #e2e8f0;background:#fff;box-shadow:0 12px 32px rgba(15,23,42,.08);display:flex;flex-direction:column;gap:10px}
.bc-eb-stack__badge{display:inline-flex;align-self:flex-start;padding:4px 10px;border-radius:6px;font-size:11.5px;font-weight:700;background:color-mix(in srgb,var(--bc-accent,#2563eb) 12%,transparent);color:var(--bc-accent,#2563eb)}
.bc-eb-stack__title{margin:0;font-size:1.3rem;font-weight:800;color:#0f172a}
.bc-eb-stack__desc{margin:0;font-size:.95rem;line-height:1.6;color:#475569}

/* Woo Product Grid & Carousel */
.bc-eb-woo-grid{display:grid;gap:20px;grid-template-columns:repeat(var(--bc-cols,4),minmax(0,1fr))}
@media (max-width:1024px){.bc-eb-woo-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:600px){.bc-eb-woo-grid{grid-template-columns:1fr}}
.bc-eb-woo-card{position:relative;border:1px solid #e2e8f0;border-radius:14px;background:#fff;overflow:hidden;display:flex;flex-direction:column;transition:transform .2s ease,box-shadow .2s ease}
.bc-eb-woo-card:hover{transform:translateY(-4px);box-shadow:0 14px 30px rgba(15,23,42,.09)}
.bc-eb-woo-sale{position:absolute;top:10px;left:10px;z-index:2;padding:3px 9px;border-radius:999px;background:#ef4444;color:#fff;font-size:11px;font-weight:700}
.bc-eb-woo-media{aspect-ratio:4/3;background:#f8fafc;overflow:hidden}
.bc-eb-woo-media img{width:100%;height:100%;object-fit:cover;display:block}
.bc-eb-woo-body{padding:16px;display:flex;flex-direction:column;gap:8px;flex:1 1 auto}
.bc-eb-woo-title{margin:0;font-size:.98rem;font-weight:700;color:#0f172a}
.bc-eb-woo-title a{color:inherit;text-decoration:none}
.bc-eb-woo-price{font-size:1rem;font-weight:700;color:var(--bc-accent,#2563eb)}
.bc-eb-woo-rating{font-size:.82rem;color:#f59e0b}
.bc-eb-woo-btn{margin-top:auto;display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:8px 14px;border-radius:8px;background:var(--bc-accent,#2563eb);color:#fff;font-size:.85rem;font-weight:600;text-decoration:none}

@media (prefers-reduced-motion:reduce){.bc-eb-pslider__track,.bc-eb-icard,.bc-eb-promo__img,.bc-eb-woo-card{transition:none!important}}
`;
}

export function generateEssentialBlocksFrontendJs(): string {
  return `/**
 * BlockCraft Pro v3.0.0 — Essential Blocks Vanilla Interactive Runtime
 * Powers Notice dismissal, Parallax Slider, Post/Testimonial/Woo Sliders, and Table of Contents.
 */
(function () {
  'use strict';

  function initNotices() {
    document.querySelectorAll('[data-bc-eb-notice]').forEach(function (box) {
      var btn = box.querySelector('[data-bc-eb-dismiss]');
      if (!btn || btn.getAttribute('data-bound')) return;
      btn.setAttribute('data-bound', '1');
      btn.addEventListener('click', function () {
        box.hidden = true;
      });
    });
  }

  function initParallaxSliders() {
    document.querySelectorAll('[data-bc-pslider]').forEach(function (root) {
      if (root.getAttribute('data-bound')) return;
      root.setAttribute('data-bound', '1');
      var track = root.querySelector('.bc-eb-pslider__track');
      var slides = root.querySelectorAll('.bc-eb-pslider__slide');
      var dots = root.querySelectorAll('.bc-eb-pslider__dot');
      var prev = root.querySelector('[data-ps-prev]');
      var next = root.querySelector('[data-ps-next]');
      if (!track || slides.length === 0) return;
      var index = 0;
      function go(i) {
        index = (i + slides.length) % slides.length;
        track.style.transform = 'translateX(-' + (index * 100) + '%)';
        dots.forEach(function (d, di) { d.classList.toggle('is-active', di === index); });
      }
      if (prev) prev.addEventListener('click', function () { go(index - 1); });
      if (next) next.addEventListener('click', function () { go(index + 1); });
      dots.forEach(function (d, di) { d.addEventListener('click', function () { go(di); }); });
    });
  }

  function initEbSliders() {
    document.querySelectorAll('[data-bc-eb-slider]').forEach(function (root) {
      if (root.getAttribute('data-bound')) return;
      root.setAttribute('data-bound', '1');
      var track = root.querySelector('.bc-eb-slider__track');
      var prev = root.querySelector('[data-eb-prev]');
      var next = root.querySelector('[data-eb-next]');
      var dots = root.querySelectorAll('.bc-eb-slider__dot');
      if (!track) return;
      var step = function () { return Math.max(260, track.clientWidth * 0.85); };
      if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
      if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
      dots.forEach(function (d, idx) {
        d.addEventListener('click', function () {
          var item = track.children[idx];
          if (item) track.scrollTo({ left: item.offsetLeft, behavior: 'smooth' });
          dots.forEach(function (x, xi) { x.classList.toggle('is-active', xi === idx); });
        });
      });
    });
  }

  function initTableOfContents() {
    document.querySelectorAll('[data-bc-toc]').forEach(function (toc) {
      if (toc.getAttribute('data-bound')) return;
      toc.setAttribute('data-bound', '1');
      var list = toc.querySelector('.bc-eb-toc__list');
      var toggle = toc.querySelector('.bc-eb-toc__toggle');
      if (toggle && list) {
        toggle.addEventListener('click', function () {
          var open = toggle.getAttribute('aria-expanded') !== 'false';
          toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
          toggle.textContent = open ? 'Show' : 'Hide';
          list.hidden = open;
        });
      }
      if (!list) return;
      var levels = (toc.getAttribute('data-levels') || 'h2,h3').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
      var smooth = toc.getAttribute('data-smooth') === 'true';
      var scope = document.querySelector('main, article, .entry-content') || document.body;
      var headings = Array.prototype.slice.call(scope.querySelectorAll(levels.join(','))).filter(function (h) {
        return !toc.contains(h) && (h.textContent || '').trim() !== '';
      });
      if (headings.length === 0) return;
      list.innerHTML = '';
      headings.forEach(function (h, idx) {
        if (!h.id) {
          var slug = (h.textContent || '').toLowerCase().replace(new RegExp('[^a-z0-9]+', 'g'), '-').replace(new RegExp('^-|-$', 'g'), '');
          h.id = (slug || 'section') + '-' + (idx + 1);
        }
        var li = document.createElement('li');
        var levelNum = parseInt(h.tagName.replace('H', ''), 10) || 2;
        if (levelNum > 2) li.style.marginLeft = ((levelNum - 2) * 14) + 'px';
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = (h.textContent || '').trim();
        if (smooth) {
          a.addEventListener('click', function (e) {
            e.preventDefault();
            h.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (window.history && window.history.replaceState) window.history.replaceState(null, '', '#' + h.id);
          });
        }
        li.appendChild(a);
        list.appendChild(li);
      });
    });
  }

  function boot() {
    initNotices();
    initParallaxSliders();
    initEbSliders();
    initTableOfContents();
  }

  window.__bcReinitHooks = window.__bcReinitHooks || [];
  window.__bcReinitHooks.push(boot);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
`;
}

export function generateEssentialBlocksPhpMethods(): string {
  return `
	/**
	 * Render all 14 brand-new Essential Blocks by WPDeveloper-style blocks.
	 */
	private function render_essential_block( string $short, array $a, string $content ): ?string {
		$gs     = sanitize_html_class( (string) ( $a['globalStyle'] ?? '' ) );
		$accent = sanitize_hex_color( (string) ( $a['accentColor'] ?? '' ) );
		$astyle = is_string( $accent ) && '' !== $accent ? '--bc-accent:' . $accent . ';' : '';

		// 1. Row (Columns) — InnerBlocks
		if ( 'row' === $short ) {
			$layout = sanitize_key( (string) ( $a['columnLayout'] ?? '50-50' ) );
			$valid  = array( '100', '50-50', '33-67', '67-33', '25-75', '75-25', '33-33-33', '25-25-25-25' );
			if ( ! in_array( $layout, $valid, true ) ) {
				$layout = '50-50';
			}
			$gap   = max( 0, min( 64, (int) ( $a['gap'] ?? 24 ) ) );
			$maxw  = max( 640, min( 1600, (int) ( $a['maxWidth'] ?? 1200 ) ) );
			$pad   = max( 0, min( 80, (int) ( $a['padding'] ?? 20 ) ) );
			$raw_va = (string) ( $a['verticalAlign'] ?? 'stretch' );
			$align  = in_array( $raw_va, array( 'stretch', 'start', 'center', 'end' ), true ) ? $raw_va : 'stretch';
			$stack  = ! isset( $a['stackOnMobile'] ) || ! empty( $a['stackOnMobile'] );
			$cls    = trim( 'bc-eb-row bc-eb-row--' . $layout . ( $stack ? ' is-stack-mobile' : '' ) . ' ' . $gs );
			$sty    = sprintf( '--bc-row-gap:%dpx;max-width:%dpx;padding:%dpx;align-items:%s;', $gap, $maxw, $pad, esc_attr( $align ) );
			return '<div class="' . esc_attr( $cls ) . '" style="' . esc_attr( $sty ) . '">' . $this->dynamic_tags->resolve_string( $content ) . '</div>';
		}

		// 2. Flex Container — InnerBlocks
		if ( 'flex-container' === $short ) {
			$raw_dir = (string) ( $a['direction'] ?? 'row' );
			$dir     = in_array( $raw_dir, array( 'row', 'column', 'row-reverse', 'column-reverse' ), true ) ? $raw_dir : 'row';
			$wrap    = 'nowrap' === ( $a['wrap'] ?? 'wrap' ) ? 'nowrap' : 'wrap';
			$raw_j   = (string) ( $a['justifyContent'] ?? 'flex-start' );
			$just    = in_array( $raw_j, array( 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly' ), true ) ? $raw_j : 'flex-start';
			$raw_ai  = (string) ( $a['alignItems'] ?? 'center' );
			$align   = in_array( $raw_ai, array( 'stretch', 'flex-start', 'center', 'flex-end' ), true ) ? $raw_ai : 'center';
			$gap   = max( 0, min( 64, (int) ( $a['gap'] ?? 16 ) ) );
			$pad   = max( 0, min( 80, (int) ( $a['padding'] ?? 20 ) ) );
			$minh  = max( 0, min( 600, (int) ( $a['minHeight'] ?? 0 ) ) );
			$sty   = sprintf(
				'flex-direction:%s;flex-wrap:%s;justify-content:%s;align-items:%s;gap:%dpx;padding:%dpx;%s',
				esc_attr( $dir ),
				esc_attr( $wrap ),
				esc_attr( $just ),
				esc_attr( $align ),
				$gap,
				$pad,
				$minh > 0 ? 'min-height:' . $minh . 'px;' : ''
			);
			return '<div class="' . esc_attr( trim( 'bc-eb-flex ' . $gs ) ) . '" style="' . esc_attr( $sty ) . '">' . $this->dynamic_tags->resolve_string( $content ) . '</div>';
		}

		// 3. Call to Action
		if ( 'call-to-action' === $short ) {
			$badge  = $this->dynamic_tags->resolve_string( (string) ( $a['badge'] ?? '' ) );
			$title  = $this->dynamic_tags->resolve_string( (string) ( $a['title'] ?? 'Build Faster WordPress Pages' ) );
			$desc   = $this->dynamic_tags->resolve_string( (string) ( $a['description'] ?? '' ) );
			$bt     = $this->dynamic_tags->resolve_string( (string) ( $a['btnText'] ?? 'Get Started' ) );
			$bu     = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['btnUrl'] ?? '#' ) ) );
			$st     = $this->dynamic_tags->resolve_string( (string) ( $a['secondaryBtnText'] ?? '' ) );
			$su     = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['secondaryBtnUrl'] ?? '' ) ) );
			$html   = '<section class="' . esc_attr( trim( 'bc-eb-cta ' . $gs ) ) . '" style="' . esc_attr( $astyle ) . '">';
			$html  .= '<div class="bc-eb-cta__body">';
			if ( '' !== trim( $badge ) ) {
				$html .= '<span class="bc-eb-cta__badge">' . esc_html( $badge ) . '</span>';
			}
			$html .= '<h3 class="bc-eb-cta__title">' . wp_kses_post( $title ) . '</h3>';
			if ( '' !== trim( $desc ) ) {
				$html .= '<p class="bc-eb-cta__desc">' . wp_kses_post( $desc ) . '</p>';
			}
			$html .= '</div><div class="bc-eb-cta__acts">';
			if ( '' !== trim( $bt ) ) {
				$html .= '<a class="bc-eb-cta__btn" href="' . $bu . '">' . esc_html( $bt ) . '</a>';
			}
			if ( '' !== trim( $st ) && '' !== $su ) {
				$html .= '<a class="bc-eb-cta__btn bc-eb-cta__btn--sec" href="' . $su . '">' . esc_html( $st ) . '</a>';
			}
			return $html . '</div></section>';
		}

		// 4. Notice / Alert
		if ( 'notice' === $short ) {
			$raw_nt = (string) ( $a['noticeType'] ?? 'info' );
			$type   = in_array( $raw_nt, array( 'info', 'success', 'warning', 'danger' ), true ) ? $raw_nt : 'info';
			$title = $this->dynamic_tags->resolve_string( (string) ( $a['title'] ?? 'Notice' ) );
			$msg   = $this->dynamic_tags->resolve_string( (string) ( $a['message'] ?? '' ) );
			$dism  = ! isset( $a['dismissible'] ) || ! empty( $a['dismissible'] );
			$ico   = ! isset( $a['showIcon'] ) || ! empty( $a['showIcon'] );
			$icons = array( 'info' => 'ℹ', 'success' => '✓', 'warning' => '⚠', 'danger' => '!' );
			$html  = '<div class="' . esc_attr( trim( 'bc-eb-notice bc-eb-notice--' . $type . ' ' . $gs ) ) . '" role="status" data-bc-eb-notice="1" style="' . esc_attr( $astyle ) . '">';
			if ( $ico ) {
				$html .= '<span class="bc-eb-notice__ico" aria-hidden="true">' . esc_html( $icons[ $type ] ?? 'ℹ' ) . '</span>';
			}
			$html .= '<div class="bc-eb-notice__body">';
			if ( '' !== trim( $title ) ) {
				$html .= '<p class="bc-eb-notice__title">' . wp_kses_post( $title ) . '</p>';
			}
			if ( '' !== trim( $msg ) ) {
				$html .= '<p class="bc-eb-notice__msg">' . wp_kses_post( $msg ) . '</p>';
			}
			$html .= '</div>';
			if ( $dism ) {
				$html .= '<button type="button" class="bc-eb-notice__close" data-bc-eb-dismiss="1" aria-label="Dismiss notice">&times;</button>';
			}
			return $html . '</div>';
		}

		// 5. Interactive Promo
		if ( 'interactive-promo' === $short ) {
			$raw_ef = (string) ( $a['effect'] ?? 'apollo' );
			$eff    = in_array( $raw_ef, array( 'apollo', 'lily', 'sadie', 'layla', 'oscar', 'jazz' ), true ) ? $raw_ef : 'apollo';
			$img   = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['imageUrl'] ?? '' ) ) );
			$title = $this->dynamic_tags->resolve_string( (string) ( $a['title'] ?? 'Interactive Promo' ) );
			$desc  = $this->dynamic_tags->resolve_string( (string) ( $a['description'] ?? '' ) );
			$url   = esc_url( $this->dynamic_tags->resolve_string( (string) ( $a['url'] ?? '#' ) ) );
			$h     = max( 180, min( 560, (int) ( $a['height'] ?? 320 ) ) );
			$tag   = '' !== $url && '#' !== $url ? 'a' : 'div';
			$href  = 'a' === $tag ? ' href="' . $url . '"' : '';
			$html  = '<' . $tag . $href . ' class="' . esc_attr( trim( 'bc-eb-promo bc-eb-promo--' . $eff . ' ' . $gs ) ) . '" style="height:' . $h . 'px;' . esc_attr( $astyle ) . '">';
			if ( '' !== $img ) {
				$html .= '<img class="bc-eb-promo__img" src="' . $img . '" alt="' . esc_attr( wp_strip_all_tags( $title ) ) . '" loading="lazy" decoding="async" />';
			}
			$html .= '<div class="bc-eb-promo__overlay"><h3 class="bc-eb-promo__title">' . wp_kses_post( $title ) . '</h3>';
			if ( '' !== trim( $desc ) ) {
				$html .= '<p class="bc-eb-promo__desc">' . wp_kses_post( $desc ) . '</p>';
			}
			return $html . '</div></' . $tag . '>';
		}

		// 6. Interactive Cards
		if ( 'interactive-cards' === $short ) {
			$cols = max( 1, min( 4, (int) ( $a['columns'] ?? 3 ) ) );
			$raw_he = (string) ( $a['hoverEffect'] ?? 'lift' );
			$eff    = in_array( $raw_he, array( 'lift', 'glow', 'bar', 'zoom' ), true ) ? $raw_he : 'lift';
			$raw  = (string) ( $a['items'] ?? '' );
			$rows = array_filter( array_map( 'trim', preg_split( '/\\r?\\n/', $raw ) ?: array() ) );
			$html = '<div class="' . esc_attr( trim( 'bc-eb-icards bc-eb-icards--' . $eff . ' ' . $gs ) ) . '" style="--bc-cols:' . $cols . ';' . esc_attr( $astyle ) . '">';
			foreach ( $rows as $line ) {
				$parts = array_map( 'trim', explode( '|', $line ) );
				$badge = $this->dynamic_tags->resolve_string( $parts[0] ?? '' );
				$title = $this->dynamic_tags->resolve_string( $parts[1] ?? 'Feature' );
				$desc  = $this->dynamic_tags->resolve_string( $parts[2] ?? '' );
				$cta   = $this->dynamic_tags->resolve_string( $parts[3] ?? '' );
				$url   = esc_url( $this->dynamic_tags->resolve_string( $parts[4] ?? '#' ) );
				$html .= '<article class="bc-eb-icard">';
				if ( '' !== $badge ) {
					$html .= '<span class="bc-eb-icard__badge">' . esc_html( $badge ) . '</span>';
				}
				$html .= '<h3 class="bc-eb-icard__title">' . wp_kses_post( $title ) . '</h3>';
				if ( '' !== $desc ) {
					$html .= '<p class="bc-eb-icard__desc">' . wp_kses_post( $desc ) . '</p>';
				}
				if ( '' !== $cta ) {
					$html .= '<a class="bc-eb-icard__cta" href="' . $url . '">' . esc_html( $cta ) . ' &rarr;</a>';
				}
				$html .= '</article>';
			}
			return $html . '</div>';
		}

		// 7. Parallax Slider
		if ( 'parallax-slider' === $short ) {
			$h      = max( 260, min( 720, (int) ( $a['height'] ?? 420 ) ) );
			$arrows = ! isset( $a['showArrows'] ) || ! empty( $a['showArrows'] );
			$dots   = ! isset( $a['showDots'] ) || ! empty( $a['showDots'] );
			$raw    = (string) ( $a['slides'] ?? '' );
			$rows   = array_values( array_filter( array_map( 'trim', preg_split( '/\\r?\\n/', $raw ) ?: array() ) ) );
			$html   = '<div class="' . esc_attr( trim( 'bc-eb-pslider ' . $gs ) ) . '" data-bc-pslider="1" style="height:' . $h . 'px;' . esc_attr( $astyle ) . '"><div class="bc-eb-pslider__track">';
			foreach ( $rows as $idx => $line ) {
				$p    = array_map( 'trim', explode( '|', $line ) );
				$t    = $this->dynamic_tags->resolve_string( $p[0] ?? 'Slide ' . ( $idx + 1 ) );
				$sub  = $this->dynamic_tags->resolve_string( $p[1] ?? '' );
				$btn  = $this->dynamic_tags->resolve_string( $p[2] ?? '' );
				$url  = esc_url( $this->dynamic_tags->resolve_string( $p[3] ?? '#' ) );
				$img  = esc_url( $p[4] ?? '' );
				$bg   = '' !== $img ? 'background-image:url(' . $img . ');' : 'background:linear-gradient(135deg,#0f172a,#1e3a8a);';
				$html .= '<div class="bc-eb-pslider__slide" style="' . esc_attr( $bg ) . '"><div class="bc-eb-pslider__inner">';
				$html .= '<h3 class="bc-eb-pslider__title">' . wp_kses_post( $t ) . '</h3>';
				if ( '' !== $sub ) {
					$html .= '<p class="bc-eb-pslider__sub">' . wp_kses_post( $sub ) . '</p>';
				}
				if ( '' !== $btn ) {
					$html .= '<a class="bc-eb-cta__btn" href="' . $url . '">' . esc_html( $btn ) . '</a>';
				}
				$html .= '</div></div>';
			}
			$html .= '</div>';
			if ( $arrows && count( $rows ) > 1 ) {
				$html .= '<button type="button" class="bc-eb-pslider__nav bc-eb-pslider__nav--prev" data-ps-prev="1" aria-label="Previous slide">&lsaquo;</button>';
				$html .= '<button type="button" class="bc-eb-pslider__nav bc-eb-pslider__nav--next" data-ps-next="1" aria-label="Next slide">&rsaquo;</button>';
			}
			if ( $dots && count( $rows ) > 1 ) {
				$html .= '<div class="bc-eb-pslider__dots">';
				foreach ( $rows as $di => $_row ) {
					$html .= '<button type="button" class="bc-eb-pslider__dot' . ( 0 === $di ? ' is-active' : '' ) . '" aria-label="Slide ' . ( $di + 1 ) . '"></button>';
				}
				$html .= '</div>';
			}
			return $html . '</div>';
		}

		// 8. Table of Contents
		if ( 'table-of-contents' === $short ) {
			$title  = (string) ( $a['title'] ?? 'Table of Contents' );
			$levels = preg_replace( '/[^a-z0-9,]/i', '', (string) ( $a['headingLevels'] ?? 'h2,h3' ) );
			$raw_ls = (string) ( $a['listStyle'] ?? 'numbered' );
			$lstyle = in_array( $raw_ls, array( 'numbered', 'bulleted', 'minimal' ), true ) ? $raw_ls : 'numbered';
			$coll   = ! isset( $a['collapsible'] ) || ! empty( $a['collapsible'] );
			$sticky = ! empty( $a['sticky'] );
			$smooth = ! isset( $a['smoothScroll'] ) || ! empty( $a['smoothScroll'] );
			$list_tag = 'numbered' === $lstyle ? 'ol' : 'ul';
			$cls      = trim( 'bc-eb-toc' . ( $sticky ? ' is-sticky' : '' ) . ' ' . $gs );
			$html     = '<nav class="' . esc_attr( $cls ) . '" aria-label="' . esc_attr( $title ) . '" data-bc-toc="1" data-levels="' . esc_attr( $levels ) . '" data-smooth="' . ( $smooth ? 'true' : 'false' ) . '" style="' . esc_attr( $astyle ) . '">';
			$html    .= '<div class="bc-eb-toc__head"><h3 class="bc-eb-toc__title">' . esc_html( $title ) . '</h3>';
			if ( $coll ) {
				$html .= '<button type="button" class="bc-eb-toc__toggle" aria-expanded="true">Hide</button>';
			}
			$html .= '</div><' . $list_tag . ' class="bc-eb-toc__list bc-eb-toc__list--' . esc_attr( $lstyle ) . '"><li><span>Headings will populate automatically from this page.</span></li></' . $list_tag . '></nav>';
			return $html;
		}

		// 9. Post Carousel (Live WP_Query)
		if ( 'post-carousel' === $short ) {
			$pt     = sanitize_key( (string) ( $a['postType'] ?? 'post' ) );
			$count  = max( 2, min( 18, (int) ( $a['count'] ?? 6 ) ) );
			$slides = max( 1, min( 4, (int) ( $a['slidesToShow'] ?? 3 ) ) );
			$cat    = sanitize_title( (string) ( $a['category'] ?? '' ) );
			$show_i = ! isset( $a['showImage'] ) || ! empty( $a['showImage'] );
			$show_d = ! isset( $a['showDate'] ) || ! empty( $a['showDate'] );
			$show_e = ! isset( $a['showExcerpt'] ) || ! empty( $a['showExcerpt'] );
			$arrows = ! isset( $a['showArrows'] ) || ! empty( $a['showArrows'] );
			$dots   = ! isset( $a['showDots'] ) || ! empty( $a['showDots'] );
			$q_args = array(
				'post_type'              => post_type_exists( $pt ) ? $pt : 'post',
				'posts_per_page'         => $count,
				'post_status'            => 'publish',
				'no_found_rows'          => true,
				'update_post_term_cache' => false,
			);
			if ( '' !== $cat && 'post' === $q_args['post_type'] ) {
				$q_args['category_name'] = $cat;
			}
			$q     = new \\WP_Query( $q_args );
			$items = array();
			while ( $q->have_posts() ) {
				$q->the_post();
				$card  = '<article class="bc-eb-slider__item bc-post-card">';
				if ( $show_i && has_post_thumbnail() ) {
					$card .= '<a class="bc-post-card__media" href="' . esc_url( get_permalink() ) . '">' . get_the_post_thumbnail( get_the_ID(), 'medium_large', array( 'loading' => 'lazy', 'decoding' => 'async' ) ) . '</a>';
				}
				$card .= '<div class="bc-post-card__body">';
				if ( $show_d ) {
					$card .= '<time class="bc-post-card__meta">' . esc_html( get_the_date() ) . '</time>';
				}
				$card .= '<h3 class="bc-post-card__title"><a href="' . esc_url( get_permalink() ) . '">' . esc_html( get_the_title() ) . '</a></h3>';
				if ( $show_e ) {
					$card .= '<p class="bc-post-card__excerpt">' . esc_html( wp_trim_words( get_the_excerpt(), 18 ) ) . '</p>';
				}
				$card .= '</div></article>';
				$items[] = $card;
			}
			wp_reset_postdata();
			if ( empty( $items ) ) {
				return '<div class="' . esc_attr( trim( 'bc-eb-notice ' . $gs ) ) . '">No published posts matched this Post Carousel query.</div>';
			}
			$html = '<div class="' . esc_attr( trim( 'bc-eb-slider ' . $gs ) ) . '" data-bc-eb-slider="1" style="--bc-slides:' . $slides . ';' . esc_attr( $astyle ) . '"><div class="bc-eb-slider__track">' . implode( '', $items ) . '</div>';
			if ( $arrows || $dots ) {
				$html .= '<div class="bc-eb-slider__ctrls">';
				if ( $dots ) {
					$html .= '<div class="bc-eb-slider__dots">';
					foreach ( $items as $di => $_it ) {
						$html .= '<button type="button" class="bc-eb-slider__dot' . ( 0 === $di ? ' is-active' : '' ) . '" aria-label="Slide ' . ( $di + 1 ) . '"></button>';
					}
					$html .= '</div>';
				}
				if ( $arrows ) {
					$html .= '<div class="bc-eb-slider__arrows"><button type="button" class="bc-eb-slider__btn" data-eb-prev="1" aria-label="Previous">&larr;</button><button type="button" class="bc-eb-slider__btn" data-eb-next="1" aria-label="Next">&rarr;</button></div>';
				}
				$html .= '</div>';
			}
			return $html . '</div>';
		}

		// 10. Taxonomy
		if ( 'taxonomy' === $short ) {
			$tax    = sanitize_key( (string) ( $a['taxonomy'] ?? 'category' ) );
			$raw_tl = (string) ( $a['layout'] ?? 'pills' );
			$layout = in_array( $raw_tl, array( 'pills', 'grid', 'list' ), true ) ? $raw_tl : 'pills';
			$limit  = max( 2, min( 40, (int) ( $a['limit'] ?? 12 ) ) );
			$show_c = ! isset( $a['showCount'] ) || ! empty( $a['showCount'] );
			$hide_e = ! isset( $a['hideEmpty'] ) || ! empty( $a['hideEmpty'] );
			if ( ! taxonomy_exists( $tax ) ) {
				return '<div class="' . esc_attr( trim( 'bc-eb-notice ' . $gs ) ) . '">Taxonomy "' . esc_html( $tax ) . '" is not registered on this site.</div>';
			}
			$terms = get_terms( array( 'taxonomy' => $tax, 'hide_empty' => $hide_e, 'number' => $limit ) );
			if ( is_wp_error( $terms ) || empty( $terms ) ) {
				return '<div class="' . esc_attr( trim( 'bc-eb-notice ' . $gs ) ) . '">No terms found for this taxonomy.</div>';
			}
			$html = '<div class="' . esc_attr( trim( 'bc-eb-tax bc-eb-tax--' . $layout . ' ' . $gs ) ) . '" style="' . esc_attr( $astyle ) . '">';
			foreach ( $terms as $term ) {
				$link = get_term_link( $term );
				if ( is_wp_error( $link ) ) {
					continue;
				}
				$html .= '<a class="bc-eb-tax__item" href="' . esc_url( $link ) . '"><span>' . esc_html( $term->name ) . '</span>';
				if ( $show_c ) {
					$html .= '<span class="bc-eb-tax__cnt">' . (int) $term->count . '</span>';
				}
				$html .= '</a>';
			}
			return $html . '</div>';
		}

		// 11. Testimonial Slider
		if ( 'testimonial-slider' === $short ) {
			$slides = max( 1, min( 3, (int) ( $a['slidesToShow'] ?? 2 ) ) );
			$arrows = ! isset( $a['showArrows'] ) || ! empty( $a['showArrows'] );
			$dots   = ! isset( $a['showDots'] ) || ! empty( $a['showDots'] );
			$rating = ! isset( $a['showRating'] ) || ! empty( $a['showRating'] );
			$raw    = (string) ( $a['items'] ?? '' );
			$rows   = array_values( array_filter( array_map( 'trim', preg_split( '/\\r?\\n/', $raw ) ?: array() ) ) );
			$html   = '<div class="' . esc_attr( trim( 'bc-eb-slider ' . $gs ) ) . '" data-bc-eb-slider="1" style="--bc-slides:' . $slides . ';' . esc_attr( $astyle ) . '"><div class="bc-eb-slider__track">';
			foreach ( $rows as $line ) {
				$p     = array_map( 'trim', explode( '|', $line ) );
				$name  = $this->dynamic_tags->resolve_string( $p[0] ?? 'Customer' );
				$role  = $this->dynamic_tags->resolve_string( $p[1] ?? '' );
				$quote = $this->dynamic_tags->resolve_string( $p[2] ?? '' );
				$stars = max( 1, min( 5, (int) ( $p[3] ?? 5 ) ) );
				$av    = esc_url( $p[4] ?? '' );
				$html .= '<article class="bc-eb-slider__item bc-eb-ts-card">';
				if ( $rating ) {
					$html .= '<div class="bc-eb-ts-stars" aria-label="' . $stars . ' out of 5 stars">' . str_repeat( '★', $stars ) . str_repeat( '☆', 5 - $stars ) . '</div>';
				}
				$html .= '<p class="bc-eb-ts-quote">&ldquo;' . wp_kses_post( $quote ) . '&rdquo;</p>';
				$html .= '<div class="bc-eb-ts-meta">';
				if ( '' !== $av ) {
					$html .= '<img class="bc-eb-ts-avatar" src="' . $av . '" alt="' . esc_attr( $name ) . '" loading="lazy" />';
				} else {
					$html .= '<span class="bc-eb-ts-avatar" aria-hidden="true">' . esc_html( strtoupper( substr( $name, 0, 1 ) ) ) . '</span>';
				}
				$html .= '<div><strong>' . esc_html( $name ) . '</strong><div style="font-size:.82rem;color:#64748b">' . esc_html( $role ) . '</div></div></div></article>';
			}
			$html .= '</div>';
			if ( ( $arrows || $dots ) && count( $rows ) > 1 ) {
				$html .= '<div class="bc-eb-slider__ctrls">';
				if ( $dots ) {
					$html .= '<div class="bc-eb-slider__dots">';
					foreach ( $rows as $di => $_r ) {
						$html .= '<button type="button" class="bc-eb-slider__dot' . ( 0 === $di ? ' is-active' : '' ) . '" aria-label="Review ' . ( $di + 1 ) . '"></button>';
					}
					$html .= '</div>';
				}
				if ( $arrows ) {
					$html .= '<div class="bc-eb-slider__arrows"><button type="button" class="bc-eb-slider__btn" data-eb-prev="1" aria-label="Previous">&larr;</button><button type="button" class="bc-eb-slider__btn" data-eb-next="1" aria-label="Next">&rarr;</button></div>';
				}
				$html .= '</div>';
			}
			return $html . '</div>';
		}

		// 12. Stack Cards
		if ( 'stack-cards' === $short ) {
			$off  = max( 24, min( 200, (int) ( $a['stickyOffset'] ?? 88 ) ) );
			$gap  = max( 12, min( 64, (int) ( $a['cardGap'] ?? 28 ) ) );
			$raw  = (string) ( $a['items'] ?? '' );
			$rows = array_values( array_filter( array_map( 'trim', preg_split( '/\\r?\\n/', $raw ) ?: array() ) ) );
			$html = '<div class="' . esc_attr( trim( 'bc-eb-stack ' . $gs ) ) . '" style="--bc-stack-top:' . $off . 'px;--bc-stack-gap:' . $gap . 'px;' . esc_attr( $astyle ) . '">';
			foreach ( $rows as $idx => $line ) {
				$p     = array_map( 'trim', explode( '|', $line ) );
				$badge = $this->dynamic_tags->resolve_string( $p[0] ?? '' );
				$title = $this->dynamic_tags->resolve_string( $p[1] ?? 'Card' );
				$desc  = $this->dynamic_tags->resolve_string( $p[2] ?? '' );
				$cta   = $this->dynamic_tags->resolve_string( $p[3] ?? '' );
				$url   = esc_url( $this->dynamic_tags->resolve_string( $p[4] ?? '#' ) );
				$top   = $off + ( $idx * 16 );
				$html .= '<article class="bc-eb-stack__card" style="top:' . $top . 'px;z-index:' . ( $idx + 1 ) . '">';
				if ( '' !== $badge ) {
					$html .= '<span class="bc-eb-stack__badge">' . esc_html( $badge ) . '</span>';
				}
				$html .= '<h3 class="bc-eb-stack__title">' . wp_kses_post( $title ) . '</h3>';
				if ( '' !== $desc ) {
					$html .= '<p class="bc-eb-stack__desc">' . wp_kses_post( $desc ) . '</p>';
				}
				if ( '' !== $cta ) {
					$html .= '<div><a class="bc-eb-icard__cta" href="' . $url . '">' . esc_html( $cta ) . ' &rarr;</a></div>';
				}
				$html .= '</article>';
			}
			return $html . '</div>';
		}

		// 13 & 14. Woo Product Grid & Woo Product Carousel
		if ( 'woo-product-grid' === $short || 'woo-product-carousel' === $short ) {
			$is_editor = defined( 'REST_REQUEST' ) && REST_REQUEST;
			if ( ! class_exists( '\\WooCommerce' ) || ! function_exists( 'wc_get_product' ) ) {
				if ( $is_editor ) {
					return '<div class="bc-eb-notice bc-eb-notice--warning"><div class="bc-eb-notice__body"><p class="bc-eb-notice__title">WooCommerce Inactive</p><p class="bc-eb-notice__msg">Activate WooCommerce to display live products here. This block automatically hides on the live frontend when WooCommerce is inactive.</p></div></div>';
				}
				return '';
			}
			$count   = max( 1, min( 24, (int) ( $a['count'] ?? ( 'woo-product-carousel' === $short ? 8 : 4 ) ) ) );
			$cols    = max( 1, min( 4, (int) ( $a['columns'] ?? $a['slidesToShow'] ?? 4 ) ) );
			$raw_ob  = (string) ( $a['orderby'] ?? 'date' );
			$orderby = in_array( $raw_ob, array( 'date', 'title', 'menu_order', 'rand' ), true ) ? $raw_ob : 'date';
			$cat     = sanitize_title( (string) ( $a['category'] ?? '' ) );
			$show_p  = ! isset( $a['showPrice'] ) || ! empty( $a['showPrice'] );
			$show_r  = ! isset( $a['showRating'] ) || ! empty( $a['showRating'] );
			$show_s  = ! isset( $a['showSaleBadge'] ) || ! empty( $a['showSaleBadge'] );
			$show_c  = ! isset( $a['showAddToCart'] ) || ! empty( $a['showAddToCart'] );

			$q_args = array(
				'post_type'              => 'product',
				'posts_per_page'         => $count,
				'post_status'            => 'publish',
				'orderby'                => $orderby,
				'no_found_rows'          => true,
				'update_post_term_cache' => false,
			);
			if ( '' !== $cat ) {
				$q_args['tax_query'] = array(
					array(
						'taxonomy' => 'product_cat',
						'field'    => 'slug',
						'terms'    => $cat,
					),
				);
			}
			$q     = new \\WP_Query( $q_args );
			$cards = array();
			while ( $q->have_posts() ) {
				$q->the_post();
				$product = wc_get_product( get_the_ID() );
				if ( ! $product ) {
					continue;
				}
				$cls_item = 'woo-product-carousel' === $short ? 'bc-eb-slider__item bc-eb-woo-card' : 'bc-eb-woo-card';
				$card     = '<article class="' . $cls_item . '">';
				if ( $show_s && $product->is_on_sale() ) {
					$card .= '<span class="bc-eb-woo-sale">Sale</span>';
				}
				$card .= '<a class="bc-eb-woo-media" href="' . esc_url( $product->get_permalink() ) . '">' . $product->get_image( 'woocommerce_thumbnail', array( 'loading' => 'lazy' ) ) . '</a>';
				$card .= '<div class="bc-eb-woo-body">';
				$card .= '<h3 class="bc-eb-woo-title"><a href="' . esc_url( $product->get_permalink() ) . '">' . esc_html( $product->get_name() ) . '</a></h3>';
				if ( $show_r ) {
					$avg = (float) $product->get_average_rating();
					if ( $avg > 0 ) {
						$rounded = max( 1, min( 5, (int) round( $avg ) ) );
						$card   .= '<div class="bc-eb-woo-rating" aria-label="' . esc_attr( $avg . ' out of 5' ) . '">' . str_repeat( '★', $rounded ) . str_repeat( '☆', 5 - $rounded ) . '</div>';
					}
				}
				if ( $show_p ) {
					$card .= '<div class="bc-eb-woo-price">' . wp_kses_post( $product->get_price_html() ) . '</div>';
				}
				if ( $show_c ) {
					$card .= '<a class="bc-eb-woo-btn add_to_cart_button" href="' . esc_url( $product->add_to_cart_url() ) . '">' . esc_html( $product->add_to_cart_text() ) . '</a>';
				}
				$card .= '</div></article>';
				$cards[] = $card;
			}
			wp_reset_postdata();

			if ( empty( $cards ) ) {
				return $is_editor ? '<div class="bc-eb-notice">No published WooCommerce products found.</div>' : '';
			}

			if ( 'woo-product-carousel' === $short ) {
				$arrows = ! isset( $a['showArrows'] ) || ! empty( $a['showArrows'] );
				$dots   = ! isset( $a['showDots'] ) || ! empty( $a['showDots'] );
				$html   = '<div class="' . esc_attr( trim( 'bc-eb-slider ' . $gs ) ) . '" data-bc-eb-slider="1" style="--bc-slides:' . $cols . ';' . esc_attr( $astyle ) . '"><div class="bc-eb-slider__track">' . implode( '', $cards ) . '</div>';
				if ( $arrows || $dots ) {
					$html .= '<div class="bc-eb-slider__ctrls">';
					if ( $dots ) {
						$html .= '<div class="bc-eb-slider__dots">';
						foreach ( $cards as $di => $_c ) {
							$html .= '<button type="button" class="bc-eb-slider__dot' . ( 0 === $di ? ' is-active' : '' ) . '" aria-label="Product ' . ( $di + 1 ) . '"></button>';
						}
						$html .= '</div>';
					}
					if ( $arrows ) {
						$html .= '<div class="bc-eb-slider__arrows"><button type="button" class="bc-eb-slider__btn" data-eb-prev="1" aria-label="Previous">&larr;</button><button type="button" class="bc-eb-slider__btn" data-eb-next="1" aria-label="Next">&rarr;</button></div>';
					}
					$html .= '</div>';
				}
				return $html . '</div>';
			}

			return '<div class="' . esc_attr( trim( 'bc-eb-woo-grid ' . $gs ) ) . '" style="--bc-cols:' . $cols . ';' . esc_attr( $astyle ) . '">' . implode( '', $cards ) . '</div>';
		}

		return null;
	}
`;
}
