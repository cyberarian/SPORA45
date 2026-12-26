---
name: SPORA 45 Design System
mode: dark-only
colors:
  canvas: "#070709"
  surface: "#0c0c11"
  surfaceElevated: "#14141c"
  borderHairline: "rgba(242, 240, 235, 0.14)"
  borderStrong: "rgba(242, 240, 235, 0.28)"
  inkPrimary: "#f2f0eb"
  inkSecondary: "#d4d1c8"
  inkMuted: "#9b98a1"
  accentCrimson: "#dc2626"
  accentCrimsonHover: "#b91c1c"
  accentCrimsonText: "#f87171"
  accentCrimsonLight: "#fca5a5"
  accentAmber: "#d97706"
  accentAmberLight: "#fde68a"
  accentAmberText: "#fcd34d"
  accentSky: "#38bdf8"
  accentSkyLight: "#bae6fd"
  inkMutedAlt: "#a1a1aa"
  inkBorderLight: "#e4e4e7"
  inkSecondaryAlt: "#d4d4d8"
typography:
  display: "'Barlow Condensed', sans-serif"
  body: "'Plus Jakarta Sans', sans-serif"
  mono: "'IBM Plex Mono', monospace"
  scale:
    displayHero: "clamp(2.75rem, 4.5vw, 3.75rem)"
    displayModal: "clamp(1.75rem, 2.5vw, 2.25rem)"
    body: "0.9375rem"
    meta: "0.75rem"
    micro: "0.5rem"
    caption: "0.5625rem"
    metaXs: "0.625rem"
    metaSm: "0.6875rem"
spacing:
  unit: "4px"
  containerPaddingMin: "16px"
  touchTargetMin: "40px"
radii:
  sharp: "0px"
  subtle: "2px"
motion:
  settleCurve: "cubic-bezier(0.16, 1, 0.3, 1)"
  routineDuration: "180ms"
---

# SPORA 45 — Design Specification

## Visual Thesis
Rooted in 1945–1949 Indonesian Independence lithographs, wall slogans, and salvaged newsprint broadsides: deep obsidian ground (`{colors.canvas}`), aged newsprint bone ink (`{colors.inkPrimary}`), and disciplined vermilion/crimson accent (`{colors.accentCrimson}`) reserved strictly for active states, primary actions, and transmission filaments.

## Accessibility & Contrast Floor
- Every text token on `{colors.canvas}`, `{colors.surface}`, and `{colors.surfaceElevated}` satisfies WCAG AA (>= 4.5:1 for body and metadata, >= 3:1 for large display headings).
- Minimum muted ink is `{colors.inkMuted}` (`#9b98a1`, > 6.3:1 on `{colors.surface}`).
- All interactive buttons and form controls enforce a `>= 40px` hit target, explicit `focus-visible` outlines, dynamic `prefers-reduced-motion` responsiveness, and native HTML semantics (`<dialog closedby="any">`, `<search>`, `<output>`, `inert`, `aria-live`, WAI-ARIA `tablist`/`tabpanel` keyboard navigation).

## Component Specifications
- **Viewport Overlay:** Single minimal top-left wordmark (`h1`) + single collapsible bottom dock (`BottomDock`, defaulting collapsed on narrow `< 640px` viewports to keep fixed UI compact). Never float competing panels across the central 3D field.
- **Modals (`NativeDialog`):** Built exclusively on native HTML `<dialog>` using `.showModal()`, `closedby="any"`, native `::backdrop`, `@starting-style` + `allow-discrete` transitions, and automatic Escape + focus restoration.
- **Metadata:** Rendered as unboxed inline monospace text separated by middots (`·`) with `font-variant-numeric: tabular-nums`. Zero static pill capsules or nested double-bordered thumbnail boxes.
- **Media:** All photographic/scan archival plates served in AVIF with explicit intrinsic dimensions, `decoding="async"`, `referrerPolicy="no-referrer"`, unique `useId()`-scoped SVG patterns, and bespoke SVG woodcut fallbacks.
- **Scroll & Touch Ergonomics:** Standard `scrollbar-width: thin`, `scrollbar-color`, `scrollbar-gutter: stable`, `overscroll-behavior: contain`, and `touch-action: none` on the interactive WebGL canvas mount.
