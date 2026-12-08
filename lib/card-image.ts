/**
 * A 400px WebP is sufficient for the small card surfaces used by collection,
 * showcase, and marketplace grids. Keep the original artwork for card detail
 * and pack reveal screens, where the artwork is intentionally displayed large.
 */
export function cardThumbnail(artwork?: string) {
  if (!artwork?.startsWith("/cards/") || !/\.(png|jpe?g)$/i.test(artwork)) {
    return artwork;
  }

  return artwork
    .replace("/cards/", "/cards/thumbs/")
    .replace(/\.(png|jpe?g)$/i, ".webp");
}
