import { and, eq, gt } from "drizzle-orm";
import { env } from "cloudflare:workers";
import { getDb } from "../../../../db";
import { sessions, userCards, userCollectionStates, users } from "../../../../db/schema";
import { CARD_CATALOG, cardsForPack } from "../../../../lib/card-catalog";
import { drawPack, PACK_OPEN_PRICE } from "../../../../lib/pack-opening";
import type { PackId } from "../../../../components/packs/pack-catalog";

export const dynamic = "force-dynamic";

async function currentUser(request: Request) {
  const id = request.headers.get("Cookie")?.match(/(?:^|; )session=([^;]+)/)?.[1];
  if (!id) return null;
  return (await getDb().select({ user: users }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.id, id), gt(sessions.expiresAt, Math.floor(Date.now() / 1000)))).get())?.user ?? null;
}

async function syncCardCatalog() {
  await env.DB.batch(CARD_CATALOG.map((card) => env.DB.prepare(
    "INSERT INTO cards (id, name, rarity, artwork_url) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, rarity = excluded.rarity, artwork_url = excluded.artwork_url"
  ).bind(card.id, card.name, card.rarity, card.artworkUrl)));
}

export async function POST(request: Request) {
  const user = await currentUser(request);
  if (!user) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await request.json().catch(() => null) as { packId?: PackId } | null;
  if (!body || (body.packId !== "youtube" && body.packId !== "moe")) return Response.json({ error: "올바른 팩을 선택해주세요." }, { status: 400 });

  await syncCardCatalog();
  const candidates = cardsForPack(body.packId);
  if (!candidates.length) return Response.json({ error: "개봉할 카드가 없습니다." }, { status: 409 });

  const db = getDb();
  const before = await db.select({ cardId: userCards.cardId, quantity: userCards.quantity }).from(userCards).where(eq(userCards.userId, user.id)).all();
  const beforeQuantities = new Map(before.map((card) => [card.cardId, card.quantity]));
  const opened = drawPack(candidates, body.packId);
  const marker = `pack-open:${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const writes = [
    env.DB.prepare("INSERT OR IGNORE INTO user_collection_states (user_id, coin, showcase_json, updated_at) VALUES (?, ?, ?, ?)").bind(user.id, 3000, "[]", now),
    env.DB.prepare("UPDATE user_collection_states SET coin = coin - ?, updated_at = ? WHERE user_id = ? AND coin >= ?").bind(PACK_OPEN_PRICE, marker, user.id, PACK_OPEN_PRICE),
    ...opened.cards.map((card) => env.DB.prepare(
      "INSERT INTO user_cards (user_id, card_id, quantity) SELECT ?, ?, 1 WHERE EXISTS (SELECT 1 FROM user_collection_states WHERE user_id = ? AND updated_at = ?) ON CONFLICT(user_id, card_id) DO UPDATE SET quantity = quantity + 1"
    ).bind(user.id, card.id, user.id, marker)),
    env.DB.prepare("UPDATE user_collection_states SET updated_at = ? WHERE user_id = ? AND updated_at = ?").bind(now, user.id, marker),
  ];
  const results = await env.DB.batch(writes);
  if (results[1]?.meta.changes !== 1) return Response.json({ error: "잔액이 부족합니다." }, { status: 409 });

  const [state, after] = await Promise.all([
    db.select({ coin: userCollectionStates.coin }).from(userCollectionStates).where(eq(userCollectionStates.userId, user.id)).get(),
    db.select({ cardId: userCards.cardId, quantity: userCards.quantity }).from(userCards).where(eq(userCards.userId, user.id)).all(),
  ]);
  const quantities = new Map(after.map((card) => [card.cardId, card.quantity]));
  const seen = new Map(beforeQuantities);
  const kinds = opened.cards.map((card) => {
    const quantity = seen.get(card.id) ?? 0;
    seen.set(card.id, quantity + 1);
    return quantity > 0 ? "duplicate" : "new";
  });
  return Response.json({ cards: opened.cards, godPack: opened.godPack, coin: state?.coin ?? 0, kinds, counts: opened.cards.map((card) => quantities.get(card.id) ?? 0) });
}
