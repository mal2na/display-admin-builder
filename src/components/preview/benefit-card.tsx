'use client';
// 혜택형 코너 미리보기 — SB Figma 프리뷰(/assets/sb-preview/*.png) 디자인을 '코드'로 재현한 반응형 카드.
//  정적 이미지 대신 이걸 쓰면 빌더 우측 ③ 코너 콘텐츠 설정 입력(코너 타이틀·상단 이미지·탭·CTA·추가 인포메이션 등)이
//  좌측 미리보기에 즉시 반영된다(2026-11-25 사용자 요청: 전부 코드로, 등록된 SB 이미지 디자인 기반).
//  디자인군(designKey): list(리스트) · carousel(캐러셀) · attendance(출석체크) · roulette(룰렛) · barcode(바코드).
import { ChevronRight, Info, MapPin, Sparkles, Check } from 'lucide-react';
import { topMediaNode } from './top-media';
import type { PreviewCorner, PreviewComponent, PreviewAtom } from './blocks';

export type BenefitDesign = 'list' | 'carousel' | 'attendance' | 'roulette' | 'barcode';

/** SB 프리뷰 이미지 경로 → 디자인군. (파일명 기준: program-carousel / attendance / roulette / program-barcode / 그 외=list) */
export function benefitDesignKey(sbImage?: string | null): BenefitDesign | null {
  if (!sbImage) return null;
  const f = sbImage.toLowerCase();
  if (f.includes('carousel')) return 'carousel';
  if (f.includes('attendance')) return 'attendance';
  if (f.includes('roulette')) return 'roulette';
  if (f.includes('barcode')) return 'barcode';
  if (f.includes('affiliate') || f.includes('event') || f.includes('mission') || f.includes('program') || f.includes('support')) return 'list';
  return null;
}

const PH = /^(CornerTitle|SubTitle|SubText|ItemTitle|ButtonText|Title|Chip\d*|Label|전체|카테고리|메뉴\d*|제휴사|혜택|미션)/i;
const clean = (s?: string | null) => (s && !PH.test(s.trim()) ? s.trim() : '');

// 혜택 문구는 BENEFIT_TEXT 아톰으로 저장된다(compositionToPreviewCorner·blockComp). 이를 포함해야
//  리스트 카드가 '큰 글씨=혜택 문구(BENEFIT_TEXT/TEXT), 작은 글씨=브랜드(INFO)'로 렌더된다(2026-12-04 사용자: SB node 30354-114037).
const txtAtoms = (atoms: PreviewAtom[]) => atoms.filter((a) => a.atomType === 'BENEFIT_TEXT' || a.atomType === 'TEXT' || a.atomType === 'INFO');
const imgOf = (atoms: PreviewAtom[]) => atoms.find((a) => a.imageUrl)?.imageUrl ?? null;

type Item = { title: string; sub: string; image: string | null; price?: string; rec?: boolean; ph?: boolean; btn?: string; tag?: string };
function itemsOf(components: PreviewComponent[] | undefined, fallbackTitle: string, fallbackSub: string, n: number): Item[] {
  const comps = (components ?? []).filter((c) => c.componentType !== '선택형');
  const out: Item[] = [];
  for (const c of comps) {
    const ts = txtAtoms(c.atoms);
    // 큰 글씨 = 혜택 문구(ts[0]). 텍스트 아톰이 있는데 비어 있으면(운영자 미입력) 브랜드명(c.name)으로 새지 않고
    //  placeholder를 쓴다 — c.name은 혜택형에서 브랜드명이라 큰 글씨에 올라오면 안 됨(2026-12-04 사용자).
    const title = clean(ts[0]?.content) || (ts.length ? fallbackTitle : clean(c.name)) || fallbackTitle;
    const sub = clean(ts[1]?.content) || fallbackSub;
    // 금액 = PRICE 아톰(혜택프로그램 캐러셀 카드 금액 슬롯, 2026-12-04). 값은 플레이스홀더 필터 없이 그대로(99%·월 00원 등).
    const price = (c.atoms.find((a) => a.atomType === 'PRICE')?.content ?? '').trim() || undefined;
    // ph = 아직 내용이 없는 자리(큰 글씨가 자리표시자) — 시안의 태그 자리표시자는 이런 빈 카드에만 그린다.
    // 참여 버튼 문구 = CTA 아톰(미션형 리스트 행별 버튼, 2026-12-09). 운영자 입력값이라 자리표시자 필터(clean) 없이 그대로 — '혜택 받기'처럼 '혜택'으로 시작해도 살린다.
    const btnRaw = (c.atoms.find((a) => a.atomType === 'CTA')?.content ?? '').trim();
    const btn = btnRaw && btnRaw !== 'ButtonText' && btnRaw !== 'CTA' ? btnRaw : undefined;
    // 혜택 태그 = BADGE 아톰(혜택프로그램 캐러셀 행별 입력, 2026-12-09). 운영자 입력값이라 그대로.
    const tag = (c.atoms.find((a) => a.atomType === 'BADGE')?.content ?? '').trim() || undefined;
    out.push({ title, sub, image: imgOf(c.atoms), price, rec: !!c.rec, ph: title === fallbackTitle, btn, tag });
  }
  while (out.length < n) out.push({ title: fallbackTitle, sub: fallbackSub, image: null, ph: true });
  return out.slice(0, Math.max(n, out.length === 0 ? n : out.length));
}

// 미션 보상 행의 버튼명 = 첫 비-선택형 컴포넌트의 CTA 아톰 content(빌더에서 운영자가 편집, 2026-12-04). 없으면 placeholder.
function ctaOf(components: PreviewComponent[] | undefined): string {
  for (const c of (components ?? []).filter((x) => x.componentType !== '선택형')) {
    const cta = (c.atoms ?? []).find((a) => a.atomType === 'CTA');
    const t = clean(cta?.content);
    if (t) return t;
  }
  return '';
}

function chipsOf(components: PreviewComponent[] | undefined): string[] {
  const chip = (components ?? []).find((c) => c.componentType === '선택형');
  // 필드코드로 남은 칩(Category1·Tab2 등)은 '{카테고리}' 자리표시자로 그린다(2026-12-09 사용자: 칩 자리표시자는 전부 {카테고리}).
  const got = (chip?.atoms ?? []).map((a) => clean(a.content) || clean(a.name)).filter(Boolean).map((l) => (/^(category|tab)\d*$/i.test(l) ? '{카테고리}' : l));
  return got.length ? got : ['{카테고리}', '{카테고리}', '{카테고리}', '{카테고리}', '{카테고리}'];
}

// SB Figma 토큰 실값(node 28951:60475, get_variable_defs) — Pretendard Variable 기준.
const CARD = 'overflow-hidden rounded-[28px] bg-white shadow-[0_10px_30px_-16px_rgba(6,12,31,0.25)] font-[\'Pretendard_Variable\',_Pretendard,_sans-serif]';
const INK = 'text-[#060c1f]', SUB = 'text-[#6c7691]'; // fg/neutral-solid · fg/neutral-subtle

/* 상단 이미지(상단 이미지형/배너 On) — 보라 그라데이션 placeholder 또는 실제 이미지 */
function TopImage({ corner }: { corner: PreviewCorner }) {
  const media = topMediaNode(corner.topMedia, 'aspect-[8/5]');
  if (media) return <>{media}</>;
  // HTML·로띠 방식인데 아직 미등록이면 이전 이미지가 아니라 자리표시자를 보여준다.
  const src = (corner.topMedia?.mode ?? 'image') === 'image' ? corner.bannerImageUrl : null;
  return src && /^(https?:|data:|\/assets\/)/.test(src)
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt="코너 대표 이미지" className="block aspect-[8/5] w-full object-cover" />
    : <div className="aspect-[8/5] w-full bg-gradient-to-b from-[#cdccec] via-[#e3e2f4] to-[#f5f4fb]" />;
}

/* 추천 맥락 헤더 — ✦(검색)/📍(거리) + 문구. 아이콘=brand #3a38ec, 문구=neutral-subtle */
function ContextHeader({ text, pin }: { text: string; pin?: boolean }) {
  return (
    <div className="flex items-center gap-1 text-[12px] font-medium leading-[18px] tracking-[-0.4px] text-[#6c7691]">
      {pin ? <MapPin className="h-4 w-4 shrink-0 fill-[#3a38ec] text-white" /> : <Sparkles className="h-4 w-4 shrink-0 fill-[#3a38ec] text-[#3a38ec]" />}
      <span className="truncate">{text || '{추천 맥락 헤더}'}</span>
    </div>
  );
}

// Title/18 semibold (18/600/24/-0.5)
function Title({ text, ph }: { text: string; ph: string }) {
  const t = clean(text) || ph;
  return <h3 className="whitespace-pre-line text-[17px] font-semibold leading-[23px] tracking-[-0.5px] text-[#060c1f]">{t}</h3>;
}

function SubCta({ text }: { text: string }) {
  // 랜딩 링크 버튼(서브 CTA) 자리표시자 — 코너 추가/코너 유형 관리(BenefitCornerPreview)와 동일하게 '{랜딩 링크 버튼}'으로(2026-12-04 사용자: 빌더가 {Label}로 떠서 불일치). 실제 버튼명을 입력하면 그 값이 뜬다.
  return <p className="flex items-center gap-0.5 text-[12px] font-medium leading-[18px] tracking-[-0.4px] text-[#6c7691]">{clean(text) || '{랜딩 링크 버튼}'} <ChevronRight className="h-3.5 w-3.5" /></p>;
}

// Chip — padding x12/y8, radius-999, Caption/13 semibold. 활성=border/neutral-solid, 비활성=border/neutral-subtle
function Chips({ labels }: { labels: string[] }) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-hidden px-1">
      {labels.slice(0, 5).map((c, i) => (
        <span key={i} className={`shrink-0 rounded-full border px-2.5 py-1.5 text-[12px] font-semibold leading-none tracking-[-0.4px] ${i === 0 ? 'border-[#060c1f] text-[#060c1f]' : 'border-[#00268c14] text-[#6c7691]'}`}>{c}</span>
      ))}
    </div>
  );
}

// 추가 인포메이션 — fg/brand-contrast #4b59ff
function InfoRow({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[12px] font-medium leading-[18px] tracking-[-0.4px] text-[#4b59ff]">
      <Info className="h-4 w-4 shrink-0 fill-[#4b59ff] text-white" />
      <span className="truncate">{text || '{추가 인포메이션}'}</span>
    </div>
  );
}

// 액션 버튼 — radius-12, border/neutral-mute, Body/16 semibold
function ActionButton({ label }: { label: string }) {
  return (
    <div className="flex h-[32px] w-full items-center justify-center rounded-[10px] border border-[#0b2c802e] px-4 text-center text-[13px] font-semibold tracking-[-0.4px] text-[#060c1f]">
      {(clean(label) && label.trim() !== 'CTA') ? clean(label) : '{액션 버튼}'}
    </div>
  );
}

/** 혜택형 코드 미리보기 — designKey에 맞춰 SB 디자인 재현. corner 필드로 반응형. itemButton=리스트 아이템 우측 {Label} pill(미션형 리스트). */
// 중분류(mid) → 타이틀/아이템 플레이스홀더 워딩. list·carousel 등 한 디자인을 여러 중분류가 공유하므로,
//  하드코딩('제휴사')이 아니라 실제 중분류로 치환해야 한다(2026-11-25 버그픽스: 이벤트형인데 제휴사로 보임).
const MID_TITLE_WORD: Record<string, string> = { 제휴사형: '제휴사', 이벤트형: '이벤트', 미션형: '미션', 혜택프로그램형: '혜택 프로그램', 이용지원형: '이용 지원', 바코드형: '바코드' };

/** 아이템 자리표시자(SB v0.41 35072-200265) — big=큰 글씨, small=작은 글씨. 코너 유형 관리·코너 추가·빌더 미리보기 공용. */
export function benefitItemPh(mid: string | undefined, design: BenefitDesign): { big: string; small: string } {
  if (design === 'attendance') return { big: '{리워드 설명 문구}', small: '{미션 설명 문구}' };
  if (design === 'carousel') return mid === '이용지원형' ? { big: '{이용 지원 콘텐츠 명}', small: '{카테고리}' } : { big: '{혜택 설명 문구}', small: '{카테고리}' };
  switch (mid) {
    case '제휴사형': return { big: '{혜택 설명 문구}', small: '{제휴사 명}' };
    case '이벤트형': return { big: '{이벤트 설명 문구}', small: '{이벤트 명}' };
    case '미션형': return { big: '{미션 명}', small: '{미션 설명 문구}' };
    case '이용지원형': return { big: '{이용 지원 콘텐츠 설명 문구}', small: '{이용 지원 콘텐츠 명}' };
    default: return { big: '{혜택 설명 문구}', small: '{브랜드 명}' }; // 혜택프로그램형·바코드형
  }
}

export function BenefitPreviewCard({ corner, design, squareThumb, itemButton, mid }: { corner: PreviewCorner; design: BenefitDesign; squareThumb?: boolean; itemButton?: boolean; mid?: string }) {
  // 중분류 워딩(있으면 공유 디자인의 하드코딩 플레이스홀더를 덮어씀).
  const tw = mid ? (MID_TITLE_WORD[mid] ?? mid.replace('형', '')) : null;
  // 타이틀 = 중분류명(형 포함) {제휴사형 타이틀}·{혜택 프로그램형 타이틀} — 코너 유형 상세 미리보기와 동일(2026-12-01 사용자: 카드 타이틀 전부 형).
  const titlePh = tw ? `{${tw}형 타이틀}` : null;
  // 아이템 자리표시자 — 시안(SB v0.41 35072-200265) 워딩. 예) 제휴사형 = {혜택 설명 문구} / {제휴사 명}.
  const itemPh = benefitItemPh(mid, design);
  const showImage = !!corner.bigBanner;
  const showContext = !!corner.contextHeader;
  // 코너 랜딩 링크(서브 CTA) — 사용 여부 Y면 값이 비어도 '{Label}' 플레이스홀더로 노출(SB PG558 제휴사형 8-5, 2026-11-30 사용자 요청). N이면 subTitle=null로 숨김.
  const showSubCta = corner.subTitle != null && corner.subTitle !== '';
  // 카테고리 탭(칩 밴드)은 기본 N — 운영자가 실제 카테고리를 불러왔을 때만 노출(2026-12-03 사용자 요청: 카테고리 탭 애초에 N으로). 시드의 플레이스홀더 선택형({Label}·카테고리 등)만으론 띄우지 않는다.
  const showChips = (() => {
    const chip = (corner.components ?? []).find((c) => c.componentType === '선택형');
    return (chip?.atoms ?? []).map((a) => clean(a.content) || clean(a.name)).filter(Boolean).length > 0;
  })();
  // 카테고리 Y인데 카테고리를 다 지운 상태(chipEmpty) — 점선 보더 '{카테고리}' 칩 하나로 자리만 표시(2026-12-09 사용자).
  const chipEmpty = !!(corner.components ?? []).find((c) => c.componentType === '선택형')?.chipEmpty;
  const emptyChip = <div className="flex"><span className="shrink-0 rounded-full border border-dashed border-[#b3b9c0] px-2.5 py-1.5 text-[12px] font-semibold leading-none tracking-[-0.4px] text-[#8b949e]">{'{카테고리}'}</span></div>;
  const showInfo = !!corner.information;
  const showBtn = !!corner.moreButtonUse;
  const ctxText = corner.contextHeaderText ?? '';
  const infoText = corner.informationText ?? '';
  const title = corner.mainTitle ?? corner.title ?? '';
  const sub = corner.subTitle ?? '';
  const btn = corner.moreButtonLabel ?? '';

  // 공통 헤더(이미지·맥락·타이틀·서브CTA)
  const Header = ({ ph, pin, context }: { ph: string; pin?: boolean; context: boolean }) => (
    <>
      {context && showContext && <ContextHeader text={ctxText} pin={pin} />}
      <Title text={title} ph={ph} />
      {showSubCta && <SubCta text={sub} />}
    </>
  );

  // ── 룰렛형: 응모 기회 2행 (라벨 neutral-mute / 값 neutral-solid)
  if (design === 'roulette') {
    return (
      <section className={CARD}>
        {showImage && <TopImage corner={corner} />}
        <div className="space-y-3 px-[24px] pb-[32px] pt-[32px]">
          <div className="space-y-2"><Header ph={titlePh ?? '{이벤트형 타이틀}'} context={false} /></div>
          <div className="space-y-3 pt-0.5">
            <div className="flex items-center justify-between text-[14px] tracking-[-0.4px]"><span className="font-medium text-[#6c7691]">남은 응모 기회</span><span className="font-semibold text-[#060c1f]">{'{n}'}회</span></div>
            <div className="flex items-center justify-between text-[14px] tracking-[-0.4px]"><span className="font-medium text-[#6c7691]">추가 응모 기회</span><span className="font-semibold text-[#060c1f]">{'{n}'}회</span></div>
          </div>
          {showInfo && <InfoRow text={infoText} />}
          {showBtn && <ActionButton label={btn} />}
        </div>
      </section>
    );
  }

  // ── 바코드형: 맥락(거리) + 아이템 1(원형 썸네일) + 바코드 스트립
  if (design === 'barcode') {
    const it = itemsOf(corner.components, itemPh.big, itemPh.small, 1)[0];
    return (
      <section className={CARD}>
        {showImage && <TopImage corner={corner} />}
        <div className="space-y-3 px-[24px] pb-[32px] pt-[32px]">
          {/* 맥락 헤더·타이틀·랜딩 링크 버튼을 한 묶음(tight)으로 — SB 30599-303970: 헤더→타이틀 간격 좁게. */}
          <div className="space-y-2">
            {showContext && <ContextHeader text={ctxText} pin />}
            <Title text={title} ph={titlePh ?? '{바코드형 타이틀}'} />
            {showSubCta && <SubCta text={sub} />}
          </div>
          <div className="flex items-center gap-3.5 pt-0.5">
            <Thumb image={it.image} big />
            <div className="min-w-0"><p className="text-[15px] font-semibold leading-[22px] tracking-[-0.4px] text-[#060c1f]">{it.title}</p><p className="mt-0.5 text-[12px] font-medium tracking-[-0.4px] text-[#6c7691]">{it.sub}</p></div>
          </div>
          <div className="pt-0.5">
            {/* 실제 바코드처럼 변동 폭 바(반복 단위 안에 2·1·3·1px 바 + 다양한 간격) */}
            <div className="h-[48px] w-full bg-[repeating-linear-gradient(90deg,#060c1f_0,#060c1f_2px,transparent_2px,transparent_4px,#060c1f_4px,#060c1f_5px,transparent_5px,transparent_8px,#060c1f_8px,#060c1f_11px,transparent_11px,transparent_13px,#060c1f_13px,#060c1f_14px,transparent_14px,transparent_17px)]" />
            <div className="mt-2 flex items-center justify-between text-[12px] tracking-[-0.4px]"><span className="tracking-[0.12em] text-[#6c7691]">1234 4561 1506 4932</span><span className="font-semibold text-[#4b59ff]">19:58</span></div>
          </div>
          {/* 바코드형은 추가 인포메이션(성격 디스크립션) 없음(2026-11-25 SB 확정). */}
        </div>
      </section>
    );
  }

  // ── 출석체크형: 요일 체크 7칸 + 보상 행
  if (design === 'attendance') {
    const checks = ['on', 'off', 'on', 'on', 'on', 'today', 'off'] as const; // SB v0.41 35072-200269 — 체크·미체크·체크×3·오늘(흰 칸)·미체크
    const reward = itemsOf(corner.components, itemPh.big, itemPh.small, 1)[0];
    const rewardBtn = ctaOf(corner.components) || '{참여 버튼}'; // 버튼명 = 운영자 편집값(없으면 placeholder)
    return (
      <section className={CARD}>
        {showImage && <TopImage corner={corner} />}
        <div className="space-y-3 px-[24px] pb-[32px] pt-[32px]">
          <div className="space-y-2"><Header ph={titlePh ?? '{미션형 타이틀}'} context={false} /></div>
          <div className="flex justify-between pt-0.5">
            {checks.map((st, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <span className={`grid h-8 w-8 place-items-center rounded-full ${st === 'on' ? 'bg-gradient-to-b from-[#5a63e2] to-[#4a52d4]' : st === 'today' ? 'border border-[#00268c14] bg-white' : 'bg-[#273b9d0d]'}`}>{st === 'on' && <Check className="h-[15px] w-[15px] text-white" strokeWidth={3} />}</span>
                <span className="text-[11px] font-medium tracking-[-0.4px] text-[#6c7691]">{'{요일}'}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#00268c14] pt-4">
            <div className="flex items-center gap-3.5">
              <Thumb image={reward.image} big />
              <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold leading-[22px] tracking-[-0.4px] text-[#060c1f]">{reward.title}</p><p className="mt-0.5 text-[12px] font-medium tracking-[-0.4px] text-[#6c7691]">{reward.sub}</p></div>
              <span className="shrink-0 rounded-full bg-[#273b9d0d] px-2.5 py-1 text-[10.5px] font-medium tracking-[-0.4px] text-[#6c7691]">{rewardBtn}</span>
            </div>
          </div>
          {showInfo && <InfoRow text={infoText} />}
          {showBtn && <ActionButton label={btn} />}
        </div>
      </section>
    );
  }

  // ── 캐러셀형: 가로 카드. 혜택프로그램 = {카테고리}/{혜택명}/금액 / 이용지원 = {카테고리}/{콘텐츠명} (SB 29527-70899·69648).
  //  뱃지/태그 칩은 세팅이 아직 없어 혜택프로그램·이용지원형 모두 프리뷰에서 미노출(2026-12-04 사용자 요청).
  if (design === 'carousel') {
    const isProgram = mid === '혜택프로그램형';
    const cards = itemsOf(corner.components, itemPh.big, itemPh.small, 3);
    const tagPh = mid === '이용지원형' ? '{콘텐츠 태그}' : '{혜택 태그}';
    return (
      <section className={CARD}>
        {showImage && <TopImage corner={corner} />}
        <div className="space-y-3 pb-[32px] pt-[32px]">
          <div className="space-y-2 px-[24px]"><Header ph={titlePh ?? '{혜택 프로그램형 타이틀}'} context /></div>
          {chipEmpty ? <div className="px-[24px]">{emptyChip}</div> : showChips && <div className="px-[24px]"><Chips labels={chipsOf(corner.components)} /></div>}
          <div className="flex gap-3 overflow-hidden px-[24px]">
            {cards.map((c, i) => c.rec ? (
              /* 추천 자리 카드 — 리스트형 추천 자리와 같은 표시(2026-12-09 사용자: 리스트형 전부 같은 방식). */
              <div key={i} className="w-[108px] shrink-0">
                <div className="grid h-[108px] w-full place-items-center rounded-[12px] border border-dashed border-[#c9b8f5] bg-[#f7f4ff] text-[#6D28D9]"><Sparkles className="h-5 w-5" /></div>
                <p className="mt-2 inline-flex items-center gap-0.5 rounded-full bg-[#ede9fe] px-1.5 py-0.5 text-[10px] font-bold text-[#6D28D9]"><Sparkles className="h-2.5 w-2.5" />추천</p>
                <p className="mt-0.5 text-[12px] font-medium leading-[16px] tracking-[-0.4px] text-[#8b7fc0]">추천이 고객마다 채워요</p>
              </div>
            ) : (
              <div key={i} className="w-[108px] shrink-0">
                <div className="h-[108px] w-full rounded-[12px] bg-[#eceff6]" />
                <p className="mt-2 text-[12px] font-medium tracking-[-0.4px] text-[#6c7691]">{c.sub}</p>
                <p className="text-[15px] font-semibold tracking-[-0.4px] text-[#060c1f]">{c.title}</p>
                {isProgram && (c.price
                  ? <p className="mt-1 text-[15px] font-bold tracking-[-0.4px] text-[#3a38ec]">{c.price}</p>
                  : <p className="mt-1 text-[15px] font-bold tracking-[-0.4px] text-[#3a38ec]">{'{최대 99%}'}</p>)}
                {/* 태그 — 시안(35072-200272·200274)의 {혜택 태그}/{콘텐츠 태그}. 운영자가 행에 태그를 넣으면 그 값(혜택프로그램, 2026-12-09), 없으면 빈 자리 카드에만 자리표시자. */}
                {(c.tag || c.ph) && <span className="mt-1.5 inline-block max-w-full truncate rounded-[4px] bg-[#273b9d14] px-1.5 py-0.5 align-top text-[10px] font-medium leading-[14px] tracking-[-0.4px] text-[#6c7691]">{c.tag || tagPh}</span>}
              </div>
            ))}
          </div>
          {(showInfo || showBtn) && (
            <div className="space-y-3 px-[24px]">
              {showInfo && <InfoRow text={infoText} />}
              {showBtn && <ActionButton label={btn} />}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ── 리스트형(기본): 세로 리스트(썸네일 + 타이틀 + 보조). 행 개수 = 실제 컴포넌트 개수를 따른다(최소 1).
  //  껍데기 '3개씩'은 패딩이 아니라 실제 컴포넌트 3개(guideCornerPreview count:3 · BenefitCornerPreview 3슬롯)에서 나온다 →
  //  운영자가 1개만 담으면 미리보기도 1개(③ 컴포넌트 개수와 일치, 2026-12-04 사용자: 미리보기=가져온 그대로).
  const rows = itemsOf(corner.components, itemPh.big, itemPh.small, 1);
  return (
    <section className={CARD}>
      {showImage && <TopImage corner={corner} />}
      <div className="space-y-3 px-[24px] pb-[32px] pt-[32px]">
        <div className="space-y-2"><Header ph={titlePh ?? '{제휴사형 타이틀}'} context /></div>
        {chipEmpty ? emptyChip : showChips && <Chips labels={chipsOf(corner.components)} />}
        <div className="space-y-3 pt-0.5">
          {rows.map((r, i) => r.rec ? (
            /* 추천 자리 — 운영자가 '추천'으로 지정한 행. 실제 내용은 추천이 고객마다 채우므로 자리 표시만(2026-12-09 사용자). */
            <div key={i} className="-mx-2.5 flex items-center gap-3.5 rounded-[12px] border border-dashed border-[#c9b8f5] bg-[#f7f4ff] px-2.5 py-2">
              <span className={`grid h-10 w-10 shrink-0 place-items-center bg-[#ede9fe] text-[#6D28D9] ${squareThumb ? 'rounded-[8px]' : 'rounded-full'}`}><Sparkles className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-[22px] tracking-[-0.4px] text-[#6D28D9]">{itemPh.big}</p>
                <p className="mt-0.5 text-[12px] font-medium leading-[18px] tracking-[-0.4px] text-[#8b7fc0]">추천이 고객마다 채워요</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#ede9fe] px-1.5 py-0.5 text-[10px] font-bold text-[#6D28D9]"><Sparkles className="h-2.5 w-2.5" />추천</span>
            </div>
          ) : (
            <div key={i} className="flex items-center gap-3.5">
              <Thumb image={r.image} square={squareThumb} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-[22px] tracking-[-0.4px] text-[#060c1f]">{r.title}</p>
                <p className="mt-0.5 text-[12px] font-medium leading-[18px] tracking-[-0.4px] text-[#6c7691]">{r.sub}</p>
              </div>
              {itemButton && <span className="shrink-0 rounded-full bg-[#273b9d0d] px-2.5 py-1 text-[10.5px] font-medium tracking-[-0.4px] text-[#6c7691]">{r.btn || '{참여 버튼}'}</span>}
            </div>
          ))}
        </div>
        {showInfo && <InfoRow text={infoText} />}
        {showBtn && <ActionButton label={btn} />}
      </div>
    </section>
  );
}

// 썸네일 — 원형(기본)/라운드 사각(square, radius-8). big=56px(바코드·출석 보상), 기본 44px. bg=dim-weak.
function Thumb({ image, square, big }: { image?: string | null; square?: boolean; big?: boolean }) {
  const shape = square ? 'rounded-[8px]' : 'rounded-full';
  const size = big ? 'h-12 w-12' : 'h-10 w-10';
  return image && /^(https?:|data:|\/assets\/)/.test(image)
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={image} alt="" className={`${size} shrink-0 object-cover ${shape}`} />
    : <span className={`${size} shrink-0 bg-[#273b9d0d] ${shape}`} />;
}
