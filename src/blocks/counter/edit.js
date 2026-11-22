import { __ } from '@wordpress/i18n';
import { applyFilters } from '@wordpress/hooks';
import { useBlockProps, InspectorControls, RichText } from '@wordpress/block-editor';
import { PanelBody, Button, ButtonGroup, TextControl, TextareaControl, RangeControl, SelectControl, CheckboxControl, BaseControl } from '@wordpress/components';
import { FREE_TOKEN_PRESETS } from '../../shared/design-tokens';
import { COUNTER_ICONS } from '../../shared/icons';
import { DesignPresetPicker } from '../../shared/design-presets';
import WooSourceControls, { useLiveProduct, liveValueFor } from './woo-source';
import { sinceParts, formatSince, pageLocale } from '../../shared/time-since';

// numberSource => the kind WooSourceControls / liveValueFor() use.
const WOO_NUMBER_KINDS = { wc_stock: 'stock', wc_sold: 'sold', wc_reviews: 'reviews', wc_rating: 'rating' };

const SINCE_UNITS = [
	{ value: 'ym', label: __( 'Years and months', 'proofblocks' ) },
	{ value: 'y', label: __( 'Years', 'proofblocks' ) },
	{ value: 'ymd', label: __( 'Years, months and days', 'proofblocks' ) },
	{ value: 'm', label: __( 'Months', 'proofblocks' ) },
	{ value: 'd', label: __( 'Days', 'proofblocks' ) },
	{ value: 'dhm', label: __( 'Days, hours and minutes', 'proofblocks' ) },
];

// 1 = Monday ... 0 = Sunday, in the order shops usually list them.
const WEEKDAYS = [
	[ 1, __( 'Monday', 'proofblocks' ) ],
	[ 2, __( 'Tuesday', 'proofblocks' ) ],
	[ 3, __( 'Wednesday', 'proofblocks' ) ],
	[ 4, __( 'Thursday', 'proofblocks' ) ],
	[ 5, __( 'Friday', 'proofblocks' ) ],
	[ 6, __( 'Saturday', 'proofblocks' ) ],
	[ 0, __( 'Sunday', 'proofblocks' ) ],
];

function DailyDeadlineControls( { attributes, setAttributes } ) {
	const days = Array.isArray( attributes.dailyDays ) ? attributes.dailyDays : [];
	const toggle = ( day, on ) => {
		const next = days.filter( ( d ) => d !== day );
		if ( on ) {
			next.push( day );
		}
		setAttributes( { dailyDays: next.sort() } );
	};
	return (
		<>
			<TextControl
				label={ __( 'Daily cut-off time', 'proofblocks' ) }
				type="time"
				value={ attributes.dailyCutoff }
				onChange={ ( value ) => setAttributes( { dailyCutoff: value } ) }
				help={ __( 'In your site\'s time zone (Settings → General), whatever the visitor\'s own time zone is. After the cut-off the timer moves on to the next working day.', 'proofblocks' ) }
			/>
			<BaseControl label={ __( 'Working days', 'proofblocks' ) } id="proofblocks-daily-days">
				{ WEEKDAYS.map( ( [ day, label ] ) => (
					<CheckboxControl
						key={ day }
						label={ label }
						checked={ days.includes( day ) }
						onChange={ ( on ) => toggle( day, on ) }
					/>
				) ) }
			</BaseControl>
			<TextareaControl
				label={ __( 'Days off', 'proofblocks' ) }
				value={ attributes.dailyHolidays }
				onChange={ ( value ) => setAttributes( { dailyHolidays: value } ) }
				help={ __( 'One per line: 2026-12-31 for a single date, 12-25 for the same day every year.', 'proofblocks' ) }
				rows={ 3 }
			/>
		</>
	);
}

function TokenSwatches( { value, onChange, allowNone = false } ) {
	return (
		<div className="proofblocks-token-swatches">
			{ allowNone && (
				<Button
					className={ 'proofblocks-token-swatch proofblocks-token-swatch--none' + ( value ? '' : ' is-active' ) }
					label={ __( 'Default (no color)', 'proofblocks' ) }
					onClick={ () => onChange( '' ) }
				/>
			) }
			{ Object.entries( FREE_TOKEN_PRESETS ).map( ( [ slug, preset ] ) => (
				<Button
					key={ slug }
					className={ 'proofblocks-token-swatch' + ( value === slug ? ' is-active' : '' ) }
					style={ { backgroundColor: preset.primary } }
					label={ preset.label }
					onClick={ () => onChange( slug ) }
				/>
			) ) }
		</div>
	);
}

const CARD_STYLES = [
	{ value: 'flat', label: __( 'Flat', 'proofblocks' ) },
	{ value: 'bordered', label: __( 'Bordered', 'proofblocks' ) },
	{ value: 'shadow', label: __( 'Shadow', 'proofblocks' ) },
];

function CardStylePicker( { value, onChange } ) {
	return (
		<ButtonGroup>
			{ CARD_STYLES.map( ( option ) => (
				<Button
					key={ option.value }
					variant={ value === option.value ? 'primary' : 'secondary' }
					onClick={ () => onChange( option.value ) }
				>
					{ option.label }
				</Button>
			) ) }
		</ButtonGroup>
	);
}

function getCounterIcons() {
	return applyFilters( 'proofblocks.counter.icons', COUNTER_ICONS );
}

function IconGlyph( { slug } ) {
	const icon = getCounterIcons()[ slug ];
	if ( ! icon ) {
		return null;
	}
	return (
		<svg
			className="proofblocks-icon proofblocks-counter__icon-svg"
			width="28"
			height="28"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			xmlns="http://www.w3.org/2000/svg"
			aria-hidden="true"
		>
			<path d={ icon.path } />
		</svg>
	);
}

function IconPicker( { value, onChange } ) {
	return (
		<div className="proofblocks-icon-picker">
			<Button
				className={ 'proofblocks-icon-picker__option' + ( value ? '' : ' is-active' ) }
				label={ __( 'No icon', 'proofblocks' ) }
				onClick={ () => onChange( '' ) }
			>
				{ __( 'None', 'proofblocks' ) }
			</Button>
			{ Object.entries( getCounterIcons() ).map( ( [ slug, icon ] ) => (
				<Button
					key={ slug }
					className={ 'proofblocks-icon-picker__option' + ( value === slug ? ' is-active' : '' ) }
					label={ icon.label }
					onClick={ () => onChange( slug ) }
				>
					<IconGlyph slug={ slug } />
				</Button>
			) ) }
		</div>
	);
}

const ANIMATIONS = [
	{ value: 'none', label: __( 'None', 'proofblocks' ) },
	{ value: 'fade', label: __( 'Fade in', 'proofblocks' ) },
	{ value: 'slide', label: __( 'Slide up', 'proofblocks' ) },
];

function AnimationPicker( { value, onChange } ) {
	return (
		<ButtonGroup>
			{ ANIMATIONS.map( ( option ) => (
				<Button
					key={ option.value }
					variant={ value === option.value ? 'primary' : 'secondary' }
					onClick={ () => onChange( option.value ) }
				>
					{ option.label }
				</Button>
			) ) }
		</ButtonGroup>
	);
}

function FontPicker( { value, onChange } ) {
	const options = [
		{ value: '', label: __( 'Default (matches your theme)', 'proofblocks' ) },
		{ value: 'sans', label: __( 'Sans-serif', 'proofblocks' ) },
		{ value: 'serif', label: __( 'Serif', 'proofblocks' ) },
		{ value: 'mono', label: __( 'Monospace', 'proofblocks' ) },
		{ value: 'condensed', label: __( 'Bold condensed (display)', 'proofblocks' ) },
	];
	return <SelectControl label={ __( 'Font', 'proofblocks' ) } value={ value } options={ options } onChange={ onChange } />;
}

function TextStylePicker( { value, onChange } ) {
	const options = [
		{ value: 'normal', label: __( 'Normal', 'proofblocks' ) },
		{ value: 'bold', label: __( 'Bold', 'proofblocks' ) },
		{ value: 'uppercase', label: __( 'Uppercase, spaced out', 'proofblocks' ) },
		{ value: 'italic', label: __( 'Italic', 'proofblocks' ) },
	];
	return <SelectControl label={ __( 'Text style', 'proofblocks' ) } value={ value } options={ options } onChange={ onChange } />;
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		mode,
		numberValue,
		numberPrefix,
		numberSuffix,
		numberDuration,
		countdownDate,
		countdownExpiredText,
		countdownSource,
		numberSource,
		productId,
		variationId,
		label,
		icon,
		iconPosition,
		token,
		cardStyle,
		animation,
		font,
		textStyle,
		position,
	} = attributes;

	const className = [
		token ? `proofblocks-token-${ token }` : null,
		'flat' !== cardStyle ? `proofblocks-card-${ cardStyle }` : null,
		icon && 'inline' === iconPosition ? 'proofblocks-counter--icon-inline' : null,
		'none' !== animation ? `proofblocks-anim-${ animation }` : null,
		font ? `proofblocks-font-${ font }` : null,
		'normal' !== textStyle ? `proofblocks-textstyle-${ textStyle }` : null,
		`proofblocks-align-${ position }`,
	].filter( Boolean ).join( ' ' );

	const blockProps = useBlockProps( { className } );

	const wooActive = !! ( window.proofblocksWoo && window.proofblocksWoo.active );

	/**
	 * Number sources, filterable so another plugin can add its own
	 * (ProofBlocks Pro: sales goal, recent sales). Its PHP side answers
	 * proofblocks_counter_source_value; its settings live in the
	 * sourceSettings attribute and its sidebar controls come from the
	 * proofblocks.counter.sourceControls filter.
	 */
	const numberSources = applyFilters( 'proofblocks.counter.numberSources', [
		{ value: 'manual', label: __( 'A number I enter', 'proofblocks' ) },
		...( wooActive || WOO_NUMBER_KINDS[ numberSource ] ? [
			{ value: 'wc_stock', label: __( 'How many are left in stock (WooCommerce)', 'proofblocks' ) },
			{ value: 'wc_sold', label: __( 'How many have sold (WooCommerce)', 'proofblocks' ) },
			{ value: 'wc_reviews', label: __( 'Number of reviews (WooCommerce)', 'proofblocks' ) },
			{ value: 'wc_rating', label: __( 'Average star rating (WooCommerce)', 'proofblocks' ) },
		] : [] ),
	], { wooActive } );
	const isCustomNumber = 'number' === mode && !! numberSource && 'manual' !== numberSource && ! WOO_NUMBER_KINDS[ numberSource ];
	const wooKind = 'number' === mode ? WOO_NUMBER_KINDS[ numberSource ] : undefined;
	const isWooNumber = !! wooKind;
	const isWooCountdown = 'countdown' === mode && 'wc_sale' === countdownSource;
	// One request feeds both the sidebar status and the canvas preview.
	const live = useLiveProduct( isWooNumber || isWooCountdown ? productId : 0, variationId );

	let previewValue = __( '00:00:00:00', 'proofblocks' );
	if ( isWooNumber ) {
		const liveValue = 'rating' === wooKind ? live.ratingText : liveValueFor( wooKind, live );
		previewValue = liveValue ? `${ numberPrefix }${ liveValue }${ numberSuffix }` : `${ numberPrefix }#${ numberSuffix }`;
	} else if ( isCustomNumber ) {
		previewValue = applyFilters( 'proofblocks.counter.previewValue', `${ numberPrefix }#${ numberSuffix }`, attributes );
	} else if ( 'number' === mode ) {
		previewValue = `${ numberPrefix }${ numberValue }${ numberSuffix }`;
	} else if ( 'since' === mode ) {
		const parts = sinceParts( attributes.sinceDate, attributes.sinceUnits );
		previewValue = parts ? formatSince( parts, pageLocale() ) : __( 'Pick a start date', 'proofblocks' );
	}
	const showStars = 'rating' === wooKind && false !== attributes.ratingStars;
	const starsWidth = live.rating ? Math.min( 100, ( live.rating / 5 ) * 100 ) : 0;

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Layout', 'proofblocks' ) }>
					<p>{ __( 'Position', 'proofblocks' ) }</p>
					<ButtonGroup>
						<Button variant={ 'left' === position ? 'primary' : 'secondary' } onClick={ () => setAttributes( { position: 'left' } ) }>
							{ __( 'Left', 'proofblocks' ) }
						</Button>
						<Button variant={ 'center' === position ? 'primary' : 'secondary' } onClick={ () => setAttributes( { position: 'center' } ) }>
							{ __( 'Center', 'proofblocks' ) }
						</Button>
						<Button variant={ 'right' === position ? 'primary' : 'secondary' } onClick={ () => setAttributes( { position: 'right' } ) }>
							{ __( 'Right', 'proofblocks' ) }
						</Button>
					</ButtonGroup>
				</PanelBody>
				<PanelBody title={ __( 'Mode', 'proofblocks' ) }>
					<ButtonGroup>
						<Button variant={ 'number' === mode ? 'primary' : 'secondary' } onClick={ () => setAttributes( { mode: 'number' } ) }>
							{ __( 'Number', 'proofblocks' ) }
						</Button>
						<Button variant={ 'countdown' === mode ? 'primary' : 'secondary' } onClick={ () => setAttributes( { mode: 'countdown' } ) }>
							{ __( 'Countdown', 'proofblocks' ) }
						</Button>
						<Button variant={ 'since' === mode ? 'primary' : 'secondary' } onClick={ () => setAttributes( { mode: 'since' } ) }>
							{ __( 'Time since', 'proofblocks' ) }
						</Button>
					</ButtonGroup>
				</PanelBody>

				{ 'since' === mode && (
					<PanelBody title={ __( 'Time since settings', 'proofblocks' ) }>
						<TextControl
							label={ __( 'Start date', 'proofblocks' ) }
							type="datetime-local"
							value={ attributes.sinceDate }
							onChange={ ( value ) => setAttributes( { sinceDate: value } ) }
							help={ __( 'For example when the shop opened. Shows "12 years 4 months" and stays correct by itself.', 'proofblocks' ) }
						/>
						<SelectControl
							label={ __( 'Show as', 'proofblocks' ) }
							value={ attributes.sinceUnits }
							options={ SINCE_UNITS }
							onChange={ ( value ) => setAttributes( { sinceUnits: value } ) }
						/>
					</PanelBody>
				) }

				{ 'since' === mode ? null : 'number' === mode ? (
					<PanelBody title={ __( 'Number settings', 'proofblocks' ) }>
						{ /* Same rule as the countdown source below: offered with WooCommerce active, kept visible on a block already set to it. */ }
						{ ( numberSources.length > 1 || 'manual' !== numberSource ) && (
							<SelectControl
								label={ __( 'Number to show', 'proofblocks' ) }
								value={ numberSource }
								options={ numberSources }
								onChange={ ( value ) => setAttributes( { numberSource: value } ) }
							/>
						) }
						{ isWooNumber && (
							<WooSourceControls attributes={ attributes } setAttributes={ setAttributes } kind={ wooKind } live={ live } />
						) }
						{ isCustomNumber && applyFilters( 'proofblocks.counter.sourceControls', null, { attributes, setAttributes } ) }
						{ ! isWooNumber && ! isCustomNumber && (
							<TextControl
								label={ __( 'Value', 'proofblocks' ) }
								type="number"
								value={ numberValue }
								onChange={ ( value ) => setAttributes( { numberValue: Number( value ) || 0 } ) }
							/>
						) }
						<TextControl
							label={ __( 'Prefix', 'proofblocks' ) }
							value={ numberPrefix }
							onChange={ ( value ) => setAttributes( { numberPrefix: value } ) }
						/>
						<TextControl
							label={ __( 'Suffix', 'proofblocks' ) }
							value={ numberSuffix }
							onChange={ ( value ) => setAttributes( { numberSuffix: value } ) }
						/>
						{ /* Stock and the rating are shown as is, never counted up - see render-counter.php. */ }
						{ 'stock' !== wooKind && 'rating' !== wooKind && (
							<RangeControl
								label={ __( 'Animation duration (ms)', 'proofblocks' ) }
								min={ 500 }
								max={ 6000 }
								step={ 100 }
								value={ numberDuration }
								onChange={ ( value ) => setAttributes( { numberDuration: value } ) }
							/>
						) }
					</PanelBody>
				) : (
					<PanelBody title={ __( 'Countdown settings', 'proofblocks' ) }>
						{ /* Offered only with WooCommerce active - but kept visible on a block already set to it, so it can be switched back. */ }
						<SelectControl
							label={ __( 'Count down to', 'proofblocks' ) }
							value={ countdownSource }
							options={ [
								{ value: 'manual', label: __( 'A date I choose', 'proofblocks' ) },
								{ value: 'daily', label: __( 'A daily cut-off (e.g. order by 4 pm)', 'proofblocks' ) },
								/* Offered only with WooCommerce active - but kept on a block already set to it, so it can be switched back. */
								...( wooActive || 'wc_sale' === countdownSource ? [ { value: 'wc_sale', label: __( 'When a WooCommerce sale ends', 'proofblocks' ) } ] : [] ),
							] }
							onChange={ ( value ) => setAttributes( { countdownSource: value } ) }
						/>
						{ 'daily' === countdownSource && <DailyDeadlineControls attributes={ attributes } setAttributes={ setAttributes } /> }
						{ 'wc_sale' === countdownSource && (
							<WooSourceControls attributes={ attributes } setAttributes={ setAttributes } kind="sale" live={ live } />
						) }
						{ 'manual' === countdownSource && (
							<TextControl
								label={ __( 'Target date/time', 'proofblocks' ) }
								type="datetime-local"
								value={ countdownDate }
								onChange={ ( value ) => setAttributes( { countdownDate: value } ) }
							/>
						) }
						<TextControl
							label={ __( 'Expired text', 'proofblocks' ) }
							value={ countdownExpiredText }
							onChange={ ( value ) => setAttributes( { countdownExpiredText: value } ) }
						/>
					</PanelBody>
				) }

				<PanelBody title={ __( 'Style', 'proofblocks' ) }>
					<p>{ __( 'Design preset', 'proofblocks' ) }</p>
					<DesignPresetPicker
						fields={ [ 'token', 'cardStyle', 'animation', 'font', 'textStyle', 'iconPosition' ] }
						onApply={ ( picked ) => setAttributes( picked ) }
					/>
					<TokenSwatches value={ token } onChange={ ( value ) => setAttributes( { token: value } ) } allowNone />
					<p>{ __( 'Card style', 'proofblocks' ) }</p>
					<CardStylePicker value={ cardStyle } onChange={ ( value ) => setAttributes( { cardStyle: value } ) } />
					<p>{ __( 'Entrance animation', 'proofblocks' ) }</p>
					<AnimationPicker value={ animation } onChange={ ( value ) => setAttributes( { animation: value } ) } />
					<FontPicker value={ font } onChange={ ( value ) => setAttributes( { font: value } ) } />
					<TextStylePicker value={ textStyle } onChange={ ( value ) => setAttributes( { textStyle: value } ) } />
				</PanelBody>

				<PanelBody title={ __( 'Icon', 'proofblocks' ) }>
					<IconPicker value={ icon } onChange={ ( value ) => setAttributes( { icon: value } ) } />
					{ icon && (
						<>
							<p>{ __( 'Icon position', 'proofblocks' ) }</p>
							<ButtonGroup>
								<Button
									variant={ 'stacked' === iconPosition ? 'primary' : 'secondary' }
									onClick={ () => setAttributes( { iconPosition: 'stacked' } ) }
								>
									{ __( 'Above number', 'proofblocks' ) }
								</Button>
								<Button
									variant={ 'inline' === iconPosition ? 'primary' : 'secondary' }
									onClick={ () => setAttributes( { iconPosition: 'inline' } ) }
								>
									{ __( 'Beside number', 'proofblocks' ) }
								</Button>
							</ButtonGroup>
						</>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				{ icon && <IconGlyph slug={ icon } /> }
				<span className="proofblocks-counter__value">
					{ previewValue }
				</span>
				{ showStars && (
					<span className="proofblocks-counter__stars" aria-hidden="true">
						<span className="proofblocks-counter__stars-fill" style={ { width: `${ starsWidth }%` } } />
					</span>
				) }
				<RichText
					tagName="span"
					className="proofblocks-counter__label"
					placeholder={ __( 'Label', 'proofblocks' ) }
					value={ label }
					onChange={ ( value ) => setAttributes( { label: value } ) }
					allowedFormats={ [] }
				/>
			</div>
		</>
	);
}
