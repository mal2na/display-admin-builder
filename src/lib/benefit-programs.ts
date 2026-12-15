// 혜택 프로그램형 — '페이지별로 등록된' 혜택 프로그램과 그 하위 혜택 묶음(2026-12-04 사용자 요청·Figma 34202-233996).
//  한 카드(코너) = 한 프로그램. 불러오기 모달에서 프로그램을 '택1'하면 그 프로그램의 혜택이 통째로 카드에 들어온다.
//  headerCopy = 카드 상단 마케팅 타이틀(mainTitle) · cta = '프로그램명 >' 서브 링크(subTitle) · benefits = 하위 혜택(제목 + 제휴사/상품).
//  혜택 문구·랜딩은 프로그램 원장 소유 → 런타임. 빌더는 담아서 노출 순서만 세팅(디자인은 기본 폼).
import type { ProductOption } from '@/app/admin/corner-types/corner-type-core';

export type ProgramBenefit = { key: string; title: string; sub: string; price: string; tags?: string[] }; // tags = 원장 혜택 태그(샘플, 2026-12-14). 뱃지 후보. // price = 캐러셀 카드 금액 슬롯(할인율·금액 등). 대표 샘플 — 실값은 혜택(원장) 소유·런타임.
export type BenefitProgram = { key: string; title: string; headerCopy: string; cta: string; benefits: ProgramBenefit[] };

// Figma 34202-233996 기준 3종(VIP PICK · 글로벌 여행 · 클럽 멤버십) + As-Is 내부 프로그램 5종(대표 혜택 샘플).
export const BENEFIT_PROGRAMS: BenefitProgram[] = [
  {
    key: 'pg-tmembership', title: 'T 멤버십', headerCopy: 'T 멤버십 혜택을\n한곳에 모아봤어요', cta: 'T 멤버십',
    benefits: [
      { key: 'bn-sbux', title: '스타벅스 최대 20% 할인', sub: '스타벅스', price: '20%', tags: ['할인', 'T day'] },
      { key: 'bn-cgv', title: 'CGV 영화 예매 할인', sub: 'CGV', price: '2,000원', tags: ['할인'] },
      { key: 'bn-paris', title: '파리바게뜨 1,000원당 100원 할인', sub: '파리바게뜨', price: '10%', tags: ['할인', '적립'] },
    ],
  },
  {
    key: 'pg-tday', title: 'T day', headerCopy: '매달 찾아오는\nT day 혜택을 챙기세요', cta: 'T day',
    benefits: [
      { key: 'bn-br', title: '배스킨라빈스 싱글레귤러 교환권', sub: '배스킨라빈스', price: '무료', tags: ['쿠폰', 'T day'] },
      { key: 'bn-tlj', title: '뚜레쥬르 할인 쿠폰', sub: '뚜레쥬르', price: '10%', tags: ['쿠폰', '할인', 'T day'] },
      { key: 'bn-gs25', title: 'GS25 할인', sub: 'GS25', price: '10%', tags: ['할인', 'T day'] },
    ],
  },
  {
    key: 'pg-vippick', title: 'VIP PICK', headerCopy: 'VIP PICK 혜택 어떠셨어요?\nPLUS 혜택도 만나보세요', cta: 'VIP PICK',
    benefits: [
      { key: 'bn-domino', title: '전 메뉴 15% 즉시 할인', sub: '도미노피자', price: '15%', tags: ['할인', 'VIP PICK'] },
      { key: 'bn-tmap', title: '전기차 충전 최대 10% 할인', sub: '티맵모빌리티', price: '10%', tags: ['할인', 'VIP PICK'] },
      { key: 'bn-minibox', title: '최초 1개월 무료', sub: '미니창고 다락', price: '무료', tags: ['쿠폰', 'VIP PICK'] },
    ],
  },
  {
    key: 'pg-global', title: '글로벌여행', headerCopy: '여행 준비중이신\n고객님께 드리는 할인 혜택', cta: '글로벌 여행',
    benefits: [
      { key: 'bn-trinity', title: '항공권 최대 15,000원 할인', sub: '트리니티 항공', price: '15,000원', tags: ['할인', '글로벌'] },
      { key: 'bn-jeju', title: '국내선 4,000원 및 국제선 5% 할인', sub: '제주항공', price: '4,000원', tags: ['할인', '글로벌'] },
      { key: 'bn-tourvis-hotel', title: '해외 호텔 7% 할인', sub: '투어비스', price: '7%', tags: ['할인', '글로벌'] },
      { key: 'bn-tourvis-tkt', title: '투어&티켓 최대 20% 할인', sub: '투어비스', price: '20%', tags: ['할인', '글로벌'] },
    ],
  },
  {
    key: 'pg-club', title: '클럽 멤버십', headerCopy: 'Club만의\n특별한 혜택을 드려요', cta: '클럽 멤버십',
    benefits: [
      { key: 'bn-iphoneduo', title: 'iPhone Duo 사전예약 및 개통 혜택', sub: 'iPhone Duo', price: '최대 24만원', tags: ['할인'] },
      { key: 'bn-clubpremium', title: '카페 무료 쿠폰 및 8,000원 상당 할인', sub: '클럽 프리미엄', price: '8,000원', tags: ['쿠폰', '할인'] },
      { key: 'bn-clubroaming', title: '출국 전후 다양한 혜택', sub: '클럽 T 로밍', price: '30%', tags: ['할인', '글로벌'] },
      { key: 'bn-iphone18', title: 'iPhone 18 Pro 사전예약 및 개통 혜택', sub: 'iPhone 18 Pro', price: '최대 24만원', tags: ['할인'] },
    ],
  },
  {
    key: 'pg-longterm', title: 'T 장기고객', headerCopy: '오래 함께한 고객님께\n감사 혜택을 드려요', cta: 'T 장기고객',
    benefits: [
      { key: 'bn-datacoupon', title: '데이터 쿠폰 2GB 지급', sub: 'T 멤버십', price: '2GB', tags: ['쿠폰'] },
      { key: 'bn-anniv', title: '가입 기념일 데이터 선물', sub: 'T 월드', price: '1GB', tags: ['쿠폰'] },
      { key: 'bn-rainbow', title: '레인보우 포인트 추가 적립', sub: '레인보우 포인트', price: '5%', tags: ['적립'] },
    ],
  },
  {
    key: 'pg-open', title: '열린 멤버십', headerCopy: '누구나 누리는\n열린 멤버십 혜택', cta: '열린 멤버십',
    benefits: [
      { key: 'bn-openstore', title: '매장 할인 모아보기', sub: '열린 멤버십', price: '10%', tags: ['할인'] },
      { key: 'bn-opencoupon', title: '제휴 브랜드 쿠폰', sub: '열린 멤버십', price: '15%', tags: ['쿠폰', '할인'] },
    ],
  },
  {
    key: 'pg-gifticon', title: '기프티콘', headerCopy: '지금 쓰기 좋은\n기프티콘을 골라봤어요', cta: '기프티콘',
    benefits: [
      { key: 'bn-sbux-gift', title: '스타벅스 아메리카노 교환권', sub: '스타벅스', price: '4,500원', tags: ['쿠폰'] },
      { key: 'bn-br-gift', title: '배스킨라빈스 파인트 교환권', sub: '배스킨라빈스', price: '8,900원', tags: ['쿠폰'] },
      { key: 'bn-gs25-gift', title: 'GS25 모바일 상품권', sub: 'GS25', price: '5,000원', tags: ['쿠폰'] },
    ],
  },
];

// 혜택 뱃지(PI-DSP-0191) — 혜택 태그 중 가장 중요한 1개 노출. 뱃지 유형은 Phase 2 정의(TBD) → 아래 6종·순서는 임시 우선순위(SB 예시).
export const BENEFIT_BADGE_TYPES = ['할인', '적립', '쿠폰', 'T day', 'VIP PICK', '글로벌'] as const;
/** 원장 태그 중 우선순위가 가장 높은 1개(자동). 없으면 null. */
export function autoBadge(tags: readonly string[] | null | undefined): string | null {
  if (!tags?.length) return null;
  const rank = (t: string) => { const i = (BENEFIT_BADGE_TYPES as readonly string[]).indexOf(t); return i < 0 ? 99 : i; };
  return [...tags].sort((a, b) => rank(a) - rank(b))[0] ?? null;
}
/** 혜택명으로 원장 태그 조회(빌더 행에 태그가 안 실려 있을 때 — 예전에 담은 행). */
export function ledgerTagsByTitle(title: string | null | undefined): string[] {
  const t = (title ?? '').trim();
  if (!t) return [];
  for (const p of BENEFIT_PROGRAMS) { const b = p.benefits.find((x) => x.title === t); if (b) return b.tags ?? []; }
  return [];
}

export const programByKey = (key: string): BenefitProgram | undefined => BENEFIT_PROGRAMS.find((p) => p.key === key);

// 프로그램의 혜택(기본 전체, 부분 선택 시 benefits만) → ③ 불러오기 공용 ProductOption[]. category=프로그램명(출처 표시용), brand=제휴사/상품(행 보조), landing=혜택 랜딩.
export function programToOptions(p: BenefitProgram, benefits: ProgramBenefit[] = p.benefits): ProductOption[] {
  return benefits.map((b) => ({
    key: `${p.key}__${b.key}`, title: b.title, brand: b.sub, imageUrl: null, price: b.price ?? null, badge: null,
    category: p.title, landing: `/program/${p.key}/${b.key}`,
  }));
}
