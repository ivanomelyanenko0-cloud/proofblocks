import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { applyFilters } from '@wordpress/hooks';
import { CheckboxControl, Notice, PanelBody, SelectControl, TextControl } from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { ProductPicker, useProduct } from '../../../shared/product-picker';

/**
 * "Product" panel of a plan column: the plan's name, price and button
 * follow a WooCommerce product. The preview comes from the endpoint the
 * published page uses, so the editor shows what visitors get.
 */

const PARTS = [
	{ key: 'name', label: __( 'Plan name', 'proofblocks' ) },
	{ key: 'price', label: __( 'Price, and the sale price while it\'s on sale', 'proofblocks' ) },
	{ key: 'cta', label: __( 'Button that buys it, and "Out of stock"', 'proofblocks' ) },
];

/**
 * The plan a column shows, or null while it's typed by hand.
 *
 * @param {Object} attributes Column attributes.
 */
export function usePlan( attributes ) {
	const isProduct = 'product' === attributes.priceSource;
	const productId = isProduct ? attributes.productId : 0;
	// Lets an extension point the preview at one of the product's variations.
	const variationId = productId ? applyFilters( 'proofblocks.pricingColumn.variationId', 0, attributes ) : 0;
	const [ state, setState ] = useState( { loading: false, plan: null } );

	useEffect( () => {
		if ( ! productId ) {
			setState( { loading: false, plan: null } );
			return;
		}
		let cancelled = false;
		setState( { loading: true, plan: null } );
		apiFetch( { path: `/proofblocks/v1/wc-product/${ productId }?variation=${ variationId }` } )
			.then( ( data ) => ! cancelled && setState( { loading: false, plan: data.plan || null } ) )
			.catch( () => ! cancelled && setState( { loading: false, plan: null } ) );
		return () => {
			cancelled = true;
		};
	}, [ productId, variationId ] );

	return state;
}

export default function PlanProductPanel( { attributes, setAttributes, preview } ) {
	const { priceSource, productId, productParts, productAction, productFallback, soldOutText } = attributes;
	const isProduct = 'product' === priceSource;
	const product = useProduct( isProduct ? productId : 0 );
	const parts = Array.isArray( productParts ) ? productParts : [];
	const woo = window.proofblocksWoo || {};

	// Nothing to offer without WooCommerce, but keep the settings of a plan that already uses a product reachable.
	if ( ! woo.active && ! isProduct ) {
		return null;
	}

	const togglePart = ( key, checked ) => setAttributes( {
		productParts: PARTS.map( ( part ) => part.key ).filter( ( part ) => ( part === key ? checked : parts.includes( part ) ) ),
	} );

	let status = null;
	if ( ! woo.active ) {
		status = __( 'WooCommerce is not active, so visitors get the fallback below.', 'proofblocks' );
	} else if ( ! productId ) {
		status = __( 'Pick a product. Until then the plan shows what you type.', 'proofblocks' );
	} else if ( ! preview.loading && ! preview.plan ) {
		status = __( 'This product isn\'t public (draft, private or password-protected), so visitors get the fallback below.', 'proofblocks' );
	}

	return (
		<PanelBody title={ __( 'WooCommerce product', 'proofblocks' ) } initialOpen={ isProduct }>
			<SelectControl
				label={ __( 'Take the plan from', 'proofblocks' ) }
				value={ priceSource }
				options={ [
					{ value: 'manual', label: __( 'What I type here', 'proofblocks' ) },
					{ value: 'product', label: __( 'A WooCommerce product', 'proofblocks' ) },
				] }
				onChange={ ( value ) => setAttributes( { priceSource: value } ) }
			/>
			{ isProduct && (
				<>
					<ProductPicker
						productId={ productId }
						product={ product }
						onChange={ ( value ) => setAttributes( { productId: value } ) }
						help={ __( 'Price, sale and stock follow the product, also on cached pages. A product with several prices shows "From" the lowest one and its button opens the product page.', 'proofblocks' ) }
					/>
					{ status && (
						<Notice status="warning" isDismissible={ false }>
							{ status }
						</Notice>
					) }
					<p>{ __( 'From the product', 'proofblocks' ) }</p>
					{ PARTS.map( ( part ) => (
						<CheckboxControl
							key={ part.key }
							label={ part.label }
							checked={ parts.includes( part.key ) }
							onChange={ ( checked ) => togglePart( part.key, checked ) }
						/>
					) ) }
					{ parts.includes( 'cta' ) && (
						<>
							<SelectControl
								label={ __( 'The button', 'proofblocks' ) }
								value={ productAction }
								options={ [
									{ value: 'cart', label: __( 'Adds to cart and opens the cart', 'proofblocks' ) },
									{ value: 'checkout', label: __( 'Adds to cart and opens the checkout', 'proofblocks' ) },
									{ value: 'product', label: __( 'Opens the product page', 'proofblocks' ) },
								] }
								onChange={ ( value ) => setAttributes( { productAction: value } ) }
							/>
							<TextControl
								label={ __( 'Text when it\'s out of stock', 'proofblocks' ) }
								value={ soldOutText }
								placeholder={ __( 'Out of stock', 'proofblocks' ) }
								onChange={ ( value ) => setAttributes( { soldOutText: value } ) }
							/>
						</>
					) }
					<SelectControl
						label={ __( 'When there is no product', 'proofblocks' ) }
						help={ __( 'For example WooCommerce is off, or the product was deleted or unpublished.', 'proofblocks' ) }
						value={ productFallback }
						options={ [
							{ value: 'hide', label: __( 'Hide the plan', 'proofblocks' ) },
							{ value: 'manual', label: __( 'Show what I typed', 'proofblocks' ) },
						] }
						onChange={ ( value ) => setAttributes( { productFallback: value } ) }
					/>
				</>
			) }
		</PanelBody>
	);
}
