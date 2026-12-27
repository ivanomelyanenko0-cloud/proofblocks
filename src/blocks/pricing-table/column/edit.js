import { __ } from '@wordpress/i18n';
import { InspectorControls, RichText, URLInput, useBlockProps } from '@wordpress/block-editor';
import { Button, PanelBody, RadioControl, ToggleControl } from '@wordpress/components';
// Unused today (no icon field on this block) - kept because the original
// bundle imports it too, evaluating each icon's __() label as a side effect.
import '../../../shared/icons';
import PlanProductPanel, { usePlan } from './product-source';

function CheckIcon() {
	return (
		<svg className="proofblocks-icon proofblocks-icon--check" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<path d="M13.5 4.5L6 12L2.5 8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

function CrossIcon() {
	return (
		<svg className="proofblocks-icon proofblocks-icon--cross" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	);
}

export default function Edit( { attributes, setAttributes } ) {
	const { planName, price, period, features, isPopular, badgeText, popularStyle, ctaUrl, ctaNewTab, ctaText } = attributes;

	const preview = usePlan( attributes );
	const { plan } = preview;
	// The plan while the given part of the column comes from the product, else null.
	const fromProduct = ( part ) => ( plan && ( attributes.productParts || [] ).includes( part ) ? plan : null );
	const buttonPlan = fromProduct( 'cta' );

	const blockProps = useBlockProps( {
		className: isPopular
			? [ 'is-popular', 'border-glow' !== popularStyle ? `popular-style-${ popularStyle }` : null ].filter( Boolean ).join( ' ' )
			: undefined,
	} );

	function updateFeature( index, changes ) {
		const next = features.slice();
		next[ index ] = { ...next[ index ], ...changes };
		setAttributes( { features: next } );
	}

	return (
		<>
			<InspectorControls>
				<PlanProductPanel attributes={ attributes } setAttributes={ setAttributes } preview={ preview } />
				<PanelBody title={ __( 'Badge', 'proofblocks' ) }>
					<ToggleControl
						label={ __( 'Mark as popular', 'proofblocks' ) }
						checked={ !! isPopular }
						onChange={ ( value ) => setAttributes( { isPopular: value } ) }
					/>
					{ isPopular && (
						<>
							<RichText
								tagName="div"
								placeholder={ __( 'Popular', 'proofblocks' ) }
								value={ badgeText }
								onChange={ ( value ) => setAttributes( { badgeText: value } ) }
								allowedFormats={ [] }
							/>
							<RadioControl
								label={ __( 'Highlight style', 'proofblocks' ) }
								selected={ popularStyle }
								options={ [
									{ label: __( 'Border glow', 'proofblocks' ), value: 'border-glow' },
									{ label: __( 'Ribbon', 'proofblocks' ), value: 'ribbon' },
									{ label: __( 'Scale up', 'proofblocks' ), value: 'scale' },
								] }
								onChange={ ( value ) => setAttributes( { popularStyle: value } ) }
							/>
						</>
					) }
				</PanelBody>
				<PanelBody title={ __( 'Call to Action', 'proofblocks' ) }>
					{ buttonPlan ? (
						<p>{ __( 'The link comes from the product.', 'proofblocks' ) }</p>
					) : (
						<>
							<p>{ __( 'Link URL', 'proofblocks' ) }</p>
							<URLInput value={ ctaUrl } onChange={ ( value ) => setAttributes( { ctaUrl: value } ) } />
						</>
					) }
					<ToggleControl
						label={ __( 'Open in new tab', 'proofblocks' ) }
						checked={ !! ctaNewTab }
						onChange={ ( value ) => setAttributes( { ctaNewTab: value } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{ isPopular && (
					<span className="proofblocks-column__badge">{ badgeText || __( 'Popular', 'proofblocks' ) }</span>
				) }
				{ fromProduct( 'name' ) ? (
					<h3 className="proofblocks-column__name">{ plan.name }</h3>
				) : (
					<RichText
						tagName="h3"
						className="proofblocks-column__name"
						placeholder={ __( 'Plan name', 'proofblocks' ) }
						value={ planName }
						onChange={ ( value ) => setAttributes( { planName: value } ) }
						allowedFormats={ [] }
					/>
				) }
				<div className="proofblocks-column__price-row">
					{ fromProduct( 'price' ) ? (
						<>
							{ plan.regular && <del className="proofblocks-column__price-was">{ plan.regular }</del> }
							{ plan.prefix && <span className="proofblocks-column__price-prefix">{ plan.prefix }</span> }
							<span className="proofblocks-column__price">{ plan.price }</span>
						</>
					) : (
						<RichText
							tagName="span"
							className="proofblocks-column__price"
							placeholder="19"
							value={ price }
							onChange={ ( value ) => setAttributes( { price: value } ) }
							allowedFormats={ [] }
						/>
					) }
					<RichText
						tagName="span"
						className="proofblocks-column__period"
						placeholder={ ( fromProduct( 'price' ) && plan.period ) || __( '/mo', 'proofblocks' ) }
						value={ period }
						onChange={ ( value ) => setAttributes( { period: value } ) }
						allowedFormats={ [] }
					/>
				</div>
				{ fromProduct( 'price' ) && plan.note && <p className="proofblocks-column__plan-note">{ plan.note }</p> }
				<ul className="proofblocks-column__features">
					{ features.map( ( feature, index ) => (
						<li className="proofblocks-column__feature" key={ index }>
							<button
								type="button"
								className="proofblocks-column__feature-toggle"
								onClick={ () => updateFeature( index, { included: ! feature.included } ) }
								aria-label={ __( 'Toggle included', 'proofblocks' ) }
							>
								{ feature.included ? <CheckIcon /> : <CrossIcon /> }
							</button>
							<RichText
								tagName="span"
								placeholder={ __( 'Feature', 'proofblocks' ) }
								value={ feature.text }
								onChange={ ( value ) => updateFeature( index, { text: value } ) }
								allowedFormats={ [] }
							/>
							<Button
								icon="no-alt"
								label={ __( 'Remove feature', 'proofblocks' ) }
								onClick={ () => setAttributes( { features: features.filter( ( _, i ) => i !== index ) } ) }
							/>
						</li>
					) ) }
				</ul>
				<Button
					variant="secondary"
					onClick={ () => setAttributes( { features: [ ...features, { text: '', included: true } ] } ) }
				>
					{ __( '+ Add feature', 'proofblocks' ) }
				</Button>
				<RichText
					tagName="span"
					className={ 'proofblocks-column__cta' + ( ctaText || buttonPlan ? '' : ' is-empty-placeholder' ) }
					placeholder={ buttonPlan ? buttonPlan.buttonText : __( 'Get Started', 'proofblocks' ) }
					value={ ctaText }
					onChange={ ( value ) => setAttributes( { ctaText: value } ) }
					allowedFormats={ [] }
				/>
				{ buttonPlan && ! buttonPlan.available && (
					<p className="proofblocks-column__cta-hint">
						{ __( 'Out of stock right now: visitors see the out-of-stock text instead of this button.', 'proofblocks' ) }
					</p>
				) }
				{ ! ctaText && ! buttonPlan && (
					<p className="proofblocks-column__cta-hint">
						{ __( 'Empty - no button will show on the published page until you type a label here.', 'proofblocks' ) }
					</p>
				) }
			</div>
		</>
	);
}
