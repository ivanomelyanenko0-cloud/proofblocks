=== ProofBlocks – Pricing Table, Call to Action & Counter Blocks ===
Contributors: lukystile
Tags: pricing table, call to action, countdown timer, animated counter, gutenberg blocks
Requires at least: 6.5
Tested up to: 7.2
Stable tag: 1.5.0
Requires PHP: 7.4
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Pricing table, call to action banner, animated counter and countdown timer blocks for Gutenberg. No page builder; assets load only where used.

== Description ==

Pricing plans, a promo banner, a "10,000+ happy customers" counter: these are the sections that turn visitors into buyers. Usually that means installing a heavy page builder or a 40-block bundle you'll never use.

**ProofBlocks gives you exactly those three blocks, done properly, inside the editor you already use.**

**ProofBlocks** adds a pricing table block, a call to action (CTA) banner block and an animated counter block with a countdown timer to the WordPress block editor (Gutenberg). Build pricing plans, promo banners and social-proof numbers in the Post Editor or the Site Editor with no page builder, and keep your pages fast: each block's CSS and JS load only on the pages that use it.

**[Try the live demo](https://founder.cognitolab.net/proofblocks-demo/index.html)**: a real WordPress site with a Pricing Table, Banner and Counter already published. No install needed.

= Pricing table, CTA and counter blocks =

**Pricing Table**
A responsive pricing table: plan columns with a name, price and billing period, a feature list, and a CTA button per plan (with an optional new-tab link). Each column is its own native block, so you can reorder, duplicate or restyle plans individually. You can highlight your best plan with a custom badge and a border glow, ribbon or scale effect.

* **WooCommerce pricing table** (optional): point a plan at a product and its name, price and button come from WooCommerce. While the product is on sale the plan shows the sale price with the regular one struck through; the button puts the product in the cart and opens the cart or the checkout; when it sells out, the button turns into "Out of stock" (or your own text). Change the price in WooCommerce and every pricing table follows, even on cached pages.

**Banner / CTA**
A call to action banner with an image, heading, text and button, for promotions, announcements, lead magnets or product launches. You can put the image on the left, right or top, and align the text left or centre.

* **Banner from a WooCommerce product** (optional): pick a product, or let the banner use the product of the page or product template it sits on, and it takes the product's name, short description, main image and link. Choose which parts come from the product; the rest stays yours. When the product changes, the banner follows. No prices or stock in the banner, so a cached page never shows an old price.

**Counter / Countdown**
Two blocks in one:

* **Counter**: a number that counts up when it scrolls into view, with a prefix and suffix (`$`, `+`, `%`), adjustable speed, a label and an optional icon. Good for social proof such as customers served, projects shipped or years in business.
* **Countdown**: a live countdown timer to any date, with your own message once it expires. Good for sales, launches and early-bird deadlines.
* **Daily order cut-off**: "Order within 3:12:45 for same-day dispatch". Set the cut-off time, your working days and days off; the timer runs in your store's time zone, whatever the visitor's, and moves on to the next working day by itself.
* **Time since**: "On the market for 12 years 4 months", counted from a date you pick, in years, months, days or down to the minute. It stays correct by itself, in the visitor's language.
* **WooCommerce sale countdown** (optional): count down to when a product's sale really ends, read straight from the product (or one of its variations) instead of a date you type in. When the sale ends or changes, the countdown follows, even on cached pages. When there's no running sale, the block hides itself or shows your expired text. It never invents a deadline.
* **WooCommerce stock counter** (optional): show how many of a product (or one variation, or all variations together) are really left, e.g. "Only 7 left". It follows your stock, even on cached pages. When stock isn't tracked or the product sells out, the block hides itself or shows your own text, such as "Sold out". It never invents a number.
* **WooCommerce sales and reviews counters** (optional): show how many of a product have really sold ("1,240 sold"), how many reviews it has, or its average star rating with stars ("4.8 ★★★★★"), straight from WooCommerce. They follow the product even on cached pages. A product with no sales or reviews yet gets your fallback (hidden, or a text such as "Be the first to review") instead of a zero.

= Looks good in one click =

* **4 design presets** (Minimal, Bold, Corporate, Playful) that set a matching style in one click. Everything stays editable afterwards.
* **8 colour presets** shared across all three blocks, so your pricing table, banner and counters always match.
* **Card shapes and styles**: sharp, rounded or pill corners, with flat, bordered or shadow cards.
* **Typography**: use your theme's font or pick sans-serif, serif, monospace or bold condensed, plus normal, bold, uppercase or italic text styles.
* **Entrance animations**: fade in or slide up as the block scrolls into view.

= Built light =

* **No page builder.** These are real Block Editor blocks that work in the Post Editor and the Site Editor (block themes).
* **Assets load only where they're used.** A page without a ProofBlocks block loads none of its CSS or JS.
* **No external services and no tracking.** Nothing leaves your site.
* **Your content is safe.** Block content is stored as standard post content. If you ever deactivate the plugin, the text stays in your pages.
* **Developer-friendly.** A documented set of filters and actions lets you add colour sets, banner layouts, counter icons and custom markup.

= Want more? =

If you need more plan columns, premium gradients with an animated "popular" badge, a monthly/yearly price toggle, video or parallax banners, extra banner layouts or odometer-style counters, those are available in **[ProofBlocks Pro](https://cognitolab.net/products/proofblocks)**, a separate optional add-on.

== Source code ==

The editor and front-end scripts in the `build/` folder are compiled from the human-readable source in the plugin's public repository:
https://github.com/ivanomelyanenko0-cloud/proofblocks

To build it yourself, run `npm install` and then `npm run build` (uses `@wordpress/scripts`).

== External services ==

This plugin does not connect to any external service. No data leaves your site. All block content is stored in your own WordPress database as standard post content, like any other block.

== Installation ==

1. Install ProofBlocks from **Plugins → Add New**, or upload the `proofblocks` folder to `/wp-content/plugins/`.
2. Activate the plugin through the **Plugins** screen.
3. Open any post or page in the Block Editor (or the Site Editor) and search for "Pricing Table", "Banner" or "Counter" in the block inserter.
4. Pick a design preset in the block's Style panel and start editing.

== Frequently Asked Questions ==

= Can I make a pricing table from WooCommerce products? =

Yes. Select a plan, open its **WooCommerce product** panel, choose "A WooCommerce product" and pick one. Tick what comes from the product: the plan name, the price, the button. The feature list, badge and billing period stay yours. A product with several prices shows "From" the lowest one, and its button opens the product page, where the options are chosen. If the product is deleted or unpublished, the plan hides itself or shows what you typed, as you prefer.

= Will a cached page show an old price? =

No. The page is built with the current price, and for visitors the block then asks your site whether the product changed since. If the price, sale, stock or name is different, the plan is corrected on the spot.

= Can a banner show a WooCommerce product? =

Yes. In the Banner's **Content source** panel choose "A WooCommerce product", then pick one, or leave it empty to use the product of the page or product template the banner is on. Tick which parts come from the product (name, short description, image, button link). If the product is deleted, unpublished or hidden from the catalog, the banner shows what you typed, or hides itself if you prefer.

= How do I add a pricing table in WordPress without a page builder? =

Install ProofBlocks, open a post or page in the block editor, add the **Pricing Table** block and pick a design preset. Each plan is its own column block, so you can add, reorder or duplicate plans and mark one as "Popular".

= Is there a countdown timer block? =

Yes. The Counter / Countdown block can count down to any date, or, with WooCommerce, to the real end of a product's sale. It can also work as an animated number counter that counts up when it scrolls into view.

= Can the countdown restart every day, like "order by 4 pm for same-day dispatch"? =

Yes. Choose "A daily cut-off" under "Count down to", set the time and tick your working days. Add days off one per line: 2026-12-31 for a single date, 12-25 for the same day every year. The cut-off uses your site's time zone (Settings → General), and the next few weeks of cut-offs are built into the page, so a cached page still rolls over at the right moment.

= Do I need WooCommerce? =

No. WooCommerce is only needed for the options that read a product: plans, banners and counters. Without it, every block works as usual and those options simply aren't offered.

= Will the sale countdown or stock counter be wrong on a cached page? =

No. The page loads with the sale end date and stock it was cached with, and the block then checks your site for the current values and corrects itself if the sale or stock changed since.

= My store hides stock amounts. Will the stock counter show them? =

No. If WooCommerce → Settings → Products → Inventory → "Stock display format" is set to never show the amount, ProofBlocks respects that: the stock counter shows its fallback instead, and the block editor tells you why.

= Is the free version limited? =

No. All three blocks and every feature listed in the description work without restrictions. ProofBlocks Pro is an optional add-on for extra layouts and effects.

= Does this work with the Site Editor and block themes? =

Yes. All three blocks work in both the Post Editor and the Site Editor.

= Does this plugin slow down my site? =

No. Each block's CSS and JS is loaded only on pages where that block is actually present, using the Block Editor's built-in asset loading.

= Can I make the blocks match my brand? =

Yes. Start from one of the 8 colour presets and 4 design presets, then adjust shape, card style, font and text style per block. Developers can register their own colour sets through a filter.

= What happens to my content if I deactivate the plugin? =

The block content stays in your pages as standard HTML and doesn't disappear. It loses its styling until the plugin is reactivated, which is standard Block Editor behaviour.

= Does uninstalling delete anything? =

By default, nothing. If you want the plugin's settings removed when you delete it, turn that on under **Settings → ProofBlocks**. Block content in your pages is never removed either way.

== Screenshots ==

1. A Pricing Table on the front end: three plans with a highlighted "Popular" column.
2. The same Pricing Table with the Playful preset: pill buttons, shadowed cards and a corner ribbon.
3. A Banner / CTA block with an image, headline and button.
4. Counter blocks showing key numbers, each with an icon and label.
5. Building a Pricing Table in the Block Editor: design presets, colors, corners and card style in the sidebar.
6. Plans taken from WooCommerce products: name, price and sale price follow the product, and the button adds it to the cart.
7. A Countdown block above a Banner filled in from a WooCommerce product.
8. Choosing the WooCommerce product a plan comes from.

== Changelog ==

= 1.5.0 =
* New: Pricing Table plans can follow a WooCommerce product. The plan's name, price, sale price (with the regular price struck through), button and out-of-stock state come from the product. Choose which of them do; the rest stays what you type.
* The button adds the product to the cart and opens the cart or the checkout, or opens the product page. Reloading the cart afterwards doesn't add the product a second time.
* Prices, sales and stock are re-checked on page load, so they stay right on cached pages. Prices follow the shop's own tax display.
* When there is no product to show (WooCommerce off, product deleted or unpublished), the plan hides or shows what you typed.
* For developers: `proofblocks_wc_plan` and `proofblocks_pricing_column_product` filters, a `proofblocks:plan` browser event, and `plan` in the `proofblocks/v1/wc-product/{id}` response.
* Existing pricing tables are unchanged.

= 1.4.0 =
* New: the Banner can take its content from a WooCommerce product: name, short description, main image and a button that links to the product. Pick a product or use the current one in product templates and Query Loops; choose which parts come from the product.
* When there is no product to show (WooCommerce off, product deleted, unpublished or hidden), the banner shows your own content or hides, as you choose.
* For developers: `proofblocks_banner_product_fields` filter to supply banner copy for a product (heading, text, cta_text, cta_url, image_id, source). The `proofblocks/v1/wc-product/{id}` endpoint now also returns the banner content.
* Existing banners are unchanged.

= 1.3.0 =
* New: Counter "Time since" mode. Shows how long ago a date was ("12 years 4 months"), in years and months, years only, months, days, or days, hours and minutes. It keeps itself up to date and is written in the visitor's language.
* New: daily cut-off countdown. Counts down to a fixed time every working day ("order by 4 pm"), skips the days you choose as days off, and moves on to the next working day after the cut-off. It always uses your site's time zone.
* For developers: the Counter's number sources can be extended. A plugin adds its source with the `proofblocks.counter.numberSources` and `proofblocks.counter.sourceControls` editor filters and answers `proofblocks_counter_source_value` in PHP; settings go in the new `sourceSettings` attribute.
* Fix: markup an extension adds to a Counter no longer loses amounts written with a dollar sign ("$351").

= 1.2.0 =
* Counter can now show three more real numbers from a WooCommerce product: units sold, number of reviews, and average star rating. Pick them under "Number to show".
* Units sold and the review count count up like a normal counter; the average rating keeps its decimal (in your site's number format) and can show five stars filled to the rating. The stars are decorative: screen readers read the number.
* Nothing sold or reviewed yet means no number: the block hides itself or shows a text of your choice. It never shows "0 sold".
* All three are re-checked live on page load, so they stay correct on cached pages.
* Units sold isn't public in WooCommerce, so ProofBlocks only reveals it for a product a published Counter shows: the counter's request carries a signature the site checks. Review counts and ratings follow WooCommerce's own settings: turn reviews or star ratings off there, and these counters show their fallback.
* For developers: the `proofblocks/v1/wc-product/{id}` endpoint now also returns `reviews`, `rating`, `ratingText` and (with a valid signature, or for editors) `sold`, and a `proofblocks:livevalue` event fires whenever one of these counters' value is set.

= 1.1.1 =
* Counter can now show how many of a WooCommerce product are really left in stock. Pick a product (or leave it empty to use the product the block is on), and optionally a single variation. For a variable product, the default is all variations added together.
* When there's no stock count (stock not tracked, sold out, a variation without stock tracking, or WooCommerce inactive), the block hides itself or shows a text of your choice, e.g. "Sold out". It never falls back to a made-up number.
* The stock is re-checked live on page load, so the counter stays correct on cached pages. It's shown as is, without the count-up animation.
* Respects WooCommerce's "never show stock amounts" setting.
* For developers: the `proofblocks/v1/wc-product/{id}` endpoint now also returns `stock`, and a `proofblocks:stock` event fires whenever a stock counter's value is set.

= 1.1.0 =
* Countdown can now count down to when a WooCommerce sale ends, taken from the product's own sale schedule. Pick a product (or leave it empty to use the product the block is on), and optionally a single variation. For a variable product, the default is whichever variation's sale ends first.
* When there's no running sale with an end date (not on sale, no end date, sale not started yet, or WooCommerce inactive), the block hides itself or shows its expired text, your choice. It never falls back to a made-up date.
* The sale end date is re-checked live on page load, so the countdown stays correct on cached pages.
* Declares compatibility with WooCommerce's High-Performance Order Storage and Cart/Checkout blocks (ProofBlocks doesn't touch orders or checkout).
* For developers: new `proofblocks_counter_wrapper_attributes` filter and a `proofblocks:countdown` event fired whenever a countdown's target date is set.

= 1.0.2 =
* Fixed the Wide/Full alignment set on a Pricing Table or Banner in the editor being ignored on the frontend - both blocks now keep their `alignwide`/`alignfull` class.
* Fixed the Banner being 64px wider than its container (its padding was added on top of its width), which pushed it out of line with the surrounding content and past the Wide/Full width.
* Fixed a long Counter number being split across two lines mid-digit when the Counter sits in a narrow column (for example inside a Columns block).
* New "Position" control for the Counter block (Left/Center/Right), measured from the edges of your theme's content column so it lines up with the text and blocks around it. Previously the Counter sat at the far left of the full page width with no way to change that.
* Fixed the Counter block shipping with no CSS at all (editor or frontend) - its build entry point never imported its own stylesheet, so an unstyled Counter (most visible with Pro's "ring" style, which stretched to an enormous unconstrained square) fell back to browser defaults instead of the block's real layout.
* Refreshed the Minimal, Bold, Corporate, and Playful design presets to match new reference mockups: Minimal now uses Rounded corners with a Bordered card (previously Sharp/Flat); Corporate now uses the Serif font; Playful now uses the Rose Pink color preset (previously Royal Purple) for a warmer, on-mockup palette.
* Design presets now also set the Banner's image layout and the Counter's icon position, so one click matches the reference composition (image-left/beside-number for Minimal and Corporate, image-top/above-number for Bold and Playful) instead of leaving those two controls untouched.
* Applying the Playful preset to a Pricing Table now switches every "Popular" column to the Ribbon highlight style (matching its mockup's corner ribbon); the other three presets keep the Border glow badge.

= 1.0.1 =
* First public release.
* Blocks: Pricing Table (with Pricing Column), Banner / CTA, Counter / Countdown.
* 8 shared colour presets and 4 one-click design presets (Minimal, Bold, Corporate, Playful).
* Card shape (Sharp/Rounded/Pill) and card style (Flat/Bordered/Shadow) controls.
* "Popular plan" highlight: border glow, ribbon or scale, with custom badge text.
* Banner layouts (image left, right or top) with left/centre text alignment.
* Counter: 8-icon picker, icon position, prefix/suffix, adjustable duration; Countdown with custom expiry message.
* Entrance animations, font choice and text style presets for all three blocks.

= 1.0.0 =
* Initial release.