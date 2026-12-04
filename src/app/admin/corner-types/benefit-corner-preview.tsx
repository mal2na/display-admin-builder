'use client';
// 혜택형 코너 유형 미리보기/속성 — 기존 코너 유형 관리의 렌더러를 '그대로' 재사용(2026-11-23 사용자 요청).
//  혜택형(중분류·레이아웃) → 기존 baseCategory/typeDetail/componentType로 매핑 → cornerRowPreview + DevicePreview(미리보기) · CornerFieldList(코너 속성).
import { cornerRowPreview, EMPTY_CORNER_TYPE, type CornerTypeRow } from './corner-type-manager';
import { benefitMap, hasLandingLink } from '@/lib/benefit-corner-types';
import { BenefitPreviewCard, type BenefitDesign } from '@/components/preview/benefit-card';
import type { PreviewCorner, PreviewAtom, PreviewComponent } from '@/components/preview/blocks';

export function benefitCornerRow(mid: string, layout: string, typeId: string, name: string): CornerTypeRow {
  const m = benefitMap(mid, layout);
  return {
    ...EMPTY_CORNER_TYPE,
    id: typeId, typeId, name,
    baseCategory: m.base, componentType: m.comp, typeDetail: m.detail,
    presetDesignId: null, sampleImageUrl: null,
    useMainTitle: true, useSubTitle: true, useImage: true, usePrice: m.price !== false, useDesc: true,
    useBarcode: m.barcode ?? false,
    defaultMaxItems: m.items ?? null,
    active: true, status: 'APPROVED',
  };
}

const CONTEXT_MIDS = new Set(['제휴사형', '이벤트형', '혜택프로그램형', '바코드형']);
const atom = (id: string, content: string): PreviewAtom => ({ id, name: content, atomType: 'TEXT', content, imageUrl: null, altText: null, linkUrl: null } as PreviewAtom);
const comp = (id: string, componentType: string, atoms: PreviewAtom[], name = ''): PreviewComponent => ({ id, name, componentType, atoms });

// 혜택형 코너 유형 미리보기 — 정적 SB 이미지가 아니라 '코드(BenefitPreviewCard)'로 렌더(2026-11-25 사용자 요청: 전부 코드).
//  유형 상세/리스트의 '껍데기(필드 코드)' 프리뷰이므로 모든 요소를 켜 전체 구조를 보여준다.
export function BenefitCornerPreview({ mid, layout, variant }: { mid: string; layout: string; typeId?: string; name?: string; variant: 'list' | 'detail'; image?: string | null }) {
  // 바코드형은 독립 중분류(레이아웃=리스트형)라 레이아웃 문자열이 아니라 benefitMap.barcode로 판정(2026-11-26).
  const design: BenefitDesign = benefitMap(mid, layout).barcode ? 'barcode'
    : layout === '캐러셀형' ? 'carousel'
    : layout === '출석체크형' ? 'attendance'
    : layout === '룰렛형' ? 'roulette' : 'list';
  const square = mid === '이벤트형' || mid === '이용지원형';
  // 추천 맥락 헤더 — 제휴사·이벤트·혜택프로그램만. 미션형(리스트·출석체크·룰렛)은 전부 헤더 없음(SB 29527-71712 업데이트, 2026-12-01 사용자).
  const hasCtx = CONTEXT_MIDS.has(mid);
  // 코너 랜딩 링크 버튼(타이틀 옆) — 출석체크·룰렛만 제외(SB 29527-70301·70619). 바코드형은 노출(SB 30599-303970, 2026-12-02 사용자).
  const hasSubCta = hasLandingLink(mid) && design !== 'attendance' && design !== 'roulette';
  // 타이틀 플레이스홀더를 중분류에 맞게(제휴사/이벤트/미션/혜택 프로그램/이용 지원).
  const tWord = ({ 제휴사형: '제휴사', 이벤트형: '이벤트', 미션형: '미션', 혜택프로그램형: '혜택 프로그램', 이용지원형: '이용 지원', 바코드형: '바코드' } as Record<string, string>)[mid] ?? mid.replace('형', '');

  // 바코드형 아이템 = 제휴사 리스트(멤버십 바코드는 별도 요소)(2026-11-26).
  const iWord = ({ 제휴사형: '제휴사', 이벤트형: '이벤트', 미션형: '미션', 혜택프로그램형: '혜택 프로그램', 이용지원형: '이용 지원', 바코드형: '제휴사' } as Record<string, string>)[mid] ?? tWord;
  const chips = comp('chip', '선택형', ['{Label}', '{Label}', '{Label}', '{Label}', '{Label}'].map((c, i) => atom(`c${i}`, c)));
  // 카테고리 탭 = 옵션(기본 OFF) → 미리보기 기본 노출 X. 제휴사·이벤트·미션·혜택프로그램형은 기본 OFF로(2026-12-01 사용자: Y로 켜야 노출). 그 외는 기존대로.
  const showChips = !(mid === '제휴사형' || mid === '이벤트형' || mid === '미션형' || mid === '혜택프로그램형' || mid === '이용지원형');
  // 아이템 플레이스홀더 — 리스트: {혜택 내용}·{미션 내용} 등(SB 29527-69980). 바코드형도 {혜택 내용}(SB 30599-303970). title·sub 두 아톰.
  const itemPh = mid === '혜택프로그램형' || mid === '바코드형' ? '{혜택 내용}' : `{${iWord} 내용}`;
  // 캐러셀은 카드 디자인({카테고리}/{혜택명 or 콘텐츠명}/[99%]/{Badge or Label})이라 generic 아이템을 주입하지 않고 캐러셀 렌더의 중분류별 폴백을 쓴다(SB 29527-70899·69648).
  const skipGenericItems = design === 'carousel';
  // 리스트 아이템 3개 — 전시화면관리(혜택형 count:3)와 코너 추가·코너 유형 관리 썸네일을 같은 개수로 맞춘다(2026-12-04 사용자: 2개/3개 불일치 → 3개씩 통일). 캐러셀만 중분류별 폴백 사용.
  const items = skipGenericItems ? [] : [0, 1, 2].map((i) => comp(`it${i}`, '상품형', [atom(`t${i}`, itemPh), atom(`s${i}`, itemPh)]));
  const corner: PreviewCorner = {
    id: 'preview', name: '미리보기', cornerType: '혜택형', title: null, maxItems: null,
    // 타이틀 플레이스홀더 — 중분류명(형 포함)·띄어쓰기 유지 {제휴사형/미션형/혜택 프로그램형 타이틀}(SB 30510-276408·29527-69980). 아이템 내용은 형 없음(iWord). 서브CTA = {랜딩 링크 버튼}.
    mainTitle: `{${tWord}형 타이틀}`, subTitle: hasSubCta ? '{랜딩 링크 버튼}' : null,
    components: [...(showChips ? [chips] : []), ...items],
    bigBanner: false, // 상단 이미지 기본 OFF(N) — 상세·리스트 썸네일·코너 추가 모달 공통(2026-11-30 사용자 요청: 모든 코너 상단 이미지 디폴트 N). Y로 켜면 노출.
    contextHeader: hasCtx,
    // 혜택프로그램형 추천 맥락 헤더 = (검색, 거리)(SB 29527-69980), 그 외는 기본(검색).
    contextHeaderText: mid === '혜택프로그램형' ? '{추천 맥락 헤더(검색, 거리)}' : null,
    information: design !== 'attendance' && design !== 'roulette', // 출석체크·룰렛형은 추가 인포메이션 없음(SB 29527-70301·70619)
    moreButtonUse: design !== 'barcode',
  };

  const itemBtn = !!benefitMap(mid, layout).itemButton; // 미션형 리스트 = 아이템 우측 {Label} pill
  const card = <BenefitPreviewCard corner={corner} design={design} squareThumb={square} itemButton={itemBtn} mid={mid} />;
  // 리스트(유형 목록 썸네일)는 zoom으로 축소 — 카드 전체가 박스 안에 위아래 여백까지 두고 들어가게(2026-11-30 사용자 요청: 위아래 딱 잘리지 않게). zoom 0.5→0.42.
  if (variant === 'list') {
    return (
      <div className="pointer-events-none w-[300px]" style={{ zoom: 0.42 }}>{card}</div>
    );
  }
  return <div className="w-full">{card}</div>;
}

// cornerRowPreview는 다른 곳에서 쓰므로 import 유지(미사용 경고 방지용 no-op 참조).
void cornerRowPreview;
