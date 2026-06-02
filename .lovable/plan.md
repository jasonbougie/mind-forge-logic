## Goal
Replace the dishonest before/after photo grid (same image in grayscale + color) on the homepage with an image-driven 3-step process section that builds trust without fabricating proof.

## Context
- Target section: `src/pages/Index.tsx` lines 291-339 (section 3c, "Before. After. Same dude.")
- A text-only "How It Works" section already exists further down the page (lines 376-399: Shake It / Spray It / Own It with animated numbers).
- The replacement must be visually distinct from that existing section — this one will be image-rich cards; the existing one is minimalist typographic steps.

## Implementation Plan

### 1. Reframe the section heading
Change from "Before. After. Same dude." to a process-oriented headline:
- Eyebrow: "THE PROCESS"
- Headline: "Three steps. Two minutes. Even color."
- Subhead: "No UV. No booth. No guesswork."

### 2. Build 3 image-driven step cards
Replace the `grid-cols-2` fake-photo grid with a 3-column card layout (stacked on mobile):

- **Step 1 — PREP**: Use `dude-tan-bottle.png` or `product-bottle.jpg`. Label: "Shake the bottle." Body: "Three good shakes. The triple-bronzer formula is ready."
- **Step 2 — APPLY**: Use `lifestyle-beach.jpg` or `hero-farmer-tan.jpg`. Label: "Spray it on." Body: "Hold 6 inches out. Two sweeps across chest and arms. Done in 30 seconds."
- **Step 3 — RESULT**: Use `lifestyle-results.jpg`. Label: "Walk out even." Body: "Dries in 60 seconds. Matches your natural tone. Nobody knows."

Card design:
- Aspect-[4/3] image area at top of each card
- Rounded corners, border using `--border`
- Step number badge in `--accent` with `--accent-foreground`
- Title in bold serif, body in muted text
- Preserve `RevealSection` with staggered delay

### 3. Remove the fake photo code
Delete:
- The two `img` elements using `heroBg` with grayscale/color trick
- The "BEFORE" / "AFTER" absolute-positioned labels
- The "Real customer photos coming soon" italic caption

### 4. Verify responsiveness
- 3 columns on `md+`
- Single column stacked on mobile with `gap-4`
- Images use `object-cover` with explicit `width`/`height` to prevent CLS

## Files to edit
- `src/pages/Index.tsx` only

## Acceptance criteria
- [ ] No fake before/after images remain on the homepage
- [ ] New section uses 3 real product/lifestyle images from existing `src/assets`
- [ ] No duplicate content feel vs. the existing "How It Works" section further down
- [ ] Fully responsive, preserves scroll-reveal animations
- [ ] Copy matches Dude Tan voice (short, direct, slightly funny, no spa/wellness language)