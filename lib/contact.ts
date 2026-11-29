/** WhatsApp message link; goes straight to the chat when a phone number is known. */
export function whatsappLink(text: string, phone?: string | null) {
  const digits = phone?.replace(/\D/g, "");
  const to = digits ? (digits.length === 10 ? `91${digits}` : digits) : "";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

const AVATAR_COLORS = ["#0E8A5F", "#D9962B", "#4F6BD8", "#D2558C", "#2B9EB3", "#9A5CC6", "#C9853A"];

/** Stable colour per friend name for their avatar. */
export function avatarColor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
