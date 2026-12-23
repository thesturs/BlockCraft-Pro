export const OTTER_INTERACTIVE_SLUGS = ['modal', 'wc-add-to-cart'];

export function generateOtterProRenderMethodsPhp(slug: string): string {
  const s = slug;
  return `
	private function render_otter_pro_block( string $short, array $a, string $content ): ?string {
		switch ( $short ) {
			case 'modal':
				return $this->render_inline_modal( $a, $content );
			case 'product-review':
				return $this->render_product_review( $a );
			case 'review-comparison':
				return $this->render_review_comparison( $a );
			case 'stripe-checkout':
				return $this->render_stripe_checkout( $a );
			case 'wc-add-to-cart':
				return $this->render_wc_add_to_cart( $a );
			case 'wc-comparison':
				return $this->render_wc_comparison( $a );
			case 'leaflet-map':
				return $this->render_leaflet_map( $a );
			default:
				return null;
		}
	}

	private function render_inline_modal( array $a, string $content ): string {
		$id        = 'bc-modal-' . wp_unique_id();
		$btn_label = sanitize_text_field( (string) ( $a['buttonLabel'] ?? 'Open Details' ) );
		$title     = sanitize_text_field( (string) ( $a['title'] ?? 'Modal Dialog' ) );
		$max_w     = max( 320, min( 960, (int) ( $a['maxWidth'] ?? 560 ) ) );
		$body      = '' !== trim( $content )
			? $this->dynamic_tags->resolve_string( $content )
			: wp_kses_post( $this->dynamic_tags->resolve_string( (string) ( $a['content'] ?? 'Add modal content in the block inspector.' ) ) );

		return sprintf(
			'<div class="%s" data-bc-modal><button type="button" class="bc-gk-btn bc-gk-btn--primary" data-bc-modal-open aria-haspopup="dialog" aria-controls="%s" aria-expanded="false">%s</button><div id="%s" class="bc-im-backdrop" hidden><div class="bc-im-dialog" role="dialog" aria-modal="true" aria-labelledby="%s-title" style="max-width:%dpx"><div class="bc-im-head"><h3 id="%s-title">%s</h3><button type="button" class="bc-im-close" data-bc-modal-close aria-label="%s">&times;</button></div><div class="bc-im-body">%s</div></div></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-im', $a ) ),
			esc_attr( $id ),
			esc_html( $btn_label ),
			esc_attr( $id ),
			esc_attr( $id ),
			$max_w,
			esc_attr( $id ),
			esc_html( $title ),
			esc_attr__( 'Close modal', '${s}' ),
			$body
		);
	}

	private function render_product_review( array $a ): string {
		$title     = sanitize_text_field( (string) ( $a['title'] ?? 'Product Review' ) );
		$price     = sanitize_text_field( (string) ( $a['price'] ?? '' ) );
		$summary   = wp_kses_post( $this->dynamic_tags->resolve_string( (string) ( $a['description'] ?? 'Hands-on evaluation highlighting key strengths and trade-offs.' ) ) );
		$image     = esc_url( (string) ( $a['imageUrl'] ?? '' ) );
		$cta_label = sanitize_text_field( (string) ( $a['ctaLabel'] ?? 'Check Price' ) );
		$cta_url   = esc_url( (string) ( $a['url'] ?? '' ) );
		$currency  = sanitize_text_field( (string) ( $a['currency'] ?? 'USD' ) );
		$wc_id     = (int) ( $a['wcProductId'] ?? 0 );

		// Optional WooCommerce Product Sync (gracefully skipped when WooCommerce is inactive)
		if ( $wc_id > 0 && class_exists( 'WooCommerce' ) && function_exists( 'wc_get_product' ) ) {
			$product = wc_get_product( $wc_id );
			if ( $product ) {
				if ( '' === trim( (string) ( $a['title'] ?? '' ) ) ) {
					$title = sanitize_text_field( (string) $product->get_name() );
				}
				if ( '' === $price && '' !== $product->get_price() ) {
					$price = wp_strip_all_tags( wc_price( (float) $product->get_price() ) );
				}
				if ( '' === $image && $product->get_image_id() ) {
					$img_src = wp_get_attachment_image_url( (int) $product->get_image_id(), 'medium' );
					if ( is_string( $img_src ) ) {
						$image = esc_url( $img_src );
					}
				}
				if ( '' === $cta_url ) {
					$cta_url = esc_url( (string) get_permalink( $wc_id ) );
				}
				if ( function_exists( 'get_woocommerce_currency' ) ) {
					$currency = sanitize_text_field( (string) get_woocommerce_currency() );
				}
			}
		}

		$criteria_lines = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "Build Quality|9.2\nPerformance|9.5\nEase of Use|9.0\nValue|8.8" ), 12 );
		$criteria_html  = '';
		$score_sum      = 0.0;
		$score_count    = 0;
		foreach ( $criteria_lines as $line ) {
			$parts = array_map( 'trim', explode( '|', $line, 2 ) );
			$lbl   = $parts[0] ?? 'Feature';
			$sc    = max( 0.0, min( 10.0, (float) ( $parts[1] ?? 8.5 ) ) );
			$score_sum += $sc;
			$score_count++;
			$pct = (int) round( $sc * 10 );
			$criteria_html .= sprintf(
				'<div class="bc-pr__crit"><div class="bc-pr__crit-row"><span>%s</span><span class="bc-pr__crit-val">%.1f / 10</span></div><div class="bc-pr__bar"><div class="bc-pr__fill" style="width:%d%%"></div></div></div>',
				esc_html( $lbl ),
				$sc,
				$pct
			);
		}
		$overall_10 = $score_count > 0 ? round( $score_sum / $score_count, 1 ) : 9.0;
		$overall_5  = round( $overall_10 / 2, 1 );

		$pros = $this->gk_parse_lines( (string) ( $a['prosText'] ?? "Fast, clean semantic output\nZero external runtime bloat\nAccessible out of the box" ), 12 );
		$cons = $this->gk_parse_lines( (string) ( $a['consText'] ?? "Requires WordPress 6.7 or newer" ), 12 );

		$pros_html = '';
		foreach ( $pros as $p ) {
			$pros_html .= '<li><span aria-hidden="true">&#10003;</span> ' . esc_html( $p ) . '</li>';
		}
		$cons_html = '';
		foreach ( $cons as $c ) {
			$cons_html .= '<li><span aria-hidden="true">&minus;</span> ' . esc_html( $c ) . '</li>';
		}

		$img_html = '' !== $image
			? sprintf( '<img class="bc-pr__img" src="%s" alt="%s" loading="lazy" decoding="async" />', $image, esc_attr( $title ) )
			: '';
		$cta_html = '' !== $cta_url
			? sprintf( '<div class="bc-pr__foot"><a class="bc-gk-btn bc-gk-btn--primary" href="%s" rel="sponsored noopener">%s</a></div>', $cta_url, esc_html( $cta_label ) )
			: '';

		$schema_html = '';
		$schema_on   = ! isset( $a['enableSchema'] ) || (bool) $a['enableSchema'];
		if ( $schema_on ) {
			$schema = array(
				'@context'    => 'https://schema.org',
				'@type'       => 'Product',
				'name'        => $title,
				'description' => wp_strip_all_tags( $summary ),
				'review'      => array(
					'@type'        => 'Review',
					'reviewRating' => array(
						'@type'       => 'Rating',
						'ratingValue' => (string) $overall_5,
						'bestRating'  => '5',
						'worstRating' => '1',
					),
					'author'       => array(
						'@type' => 'Organization',
						'name'  => get_bloginfo( 'name' ),
					),
				),
			);
			if ( '' !== $image ) {
				$schema['image'] = $image;
			}
			$num_price = preg_replace( '/[^0-9.]/', '', $price );
			if ( is_string( $num_price ) && '' !== $num_price ) {
				$schema['offers'] = array(
					'@type'         => 'Offer',
					'price'         => $num_price,
					'priceCurrency' => '' !== $currency ? $currency : 'USD',
					'availability'  => 'https://schema.org/InStock',
				);
				if ( '' !== $cta_url ) {
					$schema['offers']['url'] = $cta_url;
				}
			}
			$json = wp_json_encode( $schema, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE );
			if ( is_string( $json ) ) {
				$schema_html = '<script type="application/ld+json">' . $json . '</script>';
			}
		}

		return sprintf(
			'<article class="%s"><div class="bc-pr__head">%s<div class="bc-pr__meta"><h3>%s</h3>%s<p>%s</p></div><div class="bc-pr__score" aria-label="%s"><span class="bc-pr__score-num">%.1f</span><span class="bc-pr__score-sub">/ 10</span></div></div><div class="bc-pr__crits">%s</div><div class="bc-pr__pc"><div class="bc-pr__pros"><h4>%s</h4><ul>%s</ul></div><div class="bc-pr__cons"><h4>%s</h4><ul>%s</ul></div></div>%s%s</article>',
			esc_attr( $this->gk_wrapper_class( 'bc-pr', $a ) ),
			$img_html,
			esc_html( $title ),
			'' !== $price ? '<div class="bc-pr__price">' . esc_html( $price ) . '</div>' : '',
			$summary,
			esc_attr( sprintf( 'Rated %.1f out of 10', $overall_10 ) ),
			$overall_10,
			$criteria_html,
			esc_html__( 'Pros', '${s}' ),
			$pros_html,
			esc_html__( 'Cons', '${s}' ),
			$cons_html,
			$cta_html,
			$schema_html
		);
	}

	private function render_review_comparison( array $a ): string {
		$heading = sanitize_text_field( (string) ( $a['title'] ?? 'Product Comparison' ) );
		$lines   = $this->gk_parse_lines( (string) ( $a['itemsText'] ?? "BlockCraft Pro|Best Overall|4.9|$49/yr|59 native blocks, zero bloat|Get Started|#\nStandard Suite|Budget Pick|4.4|$29/yr|Core blocks and global styles|View Plan|#\nAgency Kit|For Teams|4.8|$99/yr|Unlimited sites & snippets|Explore|#" ), 12 );
		if ( empty( $lines ) ) {
			return '';
		}
		$rows = '';
		foreach ( $lines as $line ) {
			$p      = array_map( 'trim', explode( '|', $line ) );
			$name   = $p[0] ?? 'Option';
			$badge  = $p[1] ?? '';
			$rating = max( 0.0, min( 5.0, (float) ( $p[2] ?? 4.5 ) ) );
			$price  = $p[3] ?? '';
			$pros   = $p[4] ?? '';
			$cta    = $p[5] ?? 'View';
			$url    = esc_url( $p[6] ?? '#' );
			$stars  = str_repeat( '★', (int) round( $rating ) ) . str_repeat( '☆', max( 0, 5 - (int) round( $rating ) ) );
			$rows  .= sprintf(
				'<tr><td><strong>%s</strong>%s</td><td class="bc-rc__rate"><span class="bc-rc__stars" aria-hidden="true">%s</span> <span class="bc-rc__num">%.1f</span></td><td class="bc-rc__price">%s</td><td>%s</td><td><a class="bc-gk-btn bc-gk-btn--primary bc-rc__cta" href="%s" rel="sponsored noopener">%s</a></td></tr>',
				esc_html( $name ),
				'' !== $badge ? '<div class="bc-rc__tag">' . esc_html( $badge ) . '</div>' : '',
				esc_html( $stars ),
				$rating,
				esc_html( $price ),
				esc_html( $pros ),
				$url,
				esc_html( $cta )
			);
		}
		return sprintf(
			'<div class="%s">%s<div class="bc-table-wrap"><table class="bc-rc__table"><thead><tr><th>%s</th><th>%s</th><th>%s</th><th>%s</th><th>%s</th></tr></thead><tbody>%s</tbody></table></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-rc', $a ) ),
			'' !== $heading ? '<h3 class="bc-rc__title">' . esc_html( $heading ) . '</h3>' : '',
			esc_html__( 'Product', '${s}' ),
			esc_html__( 'Rating', '${s}' ),
			esc_html__( 'Price', '${s}' ),
			esc_html__( 'Highlights', '${s}' ),
			esc_html__( 'Action', '${s}' ),
			$rows
		);
	}

	private function render_stripe_checkout( array $a ): string {
		$title   = sanitize_text_field( (string) ( $a['title'] ?? 'Pro License' ) );
		$price   = sanitize_text_field( (string) ( $a['price'] ?? '$49' ) );
		$period  = sanitize_text_field( (string) ( $a['period'] ?? 'one-time' ) );
		$desc    = wp_kses_post( $this->dynamic_tags->resolve_string( (string) ( $a['description'] ?? 'Instant digital access via Stripe Hosted Checkout.' ) ) );
		$cta     = sanitize_text_field( (string) ( $a['ctaLabel'] ?? 'Buy Now with Stripe' ) );
		$raw_url = trim( (string) ( $a['url'] ?? '' ) );
		$valid   = (bool) preg_match( '/^https:\\/\\/(buy|checkout)\\.stripe\\.com\\//i', $raw_url );

		if ( ! $valid ) {
			return sprintf(
				'<div class="%s bc-stripe--unconfigured"><div><h3>%s</h3><p>%s</p></div><span class="bc-stripe__note">%s</span></div>',
				esc_attr( $this->gk_wrapper_class( 'bc-stripe', $a ) ),
				esc_html( $title ),
				$desc,
				esc_html__( 'Add a valid Stripe Payment Link (https://buy.stripe.com/...) in the block inspector.', '${s}' )
			);
		}

		return sprintf(
			'<div class="%s"><div class="bc-stripe__info"><h3>%s</h3><p>%s</p></div><div class="bc-stripe__act"><div class="bc-stripe__price"><strong>%s</strong><span>%s</span></div><a class="bc-gk-btn bc-gk-btn--primary" href="%s" target="_blank" rel="noopener noreferrer">%s</a></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-stripe', $a ) ),
			esc_html( $title ),
			$desc,
			esc_html( $price ),
			esc_html( $period ),
			esc_url( $raw_url ),
			esc_html( $cta )
		);
	}

	private function render_wc_add_to_cart( array $a ): string {
		$is_editor_rest = defined( 'REST_REQUEST' ) && REST_REQUEST;
		// Auto-hide completely on frontend when WooCommerce is inactive
		if ( ! class_exists( 'WooCommerce' ) || ! function_exists( 'wc_get_product' ) ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Add to Cart</strong><span>WooCommerce is not active on this site. This block stays hidden on the frontend until WooCommerce is activated.</span></div>';
			}
			return '';
		}
		$pid = (int) ( $a['wcProductId'] ?? 0 );
		if ( $pid <= 0 ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Add to Cart</strong><span>Enter a WooCommerce Product ID in the block Inspector to render a live Add to Cart button.</span></div>';
			}
			return '';
		}
		$product = wc_get_product( $pid );
		if ( ! $product || ! $product->is_purchasable() ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Add to Cart</strong><span>Product #' . (int) $pid . ' was not found or is not purchasable.</span></div>';
			}
			return '';
		}
		$label      = sanitize_text_field( (string) ( $a['buttonLabel'] ?? '' ) );
		$btn_text   = '' !== $label ? $label : (string) $product->add_to_cart_text();
		$show_price = ! isset( $a['showPrice'] ) || (bool) $a['showPrice'];
		$show_qty   = ! empty( $a['showQuantity'] );
		$ajax_cls   = $product->supports( 'ajax_add_to_cart' ) ? ' ajax_add_to_cart' : '';
		$price_html = $show_price ? '<span class="bc-wc-atc__price">' . wp_kses_post( (string) $product->get_price_html() ) . '</span>' : '';
		$qty_html   = $show_qty ? '<input type="number" class="bc-wc-atc__qty" min="1" max="99" value="1" aria-label="' . esc_attr__( 'Quantity', '${s}' ) . '" />' : '';

		return sprintf(
			'<div class="%s" data-bc-wc-atc>%s%s<a href="%s" data-quantity="1" data-product_id="%d" data-product_sku="%s" class="bc-gk-btn bc-gk-btn--primary button add_to_cart_button%s" rel="nofollow">%s</a></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-wc-atc', $a ) ),
			$price_html,
			$qty_html,
			esc_url( (string) $product->add_to_cart_url() ),
			$pid,
			esc_attr( (string) $product->get_sku() ),
			esc_attr( $ajax_cls ),
			esc_html( $btn_text )
		);
	}

	private function render_wc_comparison( array $a ): string {
		$is_editor_rest = defined( 'REST_REQUEST' ) && REST_REQUEST;
		// Auto-hide completely on frontend when WooCommerce is inactive
		if ( ! class_exists( 'WooCommerce' ) || ! function_exists( 'wc_get_product' ) ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Comparison Table</strong><span>WooCommerce is not active on this site. This block stays hidden on the frontend until WooCommerce is activated.</span></div>';
			}
			return '';
		}
		$raw_ids = (string) ( $a['productIds'] ?? '' );
		$ids     = array_values( array_filter( array_map( 'absint', explode( ',', $raw_ids ) ) ) );
		if ( empty( $ids ) ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Comparison Table</strong><span>Enter comma-separated WooCommerce Product IDs (e.g. 101, 102) in the block Inspector.</span></div>';
			}
			return '';
		}
		$products = array();
		foreach ( array_slice( $ids, 0, 6 ) as $pid ) {
			$prod = wc_get_product( $pid );
			if ( $prod ) {
				$products[] = $prod;
			}
		}
		if ( empty( $products ) ) {
			if ( $is_editor_rest ) {
				return '<div class="bc-ed-notice"><strong>WooCommerce Comparison Table</strong><span>No matching WooCommerce products found for those IDs.</span></div>';
			}
			return '';
		}

		$cols_head = '<th>' . esc_html__( 'Attribute', '${s}' ) . '</th>';
		$row_price = '<th>' . esc_html__( 'Price', '${s}' ) . '</th>';
		$row_rate  = '<th>' . esc_html__( 'Rating', '${s}' ) . '</th>';
		$row_stock = '<th>' . esc_html__( 'Availability', '${s}' ) . '</th>';
		$row_sku   = '<th>' . esc_html__( 'SKU', '${s}' ) . '</th>';
		$row_cta   = '<th>' . esc_html__( 'Buy', '${s}' ) . '</th>';

		foreach ( $products as $prod ) {
			$img = $prod->get_image( 'thumbnail', array( 'loading' => 'lazy', 'decoding' => 'async' ) );
			$cols_head .= sprintf(
				'<th><a class="bc-wcc__head" href="%s">%s<span>%s</span></a></th>',
				esc_url( (string) get_permalink( $prod->get_id() ) ),
				wp_kses_post( $img ),
				esc_html( (string) $prod->get_name() )
			);
			$row_price .= '<td class="bc-rc__price">' . wp_kses_post( (string) $prod->get_price_html() ) . '</td>';
			$avg = (float) $prod->get_average_rating();
			$row_rate .= '<td>' . ( $avg > 0 ? esc_html( sprintf( '%.1f / 5 (%d)', $avg, (int) $prod->get_review_count() ) ) : esc_html__( 'No reviews', '${s}' ) ) . '</td>';
			$row_stock .= '<td>' . ( $prod->is_in_stock() ? '<span class="bc-wcc__in">' . esc_html__( 'In Stock', '${s}' ) . '</span>' : '<span class="bc-wcc__out">' . esc_html__( 'Out of Stock', '${s}' ) . '</span>' ) . '</td>';
			$row_sku   .= '<td class="bc-wcc__sku">' . esc_html( '' !== $prod->get_sku() ? (string) $prod->get_sku() : '—' ) . '</td>';
			$ajax_cls   = $prod->supports( 'ajax_add_to_cart' ) ? ' ajax_add_to_cart' : '';
			$row_cta   .= sprintf(
				'<td><a href="%s" data-quantity="1" data-product_id="%d" class="bc-gk-btn bc-gk-btn--primary button add_to_cart_button%s" rel="nofollow">%s</a></td>',
				esc_url( (string) $prod->add_to_cart_url() ),
				(int) $prod->get_id(),
				esc_attr( $ajax_cls ),
				esc_html( (string) $prod->add_to_cart_text() )
			);
		}

		return sprintf(
			'<div class="%s"><div class="bc-table-wrap"><table class="bc-wcc__table"><thead><tr>%s</tr></thead><tbody><tr>%s</tr><tr>%s</tr><tr>%s</tr><tr>%s</tr><tr>%s</tr></tbody></table></div></div>',
			esc_attr( $this->gk_wrapper_class( 'bc-wcc', $a ) ),
			$cols_head,
			$row_price,
			$row_rate,
			$row_stock,
			$row_sku,
			$row_cta
		);
	}

	private function render_leaflet_map( array $a ): string {
		$lat    = max( -85.0, min( 85.0, (float) ( $a['latitude'] ?? 37.7749 ) ) );
		$lng    = max( -180.0, min( 180.0, (float) ( $a['longitude'] ?? -122.4194 ) ) );
		$zoom   = max( 2, min( 18, (int) ( $a['zoom'] ?? 13 ) ) );
		$height = max( 200, min( 720, (int) ( $a['height'] ?? 380 ) ) );
		$label  = sanitize_text_field( (string) ( $a['title'] ?? 'Location Map' ) );
		$delta  = max( 0.002, min( 12.0, 180.0 / pow( 2, $zoom ) ) );
		$bbox   = sprintf( '%.6f,%.6f,%.6f,%.6f', $lng - $delta, $lat - ( $delta * 0.6 ), $lng + $delta, $lat + ( $delta * 0.6 ) );
		$embed  = 'https://www.openstreetmap.org/export/embed.html?bbox=' . rawurlencode( $bbox ) . '&layer=mapnik&marker=' . rawurlencode( sprintf( '%.6f,%.6f', $lat, $lng ) );
		$link   = sprintf( 'https://www.openstreetmap.org/?mlat=%.6f&mlon=%.6f#map=%d/%.6f/%.6f', $lat, $lng, $zoom, $lat, $lng );

		return sprintf(
			'<figure class="%s"><div class="bc-osm__frame" style="height:%dpx"><iframe src="%s" title="%s" loading="lazy" referrerpolicy="no-referrer"></iframe></div><figcaption class="bc-osm__cap"><span>%s</span><a href="%s" target="_blank" rel="noopener noreferrer">%s &rarr;</a></figcaption></figure>',
			esc_attr( $this->gk_wrapper_class( 'bc-osm', $a ) ),
			$height,
			esc_url( $embed ),
			esc_attr( $label ),
			esc_html( $label ),
			esc_url( $link ),
			esc_html__( 'Open in OpenStreetMap', '${s}' )
		);
	}
`;
}

export function generateOtterProFrontendCss(): string {
  return `
/* BlockCraft Pro v2.0.0 — Otter Pro Non-Duplicate Blocks (7 Blocks) */
.bc-gk-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:44px;padding:.6rem 1.25rem;border-radius:8px;font-weight:600;font-size:.92rem;text-decoration:none;cursor:pointer;border:1px solid transparent;transition:background-color .15s ease,color .15s ease,border-color .15s ease,transform .15s ease}
.bc-gk-btn--primary{background:var(--bc-accent,#2563eb);color:#fff}
.bc-gk-btn--primary:hover{filter:brightness(.94)}
.bc-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #e2e8f0;border-radius:10px;background:#fff;max-width:100%;content-visibility:auto;contain-intrinsic-size:auto 280px}
.bc-table-wrap table{width:100%;border-collapse:collapse;font-size:.9rem}
.bc-table-wrap th,.bc-table-wrap td{padding:.75rem 1rem;border-bottom:1px solid #e2e8f0;text-align:left}
.bc-table-wrap thead{background:#f8fafc}.bc-table-wrap tbody tr:nth-child(even){background:#fcfdff}
.bc-im-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:10000;display:flex;align-items:center;justify-content:center;padding:max(1rem,env(safe-area-inset-top,0px)) max(1rem,env(safe-area-inset-right,0px)) max(1rem,env(safe-area-inset-bottom,0px)) max(1rem,env(safe-area-inset-left,0px));box-sizing:border-box}
.bc-im-backdrop[hidden]{display:none}
.bc-im-dialog{width:100%;max-height:88vh;max-height:88dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#fff;color:#0f172a;border-radius:12px;padding:1.5rem;box-shadow:0 24px 48px rgba(15,23,42,.24);box-sizing:border-box}
.bc-im-head{display:flex;align-items:center;justify-content:space-between;gap:1rem;border-bottom:1px solid #e2e8f0;padding-bottom:.75rem;margin-bottom:1rem}
.bc-im-head h3{margin:0;font-size:1.15rem;min-width:0}
.bc-im-close{background:transparent;border:1px solid #e2e8f0;border-radius:6px;min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center;font-size:20px;line-height:1;cursor:pointer;color:#0f172a;flex-shrink:0}
.bc-im-body{font-size:.95rem;line-height:1.6;color:#334155}

/* Product Review */
.bc-pr{border:1px solid #e2e8f0;border-radius:12px;padding:1.5rem;background:#fff;display:grid;gap:1.25rem;box-sizing:border-box;content-visibility:auto;contain-intrinsic-size:auto 320px}
.bc-pr__head{display:flex;flex-wrap:wrap;align-items:center;gap:1rem;justify-content:space-between}
.bc-pr__img{width:84px;height:84px;aspect-ratio:1/1;border-radius:10px;object-fit:cover;flex-shrink:0}
.bc-pr__meta{flex:1 1 180px;min-width:0}.bc-pr__meta h3{margin:0 0 .25rem;font-size:1.2rem;color:#0f172a}.bc-pr__meta p{margin:.25rem 0 0;color:#475569;font-size:.9rem}
.bc-pr__price{font-weight:700;color:var(--bc-accent,#2563eb);font-variant-numeric:tabular-nums;font-size:1rem}
.bc-pr__score{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:78px;padding:.65rem .85rem;border-radius:10px;background:#eff6ff;color:#1d4ed8;font-variant-numeric:tabular-nums}
.bc-pr__score-num{font-size:1.75rem;font-weight:700;line-height:1}.bc-pr__score-sub{font-size:.72rem;font-weight:600;margin-top:2px}
.bc-pr__crits{display:grid;gap:.65rem}
.bc-pr__crit-row{display:flex;justify-content:space-between;gap:.5rem;font-size:.86rem;font-weight:600;color:#1e293b;margin-bottom:.25rem}
.bc-pr__crit-val{font-variant-numeric:tabular-nums;color:#475569;flex-shrink:0}
.bc-pr__bar{height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden}
.bc-pr__fill{height:100%;background:var(--bc-accent,#2563eb);border-radius:999px}
.bc-pr__pc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;border-top:1px solid #e2e8f0;padding-top:1rem}
.bc-pr__pros h4,.bc-pr__cons h4{margin:0 0 .5rem;font-size:.92rem}
.bc-pr__pros h4{color:#15803d}.bc-pr__cons h4{color:#b91c1c}
.bc-pr__pros ul,.bc-pr__cons ul{list-style:none;padding:0;margin:0;display:grid;gap:.35rem;font-size:.88rem;color:#334155}
.bc-pr__pros li span{color:#16a34a;font-weight:700}.bc-pr__cons li span{color:#dc2626;font-weight:700}
.bc-pr__foot{border-top:1px solid #e2e8f0;padding-top:1rem}

/* Review & WooCommerce Comparison Tables */
.bc-rc__title{margin:0 0 .75rem;font-size:1.15rem;color:#0f172a}
.bc-rc__tag{font-size:.74rem;font-weight:600;color:var(--bc-accent,#2563eb);margin-top:2px}
.bc-rc__stars{color:#f59e0b;letter-spacing:1px}.bc-rc__num,.bc-rc__price{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.bc-rc__cta{min-height:44px;padding:.45rem .9rem;font-size:.82rem;white-space:nowrap}
.bc-wcc__head{display:flex;flex-direction:column;align-items:flex-start;gap:.4rem;color:#0f172a;text-decoration:none}
.bc-wcc__head img{width:56px;height:56px;aspect-ratio:1/1;object-fit:cover;border-radius:6px}
.bc-wcc__in{color:#15803d;font-weight:600}.bc-wcc__out{color:#b91c1c;font-weight:600}
.bc-wcc__sku{font-family:monospace;font-size:.82rem;color:#475569}

/* Stripe Checkout & WooCommerce Add to Cart */
.bc-stripe{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1.25rem;border:1px solid #e2e8f0;border-radius:12px;padding:1.5rem;background:#fff;box-sizing:border-box}
.bc-stripe__info{flex:1 1 200px;min-width:0}
.bc-stripe__info h3{margin:0 0 .25rem;font-size:1.15rem;color:#0f172a}.bc-stripe__info p{margin:0;color:#475569;font-size:.9rem}
.bc-stripe__act{display:flex;flex-wrap:wrap;align-items:center;gap:1rem}
.bc-stripe__price{display:flex;align-items:baseline;gap:.3rem;font-variant-numeric:tabular-nums}.bc-stripe__price strong{font-size:1.5rem;color:#0f172a}.bc-stripe__price span{font-size:.82rem;color:#64748b}
.bc-stripe__note{font-size:.82rem;color:#b45309;font-weight:500}
.bc-wc-atc{display:inline-flex;flex-wrap:wrap;align-items:center;gap:.75rem;max-width:100%}
.bc-wc-atc__price{font-size:1.1rem;font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums}
.bc-wc-atc__qty{width:72px;min-height:44px;padding:.35rem .5rem;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;text-align:center}

/* OpenStreetMap Leaflet Block */
.bc-osm{margin:0;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff}
.bc-osm__frame{width:100%;background:#f1f5f9}.bc-osm__frame iframe{width:100%;height:100%;border:0;display:block}
.bc-osm__cap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem .75rem;padding:.65rem 1rem;font-size:.82rem;color:#475569;border-top:1px solid #e2e8f0}
.bc-osm__cap a{color:var(--bc-accent,#2563eb);font-weight:600;text-decoration:none}

@media (max-width:767px){
  .bc-pr__pc{grid-template-columns:1fr}
}
@media (max-width:480px){
  .bc-pr,.bc-stripe,.bc-im-dialog{padding:1.1rem}
  .bc-stripe__act{width:100%}
  .bc-stripe__act .bc-gk-btn{width:100%}
}
@media (max-height:500px) and (orientation:landscape){
  .bc-im-backdrop{padding:.5rem}
  .bc-im-dialog{max-height:94dvh;padding:1rem}
}
`;
}

export function generateOtterProFrontendJs(): string {
  return `
  function initOtterProBlocks(scope) {
    var rootEl = scope && scope.querySelectorAll ? scope : document;
    // Inline Modal Dialogs (teleports to body portal on open to prevent clipping in transformed theme/builder sections)
    rootEl.querySelectorAll('[data-bc-modal]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var openBtn = root.querySelector('[data-bc-modal-open]');
      var closeBtn = root.querySelector('[data-bc-modal-close]');
      var backdrop = root.querySelector('.bc-im-backdrop');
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

    // WooCommerce Add to Cart quantity sync
    rootEl.querySelectorAll('[data-bc-wc-atc]').forEach(function (root) {
      if (root.getAttribute('data-bc-hydrated') === '1') return;
      root.setAttribute('data-bc-hydrated', '1');
      var qty = root.querySelector('.bc-wc-atc__qty');
      var link = root.querySelector('.add_to_cart_button');
      if (!qty || !link) return;
      qty.addEventListener('input', function () {
        var val = Math.max(1, Math.min(99, parseInt(qty.value, 10) || 1));
        link.setAttribute('data-quantity', String(val));
      });
    });
  }
`;
}

export function generateOtterProEditorJs(slug: string): string {
  const s = slug;
  return `
  // 8. Otter Pro Non-Duplicate Blocks (7 Blocks) with WooCommerce Editor Notice
  var hasWc = Boolean(data.hasWooCommerce);

  function wcNoticeBox(featureName) {
    if (hasWc) return null;
    return el(
      'div',
      {
        style: {
          marginTop: '8px',
          padding: '8px 10px',
          borderRadius: '6px',
          background: '#fffbeb',
          border: '1px solid #fde68a',
          color: '#92400e',
          fontSize: '12px',
        },
      },
      'WooCommerce is not active on this site. ' + featureName + ' will automatically hide on the frontend until WooCommerce is installed and activated.'
    );
  }

  // Inline Modal
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/modal')) {
    registerBlockType('${s}/modal', {
      apiVersion: 3,
      title: 'Inline Modal',
      description: 'On-click accessible ARIA dialog modal embedded inside page content.',
      category: 'blockcraft-interactive',
      icon: 'external',
      attributes: {
        buttonLabel: { type: 'string', default: 'Open Details' },
        title: { type: 'string', default: 'Modal Dialog' },
        content: { type: 'string', default: 'Add modal body content here.' },
        maxWidth: { type: 'number', default: 560 },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'Inline Modal Settings', initialOpen: true },
              el(TextControl, { label: 'Trigger Button Label', value: a.buttonLabel || '', onChange: function (v) { set({ buttonLabel: v }); } }),
              el(TextControl, { label: 'Modal Title', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextareaControl, { label: 'Modal Body Content', value: a.content || '', onChange: function (v) { set({ content: v }); } }),
              el(TextControl, { label: 'Max Width (px)', type: 'number', value: String(a.maxWidth || 560), onChange: function (v) { set({ maxWidth: parseInt(v, 10) || 560 }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'Inline Modal (BlockCraft Pro)'),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, 'Trigger: "' + (a.buttonLabel || 'Open Details') + '" → Opens "' + (a.title || 'Modal Dialog') + '"')
          )
        );
      },
      save: function () { return null; },
    });
  }

  // Product Review
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/product-review')) {
    registerBlockType('${s}/product-review', {
      apiVersion: 3,
      title: 'Product Review',
      description: 'Review card with criteria bars, Pros & Cons, Schema.org JSON-LD, and optional WooCommerce sync.',
      category: 'blockcraft-content',
      icon: 'star-filled',
      attributes: {
        title: { type: 'string', default: 'Product Review' },
        price: { type: 'string', default: '$49' },
        currency: { type: 'string', default: 'USD' },
        description: { type: 'string', default: 'Hands-on evaluation highlighting strengths and trade-offs.' },
        imageUrl: { type: 'string', default: '' },
        itemsText: { type: 'string', default: 'Build Quality|9.2\\nPerformance|9.5\\nValue|8.8' },
        prosText: { type: 'string', default: 'Fast semantic markup\\nAccessible interactions' },
        consText: { type: 'string', default: 'Requires WordPress 6.7+' },
        ctaLabel: { type: 'string', default: 'Check Price' },
        url: { type: 'string', default: '' },
        wcProductId: { type: 'number', default: 0 },
        enableSchema: { type: 'boolean', default: true },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'Product Review Settings', initialOpen: true },
              el(TextControl, { label: 'Product Name', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextControl, { label: 'Price Display', value: a.price || '', onChange: function (v) { set({ price: v }); } }),
              el(TextareaControl, { label: 'Summary', value: a.description || '', onChange: function (v) { set({ description: v }); } }),
              el(TextControl, { label: 'Image URL', value: a.imageUrl || '', onChange: function (v) { set({ imageUrl: v }); } }),
              el(TextareaControl, { label: 'Criteria Scores (Label|Score 0-10 per line)', value: a.itemsText || '', onChange: function (v) { set({ itemsText: v }); } }),
              el(TextareaControl, { label: 'Pros (one per line)', value: a.prosText || '', onChange: function (v) { set({ prosText: v }); } }),
              el(TextareaControl, { label: 'Cons (one per line)', value: a.consText || '', onChange: function (v) { set({ consText: v }); } }),
              el(TextControl, { label: 'CTA Label', value: a.ctaLabel || '', onChange: function (v) { set({ ctaLabel: v }); } }),
              el(TextControl, { label: 'CTA / Affiliate URL', value: a.url || '', onChange: function (v) { set({ url: v }); } }),
              el(TextControl, { label: 'WooCommerce Product ID (optional sync)', type: 'number', value: String(a.wcProductId || 0), onChange: function (v) { set({ wcProductId: parseInt(v, 10) || 0 }); } }),
              el(ToggleControl, { label: 'Output Schema.org Product/Review JSON-LD', checked: a.enableSchema !== false, onChange: function (v) { set({ enableSchema: v }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'Product Review: ' + (a.title || 'Untitled')),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, (a.price ? a.price + ' · ' : '') + (a.enableSchema !== false ? 'Schema JSON-LD ON' : 'Schema OFF') + (a.wcProductId ? ' · Synced with WC #' + a.wcProductId : '')),
            a.wcProductId > 0 ? wcNoticeBox('WooCommerce Product Sync') : null
          )
        );
      },
      save: function () { return null; },
    });
  }

  // Review Comparison Table
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/review-comparison')) {
    registerBlockType('${s}/review-comparison', {
      apiVersion: 3,
      title: 'Review Comparison Table',
      description: 'Side-by-side product review comparison matrix with ratings, prices, pros, and CTA links.',
      category: 'blockcraft-content',
      icon: 'editor-table',
      attributes: {
        title: { type: 'string', default: 'Product Comparison' },
        itemsText: { type: 'string', default: 'Product A|Best Overall|4.9|$49|Fast & clean|View|#\\nProduct B|Value Pick|4.5|$29|Solid basics|View|#' },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'Review Comparison Settings', initialOpen: true },
              el(TextControl, { label: 'Table Heading', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextareaControl, { label: 'Rows (Name|Badge|Rating|Price|Pros|CTA|URL)', value: a.itemsText || '', onChange: function (v) { set({ itemsText: v }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'Review Comparison Table: ' + (a.title || 'Comparison')),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, 'Edit pipe-delimited product rows in the Inspector sidebar.')
          )
        );
      },
      save: function () { return null; },
    });
  }

  // Stripe Checkout
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/stripe-checkout')) {
    registerBlockType('${s}/stripe-checkout', {
      apiVersion: 3,
      title: 'Stripe Checkout',
      description: 'Lightweight Buy Now checkout card backed by a validated Stripe Payment Link.',
      category: 'blockcraft-content',
      icon: 'cart',
      attributes: {
        title: { type: 'string', default: 'Pro License' },
        price: { type: 'string', default: '$49' },
        period: { type: 'string', default: 'one-time' },
        description: { type: 'string', default: 'Instant access via Stripe Hosted Checkout.' },
        ctaLabel: { type: 'string', default: 'Buy Now with Stripe' },
        url: { type: 'string', default: '' },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'Stripe Payment Link Settings', initialOpen: true },
              el(TextControl, { label: 'Product Title', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextControl, { label: 'Price', value: a.price || '', onChange: function (v) { set({ price: v }); } }),
              el(TextControl, { label: 'Billing Interval', value: a.period || '', onChange: function (v) { set({ period: v }); } }),
              el(TextareaControl, { label: 'Description', value: a.description || '', onChange: function (v) { set({ description: v }); } }),
              el(TextControl, { label: 'Button Label', value: a.ctaLabel || '', onChange: function (v) { set({ ctaLabel: v }); } }),
              el(TextControl, { label: 'Stripe Payment Link (https://buy.stripe.com/...)', value: a.url || '', onChange: function (v) { set({ url: v }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'Stripe Checkout: ' + (a.title || 'Pro License') + ' (' + (a.price || '$49') + ')'),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, a.url ? 'Linked to Stripe Payment Link' : 'Paste your Stripe Payment Link URL in the Inspector.')
          )
        );
      },
      save: function () { return null; },
    });
  }

  // WooCommerce Add to Cart
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/wc-add-to-cart')) {
    registerBlockType('${s}/wc-add-to-cart', {
      apiVersion: 3,
      title: 'WooCommerce Add to Cart',
      description: 'Drop-anywhere WooCommerce Add to Cart button. Auto-hides when WooCommerce is inactive.',
      category: 'blockcraft-media',
      icon: 'cart',
      attributes: {
        wcProductId: { type: 'number', default: 0 },
        buttonLabel: { type: 'string', default: '' },
        showPrice: { type: 'boolean', default: true },
        showQuantity: { type: 'boolean', default: false },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'WooCommerce Add to Cart', initialOpen: true },
              el(TextControl, { label: 'WooCommerce Product ID', type: 'number', value: String(a.wcProductId || 0), onChange: function (v) { set({ wcProductId: parseInt(v, 10) || 0 }); } }),
              el(TextControl, { label: 'Custom Button Label (optional)', value: a.buttonLabel || '', onChange: function (v) { set({ buttonLabel: v }); } }),
              el(ToggleControl, { label: 'Show Live Price', checked: a.showPrice !== false, onChange: function (v) { set({ showPrice: v }); } }),
              el(ToggleControl, { label: 'Show Quantity Selector', checked: Boolean(a.showQuantity), onChange: function (v) { set({ showQuantity: v }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'WooCommerce Add to Cart'),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, a.wcProductId ? 'Product ID #' + a.wcProductId : 'Enter a WooCommerce Product ID in the Inspector.'),
            wcNoticeBox('This Add to Cart button')
          )
        );
      },
      save: function () { return null; },
    });
  }

  // WooCommerce Comparison Table
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/wc-comparison')) {
    registerBlockType('${s}/wc-comparison', {
      apiVersion: 3,
      title: 'WooCommerce Comparison Table',
      description: 'Side-by-side live WooCommerce product comparison table. Auto-hides when WooCommerce is inactive.',
      category: 'blockcraft-media',
      icon: 'columns',
      attributes: {
        productIds: { type: 'string', default: '' },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'WooCommerce Comparison Settings', initialOpen: true },
              el(TextControl, { label: 'Product IDs (comma-separated, up to 6)', value: a.productIds || '', onChange: function (v) { set({ productIds: v }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'WooCommerce Comparison Table'),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, a.productIds ? 'Comparing Product IDs: ' + a.productIds : 'Enter comma-separated WooCommerce Product IDs in the Inspector.'),
            wcNoticeBox('This WooCommerce Comparison Table')
          )
        );
      },
      save: function () { return null; },
    });
  }

  // OpenStreetMap (Leaflet)
  if (!wp.blocks.getBlockType || !wp.blocks.getBlockType('${s}/leaflet-map')) {
    registerBlockType('${s}/leaflet-map', {
      apiVersion: 3,
      title: 'OpenStreetMap (Leaflet)',
      description: 'Privacy-friendly OpenStreetMap embed with coordinates, zoom, and zero Google API keys.',
      category: 'blockcraft-media',
      icon: 'location-alt',
      attributes: {
        title: { type: 'string', default: 'Headquarters' },
        latitude: { type: 'number', default: 37.7749 },
        longitude: { type: 'number', default: -122.4194 },
        zoom: { type: 'number', default: 13 },
        height: { type: 'number', default: 380 },
        globalStyle: { type: 'string', default: '' },
      },
      edit: function (props) {
        var a = props.attributes;
        var set = props.setAttributes;
        return el(wp.element.Fragment, null,
          el(InspectorControls, null,
            el(PanelBody, { title: 'OpenStreetMap Settings', initialOpen: true },
              el(TextControl, { label: 'Location Title', value: a.title || '', onChange: function (v) { set({ title: v }); } }),
              el(TextControl, { label: 'Latitude', type: 'number', value: String(a.latitude !== undefined ? a.latitude : 37.7749), onChange: function (v) { set({ latitude: parseFloat(v) || 0 }); } }),
              el(TextControl, { label: 'Longitude', type: 'number', value: String(a.longitude !== undefined ? a.longitude : -122.4194), onChange: function (v) { set({ longitude: parseFloat(v) || 0 }); } }),
              el(TextControl, { label: 'Zoom (2-18)', type: 'number', value: String(a.zoom || 13), onChange: function (v) { set({ zoom: parseInt(v, 10) || 13 }); } }),
              el(TextControl, { label: 'Height (px)', type: 'number', value: String(a.height || 380), onChange: function (v) { set({ height: parseInt(v, 10) || 380 }); } })
            )
          ),
          el('div', useBlockProps({ style: { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px 16px', background: '#fff' } }),
            el('div', { style: { fontWeight: 600, fontSize: '13px', color: '#0f172a' } }, 'OpenStreetMap: ' + (a.title || 'Location')),
            el('div', { style: { fontSize: '12px', color: '#64748b', marginTop: '4px' } }, 'Coords: ' + (a.latitude || 37.7749) + ', ' + (a.longitude || -122.4194) + ' · Zoom ' + (a.zoom || 13) + ' (No API key required)')
          )
        );
      },
      save: function () { return null; },
    });
  }
`;
}
