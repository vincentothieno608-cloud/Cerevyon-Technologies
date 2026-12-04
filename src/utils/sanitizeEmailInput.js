const URL_PATTERN = /(?:https?:\/\/|www\.)\S+/gi;
const INSTAGRAM_LINK_PATTERN = /(?:instagram\.com\/\S*|DbgfWcnTWFW\/\?\S*)/gi;

export function sanitizeEmailInput(value) {
  return value
    .replace(URL_PATTERN, "")
    .replace(INSTAGRAM_LINK_PATTERN, "")
    .trim();
}
