import { artwork, cards } from "../components/packs/card-data";
import type { PackId, PackRarity } from "../components/packs/pack-catalog";

export type CatalogCard = {
  id: string;
  name: string;
  rarity: PackRarity;
  artworkUrl: string;
  packId: PackId;
};

export const CARD_CATALOG: CatalogCard[] = cards.map((card) => ({
  id: card.no,
  name: card.name,
  rarity: card.rarity,
  artworkUrl: artwork[card.no] ?? artwork[card.name] ?? "/card-placeholder.png",
  packId: card.packId ?? (Number(card.no) <= 80 ? "youtube" : "moe"),
}));

export function cardsForPack(packId: PackId) {
  return CARD_CATALOG.filter((card) => card.packId === packId);
}
