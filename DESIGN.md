---
name: Graphite Noir
colors:
  surface: '#17191f'
  surface-dim: '#0f1117'
  surface-bright: '#30343d'
  surface-container-lowest: '#0b0d12'
  surface-container-low: '#14161d'
  surface-container: '#1a1d24'
  surface-container-high: '#20242c'
  surface-container-highest: '#2a2f3a'
  on-surface: '#e6e8ee'
  on-surface-variant: '#b8beca'
  inverse-surface: '#e6e8ee'
  inverse-on-surface: '#22262f'
  outline: '#7f8794'
  outline-variant: '#2b303b'
  surface-tint: '#9aa0aa'
  primary: '#3a3d45'
  on-primary: '#ffffff'
  primary-container: '#2a2d34'
  on-primary-container: '#e6e8ee'
  inverse-primary: '#6d737d'
  secondary: '#b8beca'
  on-secondary: '#17191f'
  secondary-container: '#2f333c'
  on-secondary-container: '#e6e8ee'
  tertiary: '#c8f2dd'
  on-tertiary: '#102117'
  tertiary-container: '#20382b'
  on-tertiary-container: '#def7e9'
  error: '#ffb8b0'
  on-error: '#690005'
  error-container: '#4d1718'
  on-error-container: '#ffdad6'
  primary-fixed: '#e7e9ff'
  primary-fixed-dim: '#c4ceff'
  on-primary-fixed: '#0b1648'
  on-primary-fixed-variant: '#33406f'
  secondary-fixed: '#e5ebff'
  secondary-fixed-dim: '#bfcbff'
  on-secondary-fixed: '#06164b'
  on-secondary-fixed-variant: '#33406f'
  tertiary-fixed: '#def7e9'
  tertiary-fixed-dim: '#c1e8d2'
  on-tertiary-fixed: '#071d10'
  on-tertiary-fixed-variant: '#244531'
  background: '#0f1117'
  on-background: '#e6e8ee'
  surface-variant: '#2a2f3a'
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-xs:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0em
  mono-label:
    fontFamily: monospace
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.02em
  button:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  gutter: 12px
---

## Brand & Style

This design system is built on **calm technical clarity** and should feel close to Cursor's dark interface: compact, editor-native, low chrome, and focused on the conversation/workspace. It avoids saturated accent color and relies on graphite, charcoal, and controlled contrast.

The aesthetic follows a **Cursor-like Technical** movement:
- **Clarity over Severity:** Every element serves a functional purpose, but controls should feel inviting and readable.
- **Progressive Density:** Dense information is allowed in logs and tables, while navigation, forms, and decision points get more breathing room.
- **Editor Monochrome:** Near-black surfaces remain dominant, with graphite panel separation instead of heavy outlines or bright accent colors.
- **Tactile Assistance:** Hover, focus, active, and selected states should clearly communicate what the user can do next.

## Colors

The palette is anchored in Cursor-like charcoal and graphite neutrals to reduce eye strain while preserving a focused IDE-like environment.

- **Backgrounds:** The primary canvas is `#0F1117`. Secondary panels use `#17191F`, with interactive surfaces at `#20242C`.
- **Accents:** Primary actions use graphite fills (`#3A3D45`) with white text. Active states, focus rings, progress, and running indicators use brighter neutral gray (`#A3A8B2`) rather than saturated color.
- **Borders:** Most separation uses a low-contrast border (`#2B303B`); important approval or modal surfaces use `#454B58`.
- **Typography Contrast:** Primary information uses warm off-white; metadata uses medium gray for legibility without visual noise.

## Typography

This design system utilizes **Inter** for its neutral, systematic clarity. The type scale is intentionally small to accommodate high-density layouts.

- **Scale:** Headlines are kept modest to maintain a flat hierarchy. The standard body size is 13px, optimized for readability in technical contexts.
- **Monospace Integration:** While the primary UI uses Inter, code snippets, IDs, and tabular data should use a system monospace font to reinforce the technical narrative.
- **Weight:** Use `Medium (500)` for interactive elements and `Semi-Bold (600)` only for major section headings.

## Layout & Spacing

The layout philosophy still follows a **Modular Panel** approach, but panels should feel like grouped work areas instead of rigid cages.

- **Panel System:** The UI is divided into clear panels. Use 1px borders for structure, and add subtle panel radius where panels are not flush against the viewport edge.
- **Spacing Rhythm:** A 4px base unit remains. Standard padding is `10px` for compact controls and `14px-16px` for decision surfaces, forms, and cards.
- **Alignment:** Keep strong vertical and horizontal alignment, but avoid overly cramped control clusters. Approval cards, prompt input, and empty states should get extra space.

## Elevation & Depth

This system uses minimal depth. Hierarchy is achieved through **Tonal Layering**, **Hairline Borders**, and very subtle focus elevation:

- **Tier 1 (Base):** `#0F1117` (the main workspace).
- **Tier 2 (Sidebar/Panels):** `#17191F` (sidebars and panels).
- **Tier 3 (Active/Hover):** `#20242C` (interactive and selected states).
- **Separation:** Use a 1px solid border (`#2B303B`) for most structure. Approval cards, popovers, and focused forms may use a slightly brighter border (`#454B58`) and a soft ring, but avoid heavy shadows.

## Shapes

The shape language is **technical with softened edges**.

- **Corners:** Use `5px` radius for buttons, inputs, chips, and cards. Use `6px` radius for standalone panels and important decision surfaces.
- **Flush Edges:** Panels that touch the viewport edge may stay square on the outside edge to preserve the app-shell feel.
- **Exceptions:** Avatars and human identity surfaces may use `10px-12px` radius.

## Components

- **Buttons:**
    - *Primary:* Graphite fill with white text. It should feel native to a dark editor, never like a light-theme button pasted into a dark surface.
    - *Secondary:* Slightly filled surface with a 1px `#2B303B` border.
    - *Ghost:* No border by default, transitions to `#20242C` on hover.
- **Input Fields:** Use a filled `#14161D` background, 1px border, and a neutral gray focus ring/border. Placeholder text should be readable, not invisible.
- **Chips/Labels:** Small, 12px mono-text with softened pill corners and restrained color fills.
- **Lists:** Preserve dense rows for logs and tables, but use clearer hover backgrounds and a 2px graphite active indicator.
- **Tabs:** Use two tab tiers when needed: high-level session tabs for parent/subagents, and lower-level content tabs for stream/plan/files. Active tabs use subtle filled backgrounds plus a neutral underline.
- **Scrollbars:** Thin (6px), dark gray (`#39404D`), visible on hover.