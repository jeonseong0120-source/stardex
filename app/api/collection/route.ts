import { and, eq, gt, inArray } from "drizzle-orm";
import { getDb } from "../../../db";
import { sessions, userCards, cards, users, userCollectionStates } from "../../../db/schema";

export const dynamic = "force-dynamic";
async function currentUser(request: Request) {
  const id = request.headers.get("Cookie")?.match(/(?:^|; )session=([^;]+)/)?.[1];
  if (!id) return null;
  return (await getDb().select({ user: users }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.id, id), gt(sessions.expiresAt, Math.floor(Date.now() / 1000)))).get())?.user ?? null;
}
export async function GET(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const db = getDb();
  const rows = await db.select({ card: cards, quantity: userCards.quantity }).from(userCards).innerJoin(cards, eq(userCards.cardId, cards.id)).where(eq(userCards.userId, user.id)).all();
  // SQLite accepts a text value in an INTEGER-affinity column. Do not silently
  // turn a malformed value into an undiscovered card in the client.
  const invalidQuantityCardIds: string[] = [];
  const normalizedRows = rows.map((row) => {
    const quantity = Number(row.quantity);
    if (Number.isSafeInteger(quantity) && quantity >= 1) return { ...row, quantity };
    invalidQuantityCardIds.push(row.card.id);
    console.error("Invalid user_cards.quantity", { userId: user.id, cardId: row.card.id, quantity: row.quantity });
    return { ...row, quantity: 1 };
  });
  const state = await db.select().from(userCollectionStates).where(eq(userCollectionStates.userId, user.id)).get();
  let showcase: (string | null)[] = [];
  try { showcase = JSON.parse(state?.showcaseJson ?? "[]"); } catch { showcase = []; }
  return Response.json({ cards: normalizedRows, state: { coin: state?.coin ?? 3000, showcase }, dataIntegrityWarning: invalidQuantityCardIds.length ? { cardIds: invalidQuantityCardIds } : null });
}
export async function POST(request: Request) {
  const user = await currentUser(request); if (!user) return Response.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const body = await request.json() as { showcase?: (string | null)[]; mode?: unknown; cards?: unknown; coin?: unknown; coinDelta?: unknown };
  if (body.mode !== undefined || body.cards !== undefined || body.coin !== undefined || body.coinDelta !== undefined) return Response.json({ error: "카드와 원화는 서버 거래 API에서만 변경할 수 있습니다." }, { status: 400 });
  if (!Array.isArray(body.showcase) || !body.showcase.every((card) => card === null || typeof card === "string")) return Response.json({ error: "올바른 쇼케이스 데이터가 필요합니다." }, { status: 400 });
  const db = getDb();
  const requestedIds = [...new Set(body.showcase.filter((card): card is string => card !== null))];
  if (requestedIds.length) {
    const owned = await db.select({ cardId: userCards.cardId, quantity: userCards.quantity }).from(userCards).where(and(eq(userCards.userId, user.id), inArray(userCards.cardId, requestedIds))).all();
    if (owned.length !== requestedIds.length || owned.some((card) => card.quantity < 1)) return Response.json({ error: "보유하지 않은 카드는 쇼케이스에 전시할 수 없습니다." }, { status: 400 });
  }
  await db.insert(userCollectionStates).values({ userId: user.id, coin: 3000, showcaseJson: JSON.stringify(body.showcase), updatedAt: new Date().toISOString() }).onConflictDoUpdate({ target: userCollectionStates.userId, set: { showcaseJson: JSON.stringify(body.showcase), updatedAt: new Date().toISOString() } }).run();
  return Response.json({ ok: true });
}
