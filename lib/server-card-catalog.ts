import { env } from "cloudflare:workers";
import { CARD_CATALOG } from "./card-catalog";

/** Server-owned catalog synchronization. Client input is never used here. */
export async function syncCardCatalog() {
  await env.DB.batch(CARD_CATALOG.map((card) => env.DB.prepare(
    "INSERT INTO cards (id, name, rarity, artwork_url) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, rarity = excluded.rarity, artwork_url = excluded.artwork_url"
  ).bind(card.id, card.name, card.rarity, card.artworkUrl)));
}
