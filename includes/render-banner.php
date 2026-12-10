<?php
/**
 * render_callback for proofblocks/banner.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * @param array         $attributes Block attributes.
 * @param string        $content    Static content from save.js (used as the base body).
 * @param WP_Block|null $block      Block instance, for the "current product" context.
 * @return string
 */
function prfbl_render_banner( $attributes, $content, $block = null ) {
	$product_fields = null;
	if ( isset( $attributes['contentSource'] ) && 'product' === $attributes['contentSource'] ) {
		$product_fields = prfbl_banner_resolve_product( $attributes, $block );
		if ( null === $product_fields && isset( $attributes['productFallback'] ) && 'hide' === $attributes['productFallback'] ) {
			return '';
		}
	}

	do_action( 'proofblocks_before_render_block', 'proofblocks/banner', $attributes );

	$requested_token = isset( $attributes['token'] ) ? sanitize_key( $attributes['token'] ) : 'classic-blue';
	$token           = PRFBL_Design_Tokens::resolve_active_slug( $requested_token, 'proofblocks/banner', $attributes );

	PRFBL_Design_Tokens::maybe_inline_custom_css( $token, 'proofblocks-banner-style' );

	$layout        = isset( $attributes['layout'] ) ? sanitize_key( $attributes['layout'] ) : 'img-left';
	$known_layouts = array_merge(
		array( 'img-left', 'img-right', 'img-top' ),
		array_keys( apply_filters( 'proofblocks_banner_layouts', array() ) )
	);
	if ( ! in_array( $layout, $known_layouts, true ) ) {
		$layout = 'img-left';
	}

	$text_align = prfbl_validate_enum( isset( $attributes['textAlign'] ) ? $attributes['textAlign'] : 'left', array( 'left', 'center' ), 'left' );
	$shape      = prfbl_validate_enum( isset( $attributes['shape'] ) ? $attributes['shape'] : 'rounded', array( 'sharp', 'rounded', 'pill' ), 'rounded' );
	$animation  = prfbl_validate_enum( isset( $attributes['animation'] ) ? $attributes['animation'] : 'none', array( 'none', 'fade', 'slide' ), 'none' );
	$font       = prfbl_validate_enum( isset( $attributes['font'] ) ? $attributes['font'] : '', array( 'sans', 'serif', 'mono', 'condensed' ), '' );
	$text_style = prfbl_validate_enum( isset( $attributes['textStyle'] ) ? $attributes['textStyle'] : 'normal', array( 'normal', 'bold', 'uppercase', 'italic' ), 'normal' );

	// 'left'/'rounded'/'none' are this block's pre-existing defaults and stay
	// class-less, matching save.js - see src/shared/_design-tokens.scss header.
	$classes = array( 'wp-block-proofblocks-banner', 'proofblocks-token-' . $token, 'proofblocks-banner--' . $layout );
	if ( 'center' === $text_align ) {
		$classes[] = 'proofblocks-align-center';
	}
	if ( 'rounded' !== $shape ) {
		$classes[] = 'proofblocks-shape-' . $shape;
	}
	if ( 'none' !== $animation ) {
		$classes[] = 'proofblocks-anim-' . $animation;
	}
	if ( $font ) {
		$classes[] = 'proofblocks-font-' . $font;
	}
	if ( 'normal' !== $text_style ) {
		$classes[] = 'proofblocks-textstyle-' . $text_style;
	}

	// Hand-built wrapper (not get_block_wrapper_attributes()), so the
	// supports.align class has to be added here or Wide/Full set in the
	// editor is silently ignored on the frontend.
	$align = prfbl_validate_enum( isset( $attributes['align'] ) ? $attributes['align'] : '', array( 'wide', 'full' ), '' );
	if ( $align ) {
		$classes[] = 'align' . $align;
	}

	$wrapper_attributes = array(
		'class' => implode( ' ', $classes ),
	);
	if ( 'none' !== $animation ) {
		$wrapper_attributes['data-pb-animation'] = $animation;
	}
	$wrapper_attributes = apply_filters( 'proofblocks_banner_container_attributes', $wrapper_attributes, $attributes );

	$attr_string = '';
	foreach ( $wrapper_attributes as $name => $value ) {
		$attr_string .= sprintf( ' %s="%s"', esc_attr( $name ), esc_attr( $value ) );
	}

	// Re-wrap: strip save.js's own outer <div ...> and replace with the
	// fully resolved attribute set (token may differ due to site-wide sync,
	// layout may be a Pro-only value save.js didn't know about). Leading \s*
	// matters: core's serialize_block() puts a newline between the block
	// comment and the content, so $content actually starts "\n<div...", not
	// "<div..." - without it this match silently fails and the old <div>
	// ends up double-wrapped inside the new one instead of replaced.
	$inner = preg_replace( '/^\s*<div[^>]*>/', '', $content, 1 );
	$inner = preg_replace( '/<\/div>\s*$/', '', $inner, 1 );

	if ( $product_fields ) {
		$inner = prfbl_banner_apply_product_fields( $inner, $product_fields, $attributes );
	}

	$inner = apply_filters( 'proofblocks_banner_render_body', $inner, $attributes );
	$inner = wp_kses( $inner, prfbl_block_body_allowed_html() );

	do_action( 'proofblocks_after_render_block', 'proofblocks/banner', $attributes );

	return sprintf( '<div%s>%s</div>', $attr_string, $inner );
}

/**
 * Product content for a Banner set to take it from a product, or null
 * when there is none (WooCommerce off, product gone, unpublished or
 * hidden), in which case the banner shows its own content or hides.
 *
 * @param array         $attributes
 * @param WP_Block|null $block
 * @return array|null See prfbl_wc_banner_fields().
 */
function prfbl_banner_resolve_product( $attributes, $block ) {
	if ( ! function_exists( 'prfbl_wc_banner_fields' ) || ! prfbl_wc_active() ) {
		return null;
	}
	$product_id = isset( $attributes['productId'] ) ? absint( $attributes['productId'] ) : 0;
	if ( ! $product_id ) {
		$product_id = prfbl_wc_current_product_id( $block );
	}
	return $product_id ? prfbl_wc_banner_fields( $product_id, $attributes ) : null;
}

/**
 * Which parts of the banner come from the product.
 *
 * @param array $attributes
 * @return string[] Subset of heading, text, image, cta.
 */
function prfbl_banner_product_parts( $attributes ) {
	$parts = isset( $attributes['productFields'] ) && is_array( $attributes['productFields'] )
		? $attributes['productFields']
		: array( 'heading', 'text', 'image', 'cta' );
	return array_values( array_intersect( array( 'heading', 'text', 'image', 'cta' ), $parts ) );
}

/**
 * Swaps the parts of save.js's markup that come from the product for the
 * product's content. save.js always writes the same elements with the same
 * classes, so each part is found by its opening tag; everything else (Pro's
 * countdown, second button, video) stays as it was. A part the banner has
 * no element for yet (no image chosen, no button text typed) is added.
 *
 * @param string $inner      Banner body markup.
 * @param array  $fields     From prfbl_wc_banner_fields().
 * @param array  $attributes
 * @return string
 */
function prfbl_banner_apply_product_fields( $inner, $fields, $attributes ) {
	$parts = prfbl_banner_product_parts( $attributes );

	if ( in_array( 'heading', $parts, true ) && '' !== $fields['heading'] ) {
		$inner = prfbl_banner_replace_first( '#<h2 class="proofblocks-banner__heading">.*?</h2>#s', '<h2 class="proofblocks-banner__heading">' . esc_html( $fields['heading'] ) . '</h2>', $inner );
	}

	if ( in_array( 'text', $parts, true ) && '' !== $fields['text'] ) {
		$inner = prfbl_banner_replace_first( '#<p class="proofblocks-banner__text">.*?</p>#s', '<p class="proofblocks-banner__text">' . esc_html( $fields['text'] ) . '</p>', $inner );
	}

	if ( in_array( 'image', $parts, true ) && $fields['image_id'] ) {
		$image = wp_get_attachment_image( $fields['image_id'], 'large' );
		if ( $image ) {
			$inner = prfbl_banner_replace_first( '#<div class="proofblocks-banner__media">.*?</div>#s', '<div class="proofblocks-banner__media">' . $image . '</div>', $inner );
		}
	}

	if ( in_array( 'cta', $parts, true ) && $fields['cta_url'] ) {
		$own_text = isset( $attributes['ctaText'] ) ? wp_strip_all_tags( (string) $attributes['ctaText'] ) : '';
		$new_tab  = ! empty( $attributes['ctaNewTab'] );
		$link     = sprintf(
			'<a class="proofblocks-banner__cta" href="%1$s"%2$s>%3$s</a>',
			esc_url( $fields['cta_url'] ),
			$new_tab ? ' target="_blank" rel="noopener noreferrer"' : '',
			esc_html( '' !== $own_text ? $own_text : $fields['cta_text'] )
		);
		$found = 0;
		$inner = prfbl_banner_replace_first( '#<a class="proofblocks-banner__cta"[^>]*>.*?</a>#s', $link, $inner, $found );
		if ( ! $found ) {
			$inner = prfbl_banner_replace_first( '#<div class="proofblocks-banner__ctas">#', '<div class="proofblocks-banner__ctas">' . $link, $inner );
		}
	}

	return $inner;
}

/**
 * Replaces the first match of $pattern with $html, taken literally (no
 * backreferences, so a "$" in a product name stays a "$").
 *
 * @param string $pattern
 * @param string $html
 * @param string $subject
 * @param int    $count   Set to the number of replacements made (0 or 1).
 * @return string
 */
function prfbl_banner_replace_first( $pattern, $html, $subject, &$count = 0 ) {
	$result = preg_replace_callback(
		$pattern,
		function () use ( $html ) {
			return $html;
		},
		$subject,
		1,
		$count
	);
	return null === $result ? $subject : $result;
}
