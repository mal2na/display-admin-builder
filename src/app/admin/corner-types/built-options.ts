import { bannerStillUrl, type TopMedia } from '@/lib/top-media';
import { prisma } from '@/lib/prisma';
import type { BuiltCornerOption, RegisteredCombo, BannerCampaignOption, ProductOption } from './corner-type-core';
import { BSS_PRODUCTS } from '@/lib/bss-products';
import { EPC_PRODUCT_CATALOG } from './epc-catalog';
import { promoRows, fullYmd } from '@/lib/promotion/model';

/**
 * 전시화면관리(빌더)에서 실제로 만들어진 Corner의 유형 조합을 코너 유형 등록 후보로 반환한다.
 * cornerType → 만들어진 유형 상세(layoutDetail) 목록. layoutDetail이 null인 코너가 있으면 allowEmpty=true.
 * 코너 유형 등록/수정 폼의 드롭다운을 이 목록으로 제한한다 (전시화면관리에서 만들어진 유형만).
 */
export async function getBuiltCornerOptions(): Promise<BuiltCornerOption[]> {
  const corners = await prisma.corner.findMany({ select: { cornerType: true, layoutDetail: true } });
  const map = new Map<string, Set<string>>();
  for (const c of corners) {
    if (c.cornerType === '배너형') continue; // 배너형은 배너 캠페인 관리로 분리 → 코너 유형 등록 후보에서 제외
    if (!map.has(c.cornerType)) map.set(c.cornerType, new Set());
    map.get(c.cornerType)!.add(c.layoutDetail ?? '');
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'ko'))
    .map(([cornerType, set]) => ({
      cornerType,
      allowEmpty: set.has(''),
      details: [...set].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko')),
    }));
}

// 배너 캠페인 관리에 등록된 캠페인 → 스와이프형 코너 유형에서 '배너 묶기'로 선택할 후보.
//  각 캠페인의 대표 이미지·랜딩 URL을 그대로 끌어와(스냅샷) 코너 유형 composition.banners에 저장한다.
export async function getBannerCampaignOptions(): Promise<BannerCampaignOption[]> {
  const rows = await prisma.bannerCampaign.findMany({
    where: { exposeYn: true },
    select: { id: true, title: true, landingUrl: true, typeDetails: true },
    orderBy: { campaignCode: 'asc' },
  });
  return rows.map((r) => {
    let sizes: { type?: string; topMedia?: TopMedia | null; detail?: string; imageUrl?: string; rightImageUrl?: string }[] = [];
    try { sizes = r.typeDetails ? JSON.parse(r.typeDetails) : []; } catch { sizes = []; }
    const first = sizes[0];
    return { id: r.id, title: r.title, linkUrl: r.landingUrl ?? null, imageUrl: bannerStillUrl(first) || null, size: first?.detail ?? null };
  });
}

// ── 상품 카탈로그(SKT 판매 상품) — 상품형 코너 '채우기'에서 고를 수 있는 후보 ────────────────
//  상품 = 고객이 가입·구매·변경해 새로 계약/소유하는 대상(Object 중심). 2026-10-28 사용자 정의.
//  분류(9): 요금제 · 휴대폰 · 인터넷/B tv · 구독 상품 · 악세사리 · 다이렉트 플랜 · USIM/eSIM · 로밍 · 부가서비스.
//  혜택 브랜드(제휴 할인·음식/쇼핑/문화)는 상품이 아니라 혜택 → 상품형 카탈로그에서 제외(혜택형으로).
//  ※ 이미지 에셋 제한으로 대표 이미지 대체(프로토타입). 실제 상품 원장(EPC) 연동 시 교체.
const PRODUCT_CATALOG: ProductOption[] = [
  // 요금제
  { key: 'plan-5g-premium', brand: '요금제', title: '5GX 프리미엄', imageUrl: null, price: '89,000원', badge: null, category: '요금제' },
  { key: 'plan-5g-slim', brand: '요금제', title: '5G 슬림', imageUrl: null, price: '55,000원', badge: null, category: '요금제' },
  { key: 'plan-0-youth', brand: '요금제', title: '0 청년 109', imageUrl: null, price: '109,000원', badge: 'NEW', category: '요금제' },
  { key: 'plan-lte-data', brand: '요금제', title: 'LTE 데이터 선택', imageUrl: null, price: '43,000원', badge: null, category: '요금제' },
  // 휴대폰
  { key: 'iPhone 20 Pro', brand: 'Apple', title: 'iPhone 20 Pro', imageUrl: '/assets/ds/device-iphone.png', price: '1,550,000원', badge: 'NEW', category: '휴대폰' },
  { key: 'iPhone 20 Air', brand: 'Apple', title: 'iPhone 20 Air', imageUrl: '/assets/ds/device-iphone.png', price: '1,165,600원', badge: null, category: '휴대폰' },
  { key: 'Galaxy S26 Ultra', brand: 'Samsung', title: 'Galaxy S26 Ultra', imageUrl: '/assets/ds/hero-device.png', price: '1,698,400원', badge: 'NEW', category: '휴대폰' },
  { key: 'Galaxy Z Flip8', brand: 'Samsung', title: 'Galaxy Z Flip8', imageUrl: '/assets/ds/hero-device.png', price: '1,485,000원', badge: null, category: '휴대폰' },
  // 인터넷/B tv
  { key: 'net-giga', brand: '인터넷', title: '기가 인터넷 1G', imageUrl: null, price: '36,300원', badge: null, category: '인터넷/B tv' },
  { key: 'btv-basic', brand: 'B tv', title: 'B tv 베이직', imageUrl: null, price: '13,200원', badge: null, category: '인터넷/B tv' },
  // 구독 상품
  { key: 'sub-universe', brand: '우주패스', title: '우주패스 all', imageUrl: null, price: '9,900원', badge: null, category: '구독 상품' },
  { key: 'sub-netflix', brand: 'Netflix', title: '넷플릭스 프리미엄', imageUrl: null, price: '17,000원', badge: null, category: '구독 상품' },
  { key: 'sub-youtube', brand: 'YouTube', title: '유튜브 프리미엄', imageUrl: null, price: '14,900원', badge: null, category: '구독 상품' },
  // 악세사리
  { key: 'AirPods Pro 3', brand: 'Apple', title: 'AirPods Pro 3', imageUrl: '/assets/ds/product-airpodspro.png', price: '359,000원', badge: null, category: '악세사리' },
  { key: 'AirPods Max 3', brand: 'Apple', title: 'AirPods Max 3', imageUrl: '/assets/ds/product-airpodsmax.png', price: '769,000원', badge: null, category: '악세사리' },
  { key: 'Galaxy Watch8', brand: 'Samsung', title: 'Galaxy Watch8', imageUrl: '/assets/ds/hero-device.png', price: '399,300원', badge: null, category: '악세사리' },
  // 다이렉트 플랜
  { key: 'direct-5g-55', brand: '다이렉트', title: '다이렉트 5G 55', imageUrl: null, price: '55,000원', badge: null, category: '다이렉트 플랜' },
  { key: 'direct-5g-30', brand: '다이렉트', title: '다이렉트 5G 30', imageUrl: null, price: '30,000원', badge: null, category: '다이렉트 플랜' },
  // USIM/eSIM
  { key: 'usim', brand: 'USIM', title: 'USIM (실물)', imageUrl: null, price: '7,700원', badge: null, category: 'USIM/eSIM' },
  { key: 'esim', brand: 'eSIM', title: 'eSIM (다운로드)', imageUrl: null, price: '2,750원', badge: null, category: 'USIM/eSIM' },
  // 로밍
  { key: 'roaming-baro', brand: '로밍', title: 'baro 요금제', imageUrl: null, price: '29,000원', badge: null, category: '로밍' },
  { key: 'roaming-pass', brand: '로밍', title: 'T로밍 하루 pass', imageUrl: null, price: '9,900원', badge: null, category: '로밍' },
  // 부가서비스
  { key: 'add-safe', brand: '부가서비스', title: '안심 옵션', imageUrl: null, price: '2,900원', badge: null, category: '부가서비스' },
  { key: 'add-coloring', brand: '부가서비스', title: '컬러링', imageUrl: null, price: '1,100원', badge: null, category: '부가서비스' },
];

// 메뉴 카탈로그 — 업무 진입형(상단 퀵메뉴·리스트) '불러오기'에서 고를 FO 전체메뉴 후보(2026-11-05 사용자 요청).
//  분류 = 마이 / 스토어 / 혜택 / 고객지원 (FO 전체메뉴 탭 기준). brand = 서브그룹.
//  아이콘 = 각 메뉴 텍스트에 맞는 벡터 아이콘(lucide). 'lucide:<Name>'로 저장 → 렌더 측에서 컴포넌트로(2026-11-05 사용자 요청: 아이콘이 텍스트와 안 맞음).
const lu = (n: string) => `lucide:${n}`;
const MENU_CATALOG: ProductOption[] = [
  // 마이
  { key: 'menu-my-data', brand: '이용 현황', title: '내 데이터/통화', imageUrl: lu('Signal'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-realtime', brand: '이용 현황', title: '실시간 이용요금', imageUrl: lu('Gauge'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-bill', brand: '이용 현황', title: '나의 요금', imageUrl: lu('Receipt'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-billguide', brand: '이용 현황', title: '요금안내서', imageUrl: lu('FileText'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-join', brand: '가입/서비스 관리', title: '내 가입 정보', imageUrl: lu('IdCard'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-planchange', brand: '가입/서비스 관리', title: '요금제 변경', imageUrl: lu('RefreshCw'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-sub', brand: '가입/서비스 관리', title: '나의 구독', imageUrl: lu('Repeat'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-roaming', brand: '가입/서비스 관리', title: '로밍 이용 현황', imageUrl: lu('Globe'), price: null, badge: null, category: '마이' },
  { key: 'menu-my-membership', brand: '멤버십 혜택', title: '나의 T멤버십', imageUrl: lu('Crown'), price: null, badge: null, category: '마이' },
  // 스토어
  { key: 'menu-store-plan', brand: '가입/변경', title: '요금제', imageUrl: lu('Tag'), price: null, badge: null, category: '스토어' },
  { key: 'menu-store-device', brand: '가입/변경', title: '휴대폰', imageUrl: lu('Smartphone'), price: null, badge: null, category: '스토어' },
  { key: 'menu-store-accessory', brand: '가입/변경', title: '액세서리', imageUrl: lu('Headphones'), price: null, badge: null, category: '스토어' },
  { key: 'menu-store-sub', brand: '구독·쇼핑', title: '구독 상품', imageUrl: lu('Repeat'), price: null, badge: null, category: '스토어' },
  { key: 'menu-store-shop', brand: '구독·쇼핑', title: '쇼핑', imageUrl: lu('ShoppingBag'), price: null, badge: null, category: '스토어' },
  { key: 'menu-store-roaming', brand: '구독·쇼핑', title: '로밍', imageUrl: lu('Globe'), price: null, badge: null, category: '스토어' },
  // 혜택
  { key: 'menu-benefit-month', brand: '혜택 홈', title: '이달의 혜택', imageUrl: lu('Gift'), price: null, badge: null, category: '혜택' },
  { key: 'menu-benefit-pick', brand: '혜택 홈', title: '혜택 줍기', imageUrl: lu('Coins'), price: null, badge: null, category: '혜택' },
  { key: 'menu-category', brand: '혜택 홈', title: '카테고리', imageUrl: lu('LayoutGrid'), price: null, badge: null, category: '혜택' },
  { key: 'menu-vip', brand: '멤버십', title: 'VIP Pick', imageUrl: lu('Crown'), price: null, badge: null, category: '혜택' },
  { key: 'menu-tday', brand: '멤버십', title: 'T day', imageUrl: lu('CalendarDays'), price: null, badge: null, category: '혜택' },
  { key: 'menu-event', brand: '이벤트', title: '이벤트', imageUrl: lu('Ticket'), price: null, badge: null, category: '혜택' },
  { key: 'menu-membership', brand: '멤버십', title: '멤버십', imageUrl: lu('BadgeCheck'), price: null, badge: null, category: '혜택' },
  { key: 'menu-roaming-benefit', brand: '제휴', title: '로밍 혜택', imageUrl: lu('Plane'), price: null, badge: null, category: '혜택' },
  // 고객지원
  { key: 'menu-cs-ask', brand: '상담', title: '1:1 문의', imageUrl: lu('MessageCircle'), price: null, badge: null, category: '고객지원' },
  { key: 'menu-cs-chatbot', brand: '상담', title: '챗봇 상담', imageUrl: lu('Bot'), price: null, badge: null, category: '고객지원' },
  { key: 'menu-cs-faq', brand: '도움말', title: '자주 묻는 질문', imageUrl: lu('HelpCircle'), price: null, badge: null, category: '고객지원' },
  { key: 'menu-cs-billview', brand: '업무', title: '요금 조회', imageUrl: lu('Receipt'), price: null, badge: null, category: '고객지원' },
  { key: 'menu-cs-join', brand: '업무', title: '가입 신청', imageUrl: lu('UserPlus'), price: null, badge: null, category: '고객지원' },
];

// 영화 카탈로그 — 콘텐츠 안내형(영화 예매 등) '불러오기'. 지금 프로젝트에 있는 포스터로 영화만 쭉(2026-11-05 사용자 요청).
const MV = { toy: '/assets/movie-toystory.jpg', inc: '/assets/movie-incredibles.jpg', av: '/assets/movie-avengers.jpg' };
const MOVIE_CATALOG: ProductOption[] = [
  { key: 'mv-toy5', brand: '평점 4.8 · 예매율 32.1%', title: '토이스토리 5', imageUrl: MV.toy, price: null, badge: null, category: '영화' },
  { key: 'mv-inc3', brand: '평점 4.6 · 예매율 18.4%', title: '인크레더블 3', imageUrl: MV.inc, price: null, badge: null, category: '영화' },
  { key: 'mv-avengers', brand: '2026.12 개봉 예정', title: '어벤져스: 둠스데이', imageUrl: MV.av, price: null, badge: 'NEW', category: '영화' },
  { key: 'mv-inside3', brand: '평점 4.7 · 예매율 24.0%', title: '인사이드 아웃 3', imageUrl: MV.inc, price: null, badge: null, category: '영화' },
  { key: 'mv-frozen3', brand: '평점 4.5 · 예매율 15.2%', title: '겨울왕국 3', imageUrl: MV.toy, price: null, badge: null, category: '영화' },
  { key: 'mv-deadpool4', brand: '2026.11 개봉 예정', title: '데드풀 4', imageUrl: MV.av, price: null, badge: null, category: '영화' },
];

// 상품형·혜택형 코너 유형에서 '상품 담기'로 선택할 후보(2026-09-29 사용자 결정).
//  = BSS 혜택 브랜드(제휴 혜택) + 디바이스·단말(SKT 판매 상품). category로 구분(디바이스/혜택).
//  브랜드명·대표 혜택/모델·이미지를 코너 유형 composition.items에 저장. 랜딩 URL은 담은 뒤 수동 편집.
// BSS 대분류(EAT/BUY/PLAY) → 모달에서 구분해 보여줄 한글 카테고리(2026-09-30 사용자 요청: 디바이스·음식 등 구분).
const BSS_CAT_KO: Record<string, string> = { EAT: '음식', BUY: '쇼핑', PLAY: '문화·여가' };
// 대표 제휴 혜택 — 미리보기(composition-preview BENEFIT_ITEMS)와 '동일'하게 맞춘 3종(2026-11-05 사용자 요청: 0 Week ③채우기 = 미리보기와 일치).
//  혜택·오퍼형 세로형 ③채우기가 이 3종으로 '채워진 채' 시작한다(카탈로그 맨 앞). 불러오기 모달에도 맨 위에 노출.
const REP_BENEFITS: ProductOption[] = [
  { key: 'rep-gongcha', title: '인기 음료 6종 50% 할인', brand: '공차', imageUrl: '/assets/brand-gongcha.png', price: null, badge: '할인', category: '카페' },
  { key: 'rep-tlj', title: '브라우니 1개 증정', brand: '뚜레쥬르', imageUrl: '/assets/brand-tlj.png', price: null, badge: '증정', category: '베이커리' },
  { key: 'rep-nol', title: '전시회 40% 할인', brand: 'NOL 티켓', imageUrl: '/assets/brand-nol.png', price: null, badge: '할인', category: '문화생활' },
];
// 카테고리형(세로형/가로형(카테고리형)) '카테고리 불러오기' 2단 모달을 위해, 혜택은 sub 분류(카페·베이커리·외식·쇼핑·문화생활 …)로 노출(2026-11-06 사용자 요청).
//  BSS sub → 표기 카테고리 정규화. 없으면 sub 원값.
const BENEFIT_SUB_KO: Record<string, string> = {
  '카페/아이스크림': '카페', '피자/치킨': '피자·치킨', '영화/공연/전시': '문화생활',
  '금융/통신': '금융·통신', '생활/건강': '생활·건강', '패션/뷰티': '패션·뷰티', '키즈(ZEM)': '키즈',
};
const benefitSubKo = (sub: string) => BENEFIT_SUB_KO[sub] ?? sub;
// 예시(2026-12-04 사용자) — '한 브랜드에 혜택 여러 개'를 불러오기 2단(브랜드→혜택 택1)으로 보여주기 위한 데모 데이터.
//  배스킨라빈스의 '싱글레귤러 50% 할인'은 BSS 원장(KNOWN)에 이미 있고, 여기에 다른 혜택 2개를 더해 브랜드 안에 혜택 3개가 쌓인다.
//  2단 모달이라 상위 목록은 '브랜드'만 뜨고(폭발 없음), 브랜드를 눌러야 혜택 목록이 펼쳐진다. 멤버십 단계에서 원장이 혜택 단위로 쪼개지면 정식화된다.
const MULTI_BENEFIT_DEMO: ProductOption[] = [
  { key: 'demo-br-10', title: '패밀리/하프갤런 10% 할인', brand: '배스킨라빈스', imageUrl: null, price: null, badge: '할인', category: '카페' },
  { key: 'demo-br-cake', title: '아이스크림 케이크 3,000원 할인', brand: '배스킨라빈스', imageUrl: null, price: null, badge: '할인', category: '카페' },
];
// 혜택 카탈로그 — 혜택 = 가입·등급·이용·행동·조건에 따라 추가로 받는 가치(Value 중심). 제휴 할인·멤버십 혜택.
//  맨 앞 3종은 미리보기와 일치하는 대표 혜택(REP_BENEFITS), 그 뒤로 전체 제휴 브랜드(카페·베이커리·외식·쇼핑·문화생활 … sub 분류).
function benefitCatalog(): ProductOption[] {
  return [
    ...REP_BENEFITS,
    ...MULTI_BENEFIT_DEMO,
    ...BSS_PRODUCTS.map((p) => ({
      key: p.key,
      // 혜택 문구(큰 글씨) = 전시 어드민 원장이 들고 있는 값. 원장에 혜택 문구가 있으면 기본값으로,
      //  없으면 '' → 운영자가 타이핑(혹은 AI 초안). 브랜드명으로 폴백하지 않는다(브랜드명은 아래 brand=작은 글씨).
      //  (2026-12-04 회의: "그 혜택 문구는 전시 어드민이 들고 있다" · 운영자 편집 가능.)
      title: p.benefit || '',
      brand: p.name,
      imageUrl: p.logo || null,
      price: null,
      badge: p.badges[0] ?? null,
      category: benefitSubKo(p.sub),
    })),
  ];
}
// 혜택형 중분류별 '구좌' 카탈로그(2026-11-25 사용자 요청: 불러오기 누르면 코너의 중분류 구좌만 뜨게).
//  제휴사형 = 제휴 브랜드(benefitCatalog 그대로). 이벤트·미션·혜택프로그램·이용지원은 각 중분류 구좌 목록.
// 이벤트형 구좌 = 프로모션 관리 > 이벤트 리스트에서 '불러오기'(2026-12-04 사용자 요청: 이벤트형 모달은 프로모션 이벤트 리스트를 불러오는 모달).
//  프로모션 원장(promoRows)의 cat==='이벤트' 행을 그대로 당겨온다. category=유형(안내형·참여ㆍ리워드형·추천형)으로 상단 칩 필터,
//  brand=유형·price=전시기간·badge=상태 칩으로 리스트에 표시. 최신(no desc) 60건만 — 시드 예시(no 1650~1665)가 모두 포함된다.
//  전시 가능(dispSt==='전시')을 앞으로 정렬해 바로 쓸 이벤트가 위에 오게 한다.
function eventPromoCatalog(): ProductOption[] {
  return promoRows()
    .filter((r) => r.cat === '이벤트')
    .sort((a, b) => (a.dispSt === b.dispSt ? b.no - a.no : a.dispSt === '전시' ? -1 : 1))
    .slice(0, 60)
    .map((r) => ({
      key: `promo-${r.id}`,
      title: r.name,
      brand: r.sub,                 // 유형(안내형·참여ㆍ리워드형·추천형) — 리스트 작은 글씨 / 상단 칩 필터
      imageUrl: null,
      price: fullYmd(r.disp),       // 전시기간
      badge: r.st,                  // 상태(진행중·기간종료 …)
      category: r.sub,
    }));
}
// 미션형 리스트 = 적립/참여 미션 목록(SB v0.41 34100-156213). title=미션명 · brand=적립 설명(행 보조) · cta=우측 버튼 라벨 · category=상단 칩 필터.
//  이미지(브랜드 로고)·이동 경로는 미션 원장 소유 → 런타임. 빌더는 담아서 버튼 라벨만 운영자가 세팅.
// 미션 카탈로그 = '프로모션 관리'에 등록된 미션(대상=미션)에서 불러온다(2026-12-04 사용자 확정).
//  category = 미션 유형(적립 / 돈 버는 미션 — FO 묶음), title = 미션 타이틀, brand = 문구(리워드), cta = FO 버튼 라벨, badge = 상태(프로모션 상태).
const MISSION_CATALOG: ProductOption[] = [
  { key: 'ms-instant', title: '바로적립', brand: '1P', cta: '지금 받기', imageUrl: null, price: null, badge: '진행중', category: '적립' },
  { key: 'ms-join', title: '참여적립', brand: '최대 200,000P', cta: '지금 받기', imageUrl: null, price: null, badge: '진행중', category: '적립' },
  { key: 'ms-shop', title: '쇼핑적립', brand: '결제마다 1.5% 포인트 적립', cta: '쇼핑하기', imageUrl: null, price: null, badge: '진행중', category: '적립' },
  { key: 'ms-transport', title: '돈 버는 교통', brand: '최대 10P', cta: '참여하기', imageUrl: null, price: null, badge: '진행중', category: '돈 버는 미션' },
  { key: 'ms-survey', title: '돈 버는 설문', brand: '최대 100P', cta: '참여하기', imageUrl: null, price: null, badge: '진행중', category: '돈 버는 미션' },
  { key: 'ms-attend', title: '출석 적립', brand: '매일 최대 5P', cta: '출석하기', imageUrl: null, price: null, badge: '진행중', category: '적립' },
  { key: 'ms-review', title: '리뷰 적립', brand: '최대 50P', cta: '리뷰 쓰기', imageUrl: null, price: null, badge: '진행중', category: '돈 버는 미션' },
];
// 혜택프로그램형 구좌 = As-Is 내부 혜택 프로그램 8종(2026-12-04 사용자: 우선 as-is 기준으로).
//  어드민 > 내부 프로그램(preset/page.tsx의 혜택프로그램형 basis와 동일). 세부 혜택 문구·랜딩은 프로그램 원장 소유 → 런타임.
const PROGRAM_CATALOG: ProductOption[] = [
  { key: 'pg-tmembership', title: 'T 멤버십', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-tday', title: 'T day', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-vippick', title: 'VIP PICK', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-global', title: '글로벌여행', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-club', title: '클럽 멤버십', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-longterm', title: 'T 장기고객', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-open', title: '열린 멤버십', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
  { key: 'pg-gifticon', title: '기프티콘', brand: '', imageUrl: null, price: null, badge: null, category: '혜택프로그램' },
];
// 이용지원형 구좌 = 자주 묻는 질문(FAQ) 목록(2026-12-04 사용자: 이용지원형 프로토타입 데이터 기준).
//  category = 1단계 FAQ 카테고리(불러오기 모달 좌측 · 카테고리 탭/칩) · title = 콘텐츠명(질문)
//  · brand = 2단계 FAQ 카테고리(리스트형 '내용' · 캐러셀형 '태그'로 자동 노출 → ③ 채우기 sub) · landing = FAQ 랜딩.
//  FAQ 문구·랜딩은 FAQ 원장 소유 → 런타임. 빌더는 담아서 카테고리 탭·순서만 세팅(디자인은 우리 기본 폼).
const SUPPORT_CATALOG: ProductOption[] = [
  // 데이터
  { key: 'faq-f101', title: '가족나눔데이터에 대해 알고싶어요', brand: '데이터 선물/나눔', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f101' },
  { key: 'faq-f102', title: '데이터 선물하기는 어떻게 하나요?', brand: '데이터 선물/나눔', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f102' },
  { key: 'faq-f103', title: '데이터 사용을 차단하고 싶어요', brand: '데이터 차단', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f103' },
  { key: 'faq-f104', title: '데이터 요금이 발생되는 경우', brand: '데이터 차단', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f104' },
  { key: 'faq-f105', title: '데이터 나눠쓰기 한도가 궁금해요', brand: '데이터 선물/나눔', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f105' },
  { key: 'faq-f106', title: '선물받은 데이터는 언제까지 쓸 수 있나요?', brand: '데이터 선물/나눔', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f106' },
  { key: 'faq-f107', title: '데이터 차단을 해제하고 싶어요', brand: '데이터 차단', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f107' },
  { key: 'faq-f108', title: '해외에서 데이터를 차단하려면 어떻게 하나요?', brand: '데이터 차단', imageUrl: null, price: null, badge: null, category: '데이터', landing: '/support/faq/f108' },
  // 요금제
  { key: 'faq-f201', title: '외국인 고객도 요금제를 바꿀 수 있나요?', brand: '요금제 변경', imageUrl: null, price: null, badge: null, category: '요금제', landing: '/support/faq/f201' },
  { key: 'faq-f202', title: '요금제를 바꾸면 언제부터 적용되나요?', brand: '요금제 변경', imageUrl: null, price: null, badge: null, category: '요금제', landing: '/support/faq/f202' },
  { key: 'faq-f203', title: '요금 분할납부를 신청하고 싶어요', brand: '요금 조회/납부', imageUrl: null, price: null, badge: null, category: '요금제', landing: '/support/faq/f203' },
  { key: 'faq-f204', title: '요금제 변경 횟수에 제한이 있나요?', brand: '요금제 변경', imageUrl: null, price: null, badge: null, category: '요금제', landing: '/support/faq/f204' },
  { key: 'faq-f205', title: '요금 납부일을 바꾸고 싶어요', brand: '요금 조회/납부', imageUrl: null, price: null, badge: null, category: '요금제', landing: '/support/faq/f205' },
  // 가입/해지
  { key: 'faq-f301', title: '일시정지는 어떻게 신청하나요?', brand: '일시정지', imageUrl: null, price: null, badge: null, category: '가입/해지', landing: '/support/faq/f301' },
  { key: 'faq-f302', title: '명의변경에 필요한 서류가 궁금해요', brand: '명의변경', imageUrl: null, price: null, badge: null, category: '가입/해지', landing: '/support/faq/f302' },
  // 로밍
  { key: 'faq-f401', title: '로밍 요금제는 어디서 가입하나요?', brand: '로밍 요금제', imageUrl: null, price: null, badge: null, category: '로밍', landing: '/support/faq/f401' },
  { key: 'faq-f402', title: '해외에서 데이터가 연결되지 않아요', brand: '이용 방법', imageUrl: null, price: null, badge: null, category: '로밍', landing: '/support/faq/f402' },
  // 멤버십
  { key: 'faq-f501', title: '멤버십 등급은 어떻게 정해지나요?', brand: '등급/혜택', imageUrl: null, price: null, badge: null, category: '멤버십', landing: '/support/faq/f501' },
];
// 혜택형 중분류 → 구좌 카탈로그. 제휴사형은 제휴 브랜드(benefitCatalog).
export function benefitCatalogByMid(mid: string): ProductOption[] {
  switch (mid) {
    case '이벤트형': return eventPromoCatalog();
    case '미션형': return MISSION_CATALOG;
    case '혜택프로그램형': return PROGRAM_CATALOG;
    case '이용지원형': return SUPPORT_CATALOG;
    case '제휴사형': default: return benefitCatalog();
  }
}
// 배너 카탈로그 — 배너형 '배너 불러오기'는 '배너 캠페인 관리'(BannerCampaign 원장)와 1:1로 맵핑한다(2026-12-07 사용자 요청).
//  하드코딩 목록을 폐지하고, 배너 캠페인 관리 목록(page.tsx)과 같은 데이터·순서(createdAt desc)로 그대로 끌어온다.
//  대표 이미지·사이즈는 getBannerCampaignOptions / page.tsx previewOf 와 동일하게 typeDetails 대표 1개 → thumbnailUrl 폴백.
async function bannerCampaignCatalog(): Promise<ProductOption[]> {
  const rows = await prisma.bannerCampaign.findMany({
    select: { id: true, title: true, subtitle: true, landingUrl: true, typeDetails: true, thumbnailUrl: true },
    orderBy: { createdAt: 'desc' },
  });
  return rows.flatMap((r) => {
    let sizes: { type?: string; topMedia?: TopMedia | null; detail?: string; imageUrl?: string; rightImageUrl?: string; useYn?: boolean }[] = [];
    try { sizes = r.typeDetails ? JSON.parse(r.typeDetails) : []; } catch { sizes = []; }
    if (sizes.length && sizes.every((t) => t?.useYn === false)) return []; // 배너 소재가 모두 사용 여부 N이면 불러올 수 없다(SB PG502 4-3)
    const rep = sizes.find((t) => t && t.useYn !== false && bannerStillUrl(t)) ?? sizes.find((t) => t && t.useYn !== false) ?? sizes[0];
    const imageUrl = bannerStillUrl(rep) || r.thumbnailUrl || null;
    return { key: r.id, title: r.title, brand: r.subtitle ?? '', imageUrl, price: null, badge: null, category: '배너', landing: r.landingUrl ?? undefined, size: rep?.detail ?? undefined } as ProductOption;
  });
}
// 상태 안내형(업무 진입형) 카탈로그 — 마이 홈의 '내 상태' 카드를 뭉텅이로 가져온다(2026-11-05 사용자 요청: 클릭하면 데이터가 한 번에).
//  값·보조문구는 런타임 고객 데이터(@me)로 자동 표시, 여기선 어떤 상태 카드를 노출할지만 고른다.
const STATUS_CATALOG: ProductOption[] = [
  { key: 'st-tuniverse', title: 'T 우주 구독료', brand: '67,500원 · 3개 상품 구독중', imageUrl: 'lucide:Boxes', price: null, badge: '구독', category: '상태' },
  { key: 'st-phonebill', title: '휴대폰 결제·이용료', brand: '23,800원 · 80,000원 한도', imageUrl: 'lucide:CreditCard', price: null, badge: null, category: '상태' },
  { key: 'st-livefee', title: '실시간 이용요금', brand: '39,250원 · 3월 납부완료', imageUrl: 'lucide:Receipt', price: null, badge: null, category: '상태' },
  { key: 'st-tpoint', title: 'T멤버십 포인트', brand: '13,500P · 3월 누적할인 1,700원', imageUrl: 'lucide:Coins', price: null, badge: null, category: '상태' },
  { key: 'st-data', title: '실시간 데이터 잔여량', brand: '6.5GB · 월 20GB', imageUrl: 'lucide:Gauge', price: null, badge: null, category: '상태' },
  { key: 'st-family', title: '결합가족', brand: '4명 · 15,000원 할인', imageUrl: 'lucide:Users', price: null, badge: null, category: '상태' },
];
// 프로필형(업무 진입형) 카탈로그 — '완성된 프로필 카드'를 통째로 가져온다(2026-11-05 사용자 확정: 요소 아니라 완성 카드 묶음).
//  카드 한 장 = 사진·이름·휴대폰·가입현황이 한 세트. 값은 런타임 고객 데이터(@me)로 자동 표시, 운영자는 어떤 완성 카드를 노출할지만 고른다.
const PROFILE_CATALOG: ProductOption[] = [
  { key: 'pf-card-basic', title: '내 프로필 카드', brand: '사진 · 이름 · 휴대폰 · 가입현황 CTA · @me 자동', imageUrl: lu('CircleUserRound'), price: null, badge: null, category: '프로필' },
  { key: 'pf-card-grade', title: '등급 강조 프로필 카드', brand: '사진 · 이름 · 멤버십 등급 · 가입현황 CTA · @me 자동', imageUrl: lu('CircleUserRound'), price: null, badge: null, category: '프로필' },
];
// 상품 대표 이미지 — EPC 카탈로그 상품은 사진이 없어(imageUrl=null) 회색으로 떴다. 리포지토리의 기존 대표 에셋을 카테고리/키워드로 매핑해 화면에 상품 이미지가 뜨게 한다(2026-11-09 사용자 요청).
//  ※ 실제 상품 사진을 public/assets 에 넣고 개별 imageUrl 을 지정하면 그 상품은 정확한 사진으로 대체된다(대표 이미지는 폴백).
const PRODUCT_IMG_BY_CAT: Record<string, string> = {
  '휴대폰': '/assets/ds/device-iphone.png',
  '태블릿': '/assets/ds/device-iphone.png',
  '웨어러블': '/assets/ds/hero-device.png',
  '요금제': '/assets/ds/plan-5gx.png',
  '로밍': '/assets/ds/plan-5gx.png',
  '구독·플랫폼': '/assets/ds/sub-tving.png',
  '앱서비스': '/assets/ds/sub-tving.png',
  '액세서리': '/assets/ds/product-airpodspro.png',
  '부가서비스': '/assets/ds/sub-streaming.png',
  '제휴 서비스': '/assets/ds/sub-streaming.png',
  '멤버십 클럽': '/assets/ds/sub-streaming.png',
};
function epcProductImage(p: ProductOption): string | null {
  if (p.imageUrl) return p.imageUrl;
  const t = p.title ?? '';
  if (/airpods|에어팟|buds|버즈/i.test(t)) return '/assets/ds/product-airpodspro.png';
  if (/watch|워치/i.test(t)) return '/assets/ds/hero-device.png';
  if (/ipad|아이패드|갤럭시 탭|galaxy tab/i.test(t)) return '/assets/ds/device-iphone.png';
  if (/iphone|아이폰/i.test(t)) return '/assets/iphone20-pro.png';
  if (/netflix|넷플릭스|디즈니|disney|티빙|tving|웨이브|wavve/i.test(t)) return '/assets/ds/sub-streaming.png';
  if (/youtube|유튜브|google|구글/i.test(t)) return '/assets/ds/sub-tving.png';
  if (/marshall|마샬|스피커|speaker/i.test(t)) return '/assets/marshall-speaker.png';
  return (p.category && PRODUCT_IMG_BY_CAT[p.category]) || '/assets/ds/device-iphone.png';
}
const withProductImages = (list: ProductOption[]): ProductOption[] => list.map((p) => ({ ...p, imageUrl: epcProductImage(p) }));

// 코너 유형 '채우기' 카탈로그 — 상품형=상품 분류(9)만, 혜택·오퍼형=혜택 분류만, 그 외/미지정=둘 다(2026-10-28 사용자 정의).
//  "상품형을 클릭하면 상품 정보만 채울 수 있다" — 혜택 브랜드는 상품형에서 제외.
export async function getProductOptions(cornerType?: string): Promise<ProductOption[]> {
  if (cornerType === '상태 안내형') return STATUS_CATALOG; // 업무 진입형 상태 안내형 전용(2026-11-05)
  if (cornerType === '프로필형') return PROFILE_CATALOG; // 업무 진입형 프로필형 = 고객정보 한번에 가져오기(2026-11-05)
  if (cornerType === '상품형') return withProductImages(EPC_PRODUCT_CATALOG); // 상품형 = EPC 상품 조회 결과 기반 + 대표 이미지 매핑(2026-11-09)
  if (cornerType === '혜택·오퍼형' || cornerType === '혜택형') return benefitCatalog();
  if (cornerType === '업무 진입형') return MENU_CATALOG; // 메뉴 카탈로그(혜택·업무 메뉴)
  if (cornerType === '콘텐츠 안내형') return MOVIE_CATALOG; // 콘텐츠 안내형 = 영화만 불러오기(2026-11-05 사용자 요청)
  if (cornerType === '배너형') return bannerCampaignCatalog(); // 배너형 = 배너 캠페인 관리(BannerCampaign)와 1:1 맵핑(2026-12-07)
  // 미지정(신규 등록 등)은 상품 먼저 + 혜택 — 유형 선택 후 좁혀진다.
  return [...PRODUCT_CATALOG, ...benefitCatalog()];
}

/**
 * 등록된 코너 유형(코너 유형 관리 = 마스터)의 (코너유형·컴포넌트·배열) 조합.
 * 등록 폼의 ② 구성 컴포넌트 / ③ 배열 상세를 "그 코너 유형에 실제 등록된 것"으로 좁히는 데 쓴다.
 */
export async function getRegisteredCombos(): Promise<RegisteredCombo[]> {
  return prisma.cornerType.findMany({
    select: { baseCategory: true, componentType: true, typeDetail: true, bigBanner: true },
    orderBy: { typeId: 'asc' },
  });
}
