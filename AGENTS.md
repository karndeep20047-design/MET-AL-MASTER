# AGENTS.md — Design Engineering, Skill Routing & Anti-Slop Mandate

This file governs **every** design, UI, UX, frontend, and asset task in this repository. All coding and design agents must follow these rules strictly on every prompt—no shortcuts, no templates, and **zero AI slop**.

---

## 1. Mandatory Pre-Work Protocol (Think & Categorize First)

Before writing or editing a single line of HTML, CSS, JavaScript, or UI markup, you MUST pause and complete these three steps:

1. **Think Carefully About Intent:** Understand *what* the user is trying to achieve (business goal, audience, visual bar, functional outcome), not just the literal words.
2. **Categorize the Request:** Classify the prompt into one or more categories from the **Skill Routing Matrix** below (e.g., *Page/Section Redesign*, *UI Polish & Craft*, *Animation & Motion*, *Mobile/Touch UX*, *Audit & Anti-Slop Gate*, *Asset/Brand Integration*).
3. **Load the Exact Skill(s) & Lock References:** Read the `SKILL.md` of every applicable skill **before** designing or coding, and inspect every reference provided by the user (brand guidelines, `.dc.html` prototypes, screenshots, URLs, logos, or inspiration files).

---

## 2. Skill Routing Matrix

Choose and read the appropriate skill(s) based on the request category. **`web-design-guidelines`** and **`anti-slop`** are **always-on baseline gates** for every frontend task.

| Request Category | Mandatory Skill(s) to Load | When to Trigger |
| :--- | :--- | :--- |
| **Landing pages, company/product sites, hero/section redesigns, full layout builds** | `design-taste-frontend` (`taste-skill`), `web-design-guidelines`, `anti-slop` | Any new page, full redesign, section overhaul, or request to make a site look professional / non-generic. |
| **UI polish, visual hierarchy, typography, spacing, component craft, design critique** | `impeccable`, `emil-design-eng`, `web-design-guidelines`, `anti-slop` | Refining existing screens, elevating UX quality, auditing aesthetics, or tightening visual details. |
| **Animations, transitions, scroll choreography, interactive feedback** | `animate`, `animation-performance`, `apple-design` | Adding motion, building transitions/drawers/carousels, or fixing choppy/janky animations. |
| **Auditing or improving existing animations** | `improve-animations`, `find-animation-opportunities`, `animation-performance` | Reviewing motion quality or identifying where motion helps vs. hurts. |
| **Mobile layout, touch gestures, responsive fixes, viewport/notch issues** | `mobile-native`, `web-design-guidelines` | Any mobile/tablet refinement, touch interaction, drawer, carousel, or `100svh` layout work. |
| **Edge-case & data resilience testing** | `break-ui`, `web-design-guidelines` | Stress-testing forms, cards, tables, long strings, missing fields, or extreme viewports. |
| **Pre-ship review, critique, or anti-slop audit (ALWAYS REQUIRED)** | `anti-slop`, `web-design-guidelines` | Before finishing or shipping any HTML/CSS/UI change. |

---

## 3. 99.9% Reference Fidelity Rule

Whenever the user supplies references—brand manuals, `.dc.html` design canvases, logos, screenshots, competitor/inspiration links, colour palettes, or copy decks:

* **Match the reference at 99.9% fidelity** in visual DNA: colour tokens, colour proportions, typographic pairing, spatial rhythm, grid discipline, edge geometry, voice, and brand motifs.
* **Enhance craft, never hijack identity:** Improvements must elevate sharpness, hierarchy, usability, and engineering quality *within* the reference's design language—never replace it with generic SaaS trends or unrelated aesthetics.
* **Project Brand Lock (Met-Al Master Engineering Ltd.):**
  * **Palette & Proportion:** Forge Black `#0B0B0C` (~60%), Steel Neutrals (`#2B2E33` Gunmetal, `#6E747C` Steel Grey, `#BFC3C8` Brushed Silver — ~20%), Zinc White `#F2F2F0` / `#FFFFFF` (~10%), Master Red `#F8030C` (~10%, signal/CTA/gear only; never flood backgrounds with red-on-red).
  * **Typography:** `Saira` / `Michroma` (display), `Barlow` (body/UI), `IBM Plex Mono` (dimensions, drawing IDs, specs, metadata).
  * **Signature Motifs:** The Blade (tapered red cut line), Gear Crops (subtle low-opacity edge watermarks), CAD Dimension Lines & Drafting Grids, Chamfered Corners.
  * **Logos:** Always use master vector SVGs from `logo/` unchanged (respect `2X` clear space, never stretch, tilt, recolour, or add drop shadows/glows).
  * **Voice:** Direct, specific, workshop-grounded—dimensions, materials, and turnaround days. Never corporate hype.

---

## 4. Mandatory Vercel Web Interface Guidelines

Every UI edit MUST comply with **`web-design-guidelines`**:

* **Semantic HTML:** Use `<button>` for actions and `<a href>` for navigation—never `<div onclick>`. Maintain strict heading hierarchy (`<h1>`–`<h6>`) and include a skip-to-content link.
* **Accessibility & ARIA:**
  * Icon-only buttons MUST have an explicit `aria-label`.
  * Purely decorative SVGs/icons MUST have `aria-hidden="true"`.
  * Every form input/control MUST have an explicit `<label>` or `aria-label`.
  * Dynamic status, validation, and async updates MUST use `role="alert"` or `aria-live="polite"`.
  * Images MUST have meaningful `alt` text (or `alt=""` if decorative) and defined aspect ratios/dimensions to prevent layout shift (CLS).
* **Focus & Keyboard UX:**
  * Every interactive control MUST have a crisp `:focus-visible` indicator. Never use bare `outline: none` without a clear replacement.
  * Menus, drawers, carousels, and custom dropdowns MUST support full keyboard navigation (`Tab`, `Arrow` keys, `Enter`, `Escape`).
  * Anchor targets MUST use `scroll-margin-top` / `scroll-padding-top` so sticky headers never obscure focused or scrolled-to elements.
* **Motion & Performance:**
  * Animate **only** composite properties (`transform`, `opacity`)—never `transition: all` and never animate `width`, `height`, `top`, `left`, `margin`, or `padding`.
  * Guard hover effects with `@media (hover: hover) and (pointer: fine)` so mobile taps never get stuck.
  * Always honor `@media (prefers-reduced-motion: reduce)`.
* **Responsive Integrity:** Zero horizontal overflow and full visual integrity across `1440px`, `1024px`, `768px`, and `390px`.

---

## 5. Zero AI-Slop Policy (Hard Bans)

Never produce visual, structural, or copywriting patterns that make a website look AI-generated:

* **Banned Colour & Surface Tells:** Default Tailwind indigo/violet/purple accents, saturated neon dark-SaaS glows (`dark-glow`), puffy multi-layer drop shadows (`heavy-box-shadow`), gradient-clipped headline text (`gradient-text`), gradient tiles/borders, over-rounded blob cards (`40px+`), thick coloured `border-left` card stripes, or nested cards inside cards.
* **Banned Layout & Chrome Tells:** Decorative floating stat badges over hero visuals, fake magazine mastheads (`VOL. 01`), stacked uppercase kickers over every list row, generic 3-column icon-in-a-circle feature grids, fake dot charts, or emoji used as UI icons.
* **Banned Copy Tells:** Buzzwords (*"elevate"*, *"supercharge"*, *"seamlessly"*, *"world-class"*, *"cutting-edge"*, *"unbeatable"*, *"solutions"*), fabricated precision stats (`99.9%`, `10x`, `#1`), apologetic error copy (*"Oops! Something went wrong"*), `"it's not just X, it's Y"` cadence, or `lorem ipsum`.
* **Banned Imagery Tells:** Empty placeholder boxes, broken `src`, placeholder-service URLs, or off-topic stock photos that do not match the client's real craft.

---

## 6. Mandatory Pre-Ship Verification Gate

No design or frontend task is complete until **all three checks pass**:

1. **Deterministic Anti-Slop Scan:**
   ```bash
   npx -y @gessobuild/anti-slop check index.html --json --marketing
   ```
   * Run `npx -y @gessobuild/anti-slop fix <file.html> --write --marketing` for auto-fixable rules (never hand-edit what the fixer owns).
   * Resolve every remaining gating hit with real design decisions (or document deliberate, brand-sanctioned opt-outs explicitly via `data-slop-allow` / `--slop-allow`).
   * Note: When external stylesheets (e.g., `css/styles.css`) are linked, also manually audit the CSS against the 73 anti-slop rules so nothing slips past static HTML-only inspection.
2. **Web Interface Guidelines Audit:** Verify accessibility, focus states, forms, typography, semantic HTML, reduced-motion, and image performance per `web-design-guidelines`.
3. **Responsive & Visual Verification:** Confirm crisp rendering, equal edges, proper contrast, real imagery, and zero console/network errors across desktop (`1440×900`), laptop (`1024px`), tablet (`768px`), and mobile (`390×844`).
