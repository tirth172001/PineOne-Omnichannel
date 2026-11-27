// Markdown to WhatsApp formatting: **bold** becomes *bold*, bullets become •.
export function toWhatsAppText(markdown: string) {
  return markdown
    .replace(/\*\*([^*]+)\*\*/g, "*$1*")
    .replace(/^#{1,6}\s+(.*)$/gm, "*$1*")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .trim()
}
