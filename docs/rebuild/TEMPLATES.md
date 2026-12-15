# Phase 1 page templates

## Components

| Component | Responsibility |
| --- | --- |
| Layout | Page metadata, first-focus skip link, wordmark, navigation, theme choice, main landmark and contact footer. |
| ProjectList | Ordered thumbnail grid. The index supplies every public entry. Home supplies featured entries. |
| History | Ordered work or education records, including the original role, organisation, period and summary. |
| HistoryHeading | About MDX heading override. Inserts the matching history immediately after each original heading. |

The three static content pages use one route template. It renders their MDX with the block registry and adds the ordered tool list to Stack. Layout accepts `title`, `description`, `noindex` and an optional `image` URL for sharing. A project can pass its thumbnail's `.src`. The default image is the public Orbital thumbnail. Layout owns the single main landmark, so callers provide the page heading and its contents.

## Reflow and interaction

At 48rem the footer, home hero, About teaser and Work Experience split into two columns. The tools move from two to four columns and navigation fits beside the wordmark. Below this point a native Menu disclosure exposes every destination. Only navigation items use the accent for the current page. At 1025px the project grid gains its second column and Stack gains two more columns.

Home sizes the greeting and lead to their content above the availability rule. Side-project rows place the status beside the name and description. On phones the description sits below the name. A right-aligned More Projects link follows the featured cards.

Project captions show the regular-weight title, category and complete muted summary at every width. The thumbnail badge has a translucent surface and accent dot. Fragment destinations have a visible outline. Responsive images have intrinsic dimensions and video thumbnails use the supplied poster.

Work and education records are native disclosures. The first job opens on load. Education starts collapsed. Each summary contains the role, organisation and dates. The expanded card uses a filled surface. Stack uses regular mono names and outlined categories, with a grid row between them for future icons.

The theme script runs before paint, uses the stored choice when available and handles the toggle. Without scripting the switch is hidden and the system preference applies. The current Framer effects, fixed dock, scroll progress and loader are omitted. The footer provides ordinary profile links with their names, the approved availability, email and a back-to-top link. The booking action, forms and CV are omitted by owner decision.

## Visual comparison

Each column covers the light and dark captures at the stated width. The rebuild uses the same Open Sauce Sans and Geist Mono families, white and black page surfaces, yellow mark, inverted accent and grey footer in both sizes. All rebuild captures were taken outside the repository.

| Route | 390px, light and dark | 1440px, light and dark |
| --- | --- | --- |
| Home | The wordmark, Menu, greeting, availability rule and status table retain the mobile sequence. The portrait is absent. Approved positioning and availability change the line breaks. | The greeting and lead sit opposite one another above the availability rule. The hero takes only the space needed by the greeting, lead and availability. Header destinations are text links. The table and featured grid reflect only approved public content. |
| Projects | The opening heading leads into a single stack of rounded thumbnails with status at the lower right. The category precedes the full summary. | Two large thumbnails sit side by side beneath the heading. The image order follows the public collection. The live date-range label has no corresponding page field. |
| About | The biography starts at the top because the live full-width portrait video is unavailable. The email link and both history sections follow the prose. | The biography retains its narrow left column, paragraph breaks and final emphasis. The portrait area is empty. The history includes the imported summaries. |
| Contact | The email sits below the original heading. The live form and its panel are absent. | The heading and email align left. The right of the page stays empty under the email-only decision. |
| Stack | Two tools per row in the original reading order. Tool names and category notes are present. Missing icon artwork makes the rows shorter. | Six tools per row under the introductory heading. The neutral page surface runs behind the tool names and outlined categories. |
| 404 | A tall rounded panel centres the display numeral. Home and Projects are direct links. Both live sentences appear below the numeral. | The inset panel and large numeral retain the live composition. The panel fills the available viewport below the header, with a quieter Projects link beside Back Home. |

The home teaser uses the About summary. The photo strip, portrait media, “What I'm known for”, Playground and tool/profile icon assets are absent from the migrated content. Only public side-project fields reach the page. A masked row contains its mask alone.

## Token gaps

There are no named layout breakpoints, reading measures, thumbnail proportions, dedicated tool-grid surface or theme-switch dimensions. The styles use media queries for reflow, space-token multiples for prose width, a 4:3 thumbnail frame and the existing surface, fill and radius tokens. The browser's theme-colour metadata requires literal light and dark surface equivalents. The standalone favicon uses the browser's system ink.
