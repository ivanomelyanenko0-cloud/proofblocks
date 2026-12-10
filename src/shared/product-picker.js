import { __ } from '@wordpress/i18n';
import { useEffect, useState } from '@wordpress/element';
import { ComboboxControl } from '@wordpress/components';
import { decodeEntities } from '@wordpress/html-entities';
import apiFetch from '@wordpress/api-fetch';

/**
 * WooCommerce product search shared by the Counter's and the Banner's
 * product sources. Search goes through WooCommerce's public Store API, so
 * only products visitors can see are offered.
 */

export function productOption( product ) {
	return { value: product.id, label: decodeEntities( product.name ) };
}

/**
 * The Store API record of one product, or null.
 *
 * @param {number} productId
 */
export function useProduct( productId ) {
	const [ product, setProduct ] = useState( null );
	useEffect( () => {
		if ( ! productId ) {
			setProduct( null );
			return;
		}
		let cancelled = false;
		apiFetch( { path: `/wc/store/v1/products/${ productId }` } )
			.then( ( data ) => ! cancelled && setProduct( data ) )
			.catch( () => ! cancelled && setProduct( null ) );
		return () => {
			cancelled = true;
		};
	}, [ productId ] );
	return product;
}

/**
 * @param {Object}   props
 * @param {number}   props.productId Selected product, 0 for "current product".
 * @param {?Object}  props.product   Its Store API record, from useProduct(), so the label shows before a search.
 * @param {Function} props.onChange  Called with the new product ID (0 when cleared).
 * @param {string}   props.help      Help text under the field.
 */
export function ProductPicker( { productId, product, onChange, help } ) {
	const [ options, setOptions ] = useState( [] );

	const search = ( term ) => {
		apiFetch( { path: `/wc/store/v1/products?per_page=20&search=${ encodeURIComponent( term || '' ) }` } )
			.then( ( data ) => setOptions( data.map( productOption ) ) )
			.catch( () => setOptions( [] ) );
	};

	useEffect( () => {
		search( '' );
	}, [] );

	const comboOptions = product && ! options.some( ( option ) => option.value === product.id )
		? [ productOption( product ), ...options ]
		: options;

	return (
		<ComboboxControl
			label={ __( 'Product', 'proofblocks' ) }
			value={ productId || null }
			options={ comboOptions }
			onFilterValueChange={ search }
			onChange={ ( value ) => onChange( Number( value ) || 0 ) }
			help={ help }
		/>
	);
}
