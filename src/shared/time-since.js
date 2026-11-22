/**
 * "Time since a date" for the Counter: shared by the editor preview and
 * view.js. Same calendar arithmetic as prfbl_calendar_diff() in
 * includes/counter-time.php, so the browser and the server agree.
 *
 * Text is built with Intl.NumberFormat unit formatting, which already knows
 * each language's plural forms ("12 років", "4 місяці"), so the front end
 * needs no translation files.
 */

function dayIndex( date ) {
	return Date.UTC( date.getFullYear(), date.getMonth(), date.getDate() ) / 86400000;
}

function timeOfDay( date ) {
	return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

export function calendarDiff( from, to ) {
	let y = to.getFullYear() - from.getFullYear();
	let m = to.getMonth() - from.getMonth();
	let d = to.getDate() - from.getDate();
	let h = to.getHours() - from.getHours();
	let mi = to.getMinutes() - from.getMinutes();

	if ( mi < 0 ) {
		mi += 60;
		h--;
	}
	if ( h < 0 ) {
		h += 24;
		d--;
	}
	if ( d < 0 ) {
		// Borrow the month before `to`'s month, with the start day capped to
		// that month's length: Jan 31 to Mar 1 is 1 month 1 day.
		const prev = new Date( to.getFullYear(), to.getMonth(), 0 ).getDate();
		d += from.getDate() + prev - Math.min( from.getDate(), prev );
		m--;
	}
	if ( m < 0 ) {
		m += 12;
		y--;
	}

	let days = Math.round( dayIndex( to ) - dayIndex( from ) );
	if ( timeOfDay( to ) < timeOfDay( from ) ) {
		days--;
	}

	return { y, m, d, h, i: mi, days: Math.max( 0, days ) };
}

/**
 * @param {string} dateString "YYYY-MM-DDTHH:MM" as the editor stores it.
 * @param {string} units      y | ym | ymd | m | d | dhm.
 * @param {number} [now]      ms timestamp.
 * @return {Array|null} [unit, value] pairs, largest first; null for an invalid date.
 */
export function sinceParts( dateString, units, now ) {
	if ( ! dateString ) {
		return null;
	}
	const from = new Date( dateString );
	if ( isNaN( from.getTime() ) ) {
		return null;
	}
	const to = new Date( now || Date.now() );
	const diff = to > from ? calendarDiff( from, to ) : { y: 0, m: 0, d: 0, h: 0, i: 0, days: 0 };

	let all;
	switch ( units ) {
		case 'y':
			all = [ [ 'year', diff.y ] ];
			break;
		case 'ymd':
			all = [ [ 'year', diff.y ], [ 'month', diff.m ], [ 'day', diff.d ] ];
			break;
		case 'm':
			all = [ [ 'month', diff.y * 12 + diff.m ] ];
			break;
		case 'd':
			all = [ [ 'day', diff.days ] ];
			break;
		case 'dhm':
			all = [ [ 'day', diff.days ], [ 'hour', diff.h ], [ 'minute', diff.i ] ];
			break;
		default:
			all = [ [ 'year', diff.y ], [ 'month', diff.m ] ];
	}

	const parts = all.filter( ( part ) => part[ 1 ] > 0 );
	return parts.length ? parts : [ [ all[ all.length - 1 ][ 0 ], 0 ] ];
}

export function pageLocale() {
	return ( document.documentElement && document.documentElement.lang ) || window.navigator.language || 'en';
}

/**
 * @param {Array}  parts  From sinceParts().
 * @param {string} locale BCP 47 tag.
 * @return {string} "12 years 4 months"
 */
export function formatSince( parts, locale ) {
	return parts.map( ( part ) => {
		try {
			return new Intl.NumberFormat( locale, { style: 'unit', unit: part[ 0 ], unitDisplay: 'long' } ).format( part[ 1 ] );
		} catch ( e ) {
			return part[ 1 ] + ' ' + part[ 0 ] + ( 1 === part[ 1 ] ? '' : 's' );
		}
	} ).join( ' ' );
}
