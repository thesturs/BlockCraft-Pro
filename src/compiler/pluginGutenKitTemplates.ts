import { GUTENKIT_BLOCKS } from '../data/gutenkitBlocks';

export const GUTENKIT_INTERACTIVE_SLUGS = [
  'off-canvas',
  'advanced-toggle',
  'advanced-tooltip',
  'image-accordion',
  'image-comparison',
  'flip-box',
  'hotspot',
  'countdown-timer',
  'content-ticker',
  'back-to-top',
  'advanced-search',
  'faq',
  'fancy-text',
  'fun-fact',
  'progress-bar',
  'donut-progress',
  'post-tab',
  'image-gallery',
  'video-embed',
  'table-builder',
  'social-share',
];

export function generateGutenKitRenderMethodsPhp(slug: string): string {
  const s = slug;
  return `
	private function render_gutenkit_block( string $short, array $a, string $content ): ?string {
		switch ( $short ) {
			case 'off-canvas':
				return $this->render_off_canvas( $a, $content );
			case 'advanced-toggle':
				return $this->render_advanced_toggle( $a, $content );
			case 'advanced-tooltip':
				return $this->render_advanced_tooltip( $a );
			case 'image-accordion':
				return $this->render_image_accordion( $a );
			case 'image-comparison':
				return $this->render_image_comparison( $a );
			case 'flip-box':
				return $this->render_flip_box( $a );
			case 'hotspot':
				return $this->render_hotspot( $a );
			case 'countdown-timer':
				return $this->render_countdown_timer( $a );
			case 'content-ticker':
				return $this->render_content_ticker( $a );
			case 'back-to-top':
				return $this->render_back_to_top( $a );
			case 'advanced-search':
				return $this->render_advanced_search( $a );
			case 'faq':
				return $this->render_faq( $a );
			case 'dual-button':
				return $this->render_dual_button( $a );
			case 'creative-button':
				return $this->render_creative_button( $a );
			case 'fancy-text':
				return $this->render_fancy_text( $a );
			case 'drop-cap':
				return $this->render_drop_cap( $a );
			case 'icon-box':
				return $this->render_icon_box( $a );
			case 'icon-list':
				return $this->render_icon_list( $a );
			case 'image-box':
				return $this->render_image_box( $a );
			case 'pricing-table':
				return $this->render_pricing_table( $a );
			case 'team-member':
				return $this->render_team_member( $a );
			case 'testimonial':
				return $this->render_testimonial( $a );
			case 'client-logo':
				return $this->render_client_logo( $a );
			case 'fun-fact':
				return $this->render_fun_fact( $a );
			case 'progress-bar':
				return $this->render_progress_bar( $a );
			case 'donut-progress':
				return $this->render_donut_progress( $a );
			case 'business-hours':
				return $this->render_business_hours( $a );
			case 'breadcrumb':
				return $this->render_breadcrumb( $a );
			case 'header-info':
				return $this->render_header_info( $a );
			case 'page-list':
				return $this->render_page_list( $a );
			case 'post-grid':
				return $this->render_post_grid( $a );
			case 'post-tab':
				return $this->render_post_tab( $a );
			case 'image-gallery':
				return $this->render_image_gallery( $a );
			case 'advanced-masonry':
				return $this->render_advanced_masonry( $a );
			case 'video-embed':
				return $this->render_video_embed( $a );
			case 'table-builder':
				return $this->render_table_builder( $a );
			case 'timeline':
				return $this->render_timeline( $a );
			case 'chart':
				return $this->render_chart( $a );
			case 'social-icons':
				return $this->render_social_icons( $a );
			case 'social-share':
				return $this->render_social_share( $a );
			case 'google-map':
				return $this->render_google_map( $a );
			case 'lottie':
				return $this->render_lottie( $a );
			default:
				return null;
		}
	}

	private function gk_parse_lines( string $raw, int $max = 30 ): array {
		$lines = preg_split( '/\\r\\n|\\r|\\n/', trim( $raw ) );
		if ( ! is_array( $lines ) ) {
			return array();
		}
		$out = array();
		foreach ( $lines as $line ) {
			$line = trim( $line );
			if ( '' !== $line ) {
				$out[] = $line;
			}
			if ( count( $out ) >= $max ) {
				break;
			}
		}
		return $out;
	}

	private function gk_wrapper_class( string $base, array $a ): string {
		$gs = sanitize_html_class( (string) ( $a['globalStyle'] ?? '' ) );
		return trim( $base . ' ' . $gs );
	}

	private function render_off_canvas( array $a, string $content ): string {
		$id    = 'bc-oc-' . wp_unique_id();
		$label = sanitize_text_field( (string) ( $a['buttonLabel'] ?? 'Open Panel' ) );
		$title = sanitize_text_field( (string) ( $a['title'] ?? 'Off-Canvas Panel' ) );
		$side  = ( 'left' === ( $a['side'] ?? 'right' ) ) ? 'left' : 'right';
		$body  = '' !== $content ? $this->dynamic_tags->resolve_string( $content ) : wp_kses_post( (string) ( $a['content'] ?? 'Add drawer content here.' ) );
		return sprintf(
			'<div class="%s" data-bc-offcanvas data-side="%s"><button type="button" class="bc-gk-btn bc-gk-btn--primary" data-bc-oc-open aria-controls="%s" aria-expanded="false">%s</button><div id="%s" class="bc-oc-backdrop" hidden><div class="bc-oc-panel bc-oc-panel--%s" role="dialog" aria-modal="true" aria-label="%s"><div class="bc-oc-head"><strong>%s</strong><button type="button" class="bc-oc-close" data-bc-oc-close aria-label="%s">&times;</button></div><div class="bc-oc-body">%s</div></div></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-oc', $a ) ),
			esc_attr( $side ),
			esc_attr( $id ),
			esc_html( $label ),
			esc_attr( $id ),
			esc_attr( $side ),
			esc_attr( $title ),
			esc_html( $title ),
			esc_attr__( 'Close panel', '${s}' ),
			$body
		);
	}

	private function render_advanced_toggle( array $a, string $content ): string {
		$label_a = sanitize_text_field( (string) ( $a['labelA'] ?? 'Monthly' ) );
		$label_b = sanitize_text_field( (string) ( $a['labelB'] ?? 'Annual' ) );
		$panel_a = wp_kses_post( (string) ( $a['panelA'] ?? ( '' !== $content ? $content : 'Primary plan details go here.' ) ) );
		$panel_b = wp_kses_post( (string) ( $a['panelB'] ?? 'Alternate plan details (save 20%) go here.' ) );
		return sprintf(
			'<div class="%s" data-bc-toggle><div class="bc-toggle-bar" role="tablist"><button type="button" role="tab" aria-selected="true" class="bc-toggle-tab is-active" data-bc-toggle-btn="a">%s</button><button type="button" role="tab" aria-selected="false" class="bc-toggle-tab" data-bc-toggle-btn="b">%s</button></div><div role="tabpanel" class="bc-toggle-pane" data-bc-toggle-pane="a">%s</div><div role="tabpanel" class="bc-toggle-pane" data-bc-toggle-pane="b" hidden>%s</div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-adv-toggle', $a ) ),
			esc_html( $label_a ),
			esc_html( $label_b ),
			$this->dynamic_tags->resolve_string( $panel_a ),
			$this->dynamic_tags->resolve_string( $panel_b )
		);
	}

	private function render_advanced_tooltip( array $a ): string {
		$trigger = sanitize_text_field( (string) ( $a['content'] ?? 'Hover for info' ) );
		$tip     = sanitize_text_field( (string) ( $a['tooltipText'] ?? 'Helpful contextual detail.' ) );
		$raw_pos = (string) ( $a['position'] ?? 'top' );
		$pos     = in_array( $raw_pos, array( 'top', 'bottom', 'left', 'right' ), true ) ? $raw_pos : 'top';
		$tid     = 'bc-tip-' . wp_unique_id();
		return sprintf(
			'<span class="%s bc-tip--%s" data-bc-tooltip tabindex="0" role="button" aria-expanded="false" aria-describedby="%s"><span class="bc-tip__trigger">%s</span><span id="%s" role="tooltip" class="bc-tip__bubble">%s</span></span>',
			esc_attr( $this->gk_wrapper_class( 'bc-tip', $a ) ),
			esc_attr( $pos ),
			esc_attr( $tid ),
			esc_html( $trigger ),
			esc_attr( $tid ),
			esc_html( $tip )
		);
	}

	private function render_image_accordion( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Design|https://placehold.co/600x400/e2e8f0/0f172a?text=Design|Clean systems\nBuild|https://placehold.co/600x400/dbeafe/1e3a8a?text=Build|Fast blocks\nLaunch|https://placehold.co/600x400/dcfce7/14532d?text=Launch|Zero bloat" ), 8 );
		$orient = ( 'vertical' === ( $a['orientation'] ?? 'horizontal' ) ) ? 'vertical' : 'horizontal';
		$html = sprintf( '<div class="%s bc-img-acc--%s" data-bc-img-acc>', esc_attr( $this->gk_wrapper_class( 'bc-img-acc', $a ) ), esc_attr( $orient ) );
		foreach ( $lines as $idx => $line ) {
			$parts = array_map( 'trim', explode( '|', $line ) );
			$title = $parts[0] ?? 'Slide';
			$img   = esc_url( $parts[1] ?? '' );
			$sub   = $parts[2] ?? '';
			$cls   = 0 === $idx ? 'bc-img-acc__item is-active' : 'bc-img-acc__item';
			$bg    = '' !== $img ? ' style="background-image:url(' . esc_attr( $img ) . ')"' : '';
			$html .= sprintf(
				'<button type="button" class="%s"%s aria-expanded="%s"><span class="bc-img-acc__scrim"><span class="bc-img-acc__title">%s</span>%s</span></button>',
				esc_attr( $cls ),
				$bg,
				0 === $idx ? 'true' : 'false',
				esc_html( $title ),
				'' !== $sub ? '<span class="bc-img-acc__sub">' . esc_html( $sub ) . '</span>' : ''
			);
		}
		return $html . '</div>';
	}

	private function render_image_comparison( array $a ): string {
		$before  = esc_url( (string) ( $a['beforeUrl'] ?? 'https://placehold.co/800x450/e2e8f0/0f172a?text=Before' ) );
		$after   = esc_url( (string) ( $a['afterUrl'] ?? 'https://placehold.co/800x450/2563eb/ffffff?text=After' ) );
		$lbl_b   = sanitize_text_field( (string) ( $a['beforeLabel'] ?? 'Before' ) );
		$lbl_a   = sanitize_text_field( (string) ( $a['afterLabel'] ?? 'After' ) );
		return sprintf(
			'<div class="%s" data-bc-compare><div class="bc-compare__stage" style="--bc-cmp:50%%"><img class="bc-compare__after" src="%s" alt="%s" loading="lazy" decoding="async" /><div class="bc-compare__before-wrap"><img class="bc-compare__before" src="%s" alt="%s" loading="lazy" decoding="async" /></div><span class="bc-compare__badge bc-compare__badge--l">%s</span><span class="bc-compare__badge bc-compare__badge--r">%s</span><div class="bc-compare__handle" aria-hidden="true"></div><input type="range" class="bc-compare__range" min="0" max="100" value="50" aria-label="%s" /></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-compare', $a ) ),
			$after,
			esc_attr( $lbl_a ),
			$before,
			esc_attr( $lbl_b ),
			esc_html( $lbl_b ),
			esc_html( $lbl_a ),
			esc_attr__( 'Compare before and after image', '${s}' )
		);
	}

	private function render_flip_box( array $a ): string {
		$front_t = sanitize_text_field( (string) ( $a['frontTitle'] ?? 'Front Title' ) );
		$front_d = sanitize_text_field( (string) ( $a['frontDesc'] ?? 'Hover or click to reveal details.' ) );
		$back_t  = sanitize_text_field( (string) ( $a['backTitle'] ?? 'Back Title' ) );
		$back_d  = sanitize_text_field( (string) ( $a['backDesc'] ?? 'Additional highlight or CTA appears here.' ) );
		$cta     = sanitize_text_field( (string) ( $a['ctaLabel'] ?? '' ) );
		$url     = esc_url( (string) ( $a['url'] ?? '#' ) );
		$cta_h   = '' !== $cta ? sprintf( '<a class="bc-gk-btn bc-gk-btn--light" href="%s">%s</a>', $url, esc_html( $cta ) ) : '';
		return sprintf(
			'<div class="%s" data-bc-flip tabindex="0" role="button" aria-pressed="false"><div class="bc-flip__inner"><div class="bc-flip__face bc-flip__front"><h3>%s</h3><p>%s</p></div><div class="bc-flip__face bc-flip__back"><h3>%s</h3><p>%s</p>%s</div></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-flip', $a ) ),
			esc_html( $front_t ),
			esc_html( $front_d ),
			esc_html( $back_t ),
			esc_html( $back_d ),
			$cta_h
		);
	}

	private function render_hotspot( array $a ): string {
		$img   = esc_url( (string) ( $a['imageUrl'] ?? 'https://placehold.co/800x450/f1f5f9/0f172a?text=Interactive+Image' ) );
		$alt   = sanitize_text_field( (string) ( $a['altText'] ?? 'Interactive hotspot image' ) );
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "28|38|Feature A|Details about area A\n68|62|Feature B|Details about area B" ), 12 );
		$pins  = '';
		foreach ( $lines as $i => $line ) {
			$p   = array_map( 'trim', explode( '|', $line ) );
			$x   = max( 4, min( 96, (int) ( $p[0] ?? 50 ) ) );
			$y   = max( 4, min( 96, (int) ( $p[1] ?? 50 ) ) );
			$lbl = $p[2] ?? ( 'Point ' . ( $i + 1 ) );
			$txt = $p[3] ?? '';
			$pid = 'bc-hs-' . wp_unique_id();
			$pins .= sprintf(
				'<div class="bc-hotspot__pin" style="left:%d%%;top:%d%%"><button type="button" class="bc-hotspot__dot" aria-expanded="false" aria-controls="%s" aria-label="%s">+</button><div id="%s" class="bc-hotspot__card" hidden><strong>%s</strong>%s</div></div>',
				$x,
				$y,
				esc_attr( $pid ),
				esc_attr( $lbl ),
				esc_attr( $pid ),
				esc_html( $lbl ),
				'' !== $txt ? '<p>' . esc_html( $txt ) . '</p>' : ''
			);
		}
		return sprintf(
			'<div class="%s" data-bc-hotspot><img src="%s" alt="%s" loading="lazy" decoding="async" />%s</div>',
			esc_attr( $this->gk_wrapper_class( 'bc-hotspot', $a ) ),
			$img,
			esc_attr( $alt ),
			$pins
		);
	}

	private function render_countdown_timer( array $a ): string {
		$target = sanitize_text_field( (string) ( $a['targetDate'] ?? gmdate( 'Y-m-d\\TH:i', time() + 14 * DAY_IN_SECONDS ) ) );
		$expiry = sanitize_text_field( (string) ( $a['expiryText'] ?? 'This event has started.' ) );
		return sprintf(
			'<div class="%s" data-bc-countdown data-target="%s" data-expiry="%s" role="timer" aria-live="polite"><div class="bc-cd__cell"><span class="bc-cd__num" data-cd="d">00</span><span class="bc-cd__lbl">%s</span></div><div class="bc-cd__cell"><span class="bc-cd__num" data-cd="h">00</span><span class="bc-cd__lbl">%s</span></div><div class="bc-cd__cell"><span class="bc-cd__num" data-cd="m">00</span><span class="bc-cd__lbl">%s</span></div><div class="bc-cd__cell"><span class="bc-cd__num" data-cd="s">00</span><span class="bc-cd__lbl">%s</span></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-countdown', $a ) ),
			esc_attr( $target ),
			esc_attr( $expiry ),
			esc_html__( 'Days', '${s}' ),
			esc_html__( 'Hours', '${s}' ),
			esc_html__( 'Mins', '${s}' ),
			esc_html__( 'Secs', '${s}' )
		);
	}

	private function render_content_ticker( array $a ): string {
		$badge = sanitize_text_field( (string) ( $a['badgeLabel'] ?? 'Latest' ) );
		$lines     = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Release 2.0.0 is live|#\nFast, accessible Gutenberg blocks|#\nZero external script bloat|#" ), 12 );
		$items     = '';
		$dup_items = '';
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line ) );
			$txt = $p[0] ?? '';
			$url = esc_url( $p[1] ?? '#' );
			$items     .= sprintf( '<a class="bc-ticker__item" href="%s">%s</a>', $url, esc_html( $txt ) );
			$dup_items .= sprintf( '<a class="bc-ticker__item" href="%s" aria-hidden="true" tabindex="-1">%s</a>', $url, esc_html( $txt ) );
		}
		return sprintf(
			'<div class="%s" data-bc-ticker><span class="bc-ticker__badge">%s</span><div class="bc-ticker__viewport"><div class="bc-ticker__track">%s%s</div></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-ticker', $a ) ),
			esc_html( $badge ),
			$items,
			$dup_items
		);
	}

	private function render_back_to_top( array $a ): string {
		$label     = sanitize_text_field( (string) ( $a['content'] ?? 'Back to top' ) );
		$threshold = max( 0, (int) ( $a['threshold'] ?? 300 ) );
		$floating  = ! isset( $a['floating'] ) || (bool) $a['floating'];
		return sprintf(
			'<button type="button" class="%s%s" data-bc-btt data-threshold="%d" aria-label="%s">&#8593; <span>%s</span></button>',
			esc_attr( $this->gk_wrapper_class( 'bc-btt', $a ) ),
			$floating ? ' is-floating' : '',
			$threshold,
			esc_attr( $label ),
			esc_html( $label )
		);
	}

	private function render_advanced_search( array $a ): string {
		$ph      = sanitize_text_field( (string) ( $a['placeholder'] ?? 'Search posts and pages...' ) );
		$btn_lbl = sanitize_text_field( (string) ( $a['buttonLabel'] ?? 'Search' ) );
		$rest    = esc_url_raw( rest_url( 'wp/v2/search' ) );
		return sprintf(
			'<form class="%s" role="search" method="get" action="%s" data-bc-search data-rest-url="%s"><div class="bc-search__row"><input type="search" name="s" class="bc-search__input" placeholder="%s" autocomplete="off" aria-label="%s" /><button type="submit" class="bc-gk-btn bc-gk-btn--primary">%s</button></div><div class="bc-search__results" role="listbox" hidden></div></form>',
			esc_attr( $this->gk_wrapper_class( 'bc-adv-search', $a ) ),
			esc_url( home_url( '/' ) ),
			esc_attr( $rest ),
			esc_attr( $ph ),
			esc_attr( $ph ),
			esc_html( $btn_lbl )
		);
	}

	private function render_faq( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "How fast are BlockCraft blocks?|All blocks use semantic HTML, minimal CSS, and on-demand JS with zero jQuery dependency.\nIs FAQ Schema included?|Yes — optional Schema.org FAQPage JSON-LD is generated automatically." ), 20 );
		$schema_on = ! isset( $a['enableSchema'] ) || (bool) $a['enableSchema'];
		$entities  = array();
		$html      = sprintf( '<div class="%s bc-accordion" data-allow-multiple="false">', esc_attr( $this->gk_wrapper_class( 'bc-faq', $a ) ) );
		foreach ( $lines as $i => $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$q   = $p[0] ?? 'Question';
			$ans = $p[1] ?? '';
			$pid = 'bc-faq-p-' . wp_unique_id();
			$open = 0 === $i;
			$html .= sprintf(
				'<div class="bc-accordion__item"><button type="button" class="bc-accordion__trigger" aria-expanded="%s" aria-controls="%s"><span>%s</span><span aria-hidden="true">%s</span></button><div id="%s" class="bc-accordion__panel"%s><p>%s</p></div></div>',
				$open ? 'true' : 'false',
				esc_attr( $pid ),
				esc_html( $q ),
				$open ? '&minus;' : '+',
				esc_attr( $pid ),
				$open ? '' : ' hidden',
				wp_kses_post( $ans )
			);
			$entities[] = array(
				'@type'          => 'Question',
				'name'           => $q,
				'acceptedAnswer' => array(
					'@type' => 'Answer',
					'text'  => wp_strip_all_tags( $ans ),
				),
			);
		}
		if ( $schema_on && ! empty( $entities ) ) {
			$json = wp_json_encode(
				array(
					'@context'   => 'https://schema.org',
					'@type'      => 'FAQPage',
					'mainEntity' => $entities,
				),
				JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE
			);
			if ( is_string( $json ) ) {
				$html .= '<script type="application/ld+json">' . $json . '</script>';
			}
		}
		return $html . '</div>';
	}

	private function render_dual_button( array $a ): string {
		$l1 = sanitize_text_field( (string) ( $a['primaryLabel'] ?? 'Get Started' ) );
		$u1 = esc_url( (string) ( $a['primaryUrl'] ?? '#' ) );
		$l2 = sanitize_text_field( (string) ( $a['secondaryLabel'] ?? 'Learn More' ) );
		$u2 = esc_url( (string) ( $a['secondaryUrl'] ?? '#' ) );
		$mid = sanitize_text_field( (string) ( $a['dividerLabel'] ?? 'or' ) );
		return sprintf(
			'<div class="%s"><a class="bc-gk-btn bc-gk-btn--primary" href="%s">%s</a>%s<a class="bc-gk-btn bc-gk-btn--outline" href="%s">%s</a></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-dual-btn', $a ) ),
			$u1,
			esc_html( $l1 ),
			'' !== $mid ? '<span class="bc-dual-btn__sep">' . esc_html( $mid ) . '</span>' : '',
			$u2,
			esc_html( $l2 )
		);
	}

	private function render_creative_button( array $a ): string {
		$label = sanitize_text_field( (string) ( $a['content'] ?? 'Explore More' ) );
		$url   = esc_url( (string) ( $a['url'] ?? '#' ) );
		$raw_eff = (string) ( $a['effect'] ?? 'sweep' );
		$style   = in_array( $raw_eff, array( 'sweep', 'lift', 'underline' ), true ) ? $raw_eff : 'sweep';
		return sprintf(
			'<a class="%s bc-creative-btn--%s" href="%s"><span>%s</span><span class="bc-creative-btn__arr" aria-hidden="true">&rarr;</span></a>',
			esc_attr( $this->gk_wrapper_class( 'bc-creative-btn', $a ) ),
			esc_attr( $style ),
			$url,
			esc_html( $label )
		);
	}

	private function render_fancy_text( array $a ): string {
		$prefix = sanitize_text_field( (string) ( $a['prefix'] ?? 'Build' ) );
		$suffix = sanitize_text_field( (string) ( $a['suffix'] ?? 'websites faster.' ) );
		$words  = sanitize_text_field( (string) ( $a['words'] ?? 'modern,accessible,lightweight' ) );
		$arr    = array_values( array_filter( array_map( 'trim', explode( ',', $words ) ) ) );
		$first  = $arr[0] ?? 'modern';
		return sprintf(
			'<h2 class="%s" data-bc-fancy data-words="%s">%s <span class="bc-fancy__word">%s</span> %s</h2>',
			esc_attr( $this->gk_wrapper_class( 'bc-fancy', $a ) ),
			esc_attr( (string) wp_json_encode( $arr ) ),
			esc_html( $prefix ),
			esc_html( $first ),
			esc_html( $suffix )
		);
	}

	private function render_drop_cap( array $a ): string {
		$text = wp_kses_post( $this->dynamic_tags->resolve_string( (string) ( $a['content'] ?? 'Thoughtful typography guides the reader smoothly from the opening character through every paragraph.' ) ) );
		return sprintf( '<p class="%s">%s</p>', esc_attr( $this->gk_wrapper_class( 'bc-drop-cap', $a ) ), $text );
	}

	private function render_icon_box( array $a ): string {
		$title = sanitize_text_field( (string) ( $a['title'] ?? 'Feature Highlight' ) );
		$desc  = wp_kses_post( (string) ( $a['description'] ?? 'Explain the key benefit concisely in one or two lines.' ) );
		$url   = esc_url( (string) ( $a['url'] ?? '' ) );
		$icon  = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>';
		$inner = '<div class="bc-icon-box__ico">' . $icon . '</div><h3>' . esc_html( $title ) . '</h3><p>' . $desc . '</p>';
		if ( '' !== $url ) {
			return sprintf( '<a class="%s" href="%s">%s</a>', esc_attr( $this->gk_wrapper_class( 'bc-icon-box', $a ) ), $url, $inner );
		}
		return sprintf( '<div class="%s">%s</div>', esc_attr( $this->gk_wrapper_class( 'bc-icon-box', $a ) ), $inner );
	}

	private function render_icon_list( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Clean semantic HTML output\nWCAG AA accessible interactions\nZero third-party bloat" ), 25 );
		$inline = ! empty( $a['inline'] );
		$html = sprintf( '<ul class="%s%s">', esc_attr( $this->gk_wrapper_class( 'bc-icon-list', $a ) ), $inline ? ' is-inline' : '' );
		foreach ( $lines as $line ) {
			$html .= '<li><span class="bc-icon-list__mark" aria-hidden="true">&#10003;</span><span>' . esc_html( $line ) . '</span></li>';
		}
		return $html . '</ul>';
	}

	private function render_image_box( array $a ): string {
		$img   = esc_url( (string) ( $a['imageUrl'] ?? 'https://placehold.co/640x400/f1f5f9/0f172a?text=Image+Box' ) );
		$title = sanitize_text_field( (string) ( $a['title'] ?? 'Card Title' ) );
		$desc  = wp_kses_post( (string) ( $a['description'] ?? 'Concise supporting summary for this media card.' ) );
		$cta   = sanitize_text_field( (string) ( $a['ctaLabel'] ?? '' ) );
		$url   = esc_url( (string) ( $a['url'] ?? '#' ) );
		$btn   = '' !== $cta ? sprintf( '<a class="bc-gk-link" href="%s">%s &rarr;</a>', $url, esc_html( $cta ) ) : '';
		return sprintf(
			'<article class="%s"><img src="%s" alt="%s" loading="lazy" decoding="async" /><div class="bc-img-box__body"><h3>%s</h3><p>%s</p>%s</div></article>',
			esc_attr( $this->gk_wrapper_class( 'bc-img-box', $a ) ),
			$img,
			esc_attr( $title ),
			esc_html( $title ),
			$desc,
			$btn
		);
	}

	private function render_pricing_table( array $a ): string {
		$plan   = sanitize_text_field( (string) ( $a['title'] ?? 'Pro Plan' ) );
		$price  = sanitize_text_field( (string) ( $a['price'] ?? '$29' ) );
		$period = sanitize_text_field( (string) ( $a['period'] ?? '/month' ) );
		$badge  = sanitize_text_field( (string) ( $a['badgeLabel'] ?? '' ) );
		$cta    = sanitize_text_field( (string) ( $a['ctaLabel'] ?? 'Choose Plan' ) );
		$url    = esc_url( (string) ( $a['url'] ?? '#' ) );
		$feats  = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "All 59 Gutenberg blocks\nGlobal styles & tokens\nPriority updates" ), 20 );
		$feat_h = '';
		foreach ( $feats as $f ) {
			$feat_h .= '<li><span aria-hidden="true">&#10003;</span> ' . esc_html( $f ) . '</li>';
		}
		return sprintf(
			'<div class="%s%s">%s<h3 class="bc-price__name">%s</h3><div class="bc-price__row"><span class="bc-price__val">%s</span><span class="bc-price__per">%s</span></div><ul class="bc-price__list">%s</ul><a class="bc-gk-btn bc-gk-btn--primary" href="%s">%s</a></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-price', $a ) ),
			! empty( $a['featured'] ) ? ' is-featured' : '',
			'' !== $badge ? '<span class="bc-price__badge">' . esc_html( $badge ) . '</span>' : '',
			esc_html( $plan ),
			esc_html( $price ),
			esc_html( $period ),
			$feat_h,
			$url,
			esc_html( $cta )
		);
	}

	private function render_team_member( array $a ): string {
		$img  = esc_url( (string) ( $a['imageUrl'] ?? 'https://placehold.co/400x400/e2e8f0/0f172a?text=Team' ) );
		$name = sanitize_text_field( (string) ( $a['title'] ?? 'Alex Rivera' ) );
		$role = sanitize_text_field( (string) ( $a['role'] ?? 'Lead Engineer' ) );
		$bio  = sanitize_text_field( (string) ( $a['description'] ?? 'Builds fast, accessible WordPress experiences.' ) );
		return sprintf(
			'<article class="%s"><img class="bc-team__img" src="%s" alt="%s" loading="lazy" decoding="async" /><h3>%s</h3><p class="bc-team__role">%s</p><p class="bc-team__bio">%s</p></article>',
			esc_attr( $this->gk_wrapper_class( 'bc-team', $a ) ),
			$img,
			esc_attr( $name ),
			esc_html( $name ),
			esc_html( $role ),
			esc_html( $bio )
		);
	}

	private function render_testimonial( array $a ): string {
		$quote  = sanitize_text_field( (string) ( $a['content'] ?? 'Switching to BlockCraft cut our asset size in half while giving editors clean native controls.' ) );
		$author = sanitize_text_field( (string) ( $a['title'] ?? 'Jordan Lee' ) );
		$role   = sanitize_text_field( (string) ( $a['role'] ?? 'Product Director' ) );
		$avatar = esc_url( (string) ( $a['imageUrl'] ?? '' ) );
		$stars  = max( 1, min( 5, (int) ( $a['rating'] ?? 5 ) ) );
		$av_h   = '' !== $avatar ? sprintf( '<img class="bc-testi__av" src="%s" alt="%s" loading="lazy" decoding="async" />', $avatar, esc_attr( $author ) ) : '';
		return sprintf(
			'<figure class="%s"><div class="bc-testi__stars" aria-label="%d out of 5 stars">%s</div><blockquote>&ldquo;%s&rdquo;</blockquote><figcaption>%s<div><strong>%s</strong><span>%s</span></div></figcaption></figure>',
			esc_attr( $this->gk_wrapper_class( 'bc-testi', $a ) ),
			$stars,
			esc_html( str_repeat( '★', $stars ) . str_repeat( '☆', 5 - $stars ) ),
			esc_html( $quote ),
			$av_h,
			esc_html( $author ),
			esc_html( $role )
		);
	}

	private function render_client_logo( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Acme|https://placehold.co/160x56/f8fafc/334155?text=ACME|#\nNorthstar|https://placehold.co/160x56/f8fafc/334155?text=NORTHSTAR|#\nHorizon|https://placehold.co/160x56/f8fafc/334155?text=HORIZON|#\nSummit|https://placehold.co/160x56/f8fafc/334155?text=SUMMIT|#" ), 16 );
		$html = sprintf( '<div class="%s">', esc_attr( $this->gk_wrapper_class( 'bc-logos', $a ) ) );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line ) );
			$alt = $p[0] ?? 'Partner';
			$src = esc_url( $p[1] ?? '' );
			$url = esc_url( $p[2] ?? '' );
			if ( '' === $src ) {
				continue;
			}
			$img = sprintf( '<img src="%s" alt="%s" loading="lazy" decoding="async" />', $src, esc_attr( $alt ) );
			$html .= '' !== $url ? sprintf( '<a class="bc-logos__item" href="%s">%s</a>', $url, $img ) : '<div class="bc-logos__item">' . $img . '</div>';
		}
		return $html . '</div>';
	}

	private function render_fun_fact( array $a ): string {
		$num    = (float) ( $a['value'] ?? 1250 );
		$prefix = sanitize_text_field( (string) ( $a['prefix'] ?? '' ) );
		$suffix = sanitize_text_field( (string) ( $a['suffix'] ?? '+' ) );
		$label  = sanitize_text_field( (string) ( $a['title'] ?? 'Active Sites' ) );
		return sprintf(
			'<div class="%s" data-bc-counter data-target="%s" data-prefix="%s" data-suffix="%s"><div class="bc-ff__num">%s%s%s</div><div class="bc-ff__lbl">%s</div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-ff', $a ) ),
			esc_attr( (string) $num ),
			esc_attr( $prefix ),
			esc_attr( $suffix ),
			esc_html( $prefix ),
			esc_html( number_format_i18n( $num ) ),
			esc_html( $suffix ),
			esc_html( $label )
		);
	}

	private function render_progress_bar( array $a ): string {
		$label = sanitize_text_field( (string) ( $a['title'] ?? 'Performance Score' ) );
		$pct   = max( 0, min( 100, (int) ( $a['value'] ?? 88 ) ) );
		return sprintf(
			'<div class="%s" data-bc-progress data-pct="%d"><div class="bc-prog__head"><span>%s</span><span class="bc-prog__val">%d%%</span></div><div class="bc-prog__track" role="progressbar" aria-valuenow="%d" aria-valuemin="0" aria-valuemax="100" aria-label="%s"><div class="bc-prog__fill" style="width:%d%%"></div></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-prog', $a ) ),
			$pct,
			esc_html( $label ),
			$pct,
			$pct,
			esc_attr( $label ),
			$pct
		);
	}

	private function render_donut_progress( array $a ): string {
		$label = sanitize_text_field( (string) ( $a['title'] ?? 'Accessibility' ) );
		$pct   = max( 0, min( 100, (int) ( $a['value'] ?? 96 ) ) );
		$circ  = 2 * M_PI * 42;
		$off   = $circ * ( 1 - ( $pct / 100 ) );
		return sprintf(
			'<div class="%s" data-bc-donut data-pct="%d"><svg viewBox="0 0 100 100" width="120" height="120" aria-hidden="true"><circle cx="50" cy="50" r="42" class="bc-donut__bg" /><circle cx="50" cy="50" r="42" class="bc-donut__fg" stroke-dasharray="%.2f" stroke-dashoffset="%.2f" transform="rotate(-90 50 50)" /></svg><div class="bc-donut__val">%d%%</div><div class="bc-donut__lbl">%s</div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-donut', $a ) ),
			$pct,
			$circ,
			$off,
			$pct,
			esc_html( $label )
		);
	}

	private function render_business_hours( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Monday – Friday|9:00 AM – 6:00 PM\nSaturday|10:00 AM – 2:00 PM\nSunday|Closed" ), 14 );
		$html = sprintf( '<dl class="%s">', esc_attr( $this->gk_wrapper_class( 'bc-hours', $a ) ) );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$day = $p[0] ?? '';
			$hrs = $p[1] ?? '';
			$cls = ( 0 === strcasecmp( $hrs, 'closed' ) ) ? ' class="is-closed"' : '';
			$html .= sprintf( '<div%s><dt>%s</dt><dd>%s</dd></div>', $cls, esc_html( $day ), esc_html( $hrs ) );
		}
		return $html . '</dl>';
	}

	private function render_breadcrumb( array $a ): string {
		$sep = sanitize_text_field( (string) ( $a['separator'] ?? '/' ) );
		$crumbs = array( '<a href="' . esc_url( home_url( '/' ) ) . '">' . esc_html__( 'Home', '${s}' ) . '</a>' );
		if ( is_singular() ) {
			$post = get_queried_object();
			if ( is_object( $post ) && isset( $post->ID ) ) {
				$anc = array_reverse( get_post_ancestors( (int) $post->ID ) );
				foreach ( $anc as $aid ) {
					$crumbs[] = '<a href="' . esc_url( (string) get_permalink( $aid ) ) . '">' . esc_html( get_the_title( $aid ) ) . '</a>';
				}
				$crumbs[] = '<span aria-current="page">' . esc_html( get_the_title( (int) $post->ID ) ) . '</span>';
			}
		} elseif ( is_category() || is_tag() || is_tax() ) {
			$crumbs[] = '<span aria-current="page">' . esc_html( single_term_title( '', false ) ) . '</span>';
		} elseif ( is_search() ) {
			$crumbs[] = '<span aria-current="page">' . esc_html__( 'Search Results', '${s}' ) . '</span>';
		}
		return sprintf(
			'<nav class="%s" aria-label="%s"><ol><li>%s</li></ol></nav>',
			esc_attr( $this->gk_wrapper_class( 'bc-breadcrumb', $a ) ),
			esc_attr__( 'Breadcrumb', '${s}' ),
			implode( ' <span class="bc-breadcrumb__sep" aria-hidden="true">' . esc_html( $sep ) . '</span></li><li>', $crumbs )
		);
	}

	private function render_header_info( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "hello@example.com|mailto:hello@example.com\n+1 (555) 123-4567|tel:+15551234567" ), 8 );
		$html = sprintf( '<div class="%s">', esc_attr( $this->gk_wrapper_class( 'bc-header-info', $a ) ) );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$txt = $p[0] ?? '';
			$url = esc_url( $p[1] ?? '' );
			$html .= '' !== $url ? sprintf( '<a href="%s">%s</a>', $url, esc_html( $txt ) ) : '<span>' . esc_html( $txt ) . '</span>';
		}
		return $html . '</div>';
	}

	private function render_page_list( array $a ): string {
		$limit = max( 1, min( 50, (int) ( $a['perPage'] ?? 10 ) ) );
		$pages = get_pages( array( 'number' => $limit, 'sort_column' => 'menu_order,post_title' ) );
		$inline = ! empty( $a['inline'] );
		$html = sprintf( '<ul class="%s%s">', esc_attr( $this->gk_wrapper_class( 'bc-page-list', $a ) ), $inline ? ' is-inline' : '' );
		if ( is_array( $pages ) ) {
			foreach ( $pages as $pg ) {
				$html .= sprintf( '<li><a href="%s">%s</a></li>', esc_url( (string) get_permalink( $pg->ID ) ), esc_html( get_the_title( $pg->ID ) ) );
			}
		}
		return $html . '</ul>';
	}

	private function render_post_grid( array $a ): string {
		$cols     = max( 1, min( 4, (int) ( $a['columns'] ?? 3 ) ) );
		$per_page = max( 1, min( 24, (int) ( $a['perPage'] ?? 6 ) ) );
		$pt       = sanitize_key( (string) ( $a['postType'] ?? 'post' ) );
		$q        = new \\WP_Query(
			array(
				'post_type'              => $pt,
				'posts_per_page'         => $per_page,
				'post_status'            => 'publish',
				'ignore_sticky_posts'    => true,
				'no_found_rows'          => true,
				'update_post_term_cache' => false,
			)
		);
		if ( ! $q->have_posts() ) {
			return '<div class="bc-query-empty">' . esc_html__( 'No posts found.', '${s}' ) . '</div>';
		}
		$html = sprintf( '<div class="%s" style="--bc-cols:%d">', esc_attr( $this->gk_wrapper_class( 'bc-post-grid', $a ) ), $cols );
		while ( $q->have_posts() ) {
			$q->the_post();
			$thumb = has_post_thumbnail() ? get_the_post_thumbnail( get_the_ID(), 'medium_large', array( 'loading' => 'lazy', 'decoding' => 'async' ) ) : '';
			$html .= sprintf(
				'<article class="bc-post-card">%s<div class="bc-post-card__body"><time datetime="%s">%s</time><h3><a href="%s">%s</a></h3><p>%s</p></div></article>',
				$thumb,
				esc_attr( (string) get_the_date( 'c' ) ),
				esc_html( (string) get_the_date() ),
				esc_url( (string) get_permalink() ),
				esc_html( get_the_title() ),
				esc_html( wp_trim_words( get_the_excerpt(), 18 ) )
			);
		}
		wp_reset_postdata();
		return $html . '</div>';
	}

	private function render_post_tab( array $a ): string {
		$terms = get_terms( array( 'taxonomy' => 'category', 'hide_empty' => true, 'number' => 5 ) );
		if ( is_wp_error( $terms ) || empty( $terms ) ) {
			return '<div class="bc-query-empty">' . esc_html__( 'No categories with posts yet.', '${s}' ) . '</div>';
		}
		$nav = '<div class="bc-tabs__list" role="tablist">';
		$panes = '';
		foreach ( $terms as $idx => $term ) {
			$tid = 'bc-ptab-' . wp_unique_id();
			$active = 0 === $idx;
			$nav .= sprintf( '<button type="button" role="tab" class="bc-tabs__trigger" aria-selected="%s" aria-controls="%s">%s</button>', $active ? 'true' : 'false', esc_attr( $tid ), esc_html( $term->name ) );
			$q = new \\WP_Query(
				array(
					'cat'                    => (int) $term->term_id,
					'posts_per_page'         => max( 1, min( 12, (int) ( $a['perPage'] ?? 3 ) ) ),
					'post_status'            => 'publish',
					'ignore_sticky_posts'    => true,
					'no_found_rows'          => true,
					'update_post_term_cache' => false,
				)
			);
			$cards = '';
			while ( $q->have_posts() ) {
				$q->the_post();
				$cards .= sprintf( '<a class="bc-post-tab__item" href="%s"><strong>%s</strong><span>%s</span></a>', esc_url( (string) get_permalink() ), esc_html( get_the_title() ), esc_html( (string) get_the_date() ) );
			}
			wp_reset_postdata();
			$panes .= sprintf( '<div id="%s" role="tabpanel" class="bc-post-tab__grid"%s>%s</div>', esc_attr( $tid ), $active ? '' : ' hidden', $cards );
		}
		return sprintf( '<div class="%s bc-tabs">%s</div>%s</div>', esc_attr( $this->gk_wrapper_class( 'bc-post-tab', $a ) ), $nav, $panes );
	}

	private function render_image_gallery( array $a ): string {
		$cols  = max( 1, min( 6, (int) ( $a['columns'] ?? 3 ) ) );
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "https://placehold.co/600x400/e2e8f0/0f172a?text=Photo+1|Caption One\nhttps://placehold.co/600x400/dbeafe/1e3a8a?text=Photo+2|Caption Two\nhttps://placehold.co/600x400/dcfce7/14532d?text=Photo+3|Caption Three" ), 30 );
		$html = sprintf( '<div class="%s" data-bc-gallery style="--bc-cols:%d">', esc_attr( $this->gk_wrapper_class( 'bc-gallery', $a ) ), $cols );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$url = esc_url( $p[0] ?? '' );
			$cap = $p[1] ?? '';
			if ( '' === $url ) {
				continue;
			}
			$html .= sprintf(
				'<figure class="bc-gallery__item"><button type="button" class="bc-gallery__btn" data-bc-lb-src="%s" data-bc-lb-cap="%s"><img src="%s" alt="%s" loading="lazy" decoding="async" /></button>%s</figure>',
				$url,
				esc_attr( $cap ),
				$url,
				esc_attr( $cap ),
				'' !== $cap ? '<figcaption>' . esc_html( $cap ) . '</figcaption>' : ''
			);
		}
		return $html . '</div>';
	}

	private function render_advanced_masonry( array $a ): string {
		$cols  = max( 2, min( 5, (int) ( $a['columns'] ?? 3 ) ) );
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "https://placehold.co/400x520/e2e8f0/0f172a?text=Tall|Tall card\nhttps://placehold.co/400x300/dbeafe/1e3a8a?text=Wide|Wide card\nhttps://placehold.co/400x440/dcfce7/14532d?text=Mid|Medium card" ), 30 );
		$html = sprintf( '<div class="%s" style="--bc-cols:%d">', esc_attr( $this->gk_wrapper_class( 'bc-masonry', $a ) ), $cols );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$url = esc_url( $p[0] ?? '' );
			$cap = $p[1] ?? '';
			if ( '' === $url ) {
				continue;
			}
			$html .= sprintf( '<figure class="bc-masonry__item"><img src="%s" alt="%s" loading="lazy" decoding="async" />%s</figure>', $url, esc_attr( $cap ), '' !== $cap ? '<figcaption>' . esc_html( $cap ) . '</figcaption>' : '' );
		}
		return $html . '</div>';
	}

	private function render_video_embed( array $a ): string {
		$raw_url = trim( (string) ( $a['url'] ?? '' ) );
		$poster  = esc_url( (string) ( $a['imageUrl'] ?? '' ) );
		$title   = sanitize_text_field( (string) ( $a['title'] ?? 'Video player' ) );
		$embed   = '';
		if ( preg_match( '/(?:youtube\\.com\\/watch\\?v=|youtu\\.be\\/)([A-Za-z0-9_-]{6,})/', $raw_url, $m ) ) {
			$embed = 'https://www.youtube-nocookie.com/embed/' . rawurlencode( $m[1] ) . '?autoplay=1';
		} elseif ( preg_match( '/vimeo\\.com\\/(\\d+)/', $raw_url, $m ) ) {
			$embed = 'https://player.vimeo.com/video/' . rawurlencode( $m[1] ) . '?autoplay=1';
		}
		if ( '' !== $embed ) {
			return sprintf(
				'<div class="%s" data-bc-video data-embed="%s"%s><button type="button" class="bc-video__play" aria-label="%s">&#9654;</button></div>',
				esc_attr( $this->gk_wrapper_class( 'bc-video', $a ) ),
				esc_url( $embed ),
				'' !== $poster ? ' style="background-image:url(' . esc_attr( $poster ) . ')"' : '',
				esc_attr( 'Play ' . $title )
			);
		}
		if ( '' !== $raw_url ) {
			return sprintf( '<video class="%s" src="%s" controls preload="none"%s></video>', esc_attr( $this->gk_wrapper_class( 'bc-video bc-video--native', $a ) ), esc_url( $raw_url ), '' !== $poster ? ' poster="' . $poster . '"' : '' );
		}
		return '<div class="bc-video bc-video--empty">' . esc_html__( 'Add a YouTube, Vimeo, or MP4 URL.', '${s}' ) . '</div>';
	}

	private function render_table_builder( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Feature|Free|Pro\nBlocks|10|59\nPerformance|Core|Full" ), 40 );
		if ( empty( $lines ) ) {
			return '';
		}
		$sortable = ! empty( $a['sortable'] );
		$head_cells = array_map( 'trim', explode( '|', array_shift( $lines ) ) );
		$thead = '<thead><tr>';
		foreach ( $head_cells as $ci => $cell ) {
			$thead .= $sortable
				? sprintf( '<th><button type="button" class="bc-table__sort" data-col="%d">%s &#8693;</button></th>', $ci, esc_html( $cell ) )
				: '<th>' . esc_html( $cell ) . '</th>';
		}
		$thead .= '</tr></thead><tbody>';
		foreach ( $lines as $row ) {
			$cells = array_map( 'trim', explode( '|', $row ) );
			$thead .= '<tr>';
			foreach ( $cells as $cell ) {
				$thead .= '<td>' . esc_html( $cell ) . '</td>';
			}
			$thead .= '</tr>';
		}
		return sprintf( '<div class="%s"><table%s>%s</tbody></table></div>', esc_attr( $this->gk_wrapper_class( 'bc-table-wrap', $a ) ), $sortable ? ' data-bc-sortable' : '', $thead );
	}

	private function render_timeline( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "2024|Foundation|Launched core layout system.\n2025|Expansion|Added snippets, performance, and animations.\n2026|Unified Suite|59 live blocks plus Mega Menu Pro." ), 20 );
		$html = sprintf( '<ol class="%s">', esc_attr( $this->gk_wrapper_class( 'bc-timeline', $a ) ) );
		foreach ( $lines as $line ) {
			$p = array_map( 'trim', explode( '|', $line, 3 ) );
			$html .= sprintf(
				'<li><span class="bc-timeline__dot" aria-hidden="true"></span><div class="bc-timeline__date">%s</div><h3>%s</h3><p>%s</p></li>',
				esc_html( $p[0] ?? '' ),
				esc_html( $p[1] ?? '' ),
				esc_html( $p[2] ?? '' )
			);
		}
		return $html . '</ol>';
	}

	private function render_chart( array $a ): string {
		$raw_t = (string) ( $a['chartType'] ?? 'bar' );
		$type  = in_array( $raw_t, array( 'bar', 'line', 'pie' ), true ) ? $raw_t : 'bar';
		$title = sanitize_text_field( (string) ( $a['title'] ?? 'Performance Overview' ) );
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Q1|42\nQ2|68\nQ3|84\nQ4|96" ), 12 );
		$data  = array();
		$max   = 1.0;
		foreach ( $lines as $line ) {
			$p = array_map( 'trim', explode( '|', $line, 2 ) );
			$v = max( 0.0, (float) ( $p[1] ?? 0 ) );
			if ( $v > $max ) {
				$max = $v;
			}
			$data[] = array( 'label' => $p[0] ?? '', 'value' => $v );
		}
		if ( empty( $data ) ) {
			return '';
		}
		$palette = array( '#2563eb', '#0d9488', '#7c3aed', '#ea580c', '#16a34a', '#0284c7' );
		$svg = '';
		if ( 'bar' === $type ) {
			$step = 320 / count( $data );
			$bw   = max( 14, $step * 0.6 );
			foreach ( $data as $i => $d ) {
				$bh = ( $d['value'] / $max ) * 120;
				$x  = 40 + ( $i * $step ) + ( $step - $bw ) / 2;
				$y  = 145 - $bh;
				$c  = $palette[ $i % count( $palette ) ];
				$svg .= sprintf( '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="4" fill="%s" /><text x="%.1f" y="162" text-anchor="middle" font-size="11" fill="#475569">%s</text>', $x, $y, $bw, $bh, $c, $x + $bw / 2, esc_html( $d['label'] ) );
			}
		} elseif ( 'line' === $type ) {
			$pts = array();
			$cnt = count( $data );
			foreach ( $data as $i => $d ) {
				$x = $cnt > 1 ? 45 + ( $i * ( 300 / ( $cnt - 1 ) ) ) : 195;
				$y = 140 - ( ( $d['value'] / $max ) * 115 );
				$pts[] = sprintf( '%.1f,%.1f', $x, $y );
				$svg .= sprintf( '<circle cx="%.1f" cy="%.1f" r="4" fill="#2563eb" /><text x="%.1f" y="162" text-anchor="middle" font-size="11" fill="#475569">%s</text>', $x, $y, $x, esc_html( $d['label'] ) );
			}
			$svg = '<polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="' . implode( ' ', $pts ) . '" />' . $svg;
		} else {
			$sum = 0.0;
			foreach ( $data as $d ) {
				$sum += $d['value'];
			}
			$sum = max( 1.0, $sum );
			$acc = 0.0;
			$circ = 2 * M_PI * 52;
			$leg = '';
			foreach ( $data as $i => $d ) {
				$frac = $d['value'] / $sum;
				$len  = $frac * $circ;
				$c    = $palette[ $i % count( $palette ) ];
				$svg .= sprintf( '<circle cx="110" cy="88" r="52" fill="none" stroke="%s" stroke-width="24" stroke-dasharray="%.2f %.2f" stroke-dashoffset="%.2f" transform="rotate(-90 110 88)" />', $c, $len, $circ, -$acc );
				$acc += $len;
				$leg .= sprintf( '<text x="210" y="%d" font-size="12" fill="#334155">&#9632; %s (%s)</text>', 38 + ( $i * 22 ), esc_html( $d['label'] ), esc_html( (string) $d['value'] ) );
			}
			$svg .= $leg;
		}
		return sprintf(
			'<figure class="%s"><figcaption>%s</figcaption><svg viewBox="0 0 380 180" role="img" aria-label="%s">%s</svg></figure>',
			esc_attr( $this->gk_wrapper_class( 'bc-chart', $a ) ),
			esc_html( $title ),
			esc_attr( $title ),
			$svg
		);
	}

	private function render_social_icons( array $a ): string {
		$lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "X|https://x.com\nLinkedIn|https://linkedin.com\nGitHub|https://github.com" ), 12 );
		$html = sprintf( '<div class="%s">', esc_attr( $this->gk_wrapper_class( 'bc-social-icons', $a ) ) );
		foreach ( $lines as $line ) {
			$p   = array_map( 'trim', explode( '|', $line, 2 ) );
			$lbl = $p[0] ?? 'Link';
			$url = esc_url( $p[1] ?? '#' );
			$html .= sprintf( '<a class="bc-social-icons__a" href="%s" target="_blank" rel="noopener noreferrer" aria-label="%s">%s</a>', $url, esc_attr( $lbl ), esc_html( $lbl ) );
		}
		return $html . '</div>';
	}

	private function render_social_share( array $a ): string {
		$url   = rawurlencode( is_singular() ? (string) get_permalink() : home_url( '/' ) );
		$title = rawurlencode( is_singular() ? get_the_title() : get_bloginfo( 'name' ) );
		return sprintf(
			'<div class="%s" data-bc-share><a class="bc-share__btn" href="https://twitter.com/intent/tweet?url=%s&text=%s" target="_blank" rel="noopener noreferrer">X</a><a class="bc-share__btn" href="https://www.linkedin.com/sharing/share-offsite/?url=%s" target="_blank" rel="noopener noreferrer">LinkedIn</a><a class="bc-share__btn" href="https://www.facebook.com/sharer/sharer.php?u=%s" target="_blank" rel="noopener noreferrer">Facebook</a><a class="bc-share__btn" href="mailto:?subject=%s&body=%s">Email</a><button type="button" class="bc-share__btn" data-bc-copy-url="%s">%s</button></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-share', $a ) ),
			$url,
			$title,
			$url,
			$url,
			$title,
			$url,
			esc_url( is_singular() ? (string) get_permalink() : home_url( '/' ) ),
			esc_html__( 'Copy Link', '${s}' )
		);
	}

	private function render_google_map( array $a ): string {
		$addr   = sanitize_text_field( (string) ( $a['content'] ?? 'San Francisco, CA' ) );
		$zoom   = max( 1, min( 20, (int) ( $a['zoom'] ?? 13 ) ) );
		$height = max( 180, min( 720, (int) ( $a['height'] ?? 360 ) ) );
		$src    = 'https://maps.google.com/maps?q=' . rawurlencode( $addr ) . '&t=&z=' . $zoom . '&ie=UTF8&iwloc=&output=embed';
		return sprintf(
			'<div class="%s" style="height:%dpx"><iframe src="%s" title="%s" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-map', $a ) ),
			$height,
			esc_url( $src ),
			esc_attr( 'Map of ' . $addr )
		);
	}

	private function render_lottie( array $a ): string {
		$json_url = esc_url( (string) ( $a['url'] ?? '' ) );
		$poster   = esc_url( (string) ( $a['imageUrl'] ?? '' ) );
		$label    = sanitize_text_field( (string) ( $a['title'] ?? 'Animation' ) );
		return sprintf(
			'<div class="%s" data-bc-lottie data-src="%s" role="img" aria-label="%s">%s</div>',
			esc_attr( $this->gk_wrapper_class( 'bc-lottie', $a ) ),
			$json_url,
			esc_attr( $label ),
			'' !== $poster ? sprintf( '<img src="%s" alt="%s" loading="lazy" decoding="async" />', $poster, esc_attr( $label ) ) : '<span>' . esc_html( $label ) . '</span>'
		);
	}
`;
}

export function generateGutenKitFrontendCss(): string {
  return `
/* BlockCraft Pro v2.0.0 — Extended Non-Form Blocks Suite (42 Blocks) */
.bc-gk-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:44px;padding:.6rem 1.25rem;border-radius:8px;font-weight:600;font-size:.92rem;text-decoration:none;cursor:pointer;border:1px solid transparent;transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .15s ease}
.bc-gk-btn--primary{background:var(--bc-accent,#2563eb);color:#fff}
.bc-gk-btn--primary:hover{filter:brightness(.94)}
.bc-gk-btn--outline{background:transparent;color:#0f172a;border-color:#cbd5e1}
.bc-gk-btn--outline:hover{background:#f8fafc}
.bc-gk-btn--light{background:#fff;color:#0f172a}
.bc-gk-link{color:var(--bc-accent,#2563eb);font-weight:600;text-decoration:none}
.bc-gk-link:hover{text-decoration:underline}

/* Off Canvas */
.bc-oc-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.5);z-index:9999;display:flex;justify-content:flex-end}
.bc-oc-backdrop[hidden]{display:none}
.bc-oc-panel{width:min(420px,92vw);height:100vh;height:100dvh;background:#fff;color:#0f172a;padding:max(1.25rem,env(safe-area-inset-top,0px)) max(1.25rem,env(safe-area-inset-right,0px)) max(1.25rem,env(safe-area-inset-bottom,0px)) max(1.25rem,env(safe-area-inset-left,0px));overflow-y:auto;-webkit-overflow-scrolling:touch;box-shadow:0 20px 40px rgba(15,23,42,.2);box-sizing:border-box}
.bc-oc-panel--left{margin-right:auto}
.bc-oc-head{display:flex;align-items:center;justify-content:space-between;gap:.75rem;border-bottom:1px solid #e2e8f0;padding-bottom:.75rem;margin-bottom:1rem}
.bc-oc-close{background:transparent;border:1px solid #e2e8f0;border-radius:6px;min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;font-size:20px;line-height:1;cursor:pointer;color:#0f172a;flex-shrink:0}

/* Advanced Toggle */
.bc-toggle-bar{display:inline-flex;flex-wrap:wrap;padding:4px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;gap:4px;margin-bottom:1rem;max-width:100%}
.bc-toggle-tab{border:0;background:transparent;min-height:44px;padding:.5rem 1rem;border-radius:7px;font-weight:600;font-size:.875rem;color:#475569;cursor:pointer}
.bc-toggle-tab.is-active{background:#fff;color:#0f172a;box-shadow:0 1px 2px rgba(15,23,42,.08)}

/* Tooltip (Hover, Keyboard Focus & Touch Tap) */
.bc-tip{position:relative;display:inline-block;border-bottom:1px dashed #64748b;cursor:help}
.bc-tip__bubble{position:absolute;z-index:50;min-width:150px;max-width:min(260px,calc(100vw - 24px));width:max-content;padding:.5rem .75rem;border-radius:6px;background:#0f172a;color:#fff;font-size:.78rem;line-height:1.4;opacity:0;pointer-events:none;transition:opacity .15s ease;bottom:calc(100% + 8px);left:50%;transform:translateX(calc(-50% + var(--bc-shift,0px)));text-align:left;white-space:normal}
.bc-tip--bottom .bc-tip__bubble{top:calc(100% + 8px);bottom:auto}
.bc-tip:focus .bc-tip__bubble,.bc-tip:focus-within .bc-tip__bubble,.bc-tip.is-open .bc-tip__bubble{opacity:1;pointer-events:auto}
@media (hover:hover) and (pointer:fine){.bc-tip:hover .bc-tip__bubble{opacity:1}}

/* Image Accordion */
.bc-img-acc{display:flex;gap:.5rem;height:340px}
.bc-img-acc--vertical{flex-direction:column;height:460px}
.bc-img-acc__item{flex:1;position:relative;border:0;border-radius:10px;background-size:cover;background-position:center;overflow:hidden;cursor:pointer;padding:0;transition:flex .35s ease;color:#fff;text-align:left;min-height:48px}
.bc-img-acc__item.is-active,.bc-img-acc__item:focus-visible{flex:3}
@media (hover:hover) and (pointer:fine){.bc-img-acc__item:hover{flex:3}}
.bc-img-acc__scrim{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:1rem;background:linear-gradient(to top,rgba(15,23,42,.72),transparent)}
.bc-img-acc__title{font-weight:700;font-size:1rem}
.bc-img-acc__sub{font-size:.82rem;opacity:.9}

/* Image Comparison (Distortion-Free Clip-Path & Touch Drag) */
.bc-compare__stage{position:relative;overflow:hidden;border-radius:10px;user-select:none;aspect-ratio:16/9;background:#f1f5f9;--bc-cmp:50%}
.bc-compare__after,.bc-compare__before{width:100%;height:100%;object-fit:cover;display:block}
.bc-compare__before-wrap{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--bc-cmp,50%)) 0 0);pointer-events:none}
.bc-compare__before-wrap img{width:100%;height:100%;object-fit:cover;display:block}
.bc-compare__range{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0;touch-action:pan-y;z-index:3}
.bc-compare__handle{position:absolute;top:0;bottom:0;left:var(--bc-cmp,50%);width:2px;background:#fff;pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,.35);transform:translateX(-50%);z-index:2}
.bc-compare__handle::after{content:"\\2194";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:999px;background:#fff;color:#0f172a;font-size:15px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(15,23,42,.3)}
.bc-compare__badge{position:absolute;top:12px;padding:3px 9px;border-radius:4px;background:rgba(15,23,42,.75);color:#fff;font-size:.75rem;font-weight:600;z-index:2;pointer-events:none}
.bc-compare__badge--l{left:12px}.bc-compare__badge--r{right:12px}

/* Flip Box (Tap on Touch, Hover on Desktop) */
.bc-flip{perspective:1000px;min-height:220px;cursor:pointer}
.bc-flip__inner{position:relative;width:100%;min-height:220px;transition:transform .5s ease;transform-style:preserve-3d}
.bc-flip.is-flipped .bc-flip__inner{transform:rotateY(180deg)}
@media (hover:hover) and (pointer:fine){.bc-flip:hover .bc-flip__inner{transform:rotateY(180deg)}}
.bc-flip__face{position:absolute;inset:0;backface-visibility:hidden;border-radius:10px;padding:1.25rem;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:.5rem;box-sizing:border-box}
.bc-flip__front{background:#f8fafc;border:1px solid #e2e8f0;color:#0f172a}
.bc-flip__back{background:var(--bc-accent,#2563eb);color:#fff;transform:rotateY(180deg)}

/* Hotspot (44px Touch Hitbox & Edge-Clamped Card) */
.bc-hotspot{position:relative;display:block;border-radius:10px;overflow:visible}
.bc-hotspot img{width:100%;height:auto;display:block;border-radius:10px}
.bc-hotspot__pin{position:absolute;transform:translate(-50%,-50%);z-index:10}
.bc-hotspot__dot{position:relative;width:32px;height:32px;border-radius:999px;border:2px solid #fff;background:var(--bc-accent,#2563eb);color:#fff;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.25);display:inline-flex;align-items:center;justify-content:center;padding:0}
.bc-hotspot__dot::after{content:"";position:absolute;inset:-6px;border-radius:999px}
.bc-hotspot__card{position:absolute;bottom:42px;left:50%;transform:translateX(calc(-50% + var(--bc-shift,0px)));min-width:170px;max-width:min(240px,calc(100vw - 32px));width:max-content;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:.75rem;box-shadow:0 12px 24px rgba(15,23,42,.15);font-size:.82rem;z-index:20;box-sizing:border-box}
.bc-hotspot__card[hidden]{display:none}
.bc-hotspot__card p{margin:.25rem 0 0;color:#475569}

/* Countdown Timer */
.bc-countdown{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem;max-width:460px;width:100%}
.bc-cd__cell{border:1px solid #e2e8f0;border-radius:10px;padding:.9rem .5rem;text-align:center;background:#fff}
.bc-cd__num{display:block;font-size:clamp(1.35rem,4vw,1.75rem);font-weight:700;font-variant-numeric:tabular-nums;color:#0f172a}
.bc-cd__lbl{font-size:.75rem;color:#64748b;text-transform:uppercase;letter-spacing:.04em}

/* Content Ticker */
.bc-ticker{display:flex;align-items:center;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#fff;max-width:100%}
.bc-ticker__badge{flex-shrink:0;background:var(--bc-accent,#2563eb);color:#fff;font-size:.75rem;font-weight:700;padding:.6rem .9rem;text-transform:uppercase;letter-spacing:.04em}
.bc-ticker__viewport{overflow:hidden;flex:1;min-width:0}
.bc-ticker__track{display:inline-flex;gap:2rem;white-space:nowrap;padding:.5rem 1rem;animation:bc-marquee 24s linear infinite}
.bc-ticker:hover .bc-ticker__track{animation-play-state:paused}
.bc-ticker__item{color:#0f172a;text-decoration:none;font-size:.9rem;font-weight:500}
@keyframes bc-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}

/* Back to Top */
.bc-btt{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:44px;min-width:44px;padding:.6rem 1rem;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:600;cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.08)}
.bc-btt.is-floating{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:900;opacity:0;pointer-events:none;transition:opacity .2s ease}
.bc-btt.is-floating.is-visible{opacity:1;pointer-events:auto}

/* Advanced Search */
.bc-adv-search{position:relative;max-width:520px;width:100%}
.bc-search__row{display:flex;gap:.5rem}
.bc-search__input{flex:1;min-width:0;min-height:44px;padding:.5rem .85rem;border:1px solid #cbd5e1;border-radius:8px;font-size:16px}
.bc-search__results{position:absolute;left:0;right:0;top:calc(100% + 6px);background:#fff;border:1px solid #e2e8f0;border-radius:8px;box-shadow:0 12px 24px rgba(15,23,42,.12);z-index:40;overflow:hidden;max-height:55dvh;overflow-y:auto}
.bc-search__results a{display:flex;align-items:center;min-height:44px;padding:.5rem .9rem;text-decoration:none;color:#0f172a;border-bottom:1px solid #f1f5f9;font-size:.88rem}
.bc-search__results a:hover{background:#f8fafc}

/* Buttons, Fancy Text, Drop Cap */
.bc-dual-btn{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem}
.bc-dual-btn__sep{font-size:.8rem;color:#64748b;font-weight:600}
.bc-creative-btn{position:relative;display:inline-flex;align-items:center;gap:.5rem;padding:.75rem 1.5rem;border-radius:8px;background:#0f172a;color:#fff;font-weight:600;text-decoration:none;overflow:hidden;transition:transform .2s ease,background-color .2s ease}
.bc-creative-btn--lift:hover{transform:translateY(-2px)}
.bc-creative-btn--sweep:hover{background:var(--bc-accent,#2563eb)}
.bc-creative-btn--underline{background:transparent;color:#0f172a;border-bottom:2px solid var(--bc-accent,#2563eb);border-radius:0;padding:.4rem 0}
.bc-fancy__word{color:var(--bc-accent,#2563eb)}
.bc-drop-cap::first-letter{float:left;font-size:3.25rem;line-height:.85;font-weight:700;padding-right:.45rem;color:var(--bc-accent,#2563eb)}

/* Cards: Icon Box, Icon List, Image Box, Pricing, Team, Testimonial, Logos */
.bc-icon-box{display:block;border:1px solid #e2e8f0;border-radius:10px;padding:1.5rem;background:#fff;color:#0f172a;text-decoration:none;transition:border-color .15s ease}
.bc-icon-box:hover{border-color:var(--bc-accent,#2563eb)}
.bc-icon-box__ico{display:inline-flex;padding:.6rem;border-radius:8px;background:#eff6ff;color:var(--bc-accent,#2563eb);margin-bottom:.75rem}
.bc-icon-box h3{margin:0 0 .35rem;font-size:1.05rem}.bc-icon-box p{margin:0;color:#475569;font-size:.9rem}
.bc-icon-list{list-style:none;padding:0;margin:0;display:grid;gap:.5rem}
.bc-icon-list.is-inline{display:flex;flex-wrap:wrap;gap:1rem}
.bc-icon-list li{display:flex;align-items:center;gap:.5rem}
.bc-icon-list__mark{color:var(--bc-accent,#2563eb);font-weight:700}
.bc-img-box{border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff}
.bc-img-box img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
.bc-img-box__body{padding:1.25rem}.bc-img-box__body h3{margin:0 0 .4rem}.bc-img-box__body p{margin:0 0 .75rem;color:#475569;font-size:.9rem}
.bc-price{position:relative;border:1px solid #e2e8f0;border-radius:12px;padding:1.75rem;background:#fff;display:flex;flex-direction:column;gap:1rem}
.bc-price.is-featured{border-color:var(--bc-accent,#2563eb);box-shadow:0 8px 24px rgba(37,99,235,.12)}
.bc-price__badge{align-self:flex-start;background:var(--bc-accent,#2563eb);color:#fff;font-size:.7rem;font-weight:700;padding:3px 9px;border-radius:999px;text-transform:uppercase}
.bc-price__name{margin:0;font-size:1.15rem}
.bc-price__row{display:flex;align-items:baseline;gap:.25rem}
.bc-price__val{font-size:2.25rem;font-weight:700;font-variant-numeric:tabular-nums}
.bc-price__per{color:#64748b;font-size:.9rem}
.bc-price__list{list-style:none;padding:0;margin:0;display:grid;gap:.45rem;font-size:.9rem;color:#334155}
.bc-team{border:1px solid #e2e8f0;border-radius:10px;padding:1.25rem;text-align:center;background:#fff}
.bc-team__img{width:112px;height:112px;border-radius:999px;object-fit:cover;margin:0 auto .75rem;display:block}
.bc-team h3{margin:0;font-size:1.05rem}.bc-team__role{margin:.15rem 0 .5rem;font-size:.82rem;color:var(--bc-accent,#2563eb);font-weight:600}.bc-team__bio{margin:0;font-size:.86rem;color:#475569}
.bc-testi{border:1px solid #e2e8f0;border-radius:10px;padding:1.5rem;margin:0;background:#fff}
.bc-testi__stars{color:#f59e0b;letter-spacing:2px;margin-bottom:.5rem}
.bc-testi blockquote{margin:0 0 1rem;color:#0f172a;font-size:1rem;line-height:1.55}
.bc-testi figcaption{display:flex;align-items:center;gap:.75rem}
.bc-testi__av{width:42px;height:42px;border-radius:999px;object-fit:cover}
.bc-testi figcaption span{display:block;font-size:.8rem;color:#64748b}
.bc-logos{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:1.5rem;align-items:center}
.bc-logos__item img{max-height:44px;width:auto;margin:0 auto;display:block;filter:grayscale(1);opacity:.72;transition:filter .2s ease,opacity .2s ease}
.bc-logos__item:hover img{filter:grayscale(0);opacity:1}

/* Metrics: Fun Fact, Progress, Donut, Hours */
.bc-ff{border:1px solid #e2e8f0;border-radius:10px;padding:1.5rem;text-align:center;background:#fff}
.bc-ff__num{font-size:2.25rem;font-weight:700;color:var(--bc-accent,#2563eb);font-variant-numeric:tabular-nums}
.bc-ff__lbl{font-size:.88rem;color:#475569;margin-top:.25rem}
.bc-prog__head{display:flex;justify-content:space-between;font-size:.88rem;font-weight:600;margin-bottom:.35rem}
.bc-prog__track{height:10px;background:#e2e8f0;border-radius:999px;overflow:hidden}
.bc-prog__fill{height:100%;background:var(--bc-accent,#2563eb);border-radius:999px;transition:width .7s ease}
.bc-donut{position:relative;display:inline-flex;flex-direction:column;align-items:center}
.bc-donut__bg{fill:none;stroke:#e2e8f0;stroke-width:10}
.bc-donut__fg{fill:none;stroke:var(--bc-accent,#2563eb);stroke-width:10;stroke-linecap:round;transition:stroke-dashoffset .8s ease}
.bc-donut__val{position:absolute;top:46px;font-weight:700;font-size:1.25rem;font-variant-numeric:tabular-nums}
.bc-donut__lbl{margin-top:.4rem;font-size:.85rem;font-weight:600;color:#334155}
.bc-hours{margin:0;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff}
.bc-hours>div{display:flex;justify-content:space-between;padding:.7rem 1rem;border-bottom:1px solid #f1f5f9;font-size:.9rem}
.bc-hours>div:last-child{border-bottom:0}
.bc-hours dt{font-weight:600}.bc-hours dd{margin:0;color:#475569}.bc-hours .is-closed dd{color:#dc2626;font-weight:600}

/* Dynamic, Media, Data */
.bc-breadcrumb ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.35rem;font-size:.85rem;color:#64748b}
.bc-breadcrumb a{color:#0f172a;text-decoration:none}.bc-breadcrumb a:hover{text-decoration:underline}
.bc-header-info{display:flex;flex-wrap:wrap;gap:1rem;font-size:.85rem;color:#334155}
.bc-header-info a{color:inherit;text-decoration:none}.bc-header-info a:hover{color:var(--bc-accent,#2563eb)}
.bc-page-list{list-style:none;padding:0;margin:0;display:grid;gap:.4rem}
.bc-page-list.is-inline{display:flex;flex-wrap:wrap;gap:1rem}
.bc-post-grid{display:grid;grid-template-columns:repeat(var(--bc-cols,3),minmax(0,1fr));gap:1.25rem}
.bc-post-card{border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff}
.bc-post-card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
.bc-post-card__body{padding:1rem}.bc-post-card time{font-size:.75rem;color:#64748b}.bc-post-card h3{margin:.25rem 0 .4rem;font-size:1rem}.bc-post-card h3 a{color:#0f172a;text-decoration:none}.bc-post-card p{margin:0;font-size:.86rem;color:#475569}
.bc-post-tab .bc-tabs__list{display:flex;gap:.25rem;border-bottom:1px solid #e2e8f0;margin-bottom:1rem;overflow-x:auto;-webkit-overflow-scrolling:touch}
.bc-post-tab .bc-tabs__trigger{border:0;background:transparent;padding:.6rem 1rem;min-height:44px;font-weight:600;color:#475569;cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap;flex-shrink:0}
.bc-post-tab .bc-tabs__trigger[aria-selected="true"]{color:#0f172a;border-bottom-color:var(--bc-accent,#2563eb)}
.bc-post-tab__grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.75rem;padding-top:1rem}
.bc-post-tab__item{display:flex;flex-direction:column;gap:.25rem;padding:.9rem;border:1px solid #e2e8f0;border-radius:8px;text-decoration:none;color:#0f172a;background:#fff}
.bc-post-tab__item span{font-size:.75rem;color:#64748b}
.bc-post-grid,.bc-gallery,.bc-masonry,.bc-timeline,.bc-table-wrap{content-visibility:auto;contain-intrinsic-size:auto 320px}
.bc-gallery{display:grid;grid-template-columns:repeat(var(--bc-cols,3),minmax(0,1fr));gap:.75rem}
.bc-gallery__item{margin:0}.bc-gallery__btn{border:0;padding:0;background:transparent;width:100%;cursor:zoom-in;display:block;overflow:hidden;border-radius:8px}
.bc-gallery__btn img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;transition:transform .25s ease}.bc-gallery__btn:hover img{transform:scale(1.03)}
.bc-gallery__item figcaption{font-size:.78rem;color:#64748b;margin-top:.3rem}
.bc-lb-modal{position:fixed;inset:0;background:rgba(15,23,42,.88);z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:max(1rem,env(safe-area-inset-top,0px)) max(1rem,env(safe-area-inset-right,0px)) max(1rem,env(safe-area-inset-bottom,0px)) max(1rem,env(safe-area-inset-left,0px));color:#fff;box-sizing:border-box}
.bc-lb-modal img{max-width:92vw;max-height:80vh;max-height:80dvh;border-radius:8px;object-fit:contain}
.bc-masonry{column-count:var(--bc-cols,3);column-gap:.75rem}
.bc-masonry__item{break-inside:avoid;margin:0 0 .75rem;border-radius:8px;overflow:hidden;background:#fff;border:1px solid #e2e8f0}
.bc-masonry__item img{width:100%;display:block}.bc-masonry__item figcaption{padding:.5rem .75rem;font-size:.8rem;color:#475569}
.bc-video{position:relative;aspect-ratio:16/9;background:#0f172a;background-size:cover;background-position:center;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;width:100%}
.bc-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.bc-video__play{width:64px;height:64px;border-radius:999px;border:0;background:rgba(255,255,255,.94);color:#0f172a;font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.bc-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:10px;background:#fff;max-width:100%}
.bc-table-wrap table{width:100%;border-collapse:collapse;font-size:.9rem}
.bc-table-wrap th,.bc-table-wrap td{padding:.75rem 1rem;border-bottom:1px solid #e2e8f0;text-align:left}
.bc-table-wrap thead{background:#f8fafc}.bc-table-wrap tbody tr:nth-child(even){background:#fcfdff}
.bc-table__sort{border:0;background:transparent;font-weight:600;cursor:pointer;color:#0f172a;padding:.25rem 0;min-height:36px}
.bc-timeline{list-style:none;padding:0 0 0 1.75rem;margin:0;border-left:2px solid #e2e8f0;display:grid;gap:1.25rem}
.bc-timeline li{position:relative}
.bc-timeline__dot{position:absolute;left:-2.18rem;top:.2rem;width:12px;height:12px;border-radius:999px;background:var(--bc-accent,#2563eb);border:2px solid #fff}
.bc-timeline__date{font-size:.75rem;font-weight:700;color:var(--bc-accent,#2563eb)}.bc-timeline h3{margin:.15rem 0;font-size:1rem}.bc-timeline p{margin:0;font-size:.88rem;color:#475569}
.bc-chart{margin:0;border:1px solid #e2e8f0;border-radius:10px;padding:1rem;background:#fff}
.bc-chart figcaption{font-weight:600;margin-bottom:.5rem;color:#0f172a}.bc-chart svg{width:100%;height:auto;display:block}
.bc-social-icons,.bc-share{display:flex;flex-wrap:wrap;gap:.5rem}
.bc-social-icons__a,.bc-share__btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.45rem .9rem;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#0f172a;font-size:.82rem;font-weight:600;text-decoration:none;cursor:pointer}
.bc-social-icons__a:hover,.bc-share__btn:hover{border-color:var(--bc-accent,#2563eb);color:var(--bc-accent,#2563eb)}
.bc-map{width:100%;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;background:#f1f5f9}.bc-map iframe{width:100%;height:100%;border:0}
.bc-lottie{display:flex;align-items:center;justify-content:center;min-height:120px;border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1}

@media (max-width:1024px){
  .bc-post-grid,.bc-gallery{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bc-masonry{column-count:2}
}
@media (max-width:640px){
  .bc-post-grid,.bc-gallery{grid-template-columns:1fr}
  .bc-masonry{column-count:1}
  .bc-img-acc{flex-direction:column;height:auto}.bc-img-acc__item{min-height:110px}
  .bc-countdown{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bc-hours>div{flex-wrap:wrap;gap:.25rem}
  .bc-price,.bc-icon-box,.bc-testi,.bc-ff{padding:1.15rem}
}
@media (max-width:420px){
  .bc-search__row{flex-direction:column}
  .bc-search__row .bc-gk-btn{width:100%}
  .bc-dual-btn .bc-gk-btn{width:100%}
}
@media (max-height:500px) and (orientation:landscape){
  .bc-lb-modal img{max-height:72dvh}
  .bc-oc-panel{padding:1rem}
}
@media (prefers-reduced-motion:reduce){
  .bc-ticker__track{animation:none}
  .bc-flip__inner,.bc-prog__fill,.bc-donut__fg,.bc-img-acc__item{transition:none}
}
`;
}

export function generateGutenKitFrontendJs(): string {
  return `
  function initGutenKitBlocks(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Standalone Post Tab switcher (independent of core tabs script)
    rootEl.querySelectorAll('.bc-post-tab').forEach(function (root) {
      if (root.getAttribute('data-bc-tabs-bound') === '1') return;
      root.setAttribute('data-bc-tabs-bound', '1');
      var triggers = root.querySelectorAll('[role="tab"]');
      var panels = root.querySelectorAll('[role="tabpanel"]');
      triggers.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var targetId = btn.getAttribute('aria-controls');
          var revealed = null;
          triggers.forEach(function (t) { t.setAttribute('aria-selected', t === btn ? 'true' : 'false'); });
          panels.forEach(function (p) {
            p.hidden = p.id !== targetId;
            if (p.id === targetId) revealed = p;
          });
          if (revealed && typeof window.BlockCraftReinit === 'function') {
            window.requestAnimationFrame(function () { window.BlockCraftReinit(revealed); });
          }
        });
      });
    });

    // Off-canvas drawer (uses body portal to prevent clipping inside transformed theme/builder ancestors)
    rootEl.querySelectorAll('[data-bc-offcanvas]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var openBtn = root.querySelector('[data-bc-oc-open]');
      var closeBtn = root.querySelector('[data-bc-oc-close]');
      var backdrop = root.querySelector('.bc-oc-backdrop');
      if (!openBtn || !backdrop) return;
      var isOpen = false;
      var setOpen = function (val) {
        if (val === isOpen) return;
        isOpen = val;
        if (val && window.__bcPortal) window.__bcPortal.mount(backdrop);
        backdrop.hidden = !val;
        if (!val && window.__bcPortal) window.__bcPortal.unmount(backdrop);
        openBtn.setAttribute('aria-expanded', val ? 'true' : 'false');
        if (window.__bcLockScroll) window.__bcLockScroll(val);
        else document.body.style.overflow = val ? 'hidden' : '';
        if (val && typeof window.BlockCraftReinit === 'function') {
          window.requestAnimationFrame(function () { window.BlockCraftReinit(backdrop); });
        }
        if (val && closeBtn) closeBtn.focus();
        if (!val) openBtn.focus();
      };
      openBtn.addEventListener('click', function () { setOpen(true); });
      if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
      backdrop.addEventListener('click', function (e) { if (e.target === backdrop) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) setOpen(false); });
    });

    // Advanced Toggle
    rootEl.querySelectorAll('[data-bc-toggle]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var btns = root.querySelectorAll('[data-bc-toggle-btn]');
      var panes = root.querySelectorAll('[data-bc-toggle-pane]');
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var key = b.getAttribute('data-bc-toggle-btn');
          var revealed = null;
          btns.forEach(function (x) {
            var on = x.getAttribute('data-bc-toggle-btn') === key;
            x.classList.toggle('is-active', on);
            x.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          panes.forEach(function (p) {
            var show = p.getAttribute('data-bc-toggle-pane') === key;
            p.hidden = !show;
            if (show) revealed = p;
          });
          if (revealed && typeof window.BlockCraftReinit === 'function') {
            window.requestAnimationFrame(function () { window.BlockCraftReinit(revealed); });
          }
        });
      });
    });

    // Image Accordion
    rootEl.querySelectorAll('[data-bc-img-acc]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var items = root.querySelectorAll('.bc-img-acc__item');
      items.forEach(function (it) {
        it.addEventListener('click', function () {
          items.forEach(function (o) { o.classList.remove('is-active'); o.setAttribute('aria-expanded', 'false'); });
          it.classList.add('is-active');
          it.setAttribute('aria-expanded', 'true');
        });
      });
    });

    // Viewport horizontal edge-clamping helper for popovers (Tooltips & Hotspots)
    function clampPopover(pop) {
      if (!pop) return;
      pop.style.setProperty('--bc-shift', '0px');
      var rect = pop.getBoundingClientRect();
      var pad = 12;
      var shift = 0;
      if (rect.left < pad) shift = pad - rect.left;
      else if (rect.right > window.innerWidth - pad) shift = (window.innerWidth - pad) - rect.right;
      if (shift !== 0) pop.style.setProperty('--bc-shift', Math.round(shift) + 'px');
    }

    // Touch-friendly Tooltips (tap toggle + outside-tap & Escape dismissal + edge clamping)
    var allTips = Array.from(rootEl.querySelectorAll('[data-bc-tooltip]'));
    if (allTips.length) {
      var closeAllTips = function (except) {
        document.querySelectorAll('[data-bc-tooltip]').forEach(function (t) {
          if (t === except) return;
          t.classList.remove('is-open');
          t.setAttribute('aria-expanded', 'false');
        });
      };
      allTips.forEach(function (tip) {
        if (tip.getAttribute('data-bc-hydrated') === '1') return;
        tip.setAttribute('data-bc-hydrated', '1');
        var bubble = tip.querySelector('.bc-tip__bubble');
        tip.addEventListener('click', function (e) {
          e.stopPropagation();
          var next = !tip.classList.contains('is-open');
          closeAllTips(tip);
          tip.classList.toggle('is-open', next);
          tip.setAttribute('aria-expanded', next ? 'true' : 'false');
          if (next) clampPopover(bubble);
        });
        tip.addEventListener('mouseenter', function () { clampPopover(bubble); });
        tip.addEventListener('focus', function () { clampPopover(bubble); });
        tip.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { closeAllTips(null); }
        });
      });
      if (!window.__bcTipDocBound) {
        window.__bcTipDocBound = true;
        document.addEventListener('click', function () { closeAllTips(null); });
      }
    }

    // Image Comparison (Distortion-free clip-path via --bc-cmp)
    rootEl.querySelectorAll('[data-bc-compare]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var stage = root.querySelector('.bc-compare__stage');
      var range = root.querySelector('.bc-compare__range');
      if (!stage || !range) return;
      var syncCmp = function () {
        var v = Math.max(0, Math.min(100, parseFloat(range.value) || 50));
        stage.style.setProperty('--bc-cmp', v + '%');
      };
      range.addEventListener('input', syncCmp);
      range.addEventListener('change', syncCmp);
      syncCmp();
    });

    // Flip Box click/keyboard toggle
    rootEl.querySelectorAll('[data-bc-flip]').forEach(function (el) {
      if (el.getAttribute('data-bc-hydrated') === '1') return;
      el.setAttribute('data-bc-hydrated', '1');
      var toggle = function () {
        var on = el.classList.toggle('is-flipped');
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
      };
      el.addEventListener('click', function (e) { if (e.target.tagName !== 'A') toggle(); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });

    // Image Hotspots (with edge clamping & outside-tap dismissal)
    rootEl.querySelectorAll('[data-bc-hotspot]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var dots = Array.from(root.querySelectorAll('.bc-hotspot__dot'));
      var closeDots = function () {
        dots.forEach(function (d) {
          d.setAttribute('aria-expanded', 'false');
          var cid = d.getAttribute('aria-controls');
          var cc = cid ? document.getElementById(cid) : null;
          if (cc) cc.hidden = true;
        });
      };
      dots.forEach(function (dot) {
        dot.addEventListener('click', function (e) {
          e.stopPropagation();
          var id = dot.getAttribute('aria-controls');
          var card = id ? document.getElementById(id) : null;
          var isOpen = dot.getAttribute('aria-expanded') === 'true';
          closeDots();
          if (!isOpen && card) {
            dot.setAttribute('aria-expanded', 'true');
            card.hidden = false;
            clampPopover(card);
          }
        });
      });
      document.addEventListener('click', function (e) {
        if (!root.contains(e.target)) closeDots();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeDots();
      });
      var resizeRaf = 0;
      window.addEventListener('resize', function () {
        if (resizeRaf) return;
        resizeRaf = window.requestAnimationFrame(function () {
          resizeRaf = 0;
          dots.forEach(function (d) {
            if (d.getAttribute('aria-expanded') === 'true') {
              var cid = d.getAttribute('aria-controls');
              clampPopover(cid ? document.getElementById(cid) : null);
            }
          });
        });
      }, { passive: true });
    });

    // Countdown Timer
    rootEl.querySelectorAll('[data-bc-countdown]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var targetMs = Date.parse(root.getAttribute('data-target') || '');
      if (isNaN(targetMs)) return;
      var tick = function () {
        var diff = targetMs - Date.now();
        if (diff <= 0) {
          root.textContent = root.getAttribute('data-expiry') || 'Started';
          return false;
        }
        var d = Math.floor(diff / 86400000);
        var h = Math.floor((diff % 86400000) / 3600000);
        var m = Math.floor((diff % 3600000) / 60000);
        var s = Math.floor((diff % 60000) / 1000);
        var pad = function (n) { return n < 10 ? '0' + n : String(n); };
        var set = function (k, v) { var el = root.querySelector('[data-cd="' + k + '"]'); if (el) el.textContent = pad(v); };
        set('d', d); set('h', h); set('m', m); set('s', s);
        return true;
      };
      if (tick()) {
        var timer = window.setInterval(function () { if (!tick()) window.clearInterval(timer); }, 1000);
      }
    });

    // Back to Top
    rootEl.querySelectorAll('[data-bc-btt]').forEach(function (btn) {
      if (btn.getAttribute('data-bc-hydrated') === '1') return;
      btn.setAttribute('data-bc-hydrated', '1');
      btn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });
      if (btn.classList.contains('is-floating')) {
        var threshold = parseInt(btn.getAttribute('data-threshold') || '300', 10);
        var bttRaf = 0;
        var sync = function () { btn.classList.toggle('is-visible', window.scrollY > threshold); };
        var onScroll = function () {
          if (bttRaf) return;
          bttRaf = window.requestAnimationFrame(function () {
            bttRaf = 0;
            sync();
          });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        sync();
      }
    });

    // Advanced Live Search
    rootEl.querySelectorAll('[data-bc-search]').forEach(function (form) {
      if (form.getAttribute('data-bc-hydrated') === '1') return;
      form.setAttribute('data-bc-hydrated', '1');
      var input = form.querySelector('.bc-search__input');
      var results = form.querySelector('.bc-search__results');
      var restUrl = form.getAttribute('data-rest-url');
      if (!input || !results || !restUrl) return;
      var debounce;
      input.addEventListener('input', function () {
        window.clearTimeout(debounce);
        var q = input.value.trim();
        if (q.length < 2) { results.hidden = true; return; }
        debounce = window.setTimeout(function () {
          window.fetch(restUrl + '?per_page=6&search=' + encodeURIComponent(q))
            .then(function (r) { return r.json(); })
            .then(function (rows) {
              while (results.firstChild) results.removeChild(results.firstChild);
              if (!Array.isArray(rows) || rows.length === 0) { results.hidden = true; return; }
              rows.forEach(function (item) {
                var a = document.createElement('a');
                a.href = item.url || '#';
                a.textContent = item.title || 'Untitled';
                results.appendChild(a);
              });
              results.hidden = false;
            }).catch(function () { results.hidden = true; });
        }, 240);
      });
      document.addEventListener('click', function (e) { if (!form.contains(e.target)) results.hidden = true; });
    });

    // Fancy Text Rotator
    if (!reduced) {
      rootEl.querySelectorAll('[data-bc-fancy]').forEach(function (root) {
        if (root.getAttribute('data-bc-hydrated') === '1') return;
        root.setAttribute('data-bc-hydrated', '1');
        var span = root.querySelector('.bc-fancy__word');
        if (!span) return;
        var words = [];
        try { words = JSON.parse(root.getAttribute('data-words') || '[]'); } catch (_e) {}
        if (words.length < 2) return;
        var i = 0;
        window.setInterval(function () {
          i = (i + 1) % words.length;
          span.textContent = words[i];
        }, 2800);
      });
    }

    // Fun Fact Counter
    rootEl.querySelectorAll('[data-bc-counter]').forEach(function (root) {
      if (reduced || root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var target = parseFloat(root.getAttribute('data-target') || '0');
      var prefix = root.getAttribute('data-prefix') || '';
      var suffix = root.getAttribute('data-suffix') || '';
      var numEl = root.querySelector('.bc-ff__num');
      if (!numEl || !window.IntersectionObserver) return;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        var start = performance.now();
        var dur = 900;
        var step = function (now) {
          var p = Math.min(1, (now - start) / dur);
          numEl.textContent = prefix + Math.round(target * p).toLocaleString() + suffix;
          if (p < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      }, { threshold: 0.3 });
      io.observe(root);
    });

    // Image Gallery Lightbox
    rootEl.querySelectorAll('[data-bc-lb-src]').forEach(function (btn) {
      if (btn.getAttribute('data-bc-hydrated') === '1') return;
      btn.setAttribute('data-bc-hydrated', '1');
      btn.addEventListener('click', function () {
        var modal = document.createElement('div');
        modal.className = 'bc-lb-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-label', btn.getAttribute('data-bc-lb-cap') || 'Image preview');
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Close image preview');
        closeBtn.textContent = '×';
        closeBtn.style.cssText = 'position:fixed;top:16px;right:16px;width:44px;height:44px;border-radius:9999px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.8);color:#fff;font-size:22px;cursor:pointer;';
        modal.appendChild(closeBtn);
        var img = document.createElement('img');
        img.src = btn.getAttribute('data-bc-lb-src') || '';
        img.alt = btn.getAttribute('data-bc-lb-cap') || '';
        modal.appendChild(img);
        var cap = btn.getAttribute('data-bc-lb-cap');
        if (cap) {
          var p = document.createElement('p');
          p.textContent = cap;
          modal.appendChild(p);
        }
        var onKey = function (e) {
          if (e.key === 'Escape') close();
        };
        var close = function () {
          document.removeEventListener('keydown', onKey);
          if (window.__bcLockScroll) window.__bcLockScroll(false);
          if (modal.parentNode) modal.parentNode.removeChild(modal);
          if (typeof btn.focus === 'function') btn.focus();
        };
        closeBtn.addEventListener('click', close);
        modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
        document.addEventListener('keydown', onKey);
        if (window.__bcLockScroll) window.__bcLockScroll(true);
        document.body.appendChild(modal);
        closeBtn.focus();
      });
    });

    // Lazy Video Facade
    document.querySelectorAll('[data-bc-video]').forEach(function (box) {
      var btn = box.querySelector('.bc-video__play');
      var embed = box.getAttribute('data-embed');
      if (!btn || !embed) return;
      btn.addEventListener('click', function () {
        var iframe = document.createElement('iframe');
        iframe.src = embed;
        iframe.title = btn.getAttribute('aria-label') || 'Embedded video player';
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
        iframe.allowFullscreen = true;
        while (box.firstChild) box.removeChild(box.firstChild);
        box.appendChild(iframe);
      });
    });

    // Sortable Table
    document.querySelectorAll('table[data-bc-sortable]').forEach(function (table) {
      var dir = 1;
      table.querySelectorAll('.bc-table__sort').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var col = parseInt(btn.getAttribute('data-col') || '0', 10);
          var tbody = table.querySelector('tbody');
          if (!tbody) return;
          var rows = Array.from(tbody.querySelectorAll('tr'));
          dir = -dir;
          rows.sort(function (a, b) {
            var ta = (a.children[col] && a.children[col].textContent) || '';
            var tb = (b.children[col] && b.children[col].textContent) || '';
            return ta.localeCompare(tb, undefined, { numeric: true }) * dir;
          });
          rows.forEach(function (r) { tbody.appendChild(r); });
        });
      });
    });

    // Social Share Copy Link
    document.querySelectorAll('[data-bc-copy-url]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-bc-copy-url') || window.location.href;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(url).then(function () {
            var orig = btn.textContent;
            btn.textContent = 'Copied!';
            window.setTimeout(function () { btn.textContent = orig; }, 1600);
          });
        }
      });
    });
  }
`;
}

export function generateGutenKitEditorJs(slug: string): string {
  const defs = GUTENKIT_BLOCKS.map((b) => {
    const short = b.slug.includes('/') ? b.slug.split('/').pop() || b.slug : b.slug;
    return {
      slug: `${slug}/${short}`,
      short,
      title: b.name,
      description: b.description,
      category:
        b.group === 'pro-interactive'
          ? 'blockcraft-interactive'
          : b.group === 'content-marketing'
            ? 'blockcraft-content'
            : b.group === 'dynamic-media'
              ? 'blockcraft-media'
              : 'blockcraft-layout',
    };
  });
  return `
  // Extended Non-Form GutenKit-Inspired Blocks (42 blocks)
  var bcExtendedBlocks = ${JSON.stringify(defs)};
  bcExtendedBlocks.forEach(function (def) {
    if (wp.blocks.getBlockType && wp.blocks.getBlockType(def.slug)) return;
    registerBlockType(def.slug, {
      apiVersion: 3,
      title: def.title,
      description: def.description,
      category: def.category,
      icon: 'layout',
      attributes: {
        title: { type: 'string', default: '' },
        content: { type: 'string', default: '' },
        description: { type: 'string', default: '' },
        url: { type: 'string', default: '' },
        imageUrl: { type: 'string', default: '' },
        itemsText: { type: 'string', default: '' },
        globalStyle: { type: 'string', default: '' },
        value: { type: 'number', default: 0 },
        columns: { type: 'number', default: 3 },
        perPage: { type: 'number', default: 6 },
        price: { type: 'string', default: '' },
        period: { type: 'string', default: '' },
        role: { type: 'string', default: '' },
        badgeLabel: { type: 'string', default: '' },
        ctaLabel: { type: 'string', default: '' },
        buttonLabel: { type: 'string', default: '' },
        targetDate: { type: 'string', default: '' },
        placeholder: { type: 'string', default: '' },
        chartType: { type: 'string', default: 'bar' },
        featured: { type: 'boolean', default: false },
        sortable: { type: 'boolean', default: false },
        inline: { type: 'boolean', default: false },
        enableSchema: { type: 'boolean', default: true },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        var bp = useBlockProps({
          style: {
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '14px 16px',
            background: '#ffffff',
          },
        });
        return el(
          wp.element.Fragment,
          null,
          el(
            InspectorControls,
            null,
            el(
              PanelBody,
              { title: def.title + ' Settings', initialOpen: true },
              el(TextControl, { label: 'Title / Heading', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextareaControl, { label: 'Content / Text', value: a.content || '', onChange: function (v) { set({ content: v }); } }),
              el(TextControl, { label: 'Description / Subtitle', value: a.description || '', onChange: function (v) { set({ description: v }); } }),
              el(TextControl, { label: 'URL / Video / Map Address', value: a.url || '', onChange: function (v) { set({ url: v }); } }),
              el(TextControl, { label: 'Image / Poster URL', value: a.imageUrl || '', onChange: function (v) { set({ imageUrl: v }); } }),
              el(TextareaControl, { label: 'Items (one per line, pipe-delimited)', value: a.itemsText || '', onChange: function (v) { set({ itemsText: v }); } }),
              el(TextControl, { label: 'Global Style Class', value: a.globalStyle || '', onChange: function (v) { set({ globalStyle: v }); } })
            )
          ),
          el(
            'div',
            bp,
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a', marginBottom: '4px' } }, def.title + ' (BlockCraft Pro)'),
            el('div', { style: { fontSize: '12px', color: '#64748b' } }, a.title || a.content || def.description)
          )
        );
      },
      save: function () { return null; },
    });
  });
`;
}
