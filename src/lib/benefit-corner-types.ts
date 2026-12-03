// 혜택형 코너 유형(11종) 공용 정의 — 코너 유형 관리 메인 리스트와 상세가 같은 ID·순서를 쓰도록 SSOT로 둔다(2026-11-23).
//  SSOT = preset-shape-groups.ts. 라벨 `혜택형 > <중분류> > <레이아웃>` → 혜택형(top) 하위 중분류·레이아웃 유형.
import { PRESET_SHAPE_GROUPS } from './preset-shape-groups';

export type BenefitType = {
  typeId: string;      // 표시용 코너 유형 ID (CYH001…)
  top: '혜택형';
  mid: string;         // 중분류 (제휴사형·미션형…)
  layout: string;      // 배열·레이아웃
  name: string;        // "중분류 · 레이아웃"
  source: string;      // 바라보는 원장
  presetKey: string;   // 상세 경로 key = PresetShapeGroup.key
  presetIds: string[]; // 등록된 프리셋
  unused?: boolean;    // 안씀(미사용) — Figma 최종본에 없으나 보존(바코드형 등)
};

export function benefitTypes(): BenefitType[] {
  const out: BenefitType[] = [];
  let n = 0;
  for (const g of PRESET_SHAPE_GROUPS) {
    const parts = g.label.split('>').map((s) => s.trim());
    if (parts[0] !== '혜택형' || parts.length < 3) continue;
    n += 1;
    const mid = parts[1];
    const layout = parts[parts.length - 1];
    out.push({
      typeId: `CYH${String(n).padStart(3, '0')}`,
      top: '혜택형',
      mid,
      layout,
      name: `${mid} · ${layout}`,
      source: g.source,
      presetKey: g.key,
      presetIds: g.presetIds,
      unused: g.unused ?? false,
    });
  }
  return out;
}

export function benefitTypeByKey(key: string): BenefitType | undefined {
  return benefitTypes().find((t) => t.presetKey === key);
}

// ── 운영여부(개인화/수동) — 유형이 어느 영역에 들어갈 수 있나(2026-11-25 사용자 요청).
//  개인화 = 개인화 영역 + 운영 영역 둘 다 가능 / 수동 = 운영(운영자 지정) 영역만, 개인화 영역 불가.
//  이용지원형·바코드형 = 수동만. 추천형(홈) = 개인화. 그 외(출석체크·룰렛 포함) = 개인화/수동.
export type OperMode = '개인화/수동' | '개인화' | '수동';
export function operModeOf(mid: string, layout: string): OperMode {
  if (mid === '이용지원형') return '수동';
  // 바코드형 = 멤버십 바코드(시스템 카드, 값 런타임 발급) → 추천 대상 아님, 운영자 편성 고정(2026-11-26 회의).
  if (mid === '바코드형') return '수동';
  if (mid === '추천형') return '개인화';  // 메인형 추천형 — SB 코너 유형 관리(29226) CYM 운영 규칙 = 개인화
  // 출석체크·룰렛 = 상단 이미지·코너 타이틀·CTA를 운영자가 세팅 + 개인 참여 데이터(출석 게이지·돌림판)는 런타임 → 운영자 편성 + 추천(개인화/수동). '개인화 전용' 아님(2026-12-03 회의 DSP_04 재검토).
  return '개인화/수동';
}
// 개인화 영역에 들어갈 수 있는가(= 운영여부에 '개인화' 포함). 수동 전용이면 false.
export function canPersonalize(mid: string, layout: string): boolean {
  return operModeOf(mid, layout) !== '수동';
}

// 유형별 노출 규격(가이드) — SB 프리셋 정책 기준(2026-11-24). 2026-12-03 회의: 레이아웃만이 아니라
//  중분류별로 수급(누가 채우나)·아이템 성격이 달라 리스트형·캐러셀형을 중분류로 분기. 중간점(·) 없이 간결하게.
export function benefitGuide(mid: string, layout: string): string {
  // 바코드형(독립 중분류) — 제휴 브랜드 혜택 + 멤버십 바코드 묶음 카드(2026-11-26·12-03 회의).
  if (mid === '바코드형') return '제휴 브랜드 혜택과 멤버십 바코드를 묶어 노출하는 카드. 바코드 값은 회원 인증으로 런타임 발급(원타임).\n제휴 브랜드는 운영자 편성 전용(수동 운영). 회의에서는 제휴사와 바코드를 묶어 추천하는 카드로도 봐서 추천 가능성은 CVM 협의 대기.\n상단 이미지, 추천 맥락 헤더는 옵션, 바코드는 필수.';
  // 출석체크·룰렛 — 단일 구좌 특수 카드. 운영자가 하나를 찍지 않고 매핑 풀 전체를 넘겨 CVM이 고객별 택1 추천(2026-12-03).
  if (layout === '출석체크형')
    return '출석 누적 게이지(예: 출석 N일차, 출석 불규칙).\n운영자가 하나를 고르지 않고 매핑된 전체 풀을 넘겨 CVM이 고객별 추천.\n단일 구좌라 폴백 세팅 필수, 개인화 미대상이면 미노출 또는 운영 기본 카드 노출 중 택1.';
  if (layout === '룰렛형')
    return '룰렛 돌림판 + 당첨 보상.\n운영자가 룰렛 하나를 고르지 않고 매핑된 이벤트 전체 풀을 넘겨 CVM이 고객별 추천.\n단일 구좌라 폴백 세팅 필수, 개인화 미대상이면 미노출 또는 운영 기본 카드 노출 중 택1.';
  // 리스트형 — 중분류별 수급·아이템 성격 분기(2026-12-03).
  if (layout === '리스트형') {
    switch (mid) {
      case '제휴사형':
        return '세로 리스트로 제휴 브랜드 혜택을 노출. 아이템 기본 3개, 최대 4개 권장.\n수급은 운영자 편성 또는 CVM 추천(제휴 브랜드 풀에서 상위 N).\n상단 이미지, 카테고리 탭, 하단 CTA는 옵션.';
      case '이벤트형':
        return '세로 리스트로 진행 중 이벤트를 노출. 아이템 기본 3개, 최대 4개 권장.\n수급은 운영자 편성 또는 CVM 추천(프로모션 풀에서 상위 N).\n상단 이미지, 카테고리 탭, 하단 CTA는 옵션.';
      case '미션형':
        return '세로 리스트로 참여 가능한 미션을 노출, 아이템 우측에 참여 버튼.\n수급은 운영자 편성 또는 CVM 추천, 매핑된 미션 풀을 넘겨 고객별 상위 N 추천.\n상단 이미지, 카테고리 탭은 옵션, 하단 CTA는 코너 랜딩 링크와 택1.';
      case '혜택프로그램형':
        return '세로 리스트로 멤버십, 혜택 프로그램을 노출, 스와이프 인디케이터 포함. 아이템 1개 기준.\n수급은 운영자 편성 또는 CVM 추천(프로그램 풀에서 상위 N).\n상단 이미지, 카테고리 탭, 하단 CTA는 옵션.';
      case '이용지원형':
        return '세로 리스트로 앱 내 지원 기능(데이터 선물, 요금 분할납부, 일시정지 등) 진입 링크를 노출. 아이템 1개 기준.\n수급은 운영자 편성 전용(추천 없음, 수동 운영).\n카테고리 탭, 액션 버튼은 옵션, 상단 이미지 없음.';
    }
    return '세로 리스트. 상단 이미지, 카테고리 탭, 하단 CTA는 옵션.';
  }
  // 캐러셀형 — 혜택프로그램(상품 카드·가격) vs 이용지원(안내·가격 없음).
  if (layout === '캐러셀형') {
    if (mid === '이용지원형')
      return '가로 스크롤 카드로 앱 내 지원 기능 진입 링크를 노출, 가격 없음(안내).\n수급은 운영자 편성 전용(추천 없음, 수동 운영).\n카테고리 탭, 액션 버튼은 옵션, 상단 이미지 없음.';
    return '가로 스크롤 상품 카드로 멤버십, 혜택 프로그램을 노출(호텔, 공연 등 가격 표시). 아이템 3개에서 5개.\n수급은 운영자 편성 또는 CVM 추천.\n카테고리 탭, 카드 뱃지는 옵션, 배너 없음.';
  }
  // 바코드형 레이아웃 키(레거시) — mid 바코드형에서 위에서 처리됨. 방어적 기본값.
  if (layout === '바코드형') return '아이템 1개 + 멤버십 바코드(값은 런타임 발급). 상단 이미지, 추천 맥락 헤더는 옵션.';
  return '세로 리스트. 상단 이미지, 카테고리 탭, 하단 CTA는 옵션.';
}

// ── SB DSP_03 Figma 프레임 export 이미지 맵(2026-11-24) — `${mid} > ${layout}` → public/assets/sb-preview/<key>.png.
//  코너 유형 관리 미리보기 + 빌더 코너 불러오기 모달이 공용으로 쓴다(서버 모듈이라 여기에 둔다).
export const SB_PREVIEW: Record<string, string> = {
  '제휴사형 > 리스트형': '/assets/sb-preview/affiliate.png',       // node 27811
  '이벤트형 > 리스트형': '/assets/sb-preview/event.png',           // node 27920
  '미션형 > 리스트형': '/assets/sb-preview/mission.png',           // node 28036
  '미션형 > 출석체크형': '/assets/sb-preview/attendance.png',       // node 28693
  '이벤트형 > 룰렛형': '/assets/sb-preview/roulette.png',           // node 28813 (룰렛=이벤트형으로 이동 2026-12-03 회의)
  '혜택프로그램형 > 리스트형': '/assets/sb-preview/program.png',     // node 28274
  '혜택프로그램형 > 캐러셀형': '/assets/sb-preview/program-carousel.png', // node 28312
  '바코드형 > 리스트형': '/assets/sb-preview/program-barcode.png', // node 28912:21916 (바코드형=독립 중분류로 분리 2026-11-26)
  '이용지원형 > 리스트형': '/assets/sb-preview/support.png',         // node 28582
  '이용지원형 > 캐러셀형': '/assets/sb-preview/support-carousel.png',    // node 28620
};

export function sbPreviewSrc(mid: string, layout: string): string | null {
  return SB_PREVIEW[`${mid} > ${layout}`] ?? null;
}

// 혜택형(중분류 > 레이아웃) → 기존 코너 유형 관리의 baseCategory/typeDetail/componentType 매핑.
//  미리보기(cornerRowPreview+DevicePreview)·코너 속성(CornerFieldList)을 기존 렌더러로 그대로 그리기 위함(2026-11-23 사용자 요청).
export function benefitMap(mid: string, layout: string): { base: string; detail: string; comp: string; barcode?: boolean; items?: number; price?: boolean; render?: 'special'; itemButton?: boolean; carousel?: boolean } {
  switch (`${mid} > ${layout}`) {
    // 레이아웃 = 리스트형(세로 리스트, 인디케이터 있어도) / 캐러셀형(가로 스크롤) (2026-11-24 SB DSP_03 기준).
    //  detail은 기존 렌더러용 저장값('세로형'·'가로형'…). '상단 이미지형' 문자열은 noTitle 조건에 걸리므로 금지.
    // 제휴사형 리스트형: 배너·카테고리 옵션, 아이템 1, 혜택 문구(가격 없음).
    case '제휴사형 > 리스트형': return { base: '혜택·오퍼형', detail: '세로형(카테고리형)+배너', comp: '혜택형', items: 1, price: false };
    // 바코드형 리스트형(2026-11-26 독립 중분류): 제휴사 리스트 + 멤버십 바코드(값 런타임 발급).
    //  base=바코드형(표준 cornerType) → 코너 추가 후 빌더가 isBarcode로 인식해 바코드 UI(라벨·갱신주기) 렌더. 모달은 subType로 혜택형 하위 그룹 유지.
    case '바코드형 > 리스트형': return { base: '바코드형', detail: '세로형+배너', comp: '혜택형', barcode: true, items: 1, price: false };
    // 미션형 리스트형: 배너+카테고리 + 아이템 1 + 우측 버튼(Label).
    case '미션형 > 리스트형': return { base: '혜택·오퍼형', detail: '세로형(카테고리형)+배너', comp: '혜택형', items: 1, itemButton: true, price: false };
    // 미션형 출석체크형(통합)·이벤트형 룰렛형 — 기존 CornerBlock에 없는 레이아웃 → 전용 껍데기 목업(진행바·룰렛 위젯).
    case '미션형 > 출석체크형': return { base: '혜택·오퍼형', detail: '세로형', comp: '혜택형', render: 'special', price: false };
    case '이벤트형 > 룰렛형': return { base: '혜택·오퍼형', detail: '세로형', comp: '혜택형', render: 'special', price: false };
    // 이벤트형 리스트형: 배너 옵션 + 카테고리(0045), 가격 없음(혜택 문구).
    case '이벤트형 > 리스트형': return { base: '혜택·오퍼형', detail: '세로형(카테고리형)+배너', comp: '혜택형', price: false };
    // 혜택프로그램 리스트형: 세로 리스트(배너·카테고리 옵션) + 스와이프 인디케이터(구 세로형+캐러셀 통합).
    case '혜택프로그램형 > 리스트형': return { base: '혜택·오퍼형', detail: '세로형(카테고리형)+배너', comp: '혜택형', items: 1, price: false, carousel: true };
    // 혜택프로그램 캐러셀형: 가로 스크롤 상품 카드(호텔·공연 가격, 카테고리). 배너 없음(0035·0036).
    case '혜택프로그램형 > 캐러셀형': return { base: '혜택·오퍼형', detail: '가로형(카테고리형)', comp: '상품형' };
    // 혜택프로그램 바코드형(신규, 2026-11-25): 아이템 1 + 멤버십 바코드(값 런타임 발급).
    case '혜택프로그램형 > 바코드형': return { base: '혜택형', detail: '세로형+배너', comp: '혜택형', barcode: true, items: 1, price: false };
    // 이용지원형 리스트형: 배너 없음 — 카테고리만, 가격 없음(안내).
    case '이용지원형 > 리스트형': return { base: '혜택·오퍼형', detail: '세로형(카테고리형)', comp: '혜택형', items: 1, price: false };
    // 이용지원형 캐러셀형(신규): 가로 스크롤 카드, 카테고리, 가격 없음(안내).
    case '이용지원형 > 캐러셀형': return { base: '혜택·오퍼형', detail: '가로형(카테고리형)', comp: '혜택형', price: false };
    default: return { base: '혜택·오퍼형', detail: '세로형', comp: '혜택형' };
  }
}

// ── 풀셋(슬롯 구성) — 상세 '코너 미리보기'를 프리셋 더미 대신 '껍데기 1벌'로 보여주기 위한 슬롯 정의(2026-11-23 사용자 요청).
//  각 유형이 담는 구조 슬롯(배너·타이틀·버튼 텍스트·아이템·하단 CTA 등)을 라벨과 함께 한 벌만 노출한다.
export type SlotKind = 'banner' | 'title' | 'buttonText' | 'items' | 'reward' | 'cta' | 'barcode' | 'progress' | 'checks' | 'metrics' | 'carousel' | 'roulette';
export type Slot = { kind: SlotKind; label: string; note?: string };

export function fullsetSlots(mid: string, layout: string): Slot[] {
  const title: Slot = { kind: 'title', label: '타이틀', note: '+ 서브타이틀' };
  const buttonText: Slot = { kind: 'buttonText', label: '버튼 텍스트', note: '타이틀 옆 링크' };
  const cta: Slot = { kind: 'cta', label: '하단 CTA' };
  const banner: Slot = { kind: 'banner', label: '배너', note: '상단 이미지 · EPC 원장' };
  const itemSource = '운영자 편성 / CVM';

  switch (`${mid} > ${layout}`) {
    case '제휴사형 > 세로형':
      return [banner, title, buttonText, { kind: 'items', label: '제휴사 아이템', note: itemSource }, cta];
    case '바코드형 > 리스트형':
      return [title, buttonText, { kind: 'items', label: '제휴사 아이템', note: itemSource }, { kind: 'barcode', label: '멤버십 바코드', note: '런타임 발급' }];
    case '미션형 > 세로형':
      return [title, buttonText, { kind: 'items', label: '미션 아이템', note: itemSource }, cta];
    // 출석체크형(통합) — 누적 출석 게이지 + 마일스톤 보상.
    case '미션형 > 출석체크형':
      return [title, buttonText, { kind: 'progress', label: '출석 진행바(게이지)', note: '누적 출석(불규칙) + 보상 마일스톤' }, { kind: 'reward', label: '보상 아이템', note: '보상명 + 조건 + 받기 버튼' }];
    // 룰렛형(이벤트형) — 돌림판 + 당첨 보상.
    case '이벤트형 > 룰렛형':
      return [title, buttonText, { kind: 'roulette', label: '룰렛 돌림판', note: '당첨 결과 런타임 발급' }, { kind: 'reward', label: '당첨 보상', note: '보상명 + 조건 + 받기 버튼' }];
    case '이벤트형 > 세로형':
      return [title, buttonText, { kind: 'items', label: '이벤트 아이템', note: '어드민 프로모션' }];
    case '혜택프로그램형 > 세로형':
      return [banner, title, buttonText, { kind: 'items', label: '혜택 아이템', note: itemSource }, cta];
    case '혜택프로그램형 > 가로형':
      return [banner, title, buttonText, { kind: 'carousel', label: '혜택 아이템(가로)', note: itemSource }];
    case '혜택프로그램형 > 캐러셀형':
      return [title, buttonText, { kind: 'carousel', label: '혜택 아이템(캐러셀)', note: itemSource }];
    case '이용지원형 > 세로형':
      return [title, buttonText, { kind: 'items', label: '안내 항목', note: '앱 내 페이지 링크' }, cta];
    default:
      return [title, buttonText, { kind: 'items', label: '아이템', note: itemSource }, cta];
  }
}

// ── 코너 속성/컴포넌트 요소 — SB 코너 유형 상세(✅Release node 29527: 제휴사·이벤트·미션·출석체크) 전수 반영(2026-12-01).
//  value = 상세 표시 문구('필수' / '옵션 (기본 ON)' / '옵션 (기본 OFF)'). req = 필수 라벨(빨간 별표).
export type SpecRow = { label: string; value: string; req?: boolean };
// card/component = 표시 '행' 배열. 각 행은 셀 1~2개(SB가 상단 이미지·하단 CTA처럼 단독 행을 두기 때문).
export type CornerAttrSpec = { card: SpecRow[][]; component: SpecRow[][] };

const OPT_OFF = '옵션 (기본 OFF)';
const OPT_ON = '옵션 (기본 ON)';
const REQ_V = '필수';
// 추가 인포메이션 공통 값 — 수동 운영 전용(개인화 시 미노출). 전 코너 동일(2026-12-01 사용자).
const INFO_V = `${OPT_OFF}, 수동 운영일때만 노출 (개인화시 노출 안함)`;

// 평평한 셀 목록 → 2개씩 묶은 행(기본 자동 배치). 명시적 단독 행이 필요한 유형은 직접 행을 구성한다.
export function pack2(cells: SpecRow[]): SpecRow[][] {
  const out: SpecRow[][] = [];
  for (let i = 0; i < cells.length; i += 2) out.push(cells.slice(i, i + 2));
  return out;
}

// 코너 랜딩 링크 버튼 노출 중분류 — SB 상세는 제휴사·이벤트·미션·출석체크 모두 '옵션(기본 ON)'(2026-12-01 ✅Release).
//  바코드형도 랜딩 링크 버튼 노출(SB 30599-303970, 2026-12-02 사용자). → 전 중분류 공통.
export function hasLandingLink(_mid: string): boolean {
  return true;
}

// 카드 상단 '추천 헤더' — 유형·레이아웃마다 워딩이 다름(SB ✅Release 상세, 7종 대조).
//  추천 맥락 헤더: 이벤트형(리스트형) · 혜택프로그램형(리스트형).
//  추천 안내 문구: 제휴사형 · 출석체크형 · 혜택프로그램형(캐러셀형).
//  없음(null): 미션형(리스트형) · 룰렛형(이벤트형으로 이동했어도 헤더 없음 유지) · 이용지원.
export function contextHeaderLabel(mid: string, layout: string): string | null {
  if (mid === '이벤트형') return layout === '룰렛형' ? null : '추천 맥락 헤더';
  if (mid === '혜택프로그램형') return layout === '리스트형' ? '추천 맥락 헤더' : '추천 안내 문구';
  if (mid === '제휴사형') return '추천 안내 문구';
  if (layout === '출석체크형') return '추천 안내 문구';
  return null;
}

// 제휴사·이벤트·미션 리스트형 + 혜택프로그램 리스트/캐러셀 v2 공통 레이아웃.
//  hasHeader=false(미션 리스트, SB 29527-71712)면 추천 맥락 헤더 없이 추가 인포메이션만. badge=true(혜택프로그램 캐러셀, SB 29527-70899)면 컴포넌트에 '뱃지' 행 추가.
function listV2Spec(headerLabel: string, listButton = false, hasHeader = true, badge = false): CornerAttrSpec {
  const component: SpecRow[][] = [
    [{ label: '카테고리 탭', value: OPT_OFF }, { label: '컴포넌트 내용', value: REQ_V, req: true }],
  ];
  if (listButton) component.push([{ label: '리스트 버튼', value: OPT_ON }]); // 미션형 리스트 = 아이템 우측 버튼
  if (badge) component.push([{ label: '뱃지', value: INFO_V }]); // 혜택프로그램 캐러셀 = 카드 뱃지(수동 운영 전용)
  const info: SpecRow = { label: '추가 인포메이션', value: INFO_V };
  const tail: SpecRow[] = hasHeader
    ? [{ label: headerLabel, value: `${OPT_OFF}, 개인화인 경우에만 노출` }, info]
    : [info];
  return {
    card: [
      [{ label: '상단 이미지', value: OPT_OFF }],
      [{ label: '코너 타이틀', value: REQ_V, req: true }, { label: '랜딩 링크 버튼', value: OPT_ON }],
      [{ label: '하단 CTA', value: OPT_OFF }],
      tail,
    ],
    component,
  };
}

export function cornerAttrSpec(mid: string, layout: string): CornerAttrSpec {
  const m = benefitMap(mid, layout);
  const isAttendance = layout === '출석체크형';
  const isRoulette = layout === '룰렛형';
  const isCarousel = layout === '캐러셀형';
  const isBarcode = m.barcode === true;
  const isSupport = mid === '이용지원형';
  const isMissionList = mid === '미션형' && layout === '리스트형';
  const isProgramList = mid === '혜택프로그램형' && layout === '리스트형';
  const isSupportCarousel = isSupport && isCarousel;

  // ── 제휴사형·이벤트형 리스트형 — SB ✅Release 재변경(2026-12-01 node 68006·67592). 단독 행 포함 명시적 레이아웃.
  //   카드: 상단 이미지(단독) / 코너 타이틀·랜딩 링크 버튼 / 하단 CTA(단독) / 추천 헤더·추가 인포메이션.
  //   컴포넌트: 카테고리 탭·컴포넌트 내용. (추가 인포메이션이 컴포넌트→카드로 이동, 설명 문구 추가, '랜딩 링크 버튼' 리네임.)
  //   헤더 라벨: 제휴사=추천 안내 문구 / 이벤트·미션=추천 맥락 헤더. 미션 리스트는 컴포넌트에 '리스트 버튼'(옵션 ON) 추가, 하단 CTA 택1 조건 제거(SB v2).
  //   값 문구는 제휴사 기준으로 통일(SB 이벤트/미션 프레임의 '옵션,' 약식은 드리프트로 판단).
  if (layout === '리스트형' && (mid === '제휴사형' || mid === '이벤트형' || mid === '미션형' || mid === '혜택프로그램형' || mid === '이용지원형')) {
    // 추천 맥락 헤더: 제휴사·이벤트·혜택프로그램만 / 미션·이용지원 리스트는 헤더 없음(SB 29527-71712·69980·68324). 미션만 리스트 버튼 옵션.
    const hasHeader = mid !== '미션형' && mid !== '이용지원형';
    return listV2Spec('추천 맥락 헤더', mid === '미션형', hasHeader);
  }
  // ── 혜택프로그램형 캐러셀형 — SB ✅Release 29527-70899. 리스트와 동일 구조 + 컴포넌트 '뱃지' 행.
  if (layout === '캐러셀형' && mid === '혜택프로그램형') {
    return listV2Spec('추천 맥락 헤더', false, true, true);
  }
  // ── 이용지원형 캐러셀형 — SB ✅Release 29527-69648. 리스트와 동일(추천 맥락 헤더·뱃지 없음).
  if (layout === '캐러셀형' && mid === '이용지원형') {
    return listV2Spec('추천 맥락 헤더', false, false);
  }

  // ── 미션형 출석체크형 — SB PG538 v2(node 29527-70250). 추천 헤더·카테고리 탭·디바이더·추가 인포 없음.
  //   카드: 상단 이미지(단독) / 코너 타이틀·랜딩 링크 버튼 / 하단 CTA(단독). 컴포넌트: 출석체크 콘텐츠·컴포넌트 내용.
  if (isAttendance) {
    return {
      // SB ✅Release 29527-70301 — 출석체크형은 랜딩 링크 버튼·추천 맥락 헤더·추가 인포메이션 없음(2026-12-01 사용자).
      card: [
        [{ label: '상단 이미지', value: OPT_OFF }],
        [{ label: '코너 타이틀', value: REQ_V, req: true }, { label: '하단 CTA', value: OPT_OFF }],
      ],
      component: [
        [{ label: '출석체크 콘텐츠', value: REQ_V, req: true }, { label: '컴포넌트 내용', value: REQ_V, req: true }],
      ],
    };
  }

  // ── 이벤트형 룰렛형 — SB ✅Release 29527-70619. 랜딩 링크 버튼·추천 맥락 헤더·추가 인포메이션·카테고리 탭 없음. 하단 CTA = 필수(2026-12-01 사용자).
  //   카드: 상단 이미지(단독) / 코너 타이틀·하단 CTA(둘 다 필수). 컴포넌트: 컴포넌트 내용(필수).
  if (isRoulette) {
    return {
      card: [
        [{ label: '상단 이미지', value: OPT_OFF }],
        [{ label: '코너 타이틀', value: REQ_V, req: true }, { label: '하단 CTA', value: REQ_V, req: true }],
      ],
      component: [
        [{ label: '컴포넌트 내용', value: REQ_V, req: true }],
      ],
    };
  }

  // ── 바코드형(독립 중분류) — 전용 shape(SB ✅Release 29527-68644 CYH008, 2026-12-02 사용자):
  //   카드 = [상단 이미지 · 코너 타이틀(필수)] / 랜딩 링크 버튼(기본 OFF) / 추천 맥락 헤더(기본 OFF). 액션 버튼(CTA)·하단 CTA 없음.
  //   컴포넌트 = [컴포넌트 내용(필수) · 바코드(필수)]. 카테고리 탭·추가 인포 없음.
  if (isBarcode) {
    return {
      card: [
        [{ label: '상단 이미지', value: OPT_OFF }, { label: '코너 타이틀', value: REQ_V, req: true }],
        [{ label: '랜딩 링크 버튼', value: OPT_OFF }],
        [{ label: '추천 맥락 헤더', value: OPT_OFF }],
      ],
      component: [
        [{ label: '컴포넌트 내용', value: REQ_V, req: true }, { label: '바코드', value: REQ_V, req: true }],
      ],
    };
  }

  // ── 코너 카드 — 상단 이미지 → (추천 헤더) → 코너 타이틀(필수) → 코너 랜딩 링크 버튼(기본 ON) → CTA.
  const card: SpecRow[] = [];
  card.push({ label: '상단 이미지', value: OPT_OFF });
  const ctx = contextHeaderLabel(mid, layout);
  if (ctx) card.push({ label: ctx, value: OPT_OFF });
  card.push({ label: '코너 타이틀', value: REQ_V, req: true });
  card.push({ label: '코너 랜딩 링크 버튼', value: OPT_ON });
  // CTA 워딩(SB ✅Release 11종 대조): 출석체크·캐러셀·이용지원 = '액션 버튼(CTA)', 그 외(리스트·룰렛) = '하단 CTA'.
  //   미션(리스트)만 값에 '코너 랜딩 링크와 택1 필수'(둘 중 최소 1개 노출) 조건.
  const ctaLabel = isAttendance || isCarousel || isSupport ? '액션 버튼(CTA)' : '하단 CTA';
  const ctaValue = isMissionList ? `${OPT_OFF} · 코너 랜딩 링크와 택1 필수 · On/Off` : OPT_OFF;
  card.push({ label: ctaLabel, value: ctaValue });

  // ── 컴포넌트 (SB ✅Release)
  //   룰렛형: 돌림판이 콘텐츠 전체라 카테고리 탭·컴포넌트 내용 없음 → 추가 인포메이션(옵션)만.
  const component: SpecRow[] = [];
  if (isRoulette) {
    component.push({ label: '추가 인포메이션', value: INFO_V });
    return { card: pack2(card), component: pack2(component) };
  }
  // 카테고리 탭 → (출석체크 콘텐츠·디바이더) → 컴포넌트 내용(필수) → (우측 버튼) → 추가 인포메이션.
  //   ⚠ SB 프레임 불규칙: '· 카테고리 구분' 접미는 혜택프로그램(리스트)·이용지원(캐러셀) 2곳만, '· 운영 정보성 영역'은 이용지원(캐러셀) 1곳만. 프레임 그대로 반영.
  const catSuffix = isProgramList || isSupportCarousel ? ' · 카테고리 구분' : '';
  component.push({ label: '카테고리 탭', value: `${OPT_OFF}${catSuffix}` });
  if (isAttendance) {
    component.push({ label: '출석체크 콘텐츠', value: REQ_V, req: true });
    component.push({ label: '디바이더', value: OPT_OFF });
  }
  component.push({ label: '컴포넌트 내용', value: REQ_V, req: true });
  if (isMissionList || m.itemButton) component.push({ label: '우측 버튼(Label)', value: OPT_ON });
  component.push({ label: '추가 인포메이션', value: INFO_V });

  return { card: pack2(card), component: pack2(component) };
}
