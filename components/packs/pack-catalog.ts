export type PackId = "youtube" | "moe" | "lol";
export type PackRarity = "COMMON" | "RARE" | "SUPER RARE" | "SECRET RARE" | "UR" | "BR" | "MR";

export type PackDefinition = {
  id: PackId;
  label: string;
  subtitle: string;
  collectionTitle: string;
  collectionSubtitle: string;
  openingEyebrow: string;
  openingCopy: string;
  boxArt: string;
  packArt: string;
  cardPrefix: string;
};

export const PACKS: Record<PackId, PackDefinition> = {
  youtube: {
    id: "youtube",
    label: "크리에이터 팩",
    subtitle: "STARDEX 기본 컬렉션",
    collectionTitle: "유튜브",
    collectionSubtitle: "다양한 크리에이터, 다양한 이야기를 수집해보세요.",
    openingEyebrow: "STARDEX · 크리에이터 카드 컬렉션",
    openingCopy: "좋아하는 크리에이터를 한 장의 카드로 만나보세요.",
    boxArt: "/booster-box-archive-v1.webp",
    packArt: "/booster-pack-archive-v1.webp",
    cardPrefix: "STX-YT01",
  },
  moe: {
    id: "moe",
    label: "모에몬 컬렉션",
    subtitle: "팬메이드 모에몬 테마",
    collectionTitle: "모에몬",
    collectionSubtitle: "새로운 모험과 캐릭터를 카드로 수집해보세요.",
    openingEyebrow: "STARDEX · 모에몬 컬렉션",
    openingCopy: "새로운 모에몬 카드를 한 장씩 발견해보세요.",
    boxArt: "/moe-collection-product-v2.webp",
    packArt: "/moe-booster-pack-v2.webp",
    cardPrefix: "STX-MOE01",
  },
  lol: {
    id: "lol",
    label: "롤 프로게이머 팩",
    subtitle: "LEAGUE OF LEGENDS PLAYER SERIES",
    collectionTitle: "LEAGUE",
    collectionSubtitle: "프로 경기의 결정적인 순간을 카드로 수집해보세요.",
    openingEyebrow: "STARDEX · 롤 프로게이머 카드 컬렉션",
    openingCopy: "프로 무대의 한 장면을 카드로 만나보세요.",
    boxArt: "/lol-pro-player-pack-box.png",
    packArt: "/lol-pro-player-booster-pack.png",
    cardPrefix: "STX-LOL01",
  },
};

export const getPack = (id: PackId) => PACKS[id];
