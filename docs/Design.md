# Kinaraid Design System

## Direction
Warm, fresh, appetizing, friendly, and quietly premium. Avoid a dark developer-tool aesthetic. Food photography should feel natural, abundant, and editorial rather than like generic stock UI.

## Color tokens
- Warm Cream `#FFF9F2` — app canvas
- Tomato `#E86F51` — primary action and emphasis
- Herb Green `#64866B` — positive, balanced, and completed states
- Mustard `#E8B65A` — highlights and limited attention states
- Espresso `#27231F` — primary text
- Muted `#81776C` — secondary text
- Surface `#FFFFFF` — cards and sheets
- Border `#EEE5D9` — subtle separation

## Typography
- Thai: Anuphan
- English and numerals: Inter
- Use bold display headings sparingly; body text should remain calm and highly readable.

## Components
- Rounded corners: 12–20px controls; 24–30px feature surfaces.
- Touch targets: minimum 44×44px.
- Food images: 4:3 or 16:9, consistent crops, descriptive alt text.
- Use one clear primary action per surface. Avoid nested cards and excessive borders.
- Every data-driven view needs loading, empty, error, and success states.

## Responsive behavior
Mobile-first. Bottom navigation on small screens; compact top navigation on desktop. Keep the primary meal decision action reachable without scrolling on common phone sizes.

## Accessibility
Target WCAG 2.2 AA contrast, visible focus states, keyboard navigation, reduced-motion support, semantic headings, and non-color status indicators.

## Governance
This file is the single source of truth for visual tokens and component behavior. Update it before introducing a new recurring visual pattern.

## Mobile interaction rules
- Keep one primary task visible at a time on long workspaces; use in-page section navigation rather than stacking every workflow vertically.
- Keep the current section in the URL so refresh, sharing, and browser Back preserve context.
- Use horizontally scrollable, labeled section navigation when tabs do not fit; do not shrink touch targets to fit.
- Keep the primary action visible while optional filters are collapsed in a disclosure.
- Avoid nested scroll containers; the document remains the main scroll surface.
- Add bottom safe-area padding wherever a fixed bottom action or navigation is present.
- Preserve user-entered data when moving between sections or changing layout.

## Quality gate (Pro Max)
- One clear page title and one dominant primary action per task.
- Consistent control height, spacing, radius, focus, disabled, loading, and error states.
- Keyboard focus must be visible; all interactive controls need an accessible name.
- Respect reduced-motion preferences and never communicate state by color alone.
- Mobile content must not cause horizontal page overflow at 320px; forms must shrink without clipping.
- Prefer progressive disclosure over hiding core actions; keep advanced controls optional.
- No new dependency or network request solely for decorative UI.
