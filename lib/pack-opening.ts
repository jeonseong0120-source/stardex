import type { PackId, PackRarity } from "../components/packs/pack-catalog";
import { GOD_PACK_CHANCE, GOD_PACK_WEIGHTS, NORMAL_PACK_WEIGHTS } from "./rarity";
import type { CatalogCard } from "./card-catalog";

export const PACK_OPEN_PRICE = 500;
export const PACK_CARD_COUNT = 5;
export const SHOWCASE_EXPANSION_PRICE = 10;
export const SHOWCASE_EXPANSION_SIZE = 3;

const rarityOrder: Record<PackRarity, number> = {
  COMMON: 0,
  RARE: 1,
  "SUPER RARE": 2,
  "SECRET RARE": 2,
  MR: 3,
  UR: 4,
  BR: 5,
};

function drawOne(cards: CatalogCard[], weights: Record<PackRarity, number>, random: () => number) {
  const available = (Object.entries(weights) as [PackRarity, number][])
    .filter(([rarity, weight]) => weight > 0 && cards.some((card) => card.rarity === rarity));
  const total = available.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = random() * total;
  const rarity = available.find(([, weight]) => (cursor -= weight) < 0)?.[0] ?? cards[0]?.rarity;
  const pool = cards.filter((card) => card.rarity === rarity);
  return pool[Math.floor(random() * pool.length)];
}

export function drawPack(cards: CatalogCard[], packId: PackId, random = Math.random) {
  const godPack = random() < GOD_PACK_CHANCE;
  const weights = godPack ? GOD_PACK_WEIGHTS : NORMAL_PACK_WEIGHTS[packId];
  const drawn = Array.from({ length: PACK_CARD_COUNT }, () => drawOne(cards, weights, random));
  return { godPack, cards: drawn.sort((left, right) => rarityOrder[left.rarity] - rarityOrder[right.rarity]) };
}
