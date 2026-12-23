/**
 * Until week 9, learners type their own code. Text that came from inside the lab (its examples, hints, or code the
 * learner copied from their own editor) can still be pasted. This is a nudge towards typing, not a security control.
 */
export const PASTE_MESSAGE = "Try typing this one yourself. It helps it stick.";
/** One insert longer than this isn't typing or a word suggestion, so it's treated as a paste. */
const LONGEST_TYPED = 40;

const squash = (text: string) => text.replace(/\s+/g, "");

export class PasteGuard {
  private own = "";
  private copied: string[] = [];
  on: boolean;
  constructor(on: boolean, labText: string) {
    this.on = on;
    this.own = squash(labText);
  }
  /** Remember something copied inside the lab. */
  remember(text: string) {
    const t = squash(text);
    if (t) this.copied = [t, ...this.copied].slice(0, 20);
  }
  allows(text: string) {
    if (!this.on) return true;
    const t = squash(text);
    return !t || this.own.includes(t) || this.copied.some((c) => c.includes(t));
  }
  /** Some phone keyboards paste by "typing" a whole block at once. */
  allowsTyped(text: string) {
    return !this.on || text.length <= LONGEST_TYPED || this.allows(text);
  }
}
