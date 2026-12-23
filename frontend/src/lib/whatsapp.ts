/** A WhatsApp chat link for a Nigerian number, however it was typed. */
export function whatsappLink(number: string, text = "") {
  let n = number.replace(/\D/g, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("0")) n = `234${n.slice(1)}`;
  else if (n.length === 10 && !number.trim().startsWith("+")) n = `234${n}`;
  return n ? `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "";
}
