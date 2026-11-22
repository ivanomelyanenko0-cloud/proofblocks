import '../../shared/view-animations';
import { sinceParts, formatSince, pageLocale } from '../../shared/time-since';

/**
 * Number count-up / countdown frontend behavior. Reads the data-pb-* attributes
 * save.js baked into the block's static markup - render_callback only ever
 * tweaks the wrapper's class list and injects the icon, it never touches
 * these.
 *
 * The count-up animation only runs for the 'basic' style; a Pro visual style
 * (odometer/ring/flip/particles/gradient) still gets its final value printed
 * here so there's a correct result with JS disabled or before Pro's own
 * per-style script (enqueued by proofblocks_counter_render_extra) takes over.
 */
function pad2( n ) {
	return n < 10 ? '0' + n : '' + n;
}

function animateNumber( el ) {
	var value = parseFloat( el.getAttribute( 'data-pb-value' ) ) || 0;
	var prefix = el.getAttribute( 'data-pb-prefix' ) || '';
	var suffix = el.getAttribute( 'data-pb-suffix' ) || '';
	var duration = parseInt( el.getAttribute( 'data-pb-duration' ), 10 ) || 2000;
	var valueEl = el.querySelector( '.proofblocks-counter__value' );

	if ( ! valueEl ) {
		return;
	}

	var start = null;
	window.requestAnimationFrame( function tick( timestamp ) {
		// A live WooCommerce number can change (or disappear) mid-animation when its re-check comes back; showLiveNumber() has then already written the final text.
		if ( el.pbLiveSettled ) {
			return;
		}
		if ( ! start ) {
			start = timestamp;
		}
		var progress = Math.min( 1, ( timestamp - start ) / duration );
		var current = Math.floor( progress * value );
		valueEl.textContent = prefix + current + suffix;
		if ( progress < 1 ) {
			window.requestAnimationFrame( tick );
		} else {
			valueEl.textContent = prefix + value + suffix;
		}
	} );
}

function renderStaticNumber( el ) {
	var value = parseFloat( el.getAttribute( 'data-pb-value' ) ) || 0;
	var prefix = el.getAttribute( 'data-pb-prefix' ) || '';
	var suffix = el.getAttribute( 'data-pb-suffix' ) || '';
	var valueEl = el.querySelector( '.proofblocks-counter__value' );
	if ( valueEl ) {
		valueEl.textContent = prefix + value + suffix;
	}
}

/**
 * (Re)start the countdown toward `dateAttr`. Safe to call again with a new
 * date: the previous timer is cancelled first. An empty/invalid date stops
 * the timer; for a WooCommerce countdown that means "no running sale" and
 * the block's fallback applies.
 *
 * Fires `proofblocks:countdown` on the block (detail.target: ms timestamp,
 * or null when there's nothing to count down to) every time the target is
 * set, so ProofBlocks Pro can react to the real end date - including one
 * that changed after the live check below.
 */
function startCountdown( el, dateAttr ) {
	var expiredText = el.getAttribute( 'data-pb-expired-text' ) || '';
	var valueEl = el.querySelector( '.proofblocks-counter__value' );
	var isWoo = 'wc_sale' === el.getAttribute( 'data-pb-source' );

	window.clearTimeout( el.pbCountdownTimer );

	if ( ! valueEl ) {
		return;
	}

	var target = dateAttr ? new Date( dateAttr ).getTime() : NaN;
	var hasTarget = ! isNaN( target );

	if ( isWoo ) {
		var hide = ! hasTarget && 'hide' === el.getAttribute( 'data-pb-fallback' );
		el.classList.toggle( 'proofblocks-counter--no-sale', hide );
		if ( ! hasTarget ) {
			valueEl.textContent = expiredText;
		}
	}

	// Daily cut-off with no working day left in the baked-in list.
	if ( ! hasTarget && 'daily' === el.getAttribute( 'data-pb-source' ) ) {
		valueEl.textContent = expiredText;
	}

	el.dispatchEvent( new window.CustomEvent( 'proofblocks:countdown', { bubbles: true, detail: { target: hasTarget ? target : null } } ) );

	if ( ! hasTarget ) {
		return;
	}

	( function tick() {
		var remaining = target - Date.now();
		if ( remaining <= 0 ) {
			// Daily cut-off: roll straight over to the next one.
			if ( 'daily' === el.getAttribute( 'data-pb-source' ) ) {
				startCountdown( el, nextDeadline( el ) );
				return;
			}
			valueEl.textContent = expiredText;
			return;
		}
		var totalSeconds = Math.floor( remaining / 1000 );
		var days = Math.floor( totalSeconds / 86400 );
		var hours = Math.floor( ( totalSeconds % 86400 ) / 3600 );
		var minutes = Math.floor( ( totalSeconds % 3600 ) / 60 );
		var seconds = totalSeconds % 60;
		valueEl.textContent = ( days > 0 ? days + 'd ' : '' ) + pad2( hours ) + ':' + pad2( minutes ) + ':' + pad2( seconds );
		el.pbCountdownTimer = window.setTimeout( tick, 1000 );
	} )();
}

/**
 * A WooCommerce countdown's date comes baked into the HTML, which a page
 * cache can serve long after the sale was extended, shortened or ended.
 * Re-read the live sale end once per page load and restart if it differs.
 * A failed request leaves the baked-in date in place.
 */
function refreshSaleEnd( el ) {
	var url = el.getAttribute( 'data-pb-sale-url' );
	if ( ! url || ! window.fetch ) {
		return;
	}

	window.fetch( url, { credentials: 'omit' } )
		.then( function ( response ) {
			return response.ok ? response.json() : Promise.reject();
		} )
		.then( function ( data ) {
			var live = data && data.saleEnd ? data.saleEnd : '';
			var baked = el.getAttribute( 'data-pb-date' ) || '';
			var same = ( ! live && ! baked ) || ( live && baked && new Date( live ).getTime() === new Date( baked ).getTime() );
			if ( ! same ) {
				el.setAttribute( 'data-pb-date', live );
				startCountdown( el, live );
			}
		} )
		.catch( function () {} );
}

/**
 * Show a WooCommerce stock level (null/0 = nothing to show: the block's
 * fallback applies). Fires `proofblocks:stock` on the block (detail.stock:
 * number, or null) every time, so ProofBlocks Pro can react to the real
 * stock - including stock that changed after the live check below.
 */
function showStock( el, stock ) {
	var valueEl = el.querySelector( '.proofblocks-counter__value' );
	var hasStock = stock > 0;

	el.setAttribute( 'data-pb-value', hasStock ? stock : '' );
	el.classList.toggle( 'proofblocks-counter--no-sale', ! hasStock && 'hide' === el.getAttribute( 'data-pb-fallback' ) );
	if ( valueEl ) {
		valueEl.textContent = hasStock
			? ( el.getAttribute( 'data-pb-prefix' ) || '' ) + stock + ( el.getAttribute( 'data-pb-suffix' ) || '' )
			: el.getAttribute( 'data-pb-empty-text' ) || '';
	}

	el.dispatchEvent( new window.CustomEvent( 'proofblocks:stock', { bubbles: true, detail: { stock: hasStock ? stock : null } } ) );
}

/**
 * Same idea as refreshSaleEnd(): the stock baked into a cached page can be
 * out of date, so re-read it once per page load.
 */
function refreshStock( el ) {
	var url = el.getAttribute( 'data-pb-stock-url' );
	if ( ! url || ! window.fetch ) {
		return;
	}

	window.fetch( url, { credentials: 'omit' } )
		.then( function ( response ) {
			return response.ok ? response.json() : Promise.reject();
		} )
		.then( function ( data ) {
			var live = data && data.stock > 0 ? data.stock : null;
			var baked = parseInt( el.getAttribute( 'data-pb-value' ), 10 ) || null;
			if ( live !== baked ) {
				showStock( el, live );
			}
		} )
		.catch( function () {} );
}

/**
 * Units sold, review count and average rating (data-pb-source wc_sold /
 * wc_reviews / wc_rating). The baked-in number shows first - counted up for
 * sold and reviews, printed as is for the rating - and the live value
 * replaces it if a cached page had an older one. Fires
 * `proofblocks:livevalue` on the block (detail.source, detail.value: number
 * or null) every time the value is (re)set, so ProofBlocks Pro can apply
 * its display rules to the real number.
 */
var LIVE_KEYS = { wc_sold: 'sold', wc_reviews: 'reviews', wc_rating: 'rating' };

function showLiveNumber( el, value, text, initial ) {
	var source = el.getAttribute( 'data-pb-source' );
	var valueEl = el.querySelector( '.proofblocks-counter__value' );
	var hasValue = value > 0;
	var prefix = el.getAttribute( 'data-pb-prefix' ) || '';
	var suffix = el.getAttribute( 'data-pb-suffix' ) || '';

	el.setAttribute( 'data-pb-value', hasValue ? value : '' );
	el.classList.toggle( 'proofblocks-counter--no-sale', ! hasValue && 'hide' === el.getAttribute( 'data-pb-fallback' ) );

	if ( valueEl ) {
		if ( ! hasValue ) {
			el.pbLiveSettled = true;
			valueEl.textContent = el.getAttribute( 'data-pb-empty-text' ) || '';
		} else if ( 'wc_rating' === source ) {
			if ( text ) {
				valueEl.textContent = prefix + text + suffix;
			}
			var fill = el.querySelector( '.proofblocks-counter__stars-fill' );
			if ( fill ) {
				fill.style.width = Math.min( 100, Math.max( 0, value / 5 * 100 ) ) + '%';
			}
		} else if ( ! initial ) {
			el.pbLiveSettled = true;
			valueEl.textContent = prefix + value + suffix;
		}
	}

	el.dispatchEvent( new window.CustomEvent( 'proofblocks:livevalue', { bubbles: true, detail: { source: source, value: hasValue ? value : null } } ) );
}

function refreshLiveNumber( el ) {
	var url = el.getAttribute( 'data-pb-live-url' );
	var key = LIVE_KEYS[ el.getAttribute( 'data-pb-source' ) ];
	if ( ! url || ! key || ! window.fetch ) {
		return;
	}

	window.fetch( url, { credentials: 'omit' } )
		.then( function ( response ) {
			return response.ok ? response.json() : Promise.reject();
		} )
		.then( function ( data ) {
			var live = data && data[ key ] > 0 ? data[ key ] : null;
			var baked = parseFloat( el.getAttribute( 'data-pb-value' ) ) || null;
			if ( live !== baked ) {
				showLiveNumber( el, live, data ? data.ratingText : '', false );
			}
		} )
		.catch( function () {} );
}

function initStock( el ) {
	showStock( el, parseInt( el.getAttribute( 'data-pb-value' ), 10 ) || null );
	refreshStock( el );
}

/**
 * Daily cut-off (data-pb-source="daily"): the server bakes the next few
 * weeks of cut-offs into data-pb-deadlines as Unix timestamps, already in
 * the store's time zone and without closed days or holidays. The first one
 * still ahead is the target; a page served from cache picks the right one
 * too.
 *
 * @return {string} ISO date, or '' when none is left.
 */
function nextDeadline( el ) {
	var list = ( el.getAttribute( 'data-pb-deadlines' ) || '' ).split( ',' );
	var now = Date.now();
	for ( var i = 0; i < list.length; i++ ) {
		var t = parseInt( list[ i ], 10 ) * 1000;
		if ( t > now ) {
			return new Date( t ).toISOString();
		}
	}
	return '';
}

/**
 * Time since a date (mode "since"). The server's text stays unless the
 * numbers changed since the page was built (a cached page, or the
 * days/hours/minutes set ticking over), so visitors don't see it flicker
 * between two wordings of the same thing.
 */
function initSince( el ) {
	var valueEl = el.querySelector( '.proofblocks-counter__value' );
	var date = el.getAttribute( 'data-pb-date' );
	var units = el.getAttribute( 'data-pb-units' ) || 'ym';
	if ( ! valueEl || ! date ) {
		return;
	}
	var shown = el.getAttribute( 'data-pb-since-values' ) || '';
	var locale = pageLocale();

	( function update() {
		var parts = sinceParts( date, units );
		if ( ! parts ) {
			return;
		}
		var values = parts.map( function ( part ) {
			return part[ 1 ];
		} ).join( ',' );
		if ( values !== shown ) {
			shown = values;
			valueEl.textContent = formatSince( parts, locale );
		}
		if ( 'dhm' === units ) {
			// Next whole minute.
			window.setTimeout( update, 60000 - ( Date.now() % 60000 ) + 50 );
		}
	} )();
}

/**
 * A number source another plugin adds (see proofblocks_counter_source_value
 * in render-counter.php). The live URL returns { value, text }; a new value
 * replaces the baked-in one, a missing one applies the block's fallback.
 */
function refreshCustomNumber( el ) {
	var url = el.getAttribute( 'data-pb-live-url' );
	if ( ! url || ! window.fetch ) {
		return;
	}
	window.fetch( url, { credentials: 'omit' } )
		.then( function ( response ) {
			return response.ok ? response.json() : Promise.reject();
		} )
		.then( function ( data ) {
			var live = data && null !== data.value && undefined !== data.value ? String( data.value ) : '';
			if ( live === ( el.getAttribute( 'data-pb-value' ) || '' ) ) {
				return;
			}
			var valueEl = el.querySelector( '.proofblocks-counter__value' );
			el.pbLiveSettled = true;
			el.setAttribute( 'data-pb-value', live );
			el.classList.toggle( 'proofblocks-counter--no-sale', ! live && 'hide' === el.getAttribute( 'data-pb-fallback' ) );
			if ( valueEl ) {
				valueEl.textContent = live
					? ( el.getAttribute( 'data-pb-prefix' ) || '' ) + ( data.text || live ) + ( el.getAttribute( 'data-pb-suffix' ) || '' )
					: el.getAttribute( 'data-pb-empty-text' ) || '';
			}
			el.dispatchEvent( new window.CustomEvent( 'proofblocks:livevalue', { bubbles: true, detail: { source: el.getAttribute( 'data-pb-source' ), value: live ? parseFloat( live ) : null } } ) );
		} )
		.catch( function () {} );
}

function initCountdown( el ) {
	if ( 'daily' === el.getAttribute( 'data-pb-source' ) ) {
		startCountdown( el, nextDeadline( el ) );
		return;
	}
	startCountdown( el, el.getAttribute( 'data-pb-date' ) );
	if ( 'wc_sale' === el.getAttribute( 'data-pb-source' ) ) {
		refreshSaleEnd( el );
	}
}

function initCounters() {
	var counters = document.querySelectorAll( '[data-pb-mode]' );
	if ( ! counters.length ) {
		return;
	}

	var observer = 'IntersectionObserver' in window
		? new window.IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				if ( entry.isIntersecting ) {
					var el = entry.target;
					observer.unobserve( el );
					if ( 'number' === el.getAttribute( 'data-pb-mode' ) ) {
						animateNumber( el );
					}
				}
			} );
		}, { threshold: 0.3 } )
		: null;

	counters.forEach( function ( el ) {
		var mode = el.getAttribute( 'data-pb-mode' );
		var style = el.getAttribute( 'data-pb-style' ) || 'basic';

		if ( 'countdown' === mode ) {
			initCountdown( el );
			return;
		}

		if ( 'since' === mode ) {
			initSince( el );
			return;
		}

		if ( 'number' !== mode ) {
			return;
		}

		var source = el.getAttribute( 'data-pb-source' );

		if ( 'wc_stock' === source ) {
			initStock( el );
			return;
		}

		if ( source && 'manual' !== source && ! LIVE_KEYS[ source ] ) {
			refreshCustomNumber( el );
			// Text such as "3 420 ₴ of 5 000 ₴", or no value at all: nothing to count up.
			if ( el.hasAttribute( 'data-pb-fixed' ) || '' === ( el.getAttribute( 'data-pb-value' ) || '' ) ) {
				return;
			}
		}

		if ( LIVE_KEYS[ source ] ) {
			var initialValue = parseFloat( el.getAttribute( 'data-pb-value' ) ) || null;
			showLiveNumber( el, initialValue, '', true );
			refreshLiveNumber( el );
			// The rating keeps the server-formatted text ("4.8" / "4,8"); nothing left to count up when there's no value.
			if ( 'wc_rating' === source || ! initialValue ) {
				return;
			}
		}

		if ( 'basic' !== style ) {
			renderStaticNumber( el );
			return;
		}

		if ( observer ) {
			observer.observe( el );
		} else {
			animateNumber( el );
		}
	} );
}

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', initCounters );
} else {
	initCounters();
}
