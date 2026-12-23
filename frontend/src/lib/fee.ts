export const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

/** A date like "Friday 2 January", from YYYY-MM-DD. */
export const longDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

type Fee = { student: number; working: number };
/** "₦1,000 (₦2,500 if you're working)" */
export const feeText = (fee: Fee) => fee.student === fee.working ? naira(fee.student) : `${naira(fee.student)} (${naira(fee.working)} if you're working)`;
