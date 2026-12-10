import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { CheckboxControl, Notice, SelectControl, PanelBody } from '@wordpress/components';
import apiFetch from '@wordpress/api-fetch';
import { ProductPicker, useProduct } from '../../shared/product-picker';

/**
 * "Content source" panel of the Banner: take the heading, text, image and
 * button link from a WooCommerce product instead of typing them. The
 * preview comes from the same ProofBlocks endpoint the frontend content
 * is built from, so IntelliDesc's copy (when it supplies some) shows here
 * too.
 */

const PARTS = [
	{ key: 'heading', label: __( 'Heading: product name', 'proofblocks' ) },
	{ key: 'text', label: __( 'Text: short description', 'proofblocks' ) },
	{ key: 'image', label: __( 'Image: main product image', 'proofblocks' ) },
	{ key: 'cta', label: __( 'Button: links to the product', 'proofblocks' ) },
];

/**
 * Banner content of a product, or null.
 *
 * @param {number} productId
 */
export function useBannerProduct( productId ) {
	const [ state, setState ] = useState( { loading: false, banner: null } );
	useEffect( () => {
		if ( ! productId ) {
			setState( { loading: false, banner: null } );
			return;
		}
		let cancelled = false;
		setState( { loading: true, banner: null } );
		apiFetch( { path: `/proofblocks/v1/wc-product/${ productId }` } )
			.then( ( data ) => ! cancelled && setState( { loading: false, banner: data.banner || null } ) )
			.catch( () => ! cancelled && setState( { loading: false, banner: null } ) );
		return () => {
			cancelled = true;
		};
	}, [ productId ] );
	return state;
}

export function sourceLabel( source ) {
	if ( 'intellidesc' === source ) {
		return __( 'AI copy by IntelliDesc', 'proofblocks' );
	}
	return __( 'From WooCommerce', 'proofblocks' );
}

export default function ProductSourcePanel( { attributes, setAttributes, preview } ) {
	const { contentSource, productId, productFields, productFallback } = attributes;
	const product = useProduct( productId );
	const isProduct = 'product' === contentSource;
	const parts = Array.isArray( productFields ) ? productFields : [];

	const togglePart = ( key, checked ) => {
		const next = checked ? [ ...parts.filter( ( part ) => part !== key ), key ] : parts.filter( ( part ) => part !== key );
		setAttributes( { productFields: PARTS.map( ( part ) => part.key ).filter( ( part ) => next.includes( part ) ) } );
	};

	let status = __( 'Uses the product of the page or product template this banner is on. Elsewhere the banner falls back as set below.', 'proofblocks' );
	if ( productId ) {
		if ( preview.loading ) {
			status = __( 'Loading the product…', 'proofblocks' );
		} else if ( preview.banner ) {
			status = sourceLabel( preview.banner.source );
		} else {
			status = __( 'This product isn\'t public (draft, private, password-protected or hidden from the catalog), so visitors get the fallback below.', 'proofblocks' );
		}
	}

	return (
		<PanelBody title={ __( 'Content source', 'proofblocks' ) } initialOpen={ isProduct }>
			<SelectControl
				label={ __( 'Take the content from', 'proofblocks' ) }
				value={ contentSource }
				options={ [
					{ value: 'manual', label: __( 'What I type here', 'proofblocks' ) },
					{ value: 'product', label: __( 'A WooCommerce product', 'proofblocks' ) },
				] }
				onChange={ ( value ) => setAttributes( { contentSource: value } ) }
			/>
			{ isProduct && (
				<>
					<ProductPicker
						productId={ productId }
						product={ product }
						onChange={ ( value ) => setAttributes( { productId: value } ) }
						help={ __( 'Leave empty to use the current product.', 'proofblocks' ) }
					/>
					<Notice status={ productId && ! preview.loading && ! preview.banner ? 'warning' : 'info' } isDismissible={ false }>
						{ status }
					</Notice>
					<p>{ __( 'From the product', 'proofblocks' ) }</p>
					{ PARTS.map( ( part ) => (
						<CheckboxControl
							key={ part.key }
							label={ part.label }
							checked={ parts.includes( part.key ) }
							onChange={ ( checked ) => togglePart( part.key, checked ) }
						/>
					) ) }
					<p className="components-base-control__help">
						{ __( 'Unticked parts keep what you type. With the button ticked, your own button text is kept and only the link points at the product. The banner updates itself when the product changes; prices and stock are never shown here.', 'proofblocks' ) }
					</p>
					<SelectControl
						label={ __( 'When there is no product', 'proofblocks' ) }
						help={ __( 'For example WooCommerce is off, the product was deleted, or the banner is on a page that isn\'t a product.', 'proofblocks' ) }
						value={ productFallback }
						options={ [
							{ value: 'manual', label: __( 'Show what I typed', 'proofblocks' ) },
							{ value: 'hide', label: __( 'Hide the banner', 'proofblocks' ) },
						] }
						onChange={ ( value ) => setAttributes( { productFallback: value } ) }
					/>
				</>
			) }
		</PanelBody>
	);
}
