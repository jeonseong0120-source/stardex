"use client";
import "./opening.css";
import "./pack-rarity-effects.css";
import "./booster-product.css";
import "./pack.css";
import "./depth.css";
import "./stack.css";
import "./reveal-flow.css";
import "./final-cards.css";
import "./raw-art.css";
import "./card-cleanup.css";
import "./card-system.css";
import "./tcg-shell.css";
import "./layout-fixes.css";
import "./card-scale.css";
import "./br-card.css";
import "./lobby.css";
import "./experience-tuning.css";
import "./luxury-tcg.css";
import "./card-back.css";
import "./opening-stage.css";
import "./landing-hero.css";
import "./reveal-modal.css";
import "./collection-experience.css";
import "./showcase-lighting.css";
import "./card-corrections.css";
import "./card-ownership.css";
import { CardBackFace, CardShell } from "../components/card-shell";
import { CollectionExperience } from "../components/collection/collection-experience";
import { MarketExperience } from "../components/market/market-experience";
import { PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./market-experience.css";
import "./mobile-safety.css";
import "./god-pack.css";
import "./attendance.css";
import "./notification-center.css";
import "./trade-card-previews.css";
import "./notification-card-previews.css";
import "./notification-card-detail.css";
import "./accessibility.css";
import "./result-actions.css";
import { getPack, type PackId } from "../components/packs/pack-catalog";
import { artwork, cards, completed, descriptions, displayTitles, english, type Card, type Rarity } from "../components/packs/card-data";
import { AuthWidget } from "../components/auth/auth-widget";
import { NotificationCenter } from "../components/notifications/notification-center";
import { drawPack, PACK_OPEN_PRICE, SHOWCASE_EXPANSION_PRICE, SHOWCASE_EXPANSION_SIZE } from "../lib/pack-opening";

type Opening = "shop" | "box" | "tear" | "deal" | "result";
type View = "shop" | "collection" | "market";
const accents:Record<Rarity,string>={"SECRET RARE":"#e8b8ff","SUPER RARE":"#ff8ca5","RARE":"#78bafc","COMMON":"#c3c6d2",UR:"#f6c65c",BR:"#24242b",MR:"#c59aff"};
function CardFace({card,serial,small=false}:{card:Card;serial:number;small?:boolean}){const serialNo=`${getPack(card.packId??"youtube").cardPrefix}-${card.no}-${String(serial).padStart(6,"0")}`;if(completed[card.name])return <article className={`tcg-complete ${small?"tcg-complete--compact":""}`}><img src={completed[card.name]} alt={`${card.name} 완성 카드`} loading={small?"lazy":"eager"} decoding="async"/></article>;return <CardShell cardKey={card.no} name={displayTitles[card.no]||displayTitles[card.name]||card.name} englishName={english[card.no]||english[card.name]} rarity={card.rarity} serial={serialNo} skill={card.flavor} flavor={descriptions[card.no]||descriptions[card.name]||"크리에이터의 한 장면을 기록한 STARDEX 카드."} artwork={artwork[card.no]||artwork[card.name]} accent={accents[card.rarity]} palette={card.palette} compact={small}/>}
function CardBack({index,flipped,children}:{index:number;flipped:boolean;children:React.ReactNode}){return <button className={`reveal-card ${flipped?"flipped":""}`} style={{"--i":index} as React.CSSProperties} aria-label={`${index+1}번째 카드 공개`}><span className="reveal-inner"><span className="card-back"><CardBackFace/></span><span className="card-front">{children}</span></span></button>}
export default function Home(){
  const [coin,setCoin]=useState(3000),[pulls,setPulls]=useState<Card[]>([]),[opening,setOpening]=useState<Opening>("shop"),[pack,setPack]=useState<Card[]>([]),[packType,setPackType]=useState<PackId>("youtube"),[godPack,setGodPack]=useState(false),[flipped,setFlipped]=useState<number[]>([]),[revealing,setRevealing]=useState(false),[view,setView]=useState<View>("shop"),[drag,setDrag]=useState(0),[showcase,setShowcase]=useState<(string|null)[]>(Array(9).fill(null)),[collectionUserId,setCollectionUserId]=useState<string|null>(null),[attendanceToast,setAttendanceToast]=useState<string|null>(null),[attendanceComplete,setAttendanceComplete]=useState<boolean|null>(null),[resultKinds,setResultKinds]=useState<("new"|"duplicate")[]>([]),[resultCounts,setResultCounts]=useState<number[]>([]); const start=useRef(0);
  const navigate=useCallback((next:View)=>{setView(next);const hash=next==="market"?"#exchange":`#${next}`;if(window.location.hash!==hash)window.history.pushState(null,"",hash)},[]);
  useEffect(()=>{const syncRoute=()=>{const hash=window.location.hash;setView(hash==="#exchange"?"market":hash==="#collection"||hash==="#showcase"||hash.startsWith("#card/")?"collection":"shop")};syncRoute();window.addEventListener("hashchange",syncRoute);window.addEventListener("popstate",syncRoute);return()=>{window.removeEventListener("hashchange",syncRoute);window.removeEventListener("popstate",syncRoute)}},[]);
  useEffect(()=>{document.title=view==="collection"?"STARDEX — 컬렉션":view==="market"?"STARDEX — 거래소":opening!=="shop"?"STARDEX — 팩 개봉":"STARDEX — Digital Card Collection"},[opening,view]);
  const owned=useMemo(()=>new Set(pulls.map(c=>c.no)),[pulls]);
  const quantities=useMemo(()=>{const values=new Map<string,number>();pulls.forEach(card=>values.set(card.no,(values.get(card.no)??0)+1));return values},[pulls]);
  const saveShowcase=async(nextShowcase:(string|null)[])=>{if(!collectionUserId)return;const response=await fetch("/api/collection",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({showcase:nextShowcase})});if(!response.ok)throw new Error("쇼케이스를 저장하지 못했습니다.")};
  const reloadCollection=useCallback(async()=>{try{const me=await fetch("/api/me");if(!me.ok)return;const account=await me.json();if(!account?.user?.id)return;const response=await fetch("/api/collection");if(!response.ok)return;const saved=await response.json();const restored=(saved.cards??[]).flatMap((row:{card:{id:string};quantity:number})=>{const card=cards.find(item=>item.no===row.card.id);return card?Array.from({length:Math.max(1,row.quantity)},()=>card):[]});setPulls(restored);setCoin(typeof saved.state?.coin==="number"?saved.state.coin:3000);const slots=Array.isArray(saved.state?.showcase)?saved.state.showcase.filter((card:string|null)=>card===null||cards.some(item=>item.no===card)):[];setShowcase([...slots,...Array(Math.max(0,9-slots.length)).fill(null)]);setCollectionUserId(account.user.id);}catch{}},[]);
  useEffect(()=>{const task=window.setTimeout(()=>void reloadCollection(),0);return()=>window.clearTimeout(task)},[reloadCollection]);
  const claimAttendance=useCallback(async(showStatus=false)=>{try{const response=await fetch("/api/attendance",{method:"POST"});if(!response.ok)return;const result=await response.json() as {claimed:boolean;reward:number;coin:number;date:string;lastAttendanceDate:string};setCoin(result.coin);const complete=result.lastAttendanceDate===result.date;setAttendanceComplete(complete);if(result.claimed||showStatus){setAttendanceToast(result.claimed?`오늘의 출석 보상 · +${result.reward.toLocaleString()}원`:`오늘의 출석을 완료했어요 · 내일 다시 만나요`);window.setTimeout(()=>setAttendanceToast(null),4200)}}catch{}},[]);
  useEffect(()=>{if(!collectionUserId)return;const task=window.setTimeout(()=>void claimAttendance(),0);return()=>window.clearTimeout(task)},[claimAttendance,collectionUserId]);
  const packCards=cards.filter(card=>(card.packId??"youtube")===packType);
  const beginOpening=(nextPack:Card[],isGodPack:boolean,kinds:("new"|"duplicate")[]=[],counts:number[]=[])=>{setPack(nextPack);setGodPack(isGodPack);setResultKinds(kinds);setResultCounts(counts);setFlipped([]);setDrag(0);setOpening("tear")};
  const buy=async()=>{if(!packCards.length)return;if(!collectionUserId){if(coin<PACK_OPEN_PRICE)return;const localCatalog=packCards.map(card=>({id:card.no,name:card.name,rarity:card.rarity,artworkUrl:artwork[card.no]??artwork[card.name]??"/card-placeholder.png",packId:packType}));const result=drawPack(localCatalog,packType);const nextPack=result.cards.map(card=>cards.find(item=>item.no===card.id)).filter((card):card is Card=>Boolean(card));setCoin((value)=>value-PACK_OPEN_PRICE);beginOpening(nextPack,result.godPack);return}try{const response=await fetch("/api/packs/open",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({packId:packType})});if(!response.ok)return;const result=await response.json() as {cards:{id:string}[];godPack:boolean;coin:number;kinds:("new"|"duplicate")[];counts:number[]};const nextPack=result.cards.map(card=>cards.find(item=>item.no===card.id)).filter((card):card is Card=>Boolean(card));if(nextPack.length!==5)return;setCoin(result.coin);beginOpening(nextPack,result.godPack,result.kinds,result.counts)}catch{}};
  const expandShowcase=async()=>{if(coin<SHOWCASE_EXPANSION_PRICE)return;const response=await fetch("/api/marketplace",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"showcase-expand"})});if(!response.ok)return;const result=await response.json() as {coin:number};const nextShowcase=[...showcase,...Array(SHOWCASE_EXPANSION_SIZE).fill(null)];setCoin(result.coin);setShowcase(nextShowcase);void saveShowcase(nextShowcase)};
useEffect(()=>{if(opening!=="box")return;const timer=window.setTimeout(()=>setOpening("tear"),3200);return()=>window.clearTimeout(timer)},[opening]);
  const begin=(e:PointerEvent<HTMLDivElement>)=>{start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)};
  const move=(e:PointerEvent<HTMLDivElement>)=>{if(!start.current)return;const next=Math.max(0,Math.min(100,(start.current-e.clientY)*1.25));setDrag(next);if(next>=100){start.current=0;setTimeout(()=>setOpening("deal"),180)}};
  const end=()=>{if(drag<100)setDrag(0);start.current=0};
  const flip=(index:number)=>{if(revealing||flipped.includes(index))return;const next=[...flipped,index],rarity=pack[index].rarity,effect=rarity==="SUPER RARE"?"pull-sr":rarity==="MR"?"pull-mr":rarity==="UR"?"pull-ur":rarity==="BR"?"pull-br":"",suspense=rarity==="MR"?650:rarity==="UR"?850:rarity==="BR"?1000:0,duration=suspense?suspense+900:900;setRevealing(true);if(effect)document.body.classList.add(effect);if(suspense)setTimeout(()=>setFlipped(next),suspense);else setFlipped(next);setTimeout(()=>{if(effect)document.body.classList.remove(effect);setRevealing(false)},duration);if(next.length===5){const nextPulls=[...pulls,...pack];if(!collectionUserId){const nextCounts=new Map(quantities),kinds=pack.map(card=>{const duplicate=nextCounts.has(card.no);nextCounts.set(card.no,(nextCounts.get(card.no)??0)+1);return duplicate?"duplicate":"new"}),counts=pack.map(card=>nextCounts.get(card.no)??1);setResultKinds(kinds);setResultCounts(counts)}setPulls(nextPulls);if(collectionUserId)void reloadCollection();setTimeout(()=>setOpening("result"),duration+120)}};
  const reset=()=>{setOpening("shop");setPack([]);setGodPack(false);setFlipped([]);setResultKinds([]);setResultCounts([])};
  const updateShowcase=(nextShowcase:(string|null)[])=>{setShowcase(nextShowcase);void saveShowcase(nextShowcase).catch(()=>void reloadCollection())};
  return <main className="app-shell"><nav className="topbar"><a className="logo" href="#shop" onClick={()=>{navigate("shop");reset()}}>STARDEX</a><div className="nav-links"><button className={view==="shop"?"active":""} onClick={()=>{navigate("shop");reset()}}>팩 샵</button><button className={view==="collection"?"active":""} onClick={()=>navigate("collection")}>컬렉션</button><button className={view==="market"?"active":""} onClick={()=>navigate("market")}>거래소</button></div><div className="topbar-actions"><div className="balance">{coin.toLocaleString()}원</div>{collectionUserId&&<><button className={`attendance-button ${attendanceComplete?"is-complete":""}`} onClick={()=>void claimAttendance(true)} aria-label={attendanceComplete?"오늘 출석 완료. 보상 내역 보기":"오늘의 출석 확인"} title={attendanceComplete?"오늘의 출석 보상: 10,000원":"오늘의 출석 확인"}><b>✦</b><span>{attendanceComplete?"출석 완료":"출석"}</span></button></>}<AuthWidget />{collectionUserId&&<NotificationCenter active={Boolean(collectionUserId)} onCollectionRefresh={reloadCollection} onOpenExchange={()=>navigate("market")}/>}</div></nav>{view==="collection"?<CollectionExperience cards={cards} owned={owned} quantities={quantities} showcase={showcase} onShowcaseChange={updateShowcase} coin={coin} showcaseExpansionPrice={SHOWCASE_EXPANSION_PRICE} showcaseExpansionSize={SHOWCASE_EXPANSION_SIZE} onExpandShowcase={expandShowcase} renderCard={(card,serial,small)=><CardFace card={card as Card} serial={serial} small={small}/>}/>:view==="market"?<MarketExperience cards={cards} quantities={quantities} coin={coin} onCollectionRefresh={reloadCollection} renderCard={(card,serial,small)=><CardFace card={card as Card} serial={serial} small={small}/>}/>:opening==="shop"?<Shop coin={coin} packType={packType} onPackChange={setPackType} packCards={packCards} buy={buy}/>:opening==="result"?<ResultFlow pack={pack} packType={packType} godPack={godPack} resultKinds={resultKinds} resultCounts={resultCounts} coin={coin} buy={buy} reset={reset}/>:<OpeningFlow mode={opening} pack={pack} packType={packType} godPack={godPack} drag={drag} flipped={flipped} begin={begin} move={move} end={end} flip={flip} reset={reset} owned={owned}/>} {attendanceToast&&<div className="showcase-toast attendance-toast" role="status"><b>✦</b><span>{attendanceToast}</span></div>}{view==="shop"&&opening==="shop"&&<SiteNotice/>}<footer>STARDEX는 비상업적 팬 프로젝트입니다. © 2026</footer></main>
}
function SiteNotice(){return <aside className="site-notice" aria-label="STARDEX 안내"><p className="eyebrow">안내</p><h2>STARDEX는 독립 팬 제작 사이트입니다.</h2><p>본 게임 및 사이트는 특정 유튜버·크리에이터와 공식적으로 관련이 없으며, 수익 목적 없이 운영됩니다.</p><div><b>카드 정보 제보</b><span>“XXX님도 추가해주세요.” · “XXX님 내려주세요.” · “XXX님 등급을 변경해주세요.” · “XXX님 카드 정보를 수정해주세요.”</span></div><p>문의 및 수정 제안은 <a href="mailto:jeonseong0120@gmail.com">jeonseong0120@gmail.com</a>으로 부탁드립니다.</p></aside>}
function Shop({coin,buy,packType,onPackChange,packCards}:{coin:number;buy:()=>void;packType:PackId;onPackChange:(id:PackId)=>void;packCards:Card[]}){
  const packOptions: PackId[] = ["youtube", "moe", "lol"];
  const selectedPack = getPack(packType);
  const movePack = (direction: -1 | 1) => {
    const currentIndex = packOptions.indexOf(packType);
    onPackChange(packOptions[(currentIndex + direction + packOptions.length) % packOptions.length]);
  };
  return <section className="lobby-view">
    <div className="lobby-heading">
      <p className="eyebrow">STARDEX 카드 컬렉션</p>
      <h1>CHOOSE A PACK.</h1>
    </div>
    <div className="box-carousel box-carousel--packs" aria-label="STARDEX 팩 선택">
      <button className="pack-arrow pack-arrow--left" onClick={()=>movePack(-1)} aria-label="이전 팩">‹</button>
      <button className={`booster-box booster-box--product ${packType==="youtube"?"is-selected":""}`} style={{"--side":packType==="youtube"?0:-1,"--order":packType==="youtube"?2:1} as React.CSSProperties} onClick={()=>onPackChange("youtube")} aria-label="크리에이터 팩 선택">
        <span className="product-box" aria-hidden="true"><span className="product-box__lid"/><span className="product-box__side"/><span className="product-box__front"/></span>
      </button>
      <button className={`booster-box booster-box--moe ${packType==="moe"?"is-selected":""}`} style={{"--side":packType==="moe"?0:1,"--order":packType==="moe"?2:1} as React.CSSProperties} onClick={()=>onPackChange("moe")} aria-label="모에몬 컬렉션 팩 선택">
        <img className="moe-box-render" src="/moe-collection-product-v2.webp" alt="STARDEX 모에몬 컬렉션 박스와 부스터 팩" loading="lazy" decoding="async"/>
      </button>
      <button className={`booster-box booster-box--lol ${packType==="lol"?"is-selected":""}`} style={{"--side":packType==="lol"?0:1,"--order":packType==="lol"?2:1} as React.CSSProperties} onClick={()=>onPackChange("lol")} aria-label="롤 프로게이머 팩 선택">
        <img className="lol-box-render" src="/lol-pro-player-pack-box.png" alt="STARDEX 롤 프로게이머 팩 박스와 부스터 팩" loading="lazy" decoding="async"/>
      </button>
      <button className="pack-arrow pack-arrow--right" onClick={()=>movePack(1)} aria-label="다음 팩">›</button>
    </div>
    <div className="open-area">
      <div className="selected-pack-label"><b>{selectedPack.label}</b><span>{selectedPack.subtitle}</span></div>
      <button className="open-button" onClick={buy} disabled={coin<PACK_OPEN_PRICE||!packCards.length}>{packCards.length?"이 박스 열기":"카드 준비 중"} <span>{packCards.length?`${PACK_OPEN_PRICE.toLocaleString()}원`:""}</span></button>
    </div>
  </section>
}
function OpeningFlow({mode,pack,packType,godPack,drag,flipped,begin,move,end,flip,reset,owned}:{mode:Opening;pack:Card[];packType:PackId;godPack:boolean;drag:number;flipped:number[];begin:(e:PointerEvent<HTMLDivElement>)=>void;move:(e:PointerEvent<HTMLDivElement>)=>void;end:()=>void;flip:(i:number)=>void;reset:()=>void;owned:Set<string>}){const series=getPack(packType);if(mode==="box")return <section className={`box-opening-screen box-opening-screen--${packType}`} aria-label={`${series.label} 개봉 중`}><p className="eyebrow">{series.label} 개봉 중</p><div className="opening-assembly"><span className="opening-assembly__shadow"/><div className="opening-assembly__box"><span className="opening-assembly__rear"/><span className="opening-assembly__lid"/><span className="opening-assembly__pack opening-assembly__pack--one"/><span className="opening-assembly__pack opening-assembly__pack--two"/><span className="opening-assembly__pack opening-assembly__pack--three"/><span className="opening-assembly__side"/><span className="opening-assembly__front"/></div></div><p className="box-opening-copy">{series.openingCopy}</p></section>;if(mode==="tear")return <section className={`opening-screen opening-screen--tear opening-screen--${packType}${godPack?" opening-screen--god":""}`}><div className="tear-atmosphere" aria-hidden="true"><span/><span/><span/><span/></div><div className="tear-copy">{godPack&&<p className="god-pack-badge">✦ GOD PACK ✦</p>}<p className="eyebrow">{godPack?"MR · UR · BR ONLY":series.openingEyebrow}</p><h2>{godPack?<>GOD PACK<br/><i>HAS AWAKENED.</i></>:<>위로 밀어서<br/><i>팩을 뜯으세요.</i></>}</h2><p>{godPack?"All five cards are drawn from the highest rarity pool.":series.openingCopy}</p></div><div className="tear-zone" onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><div className="tear-pack" style={{transform:`translateY(${-drag*.45}px)`,clipPath:`polygon(0 ${drag*.45}%,100% 0,100% 100%,0 100%)`}}><img className="tear-pack__render" src={series.packArt} alt={`${series.label} 부스터 팩`}/></div><div className="tear-line" style={{bottom:`${drag}%`}}><b>✂</b></div></div><p className="drag-hint">{drag?`${Math.round(drag)}%`:"위로 밀기"}</p></section>;if(mode==="deal")return <section className={`opening-screen deal-screen deal-screen--${packType}${godPack?" deal-screen--god":""}`}>{godPack&&<p className="god-pack-badge">✦ GOD PACK ✦</p>}<p className="eyebrow">{godPack?"HIGH RARITY DRAW · TAP TO REVEAL":`${series.label} · 카드를 눌러 공개하세요`}</p><h2>{godPack?"THE STARS ALIGNED.":"무엇이 나왔을까."}</h2><div className="reveal-fan">{pack.map((card,index)=><div key={`${card.no}-${index}`} onClick={()=>flip(index)}><CardBack index={index} flipped={flipped.includes(index)}><CardFace card={card} serial={pullsSerial(index)}/></CardBack></div>)}</div><p className="drag-hint">{flipped.length} / 5 공개됨</p></section>;const fresh=pack.filter(c=>!owned.has(c.no)).length;return <section className={`result-screen result-screen--${packType}${godPack?" result-screen--god":""}`}><p className="eyebrow">{godPack?"GOD PACK · RESULTS":`${series.label} · PACK RESULTS`}</p><h2>COLLECTION<br/><i>UPDATED</i></h2><div className="result-grid">{pack.map((card,index)=><div className="result-item" key={`${card.no}-${index}`}><CardFace card={card} serial={pullsSerial(index)}/><b className={owned.has(card.no)?"duplicate":"new"}>{owned.has(card.no)?"DUPLICATE +1":"NEW"}</b></div>)}</div><p className="summary"><b>{fresh} NEW CARD{fresh===1?"":"S"}</b> · Duplicate cards will be available for Dust conversion later.</p><button className="open-button" onClick={reset}>BACK TO SHOP</button></section>}
const pullsSerial=(index:number)=>Math.floor(Date.now()/1000)%100000+index;
function ResultFlow({pack,packType,godPack,resultKinds,resultCounts,coin,buy,reset}:{pack:Card[];packType:PackId;godPack:boolean;resultKinds:("new"|"duplicate")[];resultCounts:number[];coin:number;buy:()=>void;reset:()=>void}){
  const series=getPack(packType);
  const fresh=resultKinds.filter((kind)=>kind==="new").length;
  return <section className={`result-screen result-screen--${packType}${godPack?" result-screen--god":""}`}>
    <p className="eyebrow">{godPack?"GOD PACK · RESULTS":`${series.label} · PACK RESULTS`}</p>
    <h2>COLLECTION<br/><i>UPDATED</i></h2>
    <div className="result-grid">{pack.map((card,index)=>{
      const duplicate=resultKinds[index]==="duplicate";
      return <div className="result-item" key={`${card.no}-${index}`}><CardFace card={card} serial={pullsSerial(index)}/><b className={duplicate?"duplicate":"new"}>{duplicate?`DUPLICATE ×${resultCounts[index]??2}`:"NEW"}</b></div>
    })}</div>
    <p className="summary"><b>{fresh} NEW CARD{fresh===1?"":"S"}</b> · Duplicate cards are kept in your collection for future selling.</p>
    <div className="result-actions">
      <button className="open-button" onClick={buy} disabled={coin < PACK_OPEN_PRICE}>같은 팩 다시 열기 <span>{PACK_OPEN_PRICE.toLocaleString()}원</span></button>
      <button className="result-actions__back" onClick={reset}>BACK TO SHOP</button>
    </div>
  </section>
}
