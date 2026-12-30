# v2.5.0
##  12/31/2026

1. [](#new)
    * "Your own colour" colours the Classic look too: bar, breadcrumbs, menu, buttons and links. No SCSS needed (#13).
    * The modules `hero`, `features` and `gallery` for modular pages, with the field names of Quark. An existing modular page works as it is (#12).
    * The header scene can be chosen for a single page.
    * Pictures in the text load when somebody gets near them, and room is kept for them, so the text does not jump.
1. [](#improved)
    * "Your own colour" is right below the palettes and its card shows the colour at once.
    * On a clean canvas the menu no longer lies on the photo.
    * A theme update no longer needs a cleared browser cache.
1. [](#bugfix)
    * The plugin "Mermaid Diagrams" reported an error in the Pond look, because it needs jQuery.

# v2.4.1
##  12/27/2026

1. [](#bugfix)
    * A new site showed the Classic look as soon as a colour or any other setting was saved in Grav 2, or with a short settings file. It keeps the Pond look now. Sites on Classic stay on Classic.
    * The login can be read in the dark.

# v2.4.0
##  12/26/2026

1. [](#new)
    * Added `menu_position` (`auto`, `top`, `side`) theme setting matching Vela so start pages, shops, and small sites default to a clean top bar while guides with chapters dock the side menu.
    * Added a compact light/dark toggle button directly in the top bar for non-sidebar pages.
1. [](#improved)
    * Automatically hide the redundant desktop menu button when all top-bar links fit cleanly without submenus, falling back to the drawer whenever links would overflow.
    * Unnumbered the standalone mini-site example folders in `_demo/pages/` and added `menu_position: top` to the starter home page.

# v2.3.2
##  12/26/2026

1. [](#improved)
    * Removed the Pond lab maths worksheets from the bundled demo pages and the "Add a finished page" selector; existing user pages are left untouched on upgrade.
    * Added native MathML styling in Pond CSS for consistent rendering in light and dark mode.

# v2.3.1
##  12/25/2026

1. [](#bugfix)
    * Added a version query string (`?v=2.3.1`) to unpipelined Pond stylesheet so browsers with long cache headers load updated styles immediately after upgrading.
    * Output literal `#rrggbb` in `<meta name="theme-color">` instead of HTML-escaped `&#x23;`.

# v2.3.0
##  12/25/2026

1. [](#new)
    * Added Header scene control (Pond with frog, Calm water without the frog, or Clean canvas) and Typography preset (Friendly rounded, Editorial serif, Clean sans).
    * Added visual color-swatch palette cards in both Grav 1.7 and Grav 2 Admin theme settings.
1. [](#improved)
    * Accurate server-rendered and live-synced mobile browser theme colors (including custom colors), safe-area padding, and native accent colors.
    * Standard Grav theme README and refreshed 1:1 screenshots.
1. [](#bugfix)
    * Constrained the journey stream width and curve cleanly inside the center lane so it no longer overlaps stop photos, text, or code blocks on desktop, tablet, or phone.
    * Removed unused Gulp, SCSS, source maps, duplicate unminified CSS, and hidden stream-frog canvas elements while keeping Classic CSS intact for v1 upgrades.

# v2.2.1
##  12/24/2026

1. [](#improved)
    * Nested and larger non-shop sites now dock the side menu automatically on desktop screens.
    * Calmer pond: removed tadpoles, fireflies, the automatic load jump, and the second scroll-chasing frog; the pond frog now jumps only when clicked/tapped and rests at zero idle CPU.
1. [](#bugfix)
    * Preserve the Classic layout automatically when upgrading an existing v1 config file that has no `look` key.
    * Fix double-escaped Google Maps Directions URLs (`https&#x3A;...` 404 bug) on shop pages and the mobile contact bar.

# v2.2.0
##  12/24/2026

1. [](#new)
    * The start page is designed from your text. The first heading is the big title, every other heading becomes a section, lists turn into lily pads, numbered lists into a stream. A frog sits where your photo will be.
    * Drop a photo on the start page and it is the big photo.
    * Your own colour: pick one, and water, flowers, buttons and links follow.
    * "Add a finished page" in the theme settings: hair salon, juice bar, noodle shop, watch shop, pottery, travel, dance school, maths worksheets or a guide, with photos, as the start page if you like.
1. [](#improved)
    * Photo, sentence and colours of a page are on the first tab, next to the text.
    * Theme settings start with name, logo and colours.
    * Sites on 2.0 and 2.1 keep their start page, "Start page in sections" switches it on.
1. [](#bugfix)
    * Hint boxes of Grav 1.7 are readable, also in the dark.

# v2.1.1
##  12/24/2026

1. [](#improved)
    * Rename a worksheet once. Its menu, tile and chapter links now follow the title.

# v2.1.0
##  12/24/2026

1. [](#new)
    * Pond lab, three printable maths worksheets with fold-out answers.
1. [](#improved)
    * Pond uses a native menu with expandable chapters, breadcrumbs and links between lessons.
    * Clearer reading layouts, page headers and forms. A title, a colour and an optional link are enough for a new homepage.
    * Print reading pages without the menu, large cover or closed answers.

# v2.0.0
##  12/23/2026

1. [](#new)
    * Pond draws lily pads from each title. Choose a frog, nine colour palettes and a light or dark appearance.
    * Shop window pages combine products, prices, a timeline, photos and opening hours. Add contact details to enable calls and WhatsApp orders.
    * Seven example businesses and an illustrated frog guide. Each can have its own navigation.
1. [](#improved)
    * The new look serves Rubik locally. Package upgrades from Rana 1 select Classic to preserve the old layout.

# v1.0.9
##  12/23/2026

1. [](#improved)
    * Parent pages routable in menu: the arrow now shows the subpages, the name opens the page. No more reopening the menu on small screens to get to a subpage
1. [](#bugfix)
    * Theme updates no longer overwrite `css/custom.css`. The file is not included anymore, just create it if you need it
    * Grav 2: saving the theme settings in the admin could switch off "Desktop friendly mode" and "Parent pages routable"
    * Screen readers: the focus stays in the menu after opening it, and pages without subpages are no longer announced as collapsed

# v1.0.8
##  12/23/2026

1. [](#bugfix)
    * The search page no longer scrolls sideways

# v1.0.7
##  12/23/2026

1. [](#improved)
    * The demo moved to https://demo.matthiasdanzinger.at/rana

# v1.0.6
##  12/23/2026

1. [](#improved)
    * Tested with Grav 2 and declared compatibility with Grav 1.7 and 2
1. [](#bugfix)
    * The menu can be opened, used and closed with the keyboard (Tab, Enter/Space, Escape)
    * Links in the menu show a visible keyboard focus
    * Fixed escaped `aria-expanded` attributes in the menu when Twig autoescape is on (the Grav default)
    * Fixed empty `lang` attribute on sites without configured languages
    * Added accessible names to the home, search and menu buttons
    * Fixed broken homepage, issue tracker and readme links

# v1.0.5
##  02/23/2025

1. [](#bugfix)
    * Fixed changelog parsing error

# v1.0.4
##  02/23/2025

1. [](#bugfix)
    * Renamed module

# v1.0.3
##  02/23/2025

1. [](#bugfix)
    * Added required fields in blueprints.yaml

# v1.0.2
##  02/23/2025

1. [](#new)
    * Added modular page functionality

# v1.0.1
##  04/04/2021

1. [](#bugfix)
    * Fixed twig autoescape issues on fresh installation

# v1.0.0
##  04/21/2019

1. [](#new)
    * Prepared for release
