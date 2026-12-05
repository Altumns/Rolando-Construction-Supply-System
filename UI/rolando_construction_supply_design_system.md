---
name: "Rolando Construction Supply"
description: "Clean, high-legibility industrial ecommerce and operations design system built around authoritative blue, restrained orange accents, and effortless navigation for all users."
---

## Overview

Rolando Construction Supply is an industrial hardware, tools, and building materials platform serving both everyday homeowners and contractors as well as store owners, counter assistants, and delivery drivers. The visual language is **Corporate / Modern Industrial**: crisp white surfaces on a cool slate canvas, structured 1px borders, generous touch targets, and plain-spoken labels so non-tech-savvy and older shoppers or staff can navigate every task without guesswork.

Blue is the unmistakable primary anchor across navigation, primary actions, and active states—matching the Rolando Construction Supply emblem—while industrial orange is reserved sparingly for urgent stock alerts, secondary highlights, and key promotional callouts.

## Colors

The palette pairs a deep, trustworthy industrial blue (`primary: #1D5BB8`) with crisp white surfaces (`#FFFFFF`) on a cool slate background (`#F8FAFC`). High-contrast `#0F172A` primary text and `#64748B` secondary text ensure effortless reading. Industrial orange (`#EA580C`) is used strictly as a restrained accent so blue always leads the visual hierarchy.

```yaml
colors:
  primary: "#1D5BB8"
  on-primary: "#FFFFFF"
  primary-hover: "#004395"
  primary-container: "#D8E2FF"
  on-primary-container: "#001A42"
  primary-tint: "#EDF0FF"
  industrial-accent: "#EA580C"
  accent-container: "#FFEDE7"
  on-accent-container: "#7F2B00"
  background: "#F8FAFC"
  surface: "#FFFFFF"
  surface-subtle: "#F1F5F9"
  on-surface: "#0F172A"
  on-surface-muted: "#64748B"
  border: "#E2E8F0"
  border-strong: "#CBD5E1"
  success: "#16A34A"
  success-container: "#DCFCE7"
  on-success-container: "#003914"
  warning: "#D97706"
  warning-container: "#FEF3C7"
  on-warning-container: "#4D2600"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#690005"
```

## Typography

**Schibsted Grotesk** delivers clean, geometric-grotesque authority for headings and section titles, while **Lato** provides warm, open-counter legibility for body copy, form labels, and table rows—ideal for older and non-technical users. **Source Code Pro** handles SKUs, order numbers, prices, and stock quantities with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Schibsted Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Schibsted Grotesk"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Schibsted Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Schibsted Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Schibsted Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Lato"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Lato"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Lato"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop portals (Customer Shop and Owner/Assistant portals) use a **Fixed-Max-Width 12-Column Grid** (`max-w-7xl` / `1280px`) with generous `24px` page margins and `16px`–`24px` gutters. The Owner portal pairs a persistent `260px` left sidebar with a spacious main workspace. All interactive targets (buttons, nav links, inputs, quantity steppers) maintain a minimum `44px` height so older users can tap or click comfortably.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **clean surface separation and crisp 1px borders** (`#E2E8F0`) rather than heavy drop shadows. White cards (`#FFFFFF`) sit cleanly on the `#F8FAFC` slate canvas. Interactive cards and dropdowns use a subtle ambient shadow on hover/focus (`0 2px 8px rgba(15, 23, 42, 0.06)`), while active navigation items use a high-contrast `#D8E2FF` blue tint with `#001A42` text.

## Shapes

Corners are **practical and sturdy**: `8px` (`DEFAULT`) for buttons, inputs, and table containers, `12px` (`md`) for cards and panels, and `9999px` (`full`) for status pills and step badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are immediate and predictable so nothing disorients older or non-technical users. Hover and focus states respond in `120ms`; drawers or modals enter in `200ms` with smooth deceleration. No decorative loops or parallax effects.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Plain-spoken, helpful, and direct. Use everyday words ("Add to Cart", "Low Stock Alert", "Check Order Status") rather than technical jargon ("SKU Synchronization", "Fulfillment Pipeline").
- **Icon + Text pairing:** Every navigation item, action button, and status badge pairs an icon with a clear text label—never icon-only controls.
- **Numbers & currency:** Format currency consistently in Philippine Peso (`₱1,250.00`) or standard decimal format with `tabular-nums`, and pair stock counts with clear units (`bags`, `pcs`, `lengths`, `boxes`).
- **Accessibility & Do's/Don'ts:**
  - Do keep blue (`#1D5BB8`) visually dominant over orange (`#EA580C`).
  - Do keep body text at `15px`–`17px` and button targets at least `44px` tall.
  - Don't hide primary actions in overflow menus or use cryptic abbreviations without labels.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
