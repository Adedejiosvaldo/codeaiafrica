# Akada brand identity

![Identity](brand/identity.png)

## The idea
"Akada" is Nigerian slang for a bookish person who loves to learn. To GPT-4o's tokenizer the name is two tokens,
**ak** and **ada**. The identity shows the name the way a tokenizer playground does: each token underlined, split
where the AI splits it. The mark says what the course teaches in one look: how AI reads.

## Mark
A geometric lowercase "a" (white on ink) over a two-part underline at the 2:3 token ratio. Built from shapes only,
so it renders anywhere, down to a 16px favicon. Source: `frontend/public/favicon.svg`, and `Logo` in
`frontend/src/components/ui.tsx`.

## Wordmark
"akada" in Inter semibold, tracking -0.05em, lowercase. Each token has its own underline in the ribbon gradient
(CSS: `.akada-t` in `frontend/src/index.css`). The descriptor ("Labs") is Inter regular in muted grey.
Never draw a vertical line between the tokens: it reads as a letter ("aklada"). That was explored and rejected.

## Colour
Ink #111315 · Paper #F7F7F8 · White · Ribbon gradient: sun #F6C453, coral #FF8A5C, cobalt #3D6BFF.
The gradient appears only in the token underlines, the hero and closing ribbons, and card wedges.

## Rules
- Clear space around the lockup: at least the height of the "a" in the mark.
- On dark backgrounds use the light mark (white square, ink "a"); the underline gradient stays the same.
- Don't recolour the underline, stretch the mark, or set the wordmark in another face.

## Rejected explorations
![Explorations](brand/explorations.png)
"Cursor a" and "brackets" were clear but generic for a code school. The two-pill token mark read as eyes or a toggle.
