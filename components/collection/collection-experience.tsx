"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { CardBackFace } from "../../components/card-shell";
import { marketPrice } from "../../lib/market";

export type CollectionCard = {
  no: string;
  name: string;
  rarity: string;
  flavor: string;
  scene: string;
  palette: string;
  packId?: "youtube" | "moe";
};

type Props = {
  cards: CollectionCard[];
  owned: Set<string>;
  quantities: Map<string, number>;
  showcase: (string | null)[];
  onShowcaseChange: (slots: (string | null)[]) => void;
  coin: number;
  showcaseExpansionPrice: number;
  showcaseExpansionSize: number;
  onExpandShowcase: () => void;
  renderCard: (card: CollectionCard, serial: number, compact?: boolean) => ReactNode;
};

const rarityLabels: Record<string, string> = {
  COMMON: "C", RARE: "R", "SUPER RARE": "SR", MR: "MR", UR: "UR", BR: "BR",
};
const cardValue = (card: CollectionCard) => marketPrice(card.no, card.rarity);

export function CollectionExperience({ cards, owned, quantities, showcase, onShowcaseChange, coin, showcaseExpansionPrice, showcaseExpansionSize, onExpandShowcase, renderCard }: Props) {
  const [tab, setTab] = useState<"archive" | "showcase">("archive");
  const [series, setSeries] = useState<"youtube" | "moe">("youtube");
  const [rarity, setRarity] = useState("ALL");
  const [status, setStatus] = useState<"ALL" | "OWNED" | "UNDISCOVERED">("ALL");
  const [query, setQuery] = useState("");
  const [progressOpen, setProgressOpen] = useState(false);
  const [selected, setSelected] = useState<CollectionCard | null>(null);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const openCard = (card: CollectionCard, trigger?: HTMLButtonElement) => {
    detailTrigger.current = trigger ?? null;
    setSelected(card);
    window.history.pushState(null, "", `#card/${card.no}`);
  };
  const closeCard = () => {
    // Close the dialog before replacing the hash. replaceState does not emit hashchange.
    flushSync(() => setSelected(null));
    window.history.replaceState(null, "", tab === "showcase" ? "#showcase" : "#collection");
    window.requestAnimationFrame(() => detailTrigger.current?.focus());
  };

  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      if (hash === "#showcase") { setTab("showcase"); setSelected(null); return; }
      const cardNo = hash.match(/^#card\/(.+)$/)?.[1];
      if (cardNo) {
        const card = cards.find((item) => item.no === cardNo);
        if (card) { setTab("archive"); setSelected(card); return; }
      }
      setTab("archive");
      setSelected(null);
    };
    syncRoute();
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => { window.removeEventListener("hashchange", syncRoute); window.removeEventListener("popstate", syncRoute); };
  }, [cards]);

  useEffect(() => {
    if (!selected) return;
    const previousTitle = document.title;
    document.title = `${selected.name} — STARDEX`;
    return () => { document.title = previousTitle; };
  }, [selected]);

  useEffect(() => {
    const addFromGallery = (event: Event) => {
      const cardNo = (event as CustomEvent<string>).detail;
      if (!owned.has(cardNo)) return;
      const card = cards.find((item) => item.no === cardNo);
      if (showcase.includes(cardNo)) {
        setToast(`${card?.name ?? "카드"}는 이미 쇼케이스에 추가되어 있습니다.`);
        window.setTimeout(() => setToast(null), 2600);
        return;
      }
      const vacant = showcase.findIndex((value) => value === null);
      const next = [...showcase];
      next[vacant < 0 ? 0 : vacant] = cardNo;
      onShowcaseChange(next);
      setToast(`${card?.name ?? "카드"}가 쇼케이스에 추가되었습니다.`);
      window.setTimeout(() => setToast(null), 2600);
    };
    window.addEventListener("stardex:add-showcase", addFromGallery);
    return () => window.removeEventListener("stardex:add-showcase", addFromGallery);
  }, [cards, owned, onShowcaseChange, showcase]);

  const seriesCards = useMemo(() => cards.filter((card) => (card.packId ?? "youtube") === series), [cards, series]);
  const visibleCards = useMemo(() => seriesCards.filter((card) => {
    const matchesRarity = rarity === "ALL" || card.rarity === rarity;
    const isOwned = owned.has(card.no);
    const matchesStatus = status === "ALL" || (status === "OWNED" ? isOwned : !isOwned);
    const needle = query.trim().toLowerCase();
    return matchesRarity && matchesStatus && (!needle || card.name.toLowerCase().includes(needle) || card.no.includes(needle));
  }), [seriesCards, owned, query, rarity, status]);

  const updateSlot = (slot: number, cardNo: string | null) => {
    const next = [...showcase];
    next[slot] = cardNo;
    onShowcaseChange(next);
    setPickerSlot(null);
  };
  const addSelected = () => {
    if (!selected || !owned.has(selected.no)) return;
    const vacant = showcase.findIndex((value) => value === null);
    setPickerSlot(vacant < 0 ? 0 : vacant);
  };

  return <section className="collection-experience">
    <div className="collection-switcher" aria-label="컬렉션 보기 선택">
      <p>컬렉션</p>
      <div><button aria-pressed={tab === "archive"} className={tab === "archive" ? "is-active" : ""} onClick={() => { setTab("archive"); window.history.pushState(null, "", "#collection"); }}>아카이브</button><button aria-pressed={tab === "showcase"} className={tab === "showcase" ? "is-active" : ""} onClick={() => { setTab("showcase"); window.history.pushState(null, "", "#showcase"); }}>쇼케이스</button></div>
    </div>
    {tab === "archive" ? <Archive cards={seriesCards} allCards={cards} series={series} onSeriesChange={setSeries} owned={owned} quantities={quantities} visibleCards={visibleCards} rarity={rarity} setRarity={setRarity} status={status} setStatus={setStatus} query={query} setQuery={setQuery} progressOpen={progressOpen} setProgressOpen={setProgressOpen} renderCard={renderCard} onSelect={openCard} /> : <Showcase cards={cards} slots={showcase} coin={coin} expansionPrice={showcaseExpansionPrice} expansionSize={showcaseExpansionSize} onExpand={onExpandShowcase} onPickSlot={setPickerSlot} onRemove={(slot) => updateSlot(slot, null)} renderCard={renderCard} onSelect={openCard} />}
    {selected && <Detail card={selected} owned={owned.has(selected.no)} onClose={closeCard} onAdd={addSelected} renderCard={renderCard} />}
    {pickerSlot !== null && <Picker cards={cards} owned={owned} slot={pickerSlot} onChoose={(cardNo) => { const card = cards.find((item) => item.no === cardNo); if (showcase.includes(cardNo)) { setPickerSlot(null); setToast(`${card?.name ?? "카드"}는 이미 쇼케이스에 추가되어 있습니다.`); window.setTimeout(() => setToast(null), 2600); return; } updateSlot(pickerSlot, cardNo); setToast(`${card?.name ?? "카드"}가 쇼케이스에 추가되었습니다.`); window.setTimeout(() => setToast(null), 2600); }} onClose={() => setPickerSlot(null)} />}
    {toast && <div className="showcase-toast" role="status"><b>✦</b><span>{toast}</span></div>}
  </section>;
}

function Archive({ cards, allCards, series, onSeriesChange, owned, quantities, visibleCards, rarity, setRarity, status, setStatus, query, setQuery, progressOpen, setProgressOpen, renderCard, onSelect }: {
  cards: CollectionCard[]; allCards: CollectionCard[]; series: "youtube" | "moe"; onSeriesChange: (value: "youtube" | "moe") => void; owned: Set<string>; quantities: Map<string, number>; visibleCards: CollectionCard[]; rarity: string; setRarity: (value: string) => void; status: "ALL" | "OWNED" | "UNDISCOVERED"; setStatus: (value: "ALL" | "OWNED" | "UNDISCOVERED") => void; query: string; setQuery: (value: string) => void; progressOpen: boolean; setProgressOpen: (value: boolean) => void; renderCard: Props["renderCard"]; onSelect: (card: CollectionCard, trigger?: HTMLButtonElement) => void;
}) {
  const rarities = ["ALL", "COMMON", "RARE", "SUPER RARE", "MR", "UR", "BR"];
  const seriesOwned = cards.filter((card) => owned.has(card.no)).length;
  const archiveOwned = allCards.filter((card) => owned.has(card.no)).length;
  return <>
    <header className="archive-hero"><div className="archive-hero__intro"><p className="eyebrow">내 아카이브</p><h1>{series === "youtube" ? "YOUTUBE" : "MOE MON"}<br/><i>COLLECTION</i></h1><p className="archive-hero__copy">{series === "youtube" ? "Discover stories from a wide range of creators." : "Collect cards from a new world of adventure and characters."}</p><div className="collection-series-tabs collection-series-tabs--inline" role="tablist" aria-label="카드 팩 시리즈"><button aria-pressed={series === "youtube"} className={series === "youtube" ? "is-active" : ""} onClick={() => onSeriesChange("youtube")}>YOUTUBE COLLECTION</button><button aria-pressed={series === "moe"} className={series === "moe" ? "is-active" : ""} onClick={() => onSeriesChange("moe")}>MOE MON COLLECTION</button></div></div><div className="archive-progress-summary"><div className="archive-progress-summary__series"><span>시리즈</span><strong>{seriesOwned} <i>/</i> {cards.length}</strong><small>획득 카드</small></div><div className="archive-progress-summary__total"><span>전체 아카이브</span><strong>{archiveOwned} <i>/</i> {allCards.length}</strong><small>2개 컬렉션 합계</small></div><button aria-expanded={progressOpen} onClick={() => setProgressOpen(!progressOpen)}>등급별 진행 보기 <span>→</span></button></div></header>
    {progressOpen && <section className="progress-panel" aria-label="등급별 컬렉션 진행도"><p>컬렉션 진행도</p>{rarities.slice(1).map((item) => { const subset = cards.filter((card) => card.rarity === item); const count = subset.filter((card) => owned.has(card.no)).length; return <div key={item}><span>{rarityLabels[item]}</span><b>{count} / {subset.length}</b><em><i style={{ width: `${subset.length ? count / subset.length * 100 : 0}%` }}/></em></div>})}</section>}
    <div className="archive-controls"><div className="rarity-tabs">{rarities.map((item) => <button key={item} aria-pressed={rarity === item} className={rarity === item ? "is-active" : ""} onClick={() => setRarity(item)}>{item === "ALL" ? "전체" : rarityLabels[item]}</button>)}</div><div className="archive-tools"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="이름으로 검색" aria-label="이름 검색"/><span>정렬 : 카드 번호</span></div><div className="status-tabs">{(["ALL", "OWNED", "UNDISCOVERED"] as const).map((item) => <button key={item} aria-pressed={status === item} className={status === item ? "is-active" : ""} onClick={() => setStatus(item)}>{item === "ALL" ? "전체" : item === "OWNED" ? "보유" : "미보유"}</button>)}</div></div>
    <div className="archive-grid">{visibleCards.map((card, index) => owned.has(card.no) ? <button className="archive-card collection-card" key={card.no} onClick={(event) => onSelect(card, event.currentTarget)} aria-label={`${card.name}, ${rarityLabels[card.rarity]}, ${cardValue(card).toLocaleString("ko-KR")}원 상세 보기`}>{renderCard(card, index + 1, true)}<small>NO. {card.no}</small>{(quantities.get(card.no) ?? 1) > 1 && <b className="archive-card__quantity">×{quantities.get(card.no)}</b>}<strong className="archive-card__value"><span>예상 가치</span>{cardValue(card).toLocaleString("ko-KR")}원</strong></button> : <article className="archive-locked" key={card.no}><div className="archive-locked__silhouette"><span>?</span></div><small>NO. {card.no}</small></article>)}</div>
  </>;
}

function Showcase({ cards, slots, coin, expansionPrice, expansionSize, onExpand, onPickSlot, onRemove, renderCard, onSelect }: { cards: CollectionCard[]; slots: (string | null)[]; coin: number; expansionPrice: number; expansionSize: number; onExpand: () => void; onPickSlot: (slot: number) => void; onRemove: (slot: number) => void; renderCard: Props["renderCard"]; onSelect: (card: CollectionCard, trigger?: HTMLButtonElement) => void }) {
  const displayed = slots.filter(Boolean).length;
  const [editing, setEditing] = useState(false);
  return <section className="showcase-room"><header className="showcase-hero"><div><p className="eyebrow">내 쇼케이스</p><h1>FAVORITE<br/><i>CARDS.</i></h1><p>나만의 컬렉션을 전시해보세요.</p></div><div><strong>{String(displayed).padStart(2, "0")} <i>/</i> {String(slots.length).padStart(2, "0")}</strong><small>전시 중</small><button className={`showcase-edit ${editing ? "is-active" : ""}`} onClick={() => setEditing(!editing)}>{editing ? "완료" : "쇼케이스 편집"}</button></div></header><div className="showcase-nav"><button aria-label="이전 쇼케이스">‹</button><b>쇼케이스 01</b><button aria-label="다음 쇼케이스">›</button></div><p className="showcase-divider">나만의 전시</p><div className={`showcase-grid ${editing ? "is-editing" : ""}`}>{slots.map((cardNo, slot) => { const card = cards.find((item) => item.no === cardNo); return <article className={`toploader ${card ? "toploader--filled" : ""}`} key={slot}>{card ? <><button className="toploader__card collection-card" onClick={(event) => onSelect(card, event.currentTarget)}>{renderCard(card, slot + 1, true)}<span className="toploader__view">카드 보기</span></button><button className="toploader__remove" onClick={() => onRemove(slot)} aria-label={`${card.name} 전시에서 제거`}>{editing ? "제거" : "카드 제거"}</button><footer><b>{String(slot + 1).padStart(2, "0")}</b>{card.name}<small>{rarityLabels[card.rarity]} · NO. {card.no}</small></footer></> : <button className="toploader__add" onClick={() => onPickSlot(slot)}><b>＋</b><span>카드 추가</span><small>{String(slot + 1).padStart(2, "0")}</small></button>}</article>})}<button className="showcase-expand" onClick={onExpand} disabled={coin < expansionPrice}><b>＋</b><span>전시 슬롯 {expansionSize}칸 추가</span><small>{expansionPrice.toLocaleString()}원</small>{coin < expansionPrice && <em>잔액이 부족합니다</em>}</button></div></section>;
}

function Detail({ card, owned, onClose, onAdd, renderCard }: { card: CollectionCard; owned: boolean; onClose: () => void; onAdd: () => void; renderCard: Props["renderCard"] }) {
  const [flipped, setFlipped] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); const onKeyDown = (event: KeyboardEvent) => { if (event.key !== "Escape") return; event.preventDefault(); event.stopPropagation(); closeRef.current?.click(); }; window.addEventListener("keydown", onKeyDown); return () => window.removeEventListener("keydown", onKeyDown); }, [onClose]);
  return <div className="collection-modal collection-card-viewer" role="dialog" aria-modal="true" aria-label={`${card.name} 카드 상세`}><button className="collection-modal__backdrop" aria-label="닫기" onClick={onClose}/><section><button ref={closeRef} className="collection-modal__close" onClick={onClose} aria-label="카드 상세 닫기">×</button><button className={`collection-detail-flip ${flipped ? "is-flipped" : ""}`} onClick={() => setFlipped((value) => !value)} aria-label="카드 뒤집기"><span className="collection-detail-flip__inner"><span className="collection-detail-flip__face">{renderCard(card, Number(card.no))}</span><span className="collection-detail-flip__face collection-detail-flip__back"><CardBackFace /></span></span></button><p className="collection-detail-hint">카드를 눌러 뒤집기</p>{owned && <button className="collection-modal__add collection-viewer-add" onClick={onAdd}>쇼케이스에 추가 <span>→</span></button>}</section></div>;
}
function Picker({ cards, owned, slot, onChoose, onClose }: { cards: CollectionCard[]; owned: Set<string>; slot: number; onChoose: (cardNo: string) => void; onClose: () => void }) {
  const ownedCards = cards.filter((card) => owned.has(card.no));
  return <div className="showcase-picker" role="dialog" aria-modal="true"><button className="showcase-picker__backdrop" onClick={onClose} aria-label="닫기"/><section><button className="showcase-picker__close" onClick={onClose}>×</button><p className="eyebrow">카드 선택</p><h2>전시 슬롯 {String(slot + 1).padStart(2, "0")}</h2>{ownedCards.length ? <div>{ownedCards.map((card) => <button key={card.no} onClick={() => onChoose(card.no)}><span>{rarityLabels[card.rarity]}</span><b>{card.name}</b><small>NO. {card.no}</small></button>)}</div> : <p>아직 전시할 카드가 없어요. 팩을 열어 첫 카드를 획득해보세요.</p>}</section></div>;
}
