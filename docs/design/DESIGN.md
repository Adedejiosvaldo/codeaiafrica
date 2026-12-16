# Akada public site: design system

The single reference for the public site (`/`, `/try`, `/apply` and every page inside `PublicLayout`).
Follow it for new pages and sections; change it here first if the system needs to change.
Brand and logo rules are in [brand.md](brand.md). The learner area (`LearnerLayout`, the lab and the knowledge check) uses the same system through `.akada-ui`. The admin dashboard keeps its own styles for now.

References we hold ourselves to: Stripe, Linear, Ramp, Revolut. Restraint, one confident message per section,
real product content, a small number of reused parts.

---

## 1. Principles

1. **White, ink, one gradient.** Surfaces are white or very light grey. Text is near-black or grey. The only
   colour is the ribbon gradient (sun, coral, cobalt), used sparingly.
2. **Type carries the page.** Big, tight Inter headings. No decoration doing the job of a heading.
3. **One card shell.** Every card is the same shell; only its content changes.
4. **Real content, labelled.** Example outputs say they are examples. No invented numbers, logos or quotes.
5. **Nothing that reads as a template.** See the "Never" list (section 9).

---

## 2. Colour

| Token | Hex | Use | Contrast |
| --- | --- | --- | --- |
| Ink | `#111315` | Headings, body emphasis, primary buttons, selected states | 18.6:1 on white |
| Grey (muted) | `#5d636c` | Subheadings, body copy, labels | 6.1:1 on white |
| Grey (soft) | `#6b7178` | Second half of two-tone titles, captions | 4.9:1 on white, 4.6:1 on paper |
| Body (strong) | `#3f454c` | Long lists inside cards | 9.7:1 on white |
| White | `#ffffff` | Page background, fragments | |
| Paper | `#f7f7f8` | Card shells, alternate sections | |
| Wash | `#f3f4f6` | Chat bubbles, neutral chips | |
| Hairline | `#e6e8eb` | Borders, dividers, inactive progress | |
| Hairline (strong) | `#d5d8dc` | Input borders | |

**Ribbon gradient** (the only decorative colour): sun `#f6c453` → coral `#ff8a5c` → cobalt `#3d6bff`.
Variants used in card wedges (`WEDGE` in `components/home-cards.tsx`):
warm `#f6c453 → #ff8a5c → #f05a7e`, cool `#c9d7ff → #6f8fff → #3d6bff`, dawn `#ffd98a → #ffb08a → #8fb0ff`.

**Accent text** (only for numbers or labels that need a phase colour): cobalt `#2f55e0` (6.0:1),
amber `#8a5d00` (5.8:1), coral `#b5441f` (5.5:1). Tints behind them: `#eef2ff`, `#fff4e0`, `#ffeee6`.

**Meaning colours** (status only, never decoration): success `#16794a` on `#e9f7ef`, error `#b42318` on `#fdecec`.

**On ink** (code fragments): text white; keywords sun `#f6c453` (11.5:1); strings `#8fb0ff` (8.7:1);
pass `#7ee2a8` (11.8:1).

`.akada-ui` in `frontend/src/index.css` maps the shared theme names (`brand-*`, `line`, `paper`, `ink-soft`…)
onto this palette, so shared controls match. Don't use the old greens or yellow fields on public pages.

---

## 3. Typography

One family: **Inter** (variable). The display face (Bricolage) is not used on the public site.

| Role | Size (mobile → desktop) | Weight | Tracking | Example |
| --- | --- | --- | --- | --- |
| Hero headline | 48 → 76 → 96px, leading 1.02 | 600 | -0.045em | "Build your own AI tool in 12 Saturdays." |
| Page headline | 40/44 → 60/72px | 600 | -0.045em | "Apply to Akada Labs." |
| Section heading | 36 → 52px, leading 1.04 | 600 | -0.04em | "One path, twelve weeks" |
| Closing heading | 40 → 64px | 600 | -0.045em | "Be first in line for the next cohort." |
| Two-tone title | 22 → 26px (cards), 28 → 40px (lessons) | 400 | -0.02 to -0.03em | **Shop assistant** that answers… |
| Subheadline | 19 → 22px, leading relaxed | 400 | normal | grey `#5d636c` |
| Body | 15–17px | 400 | normal | |
| Small / captions | 13–14px | 400–500 | normal | grey |
| Big figures | 30–34px | 400–600 | -0.04em | "18+", week numbers |

**Two-tone title:** one sentence. The key phrase in ink, the rest in `#6b7178`, same size and weight
(regular). Used for every card, lesson and panel title.

Sentence case everywhere. No uppercase labels, no letter-spaced eyebrows, no small label above a heading.

---

## 4. Layout

- Container: `mx-auto max-w-6xl px-4 sm:px-6` (1152px).
- Sections: `py-20` to `py-32`. Alternate white and paper (`#f7f7f8`) backgrounds; no borders between them
  except a hairline before the closing band and footer.
- Grids: 12 columns at `lg`. Cards use `gap-4`.
- Header is fixed and 64px tall: pages leave room with `pt-24` (inside pages) or the hero's own top padding.
- Phone first: check every page at 390px. No horizontal scroll.

---

## 5. Components

### Header (`components/PublicLayout.tsx`)
Full width, `h-16`, `bg-white/85` with backdrop blur. A hairline appears once the page scrolls.
Left: logo. Right: **"Try a lesson"** (text link, hidden on phones) and the **primary button**
("Join the waitlist", or "Apply free" when applications are open). No section-anchor links, no menu.

### Footer
White, hairline top. Logo and one line about Akada; four links only: Try a lesson, Join the waitlist / Apply,
Find my link, Privacy notice. Add a link only when its page has real content (showcase, demo day: after Cohort 1).

### Buttons and links
- **Primary:** ink fill, white text, 8px radius: `!rounded-lg !bg-ink !text-white hover:!bg-[#2a2f2c]`.
  One per view.
- **Secondary action:** a text link with an arrow, not a second button:
  `group inline-flex items-center gap-1.5 text-[17px] font-medium text-ink` + `ArrowRight` that nudges on hover.
- Shared `Button`/`LinkButton` pills are squared to 8px inside `.akada-ui`.

### Card shell (`Card` in `components/home-cards.tsx`)
`rounded-[14px] border border-[#e6e8eb] bg-[#f7f7f8]`, no shadow. Contains:
1. **Two-tone title** top left (section 3).
2. **Corner** top right: an arrow button (`Corner`) when there's a real page to go to, or a small tag
   (`Tag`, e.g. "Weeks 4 & 5") when there isn't.
3. **Fragment** (`Fragment`): a cropped piece of product UI, flush to the card's right and bottom edges
   (`ml-10 sm:ml-14 rounded-tl-xl border-l border-t`). Light (white) or dark (`#111315`) for code.
4. **Ribbon wedge** (optional, alternate cards): a rising diagonal gradient band behind the fragment.

Panels that aren't product cards (Who it's for, scoring sheet, week detail) use the same shell and two-tone title.

### Tiles (curriculum weeks)
White, hairline border, `rounded-[12px]`, big regular-weight number in the phase accent colour, title below.
Selected: ink fill, number in sun. Phase groups start with a 2px rule in the phase colour.

### Lists, FAQ, tables
Hairline dividers (`divide-[#e6e8eb]`). FAQ questions 18px medium; the toggle is a 36px bordered square that
turns ink when open.

### Forms (`/apply`, waitlist)
Visible labels above every field. Inputs and choices come from the shared components, restyled by `.akada-ui`:
neutral borders, ink selection, ink focus ring. Progress is a segmented bar (ink done, hairline to go).

### Ambient colour (`components/HeroRibbons.tsx`)
Soft drifting ribbons on a small canvas, blurred. Used only in the hero and the closing band of a page,
masked with a radial fade and kept behind the right side so text stays on white.

### Lesson widgets (`components/lessons/`)
Tokenizer, NextWord, AgentLoop. Interactive, keyboard-usable, labelled where data is illustrative.

---

## 6. Motion

- **Lenis** smooth scrolling on public pages only (`PublicLayout`); off with reduced motion.
- Ribbons drift at ~30fps, pause off-screen, draw one still frame with reduced motion.
- Hovers: colour changes and 2px arrow nudges, 150–200ms. No reveal-on-scroll, parallax, marquees or
  magnetic effects.

---

## 7. Copy

- Follow the copywriting skill: one huge headline, then a subheadline; claims must be supportable.
- Headlines say an outcome a reader can picture ("Build your own AI tool in 12 Saturdays.").
- Example outputs carry a visible "Example" label. Legal or factual answers cite a real, checked source.
- The homepage describes the course in `frontend/src/lib/syllabus.ts` (from `docs/syllabus-v2.md`).
- No em dashes in headings, no "not X but Y" lines, no stacked fragments.

---

## 8. Accessibility

- Text contrast at least 4.5:1 (all pairings in section 2 are measured).
- Visible focus on every control; 44px minimum touch targets.
- Reduced motion respected (Lenis off, ribbons still, no animated reveals).
- Decorative layers are `aria-hidden`; interactive widgets have labels and live regions.

---

## 9. Never (on the public site)

- Glow blobs, grid backgrounds, film grain, gradient text.
- Pill badges above headlines; eyebrow labels; uppercase letter-spaced labels; "01 / 02" numbering.
- Coloured full-bleed fields (the old green or yellow heroes); cream backgrounds.
- Floating pill header; links that scroll to a section of a page (`/#something`), including buttons. Every
  link goes to a real page ("Join the waitlist" goes to `/waitlist`). Hamburger menus with nothing to hide.
- Fake browser windows, device mock-ups or app screenshots in the hero.
- Icon tiles on cards; three identical feature cards; testimonial blocks without real testimonials.
- Bricolage Grotesque, or any second display face.
- Links to empty pages.

---

## 10. Checklist for a new page or section

1. Uses the container, section padding and white/paper rhythm (section 4).
2. One headline in the right size; a grey subheadline; one primary button at most.
3. Cards use the card shell and two-tone titles; nothing new invented where a shell exists.
4. Colours only from section 2; gradient only as ribbon or wedge.
5. Checked at 390px and 1440px; no horizontal scroll; focus visible; reduced motion respected.
6. Copy checked against section 7.

## File map

| Part | File |
| --- | --- |
| Tokens and public scope (`.akada-ui`) | `frontend/src/index.css` |
| Header, footer, smooth scroll | `frontend/src/components/PublicLayout.tsx` |
| Logo | `Logo` in `frontend/src/components/ui.tsx` |
| Card shell, fragments, wedges | `frontend/src/components/home-cards.tsx` |
| Ambient ribbons | `frontend/src/components/HeroRibbons.tsx` |
| Lesson widgets | `frontend/src/components/lessons/` |
| Homepage syllabus | `frontend/src/lib/syllabus.ts` |
