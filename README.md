# Rana Theme

**Rana** is a flexible [Grav](https://getgrav.org/) theme for small businesses, portfolios, guides, and blogs. Every page title generates its own lily-pad header, or switch to Calm water or a Clean canvas for a quiet editorial layout. Existing Rana 1 sites stay on Classic automatically when upgraded.

Demo: [demo.matthiasdanzinger.at/rana](https://demo.matthiasdanzinger.at/rana)

## Features

- Generative lily-pad headers with three scene modes: **Pond with frog**, **Calm water**, and **Clean canvas**.
- Nine built-in palettes plus **Your own colour** (OKLCH-derived readable tones), with automatic light/dark mode and matching mobile browser chrome.
- Three typography presets (**Friendly rounded**, **Editorial serif**, **Clean sans**).
- One-page **Shop window** template with products, prices, timeline, gallery, opening hours, and mobile call/WhatsApp bar.
- Start pages built directly from headings and lists, plus one-click starter pages inside Admin.
- Modular pages with the modules `hero`, `features`, `gallery` and `text` of Quark.
- Compatible with Grav 1.7 and Grav 2.0.

## Installation

### GPM Installation (Preferred)

```bash
bin/gpm install rana
```

### Manual Installation

Download the latest release ZIP, extract it to `user/themes/rana`, and set `theme: rana` in `user/config/system.yaml`.

## Updating

```bash
bin/gpm update rana
```

Put custom CSS overrides in `user/themes/rana/css/custom.css` so updates never overwrite them.

## Configuration

Open **Themes → Rana** in Grav Admin to choose your palette (visual swatch cards), header scene, typography, light/dark preference, menu layout, or add a ready-made starter page.

**Your own colour**, right below the palettes, colours the whole site. In Classic too.
