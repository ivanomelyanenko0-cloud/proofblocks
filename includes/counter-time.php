<?php
/**
 * Counter time helpers: "time since a date" and the daily order cut-off.
 *
 * Time since: the server prints the text (so it is there without JS and for
 * search engines), view.js recomputes it in the visitor's browser and only
 * replaces it when the numbers differ, e.g. on a page served from cache
 * long after it was built.
 *
 * Daily deadline: a countdown to the store's daily cut-off ("order by 16:00
 * for same-day dispatch"). The cut-off is in the site's time zone, not the
 * visitor's, and skips closed weekdays and holidays. The server bakes the
 * next few weeks of cut-offs into the block as timestamps, so DST and
 * holidays are worked out once in PHP and a cached page still rolls over
 * to the next cut-off at the right moment.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * @return string[] Unit sets for "time since", see prfbl_since_parts().
 */
function prfbl_since_unit_sets() {
	return array( 'y', 'ym', 'ymd', 'm', 'd', 'dhm' );
}

/**
 * Calendar difference between two moments in the site's time zone. Same
 * algorithm as calendarDiff() in src/shared/time-since.js, so both sides
 * agree on month ends.
 *
 * @param DateTimeImmutable $from Earlier moment.
 * @param DateTimeImmutable $to   Later moment.
 * @return array{y:int,m:int,d:int,h:int,i:int,days:int}
 */
function prfbl_calendar_diff( DateTimeImmutable $from, DateTimeImmutable $to ) {
	$y  = (int) $to->format( 'Y' ) - (int) $from->format( 'Y' );
	$m  = (int) $to->format( 'n' ) - (int) $from->format( 'n' );
	$d  = (int) $to->format( 'j' ) - (int) $from->format( 'j' );
	$h  = (int) $to->format( 'G' ) - (int) $from->format( 'G' );
	$mi = (int) $to->format( 'i' ) - (int) $from->format( 'i' );

	if ( $mi < 0 ) {
		$mi += 60;
		--$h;
	}
	if ( $h < 0 ) {
		$h += 24;
		--$d;
	}
	if ( $d < 0 ) {
		// Borrow the month before $to's month, with the start day capped to
		// that month's length: Jan 31 to Mar 1 is 1 month 1 day.
		$prev = (int) $to->modify( 'first day of this month' )->modify( '-1 day' )->format( 'j' );
		$day  = (int) $from->format( 'j' );
		$d   += $day + $prev - min( $day, $prev );
		--$m;
	}
	if ( $m < 0 ) {
		$m += 12;
		--$y;
	}

	// Whole days: calendar dates apart, minus one if the time of day hasn't come round yet.
	$from_day = gmmktime( 0, 0, 0, (int) $from->format( 'n' ), (int) $from->format( 'j' ), (int) $from->format( 'Y' ) );
	$to_day   = gmmktime( 0, 0, 0, (int) $to->format( 'n' ), (int) $to->format( 'j' ), (int) $to->format( 'Y' ) );
	$days     = (int) round( ( $to_day - $from_day ) / DAY_IN_SECONDS );
	if ( $to->format( 'His' ) < $from->format( 'His' ) ) {
		--$days;
	}

	return array(
		'y'    => $y,
		'm'    => $m,
		'd'    => $d,
		'h'    => $h,
		'i'    => $mi,
		'days' => max( 0, $days ),
	);
}

/**
 * The numbers to show for "time since", largest unit first, zero parts
 * left out (but never all of them: "0 days" rather than nothing).
 *
 * @param string   $date  Start, as the editor stores it (Y-m-d\TH:i, site time).
 * @param string   $units One of prfbl_since_unit_sets().
 * @param int|null $now   Unix time, for tests.
 * @return array<int,array{0:string,1:int}>|null [unit, value] pairs; null for an invalid date.
 */
function prfbl_since_parts( $date, $units, $now = null ) {
	if ( ! is_string( $date ) || '' === $date ) {
		return null;
	}
	try {
		$from = new DateTimeImmutable( $date, wp_timezone() );
	} catch ( Exception $e ) {
		return null;
	}
	$to = ( new DateTimeImmutable( '@' . ( null === $now ? time() : (int) $now ) ) )->setTimezone( wp_timezone() );

	$diff = $to > $from ? prfbl_calendar_diff( $from, $to ) : array(
		'y'    => 0,
		'm'    => 0,
		'd'    => 0,
		'h'    => 0,
		'i'    => 0,
		'days' => 0,
	);

	switch ( $units ) {
		case 'y':
			$all = array( array( 'year', $diff['y'] ) );
			break;
		case 'ymd':
			$all = array( array( 'year', $diff['y'] ), array( 'month', $diff['m'] ), array( 'day', $diff['d'] ) );
			break;
		case 'm':
			$all = array( array( 'month', $diff['y'] * 12 + $diff['m'] ) );
			break;
		case 'd':
			$all = array( array( 'day', $diff['days'] ) );
			break;
		case 'dhm':
			$all = array( array( 'day', $diff['days'] ), array( 'hour', $diff['h'] ), array( 'minute', $diff['i'] ) );
			break;
		default:
			$all = array( array( 'year', $diff['y'] ), array( 'month', $diff['m'] ) );
	}

	$parts = array_values(
		array_filter(
			$all,
			function ( $part ) {
				return $part[1] > 0;
			}
		)
	);

	return $parts ? $parts : array( array( end( $all )[0], 0 ) );
}

/**
 * @param array $parts From prfbl_since_parts().
 * @return string "12 years 4 months".
 */
function prfbl_format_since( $parts ) {
	$out = array();
	foreach ( $parts as $part ) {
		$n = number_format_i18n( $part[1] );
		switch ( $part[0] ) {
			case 'year':
				/* translators: %s: number of years. */
				$out[] = sprintf( _n( '%s year', '%s years', $part[1], 'proofblocks' ), $n );
				break;
			case 'month':
				/* translators: %s: number of months. */
				$out[] = sprintf( _n( '%s month', '%s months', $part[1], 'proofblocks' ), $n );
				break;
			case 'day':
				/* translators: %s: number of days. */
				$out[] = sprintf( _n( '%s day', '%s days', $part[1], 'proofblocks' ), $n );
				break;
			case 'hour':
				/* translators: %s: number of hours. */
				$out[] = sprintf( _n( '%s hour', '%s hours', $part[1], 'proofblocks' ), $n );
				break;
			case 'minute':
				/* translators: %s: number of minutes. */
				$out[] = sprintf( _n( '%s minute', '%s minutes', $part[1], 'proofblocks' ), $n );
				break;
		}
	}
	return implode( ' ', $out );
}

/**
 * @param mixed $value "HH:MM".
 * @return string Valid "HH:MM", or '' if invalid.
 */
function prfbl_sanitize_cutoff( $value ) {
	return ( is_string( $value ) && preg_match( '/^([01]\d|2[0-3]):[0-5]\d$/', $value ) ) ? $value : '';
}

/**
 * Holidays as the editor stores them: one per line or comma separated,
 * "2026-12-25" for a single date or "12-25" for every year.
 *
 * @param mixed $value Raw text.
 * @return string[] Normalized "Y-m-d" / "m-d" values.
 */
function prfbl_parse_holidays( $value ) {
	$out = array();
	foreach ( preg_split( '/[\s,;]+/', (string) $value ) as $item ) {
		if ( preg_match( '/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $item, $m ) && checkdate( (int) $m[2], (int) $m[3], (int) $m[1] ) ) {
			$out[] = sprintf( '%04d-%02d-%02d', $m[1], $m[2], $m[3] );
		} elseif ( preg_match( '/^(\d{1,2})-(\d{1,2})$/', $item, $m ) && checkdate( (int) $m[1], (int) $m[2], 2024 ) ) {
			$out[] = sprintf( '%02d-%02d', $m[1], $m[2] );
		}
	}
	return array_values( array_unique( $out ) );
}

/**
 * The next daily cut-offs, as Unix timestamps.
 *
 * @param string   $cutoff   "HH:MM", site time.
 * @param int[]    $weekdays Open days, 0 = Sunday ... 6 = Saturday.
 * @param string[] $holidays From prfbl_parse_holidays().
 * @param int|null $now      Unix time, for tests.
 * @param int      $max      How many cut-offs to return.
 * @return int[]
 */
function prfbl_daily_deadlines( $cutoff, $weekdays, $holidays, $now = null, $max = 21 ) {
	$cutoff = prfbl_sanitize_cutoff( $cutoff );
	if ( '' === $cutoff ) {
		return array();
	}
	$weekdays = array_values( array_intersect( array_map( 'intval', (array) $weekdays ), range( 0, 6 ) ) );
	if ( ! $weekdays ) {
		return array();
	}

	$now   = null === $now ? time() : (int) $now;
	$hour  = (int) substr( $cutoff, 0, 2 );
	$min   = (int) substr( $cutoff, 3, 2 );
	$today = ( new DateTimeImmutable( '@' . $now ) )->setTimezone( wp_timezone() )->setTime( 0, 0 );
	$out   = array();

	// 120 days covers even a long holiday season with only one open weekday.
	for ( $i = 0; $i < 120 && count( $out ) < $max; $i++ ) {
		$day = $today->modify( '+' . $i . ' days' );
		if ( ! in_array( (int) $day->format( 'w' ), $weekdays, true ) ) {
			continue;
		}
		if ( in_array( $day->format( 'Y-m-d' ), $holidays, true ) || in_array( $day->format( 'm-d' ), $holidays, true ) ) {
			continue;
		}
		$deadline = $day->setTime( $hour, $min )->getTimestamp();
		if ( $deadline > $now ) {
			$out[] = $deadline;
		}
	}

	return $out;
}
