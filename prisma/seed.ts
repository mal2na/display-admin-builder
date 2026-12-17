/**
 * 시드: T앱 "혜택" 홈 화면(예시1·2·3)을 5단 계층 모델로 표현한다.
 *
 *   Container "혜택 홈"
 *     └─ Template "혜택 기본" (isDefault, 로그인)
 *          1. 상단 퀵메뉴        (업무 진입형)   → 선택형(탭)
 *          2. 영화 예매          (상품형)        → 상품형 카드 ×3
 *          3. 0 Week 전용 혜택    (상품형·세로형)  → 상품형 ×3
 *          4. 제휴 혜택 배너      (배너형)        → 배너형 ×1
 *          5. T Week 소멸 혜택    (배너형)        → 배너형 ×1
 *          6. T DAY 멤버십        (혜택·오퍼형)   → 혜택형 ×2
 *          7. AirPods 사전예약    (배너형)        → 배너형 ×1
 *          8. 카테고리별 혜택      (개인화 추천형) → 선택형(탭) + 혜택형 ×3
 *
 * 모든 Corner↔Component 조합은 CORNER_COMPONENT_MAP(PI-DSP-CMP-003)를 통과해야 한다.
 */
import { PrismaClient } from '@prisma/client';
import {
  isComponentAllowedInCorner,
  CORNER_COMPONENT_MAP,
  componentTypesForCorner,
  defaultComposition,
  layoutLabel,
  type ComponentType,
  type CornerType,
} from '../src/lib/display-taxonomy';
import { EVENT_CORNER_TYPES } from '../src/lib/event-taxonomy';
import { benefitTypes, benefitMap, sbPreviewSrc } from '../src/lib/benefit-corner-types';

// 혜택 템플릿 정리(2026-11-25 사용자 요청) — 코너 유형 관리에 있는 유형만 남긴다:
//  배너형 · 업무 진입형(퀵메뉴) · 혜택형 benefitType(제휴사형 리스트형 등). 레거시 혜택·오퍼형 및 제네릭 혜택형(미등록)은 배치 제거.
async function pruneBenefitTemplates() {
  const benefitNames = new Set(benefitTypes().map((t) => `${t.mid} · ${t.layout}`));
  const temps = await prisma.template.findMany({ where: { container: { name: '혜택 홈' } }, select: { id: true } });
  let removed = 0;
  for (const t of temps) {
    const tcs = await prisma.templateCorner.findMany({ where: { templateId: t.id }, select: { id: true, corner: { select: { cornerType: true, name: true } } } });
    for (const tc of tcs) {
      const ct = tc.corner.cornerType; const nm = tc.corner.name;
      // 이름이 코너 유형 관리(benefitTypes)에 있으면 cornerType과 무관하게 유지(혜택형·혜택·오퍼형·바코드형 모두).
      //  2026-12-03: 구 조건이 '혜택형'만 유지해 모달로 추가한 '혜택·오퍼형'·'바코드형' 코너가 리시드마다 삭제되던 버그 수정.
      const keep = ct === '배너형' || ct === '업무 진입형' || benefitNames.has(nm);
      if (!keep) { await prisma.templateCorner.delete({ where: { id: tc.id } }); removed += 1; }
    }
  }
  console.log(`✅ 혜택 템플릿 정리 — 미등록 유형 배치 ${removed}개 제거(코너 유형 관리 유형만 유지)`);
}
import { seedEvents } from './seed-events';
import { seedAppSections } from './seed-app-sections';

const prisma = new PrismaClient();

async function resetAll() {
  await prisma.bannerCampaign.deleteMany(); // 이력은 onDelete: Cascade 로 함께 정리
  await prisma.auditLog.deleteMany();
  await prisma.cornerComponentRule.deleteMany();
  await prisma.componentAtom.deleteMany();
  await prisma.cornerComponent.deleteMany();
  await prisma.templateCorner.deleteMany();
  await prisma.container.updateMany({ data: { defaultTemplateId: null } });
  await prisma.template.deleteMany();
  await prisma.container.deleteMany();
  await prisma.corner.deleteMany();
  await prisma.banner.deleteMany(); // 코너 삭제 후(FK 해제) 배너 정리 — 리시드 누적 방지
  await prisma.component.deleteMany();
  await prisma.atom.deleteMany();
  await prisma.cornerType.deleteMany();
}

type AtomInput = {
  name: string;
  atomType: 'TEXT' | 'BUTTON' | 'IMAGE' | 'ICON' | 'BADGE' | 'PRICE' | 'BENEFIT_TEXT' | 'CTA' | 'INFO';
  content?: string;
  imageUrl?: string;
  altText?: string;
  linkUrl?: string;
};

async function comp(name: string, componentType: ComponentType, atoms: AtomInput[], opts?: { chipRows?: number; selectedIndex?: number }) {
  const c = await prisma.component.create({
    data: { name, componentType, status: 'active', ...(opts?.chipRows != null ? { chipRows: opts.chipRows } : {}), ...(opts?.selectedIndex != null ? { selectedIndex: opts.selectedIndex } : {}) },
  });
  for (let i = 0; i < atoms.length; i++) {
    const a = await prisma.atom.create({ data: { ...atoms[i], status: 'active' } });
    await prisma.componentAtom.create({ data: { componentId: c.id, atomId: a.id, order: i, isRequired: true } });
  }
  return c;
}

async function corner(
  input: {
    name: string;
    cornerType: CornerType;
    title?: string;
    maxItems?: number;
    mainTitle?: string;
    subTitle?: string;
    layoutDetail?: string;
    cornerLayout?: string;
    subTitleIcon?: string;
    description?: string;
    markupId?: string;
    minItems?: number;
    noDisplayCondition?: string;
    moreButtonUse?: boolean;
    moreButtonLabel?: string;
    moreButtonLink?: string;
    sortStrategy?: string;
    typeLabel?: string;
    recSource?: string;
    recSourcePlan?: string; // 추천 수급 방식 우선순위 편성 (JSON 배열, 1순위→폴백)
    showRecReason?: boolean; // 추천 근거(추천 사유) 카드 표시 여부
    bigBanner?: boolean; // 빅배너 = 배치(인스턴스) 옵션
    cardShape?: string; // 상품형 2.5배열 카드 모양 (정사각형 | 직사각형)
    titleLines?: number; // 상품 카드 제목 줄 수 (2=두 줄)
  },
  components: { id: string; componentType: ComponentType }[],
) {
  for (const comp of components) {
    if (!isComponentAllowedInCorner(input.cornerType, comp.componentType)) {
      throw new Error(
        `[PI-DSP-CMP-003 위반] ${input.name}(${input.cornerType}) ← ${comp.componentType}. 허용: ${CORNER_COMPONENT_MAP[input.cornerType].join(', ')}`,
      );
    }
  }
  const cn = await prisma.corner.create({ data: { ...input, sortStrategy: input.sortStrategy ?? 'MANUAL' } });
  await prisma.cornerComponent.createMany({
    data: components.map((c, i) => ({ cornerId: cn.id, componentId: c.id, order: i })),
  });
  return cn;
}

async function main() {
  // 이미 데이터가 있으면 시드 건너뛰기 (배포 재빌드 시 기존 데이터·편집 보존).
  // 강제로 다시 시드하려면 FORCE_SEED=1 로 실행.
  const existingContainers = await prisma.container.count().catch(() => 0);
  if (existingContainers > 0 && !process.env.FORCE_SEED) {
    console.log(`↷ 이미 데이터가 있어 시드를 건너뜁니다 (containers=${existingContainers}). 재시드하려면 FORCE_SEED=1`);
    return;
  }

  await resetAll();

  await prisma.cornerComponentRule.createMany({
    data: Object.entries(CORNER_COMPONENT_MAP).flatMap(([cornerType, comps]) =>
      comps.map((componentType) => ({ cornerType, componentType })),
    ),
  });

  // ═══════════════════════════════════════════════════════════
  // 홈 (Container) — AI 어시스턴트 랜딩. 혜택/쇼핑/마이 탭 위에 공통으로 얹히는 최상위 화면.
  //   레퍼런스 main-concept1: 인사말 + 추천(셀프개통·질문칩·여행상품) + (하단 AI 입력바).
  //   탭 전환과 무관하게 공유되는 1개 화면 → 별도 Container. '홈 위 / 혜택·쇼핑·마이 아래 탭'
  //   관계는 Container 중첩이 아니라 상위 IA(구조도)에서 정의. 맨 먼저 생성 → 트리 최상단.
  // ═══════════════════════════════════════════════════════════
  // 메인홈(AI 어시스턴트) — 홈형 추천카드(DSP_05) + 복수형 배너. 2026-11-30 사용자 요청: 메인홈 로그인/비로그인 시드를 홈형 추천카드 구성으로 교체.
  // ① 홈형 추천카드(DSP_05 CN-DSP-0100) — 타이틀 + 추천 카드(이미지·버튼) + 추천 질의 1·2. 구좌 전체 추천(CVM Next Best Action 3개를 고객마다 채움).
  //    홈형은 CornerType 유니온(상품형·혜택형…)에 없어 corner() 헬퍼(타입·컴포넌트 검증) 대신 prisma.corner.create로 직접 생성(createHomeCornerInstance와 동일 방식).
  const homeRecCard = await prisma.corner.create({
    data: {
      name: '홈형 · 타이틀 + 추천 카드',
      typeLabel: '홈형 · 타이틀 + 추천 카드', // 코너 유형 관리 15종 매핑 이름(2026-11-30 '추천형' 워딩 폐기)
      cornerType: '홈형',
      layoutDetail: '타이틀 + 추천 카드',
      cornerLayout: '타이틀 + 추천 카드',
      sortStrategy: 'MANUAL',
      recSource: 'CVM 콘텐츠 연동', // 구좌 전체 추천(개인화) 고정 — 운영자는 폴백만(홈형 A안)
    },
  });
  // ② 복수형 배너(스와이프) — 여러 배너를 스와이프로 노출(1/N). 소재·문구·랜딩은 배너 캠페인 관리에서 불러온다. 껍데기 3장(Title/SubTitle 플레이스홀더).
  const homeSwipeComp = await Promise.all([1, 2, 3].map((n) => comp(`메인홈 배너${n}`, '배너형', [
    { name: `배너${n}:문구`, atomType: 'TEXT', content: 'Title' },
    { name: `배너${n}:서브`, atomType: 'INFO', content: 'SubTitle' },
  ])));
  const homeSwipe = await corner(
    { name: '메인홈 복수 배너', cornerType: '배너형', maxItems: 3, layoutDetail: '스와이프형', recSource: '운영자 편성' },
    homeSwipeComp.map((c) => ({ id: c.id, componentType: '배너형' as ComponentType })),
  );
  // 로그인/비로그인 동일 구성 — 홈형 추천카드는 개인화(CVM)라 인사말 타이틀이 고객별로 내려와 로그인/비로그인 문구 분기 불필요.
  const homeCornersLogin = [
    { cornerId: homeRecCard.id, order: 0 },
    { cornerId: homeSwipe.id, order: 1 },
  ];
  const homeCornersGuest = [
    { cornerId: homeRecCard.id, order: 0 },
    { cornerId: homeSwipe.id, order: 1 },
  ];
  const homeContainer = await prisma.container.create({
    data: {
      name: '메인홈', containerType: 'MAIN', channel: 'APP', status: 'active',
      previewUrl: 'https://main-concept1.vercel.app/',
      metaUse: true,
      searchTags: '#메인홈 #AI #어시스턴트 #추천',
      metaKeywords: '메인홈,AI,어시스턴트,추천,T우주',
      metaDescription: 'AI 어시스턴트 메인홈 — 지훈님을 위한 맞춤 추천을 한 곳에서.',
      ogTitle: '메인홈', ogDescription: '지훈님을 위한 AI 메인홈', ogSiteName: 'T우주',
    },
  });
  // 로그인/비로그인 2종 — 인사말 코너만 다름(로그인='{이름}님 오늘도...', 비로그인='오늘도...').
  await prisma.template.create({
    data: { containerId: homeContainer.id, name: '메인홈 로그인', conditionGroup: '로그인', isDefault: false, status: 'DRAFT', version: 1, templateCorners: { create: homeCornersLogin } },
  });
  // 컨테이너는 로그인/비로그인 2종만(2026-11-11 사용자 요청). 비로그인을 기본(default)으로.
  const homeBase = await prisma.template.create({
    data: { containerId: homeContainer.id, name: '메인홈 비로그인', conditionGroup: '비로그인', isDefault: true, status: 'DRAFT', version: 1, templateCorners: { create: homeCornersGuest } },
  });
  await prisma.container.update({ where: { id: homeContainer.id }, data: { defaultTemplateId: homeBase.id } });

  // 1) 상단 퀵메뉴 (탭) — 6+6 구조(2026-11-25 사용자): 운영자가 최대 12개 등록 → 윗줄=개인화 추천(최대 6)·아랫줄=운영자 지정(6).
  //    개인화 추천이 6개 미만이면 운영자 리스트로 윗줄을 채우고, 아랫줄은 윗줄에 올라간 항목을 제외한 운영자 6개(빈칸 없음).
  //    미리보기는 폴백이라 '✦' 마커로 개인화 픽 4개를 시뮬레이션(윗줄 4 + 운영자 2로 채움). 마커는 미리보기에서 제거.
  const topMenu = await comp('혜택 상단 탭', '선택형', [
    { name: '탭:혜택 줍기', atomType: 'TEXT', content: '✦ 혜택 줍기' },
    { name: '탭:4월 혜택', atomType: 'TEXT', content: '4월 혜택' },
    { name: '탭:카테고리', atomType: 'TEXT', content: '카테고리' },
    { name: '탭:0 Week', atomType: 'TEXT', content: '✦ 0 Week' },
    { name: '탭:VIP Pick', atomType: 'TEXT', content: 'VIP Pick' },
    { name: '탭:이벤트', atomType: 'TEXT', content: '이벤트' },
    { name: '탭:영화 예매', atomType: 'TEXT', content: '✦ 영화 예매' },
    { name: '탭:글로벌 여행', atomType: 'TEXT', content: '글로벌 여행' },
    { name: '탭:데이터 선물', atomType: 'TEXT', content: '데이터 선물' },
    { name: '탭:멤버십', atomType: 'TEXT', content: '✦ 멤버십' },
    { name: '탭:로밍', atomType: 'TEXT', content: '로밍' },
    { name: '탭:기프티콘', atomType: 'TEXT', content: '기프티콘' },
  ], { chipRows: 2 }); // 퀵메뉴는 두 줄(개인화/운영자) 표시
  const cornerTop = await corner(
    { name: '상단 퀵메뉴', cornerType: '업무 진입형', maxItems: 12, layoutDetail: '카테고리 탭', subTitleIcon: '사용안함' },
    [{ id: topMenu.id, componentType: '선택형' }],
  );

  // 2) 영화 예매 (상품형)
  const movie1 = await comp('인크레더블 3', '상품형', [
    { name: '인크레더블3 포스터', atomType: 'IMAGE', imageUrl: '/assets/movie-incredibles.jpg', altText: '인크레더블 3 영화 포스터' },
    { name: '인크레더블3 제목', atomType: 'TEXT', content: '인크레더블 3' },
    { name: '인크레더블3 지표', atomType: 'INFO', content: '평점 4.7 · 예매율 21.4%' },
  ]);
  const movie2 = await comp('토이스토리 5', '상품형', [
    { name: '토이스토리5 포스터', atomType: 'IMAGE', imageUrl: '/assets/movie-toystory.jpg', altText: '토이스토리 5 영화 포스터' },
    { name: '토이스토리5 제목', atomType: 'TEXT', content: '토이스토리 5' },
    { name: '토이스토리5 지표', atomType: 'INFO', content: '평점 3.6 · 예매율 18.7%' },
  ]);
  const movie3 = await comp('어벤져스: 둠스데이', '상품형', [
    { name: '어벤져스 포스터', atomType: 'IMAGE', imageUrl: '/assets/movie-avengers.jpg', altText: '어벤져스 둠스데이 영화 포스터' },
    { name: '어벤져스 제목', atomType: 'TEXT', content: '어벤져스: 둠스데이' },
    { name: '어벤져스 지표', atomType: 'INFO', content: '평점 4.2 · 예매율 18.7%' },
  ]);
  const cornerMovie = await corner(
    {
      name: '영화 예매',
      cornerType: '콘텐츠 안내형', // 정책서 코너유형(혜택 정리 #1) · 구성=상품형 · 배열=가로형
      minItems: 1,
      maxItems: 10,
      mainTitle: '불금인 오늘 명동 CGV에서\n무료 영화 어때요?',
      subTitle: 'T 영화예매',
      cardShape: '3:4', // 영화 포스터 = 3:4 직사각형
      layoutDetail: '가로형',
      cornerLayout: '가로 SWIPE형',
      subTitleIcon: '화살표',
      sortStrategy: '인기순',
      noDisplayCondition: '선택 없음',
      moreButtonUse: true,
      moreButtonLabel: '전체보기', // CTA는 일반 라벨. 특정 코너명이 다른 코너로 새지 않도록.
      moreButtonLink: '/movie',
    },
    [
      { id: movie1.id, componentType: '상품형' },
      { id: movie2.id, componentType: '상품형' },
      { id: movie3.id, componentType: '상품형' },
    ],
  );

  // 3) 0 Week 전용 혜택 (상품형 · 세로형)
  const b1 = await comp('공차 음료 혜택', '상품형', [
    { name: '공차 로고', atomType: 'ICON', imageUrl: '/assets/brand-gongcha.png', altText: '공차 로고' },
    { name: '공차 혜택문구', atomType: 'BENEFIT_TEXT', content: '인기 음료 6종 50% 할인' },
    { name: '공차 브랜드', atomType: 'INFO', content: '공차' },
  ]);
  const b2 = await comp('뚜레쥬르 혜택', '상품형', [
    { name: '뚜레쥬르 로고', atomType: 'ICON', imageUrl: '/assets/brand-tlj.png', altText: '뚜레쥬르 로고' },
    { name: '뚜레쥬르 혜택문구', atomType: 'BENEFIT_TEXT', content: '브라우니 1개 증정' },
    { name: '뚜레쥬르 브랜드', atomType: 'INFO', content: '뚜레쥬르' },
  ]);
  const b3 = await comp('NOL 티켓 혜택', '상품형', [
    { name: 'NOL 로고', atomType: 'ICON', imageUrl: '/assets/brand-nol.png', altText: 'NOL 티켓 로고' },
    { name: 'NOL 혜택문구', atomType: 'BENEFIT_TEXT', content: '전시회 40% 할인' },
    { name: 'NOL 브랜드', atomType: 'INFO', content: 'NOL 티켓' },
  ]);
  const cornerZeroWeek = await corner(
    {
      name: '0 Week',
      cornerType: '혜택·오퍼형', // (구 개인화 추천형 → 7종 체계에서 혜택·오퍼형 + 추천 수급 CVM) · 배열=세로형
      recSource: 'CVM 기반', // 개인화 추천 = CVM 후보·순위·근거 런타임 판정
      recSourcePlan: JSON.stringify(['CVM 기반', '운영 편성']), // 수급 2축: CVM 우선, 없으면 운영자 편성(직접 구성 폴백). (룰 기반·채널 데이터 폐기 2026-08-31)
      showRecReason: true, // 추천 근거(추천 사유) 카드 표시 — CVM이 런타임 제공

      maxItems: 6,
      mainTitle: '6월 8일까지 지훈님에게만\n보이는 혜택이에요',
      subTitle: '0 Week',
      layoutDetail: '세로형',
      cornerLayout: '세로 리스트형',
      subTitleIcon: '화살표',
    },
    [
      { id: b1.id, componentType: '상품형' },
      { id: b2.id, componentType: '상품형' },
      { id: b3.id, componentType: '상품형' },
    ],
  );

  // 4) 제휴 혜택 배너 (배너형)
  const banner1 = await comp('가족 나들이 혜택 배너', '배너형', [
    { name: '가족나들이 제목', atomType: 'TEXT', content: '이번 주말, 가족 나들이에 쓰기 좋은 혜택' },
    { name: '가족나들이 서브', atomType: 'INFO', content: '제휴사별 혜택 더보기' },
    { name: '롯데월드 이미지', atomType: 'IMAGE', imageUrl: '/assets/lotteworld.png', altText: '롯데월드 어드벤처' },
  ]);
  const cornerBanner1 = await corner(
    { name: '제휴 혜택 배너', cornerType: '배너형', maxItems: 3, layoutDetail: '이미지형' },
    [{ id: banner1.id, componentType: '배너형' }],
  );

  // 5) T Week 소멸 혜택 — 상단 배너 + 상품형 리스트 (상품형 · 세로형(배너))
  const tweekBenefit = await comp('배민 치킨 혜택', '상품형', [
    { name: '배민 로고', atomType: 'ICON', imageUrl: '/assets/brand-baemin.png', altText: '배달의민족 로고' },
    { name: '배민 혜택문구', atomType: 'BENEFIT_TEXT', content: '치킨 프랜차이즈 20% 할인' },
    { name: '배민 브랜드', atomType: 'INFO', content: '배달의 민족' },
  ]);
  const cornerTWeek = await corner(
    {
      name: 'T Week 소멸 혜택',
      cornerType: '혜택·오퍼형', // 정책서 코너유형(혜택 정리 #4) · 구성=상품형 · 배열=세로형 (+ 빅배너 배치 옵션)
      maxItems: 6,
      mainTitle: '오늘이 지나면\n다시 없는 혜택이에요',
      subTitle: 'T Week · 오늘 소멸 예정',
      layoutDetail: '세로형+배너', // 상단 소멸 히어로(빅배너) + 혜택 리스트 (혜택·오퍼형 4종 중 세로형+배너)
      bigBanner: true, // 상단 빅배너로 강조 (배치 옵션)
      cornerLayout: '세로 리스트형',
      subTitleIcon: '화살표',
    },
    [{ id: tweekBenefit.id, componentType: '상품형' }],
  );

  // 6) T DAY 멤버십 (상품형 · 세로형)
  const m1 = await comp('아웃백 혜택', '상품형', [
    { name: '아웃백 로고', atomType: 'ICON', imageUrl: '/assets/brand-outback.png', altText: '아웃백 스테이크하우스 로고' },
    { name: '아웃백 혜택문구', atomType: 'BENEFIT_TEXT', content: '전 메뉴 15% 즉시 할인' },
    { name: '아웃백 브랜드', atomType: 'INFO', content: '아웃백 스테이크 하우스' },
  ]);
  const m2 = await comp('티맵 충전 혜택', '상품형', [
    { name: '티맵 로고', atomType: 'ICON', imageUrl: '/assets/brand-tmap.png', altText: '티맵모빌리티 로고' },
    { name: '티맵 혜택문구', atomType: 'BENEFIT_TEXT', content: '전기차 충전 최대 10% 할인' },
    { name: '티맵 브랜드', atomType: 'INFO', content: '티맵모빌리티' },
  ]);
  const cornerTDay = await corner(
    {
      name: 'T DAY 멤버십',
      cornerType: '혜택·오퍼형', // 정책서 코너유형(혜택 정리 #5) · 구성=상품형 · 배열=세로형
      maxItems: 6,
      mainTitle: '오늘의 T DAY 멤버십\n혜택을 만나보세요',
      subTitle: '제휴사별 혜택',
      layoutDetail: '세로형',
      cornerLayout: '세로 리스트형',
      subTitleIcon: '화살표',
    },
    [
      { id: m1.id, componentType: '상품형' },
      { id: m2.id, componentType: '상품형' },
    ],
  );

  // 7) AirPods 사전예약 (배너형)
  const banner3 = await comp('에어팟 사전예약 배너', '배너형', [
    { name: '에어팟 제목', atomType: 'TEXT', content: 'AirPods Max3 사전 예약 하셨나요?' },
    { name: '에어팟 서브', atomType: 'INFO', content: '사전예약 클럽 멤버십 혜택' },
    { name: '에어팟 이미지', atomType: 'IMAGE', imageUrl: '/assets/ds/product-airpodsmax.png', altText: 'AirPods Max3 헤드폰' },
  ]);
  const cornerAirpods = await corner(
    { name: 'AirPods 사전예약', cornerType: '배너형', maxItems: 3, layoutDetail: '이미지형' },
    [{ id: banner3.id, componentType: '배너형' }],
  );

  // 8) 카테고리별 혜택 (개인화 추천형)
  const catTab = await comp('카테고리 탭', '선택형', [
    { name: '카테고리:카페', atomType: 'TEXT', content: '카페' },
    { name: '카테고리:베이커리', atomType: 'TEXT', content: '베이커리' },
    { name: '카테고리:외식', atomType: 'TEXT', content: '외식' },
    { name: '카테고리:쇼핑', atomType: 'TEXT', content: '쇼핑' },
    { name: '카테고리:문화생활', atomType: 'TEXT', content: '문화생활' },
    { name: '카테고리:교통', atomType: 'TEXT', content: '교통' },
    { name: '카테고리:피자·치킨', atomType: 'TEXT', content: '피자·치킨' },
  ], { chipRows: 2 }); // 카테고리 탭은 전체 칩이 보이도록 2줄 표시
  // 상품형/세로형(카테고리탭) 코너의 카드 = 상품형 컴포넌트 (map: 상품형 ← 상품형·선택형)
  const c1 = await comp('배스킨라빈스 혜택', '상품형', [
    { name: '배라 로고', atomType: 'ICON', imageUrl: '/assets/brand-br.png', altText: '배스킨라빈스 로고' },
    { name: '배라 혜택문구', atomType: 'BENEFIT_TEXT', content: '월 1회 싱글레귤러 50% 할인' },
    { name: '배라 브랜드', atomType: 'INFO', content: '배스킨라빈스' },
  ]);
  const c2 = await comp('공차 카페 혜택', '상품형', [
    { name: '공차 로고2', atomType: 'ICON', imageUrl: '/assets/brand-gongcha.png', altText: '공차 로고' },
    { name: '공차 혜택문구2', atomType: 'BENEFIT_TEXT', content: '1일 1회 사용제한 없이 10% 할인' },
    { name: '공차 브랜드2', atomType: 'TEXT', content: '공차' },
  ]);
  const c3 = await comp('폴바셋 혜택', '상품형', [
    { name: '폴바셋 로고', atomType: 'ICON', imageUrl: '/assets/brand-paulbassett.png', altText: '폴바셋 로고' },
    { name: '폴바셋 혜택문구', atomType: 'BENEFIT_TEXT', content: '아메리카노 20% 할인' },
    { name: '폴바셋 브랜드', atomType: 'INFO', content: '폴바셋' },
  ]);
  const cornerCategory = await corner(
    {
      name: '카테고리별 혜택',
      cornerType: '혜택·오퍼형', // 정책서 코너유형(혜택 정리 #7) · 구성=상품형+선택형 · 배열=세로형(카테고리탭)
      maxItems: 10,
      mainTitle: 'VIP 지훈님,\n최대 할인 혜택만 모았어요',
      subTitle: '카테고리별 혜택',
      layoutDetail: '세로형+칩', // 카테고리 칩 탭 + 혜택 리스트 (혜택·오퍼형 4종 중 세로형+칩)
      subTitleIcon: '화살표',
    },
    [
      { id: catTab.id, componentType: '선택형' },
      { id: c1.id, componentType: '상품형' },
      { id: c2.id, componentType: '상품형' },
      { id: c3.id, componentType: '상품형' },
    ],
  );

  // 라이브러리에만 남겨둘 미배치 Corner (빌더 왼쪽 팔레트 검증용)
  const evComp = await comp('이벤트 응모 배너', '배너형', [
    { name: '이벤트 제목', atomType: 'TEXT', content: '여름 이벤트 응모하고 선물 받기' },
    { name: '이벤트 서브', atomType: 'INFO', content: '매주 추첨' },
    { name: '이벤트 이미지', atomType: 'IMAGE', imageUrl: '/assets/event.png', altText: '여름 이벤트 배너' },
  ]);
  const cornerEvent = await corner(
    { name: '이벤트 배너', cornerType: '배너형', maxItems: 3, layoutDetail: '팝업배너형' },
    [{ id: evComp.id, componentType: '배너형' }],
  );

  const noticeComp = await comp('서비스 점검 안내', '정보형', [
    { name: '점검 제목', atomType: 'TEXT', content: '8/1(금) 02:00~04:00 시스템 점검' },
    { name: '점검 내용', atomType: 'INFO', content: '해당 시간 일부 서비스 이용이 제한됩니다' },
  ]);
  const cornerNotice = await corner(
    { name: '공지/안내', cornerType: '업무 진입형', title: '꼭 확인해 주세요', maxItems: 2, layoutDetail: '아이콘/이미지형' },
    [{ id: noticeComp.id, componentType: '정보형' }],
  );

  const recoComp = await comp('오늘의 추천 상품', '상품형', [
    { name: '추천상품 이미지', atomType: 'IMAGE', imageUrl: '/assets/reco.png', altText: '추천 상품 이미지' },
    { name: '추천상품 제목', atomType: 'TEXT', content: '아이폰 20 Pro' },
    { name: '추천상품 가격', atomType: 'PRICE', content: '월 39,000원' },
  ]);
  const cornerReco = await corner(
    {
      name: '추천 상품',
      cornerType: '상품형',
      minItems: 2,
      maxItems: 8,
      mainTitle: '당신을 위한 추천',
      subTitle: '추천',
      cardShape: '1:1', // 상품 이미지 = 1:1 정사각형
      layoutDetail: '가로형(2.5배열)',
      cornerLayout: '가로 SWIPE형',
      subTitleIcon: '화살표',
      sortStrategy: '낮은 가격순',
      moreButtonUse: true,
      moreButtonLabel: '추천 더보기',
      moreButtonLink: '/reco',
    },
    [{ id: recoComp.id, componentType: '상품형' }],
  );
  void cornerNotice;
  void cornerReco;
  // 혜택 홈(26 슬라이스): T DAY(혜택6)·AirPods(혜택7)는 아래 로그인/비로그인 템플릿에 배치

  // 배너 라이브러리 샘플. 미리보기가 실제로 보이도록 data-URI(SVG) 이미지로 생성한다.
  // 상위 배너(히어로)는 실제로 히어로가 있는 코너에만 연결한다.
  const escSvg = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const bannerSvg = (title: string, sub: string, from: string, to: string) =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='672' height='294' viewBox='0 0 672 294'>` +
        `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/></linearGradient></defs>` +
        `<rect width='672' height='294' rx='28' fill='url(#g)'/>` +
        `<circle cx='560' cy='60' r='120' fill='#fff' opacity='0.12'/><circle cx='120' cy='250' r='90' fill='#fff' opacity='0.10'/>` +
        `<text x='40' y='150' font-family='sans-serif' font-size='34' font-weight='700' fill='#fff'>${escSvg(title)}</text>` +
        `<text x='40' y='192' font-family='sans-serif' font-size='18' fill='#fff' opacity='0.85'>${escSvg(sub)}</text>` +
        `</svg>`,
    );

  // 심플 톤 배너 — 그라데이션·장식 없이 부드러운 단색 배경 + 어두운 텍스트
  const simpleBanner = (title: string, sub: string, bg = '#edeff7', fg = '#1c1f23', subFg = '#6b7280') =>
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='672' height='240' viewBox='0 0 672 240'>` +
        `<rect width='672' height='240' rx='24' fill='${bg}'/>` +
        `<text x='40' y='116' font-family='sans-serif' font-size='26' font-weight='700' fill='${fg}'>${escSvg(title)}</text>` +
        `<text x='40' y='154' font-family='sans-serif' font-size='16' fill='${subFg}'>${escSvg(sub)}</text>` +
        `</svg>`,
    );

  // T Week 소멸 히어로 — 심플: 그레이 배경 + 텍스트만 (프로토타입 플레이스홀더)
  const tweekHeroSvg =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' width='672' height='294' viewBox='0 0 672 294'>` +
        `<rect width='672' height='294' rx='28' fill='#e5e7eb'/>` +
        `<text x='336' y='142' text-anchor='middle' font-family='sans-serif' font-size='24' font-weight='700' fill='#475569'>T Week 오늘 소멸 히어로</text>` +
        `<text x='336' y='174' text-anchor='middle' font-family='sans-serif' font-size='14' fill='#94a3b8'>오늘 자정 소멸 예정</text>` +
        `</svg>`,
    );

  // 여러 이름의 큐레이션 배너 (라이브러리 드롭다운 선택지 + 미리보기)
  const bannerTWeek = await prisma.banner.create({
    data: { name: 'T Week 오늘 소멸 히어로', imageUrl: '/assets/tweek-hero.png', linkUrl: '/tweek', status: 'active' },
  });
  const bannerSummer = await prisma.banner.create({
    data: { name: '여름 이벤트 배너', imageUrl: bannerSvg('여름 이벤트 배너', '시원한 여름 혜택 모음', '#0ea5e9', '#22d3ee'), linkUrl: '/event', status: 'active' },
  });
  for (const b of [
    { name: '주말 특가 혜택', sub: '주말 한정 특별가', from: '#6366f1', to: '#a855f7', link: '/weekend' },
    { name: '신규 가입 웰컴 혜택', sub: '첫 방문 감사 혜택', from: '#10b981', to: '#0ea5e9', link: '/welcome' },
    { name: 'VIP 전용 프로모션', sub: '멤버십 전용 혜택', from: '#7c3aed', to: '#db2777', link: '/vip' },
    { name: '카운트다운 마감 임박', sub: '마감 임박 · 서두르세요', from: '#ef4444', to: '#7c3aed', link: '/countdown' },
  ]) {
    await prisma.banner.create({
      data: { name: b.name, imageUrl: bannerSvg(b.name, b.sub, b.from, b.to), linkUrl: b.link, status: 'active' },
    });
  }
  await prisma.corner.update({ where: { id: cornerTWeek.id }, data: { bannerId: bannerTWeek.id } });
  await prisma.corner.update({ where: { id: cornerEvent.id }, data: { bannerId: bannerSummer.id } });

  // Container + Template + 배치
  const container = await prisma.container.create({
    data: {
      name: '혜택 홈', containerType: 'MAIN', channel: 'APP', status: 'active',
      previewUrl: 'https://main-concept1.vercel.app/',
      metaUse: true,
      searchTags: '#혜택 #홈 #추천 #멤버십',
      metaKeywords: '혜택,홈,추천,멤버십,T우주',
      metaDescription: '매일 새로워지는 맞춤 혜택을 한 곳에서 확인하세요.',
      ogTitle: '혜택 홈',
      ogDescription: '지훈님을 위한 맞춤 혜택 홈',
      ogSiteName: 'T우주',
      ogImage: 'https://main-concept1.vercel.app/og.png',
    },
  });
  const template = await prisma.template.create({
    data: {
      containerId: container.id,
      name: '혜택 로그인',
      conditionGroup: '로그인',
      isDefault: false,
      status: 'DRAFT',
      version: 1,
      templateCorners: {
        create: [
          { cornerId: cornerTop.id, order: 0 },
          { cornerId: cornerZeroWeek.id, order: 2 },
          { cornerId: cornerBanner1.id, order: 3 },
          { cornerId: cornerTWeek.id, order: 4 },
          { cornerId: cornerCategory.id, order: 5 },
          { cornerId: cornerTDay.id, order: 6 },
          { cornerId: cornerAirpods.id, order: 7 },
        ],
      },
    },
  });
  // 혜택 홈 8개 코너 (기본/로그인/비로그인 공통 배치)
  const beCorners = [
    { cornerId: cornerTop.id, order: 0 },
    { cornerId: cornerZeroWeek.id, order: 2 },
    { cornerId: cornerBanner1.id, order: 3 },
    { cornerId: cornerTWeek.id, order: 4 },
    { cornerId: cornerCategory.id, order: 5 },
    { cornerId: cornerTDay.id, order: 6 },
    { cornerId: cornerAirpods.id, order: 7 },
  ];
  // 컨테이너는 로그인/비로그인 2종만(2026-11-11 사용자 요청). 비로그인 = 기본(default) — 로그인 판정 전·미분기 폴백.
  const beBase = await prisma.template.create({
    data: { containerId: container.id, name: '혜택 비로그인', conditionGroup: '비로그인', isDefault: true, status: 'DRAFT', version: 1, templateCorners: { create: beCorners } },
  });
  await prisma.container.update({ where: { id: container.id }, data: { defaultTemplateId: beBase.id } });

  // ═══════════════════════════════════════════════════════════
  // 쇼핑 홈 (Container) — 혜택 홈과 동일 포맷 (Container + 기본 Template + Corner 배치)
  // ═══════════════════════════════════════════════════════════
  // 쇼핑 홈 코너(옛 코너 유형: 상품형·혜택·오퍼형·옛 배너 등)는 2026-12-14 삭제 — 지금 코너 유형으로 다시 구성 예정. 컨테이너·템플릿만 유지(정책상 Container 미삭제).
  const shopContainer = await prisma.container.create({
    data: {
      name: '쇼핑 홈', containerType: 'MAIN', channel: 'APP', status: 'active',
      metaUse: true,
      searchTags: '#쇼핑 #홈 #단말기 #요금제 #구독',
      metaKeywords: '쇼핑,홈,단말기,요금제,구독,기프티콘,T우주',
      metaDescription: '단말기·요금제·구독 혜택을 쇼핑 홈에서 만나보세요.',
      ogTitle: '쇼핑 홈',
      ogDescription: '단말기·요금제·구독 혜택 모음',
      ogSiteName: 'T우주',
    },
  });
  const shopTemplate = await prisma.template.create({
    data: {
      containerId: shopContainer.id,
      name: '쇼핑 로그인',
      conditionGroup: '로그인',
      isDefault: false,
      status: 'DRAFT',
      version: 1,
    },
  });
  // 컨테이너는 로그인/비로그인 2종만(2026-11-11 사용자 요청). 비로그인 = 기본(default).
  const shopBase = await prisma.template.create({
    data: { containerId: shopContainer.id, name: '쇼핑 비로그인', conditionGroup: '비로그인', isDefault: true, status: 'DRAFT', version: 1 },
  });
  await prisma.container.update({ where: { id: shopContainer.id }, data: { defaultTemplateId: shopBase.id } });
  await prisma.auditLog.create({
    data: { actor: 'marina.kim@sk.com', targetType: 'Template', targetId: shopTemplate.id, afterValue: JSON.stringify({ name: '쇼핑 기본', status: 'DRAFT', corners: 0 }), reason: '쇼핑 홈 재구성(단말기 코너에 사전예약 빅배너 통합)', result: 'CREATED' },
  });

  // ═══════════════════════════════════════════════════════════
  // 마이 홈 (Container) — 혜택 홈과 동일 포맷
  // ═══════════════════════════════════════════════════════════
  // 마이 홈 코너(옛 코너 유형: 프로필·상태 안내·바코드·메뉴 리스트 등)는 2026-12-14 삭제 — 지금 코너 유형으로 다시 구성 예정. 컨테이너·템플릿만 유지(정책상 Container 미삭제).
  const myContainer = await prisma.container.create({
    data: {
      name: '마이 홈', containerType: 'MAIN', channel: 'APP', status: 'active',
      metaUse: true,
      searchTags: '#마이 #내정보 #멤버십',
      metaKeywords: '마이,내정보,멤버십,포인트,요금,데이터',
      metaDescription: '내 요금·포인트·데이터·구독을 마이 홈에서 한 번에 관리하세요.',
      ogTitle: '마이 홈',
      ogDescription: '내 요금·포인트·멤버십 관리',
      ogSiteName: 'T우주',
    },
  });
  const myTemplate = await prisma.template.create({
    data: {
      containerId: myContainer.id,
      name: '마이 로그인',
      conditionGroup: '로그인',
      isDefault: false,
      status: 'DRAFT',
      version: 1,
    },
  });
  await prisma.container.update({ where: { id: myContainer.id }, data: { defaultTemplateId: myTemplate.id } }); // 기본 템플릿 생성 후 아래에서 재지정
  await prisma.auditLog.create({
    data: { actor: 'marina.kim@sk.com', targetType: 'Template', targetId: myTemplate.id, afterValue: JSON.stringify({ name: '마이 기본', status: 'DRAFT', corners: 0 }), reason: '마이 홈 재구성(마이.png 기준: 요금·포인트·바코드·데이터·결합·상품·결제·구독·메뉴)', result: 'CREATED' },
  });
  // 컨테이너는 로그인/비로그인 2종만(2026-11-11 사용자 요청). 비로그인 = 기본(default).
  const myBase = await prisma.template.create({
    data: { containerId: myContainer.id, name: '마이 비로그인', conditionGroup: '비로그인', isDefault: true, status: 'DRAFT', version: 1 },
  });
  await prisma.container.update({ where: { id: myContainer.id }, data: { defaultTemplateId: myBase.id } });

  // 코너 유형 카탈로그 (T우주 "코너 유형 관리") — 홈에 실제 배치된 코너 유형을 카탈로그화(쇼핑·마이 옛 코너는 2026-12-14 삭제).
  //   → 코너 유형 관리 = 전시화면에 쓰인 코너 유형의 단일 소스. 여기 등록된 유형만 빌더에서 가져올 수 있다.
  const placed = await prisma.templateCorner.findMany({
    include: {
      corner: {
        include: { cornerComponents: { include: { component: { include: { componentAtoms: { include: { atom: true }, orderBy: { order: 'asc' } } } } }, orderBy: { order: 'asc' } } },
      },
    },
    orderBy: { corner: { createdAt: 'asc' } },
  });
  // 코너명 → 유형 샘플 이미지(홈 스크린샷 크롭). 같은 유형에 코너가 여러 개면 최대 2장까지 보여준다.
  const SAMPLE_MAP: Record<string, string> = {
    '상단 퀵메뉴': 'hb-topmenu', '영화 예매': 'hb-movie', '0 Week': 'hb-0week', '제휴 혜택 배너': 'hb-partner-banner',
    'T Week 소멸 혜택': 'hb-tweek', 'T DAY 멤버십': 'hb-tday', 'AirPods 사전예약': 'hb-airpods', '카테고리별 혜택': 'hb-category',
  };
  const sampleSlugFor = (c: { name: string; cornerType: string }) => SAMPLE_MAP[c.name];
  // (기준분류 · 유형상세) 조합별로 카탈로그를 정리한다 — 코너에 쓰인 유형이 그대로 유형 관리에 반영된다.
  const allByType = new Map<string, (typeof placed)[number]['corner'][]>();
  // 배너 마커 파싱: 빅배너는 배열이 아니라 구분자(bigBanner)로 분리. 배열명은 깨끗하게.
  //   '가로형(2.5배열) · 빅배너' → 배열=가로형(2.5배열), bigBanner=true
  //   '세로형(배너)' → 배열=세로형, bigBanner=true   (배너형 코너는 배너 자체이므로 제외)
  const parseBanner = (c: { cornerType: string; layoutDetail: string | null }) => {
    const raw = c.layoutDetail ?? '';
    const isBannerCorner = c.cornerType === '배너형';
    const bigBanner = !isBannerCorner && /배너/.test(raw);
    const cleanDetail = bigBanner ? raw.replace(/\s*·\s*빅배너\s*/, '').replace(/\(배너\)/, '').trim() : raw;
    return { cleanDetail: cleanDetail || null, bigBanner };
  };
  for (const tc of placed) {
    const { cleanDetail } = parseBanner(tc.corner);
    // 빅배너는 유형 식별자가 아니다 → base + 유형상세만으로 카탈로그를 묶는다(세로형=세로형).
    const key = `${tc.corner.cornerType}|${cleanDetail ?? ''}`;
    const arr = allByType.get(key) ?? [];
    if (!arr.find((c) => c.name === tc.corner.name)) arr.push(tc.corner);
    allByType.set(key, arr);
  }
  let typeIdx = 1;
  for (const [, corners] of allByType) {
    const base = corners[0].cornerType;
    // 모든 유형을 '코너(케이스)마다' 각각 코너 유형으로 분리한다(배너형 포함 — 배너 5종도 각 케이스로).
    //  같은 배열(예: 배너형 빅배너)에 케이스가 여럿이면 목록에서 배열 그룹 카드로 묶여 '케이스 탭'으로 전환된다.
    const emitGroups: (typeof corners)[] = corners.map((c) => [c]);
    for (const grp of emitGroups) {
      const rep = grp[0];
      const { cleanDetail } = parseBanner(rep);
      let detail = cleanDetail ?? null;
      // 배너형 유형 = 배너 컴포넌트 수로 '배너 단일형' / '스와이프형' 구분 (2026-09-29 사용자 결정).
      //   한 코너에 배너 1개 → 단일형, 2개 이상 → 스와이프형(BannerCarousel로 좌우 스와이프).
      if (base === '배너형') {
        const bannerCount = rep.cornerComponents.filter((cc) => cc.component.componentType === '배너형').length;
        detail = bannerCount >= 2 ? '스와이프형' : '배너 단일형';
      }
      // ② 구성 컴포넌트 유형 = 코너에서 가장 많은 컴포넌트 유형(동률이면 먼저 배치된 것).
      const freq = new Map<string, number>();
      for (const cc of rep.cornerComponents) freq.set(cc.component.componentType, (freq.get(cc.component.componentType) ?? 0) + 1);
      let componentType: string | null = null;
      let bestFreq = -1;
      for (const cc of rep.cornerComponents) {
        const f = freq.get(cc.component.componentType)!;
        if (f > bestFreq) { bestFreq = f; componentType = cc.component.componentType; }
      }
      componentType = componentType ?? componentTypesForCorner(base)[0] ?? null;
      // 유형 샘플 이미지 — 이 그룹에 속한 코너들의 홈 크롭
      const samples = grp
        .map((c) => sampleSlugFor(c))
        .filter(Boolean)
        .slice(0, 6)
        .map((slug) => `/assets/corner-samples/${slug}.png`);
      const sampleImageUrl = samples.length ? samples.join('\n') : null;
      // 이름: 코너별 분리라 코너명이 곧 식별자(배너형도 각 배너명).
      const name = rep.name;
      // 선택형(탭·메뉴) 코너 유형: 칩 정의(라벨·링크·아이콘·줄수)를 composition으로 승격 → 빌더는 순서만 변경(2026-09-29).
      let composition: string | null = null;
      const selCC = rep.cornerComponents.find((cc) => cc.component.componentType === '선택형');
      if (selCC && selCC.component.componentAtoms.length) {
        const chips = selCC.component.componentAtoms.map((ca) => ({ label: ca.atom.content ?? ca.atom.name, linkUrl: ca.atom.linkUrl ?? undefined, icon: ca.atom.imageUrl ?? undefined }));
        composition = JSON.stringify([{ componentType: '선택형', count: 1, chips, chipRows: selCC.component.chipRows ?? 1 }]);
      }
      // 배너형 스와이프형: 묶은 배너(제목·이미지·랜딩 URL)를 composition으로 승격 → 빌더는 하나하나 안 불러와도 됨(2026-09-29).
      if (base === '배너형' && detail === '스와이프형') {
        const bannerComps = rep.cornerComponents.filter((cc) => cc.component.componentType === '배너형');
        const banners = bannerComps.map((cc) => {
          const atoms = cc.component.componentAtoms.map((ca) => ca.atom);
          return {
            title: atoms.find((a) => a.atomType === 'TEXT')?.content ?? cc.component.name,
            imageUrl: atoms.find((a) => a.atomType === 'IMAGE')?.imageUrl ?? undefined,
            linkUrl: atoms.find((a) => a.atomType === 'CTA')?.linkUrl ?? atoms.find((a) => a.linkUrl)?.linkUrl ?? undefined,
          };
        });
        if (banners.length) composition = JSON.stringify([{ componentType: '배너형', count: banners.length, banners }]);
      }
      // 상품형·혜택형: 코너에 담긴 상품·혜택 아이템(로고·혜택문구·브랜드·가격·랜딩 URL)을 composition으로 승격 → 빌더는 순서만(2026-09-29).
      if (!composition) {
        const itemComps = rep.cornerComponents.filter((cc) => cc.component.componentType === '상품형' || cc.component.componentType === '혜택형');
        if (itemComps.length >= 1 && (componentType === '상품형' || componentType === '혜택형')) {
          const items = itemComps.map((cc) => {
            const atoms = cc.component.componentAtoms.map((ca) => ca.atom);
            const brand = atoms.find((a) => a.atomType === 'INFO')?.content ?? cc.component.name;
            const title = atoms.find((a) => a.atomType === 'BENEFIT_TEXT' || a.atomType === 'TEXT')?.content ?? brand;
            const imageUrl = atoms.find((a) => a.atomType === 'ICON' || a.atomType === 'IMAGE')?.imageUrl ?? undefined;
            const price = atoms.find((a) => a.atomType === 'PRICE')?.content ?? undefined;
            const badge = atoms.find((a) => a.atomType === 'BADGE')?.content ?? undefined;
            const linkUrl = atoms.find((a) => a.atomType === 'CTA')?.linkUrl ?? atoms.find((a) => a.linkUrl)?.linkUrl ?? undefined;
            return { title, brand, imageUrl, price, badge, linkUrl };
          });
          if (items.length) composition = JSON.stringify([{ componentType, count: items.length, image: true, price: true, badge: !!items.some((it) => it.badge), desc: true, items }]);
        }
      }
      const created = await prisma.cornerType.create({
        data: {
          typeId: 'CY' + String(typeIdx).padStart(7, '0'),
          composition,
          name,
          baseCategory: base,
          componentType,
          bigBanner: false, // 빅배너는 유형 구분자가 아님 (코너 인스턴스의 부속 옵션으로만)
          sampleImageUrl,
          markupId: rep.markupId,
          typeDetail: detail,
          layout: rep.cornerLayout ?? null,
          description: null,
          channels: 'FO',
          platforms: '모바일',
          active: true,
          status: 'APPROVED',
          createdBy: '김마리나',
          // 타입-레벨 기본값(템플릿 강화) — 대표 코너의 노출/정렬/더보기 설정을 유형 기본값으로 승격.
          defaultMinItems: rep.minItems ?? null,
          defaultMaxItems: rep.maxItems ?? null,
          defaultSortStrategy: rep.sortStrategy && rep.sortStrategy !== 'MANUAL' ? rep.sortStrategy : null,
          defaultMoreButton: rep.moreButtonUse ?? false,
          defaultMoreButtonLabel: rep.moreButtonUse ? '전체보기' : null, // 유형 기본 CTA는 일반 라벨(대표 코너명 상속 금지)
          // 정의(거버넌스) 기본값 — 코너 유형이 '무엇인가'를 정의(2026-09-29). 대표 코너 값을 유형 정의로 승격 → 빌더는 이를 상속.
          //  배너형은 코너 제목을 두지 않으므로(배너 자체가 콘텐츠) 타이틀·서브 null.
          defaultMainTitle: base === '배너형' ? null : (rep.mainTitle ?? null),
          defaultSubTitle: base === '배너형' ? null : (rep.subTitle ?? null),
          defaultSubTitleIcon: base === '배너형' ? null : (rep.subTitleIcon ?? null),
          defaultCardShape: rep.cardShape ?? null,
          defaultBannerOptions: rep.bannerOptions ?? null,
        },
      });
      // 생성 즉시 이 그룹의 코너들을 이 유형에 연결(코너별 분리라 정확 매핑 — 아래 fallback 백필은 미배치 코너용).
      for (const c of grp) await prisma.corner.update({ where: { id: c.id }, data: { sourceCornerTypeId: created.id } });
      typeIdx += 1;
    }
  }

  // 혜택 홈 코너 기본 배치 — 코너 유형 관리 유형(benefitTypes)만. 옛 혜택형 3종·상품형/혜택·오퍼형 4배열 유형 생성은 2026-12-14 삭제.
  {
    let hbOrder = 8; // 혜택 로그인 기존 8개 코너 뒤
    // ── 전 케이스 기본 배치(2026-12-03 사용자 요청) — 코너 유형 관리 혜택형 10종(benefitTypes SSOT)을 '혜택 로그인'·'혜택 비로그인' 템플릿에 모두 얹는다. ──
    //  메인형(홈형)만 제외. 모달 '코너 추가'(createBenefitCornerInstance)와 동일 shape(cornerType=benefitMap.base '혜택·오퍼형', name/typeLabel='중분류 · 레이아웃', SB 프리뷰).
    //  내용은 껍데기(빌더에서 채움). 로그인/비로그인은 독립 인스턴스(한쪽 편집이 다른 쪽에 안 번지게). 위 HYETAEK 레거시 배치는 benefitNames에 없어 pruneBenefitTemplates가 자동 제거 → 중복 없음.
    const makeBenefitCorner = async (t: { mid: string; layout: string }) => {
      const m = benefitMap(t.mid, t.layout);
      const cn = await corner(
        {
          name: `${t.mid} · ${t.layout}`,
          typeLabel: `${t.mid} · ${t.layout}`, // 코너 유형 관리 15종 매핑 이름 — 코너 구성↔코너유형관리 일치
          cornerType: m.base as CornerType,     // '혜택·오퍼형'(바코드형은 '바코드형')
          layoutDetail: m.detail,
          bigBanner: /배너/.test(m.detail),
          maxItems: m.items ?? undefined,
          recSource: '운영자 편성',
        },
        [],
      );
      await prisma.corner.update({ where: { id: cn.id }, data: { sampleImageUrl: sbPreviewSrc(t.mid, t.layout) } });
      return cn;
    };
    for (const t of benefitTypes()) {
      const cnLogin = await makeBenefitCorner(t);
      await prisma.templateCorner.create({ data: { templateId: template.id, cornerId: cnLogin.id, order: hbOrder } });
      const cnGuest = await makeBenefitCorner(t);
      await prisma.templateCorner.create({ data: { templateId: beBase.id, cornerId: cnGuest.id, order: hbOrder } });
      hbOrder += 1;
    }
  }

  // 혜택 홈 2개 템플릿(로그인·비로그인)은 '상단 퀵메뉴'만 남기고 비운 상태로 연다 — 운영자가 빈 캔버스에서 코너를 추가(2026-12-04 사용자 요청: 상단 퀵메뉴 빼고 다 빠진 상태).
  //  위 전 케이스 기본 배치(혜택형 10종)·샘플 배너 등은 배치에서 제거하고, 코너 인스턴스/유형은 '코너 추가'·'코너 유형 관리'에 그대로 남긴다.
  for (const tmplId of [template.id, beBase.id]) {
    await prisma.templateCorner.deleteMany({ where: { templateId: tmplId, cornerId: { not: cornerTop.id } } });
  }

  // ── 이벤트·미션 전용 코너 유형 (BO EVT Architecture "코너 유형 정의") — 3계열 14종 ──
  //   전시 8종과 별개. 코너 유형 관리에서 [이벤트/미션] 상위 분기 하위로 노출된다.
  let evIdx = 1;
  for (const ct of EVENT_CORNER_TYPES) {
    await prisma.cornerType.create({
      data: {
        typeId: 'EV' + String(evIdx).padStart(7, '0'),
        name: ct.name,
        baseCategory: ct.family, // 계열(혜택상품형/디스플레이형/동작형) — isEventCornerFamily로 도메인 판정
        typeDetail: ct.name,
        description: ct.desc,
        channels: '전체',
        platforms: '모바일',
        active: true,
        status: 'APPROVED',
        workingVersion: 1,
        liveVersion: 1,
        liveAt: new Date(),
        createdBy: 'marina.kim@sk.com',
      },
    });
    evIdx += 1;
  }

  // 배너형·이미지형 = 홈 전반의 '이미지 배너' 유형. 3개 홈에서 이미지 배너 5개를 큐레이션해 샘플로 등록.
  //   혜택: 제휴(롯데월드), AirPods, T Week 카운트다운 / 쇼핑: iPhone20 사전예약, Marshall
  // 배너형·이미지형 = 홈의 '독립 이미지 배너'. 제휴(롯데월드)·AirPods·iPhone20 사전예약·Marshall + 루쥬 코코(마이 홈 추천 상품)
  const BANNER_IMAGE_SAMPLES = ['hb-partner-banner', 'hb-airpods', 'sh-preorder', 'sh-speaker', 'my-product']; // 배너형 이미지 배너 5장
  await prisma.cornerType.updateMany({
    where: { baseCategory: '배너형', typeDetail: '배너 단일형' },
    data: { sampleImageUrl: BANNER_IMAGE_SAMPLES.map((s) => `/assets/corner-samples/${s}.png`).join('\n') },
  });

  // CVM 연동 필드 선언 — 회원 데이터를 CVM에서 가져오는 코너 유형(FN-EVTMSN-FORM-001)
  //  샘플: 아이콘형 상태카드 6종. (루쥬 코코 이미지 예시는 배너형·이미지형 CY0000004로 이동)
  const STATUS_ICON_SAMPLES = ['my-bill', 'my-point', 'my-data', 'my-combine', 'my-pay', 'my-sub'];
  await prisma.cornerType.updateMany({
    where: { baseCategory: '업무 진입형', typeDetail: '아이콘/이미지형' },
    data: {
      cvmFields: 'bill.amount,membership.point,data.remaining,combine.count',
      sampleImageUrl: STATUS_ICON_SAMPLES.map((s) => `/assets/corner-samples/${s}.png`).join('\n'),
    },
  });
  await prisma.cornerType.updateMany({
    where: { baseCategory: '바코드형', typeDetail: '바코드' },
    data: { cvmFields: 'membership.number' },
  });
  await prisma.cornerType.updateMany({
    where: { baseCategory: '업무 진입형', typeDetail: '프로필형' },
    data: { cvmFields: 'customer.name,customer.phone' },
  });
  // FO 사용자 설정(고객 커스터마이즈) 기본값 — 업무 진입형(메뉴·탭) 유형은 고객이 3~8개 범위에서 편집 가능
  await prisma.cornerType.updateMany({
    where: { baseCategory: '업무 진입형' },
    data: { userCustomizable: true, userMinItems: 3, userMaxItems: 8 },
  });

  // ── 사용처 추적: 기존 코너를 유형에 매칭해 sourceCornerTypeId 백필 ──
  {
    const norm = (d: string | null) => (d ?? '').replace(/\s*·\s*빅배너\s*/, '').replace(/\(배너\)/, '').trim();
    const allTypes = await prisma.cornerType.findMany({ select: { id: true, baseCategory: true, typeDetail: true, bigBanner: true } });
    // 미배치(라이브러리 전용) 코너만 fallback 매칭 — 배치 코너는 위에서 코너별로 이미 정확히 연결됨.
    const allCorners = await prisma.corner.findMany({ where: { sourceCornerTypeId: null }, select: { id: true, cornerType: true, layoutDetail: true, bannerId: true } });
    for (const c of allCorners) {
      const d = norm(c.layoutDetail);
      const big = /배너/.test(c.layoutDetail ?? '') || c.bannerId != null;
      let cand = allTypes.filter((t) => t.baseCategory === c.cornerType && (t.typeDetail ?? '') === d);
      if (cand.length > 1) { const b = cand.filter((t) => !!t.bigBanner === big); if (b.length) cand = b; }
      if (cand.length === 0) cand = allTypes.filter((t) => t.baseCategory === c.cornerType);
      if (cand[0]) await prisma.corner.update({ where: { id: c.id }, data: { sourceCornerTypeId: cand[0].id } });
    }
  }

  // ── 코너 승인 상태 데모 (코너 유형 단위로 BSS 승인 요청 + 버전관리) ──
  // 대부분 승인 완료 = 라이브 v1 사용 중. 앞쪽 유형 몇 개로 승인대기/반려/초안 + 재검수 라이브유지 시연.
  {
    const now = new Date();
    const snap = (ct: {
      name: string; baseCategory: string; componentType: string | null; typeDetail: string | null; bigBanner: boolean;
      layout: string | null; markupId: string | null; description: string | null; defaultMoreButton: boolean;
      useMoreButton: boolean; defaultMoreButtonLabel: string | null; defaultSortStrategy: string | null;
      sampleImageUrl: string | null; cvmFields: string;
    }) =>
      JSON.stringify({
        name: ct.name, baseCategory: ct.baseCategory, componentType: ct.componentType, typeDetail: ct.typeDetail,
        bigBanner: ct.bigBanner, layout: ct.layout, markupId: ct.markupId, description: ct.description,
        defaultMoreButton: ct.defaultMoreButton, useMoreButton: ct.useMoreButton, defaultMoreButtonLabel: ct.defaultMoreButtonLabel,
        defaultSortStrategy: ct.defaultSortStrategy, sampleImageUrl: ct.sampleImageUrl, cvmFields: ct.cvmFields,
      });
    // 승인 완료 유형 = 라이브 v1 (사용 중), 편집본도 v1 (clean)
    for (const ct of await prisma.cornerType.findMany({ where: { status: 'APPROVED' } })) {
      await prisma.cornerType.update({ where: { id: ct.id }, data: { liveVersion: 1, workingVersion: 1, liveSnapshot: snap(ct), liveAt: now } });
    }
    const setByTypeId = async (typeId: string, data: Record<string, unknown>) => {
      const ct = await prisma.cornerType.findFirst({ where: { typeId } });
      if (ct) await prisma.cornerType.update({ where: { id: ct.id }, data });
    };
    // CY0000001: 라이브 v1 유지 + 변경 v2 검수 중
    await setByTypeId('CY0000001', { status: 'REVIEW', rejectReason: null, reviewedBy: null, reviewedAt: null, liveVersion: 1, workingVersion: 2 });
    // CY0000002: 라이브 v1 유지 + 변경 v2 반려
    await setByTypeId('CY0000002', { status: 'REJECTED', reviewedBy: 'BSS', reviewedAt: now, rejectReason: '허용 컴포넌트 매핑 규칙 위반 — 배너형 코너에는 배너형 컴포넌트만 연결 가능합니다.', liveVersion: 1, workingVersion: 2 });
    // CY0000003: 신규 초안 = 미사용 (라이브 없음)
    await setByTypeId('CY0000003', { status: 'DRAFT', reviewedBy: null, reviewedAt: null, rejectReason: null, liveVersion: null, workingVersion: 1, liveSnapshot: null, liveAt: null });
    // 라이브 v1이 있는 재검수/반려 유형(CY0000001·2)도 정본 스냅샷을 채워 불러오기가 정본을 쓰게 한다.
    for (const tid of ['CY0000001', 'CY0000002']) {
      const ct = await prisma.cornerType.findFirst({ where: { typeId: tid } });
      if (ct && !ct.liveSnapshot) await prisma.cornerType.update({ where: { id: ct.id }, data: { liveSnapshot: snap(ct), liveAt: now } });
    }
  }

  await prisma.auditLog.create({
    data: {
      actor: 'marina.kim@sk.com',
      targetType: 'Template',
      targetId: template.id,
      afterValue: JSON.stringify({ name: '혜택 기본', status: 'DRAFT', corners: 8 }),
      reason: '혜택 홈 초안 생성(예시1·2·3 기반)',
      result: 'CREATED',
    },
  });

  // ── 코너 검수 상태 데모 백필 (생성 → 검수 요청 → 승인/반려) ──
  // 전부 승인 완료로 둔다(마이 홈 옛 코너 상태 데모는 2026-12-14 코너와 함께 삭제).
  {
    const now = new Date();
    const APPROVER = 'approver@sk.com';
    await prisma.corner.updateMany({ data: { reviewStatus: 'APPROVED', reviewedBy: APPROVER, reviewedAt: now, reviewReason: null } });
  }

  console.log('✅ 시드 완료 (혜택 홈 · 쇼핑 홈 · 마이 홈):', {
    containers: await prisma.container.count(),
    templates: await prisma.template.count(),
    corners: await prisma.corner.count(),
    cornerTypes: await prisma.cornerType.count(),
    components: await prisma.component.count(),
    atoms: await prisma.atom.count(),
  });

  // 이벤트·미션 빌더 시드 (룰렛)
  await seedEvents(prisma);

  // App 버전·App 위젯·위젯 유형·전체페이지 시드 (프로덕션 재시드 시 비어 있던 문제 보완 — 2026-10-06)
  await seedAppSections(prisma);
}

// ── 노출 타입/타이틀/문구 베리에이션 데모 (회의 2026-08-31) ──
//   시드 스킵 가드와 무관하게 '매 배포마다' 도는 멱등 패치. 기존 운영 DB(첫 배포 후 재시드 스킵)에도
//   데모가 반영되도록. 값이 이미 있으면 건드리지 않는다(운영자 편집 보존). typeId는 DB마다 달라
//   baseCategory+typeDetail로 조회해 붙인다. '재료·타겟 후보는 우리가, 최종 매칭은 CVM'.
async function patchVariantDemo() {
  const findType = (base: string, detail: string) =>
    prisma.cornerType.findFirst({ where: { baseCategory: base, typeDetail: detail, active: true }, select: { id: true, name: true } });

  // 영화 예매 (콘텐츠 안내형) — 타이틀을 6타겟 전부(기준값 항상 갱신). 카드는 비어 있을 때만 2030 1장.
  const movie = await prisma.corner.findFirst({ where: { name: '영화 예매' }, select: { id: true, displayVariants: true } });
  const movieType = await findType('콘텐츠 안내형', '가로형(2.5배열)');
  if (movie) {
    await prisma.corner.update({
      where: { id: movie.id },
      data: {
        mainTitleVariants: JSON.stringify([
          { target: '시니어', text: '명동 CGV에서 오늘\n무료 영화 편하게 보세요' },
          { target: '2030', text: '불금 각 🎬 명동 CGV\n무료 영화 지금 예매!' },
          { target: '재방문', text: '지난번 그 명동 CGV,\n오늘도 무료 예매 열렸어요' },
          { target: '위치 인근', text: '지금 근처 명동 CGV\n무료 영화 예매하세요' },
          { target: '혜택 보유', text: '보유 쿠폰으로 명동 CGV\n무료 영화 지금 바로' },
          { target: '신규', text: '첫 방문 선물, 명동 CGV\n무료 영화 예매하세요' },
        ]),
        ...(movieType && !movie.displayVariants
          ? { displayVariants: JSON.stringify([{ label: movieType.name, typeId: movieType.id, typeName: movieType.name, target: '2030' }]) }
          : {}),
      },
    });
  }

  // 0 Week (혜택·오퍼형) — '모든 타겟 문구가 다 바뀌는' 기준 예시.
  //   타이틀·문구는 6타겟 전부 채워 '기준값으로 항상 갱신'(데모 원장). 카드 구성(displayVariants)은
  //   운영자 편집 보존을 위해 비어 있을 때만 시니어 1장 채운다.
  const zero = await prisma.corner.findFirst({ where: { name: '0 Week' }, select: { id: true, displayVariants: true } });
  const zeroType = await findType('혜택·오퍼형', '세로형');
  if (zero) {
    await prisma.corner.update({
      where: { id: zero.id },
      data: {
        // 타이틀 — 6타겟 (기준값 항상 갱신)
        mainTitleVariants: JSON.stringify([
          { target: '시니어', text: '지훈님만 받는 혜택,\n6월 8일까지예요' },
          { target: '2030', text: '지훈님 전용 혜택 오픈!\n6/8까지' },
          { target: '재방문', text: '다시 오신 지훈님께,\n6월 8일까지 특별 혜택' },
          { target: '위치 인근', text: '지금 근처 매장에서\n6/8까지 쓰는 혜택' },
          { target: '혜택 보유', text: '보유 혜택에 더해\n6/8까지 추가 혜택' },
          { target: '신규', text: '처음 오신 지훈님께,\n6월 8일까지 첫 혜택' },
        ]),
        // 카드 구성 — 비어 있을 때만 시니어 1장(운영자 편집 보존)
        ...(zeroType && !zero.displayVariants
          ? { displayVariants: JSON.stringify([{ label: zeroType.name, typeId: zeroType.id, typeName: zeroType.name, target: '시니어' }]) }
          : {}),
      },
    });
  }

  // ── 나머지 개인화 코너 타이틀 — 6타겟 케이스(시니어/2030/재방문/위치 인근/혜택 보유/신규). ──
  const T = (s1: string, s2: string, s3: string, s4: string, s5: string, s6: string) => JSON.stringify([
    { target: '시니어', text: s1 }, { target: '2030', text: s2 }, { target: '재방문', text: s3 },
    { target: '위치 인근', text: s4 }, { target: '혜택 보유', text: s5 }, { target: '신규', text: s6 },
  ]);
  const titleCases: Record<string, string> = {
    'T Week 소멸 혜택': T('오늘 지나면 사라져요\n지금 편하게 챙기세요', '오늘 마감! 놓치면\n다시 없는 혜택', '다시 오셨네요,\n오늘까지만 주는 혜택', '지금 근처에서\n오늘까지 쓰는 혜택', '보유 혜택에 더해\n오늘까지 소멸 혜택', '첫 방문 선물,\n오늘까지만 드려요'),
    'T DAY 멤버십': T('오늘의 멤버십 혜택,\n편하게 받으세요', '오늘의 T DAY 혜택\n지금 바로 챙겨요', '다시 오신 김에\n오늘의 멤버십 혜택', '지금 근처에서 쓰는\n오늘의 T DAY 혜택', '보유 멤버십에 더한\n오늘의 T DAY 혜택', '처음이라면\n오늘의 멤버십 혜택부터'),
    '카테고리별 혜택': T('지훈님께 드리는\n최대 할인 혜택', 'VIP 지훈님\n요즘 뜨는 할인만 모음', '다시 오신 지훈님께\n최대 할인 혜택', '지금 근처에서 쓰는\n최대 할인 혜택', '보유 혜택에 더해\n최대 할인만 모았어요', '처음 오신 지훈님께\n최대 할인 혜택'),
    '추천 상품': T('지훈님께 맞춘 추천', '요즘 뜨는 추천', '다시 보는 추천', '지금 근처 인기 추천', '보유 혜택 맞춤 추천', '첫 방문 추천'),
  };
  for (const [name, variants] of Object.entries(titleCases)) {
    const c = await prisma.corner.findFirst({ where: { name }, select: { id: true } });
    if (c) await prisma.corner.update({ where: { id: c.id }, data: { mainTitleVariants: variants } });
  }

  // ── 혜택문구(BENEFIT_TEXT) — 6타겟 프레이밍 배리에이션 채움(모든 케이스). ──
  const frame = (b: string, t: string) => (({
    '시니어': `어르신께 딱! ${b}`, '2030': `요즘 핫한 ${b}`, '재방문': `또 오셨네요, ${b}`,
    '위치 인근': `근처 매장에서 ${b}`, '혜택 보유': `보유 혜택에 더해 ${b}`, '신규': `첫 방문 기념, ${b}`,
  }) as Record<string, string>)[t] ?? b;
  const benefitAtoms = await prisma.atom.findMany({ where: { atomType: 'BENEFIT_TEXT', content: { not: null } }, select: { id: true, content: true } });
  for (const a of benefitAtoms) {
    const b = (a.content ?? '').trim();
    if (!b) continue;
    await prisma.atom.update({ where: { id: a.id }, data: { contentVariants: JSON.stringify(['시니어', '2030', '재방문', '위치 인근', '혜택 보유', '신규'].map((t) => ({ target: t, text: frame(b, t) }))) } });
  }
  // ── 유형별 배리에이션 예시 — CTA·배지·설명(정보값)에도 후보를 채워 각 유형 칩에 예시가 보이게. ──
  //   후보에는 '속성(힌트)' 태그만 붙인다(세그 매핑·택1은 CVM). 표기 제한 감안(CTA 짧게·배지 짧게·설명 간결).
  const setVars = async (name: string, vars: { target: string; text: string }[]) => {
    const a = await prisma.atom.findFirst({ where: { name, status: 'active' }, select: { id: true } });
    if (a) await prisma.atom.update({ where: { id: a.id }, data: { contentVariants: JSON.stringify(vars) } });
  };
  // CTA — 행동 유도, 아주 짧게
  // (배지는 프론트가 다는 할인율·상태값 = 사실값이라 문구 배리에이션 대상 아님 → 아래에서 일괄 정리)
  // 설명(정보값) — 값·조건 간결히
  await setVars('에어팟 서브', [
    { target: '신규', text: '지금 가입하고 사전예약 혜택' },
    { target: '혜택 보유', text: '멤버십으로 사전예약 우선 참여' },
  ]);

  // ── 메시지형 문구 일괄 채움 — 제목·서브·프로모션 배지 등 '광고 문구'에만 타겟 후보 생성. ──
  //   사실값(가격·브랜드명·탭·라벨·CVM 자동값)은 고정이라 제외. 후보엔 속성(힌트)만(매칭은 CVM).
  const T6 = (s1: string, s2: string, s3: string, s4: string, s5: string, s6: string) => [
    { target: '시니어', text: s1 }, { target: '2030', text: s2 }, { target: '재방문', text: s3 },
    { target: '위치 인근', text: s4 }, { target: '혜택 보유', text: s5 }, { target: '신규', text: s6 },
  ];
  // 배너·제휴 제목(혜택 홈)
  await setVars('가족나들이 제목', T6('이번 주말, 가족과 나들이 가기 좋은 혜택', '주말 나들이각! 이번 주 쓰기 좋은 혜택', '지난 주말처럼, 이번에도 나들이 혜택', '지금 근처에서 쓰는 주말 나들이 혜택', '보유 혜택으로 이번 주말 나들이', '첫 나들이 혜택, 이번 주말에 써보세요'));
  await setVars('에어팟 제목', T6('AirPods Max3, 사전 예약하고 편하게 받으세요', 'AirPods Max3 사전 예약 각! 지금 예약', '다시 보신 AirPods Max3, 사전 예약하세요', '지금 근처 매장에서 AirPods Max3 사전 예약', '보유 혜택으로 AirPods Max3 사전 예약', '첫 사전 예약, AirPods Max3부터'));
  // 배지(할인율·상태)는 프론트가 상품 데이터에서 계산해 다는 '사실값' → 문구 배리에이션 대상 아님.
  //   이전 예시로 넣었던 배지 변형까지 전부 정리(모든 BADGE 아톰의 후보 제거).
  await prisma.atom.updateMany({ where: { atomType: 'BADGE' }, data: { contentVariants: null } });

  // ── 배열·레이아웃 정합 — 배너형은 '이미지형'으로 통일(단일 stray '팝업배너형' 정규화) ──
  await prisma.corner.updateMany({ where: { cornerType: '배너형', layoutDetail: '팝업배너형' }, data: { layoutDetail: '이미지형' } });

  // ── 세로형(카테고리탭) 폐지 — 상단 탭은 별도 배열이 아니라 선택형 컴포넌트(빌더 토글). ──
  //   코너는 세로형으로 바꾸고(탭은 기존 선택형 컴포넌트가 그대로 렌더), 카탈로그 유형은 삭제.
  await prisma.corner.updateMany({ where: { layoutDetail: '세로형(카테고리탭)' }, data: { layoutDetail: '세로형' } });
  await prisma.cornerType.deleteMany({ where: { typeDetail: '세로형(카테고리탭)' } });

  // ── 배지 세부 항목 데모 — 상품형 코너 유형은 배지(NEW/할인 등)를 기본 노출로 켜 미리보기·스캐폴드에 반영. ──
  await prisma.cornerType.updateMany({ where: { baseCategory: '상품형' }, data: { useBadge: true } });

  // ── 추천 수급 방식 정규화 — '운영 편성'·'수동 대체'(같은 직접 구성 폴백)를 '운영자 편성' 하나로 통합. '채널 데이터'→CVM. ──
  //   (정책·회의 2026-08-31: 운영자 직접 구성분이 곧 최하단 폴백이라 별도 '수동 대체' 없음. taxonomy.normalizeRecSource와 동일 규칙)
  await prisma.corner.updateMany({ where: { recSource: { in: ['운영 편성', '수동 대체'] } }, data: { recSource: '운영자 편성' } });
  await prisma.corner.updateMany({ where: { recSource: '채널 데이터' }, data: { recSource: 'CVM 기반' } });
  await prisma.cornerType.updateMany({ where: { defaultRecSource: { in: ['운영 편성', '수동 대체'] } }, data: { defaultRecSource: '운영자 편성' } });
  const recPlans = await prisma.corner.findMany({ where: { recSourcePlan: { not: null } }, select: { id: true, recSourcePlan: true } });
  for (const c of recPlans) {
    try {
      const arr = JSON.parse(c.recSourcePlan as string);
      if (Array.isArray(arr)) {
        const norm = arr.map((m) => (m === '채널 데이터' ? 'CVM 기반' : m === '운영 편성' || m === '수동 대체' ? '운영자 편성' : m));
        const next = JSON.stringify(norm);
        if (next !== c.recSourcePlan) await prisma.corner.update({ where: { id: c.id }, data: { recSourcePlan: next } });
      }
    } catch { /* noop */ }
  }

  // ── 룰렛 중분류 재분류(미션형→이벤트형) 정규화 — 2026-12-03 회의. 코너 유형 관리(이벤트형 > 룰렛형)와 빌더 배치 코너 명칭을 일치시킨다. ──
  //   구 명칭('미션형 · 룰렛형')으로 배치된 코너는 이름·typeLabel을 '이벤트형 · 룰렛형'으로 교체(isRoulette/isMission 판정은 '룰렛' 포함으로 유지).
  await prisma.corner.updateMany({ where: { name: '미션형 · 룰렛형' }, data: { name: '이벤트형 · 룰렛형' } });
  await prisma.corner.updateMany({ where: { typeLabel: '미션형 · 룰렛형' }, data: { typeLabel: '이벤트형 · 룰렛형' } });

  // ── 하단 CTA(더보기/전체보기) 라벨 표준화 ──
  //   코너 유형의 기본 라벨이 대표 코너명('영화 전체보기')을 물고 있어, 그 유형을 불러오면 상품 코너에도
  //   '영화 전체보기'가 새는 문제. 유형 기본값·스냅샷·기존 인스턴스를 전부 일반 CTA '전체보기'로 통일.
  const CTA = '전체보기';
  // 1) 유형 기본 라벨 — 비어있지 않은 건 전부 일반 CTA로
  await prisma.cornerType.updateMany({ where: { defaultMoreButtonLabel: { not: null } }, data: { defaultMoreButtonLabel: CTA } });
  // 2) 유형 라이브 스냅샷(JSON) 안의 defaultMoreButtonLabel도 교정
  const snaps = await prisma.cornerType.findMany({ where: { liveSnapshot: { not: null } }, select: { id: true, liveSnapshot: true } });
  for (const s of snaps) {
    try {
      const j = JSON.parse(s.liveSnapshot as string);
      if (j && j.defaultMoreButtonLabel && j.defaultMoreButtonLabel !== CTA) {
        j.defaultMoreButtonLabel = CTA;
        await prisma.cornerType.update({ where: { id: s.id }, data: { liveSnapshot: JSON.stringify(j) } });
      }
    } catch { /* noop */ }
  }
  // 3) 이미 새어나간 인스턴스 — 특정 코너명 라벨('영화 전체보기')을 일반 CTA로 교정(운영자 커스텀 라벨은 보존)
  await prisma.corner.updateMany({ where: { moreButtonUse: true, moreButtonLabel: '영화 전체보기' }, data: { moreButtonLabel: CTA } });

  console.log('✅ 베리에이션 데모 패치 완료 (타이틀 6타겟 · 혜택문구 프레이밍 · 메시지형 제목/서브/CTA/설명 후보 · 배지는 사실값이라 제외 · CTA 라벨 표준화)');
}

// ── 배너 캠페인 시드 — 운영자가 만든 대표 배너들을 코드로 등록(dev.db가 아닌 seed에 고정).
//   배포/리시드 시에도 목록에 나타난다. 상태는 승인완료(등록완료)로.
async function seedBannerCampaigns() {
  // 이미 배너 캠페인이 있으면 건너뛴다(main과 동일한 멱등 가드). 재배포 시 campaignCode 중복 생성 방지(P2002).
  const existing = await prisma.bannerCampaign.count();
  if (existing > 0 && !process.env.FORCE_SEED) {
    console.log(`↷ 배너 캠페인이 이미 있어 건너뜁니다 (${existing}건). 재시드하려면 FORCE_SEED=1`);
    return;
  }
  const OP = '홍길동(P123456)';
  const MGR = '정지솔(SSP12344)';
  const now = new Date();
  const start = new Date('2026-09-01T00:00:00');
  const end = new Date('2026-12-31T23:59:00');
  const S4 = ['빅배너 (672×460)', '스몰배너 (672×324)', '띠배너 (672×214)', '팝업배너 (720×600)'];
  const S3 = ['빅배너 (672×460)', '스몰배너 (672×324)', '띠배너 (672×214)'];

  const campaigns: {
    campaignCode: string; title: string; subtitle: string | null; purpose: string | null;
    landingType: string; landingUrl: string; pageType: string; bannerAlt: string;
    typeDetails: Record<string, unknown>[];
  }[] = [
    {
      campaignCode: 'BC-202609-001', title: '요금제 할인상품 구독가 안내',
      subtitle: '원하는 AI와 OTT를 0원부터 구독하세요', purpose: 'SKT 베스트 요금제 고객 OTT/AI 구독 혜택 안내',
      landingType: 'direct', landingUrl: 'https://tworld/plan-benefit', pageType: 'current', bannerAlt: '요금제 할인상품 구독가 안내',
      typeDetails: S4.map((detail) => ({ type: '이미지형', detail, useYn: true, imageUrl: '/assets/banner-plan-ott.svg', bgColor: '#E7E8F8' })),
    },
    {
      campaignCode: 'BC-202609-002', title: '스타벅스 옵션출시',
      subtitle: 'T우주로 콘텐츠 즐기고 스타벅스 20% 할인혜택 받기', purpose: 'T 우주 스타벅스 구독 옵션 출시 안내',
      landingType: 'direct', landingUrl: 'https://tworld/uzu-starbucks', pageType: 'current', bannerAlt: 'T 우주 스타벅스 옵션 출시 · 스타벅스 20% 할인혜택 받기',
      typeDetails: S4.map((detail) => ({ type: '이미지형', detail, useYn: true, imageUrl: '/assets/banner-starbucks.svg', bgColor: '#8FE7BA', title: '', subtitle: '', rightImageUrl: '' })),
    },
    {
      campaignCode: 'BC-202609-003', title: 'CHANEL 루쥬 코코 립스틱',
      subtitle: '봄 뮤트 핑크 #130', purpose: 'T 우주 뷰티 제휴 · 샤넬 립스틱 프로모션',
      landingType: 'direct', landingUrl: 'https://tworld/beauty-chanel', pageType: 'current', bannerAlt: 'CHANEL 루쥬 코코 립스틱 · 봄 뮤트 핑크 #130',
      typeDetails: S3.map((detail) => ({ type: '리스트형', detail, useYn: true, imageUrl: '', bgColor: '#EDEFF6', bgColor2: '#DDE3F0', bgType: 'solid', title: 'CHANEL\n루쥬 코코 립스틱', subtitle: '봄 뮤트 핑크 #130', titleColor: '#1E293B', subColor: '#64748B', align: 'left', imagePos: 'right', imgSize: 'lg', rightImageUrl: '/assets/ds/product-chanel-rouge.png' })),
    },
    {
      campaignCode: 'BC-202609-004', title: '롯데월드 제휴 혜택',
      subtitle: null, purpose: '주말 가족 나들이 · 제휴사 혜택 안내 (직접 만들기)',
      landingType: 'event', landingUrl: 'EVT20260820006 (제휴사 혜택 기획전)', pageType: 'current', bannerAlt: '이번 주말, 가족 나들이에 쓰기 좋은 혜택 · 롯데월드 어드벤처',
      typeDetails: S3.map((detail) => ({ type: '리스트형', detail, useYn: true, imageUrl: '', bgColor: '#EDEFF6', bgColor2: '#DDE3F0', bgType: 'solid', title: '이번 주말, 가족 나들이에\n쓰기 좋은 혜택', subtitle: '제휴사별 혜택 더보기', titleColor: '#1E293B', subColor: '#64748B', align: 'left', imagePos: 'right', imgSize: 'lg', rightImageUrl: '/assets/lotteworld.png' })),
    },
    {
      // AirPods Max3 사전예약 — 콤포즈형 혜택 배너(제목 좌 + 제품 우). 롯데월드와 동일 룩. (2026-09-28)
      campaignCode: 'BC-202609-006', title: 'AirPods Max3 사전 예약 하셨나요?',
      subtitle: null, purpose: '사전예약 클럽 멤버십 혜택 안내 (직접 만들기)',
      landingType: 'direct', landingUrl: 'https://tworld/airpods-max-preorder', pageType: 'current', bannerAlt: 'AirPods Max3 사전 예약 · 사전예약 클럽 멤버십 혜택',
      typeDetails: S3.map((detail) => ({ type: '리스트형', detail, useYn: true, imageUrl: '', bgColor: '#EDEFF6', bgColor2: '#DDE3F0', bgType: 'solid', title: 'AirPods Max3\n사전 예약 하셨나요?', subtitle: '사전예약 클럽 멤버십 혜택', titleColor: '#1E293B', subColor: '#64748B', align: 'left', imagePos: 'right', imgSize: 'lg', rightImageUrl: '/assets/ds/product-airpodsmax.png' })),
    },
    {
      // iPhone 20 사전예약 시 에어팟 프로 증정 — 콤포즈형 혜택 배너(제목 좌 + 제품 우). (2026-09-28)
      campaignCode: 'BC-202609-007', title: 'iPhone 20 사전 예약 시 에어팟 프로 증정',
      subtitle: null, purpose: '사전예약 클럽 멤버십 혜택 안내 (직접 만들기)',
      landingType: 'direct', landingUrl: 'https://tworld/iphone20-preorder', pageType: 'current', bannerAlt: 'iPhone 20 사전 예약 시 에어팟 프로 증정 · 사전예약 클럽 멤버십 혜택',
      typeDetails: S3.map((detail) => ({ type: '리스트형', detail, useYn: true, imageUrl: '', bgColor: '#EDEFF6', bgColor2: '#DDE3F0', bgType: 'solid', title: 'iPhone 20 사전 예약 시\n에어팟 프로 증정', subtitle: '사전예약 클럽 멤버십 혜택', titleColor: '#1E293B', subColor: '#64748B', align: 'left', imagePos: 'right', imgSize: 'lg', rightImageUrl: '/assets/ds/product-airpodspro.png' })),
    },
    {
      // Marshall Stockwell 블루투스 스피커 — 콤포즈형 혜택 배너(제목 좌 + 제품 우). (2026-09-28)
      campaignCode: 'BC-202609-008', title: 'Marshall Stockwell 블루투스 스피커',
      subtitle: null, purpose: '사전예약 클럽 멤버십 혜택 안내 (직접 만들기)',
      landingType: 'direct', landingUrl: 'https://tworld/marshall-stockwell', pageType: 'current', bannerAlt: 'Marshall Stockwell 블루투스 스피커 · 사전예약 클럽 멤버십 혜택',
      typeDetails: S3.map((detail) => ({ type: '리스트형', detail, useYn: true, imageUrl: '', bgColor: '#EDEFF6', bgColor2: '#DDE3F0', bgType: 'solid', title: 'Marshall Stockwell\n블루투스 스피커', subtitle: '사전예약 클럽 멤버십 혜택', titleColor: '#1E293B', subColor: '#64748B', align: 'left', imagePos: 'right', imgSize: 'lg', rightImageUrl: '/assets/ds/product-marshall.png' })),
    },
  ];

  let apId = 1;
  for (const [idx, c] of campaigns.entries()) {
    // 첫 캠페인은 '수정 후 재승인' 이력(구조화된 변경사항)과 반려 이력을 추가 → 변경사항 보기 팝업(PG463) 시연용.
    //  changeNote 형식 "항목::수정전::수정후"(줄 단위)을 상세에서 수정항목/수정전/수정후 표로 파싱한다.
    const extraHistory = idx === 0 ? [
      { version: 4, approvalId: String(apId++).padStart(10, '0'), status: 'rejected', requester: OP, manager: MGR, requestedAt: now, processedAt: now, requestReason: '배너 이미지 교체', processReason: '이미지가 깨집니다', changeNote: '반려 · 이미지가 깨집니다' },
      { version: 5, approvalId: String(apId++).padStart(10, '0'), status: 'requested', requester: OP, manager: MGR, requestedAt: now, requestReason: '노출 기간 연장', changeNote: '종료일자::2026.07.28::2026.08.15\n노출여부::N::Y\n메인 타이틀::봄맞이 혜택::봄맞이 T 우주 혜택' },
      { version: 6, approvalId: String(apId++).padStart(10, '0'), status: 'approved', requester: OP, manager: MGR, requestedAt: now, processedAt: now, requestReason: '노출 기간 연장', changeNote: '종료일자::2026.07.28::2026.08.15\n노출여부::N::Y\n메인 타이틀::봄맞이 혜택::봄맞이 T 우주 혜택' },
    ] : [];
    await prisma.bannerCampaign.create({
      data: {
        campaignCode: c.campaignCode, title: c.title, subtitle: c.subtitle, purpose: c.purpose, platform: 'APP',
        landingType: c.landingType, landingUrl: c.landingUrl, pageType: c.pageType, bannerAlt: c.bannerAlt,
        typeDetails: JSON.stringify(c.typeDetails), exposeYn: true, publishStart: start, publishEnd: end,
        approvalStatus: 'approved', approvalRequester: OP, approvalManager: MGR, approvalRequestedAt: now, approvalProcessedAt: now,
        createdBy: OP, updatedBy: OP,
        history: {
          create: [
            { version: 1, status: 'draft', requester: OP, changeNote: '신규 등록 · 작성중' },
            { version: 2, approvalId: String(apId++).padStart(10, '0'), status: 'requested', requester: OP, manager: MGR, requestedAt: now, requestReason: '배너 캠페인 신규 등록', changeNote: '승인요청' },
            { version: 3, approvalId: String(apId++).padStart(10, '0'), status: 'approved', requester: OP, manager: MGR, requestedAt: now, processedAt: now, requestReason: '배너 캠페인 신규 등록', changeNote: '승인완료' },
            ...extraHistory,
          ],
        },
      },
    });
  }
  console.log(`✅ 배너 캠페인 시드 완료 (${campaigns.length}건 · 승인완료)`);
}

// 데모: 시드로 만든 배너형 코너의 컴포넌트를 해당 배너 캠페인에 연결(sourceCampaignId).
// → 배너 캠페인 관리 '노출 위치'에 어느 전시화면(컨테이너>템플릿>코너)에 편성됐는지 표시된다. (실서비스는 빌더 '배너 불러오기' 시 자동 연결)
async function linkBannerCampaignUsage() {
  // compName → { code: 캠페인, size: 이 위치에서 쓰는 유형상세(규격) }. 코너 layoutDetail로 저장 → 노출 위치 ↔ 유형상세 맵핑.
  const MAP: Record<string, { code: string; size: string }> = {
    '가족 나들이 혜택 배너': { code: 'BC-202609-004', size: '빅배너 (672×460)' }, // 롯데월드 제휴 혜택
    '에어팟 사전예약 배너': { code: 'BC-202609-006', size: '빅배너 (672×460)' }, // AirPods Max3
  };
  let linked = 0;
  for (const [compName, { code, size }] of Object.entries(MAP)) {
    const bc = await prisma.bannerCampaign.findUnique({ where: { campaignCode: code } });
    if (!bc) continue;
    const comps = await prisma.component.findMany({ where: { name: compName, componentType: '배너형' }, select: { id: true } });
    for (const c of comps) {
      await prisma.component.update({ where: { id: c.id }, data: { sourceCampaignId: bc.id, sourceSyncedAt: bc.updatedAt } });
      const ccs = await prisma.cornerComponent.findMany({ where: { componentId: c.id }, select: { cornerId: true } });
      for (const cc of ccs) await prisma.corner.update({ where: { id: cc.cornerId }, data: { layoutDetail: size } });
      linked += 1;
    }
  }
  console.log(`✅ 배너 노출 위치 연결 완료 (${linked}개 컴포넌트 ↔ 캠페인, 규격 맵핑)`);
}

// 옛 코너 데이터 정리(2026-12-14 사용자: 옛 코너 유형은 다 지우고 지금 것만) — 시드 마지막에 실행.
//  ① 어느 템플릿에도 안 쓰이는 옛 코너(typeLabel 없음·현행 인스턴스 이름 아님)와 그 코너만 쓰던 컴포넌트·아톰·배너 삭제
//  ② 옛 코너 유형(CY) 삭제. 빌더 '코너 추가'가 읽는 4종(홈형·배너 단수·배너 복수·업무 진입형 카테고리 탭)만 유지하고,
//     남은 코너의 출처(sourceCornerTypeId)는 배너=유지한 배너 유형으로, 나머지는 비운다(출처는 기록용이라 화면 영향 없음).
async function pruneLegacyCornerData() {
  const corners = await prisma.corner.findMany({ select: { id: true, name: true, typeLabel: true, bannerId: true, _count: { select: { templateCorners: true } } } });
  const isCurrentName = (n: string) => /^(배너형|업무 진입형|홈형) · /.test(n);
  const del = corners.filter((c) => c._count.templateCorners === 0 && !c.typeLabel && !isCurrentName(c.name)).map((c) => c.id);
  const delSet = new Set(del);
  const ccs = await prisma.cornerComponent.findMany({ select: { cornerId: true, componentId: true } });
  const keepComp = new Set(ccs.filter((x) => !delSet.has(x.cornerId)).map((x) => x.componentId));
  const delComp = [...new Set(ccs.filter((x) => delSet.has(x.cornerId)).map((x) => x.componentId))].filter((id) => !keepComp.has(id));
  const cas = await prisma.componentAtom.findMany({ select: { componentId: true, atomId: true } });
  const delCompSet = new Set(delComp);
  const keepAtom = new Set(cas.filter((x) => !delCompSet.has(x.componentId)).map((x) => x.atomId));
  const delAtom = [...new Set(cas.filter((x) => delCompSet.has(x.componentId)).map((x) => x.atomId))].filter((id) => !keepAtom.has(id));
  const keepBanner = new Set(corners.filter((c) => !delSet.has(c.id) && c.bannerId).map((c) => c.bannerId));
  const delBanner = [...new Set(corners.filter((c) => delSet.has(c.id) && c.bannerId).map((c) => c.bannerId as string))].filter((id) => !keepBanner.has(id));
  await prisma.corner.deleteMany({ where: { id: { in: del } } });
  await prisma.component.deleteMany({ where: { id: { in: delComp } } });
  await prisma.atom.deleteMany({ where: { id: { in: delAtom } } });
  await prisma.banner.deleteMany({ where: { id: { in: delBanner } } });

  const types = await prisma.cornerType.findMany({ where: { typeId: { startsWith: 'CY' } }, orderBy: { typeId: 'asc' } });
  const pick = (f: (x: (typeof types)[number]) => boolean) => types.find(f)?.id;
  const keepHome = pick((x) => x.baseCategory === '홈형');
  const keepSingle = pick((x) => x.baseCategory === '배너형' && !/스와이프/.test(x.typeDetail ?? ''));
  const keepSwipe = pick((x) => x.baseCategory === '배너형' && /스와이프/.test(x.typeDetail ?? ''));
  const keepTab = pick((x) => x.baseCategory === '업무 진입형' && /카테고리|탭/.test(x.typeDetail ?? ''));
  const keep = new Set([keepHome, keepSingle, keepSwipe, keepTab].filter(Boolean) as string[]);
  const old = types.filter((x) => !keep.has(x.id)).map((x) => x.id);
  if (keepSingle) await prisma.corner.updateMany({ where: { cornerType: '배너형', NOT: { layoutDetail: { contains: '스와이프' } }, sourceCornerTypeId: { in: old } }, data: { sourceCornerTypeId: keepSingle } });
  if (keepSwipe) await prisma.corner.updateMany({ where: { cornerType: '배너형', sourceCornerTypeId: { in: old } }, data: { sourceCornerTypeId: keepSwipe } });
  await prisma.corner.updateMany({ where: { sourceCornerTypeId: { in: old } }, data: { sourceCornerTypeId: null } });
  await prisma.cornerType.deleteMany({ where: { id: { in: old } } });
  console.log(`✅ 옛 코너 데이터 정리 — 코너 ${del.length} · 컴포넌트 ${delComp.length} · 코너 유형 ${old.length}개 삭제`);
}

main()
  .then(() => patchVariantDemo())
  .then(() => seedBannerCampaigns())
  .then(() => linkBannerCampaignUsage())
  .then(() => import('./seed-roaming').then((m) => m.seedRoaming()))
  .then(() => pruneBenefitTemplates())
  .then(() => pruneLegacyCornerData())
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
