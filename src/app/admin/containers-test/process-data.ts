// 전시화면 관리 (테스트) — order3-create(주문 프로세스 등록) 레이아웃용 데이터 로더.
//  혜택 홈 등 실제 Container + Template + 배치 코너를 가져와 ProcessBuilder 에 주입(2026-10-20).
import { prisma } from '@/lib/prisma';
import { cornerToPreviewCorner, PLACED_CORNER_INCLUDE } from '../corner-types/preview-corner';

// 신규 '껍데기(스캐폴드)' 아톰의 플레이스홀더 내용 — 이게 전부면 아직 안 채워진 코너로 본다(buildComp 기본값과 1:1).
// 스캐폴드(껍데기) 플레이스홀더 텍스트 패턴 — buildComp 기본값. 이게 전부면 '아직 안 채워진 신규 코너'.
const SCAFFOLD_TEXT_RE = /^(전체|카테고리\s*\d*|브랜드\s*\d*|상품\s*\d+|상품명|혜택\s*\d+( 문구를 입력하세요)?|배너 타이틀|배너 설명 문구|자세히 보기|라벨|주요 값|메뉴\s*\d*|대표 아이템\s*\d*|CornerTitle|ItemTitle|SubTitle|SubText|ButtonText|Caption\d*|Chip\d+|Title)$/;
// 코너가 '실제 내용'으로 채워졌는지 판정(2026-11-05 사용자 요청: 신규 상품형 가로형이 옛날 껍데기로 뜨던 문제).
//  판정은 '진짜 콘텐츠 신호'만 — ① 실제 에셋 이미지(/·http) ② TEXT/BENEFIT_TEXT의 비(非)플레이스홀더 실제 문구.
//  배지(NEW 등)·INFO·PRICE·기본 스펙 문구(용량·약정 등)는 껍데기에도 있으므로 '채움' 신호로 보지 않는다.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cornerIsFilled(c: any): boolean {
  for (const cc of c.cornerComponents ?? []) {
    for (const ca of cc.component?.componentAtoms ?? []) {
      const a = ca.atom;
      if (!a) continue;
      if (typeof a.imageUrl === 'string' && (a.imageUrl.startsWith('/') || a.imageUrl.startsWith('http'))) return true;
      if (a.atomType === 'TEXT' || a.atomType === 'BENEFIT_TEXT') {
        const t = (a.content ?? '').trim();
        if (t && !SCAFFOLD_TEXT_RE.test(t)) return true;
      }
    }
  }
  return false;
}
import { normalizeRecSource, isCvmSource, effectiveFallback, deriveZone, defaultComposition, componentTypesForCorner, type Zone } from '@/lib/display-taxonomy';
import { benefitTypes, benefitMap, sbPreviewSrc, canPersonalize, operModeOf } from '@/lib/benefit-corner-types';
import { compositionToPreviewCorner } from '@/components/preview/composition-preview';
import { getProductOptions, benefitCatalogByMid } from '../corner-types/built-options';
import type { PreviewCorner } from '@/components/preview/blocks';
import type { ProductOption } from '../corner-types/corner-type-manager';

// 코너 불러오기 '껍데기 가이드' — 코너 = 껍데기(규격)라 콘텐츠 없이 placeholder 슬롯으로만 미리보기.
//  불러오면 코너 유형(레이아웃·노출 타입)만 들어오고 내용은 빌더 '②수급'에서 채운다(2026-10-28 사용자 요청).
//  ★ 코너 유형 관리의 '코너 미리보기'(cornerRowPreview)와 똑같이 맞춘다(2026-11-05 사용자 요청) —
//     라벨=CornerTitle/ButtonText, 배지 제외, noTitle(탭·칩·프로필·상태 등) 처리까지 동일.
//     process-data는 서버 모듈이라 client의 cornerRowPreview를 직접 import하지 않고 동일 로직을 복제한다.
function guideCornerPreview(base: string, detail: string | null, component: string | null): PreviewCorner {
  const dStr = detail ?? '';
  const noTitle =
    base === '배너형' ||
    base === '바코드형' ||
    /탭|칩/.test(dStr) ||
    ['아이콘', '이미지형', '팝업', '띠', '텍스트배너', '프로필', '바코드', '상태'].some((k) => dStr.includes(k));
  const comp = component || componentTypesForCorner(base)[0] || null; // 없으면 유형 기본 컴포넌트로 레이아웃 가이드가 뜨게
  const c = compositionToPreviewCorner({
    base,
    detail,
    composition: defaultComposition(comp, detail, { badge: false }), // 배지 없음(어느 유형에도 배지 컬럼 없음)
    mainTitle: noTitle ? null : 'CornerTitle',
    // 바코드형은 noTitle 그룹이지만 '랜딩 링크 버튼'(사용 여부 기본 Y)이 있어 서브 CTA(subTitle)를 기본 노출해야 한다
    //  (2026-12-04 사용자: 바코드형 랜딩 링크 버튼이 좌측 미리보기에 안 뜨던 문제 — 껍데기 preview부터 subTitle을 채운다).
    subTitle: (noTitle && base !== '바코드형') ? null : 'ButtonText',
    placeholder: true,
    emptyImages: true,
  });
  return { ...c, showImage: true, showPrice: true, showBadge: false, showDesc: true, moreButtonUse: noTitle ? false : true, moreButtonLabel: 'CTA' };
}

export type PCorner = {
  id: string; templateCornerId: string; name: string; cornerType: string; layout: string | null; layoutDetail: string | null; maxItems: number | null; preview: PreviewCorner;
  /** 껍데기(깡통) 여부 — 원장 콘텐츠 없음 + 빌더 저장분 없음. 혜택 리스트/캐러셀 ③ 빈 상태 시작 기준(2026-12-04) */
  isShell: boolean;
  /** 코너 유형 관리 15종 매핑 이름(제휴사형 · 리스트형 등) — 코너 구성 리스트 표시(2026-11-30). 없으면 cornerType 대분류로 폴백 */
  typeLabel: string | null;
  /** SB Figma 프리뷰 이미지(혜택형 코너) — 있으면 디바이스 미리보기를 이 이미지로 렌더(2026-11-25) */
  sbImage: string | null;
  /** 개인화 영역 등록 가능 여부(운영여부에 '개인화' 포함) — 수동 전용(이용지원형)이면 false(2026-11-25) */
  canPersonal: boolean;
  /** 수급 방식(정규화) · CVM 연동 여부 · CVM 비었을 때 폴백 — 폴백 UI용(2026-10-20) */
  recSource: string | null; isCvm: boolean; fallback: '미노출' | '운영자 편성으로 대체';
  /** 코너 노출 토글로 숨긴 상태(TemplateCorner.visible=false) — 새로고침해도 유지(2026-12-09) */
  hidden?: boolean;
  /** 전시 존(Fixed/Dynamic/Semi) — 코너 리스트 밴드용(2026-10-21) */
  zone: Zone;
};
/** 코너 불러오기 모달용 — 코너 유형 관리의 선택 가능한 코너(+미리보기)
 *  subType = 혜택형 중분류(제휴사형·미션형…), 모달 탭/그룹 구분용. sbPreview = SB Figma 프리뷰 이미지(있으면 모달 미리보기로). */
export type LibCorner = { id: string; name: string; cornerType: string; subType: string | null; layout: string | null; layoutDetail: string | null; maxItems: number | null; preview: PreviewCorner; bannerCount: number; sbPreview: string | null; operMode: string; canPersonal: boolean };
export type PTemplate = {
  id: string; name: string; conditionGroup: string | null; isDefault: boolean; status: string; corners: PCorner[];
  /** 템플릿 기본 정보 필드 */
  memo: string | null; displayOn: boolean; startAt: string | null; endAt: string | null; startAtOnApproval: boolean;
  /** 개인화 영역(1-1~1-3) 슬롯 등록 JSON — Template.personalSlots (2026-11-23) */
  personalSlots: string | null;
};
export type ProcessData = {
  containerId: string; containerName: string; containerType: string; platform: string;
  status: string; description: string | null; previewUrl: string | null; activeTemplateId: string;
  templates: PTemplate[]; libCorners: LibCorner[];
  /** 코너 '채우기 → 불러오기' 카탈로그 — 유형별. 상품형=상품 9분류, 혜택·오퍼형=혜택 분류. 2026-10-28 사용자 요청 */
  catalogByType: Record<string, ProductOption[]>;
};

const TYPE_LABELS: Record<string, string> = { MAIN: '메인화면', MENU: '메뉴', CURATION: '기획전', BENEFIT: '혜택 영역' };

export async function loadProcessData(containerId: string, activeTemplateId?: string): Promise<ProcessData | null> {
  const container = await prisma.container.findUnique({
    where: { id: containerId },
    include: {
      templates: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        include: {
          templateCorners: {
            orderBy: { order: 'asc' },
            include: { corner: { include: PLACED_CORNER_INCLUDE } },
          },
        },
      },
    },
  });
  if (!container) return null;

  const templates: PTemplate[] = container.templates.map((t) => ({
    id: t.id,
    name: t.name,
    conditionGroup: t.conditionGroup,
    isDefault: t.isDefault,
    status: t.status,
    memo: t.memo ?? null,
    displayOn: t.displayOn ?? true,
    startAt: t.startAt ? t.startAt.toISOString() : null,
    endAt: t.endAt ? t.endAt.toISOString() : null,
    startAtOnApproval: t.startAtOnApproval ?? false,
    personalSlots: t.personalSlots ?? null,
    corners: t.templateCorners.map((tc) => ({
      id: tc.corner.id,
      templateCornerId: tc.id,
      name: tc.corner.name,
      typeLabel: (tc.corner as { typeLabel?: string | null }).typeLabel ?? null,
      cornerType: tc.corner.cornerType,
      layout: tc.corner.cornerLayout,
      layoutDetail: tc.corner.layoutDetail,
      maxItems: tc.corner.maxItems,
      // 채워진 코너는 저장 콘텐츠 그대로, 신규 껍데기(스캐폴드)는 코너 유형 관리와 동일한 가이드로 렌더(2026-11-05 사용자 요청: 기존 채워진 건 그대로, 신규 등록만 코너 유형 관리처럼).
      //  Corner에는 componentType 컬럼이 없으므로 스캐폴드 컴포넌트(선택형 칩 제외)의 유형을 가이드 조합에 넘겨 코너 유형 관리와 일치시킨다.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      //  CTA(더보기 버튼)는 빌더에선 '우선 다 꺼둔 상태'로 보여준다(2026-11-05 사용자 요청. 코너 유형 관리는 ON 유지). 켜면 빌더에서 토글.
      preview: (() => {
        const derived: PreviewCorner = { ...(cornerIsFilled(tc.corner)
          ? cornerToPreviewCorner(tc.corner)
          : guideCornerPreview(tc.corner.cornerType, tc.corner.layoutDetail ?? tc.corner.cornerLayout,
              ((tc.corner.cornerComponents ?? []).find((cc: any) => cc.component?.componentType !== '선택형')?.component?.componentType)
              ?? (tc.corner.cornerComponents ?? [])[0]?.component?.componentType ?? null)), moreButtonUse: false };
        // 빌더에서 저장한 콘텐츠(preview)가 있으면 파생 preview 위에 덮어쓴다 — 불러온 컴포넌트·코너 타이틀 등이 페이지를 이동해도 유지(2026-12-04 사용자).
        const cj = (tc as { contentJson?: string | null }).contentJson;
        if (cj) { try { const sp = JSON.parse(cj)?.preview; if (sp && typeof sp === 'object') return { ...derived, ...sp } as PreviewCorner; } catch { /* 깨진 JSON이면 무시하고 파생 preview 사용 */ } }
        return derived;
      })(),
      // 껍데기(shell) 여부 — 코너 원장에 실제 콘텐츠가 없고(스캐폴드) 빌더 저장분(contentJson)도 없으면 '깡통'. 빌더에서 혜택 리스트/캐러셀의 ③ 컴포넌트를 빈 상태로 시작하는 기준(2026-12-04 사용자: 모든 리스트·캐러셀 타입 깡통 시작). 실제 콘텐츠 코너(cornerIsFilled)·불러와 저장한 코너(contentJson)는 shell 아님 → 그대로 노출.
      //  contentJson에 preview가 없고 수급·폴백만 저장된 경우는 여전히 껍데기(2026-12-09: 설정만 바꿔도 shell이 풀리지 않게).
      isShell: !cornerIsFilled(tc.corner) && !(() => { try { const v = JSON.parse((tc as { contentJson?: string | null }).contentJson ?? 'null'); return !!(v && typeof v.preview === 'object' && v.preview); } catch { return false; } })(),
      // SB 프리뷰 이미지 — createBenefitCornerInstance가 sampleImageUrl에 저장한 /assets/sb-preview/* 경로만.
      sbImage: (typeof tc.corner.sampleImageUrl === 'string' && tc.corner.sampleImageUrl.startsWith('/assets/sb-preview/')) ? tc.corner.sampleImageUrl : null,
      // 개인화 영역 가능 여부 — 이용지원형(support*) = 수동 전용이라 false. 그 외는 가능(2026-11-25 운영여부 규칙).
      canPersonal: !(typeof tc.corner.sampleImageUrl === 'string' && /\/support(-carousel)?\.png/.test(tc.corner.sampleImageUrl)),
      // 빌더에서 고른 수급 방식(contentJson.recSource)이 있으면 코너 원장값보다 우선 — 새로고침해도 '운영자 편성 + 추천' 유지(2026-12-09 사용자).
      ...(() => {
        let saved: string | null = null;
        try {
          const cj = JSON.parse((tc as { contentJson?: string | null }).contentJson ?? 'null');
          if (typeof cj?.recSource === 'string' && cj.recSource) saved = cj.recSource;
          // 수급 저장 전(구 저장분)이라도 '추천 자리' 행이 있으면 운영자 편성 + 추천으로 본다.
          else if (Array.isArray(cj?.preview?.components) && cj.preview.components.some((x: { rec?: boolean }) => x?.rec)) saved = 'CVM 데이터 연동';
        } catch { /* 무시 */ }
        const src = saved ?? tc.corner.recSource;
        return { recSource: src ? normalizeRecSource(src) : null, isCvm: isCvmSource(src) };
      })(),
      // 빌더에서 고른 폴백(contentJson.fallback)이 있으면 우선 — 새로고침해도 유지(2026-12-09).
      fallback: (() => { try { const f = JSON.parse((tc as { contentJson?: string | null }).contentJson ?? 'null')?.fallback; if (f === '미노출' || f === '운영자 편성으로 대체') return f; } catch { /* 무시 */ } return effectiveFallback(tc.corner.cornerType, tc.corner.cvmFallback); })(),
      hidden: (tc as { visible?: boolean }).visible === false,
      zone: (tc.zone as Zone) ?? deriveZone(tc.corner.cornerType, tc.corner.recSource),
    })),
  }));

  const active = (activeTemplateId && templates.some((t) => t.id === activeTemplateId))
    ? activeTemplateId
    : (templates.find((t) => t.isDefault)?.id ?? templates[0]?.id ?? '');

  // 코너 불러오기 모달 = SB DSP_03 '등록한 혜택형 9종' + 배너형 2종만(2026-11-24 사용자 요청: "혜택형 9개·배너형 2개만 남기고 다 지워줘").
  //  ① 혜택형 9종 = benefitTypes() 카탈로그(preset-shape-groups SSOT). cornerType=혜택·오퍼형(기존 채우기 로직 유지)·subType=중분류(모달 탭)·sbPreview=Figma 이미지.
  const benefitLib: LibCorner[] = benefitTypes().map((t) => {
    const m = benefitMap(t.mid, t.layout);
    return {
      id: `benefit-${t.typeId}`,
      name: `${t.mid} · ${t.layout}`,
      cornerType: m.base,              // '혜택·오퍼형' — 빌더 채우기/미리보기 로직과 호환
      subType: t.mid,                  // 제휴사형·이벤트형·미션형… (모달 탭·칩)
      layout: t.layout,                // 카탈로그 레이아웃명(리스트형·출석체크형·룰렛형·캐러셀형) — 모달 접기/표시 기준
      layoutDetail: m.detail,
      maxItems: m.items ?? null,
      preview: guideCornerPreview(m.base, m.detail, m.comp),
      bannerCount: m.detail.includes('배너') ? 1 : 0,
      sbPreview: sbPreviewSrc(t.mid, t.layout), // SB Figma 프리뷰(모달 미리보기)
      operMode: operModeOf(t.mid, t.layout),   // 운영여부(개인화/수동)
      canPersonal: canPersonalize(t.mid, t.layout), // 개인화 영역 등록 가능 여부
    };
  });
  //  ② 배너형 2종 = DB 배너형 코너 유형(모달에서 단일형/스와이프형으로 접힘).
  const bannerTypes = await prisma.cornerType.findMany({
    where: { active: true, baseCategory: '배너형' },
    orderBy: [{ typeId: 'asc' }],
    take: 50,
  });
  const bannerLib: LibCorner[] = bannerTypes.map((ct) => ({
    id: ct.id,
    name: ct.name,
    cornerType: ct.baseCategory, // '배너형'
    subType: null,
    layout: ct.layout,
    layoutDetail: ct.typeDetail,
    maxItems: ct.defaultMaxItems,
    preview: guideCornerPreview(ct.baseCategory, ct.typeDetail, ct.componentType),
    bannerCount: /스와이프/.test(ct.typeDetail ?? '') ? 2 : 0,
    sbPreview: null,
    operMode: '개인화/수동',  // 배너형 = 개인화/수동 둘 다(2026-11-26 사용자 요청: CVM 타겟 배너도 가능)
    canPersonal: true,
  }));
  //  ③ 탭형(업무 진입형 = 상단 퀵메뉴·카테고리) — 고정(픽스) 영역에 등록. 2026-11-25 사용자 요청: 탭형·배너형 다시 코너 유형에.
  const tabTypes = await prisma.cornerType.findMany({
    where: { active: true, baseCategory: '업무 진입형' },
    orderBy: [{ typeId: 'asc' }],
    take: 50,
  });
  // 업무진입형 > 탭형만(카테고리/칩형 = 상단 퀵메뉴 탭). 레이아웃명은 '탭형'으로 표기(2026-11-25 사용자 요청).
  const tabLib: LibCorner[] = tabTypes
    .filter((ct) => /카테고리|칩|탭/.test(`${ct.typeDetail ?? ''}${ct.layout ?? ''}`))
    .map((ct) => ({
      id: ct.id,
      name: ct.name,
      cornerType: ct.baseCategory, // '업무 진입형'
      subType: null,
      layout: '탭형',
      layoutDetail: '탭형',
      maxItems: ct.defaultMaxItems,
      preview: guideCornerPreview(ct.baseCategory, ct.typeDetail, ct.componentType),
      bannerCount: 0,
      sbPreview: null,
      operMode: '개인화/수동',  // 퀵메뉴형 = 개인화/수동 둘 다(2026-11-26 사용자 요청)
      canPersonal: true,
    }));
  // ④ 홈형(메인 홈 추천카드, CN-DSP-0100) — 코너 추가 목록에도 노출(2026-11-30 사용자 요청). ① 타이틀 + 추천 카드 ② 추천 카드(무타이틀). DB 유형 아님(어드민 정의)이라 하드코딩.
  const homeLib: LibCorner[] = [
    { id: 'home-title-card', name: '홈형 · 타이틀 + 추천 카드', cornerType: '홈형', subType: null, layout: '타이틀 + 추천 카드', layoutDetail: '타이틀 + 추천 카드', maxItems: null,
      preview: guideCornerPreview('홈형', '타이틀 + 추천 카드', null), bannerCount: 0, sbPreview: null, operMode: '개인화/수동', canPersonal: true },
    { id: 'home-card', name: '홈형 · 추천 카드', cornerType: '홈형', subType: null, layout: '추천 카드', layoutDetail: '추천 카드', maxItems: null,
      preview: guideCornerPreview('홈형', '추천 카드', null), bannerCount: 0, sbPreview: null, operMode: '개인화/수동', canPersonal: true },
  ];
  const libCorners: LibCorner[] = [...benefitLib, ...bannerLib, ...tabLib, ...homeLib];

  return {
    containerId: container.id,
    containerName: container.name,
    containerType: container.kind ?? TYPE_LABELS[container.containerType ?? ''] ?? '메인화면',
    platform: container.platform ?? container.channel ?? '모바일',
    status: container.status,
    description: container.metaDescription,
    previewUrl: container.previewUrl,
    activeTemplateId: active,
    templates,
    libCorners,
    catalogByType: {
      '상품형': await getProductOptions('상품형'),
      '혜택·오퍼형': await getProductOptions('혜택·오퍼형'),
      '혜택형': await getProductOptions('혜택형'),
      '업무 진입형': await getProductOptions('업무 진입형'),
      '상태 안내형': await getProductOptions('상태 안내형'), // 업무 진입형 상태 안내형 전용 상태 카드(2026-11-05)
      '프로필형': await getProductOptions('프로필형'), // 업무 진입형 프로필형 = 고객정보 한번에 가져오기(2026-11-05)
      '콘텐츠 안내형': await getProductOptions('콘텐츠 안내형'),
      '배너형': await getProductOptions('배너형'), // 배너 가져오기(배너 캠페인 관리) 카탈로그 — 누락돼 가져오기 안 되던 문제 수정(2026-11-05)
      // 혜택형 중분류별 구좌(2026-11-25 사용자 요청: 불러오기 시 코너의 중분류 구좌만). 빌더에서 '혜택형·<중분류>' 키로 조회.
      '혜택형·제휴사형': benefitCatalogByMid('제휴사형'),
      '혜택형·이벤트형': benefitCatalogByMid('이벤트형'),
      '혜택형·미션형': benefitCatalogByMid('미션형'),
      '혜택형·혜택프로그램형': benefitCatalogByMid('혜택프로그램형'),
      '혜택형·이용지원형': benefitCatalogByMid('이용지원형'),
    },
  };
}

/** 템플릿 id 로 소속 Container 를 찾아 데이터 로드 (트리 템플릿 링크용) */
export async function loadProcessDataByTemplate(templateId: string): Promise<ProcessData | null> {
  const t = await prisma.template.findUnique({ where: { id: templateId }, select: { containerId: true } });
  if (!t) return null;
  return loadProcessData(t.containerId, templateId);
}
