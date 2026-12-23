/** Copy text. Returns false if the browser refuses (some in-app browsers do). */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;opacity:0";
    (document.querySelector("dialog[open]") ?? document.body).appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    return ok;
  }
}
export const whatsappShare = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
