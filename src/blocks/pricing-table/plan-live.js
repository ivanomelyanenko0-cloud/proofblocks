/**
 * Plans that follow a WooCommerce product (includes/pricing-product.php).
 * The page carries the values it was built with; this asks for the current
 * ones and, only if the product changed since, swaps them in. So a page
 * served from a full-page cache doesn't keep an old price or offer a plan
 * that sold out.
 */

function toggleHidden( el, hidden ) {
	if ( el ) {
		el.hidden = hidden;
	}
}

function setText( el, text ) {
	if ( el ) {
		el.textContent = text;
	}
}

/**
 * Shows a plan's values in its column. Also used by extensions that switch
 * a column between plans (monthly and yearly).
 *
 * @param {Element} column
 * @param {Object}  plan   See prfbl_wc_plan().
 */
function applyPlan( column, plan ) {
	const parts = ( column.getAttribute( 'data-pb-plan-parts' ) || '' ).split( ',' );

	if ( parts.includes( 'name' ) ) {
		setText( column.querySelector( '.proofblocks-column__name' ), plan.name );
	}

	if ( parts.includes( 'price' ) ) {
		const price = column.querySelector( '.proofblocks-column__price' );
		setText( ( price && price.firstElementChild ) || price, plan.price );
		setText( column.querySelector( '.proofblocks-column__price-was-value' ), plan.regular );
		const prefix = column.querySelector( '.proofblocks-column__price-prefix' );
		setText( prefix, plan.prefix );
		toggleHidden( prefix, ! plan.prefix );
		toggleHidden( column.querySelector( '.proofblocks-column__price-was' ), ! plan.regular );
		toggleHidden( column.querySelector( '.proofblocks-column__sale-label' ), ! plan.regular );
		setText( column.querySelector( '.proofblocks-column__period[data-pb-auto]' ), plan.period );
		const note = column.querySelector( '.proofblocks-column__plan-note' );
		setText( note, plan.note );
		toggleHidden( note, ! plan.note );
	}

	if ( parts.includes( 'cta' ) ) {
		const link = column.querySelector( 'a.proofblocks-column__cta' );
		if ( link ) {
			link.href = plan.urls[ column.getAttribute( 'data-pb-plan-action' ) ] || plan.urls.product;
			if ( link.hasAttribute( 'data-pb-auto' ) ) {
				link.textContent = plan.buttonText;
			}
			link.setAttribute( 'aria-label', link.textContent + ': ' + plan.name );
			toggleHidden( link, ! plan.available );
		}
		toggleHidden( column.querySelector( '.proofblocks-column__cta.is-sold-out' ), plan.available );
	}
}

function refreshPlan( column ) {
	const url = column.getAttribute( 'data-pb-plan-url' );
	if ( ! url || ! window.fetch ) {
		return;
	}
	let baked = {};
	try {
		baked = JSON.parse( column.getAttribute( 'data-pb-plan' ) ) || {};
	} catch ( e ) {}

	window.fetch( url, { credentials: 'omit' } )
		.then( ( response ) => {
			// The product is gone or no longer public.
			if ( 404 === response.status ) {
				return { plan: null };
			}
			return response.ok ? response.json() : Promise.reject();
		} )
		.then( ( data ) => {
			if ( undefined === data.plan ) {
				return;
			}
			if ( ! data.plan ) {
				if ( column.hasAttribute( 'data-pb-plan-hide' ) ) {
					column.hidden = true;
				}
				return;
			}
			if ( data.plan.version === baked.version ) {
				return;
			}
			column.setAttribute( 'data-pb-plan', JSON.stringify( data.plan ) );
			const event = new window.CustomEvent( 'proofblocks:plan', { bubbles: true, cancelable: true, detail: { plan: data.plan } } );
			// Cancelled while an extension shows something else in this column.
			if ( column.dispatchEvent( event ) ) {
				applyPlan( column, data.plan );
			}
		} )
		.catch( () => {} );
}

window.proofblocksApplyPlan = applyPlan;

function initPlans() {
	document.querySelectorAll( '[data-pb-plan-url]' ).forEach( refreshPlan );
}

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', initPlans );
} else {
	initPlans();
}
