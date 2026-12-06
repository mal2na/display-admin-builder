// 코너 유형의 '컴포넌트 조합'(CompositionBlock[]) → 미리보기용 PreviewCorner.
// 조합 에디터에서 실제 렌더러(CornerBlock)로 라이브 미리보기를 그리기 위한 클라이언트 헬퍼.
// 아톰은 자리표시자 내용(빈 값/샘플)만 채운다 — 실제 내용은 빌더에서 입력.
import type { Composition, CompositionBlock } from '@/lib/display-taxonomy';
import type { PreviewAtom, PreviewComponent, PreviewCorner } from './blocks';
import { chipTypeOf } from '@/lib/chip-types';

let uid = 0;
const nid = () => `cp-${uid++}`;
const atom = (a: Partial<PreviewAtom> & { atomType: string; name: string }): PreviewAtom => ({
  id: nid(),
  content: null,
  imageUrl: null,
  altText: null,
  linkUrl: null,
  ...a,
});

// 퀵칩(ChipHome) 라벨 → 디자인 제공 아이콘(빌더 사용 이미지 아이콘1~8, public/assets/quickchip). 흰색 채움 · 뱃지 위 렌더.
const CHIP_SVG_RULES: [RegExp, string][] = [
  [/\d+\s*월/, '/assets/quickchip/qc-month.svg'],   // 4월 혜택 → 아이콘1(월 뱃지)
  [/줍기/, '/assets/quickchip/qc-pin.svg'],         // 혜택 줍기 → 아이콘2(핀)
  [/카테고리/, '/assets/quickchip/qc-grid.svg'],     // 카테고리 → 아이콘3(그리드)
  [/vip/i, '/assets/quickchip/qc-crown.svg'],       // VIP Pick → 아이콘4(왕관)
  [/0?\s*week/i, '/assets/quickchip/qc-drop.svg'],  // 0 Week → 아이콘5(드롭)
  [/이벤트/, '/assets/quickchip/qc-star.svg'],       // 이벤트 → 아이콘6(별)
  [/영화|예매|공연/, '/assets/quickchip/qc-ticket.svg'], // 영화 예매 → 아이콘7(티켓)
  [/글로벌|여행|로밍/, '/assets/quickchip/qc-globe.svg'], // 글로벌 여행 → 아이콘8(글로브)
];
// 그 외 라벨은 기존 일반 아이콘(lucide) 폴백.
const CHIP_ICON_RULES: [RegExp, string][] = [
  [/멤버십/, 'Vip'],
  [/쇼핑|장바구니/, 'Cart'],
  [/검색/, 'Search'],
  [/구독/, 'Subscribe'],
  [/가족/, 'Family'],
  [/글|작성/, 'NewChat'],
  [/혜택/, 'Benefit'],            // 그 외 '혜택' 포함
];
export function chipIconForLabel(label?: string | null): string {
  const s = (label ?? '').trim();
  for (const [re, svg] of CHIP_SVG_RULES) if (re.test(s)) return svg;
  for (const [re, ic] of CHIP_ICON_RULES) if (re.test(s)) return `icon:general/${ic}`;
  return '/assets/quickchip/qc-grid.svg';
}

// 상품형 카드 이미지(단말·요금제·구독) / 콘텐츠 무비 포스터 — 유형별로 카테고리 맞춰 배정
const PRODUCT_POOL = ['/assets/ds/device-iphone.png', '/assets/ds/plan-5gx.png', '/assets/ds/sub-tving.png', '/assets/ds/sub-streaming.png'];
// 상품형 · 세로형 — SKT 요금제 안내 리스트(참고 이미지). 아이콘 타일 + 안내 문구 + 구간·가격.
const PLAN_ITEMS: { icon: string; title: string; sub: string }[] = [
  { icon: '/assets/ds/plan-unlimited.png', title: '데이터 걱정 없이 마음껏 사용해요', sub: '무제한 | 69,000원 부터' },
  { icon: '/assets/ds/plan-video.png', title: '영상도 보고 여유 있게 사용해요', sub: '50~100GB | 48,000원 부터' },
  { icon: '/assets/ds/plan-messenger.png', title: '메신저 위주로 가볍게 사용해요', sub: '5~10GB | 34,000원 부터' },
  { icon: '/assets/ds/plan-search.png', title: '원하는 요금제를 직접 찾아볼게요', sub: '19,000원 부터' },
];
// 상품형 · 세로형+배너 — 상단 히어로 배너 + 요금제(상품) 리스트(썸네일 라벨 + 이름 + 월가격 + 스펙). 참고: 약정 만료.
const PLAN_HERO = '/assets/ds/plan-hero-expire.png';
const PLAN_BANNER_ITEMS: { thumb: string; badge: string; name: string; price: string; spec: string }[] = [
  { thumb: '/assets/ds/plan-card-unlimited.png', badge: '무제한', name: '0 청년 109 (넷플릭스)', price: '월 99,000원', spec: '데이터 500GB | 넷플릭스 프리미엄 제공 +2' },
  { thumb: '/assets/ds/plan-card-150gb.png', badge: '150GB', name: '0 청년 109 (네이버 플러스 스토어)', price: '월 99,000원', spec: '데이터 500GB | 넷플릭스 프리미엄 제공 +2' },
];
// 상품형 · 가로형+배너 — 상단 히어로(아이폰) + 가로 상품 카드(단말기 추천). 참고: 최근 본 아이폰.
const DEVICE_HERO = '/assets/ds/hero-device.png';
const DEVICE_BANNER_ITEMS: { img: string; name: string; discount: string; price: string }[] = [
  { img: '/assets/ds/device-iphone.png', name: 'iPhone 20 Air', discount: '7%', price: '1,165,600원' },
  { img: '/assets/ds/device-iphone.png', name: 'iPhone 20 Air', discount: '7%', price: '1,165,600원' },
  { img: '/assets/ds/device-iphone.png', name: 'iPhone 20 Air', discount: '7%', price: '1,165,600원' },
];
// 혜택·오퍼형 · 세로형 = 제휴 혜택 리스트(로고 + 혜택 문구 + 브랜드). 참고: 0 Week.
const BENEFIT_ITEMS: { logo: string; text: string; brand: string }[] = [
  { logo: '/assets/brand-gongcha.png', text: '인기 음료 6종 50% 할인', brand: '공차' },
  { logo: '/assets/brand-tlj.png', text: '브라우니 1개 증정', brand: '뚜레쥬르' },
  { logo: '/assets/brand-nol.png', text: '전시회 40% 할인', brand: 'NOL 티켓' },
];
// 혜택·오퍼형 · 가로형 = 기프티콘(상품) 가로 카드. 참고: 기프티콘 추천.
const GIFTICON_ITEMS: { img: string; name: string; discount: string; price: string }[] = [
  { img: '/assets/gift-perfume.png', name: '영 메모리즈 오드 퍼퓸 100ml', discount: '20%', price: '235,000원' },
  { img: '/assets/gift-humidifier.png', name: 'SNOWMAN8 Portable WARMGREY TAIL', discount: '5%', price: '46,550원' },
  { img: '/assets/gift-body.png', name: '로즈마리 리프레시 바디 세트', discount: '', price: '83,160원' },
];
// 콘텐츠 안내형 무비 3편 (토이스토리 · 인크레더블 · 둠스데이) — public/assets 실제 포스터.
const MOVIE_POOL = ['/assets/movie-toystory.jpg', '/assets/movie-incredibles.jpg', '/assets/movie-avengers.jpg'];
const MOVIES: [string, string][] = [['토이스토리 5', '평점 4.8 · 예매율 32.1%'], ['인크레더블', '평점 4.6 · 예매율 18.4%'], ['어벤져스: 둠스데이', '2026.12 개봉 예정']];
const pick = (arr: string[], i: number) => arr[(i - 1 + arr.length * 100) % arr.length];
// 혜택·오퍼형 대표 제휴 3종 (AROMATICA · 디퓨저 · NONFICTION)
// 이미지는 public/assets/ds/ 에 아래 파일명으로 넣어주면 그대로 노출됨(첨부 사진).
const BENEFIT_BRANDS: { logo: string; text: string; brand: string }[] = [
  { logo: '/assets/ds/benefit-aromatica.png', text: '아로마티카 라벤더 바디케어 세트', brand: 'AROMATICA' },
  { logo: '/assets/ds/benefit-diffuser.png', text: '릴렉싱 홈 디퓨저 기프트', brand: '디퓨저' },
  { logo: '/assets/ds/benefit-nonfiction.png', text: '논픽션 영 메모리즈 향수', brand: 'NONFICTION' },
];

// 신규 등록 가이드 폼(emptyImages) — 이미지/아이콘/로고 아톰을 빈 영역으로. 단, 선택형 칩 아이콘(정의값)은 유지.
function blockComp(b: CompositionBlock, i: number, ctx?: { base?: string; detail?: string | null; placeholder?: boolean; emptyImages?: boolean }): PreviewComponent {
  const c = blockCompRaw(b, i, ctx);
  if (!ctx?.emptyImages || c.componentType === '선택형') return c;
  return { ...c, emptyImages: true, atoms: c.atoms.map((a) => (a.atomType === 'IMAGE' || a.atomType === 'ICON') ? { ...a, imageUrl: null, altText: a.altText ?? a.name } : a) };
}

// 한 블록의 한 인스턴스(i번째) → PreviewComponent. buildComp(서버)과 같은 아톰 구성.
function blockCompRaw(b: CompositionBlock, i: number, ctx?: { base?: string; detail?: string | null; placeholder?: boolean; emptyImages?: boolean }): PreviewComponent {
  const badge = b.badge ? [atom({ name: '배지', atomType: 'BADGE', content: i === 1 ? 'NEW' : '' })] : [];
  const base = { id: nid(), componentType: b.componentType };
  // 선택형: 코너 유형에서 정의한 칩(탭·메뉴)이 있으면 그대로 렌더(라벨·줄수). 없으면 아래 기본/플레이스홀더.
  if (b.componentType === '선택형' && b.chips && b.chips.length) {
    // 퀵메뉴(업무 진입형)이거나 아이콘이 하나라도 있으면 아이콘+라벨 퀵칩(ChipHome). 그 외는 콘텐츠 필터 칩.
    //  아이콘이 비어 있어도 라벨에서 자동 유추해 채운다(레퍼런스 퀵칩과 동일한 모양).
    const quick = ctx?.base === '업무 진입형' || b.chips.some((c) => c.icon);
    // 퀵메뉴(ChipHome)는 '운영자 편성 기준' — 고정·추천 마커 없는 평면 2행(chipPlain) + 아이콘은 '이미지 등록' 빈 상태(null)로(2026-12-03 사용자: 코너 추가·코너 유형 관리도 동일).
    return {
      ...base, name: quick ? 'ChipHome' : '탭', selectedIndex: 0,
      chipRows: b.chipRows ?? (quick ? 2 : 1), chipVariant: quick ? 'home' : 'contents',
      ...(quick ? { chipPlain: true } : {}),
      atoms: b.chips.map((c) => atom({ name: c.label || '탭', atomType: 'TEXT', content: c.label || '탭', linkUrl: c.linkUrl ?? null, imageUrl: quick ? null : (c.icon ?? null) })),
    };
  }
  // 코너 유형에서 묶은 상품·혜택 아이템이 있으면 신규 등록(placeholder)에서도 그대로 렌더 —
  //  좌측 미리보기 = 우측 '상품·혜택 묶기'가 그대로 반영되도록(2026-09-30 사용자 요청). 가격 있으면 상품 카드, 없으면 혜택 로고+문구.
  if ((b.componentType === '상품형' || b.componentType === '혜택형') && b.items?.[i - 1]) {
    const it = b.items[i - 1]!;
    // 가격 있는 '상품형'만 상품 카드(브랜드→상품명 순). 혜택형(혜택프로그램 캐러셀)은 금액이 있어도 혜택 구조(혜택문구→브랜드)를 유지해야
    //  itemsOf가 title=혜택명·sub=제휴사명으로 읽는다(2026-12-04 사용자: 제휴사명 위·타이틀 아래). 금액은 아래 혜택형 분기에서 PRICE atom으로 실린다.
    if (it.price && b.componentType === '상품형') {
      return { ...base, name: it.title || it.brand || '상품', atoms: [
        ...(it.imageUrl && b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: it.imageUrl })] : []),
        ...(it.brand && it.brand !== it.title ? [atom({ name: '브랜드', atomType: 'TEXT', content: it.brand })] : []),
        atom({ name: '상품명', atomType: 'TEXT', content: it.title }),
        ...(it.badge && b.badge ? [atom({ name: '배지', atomType: 'BADGE', content: it.badge })] : []),
        ...(it.price && b.price !== false ? [atom({ name: '가격', atomType: 'PRICE', content: it.price })] : []),
      ] };
    }
    // 가격 없는 상품형(영화 포스터 등) → ProductCard용. 포스터=이미지, 상품명=TEXT(영화명), 평점·예매율=설명(INFO).
    //  이미지·설명은 각각 b.image·b.desc 토글에 종속. (브랜드명이 아니라 '설명'으로 넣어 ProductCard가 설명(desc)으로 취급 → 설명 토글로 제어)
    if (b.componentType === '상품형') {
      return { ...base, name: it.title || it.brand || '상품', atoms: [
        ...(it.imageUrl && b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: it.imageUrl })] : []),
        atom({ name: '상품명', atomType: 'TEXT', content: it.title }),
        ...(it.brand && b.desc !== false ? [atom({ name: '설명', atomType: 'INFO', content: it.brand })] : []),
      ] };
    }
    // 가격 없는 혜택형(혜택 로고+문구) → BenefitRow용. 로고=이미지(b.image), 브랜드=부가(b.desc).
    //  혜택프로그램 캐러셀 = 금액(PRICE)을 추가로 실어 카드 금액 슬롯으로 노출(2026-12-04 사용자 요청). 리스트 렌더는 TEXT/INFO만 읽어 영향 없음.
    return { ...base, name: it.brand || it.title, atoms: [
      ...(it.imageUrl && b.image !== false ? [atom({ name: '로고', atomType: it.imageUrl.startsWith('icon:') ? 'ICON' : 'IMAGE', imageUrl: it.imageUrl })] : []),
      atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: it.title }),
      ...(it.brand && b.desc !== false ? [atom({ name: '브랜드', atomType: 'INFO', content: it.brand })] : []),
      ...(it.price ? [atom({ name: '금액', atomType: 'PRICE', content: it.price })] : []),
    ] };
  }
  // 신규 등록 미리보기 = 실제 카피 대신 '슬롯 라벨'(타이틀/디스크립션/혜택 문구 등)로 구조만 보여준다. 로고·이미지는 샘플 유지(레이아웃 확인용).
  if (ctx?.placeholder) {
    const isBenefitList = ctx.base === '혜택·오퍼형' && (ctx.detail ?? '').includes('세로형');
    // 미리보기 텍스트 = 라벨(영어) 기준. 가격만 실제 값 형태 유지(2026-10-29(2) 사용자 요청).
    switch (b.componentType) {
      case '선택형':
        // 업무 진입형 카테고리형(=퀵메뉴) = ChipHome 메뉴 10개. 껍데기 미리보기 라벨 코드 'Menu'(2026-11-30 사용자 요청: Chip→Menu 워딩, 메뉴 10개).
        if (ctx.base === '업무 진입형') {
          // 운영자 편성 기준 — 평면 2행(chipPlain) + 아이콘 '이미지 등록' 빈 상태(null), 라벨 'Menu'(2026-12-03 사용자).
          return { ...base, name: 'ChipHome', selectedIndex: 0, chipRows: 2, chipVariant: 'home', chipPlain: true,
            atoms: Array.from({ length: 10 }).map(() => atom({ name: 'Menu', atomType: 'TEXT', content: 'Menu', imageUrl: null })) };
        }
        // 그 외(상품형·혜택·오퍼형 카테고리형 상단 탭) = 콘텐츠 칩. placeholder = Chip1·Chip2…(필드 코드 표기, 2026-11-05 사용자 요청).
        return { ...base, name: '탭', selectedIndex: 0, chipVariant: 'contents', atoms: ['Chip1', 'Chip2', 'Chip3', 'Chip4'].map((c) => atom({ name: c, atomType: 'TEXT', content: c })) };
      case '배너형':
        return { ...base, name: '배너', atoms: [
          atom({ name: '타이틀', atomType: 'TEXT', content: 'Title' }),
          atom({ name: '디스크립션', atomType: 'INFO', content: 'SubTitle' }),
          atom({ name: 'ImageSrc', atomType: 'IMAGE', imageUrl: '/assets/lotteworld.png' }),
        ] };
      case '정보형':
        // 프로필형(CardHome Profile) = 프로필 이미지 + 고객명(CornerTitle) + 고객번호(Caption) + 버튼(Button). ProfileCard로 렌더.
        if (/프로필/.test(ctx?.detail ?? '')) {
          return { ...base, name: '프로필', atoms: [
            atom({ name: '고객명', atomType: 'TEXT', content: 'CornerTitle' }),
            atom({ name: '고객번호', atomType: 'INFO', content: 'Caption' }),
            atom({ name: '버튼', atomType: 'CTA', content: 'Button', linkUrl: '/' }),
          ] };
        }
        // 상태 안내형(CardHome) = 타이틀(값) + 배지 + 서브타이틀 + 아이콘. 미리보기 텍스트 = 코너 속성 라벨 그대로(2026-10-29(2) 사용자 요청).
        return { ...base, name: '상태', atoms: [
          atom({ name: '타이틀', atomType: 'TEXT', content: 'CornerTitle' }),
          atom({ name: '배지', atomType: 'BADGE', content: 'Badge' }),
          atom({ name: '서브타이틀', atomType: 'TEXT', content: 'SubTitle' }),
          atom({ name: '아이콘', atomType: 'ICON', imageUrl: 'icon:general/Info' }),
        ] };
      case '혜택형':
        return { ...base, name: '혜택', atoms: [
          // 껍데기 미리보기 = 로고 대신 회색 ImageSrc 박스(상품형 미리보기와 톤 통일, 2026-11-10 사용자 요청).
          atom({ name: 'ImageSrc', atomType: 'IMAGE' }),
          atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: 'ItemTitle' }),
          atom({ name: '브랜드', atomType: 'INFO', content: 'SubTitle' }),
        ] };
      case '행동형':
        return { ...base, name: '바로가기', atoms: [
          atom({ name: '제목', atomType: 'TEXT', content: 'ItemTitle' }),
          atom({ name: '버튼', atomType: 'CTA', content: 'ButtonText', linkUrl: '/' }),
        ] };
      case '상품형':
        // 혜택·오퍼형 세로형 = 로고+혜택문구+브랜드(BenefitRow). 그 외 = 카드(이미지+상품명+가격+설명).
        if (isBenefitList) {
          return { ...base, name: '혜택', atoms: [
            atom({ name: 'ImageSrc', atomType: 'IMAGE' }),
            atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: 'ItemTitle' }),
            atom({ name: '브랜드', atomType: 'INFO', content: 'SubTitle' }),
          ] };
        }
        // 콘텐츠 안내형(영화 등) = 이미지 + 타이틀 + 캡션(평점). 가격 없음 — 코너 속성(Title·Caption01)과 일치(2026-10-29(2) 사용자 요청).
        if (ctx?.base === '콘텐츠 안내형') {
          return { ...base, name: '콘텐츠', atoms: [
            ...(b.image !== false ? [atom({ name: 'ImageSrc', atomType: 'IMAGE', imageUrl: '/assets/ds/device-iphone.png' })] : []),
            atom({ name: '상품명', atomType: 'TEXT', content: 'ItemTitle' }),
            atom({ name: '캡션', atomType: 'INFO', content: 'Caption01' }),
          ] };
        }
        return { ...base, name: '상품', atoms: [
          ...(b.image !== false ? [atom({ name: 'ImageSrc', atomType: 'IMAGE', imageUrl: '/assets/ds/device-iphone.png' })] : []),
          atom({ name: '상품명', atomType: 'TEXT', content: 'ItemTitle' }),
          // 배지는 어느 코너 유형에도 컬럼으로 없다 → 미리보기에서 제외(2026-11-05 사용자 요청: 혜택·오퍼형 가로형 배지 제거).
          // 가격 그룹(가격 제외 안 함): 할인율 + 가격 — 상품형 스튜디오와 동일하게 99% 99,999원 노출.
          ...(b.price !== false ? [atom({ name: '할인율', atomType: 'TEXT', content: '99%' }), atom({ name: '가격', atomType: 'PRICE', content: '99,999원' })] : []),
          ...(b.desc !== false ? [atom({ name: '설명', atomType: 'INFO', content: 'SubText' })] : []),
        ] };
      default:
        return { ...base, name: b.componentType, atoms: [] };
    }
  }
  const isMovie = ctx?.base === '콘텐츠 안내형' || /무비/.test(ctx?.detail ?? '');
  // 상품형 · 세로형 = SKT 요금제 안내 리스트(참고 이미지). 세로형+배너/칩/카테고리탭은 제외.
  const isPlan = ctx?.base === '상품형' && ctx?.detail === '세로형';
  // 상품형 · 세로형+배너 = 상단 히어로 배너 + 요금제(상품) 리스트.
  const isPlanBanner = ctx?.base === '상품형' && /세로형\+배너|세로형\(배너\)/.test(ctx?.detail ?? '');
  // 상품형 · 가로형+배너 = 상단 히어로(아이폰) + 가로 상품 카드.
  const isDeviceBanner = ctx?.base === '상품형' && /가로형\+배너|가로형\(배너\)/.test(ctx?.detail ?? '');
  // 혜택·오퍼형 · 세로형 = 제휴 혜택 리스트 / 가로형 = 기프티콘 카드. (componentType가 상품형이어도 혜택·오퍼형이면 이쪽)
  const isBenefitVertical = ctx?.base === '혜택·오퍼형' && (ctx?.detail ?? '').includes('세로형');
  const isGifticon = ctx?.base === '혜택·오퍼형' && (ctx?.detail ?? '').includes('가로형');
  switch (b.componentType) {
    case '선택형': {
      // 업무 진입형 — 메뉴형은 세로 메뉴 라벨. 칩 계열(ChipHome/Contents/Filter/Page)은 종류별로 다르게. 그 외는 카테고리 탭.
      if (/메뉴/.test(ctx?.detail ?? '')) {
        return { ...base, name: '메뉴', atoms: ['데이터/통화 관리', '나의 요금제/부가서비스', '약정할인/기기 할부 정보', '나의 PASS지갑', '나의 쇼핑'].map((c) => atom({ name: c, atomType: 'TEXT', content: c })) };
      }
      const T = (labels: string[]) => labels.map((c) => atom({ name: c, atomType: 'TEXT', content: c }));
      const chipKind = chipTypeOf(ctx?.detail ?? '') ?? (ctx?.base === '업무 진입형' ? 'ChipHome' : null);
      // ChipHome — DS ChipHome. 아이콘+라벨 퀵칩 2행. Normal/<Icon> → icon:general/<Icon>.
      if (chipKind === 'ChipHome') {
        // 퀵메뉴(업무 진입형)는 기본 12칸(6+6)이 차 있어야 한다(2026-11-26 사용자 요청) → 프리뷰도 12개.
        const items: [string, string][] = [
          ['장바구니', 'Cart'], ['검색', 'Search'], ['이벤트', 'Event'], ['혜택', 'Star'],
          ['VIP', 'Vip'], ['영화', 'Movie'], ['구독', 'Subscribe'], ['가족', 'Family'],
          ['로밍', 'Roaming'], ['요금', 'Won'], ['멤버십', 'Benefit'], ['매장', 'Store'],
        ];
        // 운영자 편성 기준 — 평면 2행(chipPlain) + 아이콘 '이미지 등록' 빈 상태(null). 라벨은 샘플 유지(2026-12-03 사용자).
        return { ...base, name: 'ChipHome', selectedIndex: 0, chipRows: 2, chipVariant: 'home', chipPlain: true, atoms: items.map(([label]) => atom({ name: label, atomType: 'TEXT', content: label, imageUrl: null })) };
      }
      // ChipContents — 콘텐츠 필터 칩(선택 1개 강조). DS Selection="1" → 인덱스 1.
      if (chipKind === 'ChipContents') {
        return { ...base, name: 'ChipContents', selectedIndex: 1, chipVariant: 'contents', atoms: T(['전체', '인기', '신상', '할인', '브랜드', '추천', '베스트', '이벤트']) };
      }
      // ChipPage — 페이지 탭 칩(선택 언더라인).
      if (chipKind === 'ChipPage') {
        return { ...base, name: 'ChipPage', selectedIndex: 0, chipVariant: 'page', atoms: T(['전체', '인기', '신상', '할인', '브랜드', '추천']) };
      }
      // ChipFilter — 필터 칩(아웃라인 + 필터 글리프).
      if (chipKind === 'ChipFilter') {
        return { ...base, name: 'ChipFilter', selectedIndex: 0, chipVariant: 'filter', atoms: T(['카테고리', '가격대', '브랜드', '혜택', '배송']) };
      }
      // 카테고리 탭(기본 선택형) — 콘텐츠 필터 칩 스타일.
      return { ...base, name: '카테고리 탭', selectedIndex: 0, chipVariant: 'contents', atoms: T(['전체', '카테고리1', '카테고리2', '카테고리3']) };
    }
    case '상품형':
      // 코너 유형에서 묶은 상품·혜택 아이템(카탈로그 스냅샷)이 있으면 그대로 렌더. 없으면 아래 샘플. 2026-09-29
      //  ※ 레이아웃에 맞춰 아톰을 만든다: 혜택 리스트(BenefitRow)=로고+혜택문구+브랜드, 그 외 상품/디바이스 카드(ProductCard)=이미지+브랜드(TEXT)+상품명(TEXT)+가격.
      if (b.items?.[i - 1]) {
        const it = b.items[i - 1]!;
        if (isBenefitVertical) {
          return { ...base, name: it.brand || it.title, atoms: [
            ...(it.imageUrl ? [atom({ name: '로고', atomType: it.imageUrl.startsWith('icon:') ? 'ICON' : 'IMAGE', imageUrl: it.imageUrl })] : []),
            atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: it.title }),
            ...(it.brand ? [atom({ name: '브랜드', atomType: 'INFO', content: it.brand })] : []),
          ] };
        }
        // 상품/디바이스 카드 — ProductCard가 이름 기반(브랜드/상품명)으로 읽으므로 TEXT 아톰으로 생성.
        return { ...base, name: it.title || it.brand || '상품', atoms: [
          ...(it.imageUrl && b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: it.imageUrl })] : []),
          ...(it.brand && it.brand !== it.title ? [atom({ name: '브랜드', atomType: 'TEXT', content: it.brand })] : []),
          atom({ name: '상품명', atomType: 'TEXT', content: it.title }),
          ...(it.badge && b.badge ? [atom({ name: '배지', atomType: 'BADGE', content: it.badge })] : []),
          ...(it.price && b.price !== false ? [atom({ name: '가격', atomType: 'PRICE', content: it.price })] : []),
        ] };
      }
      // 혜택·오퍼형 · 세로형 — 제휴 혜택 리스트(로고 + 혜택 문구 + 브랜드). BenefitRow로 렌더.
      if (isBenefitVertical) {
        const bd = BENEFIT_ITEMS[(i - 1) % BENEFIT_ITEMS.length];
        return { ...base, name: bd.brand, atoms: [
          atom({ name: '로고', atomType: 'ICON', imageUrl: bd.logo }),
          atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: bd.text }),
          atom({ name: '브랜드', atomType: 'INFO', content: bd.brand }),
        ] };
      }
      // 혜택·오퍼형 · 가로형 — 기프티콘 상품 카드(이미지 + 이름 + 할인율 + 가격). ProductCard로 렌더.
      if (isGifticon) {
        const g = GIFTICON_ITEMS[(i - 1) % GIFTICON_ITEMS.length];
        return { ...base, name: g.name, atoms: [
          ...(b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: g.img })] : []),
          atom({ name: '상품명', atomType: 'TEXT', content: g.name }),
          ...(g.discount ? [atom({ name: '할인율', atomType: 'TEXT', content: g.discount })] : []),
          ...(b.price !== false ? [atom({ name: '가격', atomType: 'PRICE', content: g.price })] : []),
        ] };
      }
      // 상품형 · 세로형+배너 — 요금제(상품) 행: 카드 썸네일 + 이름 + 월가격 + 스펙. PlanBannerRow로 렌더.
      if (isPlanBanner) {
        const pb = PLAN_BANNER_ITEMS[(i - 1) % PLAN_BANNER_ITEMS.length];
        return { ...base, name: pb.name, atoms: [
          atom({ name: '카드 이미지', atomType: 'IMAGE', imageUrl: pb.thumb }),
          atom({ name: '라벨', atomType: 'BADGE', content: pb.badge }),
          atom({ name: '요금제명', atomType: 'TEXT', content: pb.name }),
          atom({ name: '월정액', atomType: 'PRICE', content: pb.price }),
          atom({ name: '스펙', atomType: 'INFO', content: pb.spec }),
        ] };
      }
      // 상품형 · 가로형+배너 — 가로 상품 카드(이미지 + 이름 + 할인율 + 가격). ProductCard로 렌더.
      if (isDeviceBanner) {
        const db = DEVICE_BANNER_ITEMS[(i - 1) % DEVICE_BANNER_ITEMS.length];
        return { ...base, name: db.name, atoms: [
          ...(b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: db.img })] : []),
          atom({ name: '상품명', atomType: 'TEXT', content: db.name }),
          ...(b.price !== false ? [
            atom({ name: '할인율', atomType: 'TEXT', content: db.discount }),
            atom({ name: '가격', atomType: 'PRICE', content: db.price }),
          ] : []),
        ] };
      }
      // 상품형 · 세로형 — 요금제 안내 리스트(아이콘 + 안내 문구 + 구간·가격). BenefitRow로 렌더.
      if (isPlan) {
        const p = PLAN_ITEMS[(i - 1) % PLAN_ITEMS.length];
        return { ...base, name: p.title, atoms: [
          atom({ name: '아이콘', atomType: 'ICON', imageUrl: p.icon }),
          atom({ name: '안내 문구', atomType: 'TEXT', content: p.title }),
          atom({ name: '구간·가격', atomType: 'INFO', content: p.sub }),
        ] };
      }
      // 콘텐츠 안내형(무비) — 포스터 + 영화 제목 + 평점·예매율 (가격 없음)
      if (isMovie) {
        const m = MOVIES[(i - 1) % MOVIES.length];
        return { ...base, name: `영화 ${i}`, atoms: [
          ...(b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: pick(MOVIE_POOL, i) })] : []),
          atom({ name: '상품명', atomType: 'TEXT', content: m[0] }),
          // 평점·예매율 = 설명(desc) 토글에 종속 — 체크 해제 시 미리보기에서 숨김.
          ...(b.desc !== false ? [atom({ name: '평점·예매율', atomType: 'INFO', content: m[1] })] : []),
        ] };
      }
      // DS ListProductGrid 기준 — 브랜드·상품명·가격기준·할인율·가격·기간·서브텍스트·용량 캡션.
      return {
        ...base,
        name: `상품 ${i}`,
        atoms: [
          ...(b.image !== false ? [atom({ name: '상품 이미지', atomType: 'IMAGE', imageUrl: '/assets/ds/device-iphone.png' })] : []),
          atom({ name: '브랜드', atomType: 'TEXT', content: 'Apple' }),
          atom({ name: '상품명', atomType: 'TEXT', content: 'iPhone 20 Pro' }),
          ...badge,
          ...(b.price !== false ? [
            atom({ name: '가격 기준', atomType: 'INFO', content: '선택 약정 12개월 기준' }),
            atom({ name: '할인율', atomType: 'TEXT', content: '99%' }),
            atom({ name: '가격', atomType: 'PRICE', content: '99,999원' }),
            atom({ name: '기간', atomType: 'INFO', content: '/12개월' }),
          ] : []),
          ...(b.desc !== false ? [atom({ name: '용량', atomType: 'INFO', content: '256GB | 512GB | 1TB' })] : []),
        ],
      };
    case '혜택형': {
      // 코너 유형에서 묶은 혜택 아이템(BSS 카탈로그 스냅샷)이 있으면 그대로 렌더. 없으면 아래 샘플. 2026-09-29
      const it = b.items?.[i - 1];
      if (it) {
        return { ...base, name: it.brand || it.title, atoms: [
          ...(it.imageUrl ? [atom({ name: '로고', atomType: it.imageUrl.startsWith('icon:') ? 'ICON' : 'IMAGE', imageUrl: it.imageUrl })] : []),
          ...(it.badge && b.badge ? [atom({ name: '배지', atomType: 'BADGE', content: it.badge })] : []),
          atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: it.title }),
          ...(it.brand ? [atom({ name: '브랜드', atomType: 'INFO', content: it.brand })] : []),
        ] };
      }
      // 혜택·오퍼형 대표 제휴 브랜드 — 공차 · 뚜레쥬르 · 놀 티켓
      const bd = BENEFIT_BRANDS[(i - 1) % BENEFIT_BRANDS.length];
      return {
        ...base,
        name: bd.brand,
        atoms: [
          atom({ name: '로고', atomType: 'ICON', imageUrl: bd.logo }),
          ...badge,
          atom({ name: '혜택 문구', atomType: 'BENEFIT_TEXT', content: bd.text }),
          atom({ name: '브랜드', atomType: 'INFO', content: bd.brand }),
        ],
      };
    }
    case '배너형': {
      // 스와이프형: 코너 유형에서 묶은 배너(배너 캠페인 스냅샷)를 그대로 렌더. 없으면 샘플.
      const bound = b.banners?.[i - 1];
      if (bound) {
        return {
          ...base,
          name: bound.title || (i > 1 ? `배너 ${i}` : '배너'),
          atoms: [
            atom({ name: '배너 타이틀', atomType: 'TEXT', content: bound.title }),
            ...(bound.linkUrl ? [atom({ name: '배너 CTA', atomType: 'CTA', content: '자세히 보기', linkUrl: bound.linkUrl })] : []),
            ...(bound.imageUrl ? [atom({ name: '배너 이미지', atomType: 'IMAGE', imageUrl: bound.imageUrl })] : []),
          ],
        };
      }
      // 콤포즈형 혜택 배너(제목 좌 + 로고/제품 우) — 롯데월드·AirPods. 배너 캠페인 관리 소재와 동일한 룩.
      const BANNERS = [
        { title: '이번 주말, 가족 나들이에\n쓰기 좋은 혜택', sub: '제휴사별 혜택 더보기', img: '/assets/lotteworld.png' },
        { title: 'AirPods Max3\n사전 예약 하셨나요?', sub: '사전예약 클럽 멤버십 혜택', img: '/assets/ds/product-airpodsmax.png' },
      ];
      const bn = BANNERS[(i - 1) % BANNERS.length];
      return {
        ...base,
        name: i > 1 ? `배너 ${i}` : '배너',
        atoms: [
          atom({ name: '배너 타이틀', atomType: 'TEXT', content: bn.title }),
          atom({ name: '배너 설명', atomType: 'INFO', content: bn.sub }),
          atom({ name: '배너 이미지', atomType: 'IMAGE', imageUrl: bn.img }),
        ],
      };
    }
    case '정보형': {
      // 상태 안내형 — 금액/포인트 + 상태 배지 + 라벨 + 아이콘 (마이 홈 상태 카드 기준)
      const STATUS: [string, string, string][] = [
        ['67,500원', 'T 우주 월 구독료', '3개 상품 구독중'],
        ['39,250원', '실시간 이용요금', '3월 납부완료'],
        ['13,500P', 'T멤버십 포인트', '누적할인 1,700원'],
        ['23,800원', '휴대폰 결제 / 콘텐츠 이용료', '80,000원 한도'],
      ];
      const s = STATUS[(i - 1) % STATUS.length];
      return {
        ...base,
        name: i > 1 ? `상태 ${i}` : '상태 카드',
        atoms: [
          atom({ name: '값', atomType: 'PRICE', content: s[0] }),
          atom({ name: '상태배지', atomType: 'BADGE', content: s[2] }),
          atom({ name: '라벨', atomType: 'TEXT', content: s[1] }),
          atom({ name: '아이콘', atomType: 'ICON', imageUrl: 'icon:general/Info' }),
        ],
      };
    }
    case '행동형':
      return {
        ...base,
        name: i > 1 ? `바로가기 ${i}` : '바로가기',
        atoms: [
          atom({ name: '제목', atomType: 'TEXT', content: '업무 바로가기' }),
          atom({ name: '버튼', atomType: 'CTA', content: '바로가기', linkUrl: '/' }),
        ],
      };
    default:
      return { ...base, name: `${b.componentType} ${i}`, atoms: [] };
  }
}

export function compositionToPreviewCorner(opts: {
  base: string;
  detail?: string | null;
  layout?: string | null;
  mainTitle?: string | null;
  subTitle?: string | null;
  composition: Composition;
  placeholder?: boolean; // 신규 등록: 슬롯 라벨(타이틀/디스크립션/혜택 문구 등)로 구조만 표시
  emptyImages?: boolean; // 신규 등록: 이미지/배너 영역을 빈 자리로만(여기 채우세요) — 등록 가이드 폼
  forceBanner?: boolean; // 비상품형 '배너' 옵션 ON → 상단 배너 영역 노출(2026-10-29(2) 사용자 요청)
  forceChip?: boolean;   // 비상품형 '칩' 옵션 ON → 상단 콘텐츠 칩 행 주입
}): PreviewCorner {
  uid = 0;
  const components: PreviewComponent[] = [];
  const ctx = { base: opts.base, detail: opts.detail, placeholder: opts.placeholder, emptyImages: opts.emptyImages };
  // '칩' 옵션 ON → 코너 상단에 콘텐츠 칩 행 1개 주입(옵션 토글을 미리보기에 반영).
  if (opts.forceChip) components.push({ id: nid(), name: 'ChipContents', componentType: '선택형', selectedIndex: 0, chipVariant: 'contents', atoms: ['Chip', 'Chip', 'Chip', 'Chip'].map((c) => atom({ name: c, atomType: 'TEXT', content: c })) });
  for (const b of opts.composition) for (let i = 1; i <= b.count; i++) components.push(blockComp(b, i, ctx));
  // 세로형+배너 = 요금제 히어로, 가로형+배너 = 아이폰 히어로. 둘 다 상단 히어로 배너(빅배너) 자동 표시.
  const isPlanBanner = opts.base === '상품형' && /세로형\+배너|세로형\(배너\)/.test(opts.detail ?? '');
  const isDeviceBanner = opts.base === '상품형' && /가로형\+배너|가로형\(배너\)/.test(opts.detail ?? '');
  // 혜택·오퍼형 세로형+배너 = 상단 소멸 히어로(T Week형) — 이미지 미첨부 시 CornerBlock이 그라데이션 히어로로 렌더.
  const isBenefitBanner = opts.base === '혜택·오퍼형' && /세로형\+배너|세로형\(배너\)/.test(opts.detail ?? '');
  return {
    id: 'composition-preview',
    name: opts.base,
    cornerType: opts.base,
    title: null,
    maxItems: null,
    mainTitle: opts.mainTitle ?? null,
    subTitle: opts.subTitle ?? null,
    layoutDetail: opts.detail ?? null,
    cornerLayout: opts.layout ?? null,
    bigBanner: opts.forceBanner || isPlanBanner || isDeviceBanner || isBenefitBanner || undefined,
    // 신규 등록·껍데기 가이드(emptyImages)에선 배너 히어로도 '빈 Banner 슬롯'(그라데이션 Banner 박스)으로 — 실제 이미지(iPhone 히어로 등) 금지(2026-11-05 사용자 요청: 코너 유형 관리 미리보기와 동일).
    //  실제 노출(emptyImages 아님)에서만 PLAN_HERO/DEVICE_HERO 실이미지.
    bannerImageUrl: opts.emptyImages
      ? ((isPlanBanner || isDeviceBanner || isBenefitBanner || opts.forceBanner) ? 'Banner' : null)
      : (isPlanBanner ? PLAN_HERO : isDeviceBanner ? DEVICE_HERO : (opts.forceBanner ? 'Banner' : undefined)),
    bannerName: (opts.forceBanner || (opts.emptyImages && (isPlanBanner || isDeviceBanner || isBenefitBanner))) ? 'Banner' : undefined,
    emptyImages: opts.emptyImages ?? null,
    components,
  };
}
