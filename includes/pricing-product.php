<?php
/**
 * Pricing Table plans that follow a WooCommerce product: the plan's name,
 * price (with the regular price struck through while the product is on
 * sale), button and out-of-stock state come from the product.
 *
 * The page is built with the current values; for visitors the browser then
 * asks the proofblocks/v1/wc-product endpoint for them again and swaps what
 * changed since, so a page served from a full-page cache doesn't show last
 * week's price. Nothing here writes to WooCommerce.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * A price as plain text in the store's format, e.g. "$19.00".
 *
 * @param float|string $amount
 * @return string
 */
function prfbl_wc_price_text( $amount ) {
	$text = html_entity_decode( wp_strip_all_tags( wc_price( $amount ) ), ENT_QUOTES, 'UTF-8' );
	return trim( str_replace( "\xC2\xA0", ' ', $text ) );
}

/**
 * What a plan bound to a product shows, or null when there is no public
 * product to take it from.
 *
 * Unlike a banner, a plan may use a product hidden from the catalog: plans
 * are often sold only through the page they're on, and the product page
 * itself is public either way.
 *
 * @param int $product_id
 * @param int $variation_id One of the product's variations, or 0.
 * @return array|null {
 *     @type string   $version     Changes when the product's own data does.
 *     @type int      $productId
 *     @type int      $variationId
 *     @type string   $name
 *     @type string   $prefix      "From" when the price is the lowest of several, else ''.
 *     @type string   $price       As shown now, tax included or not as the shop shows it. '' when the product has none.
 *     @type string   $regular     Regular price while on sale, else ''.
 *     @type int|null $saleEnd     UTC timestamp the sale ends, if it has an end.
 *     @type string   $period      Billing period such as "/ month"; '' unless a plugin fills it in.
 *     @type string   $note        Line under the price; '' unless a plugin fills it in.
 *     @type bool     $available   In stock.
 *     @type string   $buttonText  The product's own button text.
 *     @type array    $urls        cart, checkout, product: where the button leads for each action.
 * }
 */
function prfbl_wc_plan( $product_id, $variation_id = 0 ) {
	$parent = prfbl_wc_public_product( (int) $product_id );
	if ( ! $parent || post_password_required( $parent->get_id() ) ) {
		return null;
	}

	$product = $parent;
	$name    = $parent->get_name();
	if ( $variation_id ) {
		$product = wc_get_product( $variation_id );
		if ( ! $product instanceof WC_Product_Variation || 'publish' !== $product->get_status() || (int) $product->get_parent_id() !== $parent->get_id() ) {
			return null;
		}
		$label = wp_strip_all_tags( wc_get_formatted_variation( $product, true, false ) );
		$name  = '' !== $label ? $label : $name;
	}

	$prefix   = '';
	$price    = '';
	$regular  = '';
	$sale_end = null;
	if ( $product instanceof WC_Product_Variable ) {
		$prices = $product->get_variation_prices( true );
		$now    = array_filter( $prices['price'], 'is_numeric' );
		if ( $now ) {
			$min   = min( $now );
			$price = prfbl_wc_price_text( $min );
			if ( $min < max( $now ) ) {
				/* translators: shown small before the lowest price of a product with several variations: "From $10". */
				$prefix = __( 'From', 'proofblocks' );
			} else {
				$was   = array_unique( array_map( 'floatval', $prices['regular_price'] ) );
				// Only when every variation has the same regular price is there one honest "was".
				if ( 1 === count( $was ) && reset( $was ) > (float) $min ) {
					$regular = prfbl_wc_price_text( reset( $was ) );
				}
			}
		}
	} elseif ( '' !== (string) $product->get_price() ) {
		$price = prfbl_wc_price_text( wc_get_price_to_display( $product ) );
		if ( $product->is_on_sale() && '' !== (string) $product->get_regular_price() ) {
			$regular  = prfbl_wc_price_text( wc_get_price_to_display( $product, array( 'price' => $product->get_regular_price() ) ) );
			$sale_end = prfbl_wc_single_sale_end( $product );
			$regular  = $regular === $price ? '' : $regular;
		}
	}

	$plan = array(
		'productId'   => $parent->get_id(),
		'variationId' => (int) $variation_id,
		'name'        => wp_strip_all_tags( $name ),
		'prefix'      => $prefix,
		'price'       => $price,
		'regular'     => $regular,
		'saleEnd'     => $sale_end,
		'period'      => '',
		'note'        => '',
		'available'   => $product->is_in_stock(),
		'buttonText'  => wp_strip_all_tags( $product->add_to_cart_text() ),
		'urls'        => prfbl_wc_plan_urls( $product, $parent ),
		// The product's stored data, without anything that depends on who is
		// looking (their role, currency, tax location or language). Hashed
		// into the version below, so the browser only swaps what it was given
		// when the product itself changed.
		'state'       => array(
			$parent->get_name( 'edit' ),
			$parent->get_type(),
			$product->get_id(),
			get_post_meta( $product->get_id(), '_price' ),
			$product->get_regular_price( 'edit' ),
			$product->get_sale_price( 'edit' ),
			$product->get_date_on_sale_to( 'edit' ) ? $product->get_date_on_sale_to( 'edit' )->getTimestamp() : 0,
			$product instanceof WC_Product_Variable ? null : $product->is_on_sale( 'edit' ),
			$product->get_stock_status( 'edit' ),
			get_option( 'woocommerce_currency' ),
			get_option( 'woocommerce_tax_display_shop' ),
		),
	);

	/**
	 * What a plan bound to a product shows.
	 *
	 * @param array      $plan    See prfbl_wc_plan(). Data of your own that decides what
	 *                            you change goes into `state`, so cached pages notice when it changes.
	 * @param WC_Product $product The product, or the variation when the plan uses one.
	 */
	$plan = array_merge( $plan, (array) apply_filters( 'proofblocks_wc_plan', $plan, $product ) );

	$plan['version'] = substr( md5( (string) wp_json_encode( $plan['state'] ) ), 0, 12 );
	unset( $plan['state'] );

	return $plan;
}

/**
 * Where a plan's button leads for each action. Only a product that can go
 * straight into the cart gets cart and checkout links; one that needs a
 * choice first (options, a bundle, an outside shop) leads to where that
 * choice is made.
 *
 * @param WC_Product $product Product or variation.
 * @param WC_Product $parent
 * @return array{cart:string,checkout:string,product:string}
 */
function prfbl_wc_plan_urls( $product, $parent ) {
	$page = $product->get_permalink();
	$own  = $product->add_to_cart_url();
	$args = array();

	if ( $product->is_type( 'external' ) ) {
		$page = $own ? $own : $page;
	} elseif ( $product->is_purchasable() && ! $product instanceof WC_Product_Variable && ! $product->is_type( 'grouped' ) ) {
		// The product's own add-to-cart link says whether it can be added by
		// link at all: plugins that need a choice first replace it.
		wp_parse_str( (string) wp_parse_url( $own, PHP_URL_QUERY ), $args );
		if ( empty( $args['add-to-cart'] ) ) {
			$args = array();
		} elseif ( $product instanceof WC_Product_Variation ) {
			$attributes = $product->get_variation_attributes();
			// "Any size": the visitor still has to pick one.
			$args = in_array( '', $attributes, true ) ? array() : array_merge(
				array(
					'add-to-cart'  => $parent->get_id(),
					'variation_id' => $product->get_id(),
				),
				$attributes
			);
		} else {
			$args = array( 'add-to-cart' => $product->get_id() );
		}
	}

	$urls = array(
		'cart'     => $page,
		'checkout' => $page,
		'product'  => $page,
	);
	if ( $args ) {
		$args             = array_map( 'rawurlencode', $args );
		$urls['cart']     = add_query_arg( $args + array( 'prfbl_to' => 'cart' ), wc_get_cart_url() );
		$urls['checkout'] = add_query_arg( $args + array( 'prfbl_to' => 'checkout' ), wc_get_checkout_url() );
	}
	return array_map( 'esc_url_raw', $urls );
}

/**
 * After a plan's button put the product in the cart, go to the clean cart
 * or checkout address, so reloading that page doesn't add it again.
 *
 * @param string|false $url Redirect another plugin already chose.
 * @return string|false
 */
function prfbl_wc_plan_redirect( $url ) {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- WooCommerce's add-to-cart links carry no nonce; this only picks one of two fixed store pages.
	$to = isset( $_GET['prfbl_to'] ) ? sanitize_key( wp_unslash( $_GET['prfbl_to'] ) ) : '';
	if ( $url || ! $to ) {
		return $url;
	}
	return 'checkout' === $to ? wc_get_checkout_url() : wc_get_cart_url();
}
add_filter( 'woocommerce_add_to_cart_redirect', 'prfbl_wc_plan_redirect' );

/**
 * The product and variation a plan column follows, or null for a plan
 * that's typed in by hand.
 *
 * @param array $attributes Column attributes.
 * @return array{product:int,variation:int}|null
 */
function prfbl_pricing_column_product( $attributes ) {
	if ( ! isset( $attributes['priceSource'] ) || 'product' !== $attributes['priceSource'] || empty( $attributes['productId'] ) ) {
		return null;
	}

	/**
	 * Which product, and which of its variations, a plan column follows.
	 *
	 * @param array $source     product (ID) and variation (ID, 0 for the product as a whole).
	 * @param array $attributes Column attributes.
	 */
	$source = (array) apply_filters(
		'proofblocks_pricing_column_product',
		array(
			'product'   => absint( $attributes['productId'] ),
			'variation' => 0,
		),
		$attributes
	);

	return array(
		'product'   => isset( $source['product'] ) ? absint( $source['product'] ) : 0,
		'variation' => isset( $source['variation'] ) ? absint( $source['variation'] ) : 0,
	);
}

/**
 * @param array $attributes
 * @return string[] Subset of name, price, cta.
 */
function prfbl_pricing_column_parts( $attributes ) {
	$parts = isset( $attributes['productParts'] ) && is_array( $attributes['productParts'] ) ? $attributes['productParts'] : array( 'name', 'price', 'cta' );
	return array_values( array_intersect( array( 'name', 'price', 'cta' ), $parts ) );
}

/**
 * The endpoint a cached page asks for a plan's current values, or '' when
 * the page can't come from a shared cache: a logged-in customer may see
 * prices of their own, which the public endpoint doesn't know.
 *
 * @param int $product_id
 * @param int $variation_id
 * @return string
 */
function prfbl_wc_plan_live_url( $product_id, $variation_id ) {
	if ( is_user_logged_in() ) {
		return '';
	}
	return add_query_arg(
		array(
			'variation' => (int) $variation_id,
			'locale'    => determine_locale(),
		),
		rest_url( 'proofblocks/v1/wc-product/' . (int) $product_id )
	);
}

/**
 * render_callback for proofblocks/pricing-column. A plan typed by hand is
 * returned exactly as saved.
 *
 * @param array  $attributes
 * @param string $content Static markup from save.js.
 * @return string
 */
function prfbl_render_pricing_column( $attributes, $content ) {
	$source = prfbl_pricing_column_product( $attributes );
	if ( ! $source ) {
		return $content;
	}

	$plan = prfbl_wc_active() ? prfbl_wc_plan( $source['product'], $source['variation'] ) : null;
	$hide = ! isset( $attributes['productFallback'] ) || 'manual' !== $attributes['productFallback'];
	if ( ! $plan ) {
		return $hide ? '' : $content;
	}

	$parts  = prfbl_pricing_column_parts( $attributes );
	$action = prfbl_validate_enum( isset( $attributes['productAction'] ) ? $attributes['productAction'] : 'cart', array( 'cart', 'checkout', 'product' ), 'cart' );

	if ( in_array( 'name', $parts, true ) ) {
		$content = prfbl_banner_replace_first( '#<h3 class="proofblocks-column__name">.*?</h3>#s', '<h3 class="proofblocks-column__name">' . esc_html( $plan['name'] ) . '</h3>', $content );
	}
	if ( in_array( 'price', $parts, true ) ) {
		$content = prfbl_pricing_column_price( $content, $plan );
	}
	if ( in_array( 'cta', $parts, true ) ) {
		$content = prfbl_pricing_column_cta( $content, $plan, $attributes, $action );
	}

	$tags = new WP_HTML_Tag_Processor( $content );
	if ( $tags->next_tag( 'div' ) ) {
		$tags->set_attribute( 'data-pb-plan', (string) wp_json_encode( $plan ) );
		$tags->set_attribute( 'data-pb-plan-parts', implode( ',', $parts ) );
		$tags->set_attribute( 'data-pb-plan-action', $action );
		$live = prfbl_wc_plan_live_url( $source['product'], $source['variation'] );
		if ( $live ) {
			$tags->set_attribute( 'data-pb-plan-url', esc_url_raw( $live ) );
		}
		if ( $hide ) {
			$tags->set_attribute( 'data-pb-plan-hide', '1' );
		}
		$content = $tags->get_updated_html();
	}

	return $content;
}

/**
 * The price row for a product's price. The struck-through price, its
 * labels for screen readers and the note are always in the markup, hidden
 * when not needed, so the browser can show them when a sale starts.
 *
 * @param string $content
 * @param array  $plan
 * @return string
 */
function prfbl_pricing_column_price( $content, $plan ) {
	$price_atts = '';
	if ( preg_match( '#<span class="proofblocks-column__price"([^>]*)>#', $content, $m ) ) {
		$price_atts = $m[1];
	}
	$period = '';
	if ( preg_match( '#<span class="proofblocks-column__period">(.*?)</span>#s', $content, $m ) ) {
		$period = $m[1];
	}
	$auto   = '' === trim( $period );
	$hidden = '' === $plan['regular'] ? ' hidden' : '';

	$row = sprintf(
		'<div class="proofblocks-column__price-row">' .
			'<del class="proofblocks-column__price-was"%1$s><span class="proofblocks-sr">%2$s </span><span class="proofblocks-column__price-was-value">%3$s</span></del>' .
			'<span class="proofblocks-sr proofblocks-column__sale-label"%1$s>%4$s </span>' .
			'<span class="proofblocks-column__price-prefix"%11$s>%12$s</span>' .
			'<span class="proofblocks-column__price"%5$s><span>%6$s</span></span>' .
			'<span class="proofblocks-column__period"%7$s>%8$s</span>' .
		'</div>' .
		'<p class="proofblocks-column__plan-note"%9$s>%10$s</p>',
		$hidden,
		esc_html__( 'Regular price:', 'proofblocks' ),
		esc_html( $plan['regular'] ),
		esc_html__( 'Sale price:', 'proofblocks' ),
		$price_atts,
		esc_html( $plan['price'] ),
		$auto ? ' data-pb-auto="1"' : '',
		$auto ? esc_html( $plan['period'] ) : $period,
		'' === $plan['note'] ? ' hidden' : '',
		esc_html( $plan['note'] ),
		'' === $plan['prefix'] ? ' hidden' : '',
		esc_html( $plan['prefix'] )
	);

	return prfbl_banner_replace_first( '#<div class="proofblocks-column__price-row">.*?</div>#s', $row, $content );
}

/**
 * The plan's button: a link that buys the product, and the text shown
 * instead while it's out of stock.
 *
 * @param string $content
 * @param array  $plan
 * @param array  $attributes
 * @param string $action     cart | checkout | product.
 * @return string
 */
function prfbl_pricing_column_cta( $content, $plan, $attributes, $action ) {
	$own      = isset( $attributes['ctaText'] ) ? trim( wp_strip_all_tags( (string) $attributes['ctaText'] ) ) : '';
	$sold_out = isset( $attributes['soldOutText'] ) ? trim( wp_strip_all_tags( (string) $attributes['soldOutText'] ) ) : '';
	$text     = '' !== $own ? html_entity_decode( $own, ENT_QUOTES, 'UTF-8' ) : $plan['buttonText'];

	$cta = sprintf(
		'<a class="proofblocks-column__cta" href="%1$s" rel="nofollow%2$s"%3$s aria-label="%4$s"%5$s%6$s>%7$s</a>' .
		'<span class="proofblocks-column__cta is-sold-out"%8$s>%9$s</span>',
		esc_url( $plan['urls'][ $action ] ),
		empty( $attributes['ctaNewTab'] ) ? '' : ' noopener noreferrer',
		empty( $attributes['ctaNewTab'] ) ? '' : ' target="_blank"',
		// Several plans on a page all say "Add to cart"; the name tells them apart.
		esc_attr( $text . ': ' . $plan['name'] ),
		'' === $own ? ' data-pb-auto="1"' : '',
		$plan['available'] ? '' : ' hidden',
		esc_html( $text ),
		$plan['available'] ? ' hidden' : '',
		esc_html( '' !== $sold_out ? $sold_out : __( 'Out of stock', 'proofblocks' ) )
	);

	$found   = 0;
	$content = prfbl_banner_replace_first( '#<a class="proofblocks-column__cta"[^>]*>.*?</a>#s', $cta, $content, $found );
	if ( ! $found ) {
		$content = prfbl_banner_replace_first( '#</div>\s*$#', $cta . '</div>', $content );
	}
	return $content;
}
