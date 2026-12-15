/**
 * 전시 도메인 분류/상태 상수 — 단일 진실 원본(source of truth).
 *
 * SQLite + Prisma 조합은 native enum을 지원하지 않으므로, 유형/상태는 DB에 String으로
 * 저장하고 허용값은 여기서 상수로 관리한다. UI(Phase 2~)와 시드는 이 상수를 import 해서
 * 검증한다. 실제 DB로 교체하면 이 상수를 기준으로 native enum으로 승격할 수 있다.
 *
 * 개념 정의: 루트 CLAUDE.md / 정책서 POL-DSP v0.31.
 */

// ── Atom 유형 (9종) ─────────────────────────────────────────
// 정책서 대표 유형(텍스트/버튼/이미지/정보)을 디자인 라이브러리 기준(ACT-DSP-005)에 맞춰
// 운영자가 실제로 고르는 9종으로 확장한다. DB 저장값은 영문 키, 화면 표기는 한글 라벨.
export const ATOM_TYPES = [
  'TEXT', // 텍스트
  'BUTTON', // 버튼
  'IMAGE', // 이미지
  'ICON', // 아이콘
  'BADGE', // 배지
  'PRICE', // 가격
  'BENEFIT_TEXT', // 혜택문구
  'CTA', // CTA
  'INFO', // 정보값
  'BARCODE', // 바코드 — 회원별 런타임 발급(동적). 어드민은 정책만 관리, 값은 미입력.
] as const;
export type AtomType = (typeof ATOM_TYPES)[number];

// 표시 라벨 = 역할 중심(운영자 이해 쉬운 말). 데이터 유형(키)은 그대로.
//  BENEFIT_TEXT=타이틀, INFO=설명, CTA=버튼(CTA). TEXT는 범용(탭·메뉴·칩·문구)이라 '텍스트' 유지.
export const ATOM_TYPE_LABELS: Record<AtomType, string> = {
  TEXT: '텍스트',
  BUTTON: '버튼',
  IMAGE: '이미지',
  ICON: '아이콘',
  BADGE: '배지',
  PRICE: '설명', // 역할 중심 통일 — '가격' 라벨 미사용(값이 가격이어도 라벨은 설명)
  BENEFIT_TEXT: '텍스트', // 역할 라벨 통일 — '타이틀' 폐지, 주 텍스트는 모두 '텍스트'
  CTA: 'CTA',
  INFO: '설명',
  BARCODE: '바코드',
};

// 유형별로 폼에서 어떤 입력을 쓰는지 힌트 (UI 렌더링용)
export const ATOM_TYPE_FIELDS: Record<AtomType, { content: boolean; image: boolean; link: boolean }> = {
  TEXT: { content: true, image: false, link: false },
  BUTTON: { content: true, image: false, link: true },
  IMAGE: { content: false, image: true, link: true },
  ICON: { content: false, image: true, link: false },
  BADGE: { content: true, image: false, link: false },
  PRICE: { content: true, image: false, link: false },
  BENEFIT_TEXT: { content: true, image: false, link: false },
  CTA: { content: true, image: false, link: true },
  INFO: { content: true, image: false, link: false },
  // 바코드 값은 회원 인증 기반으로 런타임 발급 → 어드민에서 값 입력 없음(정책은 별도 관리)
  BARCODE: { content: false, image: false, link: false },
};

// 런타임에 데이터 바인딩되는(어드민이 값을 직접 입력하지 않는) 동적 Atom 유형
export const DYNAMIC_ATOM_TYPES: readonly AtomType[] = ['BARCODE'];

// ── 고객정보 데이터 바인딩 ──────────────────────────────────────────────
// 개인 데이터(본인 값) 카탈로그 — 어드민이 입력하지 않고 로그인 고객의 원장(멤버십·BSS·고객 마스터 등)에서 회원별로 가져오는 표시값.
// ⚠ 'CVM'(추천 시스템, 수급 축)과 전혀 다른 축이다. CVM은 "무엇을 추천할지"만 주고(ID·순위·근거), 바코드 번호·포인트·이름 같은 표시값은 주지 않는다.
//   → 그래서 2026-12 토큰을 '@cvm:' → '@me:'(개인 데이터)로 변경. 구 '@cvm:' 저장값은 하위호환으로 계속 인식(아래 LEGACY). 원장(출처 시스템)은 [TBD].
// 바인딩된 Atom은 content에 "@me:<key>" 토큰을 저장한다. 빌더 미리보기는 sample로 대체 표시.
export const CVM_FIELDS = [
  { key: 'customer.name', label: '고객 이름', sample: '김지훈', category: '기본' },
  { key: 'customer.phone', label: '휴대폰 번호', sample: '010-****-5678', category: '기본' },
  { key: 'membership.number', label: '멤버십 번호', sample: '1234 4561 1506 4932', category: '멤버십' },
  { key: 'membership.grade', label: '멤버십 등급', sample: 'VIP', category: '멤버십' },
  { key: 'membership.point', label: '멤버십 포인트', sample: '13,500P', category: '멤버십' },
  { key: 'bill.amount', label: '실시간 이용요금', sample: '39,250원', category: '요금' },
  { key: 'data.remaining', label: '데이터 잔여량', sample: '6.5GB', category: '데이터' },
  { key: 'combine.count', label: '결합 가족 수', sample: '4명', category: '결합' },
] as const;
export type CvmFieldKey = (typeof CVM_FIELDS)[number]['key'];
export const CVM_FIELD_BY_KEY: Record<string, (typeof CVM_FIELDS)[number]> = Object.fromEntries(CVM_FIELDS.map((f) => [f.key, f]));

const CVM_PREFIX = '@me:';               // 현재 토큰(개인 데이터)
const LEGACY_ME_PREFIX = '@cvm:';        // 구 토큰(하위호환 — 기존 저장값/시드)
export const isCvmBinding = (v?: string | null): v is string => !!v && (v.startsWith(CVM_PREFIX) || v.startsWith(LEGACY_ME_PREFIX));
export const cvmBindingKey = (v?: string | null): string | null => (!isCvmBinding(v) ? null : v.slice((v.startsWith(CVM_PREFIX) ? CVM_PREFIX : LEGACY_ME_PREFIX).length));
// 바인딩 토큰이면 CVM 라벨(예: "멤버십 번호"), 아니면 null
export function cvmBindingLabel(v?: string | null): string | null {
  const k = cvmBindingKey(v);
  return k ? (CVM_FIELD_BY_KEY[k]?.label ?? k) : null;
}
// 미리보기 표시값: 바인딩이면 CVM sample로, 아니면 원문 그대로
export function resolveCvmSample(v?: string | null): string {
  const k = cvmBindingKey(v);
  if (!k) return v ?? '';
  return CVM_FIELD_BY_KEY[k]?.sample ?? (v ?? '');
}

// 대체텍스트가 필수인 Atom 유형 (없으면 draft는 허용, review 전환 차단 — PI-DSP-CMP-004)
export const ALT_TEXT_REQUIRED_ATOM_TYPES: readonly AtomType[] = ['IMAGE', 'ICON'];

/**
 * PI-DSP-CMP-004 검수 준비 판정.
 * 이미지/아이콘 Atom인데 대체텍스트가 없으면 "검수 요청 불가"(review 차단 대상).
 */
export function isAtomReviewReady(atomType: string, altText: string | null | undefined): boolean {
  if ((ALT_TEXT_REQUIRED_ATOM_TYPES as readonly string[]).includes(atomType)) {
    return !!altText && altText.trim().length > 0;
  }
  return true;
}

// ── Component 유형 (6종) ────────────────────────────────────
export const COMPONENT_TYPES = [
  '정보형',
  '행동형',
  '혜택형',
  '선택형',
  '배너형',
  '상품형',
] as const;
export type ComponentType = (typeof COMPONENT_TYPES)[number];

// ── 코너 유형의 '컴포넌트 조합' — 어떤 컴포넌트를(유형) 몇 개(count), 어떤 표시 요소로 담을지의 순서 있는 목록.
//  코너 유형 관리 화면에서 조립하고 CornerType.composition(JSON)으로 저장한다.
//  빌더에서 코너를 만들 때 이 조합대로 실제 Component/Atom을 생성한다(없으면 기존 절차적 scaffold로 폴백).
export type CompositionBlock = {
  componentType: ComponentType; // 담을 컴포넌트 유형(코너 유형이 허용하는 것만 — CORNER_COMPONENT_MAP)
  count: number; // 개수(1~). 예: 상품형 카드 3개
  name?: string; // 블록 표시 이름(선택)
  // 표시 요소(상품형 카드 등) — 켠 것만 생성. 배지는 가격에 종속.
  image?: boolean;
  price?: boolean;
  badge?: boolean;
  desc?: boolean;
  // 선택형(탭·메뉴/칩) — 칩 정의는 코너 유형이 소유(2026-09-29). 빌더는 순서만 변경. label/링크/줄수를 여기서 정의.
  chips?: { label: string; linkUrl?: string; icon?: string }[];
  chipRows?: number; // 칩 표시 줄 수(1|2)
  // 배너형 스와이프형 — 묶을 배너(배너 캠페인 스냅샷). 코너 유형이 묶고, 랜딩 URL은 배너 캠페인에서 그대로 끌어옴. 빌더는 순서만.
  banners?: { campaignId?: string; title: string; imageUrl?: string; linkUrl?: string; size?: string }[];
  // 상품형/혜택형 — 묶을 상품·혜택 아이템. 코너 유형이 묶고(BSS 혜택 브랜드 카탈로그에서 담기), 랜딩 URL은 자동 매핑 후 수동 편집. 빌더는 순서만. (2026-09-29 사용자 요청)
  items?: { productKey?: string; title: string; brand?: string; imageUrl?: string; price?: string; badge?: string; linkUrl?: string }[];
};
export type Composition = CompositionBlock[];

// 조합이 아직 없을 때 시드로 쓸 기본 조합 — 현재 컴포넌트 유형·배열·표시요소로 유추(scaffoldSpecFor와 동일 규칙).
export function defaultComposition(
  componentType: string | null,
  typeDetail: string | null,
  feats: { image?: boolean; price?: boolean; badge?: boolean; desc?: boolean } = {},
): Composition {
  const ct = componentType as ComponentType | null;
  const d = typeDetail ?? '';
  const flags = { image: feats.image !== false, price: feats.price !== false, badge: !!feats.badge, desc: feats.desc !== false };
  const blocks: Composition = [];
  if (ct === '선택형') blocks.push({ componentType: '선택형', count: 1 });
  else if (ct === '상품형') blocks.push({ componentType: '상품형', count: d.includes('단일') ? 1 : d === '세로형' ? 4 : (d.includes('세로형') && d.includes('배너')) ? 2 : 3, ...flags });
  else if (ct === '혜택형') blocks.push({ componentType: '혜택형', count: 3, badge: flags.badge });
  else if (ct === '정보형') blocks.push({ componentType: '정보형', count: /리스트|상태/.test(d) ? 4 : 1 });
  // 배너형 스와이프형 = 여러 배너(스와이프) → 미리보기도 여러 장으로(2026-11-05 사용자 요청). 단일형은 1장.
  else if (ct === '배너형') blocks.push({ componentType: '배너형', count: /스와이프|swipe/i.test(d) ? 3 : 1 });
  else if (ct) blocks.push({ componentType: ct, count: 1 });
  // 배열에 '카테고리'(카테고리 탭 · 가로/세로형(카테고리형))가 있고 주 컴포넌트가 선택형이 아니면 상단 탭(칩) 블록을 얹는다.
  if (/카테고리/.test(d) && ct !== '선택형' && blocks.length) blocks.unshift({ componentType: '선택형', count: 1 });
  return blocks;
}

// 저장된 조합 문자열(JSON)을 안전하게 파싱. 유효하지 않으면 null.
export function parseComposition(raw: string | null | undefined): Composition | null {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw);
    if (!Array.isArray(a) || a.length === 0) return null;
    const out: Composition = [];
    for (const b of a) {
      if (!b || typeof b !== 'object') continue;
      if (!(COMPONENT_TYPES as readonly string[]).includes(b.componentType)) continue;
      // 선택형(탭·메뉴) 칩 정의 보존 — 라벨/링크/아이콘/줄수(코너 유형이 소유).
      const chips = Array.isArray(b.chips)
        ? b.chips.filter((c: unknown) => c && typeof c === 'object' && typeof (c as { label?: unknown }).label === 'string')
            .map((c: { label: string; linkUrl?: unknown; icon?: unknown }) => ({ label: c.label, linkUrl: typeof c.linkUrl === 'string' ? c.linkUrl : undefined, icon: typeof c.icon === 'string' ? c.icon : undefined }))
        : undefined;
      // 배너형 스와이프형 묶음 배너 보존 — 배너 캠페인 스냅샷(제목/이미지/랜딩 URL/규격).
      const banners = Array.isArray(b.banners)
        ? b.banners.filter((x: unknown) => x && typeof x === 'object' && typeof (x as { title?: unknown }).title === 'string')
            .map((x: { campaignId?: unknown; title: string; imageUrl?: unknown; linkUrl?: unknown; size?: unknown }) => ({
              campaignId: typeof x.campaignId === 'string' ? x.campaignId : undefined,
              title: x.title,
              imageUrl: typeof x.imageUrl === 'string' ? x.imageUrl : undefined,
              linkUrl: typeof x.linkUrl === 'string' ? x.linkUrl : undefined,
              size: typeof x.size === 'string' ? x.size : undefined,
            }))
        : undefined;
      // 상품형/혜택형 묶음 아이템 보존 — 상품/혜택 스냅샷(제목/브랜드/이미지/가격/배지/랜딩 URL).
      const items = Array.isArray(b.items)
        ? b.items.filter((x: unknown) => x && typeof x === 'object' && typeof (x as { title?: unknown }).title === 'string')
            .map((x: { productKey?: unknown; title: string; brand?: unknown; imageUrl?: unknown; price?: unknown; badge?: unknown; linkUrl?: unknown }) => ({
              productKey: typeof x.productKey === 'string' ? x.productKey : undefined,
              title: x.title,
              brand: typeof x.brand === 'string' ? x.brand : undefined,
              imageUrl: typeof x.imageUrl === 'string' ? x.imageUrl : undefined,
              price: typeof x.price === 'string' ? x.price : undefined,
              badge: typeof x.badge === 'string' ? x.badge : undefined,
              linkUrl: typeof x.linkUrl === 'string' ? x.linkUrl : undefined,
            }))
        : undefined;
      out.push({
        componentType: b.componentType,
        count: Math.max(1, Math.min(20, Number(b.count) || 1)),
        name: typeof b.name === 'string' ? b.name : undefined,
        image: b.image !== false,
        price: b.price !== false,
        badge: !!b.badge,
        desc: b.desc !== false,
        ...(chips && chips.length ? { chips } : {}),
        ...(banners && banners.length ? { banners } : {}),
        ...(items && items.length ? { items } : {}),
        ...(b.chipRows === 2 ? { chipRows: 2 } : b.chipRows === 1 ? { chipRows: 1 } : {}),
      });
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}

// ── 추천 수급 방식 (POL-REC PG-REC-SOURCE-001) ──────────────────────────────
//  '이 코너를 무엇을 기준으로 채우는가.' 통합채널(전시)은 추천을 '생성'하지 않고 '전시·제어'만 한다.
//  후보·순위·근거는 CVM(추천 시스템)이 산출하고, 운영자는 슬롯 규칙(최대 노출·정렬·폴백)만 정한다.
// CVM 타겟 힌트 (2026-08-31 회의) — 베리에이션(노출 타입·문구)이 '누구에게'를 향하는지 운영자가 붙이는 힌트.
//  최종 매칭·분류는 CVM(C360 세그/인텐트). 재료·타겟 후보는 우리가, 조합은 CVM. 축: 연령대/방문이력/위치/보유/세그먼트(회의 md).
//  세그먼트 추천(추천 정책서 TM-REC-012): 신규·장기·고가치·이탈위험·결합·가족 등 고객군별로 추천 기준·제외 기준을 달리 적용.
export const CVM_TARGET_HINTS: { key: string; axis: string; note: string }[] = [
  // 개인화 축(연령/방문/위치/보유) — 개인화 근거(TM-REC-003: 보유 관계·최근 행동·고객 상태)
  { key: '시니어', axis: '연령대', note: '쉬운 표현·명확한 안내' },
  { key: '2030', axis: '연령대', note: '트렌디한 소구' },
  { key: '재방문', axis: '방문 이력', note: '이어보기·재구매' },
  { key: '위치 인근', axis: '위치', note: '매장 바코드 동반' },
  { key: '혜택 보유', axis: '보유 상품', note: '보유자 맞춤' },
  // 세그먼트 추천(TM-REC-012) — 고객군별 추천 기준
  { key: '신규', axis: '세그먼트', note: '온보딩·첫 방문' },
  { key: '장기', axis: '세그먼트', note: '장기 가입·충성 관리' },
  { key: '고가치', axis: '세그먼트', note: '고가치·프리미엄 제안' },
  { key: '이탈위험', axis: '세그먼트', note: '이탈 방지·리텐션' },
  { key: '결합·가족', axis: '세그먼트', note: '결합·가족 혜택' },
];

// ═══════════════════════════════════════════════════════════════════════════
// 콘텐츠 수급 방식 — '이 코너의 내용을 누가 채우나'의 축.
//   2026-10-08 CVM 협의 결과로 CVM 연동이 두 갈래로 갈라졌다(기존 'CVM 기반' 1종 → 2종).
//     · CVM 데이터 연동  — CVM은 "어떤 아이템을, 몇 번째로" 만 내려준다(상품/혜택 ID + 순서).
//                          이미지·설명 문구는 상품(EPC) 원장이 소유(SSOT)하고 전시 어드민이 조립한다.
//     · CVM 콘텐츠 연동  — 구좌(자리)만 뚫어 CVM에 위임. 이미지·문구까지 CVM이 만들어 내려준다.
//                          멀티채널(배너·MMS·RCS)에 같은 오퍼를 일관되게 내보내기 위한 모체 관리가 CVM에 있다.
//     · 운영자 편성      — 운영자가 직접 고른 항목을 정한 순서대로. 폴백의 기준이기도 하다.
//   한 구좌(코너)는 한 방식만 쓴다 — 겸용 금지(2026-10-08 합의: "이 구좌는 CVM 구좌야"라고 정해놓는 게 낫다).
// ═══════════════════════════════════════════════════════════════════════════
// 노출 순서(2026-11-06 사용자 요청): 운영자 편성 → CVM 데이터 연동 → CVM 콘텐츠 연동(혼동 방지).
export const REC_SOURCE_METHODS = ['운영자 편성', 'CVM 데이터 연동', 'CVM 콘텐츠 연동'] as const;
export type RecSourceMethod = (typeof REC_SOURCE_METHODS)[number];

/** CVM 연동(데이터·콘텐츠) 여부 */
export const isCvmSource = (m?: string | null) => !!m && normalizeRecSource(m).startsWith('CVM');

// legacy 저장값 정규화. 기존 'CVM 기반'은 아이템만 받던 동작이므로 '데이터 연동'으로 흡수한다.
export function normalizeRecSource(m: string): string {
  if (m === '채널 데이터') return 'CVM 데이터 연동'; // 행동 기반 → CVM에 흡수
  if (m === 'CVM 기반') return 'CVM 데이터 연동'; // 2026-10-08 분리 전 저장값
  if (m === '운영 편성' || m === '수동 대체') return '운영자 편성'; // 직접 구성 폴백으로 통합
  return m;
}

// 각 방식: 짧은 태그 + 한 줄 요약(how) + 길게 풀어 쓴 설명(detail, 툴팁용) + 역할 분담.
//  좁은 패널에 긴 문장을 깔면 글이 잘게 부서져 읽히지 않는다 → 화면엔 how, 자세한 건 detail 로.
export const REC_SOURCE_INFO: Record<
  string,
  { tag: string; how: string; sub: string; detail: string; personalized: boolean; cvmGives: string; weBuild: string }
> = {
  'CVM 데이터 연동': {
    tag: '개인화 · 데이터만',
    how: 'CVM은 컴포넌트와 순서만, 문구·이미지는 상품 원장',
    sub: '운영자 지정 영역과 CVM 추천 영역을 혼합해요',
    detail:
      'CVM은 “이 고객에게 이 컴포넌트를 이 순서로”까지만 내려줍니다. 이미지·설명 문구는 상품(EPC) 원장 값을 전시 어드민이 가져와 조립합니다.',
    personalized: true,
    cvmGives: '컴포넌트 · 순서',
    weBuild: '문구 · 이미지',
  },
  'CVM 콘텐츠 연동': {
    tag: '개인화 · 구좌 위임',
    how: '자리만 넘기고 완성본을 받아 그대로 노출',
    sub: '운영자는 구좌만 지정하고 항목은 CVM이 추천',
    detail:
      '자리(구좌)만 뚫어 CVM에 넘깁니다. 이미지·문구·랜딩까지 CVM이 만들어 내려주고 전시 어드민은 받은 그대로 노출합니다. 같은 오퍼를 배너·MMS 등 여러 채널에 일관되게 내보낼 때 씁니다.',
    personalized: true,
    cvmGives: 'ALL',
    weBuild: '자리 · 규격',
  },
  '운영자 편성': {
    tag: '운영자 직접 구성',
    how: '운영자가 고른 항목을 정한 순서대로',
    sub: '운영자가 노출 항목과 순서를 설정해요',
    detail:
      '운영자가 상품·혜택을 직접 골라 정한 순서대로 보여줍니다(기획전·시즌 등). CVM 연동이 비었을 때 대체안으로도 쓰입니다.',
    personalized: false,
    cvmGives: '없음',
    weBuild: 'ALL',
  },
};

// ── CVM 추천 계약 (2026-10-08 협의) ────────────────────────────────────────
//  CVM은 '캠페인(오퍼링)의 확장'이지 전사 추천 엔진이 아니다. 줄 수 있는 범위가 정해져 있다.

/** CVM이 Top-N 으로 내려주는 단위 = 프로덕트 카탈로그 중분류. */
export const CVM_CATALOGS = ['요금제', '단말', '멤버십', '혜택', '마케팅 프로그램', '업무'] as const;
export type CvmCatalog = (typeof CVM_CATALOGS)[number];

/** 중분류별 Top-N 상한. CVM은 카탈로그당 5개까지 내려준다. */
export const CVM_TOP_N_MAX = 5;

// ───────── 상품형 — 상품 카테고리별 가격 노출 규격 (2026-11-10 회의 반영) ─────────
//  회의 결론: 같은 상품형이라도 들어가는 상품 데이터(카테고리)에 따라 레이아웃·가격 노출 방식이 달라진다.
//  → 가격을 어떤 식으로 노출할지(정가/할인가/선약 적용가/플러스 할인/할인율 등)를 '코너(유형) 정의'에서 카테고리별로 미리 셋업하고,
//    빌더(전시화면 관리)에서는 그중 실제 노출할 것만 선택한다("원장이 들고 있을 정보와 코너가 들고 있을 정보가 다르다").
//  카테고리 = 상품 서비스 구성도/EPC 원장 기준 8종. 필드 목록은 상품(EPC) 가격 정책 확정 전 대표안(TBD) — 구조만 먼저 잡는다.
export const PRODUCT_PRICE_CATEGORIES = ['요금제', '부가서비스', '구독', '보험', '단말기', '악세사리', '인터넷·IPTV'] as const;
export type ProductPriceCategory = (typeof PRODUCT_PRICE_CATEGORIES)[number];

/** 가격 노출 필드(규격) 공통 풀 — 카테고리별로 담을 것을 코너 정의에서 체크. 색상 제거(2026-11-11 사용자 요청). */
export const PRODUCT_PRICE_FIELDS = ['정가', '출고가', '할인가', '선약(약정) 적용가', '플러스 할인가', '할인율', '월정액', '월 분할가', '결합 할인가'] as const;
export type ProductPriceField = (typeof PRODUCT_PRICE_FIELDS)[number];

/** 카테고리별 필수 포함 가격 필드 — T world shop(shop.tworld.co.kr) 가격 표기 기준(2026-11-11 사용자 요청). 코너 유형 정의에서 가감 가능. */
export const PRODUCT_PRICE_DEFAULTS: Record<ProductPriceCategory, ProductPriceField[]> = {
  // 요금제: 월정액 + 선택약정 적용가 + 할인율(최대 N% 저렴)
  '요금제': ['월정액', '선약(약정) 적용가', '할인율'],
  // 부가서비스: 월 이용료(정액 중심)
  '부가서비스': ['월정액'],
  // 구독: 월 구독료 + 프로모션/결합 할인가
  '구독': ['월정액', '할인가'],
  // 보험: 월 보험료
  '보험': ['월정액'],
  // 단말기: T다이렉트 카드는 '휴대폰 OOO원/월'로 월 단위가 대표 노출 → 월 분할가만 기본(출고가·할인가는 필요 시 토글)
  '단말기': ['월 분할가'],
  // 악세사리: 정가 + 할인가 + 할인율
  '악세사리': ['정가', '할인가', '할인율'],
  // 인터넷·IPTV: 월정액 + 결합 할인가 + 할인율
  '인터넷·IPTV': ['월정액', '결합 할인가', '할인율'],
};

/** 가격 필드 → 미리보기 샘플 문구. 코너 유형 미리보기에서 '가격 노출 규격'을 눈으로 확인할 때만 쓰는 예시값(실값은 상품 EPC 원장). 2026-11-11 사용자 요청. */
export const PRODUCT_PRICE_SAMPLE: Record<ProductPriceField, string> = {
  '정가': '정가 110,000원',
  '출고가': '출고가 1,200,000원',
  '할인가': '할인가 99,000원',
  '선약(약정) 적용가': '약정 59,000원',
  '플러스 할인가': '플러스 49,000원',
  '할인율': '10% 할인',
  '월정액': '월 99,999원',
  '월 분할가': '월 25,000원',
  '결합 할인가': '결합가 45,000원',
};

/** priceSpec = 코너가 '매핑 가능한 상품 카테고리 → 담을 가격 필드' 맵. 빈 객체면 미설정. */
export type ProductPriceSpec = Partial<Record<ProductPriceCategory, ProductPriceField[]>>;

/** 선택된 priceSpec(단일 카테고리)의 가격 필드를 미리보기 샘플 문구 줄로. 비면 빈 배열 → 미리보기는 기본 단일 가격. */
export function priceSpecSampleLines(spec: ProductPriceSpec): string[] {
  const cat = PRODUCT_PRICE_CATEGORIES.find((c) => spec[c]);
  if (!cat) return [];
  return (spec[cat] ?? []).map((f) => PRODUCT_PRICE_SAMPLE[f]);
}
export function parsePriceSpec(raw?: string | null): ProductPriceSpec {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return {};
    const out: ProductPriceSpec = {};
    for (const cat of PRODUCT_PRICE_CATEGORIES) {
      const v = (o as Record<string, unknown>)[cat];
      if (Array.isArray(v)) out[cat] = v.filter((f): f is ProductPriceField => (PRODUCT_PRICE_FIELDS as readonly string[]).includes(f));
    }
    return out;
  } catch { return {}; }
}
export function serializePriceSpec(spec: ProductPriceSpec): string {
  const clean: ProductPriceSpec = {};
  for (const cat of PRODUCT_PRICE_CATEGORIES) if (spec[cat]) clean[cat] = spec[cat];
  return JSON.stringify(clean);
}

/** CVM이 주지 않는 것 — 요청해도 받을 수 없으니 어드민이 룰로 풀거나 데이터실에 따로 받아야 한다. */
export const CVM_OUT_OF_SCOPE: { item: string; why: string; instead: string }[] = [
  {
    item: '세그먼트(고객군)',
    why: 'CVM은 세그를 만들지 않고 개별 고객 단위로만 판정합니다.',
    instead: '고객군이 필요하면 어드민 노출 조건(룰)으로 나누세요.',
  },
  {
    item: '고객 성향 · 인사이트',
    why: '대가족 · 선호 색상 같은 가공된 성향 값은 CVM 산출물이 아닙니다.',
    instead: 'C360 · 데이터실에 별도 요건으로 요청하세요.',
  },
  {
    item: '제휴 콘텐츠(영화 · 공연 등)',
    why: 'CVM이 아는 건 EPC 상품 · 마케팅 프로그램 · 업무 카탈로그까지입니다.',
    instead: '해당 코너는 운영자 편성으로 채우세요.',
  },
  {
    item: '레이아웃 · 카드 모양',
    why: '전시 방식은 추천 결과가 아니라 화면 설계 영역입니다.',
    instead: '코너 유형 관리에서 노출 타입을 정하거나 어드민 룰로 분기하세요.',
  },
  {
    item: '문구만 따로 베리에이션',
    why: 'CVM 문구는 (고객 · 오퍼 · 시점 · 채널)이 한 세트로 생성돼, 문구만 떼어 요청할 수 없습니다.',
    instead: '묶음 대표 문구는 어드민 룰로 베리에이션하세요.',
  },
];

/** CVM 응답을 못 받았을 때 처리. 기본값은 미노출(기본 배너를 상시 운영할 수 없다 — 2026-10-08). */
export const CVM_FALLBACKS = ['미노출', '운영자 편성으로 대체'] as const;
export type CvmFallback = (typeof CVM_FALLBACKS)[number];

/** CVM이 비어도 '미노출' 불가 → 폴백을 '운영자 편성'으로 강제하는 코너 유형(2026-10-12 사용자 결정). */
export const NAV_MUST_SHOW = ['업무 진입형', '바코드형'] as const;
export const mustAlwaysShow = (cornerType: string) => (NAV_MUST_SHOW as readonly string[]).includes(cornerType);

/**
 * 효과적 폴백 — 저장값이 없으면 '미노출'이 기본(전 코너 유형 공통, 2026-12-04 사용자 요청).
 * 과거엔 네비/필수형(업무 진입형·바코드형)만 '운영자 편성'으로 강제했으나, '미노출을 전부 다 기본'으로 통일.
 * 수급 패널·빌더 폴백 미리보기가 공통으로 쓰는 SSOT. (zone 밴딩의 mustAlwaysShow는 별개로 유지.)
 */
export function effectiveFallback(_cornerType: string, cvmFallback: string | null | undefined): CvmFallback {
  return (cvmFallback as CvmFallback) ?? '미노출';
}

// ── 전시 존(밴드) — 템플릿을 '얼마나 동적인가'로 3밴드로 나눈다(2026-10-13) ───────
//  Dynamic : CVM이 실시간 재정렬·개인화(순위·콘텐츠 변경). 수급=CVM.
//  Semi    : 운영자가 기간/캠페인 단위로 편성(시즌·프로모션·제휴). 수급=운영자 편성.
//  Fixed   : 항상 그 자리, 거의 불변(메뉴성 진입). 업무 진입형·바코드형.
//  세로 순서는 연속 밴드 고정: Dynamic(상단) → Semi → Fixed(하단). 위치 고정(pinned·퀵메뉴)은 밴드 위에 둔다.
// 2026-11-25: 코너 세팅을 '운영자 세팅존'(fixed/semi/dynamic)과 '개인화존'(personal)으로 분리.
//  개인화존 = 코너 유형(껍데기) 여러 개 등록 → CVM/MLS가 고객마다 '어떤 코너를·어떤 콘텐츠로' 선택해 채움.
export const ZONES = ['personal', 'dynamic', 'semi', 'fixed'] as const;
export type Zone = (typeof ZONES)[number];
export const ZONE_RANK: Record<Zone, number> = { personal: -1, dynamic: 0, semi: 1, fixed: 2 };
export const ZONE_META: Record<Zone, { label: string; en: string; desc: string; hex: string; tone: string; bar: string; bg: string; chipBg: string; chipText: string }> = {
  personal: { label: '개인화존', en: 'CVM/MLS 추천', desc: '코너 유형 여러 개 등록 → CVM이 고객마다 코너·콘텐츠를 골라 채움', hex: '#6D28D9', tone: 'bg-[#F2ECFB] text-[#6D28D9]', bar: '#6D28D9', bg: 'bg-[#F7F3FD]', chipBg: 'bg-[#6D28D9]', chipText: 'text-white' },
  dynamic: { label: 'Dynamic', en: '실시간 개인화', desc: 'CVM이 고객마다 순위·콘텐츠를 바꾸는 자리', hex: '#6D4AFF', tone: 'bg-[#EDE9FE] text-[#6D4AFF]', bar: '#6D4AFF', bg: 'bg-[#F6F4FF]', chipBg: 'bg-[#6D4AFF]', chipText: 'text-white' },
  semi: { label: 'Semi-fixed', en: '기간 편성', desc: '운영자가 시즌·프로모션·제휴를 기간 단위로 편성', hex: '#5B6773', tone: 'bg-[#E8ECEF] text-[#454F59]', bar: '#94A0AD', bg: 'bg-[#F8F9FB]', chipBg: 'bg-[#697582]', chipText: 'text-white' },
  fixed: { label: 'Fixed', en: '항상 고정', desc: '항상 그 자리 · 거의 불변(메뉴성 진입)', hex: '#8B949E', tone: 'bg-[#F1F3F5] text-[#697582]', bar: '#B3B9C0', bg: 'bg-[#F1F3F5]', chipBg: 'bg-[#8B949E]', chipText: 'text-white' },
};

// 개인화 추천 로직(MLS) — 코너별 1개 선택. 2종 중 택1(2026-11-25 사용자 요청: 사용 이력 / 서비스 활동 내역).
export const MLS_REC_LOGICS = [
  '사용 이력 기반',
  '서비스 활동 내역 기반',
] as const;
export type MlsRecLogic = (typeof MLS_REC_LOGICS)[number];

/** 존 미지정(null) 코너의 기본 존 — 코너 성격에서 파생. CVM 수급=Dynamic, 네비/필수형=Fixed, 그 외=Semi. */
export function deriveZone(cornerType?: string | null, recSource?: string | null): Zone {
  if (isCvmSource(recSource)) return 'dynamic';
  if (cornerType && mustAlwaysShow(cornerType)) return 'fixed';
  return 'semi';
}

/** 효과적 존 — 저장된 zone이 있으면 그대로, 없으면 파생. 밴드 그룹핑·순서의 SSOT. */
export function effectiveZone(zone: string | null | undefined, cornerType?: string | null, recSource?: string | null): Zone {
  if (zone === 'dynamic' || zone === 'semi' || zone === 'fixed') return zone;
  return deriveZone(cornerType, recSource);
}

/** 표시 요소별 소유자(SSOT) — '이 값이 어디서 오나'를 빌더에서 그대로 보여준다. */
export type FieldOwner = 'CVM' | '상품 원장' | '전시 어드민' | '코너 유형';
export const FIELD_OWNER_TONE: Record<FieldOwner, string> = {
  CVM: 'bg-[#D9E9FF] text-[#2E7AFF]',
  '상품 원장': 'bg-[#C8F6E1] text-[#038E52]',
  '전시 어드민': 'bg-[#FFE4C4] text-[#D66400]',
  '코너 유형': 'bg-[#DCE0E5] text-[#454F59]',
};

/** 수급 방식별 데이터 출처 맵 — 우측 패널의 'SSOT 맵'에 그대로 렌더한다. */
export function fieldOwnerMap(recSource?: string | null): { field: string; owner: FieldOwner; note: string }[] {
  const m = recSource ? normalizeRecSource(recSource) : '운영자 편성';
  const layout = { field: '레이아웃 · 노출 타입', owner: '코너 유형' as FieldOwner, note: '코너 유형 관리에서 정의(개발·DS 영역)' };
  const groupCopy = {
    field: '묶음 대표 문구(타이틀)',
    owner: '전시 어드민' as FieldOwner,
    note: 'CVM은 문구만 따로 못 만듭니다 — 어드민에서 직접 쓰거나 룰로 베리에이션',
  };
  if (m === 'CVM 콘텐츠 연동') {
    return [
      layout,
      { field: '노출 아이템 · 순서', owner: 'CVM', note: '고객별 런타임 판정' },
      { field: '이미지 · 설명 문구', owner: 'CVM', note: '완성본을 그대로 노출(어드민 편집 불가)' },
      { field: '아이템 랜딩', owner: 'CVM', note: '오퍼와 한 세트' },
      groupCopy,
    ];
  }
  if (m === 'CVM 데이터 연동') {
    return [
      layout,
      { field: '노출 아이템 · 순서', owner: 'CVM', note: '아이템 ID와 순서만 내려받음' },
      { field: '이미지 · 설명 문구', owner: '상품 원장', note: '상품(EPC) 값 그대로 — 개인화 대상 아님' },
      { field: '아이템 랜딩', owner: '상품 원장', note: '상품 상세 · 지정 URL' },
      groupCopy,
    ];
  }
  return [
    layout,
    { field: '노출 아이템 · 순서', owner: '전시 어드민', note: '운영자가 직접 고르고 정렬' },
    { field: '이미지 · 설명 문구', owner: '상품 원장', note: '상품(EPC) 값 그대로' },
    { field: '아이템 랜딩', owner: '상품 원장', note: '상품 상세 · 지정 URL' },
    groupCopy,
  ];
}

// ── Corner 유형 (6종) ───────────────────────────────────────
// 개인화 추천형은 별도 유형이 아니라, 각 유형의 '추천 수급 방식(CVM 등)' 설정으로 흡수됨.
// 2026-10-29 사용자 확정: '상태 안내형'·'고정·필수 노출형'을 폐지하고 '업무 진입형'으로 통합(배열=상태안내·프로필·리스트·칩).
//  바코드형은 신규 최상위 유형으로 분리(멤버십 바코드). → 7종 - 2 + 1 = 6종.
// 순서: 상품형 → 혜택·오퍼형 → 혜택형 → 배너형 → 업무 진입형 → 콘텐츠 안내형 → 바코드형. 필터 체크박스·목록 그룹·정렬이 이 순서를 따른다.
// 2026-11-19 사용자 요청: SB 혜택 프리셋 22개를 모양 기준으로 묶은 '혜택형' 신규 추가(혜택·오퍼형은 손대지 않음, 독립 baseCategory). → 7종.
export const CORNER_TYPES = [
  '상품형',
  '혜택·오퍼형',
  '혜택형',
  '배너형',
  '업무 진입형',
  '콘텐츠 안내형',
  '바코드형',
] as const;
export type CornerType = (typeof CORNER_TYPES)[number];

// UI 노출용 코너 유형 — 6종 전체(2026-10-29 사용자 확정).
// 콘텐츠 안내형은 우선 UI(필터·목록·코너 추가)에서 제외(2026-11-25 사용자 요청). 값·타입은 보존(CORNER_TYPES) — 되돌리려면 필터만 해제.
export const VISIBLE_CORNER_TYPES: CornerType[] = CORNER_TYPES.filter((t) => t !== '콘텐츠 안내형');

// 코너 유형별 '목적' — 정책서 코너 유형 표(목적 컬럼)의 문구를 그대로 사용(임의 변경 금지).
export const CORNER_TYPE_PURPOSE: Record<CornerType, string> = {
  상품형: '상품, 요금제, 단말, 부가서비스 후보를 탐색하게 한다.',
  배너형: '배너 캠페인 관리에서 등록한 배너를 불러와 노출한다(소재·문구는 코너에서 직접 만들지 않음). 단일형=배너 1개, 스와이프형=배너 여러 개.',
  '혜택·오퍼형': '고객이 받을 수 있는 혜택, 쿠폰, 제휴 오퍼를 제안한다.',
  // 혜택형 = SB 혜택 프리셋(홈-혜택) 기반 코너. 상황(데이터 부족·소멸 임박·약정 종료 등)에 맞는 혜택 카드를 노출한다.
  '혜택형': '상황 맞춤 혜택 카드를 노출한다(홈-혜택 프리셋 기반 · 코너 대표 이미지/바코드/리스트/캐러셀 변형).',
  // 업무 진입형 = 진입(탭·메뉴) + 상태/프로필 안내까지 통합(2026-10-29). 상태안내·프로필·리스트·칩 배열을 품는다.
  '업무 진입형': '조회·변경·신청·납부 업무로 바로 이동시키고, 고객 상태·보유 정보·프로필을 안내한다.',
  '콘텐츠 안내형': '이용 가이드, 설명, 추천 콘텐츠를 제공한다.',
  // 바코드형 = 멤버십 바코드(회원별 런타임 발급). 어드민은 라벨·유효시간 정책만 관리.
  '바코드형': '멤버십 바코드를 노출한다(값은 회원 인증 기반 런타임 발급, 어드민은 정책만 관리).',
};
export function cornerTypePurpose(cornerType?: string | null): string {
  if (!cornerType) return '';
  return (CORNER_TYPE_PURPOSE as Record<string, string>)[cornerType] ?? '';
}

// 코너 유형별 '거버넌스' — 이 유형이 가진 규칙을 사람이 읽는 한 문장으로. (허용 컴포넌트 + 성격/제약)
//  규칙 근거: 허용 컴포넌트 = CORNER_COMPONENT_MAP(PI-DSP-CMP-003). 배열·레이아웃은 이 규칙과 무관하게 하위에서 여러 개.
export const CORNER_TYPE_GOVERNANCE: Record<CornerType, string> = {
  상품형: '정책: 상품형. 상세설계 확장으로 선택형(상단 카테고리 탭)까지. 상품·요금제·단말·부가서비스 후보를 탐색.',
  배너형: '정책: 배너형 컴포넌트만. 기간성 이벤트·공지·프로모션을 노출한다. 서비스 전체 캠페인은 배너 관리에서 캠페인 단위로.',
  '혜택·오퍼형': '정책 허용: 혜택형·정보형·행동형·배너형. 상세설계 확장으로 상품형·선택형까지(제휴·기프티콘·구독 상품 카드, 카테고리 탭). 혜택·쿠폰·오퍼를 제안.',
  // 혜택형 = SB 혜택 프리셋 기반(2026-11-19). 혜택형·상품형·정보형·행동형 카드 + 멤버십 바코드 옵션. 상단 이미지 유무로 배열 분리.
  '혜택형': '정책 허용: 혜택형·상품형·정보형·행동형. 홈-혜택 프리셋(세로형·상단 이미지형·리스트형·캐러셀·상품카드)을 모양 기준으로 묶음. 멤버십 바코드는 옵션(On/Off).',
  // 업무 진입형 = 진입(탭·메뉴) + 상태·프로필 안내 통합(2026-10-29, 구 상태안내형·고정필수 흡수). 배열: 상태안내·프로필·리스트·칩.
  '업무 진입형': '정책 허용: 행동형·정보형·선택형. 조회·변경·신청·납부 진입(탭·메뉴·바로가기)과 고객 상태·보유·프로필 안내.',
  '콘텐츠 안내형': '정책 허용: 정보형·행동형·배너형. 상세설계 확장으로 상품형까지(영화 예매 등 콘텐츠+상품 카드). 이용 가이드·설명·추천 콘텐츠.',
  // 바코드형 = 멤버십 바코드(정보형). 회원별 런타임 발급 → 어드민은 라벨·유효시간 정책만.
  '바코드형': '정책: 정보형. 멤버십 바코드를 안정적으로 노출(값은 런타임 발급, 어드민은 정책만 관리).',
};
export function cornerTypeGovernance(cornerType?: string | null): string {
  if (!cornerType) return '';
  return (CORNER_TYPE_GOVERNANCE as Record<string, string>)[cornerType] ?? '';
}

// 코너 유형(8종) → Chip 색상. 같은 유형이면 코너 유형 관리·빌더 어디서든 같은 색으로 보이게 하는 SSOT.
// 부드러운 톤(bg-50/text-700/border-200) — BSS UI 라벤더/인디고 크롬과 충돌하지 않는 8색.
/* ── 칩 공식 규격 (CLAUDE.md §4.1) ──
   모든 칩은 모양·크기·굵기가 같다: 라운드 6px · 높이 26 · 좌우 10 · 12px/600 · 테두리 없음.
   분류를 구분하는 것은 "색(톤)" 하나뿐이다. 호출부에서 크기·굵기를 따로 주지 말 것. */
export const CHIP_BASE =
  // Figma badge — spacing/badge: padding-x 8 · padding-y 3 · min-width 40,
  //  radius/badge/radius-text 4, font label/xs-semibold(12 / 18 / -0.2), 테두리 없음.
  //  높이 = 18(lh) + 3 + 3 = 24.
  'inline-flex h-6 min-w-10 items-center justify-center whitespace-nowrap rounded-[4px] border-0 px-2 text-[12px] font-semibold leading-[18px] tracking-[-0.2px] shadow-none ring-0';

// 코너 유형 → 톤. 디자인 시스템에 칩 색은 5종뿐이라 그 안에서만 배정한다(보라 없음).
export const CORNER_TYPE_CHIP: Record<CornerType, string> = {
  상품형: 'bg-[#D9E9FF] text-[#2E7AFF]',              // info
  배너형: 'bg-[#E0E3FF] text-[#4B4ACF]',              // 인디고 — 혜택형(핑크)과 확실히 구분(2026-11-25 사용자 요청)
  '혜택·오퍼형': 'bg-[#FFE4C4] text-[#D66400]',        // warning
  '혜택형': 'bg-[#FFE4EC] text-[#D6336C]',             // highlight(핑크) — 혜택·오퍼형(warning)과 구분
  '업무 진입형': 'bg-[#D9E9FF] text-[#2E7AFF]',        // info
  '콘텐츠 안내형': 'bg-[#DCE0E5] text-[#454F59]',      // neutral
  '바코드형': 'bg-[#C8F6E1] text-[#038E52]',           // success
};
// 이벤트·미션 전용 코너 계열(3종)
export const EVENT_CORNER_FAMILY_CHIP: Record<string, string> = {
  혜택상품형: 'bg-[#C8F6E1] text-[#038E52]',
  디스플레이형: 'bg-[#D9E9FF] text-[#2E7AFF]',
  동작형: 'bg-[#FFE4C4] text-[#D66400]',
};

/**
 * 코너 유형 → 칩 className (모양 + 색 전체).
 * cn() 의 마지막 인자로 넘기면 호출부가 들고 있던 크기·굵기를 덮어써 규격이 강제된다.
 */
// 라벨 변형(빌더 cornerTypeLabel: '업무 진입형'→'업무진입형' 공백없음, '홈형'→'메인형')도 같은 톤으로 매칭 — 코너 유형 관리와 칩 색 통일(2026-12-03 사용자 요청: 색깔 안 맞음).
const CHIP_KEY_ALIAS: Record<string, string> = { '업무진입형': '업무 진입형', '홈형': '메인형' };
// 메인형(홈형)은 CORNER_TYPE_CHIP(7종)에 없어 폴백 회색이던 것을 개인화 보라로 명시(benefit/[key] 등 기존 메인형 색과 통일).
const CHIP_EXTRA_TONE: Record<string, string> = { '메인형': 'bg-[#F2ECFB] text-[#6D28D9]' };
/** 코너 유형 표기(2026-12-10 사용자 요청) — 대분류(혜택형·메인형 등) 표기를 없애고 중분류가 '코너 유형'이 된다. 그 아래 배열은 '~타입'.
 *  예) 혜택형 > 제휴사형 > 리스트형 → 제휴사형 > 리스트타입.
 *  예외: 업무 진입형은 코너 유형으로 남고, 그 아래가 '퀵메뉴타입'('가로 스크롤형' 표기 삭제).
 *  바코드형은 타입이 없다 → '-'(2026-12-10 사용자).
 *  저장값(cornerType·typeDetail·typeLabel)은 그대로 두고 표기만 바꾼다. */
export function cornerTypeDisplay(top: string, mid: string, layout: string): { type: string; sub: string } {
  const toType = (v: string) => v.replace(/형$/, '타입');
  if (/^업무\s?진입형$/.test(top)) return { type: top, sub: toType(mid) };
  if (mid === '바코드형') return { type: mid, sub: '-' };
  // 추천형(메인형) — 띄어쓰기 없이 '타이틀+추천카드타입' / '추천카드타입'(2026-12-14 사용자: 모든 곳에서 동일하게). 저장값('타이틀 + 추천 카드')은 그대로.
  if (mid === '추천형') return { type: mid, sub: /타이틀/.test(layout) ? '타이틀+추천카드타입' : '추천카드타입' };
  return { type: mid || top, sub: toType(layout) };
}

export function cornerTypeChipClass(cornerType?: string | null): string {
  const key = cornerType ? (CHIP_KEY_ALIAS[cornerType] ?? cornerType) : cornerType;
  const tone = !key
    ? 'bg-[#DCE0E5] text-[#454F59]'
    : (CORNER_TYPE_CHIP as Record<string, string>)[key]
      ?? EVENT_CORNER_FAMILY_CHIP[key]
      ?? CHIP_EXTRA_TONE[key]
      ?? 'bg-[#DCE0E5] text-[#454F59]';
  return `${CHIP_BASE} ${tone}`;
}

// ── 코너 유형 카탈로그 (T우주 "코너 유형 관리") 부가 상수 ──
// 코너 유형 등록/승인 상태 (T우주 이미지: 임시저장/승인대기/승인완료/승인반려)
// 전시 정책서(TM-DSP-020) 승인 상태값: 임시저장 · 승인요청 · 승인완료 · 반려.
// 목록 상단 탭 노출 순서: 승인완료 → 승인요청 → 반려 → 임시저장 (전체는 코드에서 앞에 붙임).
export const CORNER_TYPE_STATUSES = [
  { key: 'APPROVED', label: '승인완료' },
  { key: 'REVIEW', label: '승인요청' },
  { key: 'REJECTED', label: '반려' },
  { key: 'DRAFT', label: '임시저장' },
] as const;
export type CornerTypeStatusKey = (typeof CORNER_TYPE_STATUSES)[number]['key'];
export const CORNER_TYPE_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  CORNER_TYPE_STATUSES.map((s) => [s.key, s.label]),
);
export const CORNER_TYPE_STATUS_COLOR: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
  REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-200',
};

// 코너 유형 거버넌스는 두 축이다:
//  (1) status = 편집본(작업본)의 승인 상태 (임시저장/승인대기/승인완료/승인반려)
//  (2) 라이브 승인본 존재/버전 = 실제 사용 가능 여부. 재검수 중에도 라이브는 유지된다.
// 승인완료는 곧 사용이 아니라, 운영자가 '반영(사용)'을 눌러야 라이브로 승격(수동 게시)된다.
export function deriveCornerTypeUsage(o: { status: string; active: boolean; liveVersion: number | null; workingVersion: number }) {
  const live = o.liveVersion != null && o.active; // 사용 중(반영된 승인본 존재 + 사용 ON)
  const needsPublish = o.status === 'APPROVED' && (o.liveVersion ?? -1) !== o.workingVersion; // 승인완료·미반영 → 반영 필요
  const changeInReview = o.status === 'REVIEW' && o.liveVersion != null; // 라이브 유지 중 변경 검수 중
  return { live, needsPublish, changeInReview };
}

// 운영 채널 / 운영 플랫폼 (코너 유형 정보 - 기본 정보)
export const OPERATION_CHANNELS = ['전체', 'FO', 'BO'] as const;
export const OPERATION_PLATFORMS = ['전체', '모바일', 'PC'] as const;

// 코너 유형 세부 항목(항목별 사용여부) 정의 — 폼/표기 공용
// 노출 개수(최소/최대)는 코너 유형이 아니라 빌더에서 코너별로 조정한다 → 세부 항목에서 제외.
// 더보기 → 'CTA 노출'로 일반화(전체보기·바로가기 등 포함, moreButton* 필드 재사용).
// 정책서 Atom/상품 Component Set 기반 세부 항목 — "대표 이미지, 상품명, 가격, 배지, 혜택 문구/정보값, CTA" (POL-DSP).
//  카드 본문은 케이스마다 조합이 달라 세 요소(텍스트=상품명 · 가격 · 설명=흐린 글씨)를 각각 둔다:
//  · 가격 = 가격 Atom(예: 12,900원) · 설명 = 혜택 문구/정보값 Atom(예: '데이터 500', 흐린 글씨 부가 정보).
//    같은 자리라도 어떤 코너는 가격, 어떤 코너는 설명이라 하나로 '가격'이라 못 박지 않는다.
//  · 배지는 가격 앞에 붙는 라벨(할인·NEW 등)이라 가격에 종속(가격 없으면 배지 없음).
//  · 상품 이미지·가격·설명·배지는 상품형 카드 한정(featureApplies). '순위 숫자'는 정책 노출 Set에 없어 제외.
//  · '미노출 조건'은 '표시 항목'(어떤 요소를 보여줄지)이 아니라 '언제 숨길지'의 행동 규칙 + 코너별(빌드 시점) 결정이라
//    코너 유형이 아니라 빌더에서 코너별로 관리한다(Corner.noDisplayCondition). 여기 세부 항목에서는 제외.
export const CORNER_TYPE_FEATURES = [
  { key: 'useImage', label: '상품 이미지' },
  { key: 'useMainTitle', label: '타이틀' },
  { key: 'useSubTitle', label: '서브타이틀' },
  { key: 'useBadge', label: '배지' },
  { key: 'usePrice', label: '가격' },
  { key: 'useDesc', label: '설명' },
  { key: 'useMoreButton', label: 'CTA' },
] as const;

// ────────────────────────────────────────────────────────────────────────────
// 코너 유형별 필수(red)·옵션(배너·칩·CTA) 항목 정의 — '코너유형정리' 비교표(2026-10-28) 기준 SSOT.
//  규칙(2026-10-28 사용자 확정):
//   · 세부 항목 = 표의 빨간색(필수)만. 파란색(선택)은 코너 유형에 넣지 않는다.
//   · 필수 = 고정(빌더에서 못 끔). 옵션 = 배너·칩·CTA 3종만(빌더에서 On/Off 지정).
//   · 코너 정보(corner) = 배너·코너 메인 타이틀·라벨 텍스트·CTA 등 코너 종속.
//     아이템 정보(item) = 컴포넌트 이미지·컴포넌트 타이틀·가격 등 개별 아이템.
//   · 명명: 국문명 먼저 + 영문키 병기. 타이틀은 계층 노출(코너 메인 타이틀 / 컴포넌트 타이틀).
//   · asIs = DS 빌더(AS-IS) 항목명. 1:1 매핑이 안 되면 note 에 명시.
//   · 아이템 노출 개수(min~max)·로우 수는 코너 유형 공통. 빌더는 데이터만 연결.
// ────────────────────────────────────────────────────────────────────────────
export type CornerOption = '배너' | '칩' | 'CTA';
// defaultOn = 옵션 필드의 기본 Y/N(미지정 시 Y). dependsOn = 상위 필드 key(상위가 N이면 비활성+강제 N). 2026-11-04 SB v13.
export type CornerFieldDef = { key: string; ko: string; group: 'corner' | 'item'; asIs?: string; note?: string; defaultOn?: boolean; dependsOn?: string };
// optional = 배열별로 필수가 아닌 아이템/코너 필드(가격·할인율·기간 등). 빌더/코너유형에서 On/Off(2026-11-02 SB 옵션화 도입).
// rowCounts = 줄(Row)별 노출 개수(칩형 탭 그리드 등). 줄마다 입력 1개(2026-11-02 SB 탭형).
export type CornerLayoutSpec = { layout: string; required: CornerFieldDef[]; optional?: CornerFieldDef[]; rowCounts?: { label: string; default: number }[]; note?: string; minItems?: number; maxItems?: number };
export type CornerTypeSpec = { options: CornerOption[]; minItems?: number; maxItems?: number; rows?: number; layouts: CornerLayoutSpec[] };

// 재사용 필드 — 영문키는 DS(AS-IS) 기준. asIs 생략 시 key 와 동일.
const FD = (key: string, ko: string, group: 'corner' | 'item', extra?: Partial<CornerFieldDef>): CornerFieldDef => ({ key, ko, group, asIs: extra?.asIs ?? key, note: extra?.note, defaultOn: extra?.defaultOn, dependsOn: extra?.dependsOn });
// 명칭·영문코드는 SB v13 이미지 기준: 코너 타이틀(CornerTitle) / 컴포넌트 타이틀(ItemTitle) / 서브 텍스트(SubText).
const CORNER_TITLE = FD('CornerTitle', '코너 타이틀', 'corner');
const LABEL_TEXT = FD('ButtonText', '버튼 텍스트', 'corner');
const ITEM_IMAGE = FD('ImageSrc', '컴포넌트 이미지', 'item');
const ITEM_TITLE = FD('ItemTitle', '컴포넌트 타이틀', 'item');
// 가격 그룹 — 옵션(Y/N). 가격 기본 Y, 할인율 기본 N·가격 종속, 기간 기본 Y(2026-11-04 SB v13).
const PRICE = FD('Price', '가격', 'item', { defaultOn: true });
const DISCOUNT = FD('DiscountRate', '할인율', 'item', { defaultOn: false, dependsOn: 'Price' });
const PERIOD = FD('PricePeriod', '기간', 'item', { defaultOn: true });
const SUBTEXT = FD('SubText', '서브 텍스트', 'item');
const SUBTITLE_ITEM = FD('SubTitle', '서브 타이틀', 'item'); // 혜택·오퍼형 세로형 = 브랜드(SubTitle). 미리보기(BenefitRow)와 컬럼 일치(2026-11-05 사용자 요청)
// 카테고리형 배열의 구조 요소(필수) — 상단 카테고리 칩. 칩을 누르면 하위 아이템 묶음이 통째로 교체된다(멀티 데이터셋).
//  칩을 '옵션(Y/N)'으로 넣지 않고 전용 배열로 분리한 이유: 옵션 칩은 데이터셋을 하나밖에 못 담는다(2026-11-06 사용자 확정).
const CATEGORY = FD('Category', '카테고리', 'corner', { asIs: 'Category' });

export const CORNER_TYPE_SPECS: Partial<Record<CornerType, CornerTypeSpec>> = {
  // 상품형 — SB v13. 가로형: 가격(Y)·할인율(N,가격종속) 옵션 / 세로형: 가격·할인율·기간 옵션 + 캡션 고정. 실제 UI는 스튜디오가 렌더(이 스펙은 썸네일·개수).
  //  칩은 옵션에서 제외(2026-11-06 사용자 확정) → 카테고리형 전용 배열로 분리(가로형/세로형(카테고리형)).
  상품형: {
    options: ['CTA'], minItems: 3, maxItems: 8, rows: 1,
    layouts: [
      { layout: '가로형', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE, SUBTEXT], optional: [PRICE, DISCOUNT] },
      { layout: '세로형', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE,
        FD('Caption01', '캡션', 'item', { asIs: 'Caption/Caption01' }), FD('Caption02', '캡션2', 'item', { asIs: 'Caption02' })],
        optional: [PRICE, DISCOUNT, PERIOD] },
      // 카테고리형 — 상단 카테고리 칩(구조·필수) + 가로/세로 아이템. 칩마다 아이템 묶음이 바뀐다(멀티 데이터셋, 2026-11-06).
      { layout: '가로형(카테고리형)', required: [CATEGORY, CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE, SUBTEXT], optional: [PRICE, DISCOUNT],
        note: '상단 카테고리(칩)를 누르면 하위 아이템이 통째로 바뀝니다. 카테고리별 아이템은 전시화면 관리(빌더)에서 등록합니다.' },
      { layout: '세로형(카테고리형)', required: [CATEGORY, CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE,
        FD('Caption01', '캡션', 'item', { asIs: 'Caption/Caption01' }), FD('Caption02', '캡션2', 'item', { asIs: 'Caption02' })],
        optional: [PRICE, DISCOUNT, PERIOD],
        note: '상단 카테고리(칩)를 누르면 하위 아이템이 통째로 바뀝니다. 카테고리별 아이템은 전시화면 관리(빌더)에서 등록합니다.' },
    ],
  },
  // 혜택·오퍼형 — SB v13. 가로형: 가격·할인율·기간 옵션 / 세로형: 이미지·타이틀·서브텍스트 고정.
  //  칩은 옵션에서 제외(2026-11-06 사용자 확정) → 카테고리형 전용 배열로 분리(가로형/세로형(카테고리형)).
  '혜택·오퍼형': {
    // 상단 이미지(배너)·CTA 옵션 On/Off(빌더). 탭(칩)은 카테고리형 레이아웃에서 토글(2026-11-25 사용자 요청: 상단 이미지·탭·CTA 빌더 On/Off).
    options: ['배너', 'CTA'], minItems: 3, maxItems: 8, rows: 1,
    layouts: [
      { layout: '가로형', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE], optional: [PRICE, DISCOUNT, PERIOD] },
      { layout: '세로형', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE, SUBTITLE_ITEM] },
      { layout: '가로형(카테고리형)', required: [CATEGORY, CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE], optional: [PRICE, DISCOUNT, PERIOD],
        note: '상단 카테고리(칩)를 누르면 하위 아이템이 통째로 바뀝니다. 카테고리별 아이템은 전시화면 관리(빌더)에서 등록합니다.' },
      { layout: '세로형(카테고리형)', required: [CATEGORY, CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE, SUBTITLE_ITEM],
        note: '상단 카테고리(칩)를 누르면 하위 아이템이 통째로 바뀝니다. 카테고리별 아이템은 전시화면 관리(빌더)에서 등록합니다.' },
    ],
  },
  // 혜택형 — SB 혜택 프리셋 중 '순수 혜택'(T멤버십 제공분)만 묶은 3배열(2026-11-19 사용자 요청).
  //  세로형(기본 카드) / 세로형+배너(상단 이미지형 · 멤버십 바코드 옵션 흡수) / 리스트형(적립·내역). 상품형(캐러셀·상품카드)·이벤트형은 제외.
  //  바코드는 별도 코너가 아니라 세로형+배너의 옵션(CornerType.useBarcode)으로 On/Off(2026-11-19 사용자 요청: 흡수).
  '혜택형': {
    options: ['배너', 'CTA'], minItems: 1, maxItems: 3, rows: 1,
    layouts: [
      { layout: '세로형', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE], optional: [SUBTEXT, PRICE, DISCOUNT, PERIOD],
        note: '코너 대표 이미지 없는 기본 혜택 카드(1~3개). 데이터 부족·소멸 임박 등 상황 맞춤 혜택.' },
      { layout: '세로형+배너', required: [CORNER_TITLE, LABEL_TEXT, ITEM_IMAGE, ITEM_TITLE], optional: [SUBTEXT, PRICE, DISCOUNT, PERIOD],
        note: '상단 대표 이미지(배너) + 혜택 카드. 멤버십 바코드는 옵션(코너 유형에서 On/Off)으로 하단에 추가.' },
      { layout: '리스트형', required: [CORNER_TITLE, FD('List', '리스트', 'item', { asIs: 'CellRightTable' })], minItems: 2, maxItems: 8,
        note: '좌 라벨 / 우 값 적립·내역 리스트(포인트·쿠폰 적립 현황 등).' },
    ],
  },
  // 배너형 — 세부 항목 없음(배너 자체가 콘텐츠). 스와이프형만 노출 개수(배너 몇 개). 2026-10-28 사용자 확정.
  배너형: {
    options: [],
    layouts: [
      { layout: '단일형', required: [], note: '배너 소재(이미지·문구·랜딩)는 배너 캠페인 관리에서 등록해요. 이 코너에 어떤 배너를 노출할지는 전시화면 관리(빌더)에서 선택합니다.' },
      { layout: '스와이프형', required: [], minItems: 2, maxItems: 5, note: '배너 소재(이미지·문구·랜딩)는 배너 캠페인 관리에서 등록해요. 여러 배너를 어떤 순서로 묶어 노출할지(배너 조합)는 전시화면 관리(빌더)에서 정합니다.' },
    ],
  },
  // 업무 진입형 — SB v13. 배열 4종(Default 칩형). 칩형/리스트형=세부없음(빌더/개수), 상태안내형·프로필형=단일 카드 필수 항목.
  '업무 진입형': {
    options: [],
    layouts: [
      // 카테고리형(구 칩형) = 아이콘 + 라벨(반복 칩). 둘 다 고정. 워딩 '칩형'→'카테고리형(Category)'(2026-11-06 사용자 요청).
      { layout: '카테고리형', required: [FD('Icon', '아이콘', 'item', { asIs: 'Icon' }), FD('Label', '라벨', 'item', { asIs: 'Label' })] },
      // 리스트형 = 코너 타이틀(카드) + 리스트(반복 아이템). 2026-11-05 사용자 요청.
      { layout: '리스트형', required: [CORNER_TITLE, FD('List', '리스트', 'item', { asIs: 'List' })], minItems: 2, maxItems: 8 },
      { layout: '상태 안내형', required: [CORNER_TITLE, FD('SubTitle', '서브 타이틀', 'corner', { asIs: 'SubTitle' }),
        FD('BadgeItem', '배지', 'corner', { asIs: 'BadgeItem' }), FD('IconItem', '아이콘', 'corner', { asIs: 'IconItem' })] },
      // 프로필형 = 카드 타이틀(내 정보)·서브 타이틀(프로필·가입현황) + 프로필 이미지·고객명·휴대폰 번호·버튼. 미리보기(ProfileCard)와 일치(2026-11-05 사용자 요청: CornerTitle=내 정보지 고객명 아님).
      //  고객명·휴대폰·프로필 이미지는 고객 정보(CVM 자동), 타이틀·서브 타이틀·버튼은 운영자 문구.
      { layout: '프로필형', required: [FD('CornerTitle', '타이틀', 'corner'), FD('ButtonText', '서브 타이틀', 'corner'),
        FD('ImageSrc', '프로필 이미지', 'corner'), FD('CustomerName', '고객명', 'corner', { asIs: 'CustomerName' }),
        FD('Caption', '휴대폰 번호', 'corner', { asIs: 'Caption' }), FD('Button', '버튼', 'corner', { asIs: 'Button' })] },
    ],
  },
  // 콘텐츠 안내형 — 가로형만. 옵션: CTA (배너 없음, 2026-11-05 사용자 확정). 아이템: 이미지·타이틀·캡션평점(Caption01).
  '콘텐츠 안내형': {
    options: ['CTA'], minItems: 3, maxItems: 8, rows: 1,
    layouts: [
      { layout: '가로형', required: [CORNER_TITLE, LABEL_TEXT, FD('ImageSrc', '컴포넌트 이미지', 'item', { note: '영화 이미지' }),
        FD('ItemTitle', '컴포넌트 타이틀', 'item', { note: '영화 제목' }), FD('Caption01', '캡션·평점', 'item', { asIs: 'Caption/Caption01' })] },
    ],
  },
  // 바코드형 — 멤버십 바코드(신규 최상위, 2026-10-29). CardHome · Variants My · 필수: 바코드명(Title). 값은 런타임 발급.
  '바코드형': {
    options: [],
    layouts: [
      { layout: '바코드형', required: [FD('Title', '타이틀', 'corner')] },
    ],
  },
};

// 배열명에서 옵션 접미사(+칩·+CTA, (칩))를 떼어낸 '기준 배열명'.
//  2026-11-17: 배너는 옵션에서 폐지 → '+배너'(상단 이미지형)는 더 이상 접지 않고 별도 배열로 노출한다(상품형·혜택오퍼형). 칩·CTA만 접는다.
export function baseLayout(typeDetail?: string | null): string {
  if (!typeDetail) return '';
  return typeDetail
    .replace(/\s*[+＋]\s*(칩|CTA)/g, '')
    .replace(/\s*[(（]\s*(칩|CTA)\s*[)）]/g, '')
    .trim();
}

// 이 코너 유형이 옵션(배너·칩·CTA)을 갖는가 — 가지면 '+배너'·'+칩' 접미사를 접어 기준 배열로 통합 표기한다(2026-10-28 사용자 요청: 7종 적용).
export function cornerTypeHasOptions(cornerType?: string | null): boolean {
  const spec = cornerType ? CORNER_TYPE_SPECS[cornerType as CornerType] : null;
  return !!spec && spec.options.length > 0;
}

// 목록·상세 표기용 배열명 — 옵션 보유 유형은 '+배너'·'+칩'을 접어 기준 배열로. 그 외(배너형·업무진입형 등)는 그대로.
export function displayLayout(cornerType: string, typeDetail?: string | null): string {
  return cornerTypeHasOptions(cornerType) ? (baseLayout(typeDetail) || typeDetail || '') : (typeDetail ?? '');
}

// 코너 유형 → 필드 모델(2026-10-28 사용자 규칙): 모든 배열에 공통으로 있는 항목 = 고정(못 끔),
//  일부 배열에만 있는 항목 = On/Off 토글. 옵션(배너·칩·CTA)은 별도. 배열 구분 없이 한 번에 합쳐 보여준다.
export function cornerTypeFieldModel(cornerType?: string | null): { fixed: CornerFieldDef[]; toggle: CornerFieldDef[]; options: CornerOption[]; minItems?: number; maxItems?: number; rows?: number; tbd?: string } | null {
  const spec = cornerType ? CORNER_TYPE_SPECS[cornerType as CornerType] : null;
  if (!spec) return null;
  const layouts = spec.layouts.filter((l) => l.required.length); // TBD(빈 배열) 배열은 제외
  const idOf = (f: CornerFieldDef) => `${f.group}|${f.ko}|${f.key}`;
  const count = new Map<string, number>();
  const first = new Map<string, CornerFieldDef>();
  for (const l of layouts) for (const f of l.required) {
    const id = idOf(f);
    count.set(id, (count.get(id) ?? 0) + 1);
    if (!first.has(id)) first.set(id, f);
  }
  const n = layouts.length;
  const fixed: CornerFieldDef[] = []; const toggle: CornerFieldDef[] = [];
  for (const [id, f] of first) ((count.get(id) ?? 0) >= n ? fixed : toggle).push(f);
  const tbd = spec.layouts.find((l) => !l.required.length)?.note;
  return { fixed, toggle, options: spec.options, minItems: spec.minItems, maxItems: spec.maxItems, rows: spec.rows, tbd };
}

// 코너 유형 + 배열명 → 해당 배열의 필수 항목·옵션. 배열명이 안 맞으면 첫 배열(또는 '세로/가로' 포함 매칭).
export function cornerFieldSpec(cornerType?: string | null, layout?: string | null): { options: CornerOption[]; required: CornerFieldDef[]; optional: CornerFieldDef[]; rowCounts?: { label: string; default: number }[]; minItems?: number; maxItems?: number; rows?: number; layout?: string; note?: string } | null {
  const spec = cornerType ? CORNER_TYPE_SPECS[cornerType as CornerType] : null;
  if (!spec) return null;
  const l = layout ?? '';
  // 정확 일치 → 부분 포함(가로형+배너 ⊃ 가로형) → 키워드 매칭 → 첫 배열.
  // 키워드 매칭 — DB 저장 배열명(detail)을 새 배열로 라우팅. pickKw(detail 정규식, 배열명 정규식).
  //  예: '메뉴 리스트'→'리스트형', '카테고리 탭'→'칩형', '아이콘/이미지형'→'상태 안내형', '프로필형'→'프로필형', '바코드'→'바코드형'.
  const pickKw = (lre: RegExp, want: RegExp) => lre.test(l) && spec.layouts.find((x) => want.test(x.layout));
  const pick = spec.layouts.find((x) => x.layout === l)
    ?? spec.layouts.find((x) => l.includes(x.layout) || x.layout.includes(l))
    ?? (pickKw(/세로/, /세로/) || pickKw(/가로/, /가로/)
      || pickKw(/메뉴|리스트/, /리스트/)
      || pickKw(/탭|칩|카테고리/, /카테고리|칩/)
      || pickKw(/아이콘|카드|상태/, /상태/)
      || pickKw(/프로필/, /프로필/)
      || pickKw(/바코드/, /바코드/)
      || pickKw(/단일/, /단일/) || pickKw(/스와이프/, /스와이프/)
      || spec.layouts[0]);
  // 노출 개수 = 배열별 값이 있으면 우선(배너형 스와이프형만 등), 없으면 유형 공통.
  return { options: spec.options, required: pick?.required ?? [], optional: pick?.optional ?? [], rowCounts: pick?.rowCounts, minItems: pick?.minItems ?? spec.minItems, maxItems: pick?.maxItems ?? spec.maxItems, rows: spec.rows, layout: pick?.layout, note: pick?.note };
}

// 우리 8분류(CORNER_TYPES) → T우주 이미지의 코너 유형 표기명 매핑.
// 이미지에 대응 유형이 있으면 그 이름을, 없으면 우리 이름을 쓴다(코너 유형 카탈로그 seed 기본값).
export const CORNER_TYPE_IMAGE_NAME: Partial<Record<CornerType, string>> = {
  상품형: '상품형',
  배너형: '배너형',
  '혜택·오퍼형': '혜택 컨텐츠형',
};
export function cornerTypeDisplayName(baseCategory: string): string {
  return CORNER_TYPE_IMAGE_NAME[baseCategory as CornerType] ?? baseCategory;
}

// ── 코너 정보 부가 옵션 (T우주 코너1·코너2 참고) ──
// 유형 상세: 코너 유형 안에서의 레이아웃 변형
export const CORNER_LAYOUT_DETAILS = [
  '가로형(2.5배열)',
  '단일강조(1.5배열)',
  '세로형',
  '세로형(배너)',
  '이미지형',
  '이미지형/빅배너',
  '팝업배너형',
  '스몰배너',
  '묶음형(키워드)',
  '패스형',
  '고정형(탭)',
] as const;
export type CornerLayoutDetail = (typeof CORNER_LAYOUT_DETAILS)[number];

// 코너 레이아웃: 노출 방식
export const CORNER_LAYOUTS = ['가로 SWIPE형', '세로 리스트형', '그리드형', '단일형', '단일 고정형'] as const;
export type CornerLayout = (typeof CORNER_LAYOUTS)[number];

// 미 노출 조건 (상품형 코너3)
export const NO_DISPLAY_CONDITIONS = ['선택 없음', '재고 소진 시', '혜택 종료 시', '개인화 제한 시'] as const;

// 서브 타이틀 아이콘
// 서브타이틀 옆 '더보기' 화살표(>) 표시 여부. (렌더는 화살표 또는 없음 두 가지라 옵션도 둘로 정리 — 이전 말줄임표/정보는 렌더가 화살표와 동일했음)
export const SUBTITLE_ICONS = ['화살표', '사용안함'] as const;
export type SubtitleIcon = (typeof SUBTITLE_ICONS)[number];

// 코너 유형을 3개 패밀리로 묶는다 (컬럼/유형상세가 패밀리별로 달라짐)
//  - product : 상품형
//  - banner  : 배너형
//  - manage  : 그 외(관리·콘텐츠형) — 혜택·오퍼/업무진입/상태안내/콘텐츠안내/고정필수
export type CornerFamily = 'product' | 'banner' | 'manage';
export function cornerFamily(cornerType: string): CornerFamily {
  if (cornerType === '상품형') return 'product';
  if (cornerType === '배너형') return 'banner';
  return 'manage';
}

// 유형 상세: 패밀리별로 선택지가 다르다 (상품형 > 세로형/묶음형 …)
export const LAYOUT_DETAILS_BY_FAMILY: Record<CornerFamily, string[]> = {
  product: ['단일강조(1.5배열)', '세로형', '세로형(배너)', '세로형(카테고리탭)', '그리드형', '묶음형(키워드)', '패스형'],
  banner: ['이미지형', '이미지형/빅배너', '팝업배너형', '스몰배너', '텍스트배너'],
  manage: ['고정형(탭)', '세로형', '리스트형', '카드형', '아코디언형'],
};

// 복합형(개인화 추천형) 전용 유형 상세.
// 하나의 코너 안에 [헤더(제목/배너) + (탭 칩) + 본문(리스트/그리드/상품)]을 조합한 케이스.
// 레퍼런스(메인) 기준: 'VIP 지훈님…'=제목+탭+리스트, 'T Week 소멸 혜택'=배너+리스트.
// (명칭은 운영 편의상 조정 가능)
export const COMPOSITE_LAYOUT_DETAILS = [
  '제목+리스트', // 제목 + 혜택 리스트 (기본 복합)
  '제목+탭+리스트', // 제목 + 카테고리 탭(칩) + 리스트 — VIP형
  '제목+탭+그리드', // 제목 + 탭 + 2열 그리드 카드
  '배너+리스트', // 상단 배너(히어로) + 리스트 — T Week형
  '배너+탭+리스트', // 배너 + 탭 + 리스트
  '탭+상품카드', // 탭 + 상품 가로 스와이프
  '배너+상품카드', // 배너 + 상품 카드
] as const;

export function layoutDetailsFor(cornerType: string): string[] {
  // 혜택·오퍼형은 복합형(제목+탭+리스트 등)도 허용 (구 개인화 추천형 케이스 흡수).
  if (cornerType === '혜택·오퍼형') return [...LAYOUT_DETAILS_BY_FAMILY[cornerFamily(cornerType)], ...COMPOSITE_LAYOUT_DETAILS];
  return LAYOUT_DETAILS_BY_FAMILY[cornerFamily(cornerType)];
}

// 복합형 유형 상세 → 본문 레이아웃 힌트 (미리보기 렌더링에 사용)
export function compositeBodyLayout(layoutDetail?: string | null): 'grid' | 'horizontal' | 'list' {
  if (!layoutDetail) return 'list';
  if (layoutDetail.includes('그리드')) return 'grid';
  if (layoutDetail.includes('상품카드')) return 'horizontal';
  return 'list';
}

// 상품 노출 순서 (상품형 코너 전용 컬럼 — img9 참고)
export const PRODUCT_SORT_OPTIONS = ['낮은 가격순', '높은 가격순', '최신순', '인기순', '수동(배치 순서)'] as const;

// ── corner_type → 허용 component_type 매핑 (PI-DSP-CMP-003 · 정책서 "Corner 유형 예시 표") ──
//  Corner 유형을 고르면 여기 없는 Component 유형은 붙일 수 없다.
//  정책 baseline을 앞에 두고, 상세설계 확장은 뒤에 명시(주석에 근거).
export const CORNER_COMPONENT_MAP: Record<CornerType, readonly ComponentType[]> = {
  // 정책: 상품형. (+선택형 = 상단 카테고리 탭 결합, 상세설계 확장)
  상품형: ['상품형', '선택형'],
  // 정책: 배너형. 기간성 이벤트·공지·프로모션. (일치)
  배너형: ['배너형'],
  // 정책: 혜택형·정보형·행동형·배너형. (+상품형·선택형 = 제휴·기프티콘·구독 상품 카드/카테고리 탭, 상세설계 확장)
  '혜택·오퍼형': ['혜택형', '정보형', '행동형', '배너형', '상품형', '선택형'],
  // 혜택형 = SB 혜택 프리셋 기반(2026-11-19). 혜택 카드(혜택형) + 상품 카드(상품형) + 안내/액션(정보형·행동형).
  '혜택형': ['혜택형', '상품형', '정보형', '행동형'],
  // 정책: 행동형·정보형·선택형. 조회·변경·신청·납부 진입 + 상태·프로필 안내(구 상태안내형 흡수, 2026-10-29).
  '업무 진입형': ['행동형', '정보형', '선택형'],
  // 정책: 정보형·행동형·배너형. (+상품형 = 영화 예매 등 콘텐츠+상품 카드, 상세설계 확장)
  '콘텐츠 안내형': ['정보형', '행동형', '배너형', '상품형'],
  // 바코드형 = 정보형(멤버십 바코드). 구 고정·필수 노출형에서 분리(2026-10-29).
  '바코드형': ['정보형'],
};

export function isComponentAllowedInCorner(
  cornerType: CornerType,
  componentType: ComponentType,
): boolean {
  return CORNER_COMPONENT_MAP[cornerType].includes(componentType);
}

// ─────────────────────────────────────────────────────────────
// 코너 세부 유형(typeDetail) SSOT — "정확한 룰"의 단일 출처.
//  · 코너 유형 8종(위 CORNER_TYPES/CORNER_COMPONENT_MAP)은 정책서 근거: PI-DSP-CMP-003 / TM-DSP-021.
//  · 그러나 '세부 유형'은 정책서가 "상세 설계에서 확정한다"고만 규정 → 정책서에 고정값이 없다.
//    따라서 아래 목록이 우리 서비스의 세부 유형 확정 카탈로그(상세 설계 산출물)다.
//    새 세부 유형은 반드시 여기 추가한 뒤 코너 등록/빌더에서 사용한다(임의 문자열 금지).
//  실제 사용/등록과 일치시킨 '정리된' 카탈로그 (2026-09 정합 — 안 쓰는 배열·레이아웃 제외).
//   각 유형이 실제로 갖는 배열·레이아웃만 남긴다. 새 배열이 필요하면 여기 추가 후 등록해 사용.
//  콘텐츠/상품 계열(상품형·혜택·오퍼형·콘텐츠 안내형)은 '만들 수 있는 배열' 풀셋을 공유.
//   상단 카테고리 탭은 별도 배열이 아니라 빌더에서 얹는 선택형 컴포넌트(토글) → 세로형(카테고리탭) 제거.
export const CORNER_TYPE_DETAILS: Record<CornerType, readonly string[]> = {
  // 상품형: 가로/세로 × (기본 · 상단 이미지형 · 카테고리형). '가로형+배너'·'세로형+배너' = 상단 이미지형(배너 옵션 폐지 → 별도 배열, 2026-11-17).
  상품형: ['가로형', '세로형', '가로형+배너', '세로형+배너', '가로형(카테고리형)', '세로형(카테고리형)'],
  // 혜택·오퍼형: 등록된 케이스만(2026-11-17 사용자 요청). 가로형·세로형·세로형+배너(상단 이미지형)·카테고리형 2종. '가로형+배너'는 등록 프리셋이 없어 제외.
  '혜택·오퍼형': ['가로형', '세로형', '세로형+배너', '가로형(카테고리형)', '세로형(카테고리형)'],
  // 혜택형 = SB 혜택 프리셋 중 '순수 혜택' 3배열(2026-11-19). 상품형(가로 캐러셀·세로 상품카드)은 제외. '세로형+배너'=상단 이미지형(라벨).
  '혜택형': ['세로형', '세로형+배너', '리스트형'],
  '콘텐츠 안내형': ['가로형'],
  // ── 특이케이스: 목적별 특정 배열만 ──
  // 배너형 = 배너 단일형 / 스와이프형 (2026-09-29 사용자 확정). '이미지형'은 구 표기 → 폐기.
  배너형: ['배너 단일형', '스와이프형'],
  // 업무 진입형 4배열 — 표기 순서: 칩형 → 리스트형 → 프로필형 → 상태 안내형(2026-11-05 사용자 요청). 저장값은 유지(카테고리 탭=칩형·메뉴 리스트=리스트형·아이콘/이미지형=상태 안내형).
  '업무 진입형': ['카테고리 탭', '메뉴 리스트', '프로필형', '아이콘/이미지형'],
  // 바코드형 — 멤버십 바코드 단일 배열.
  '바코드형': ['바코드'],
};
export function cornerTypeDetails(cornerType: string): readonly string[] {
  return (CORNER_TYPE_DETAILS as Record<string, readonly string[]>)[cornerType] ?? [];
}

// ── 프리셋 노출 조건(구성 설명) — 코너 상세에 '이 프리셋이 언제·어떻게 노출되나'를 함께 표기(2026-11-17 사용자 요청, SB 참고).
//  회의(2026-11-17)·전시 구조(CVM 수급·폴백·카테고리형·상단 이미지형) 기반 초안 — FO 기획 확정 시 보정.
export type CornerExposure = { when: string; notes: string[] };
export const CORNER_EXPOSURE_CONDITIONS: Record<CornerType, CornerExposure> = {
  상품형: {
    when: '추천·노출할 상품(요금제·단말·부가서비스·구독 등)이 있을 때.',
    notes: [
      'CVM 데이터 연동: CVM이 중분류 Top-N(아이템 ID+순서)을 내려주면 그 순서로 노출. 이미지·문구·가격은 상품(EPC) 원장이 소유.',
      '운영자 편성: 운영자가 지정한 상품 아이디만 고정 노출(대체 전시 기준).',
      '폴백: CVM 응답이 비면 미노출이 기본. 등록된 항목이 있으면 운영자 편성으로 대체.',
      '카테고리형: 상단 카테고리 칩 선택 시 하위 상품 묶음이 통째로 교체.',
      '상단 이미지형: 상단 대표 이미지(상품 원장 소재) + 상품 리스트.',
    ],
  },
  '혜택·오퍼형': {
    when: '제공 가능한 혜택·오퍼(멤버십·제휴·기프티콘·구독 혜택 등)가 있을 때.',
    notes: [
      'CVM 콘텐츠 연동: 이미지·문구·랜딩까지 CVM이 만들어 내려주고 받은 그대로 노출(멀티채널 일관).',
      'CVM 데이터 연동/운영자 편성: 노출할 혜택 아이템을 CVM 추천 또는 운영자가 지정.',
      '폴백: CVM 응답이 비면 미노출이 기본. 운영자 편성 대체 가능.',
    ],
  },
  '혜택형': {
    when: '상황(데이터 부족·소멸 임박·약정 종료·가입 기념 등)에 맞는 혜택을 제안할 때.',
    notes: [
      '세로형: 코너 대표 이미지 없는 기본 혜택 카드(1~3개).',
      '세로형(상단 이미지형): 상단 대표 이미지(배너) + 혜택 카드. 멤버십 바코드는 옵션(On/Off)으로 하단 추가.',
      '리스트형: 좌 라벨/우 값 적립·내역 리스트(포인트·쿠폰 적립 현황).',
      '가로형(상품 캐러셀)·상품 카드형: 기기·상품 지원, 약정 종료 보상 등 상품 카드.',
      'CVM 데이터 연동/운영자 편성으로 노출 혜택을 결정. 폴백 비면 미노출 기본.',
      '카테고리형: 상단 카테고리 칩 선택 시 하위 혜택 묶음이 통째로 교체. 하단 CTA(더보기)로 상세 진입.',
    ],
  },
  배너형: {
    when: '배너 캠페인 관리에 노출 기간이 유효한 배너 소재가 있을 때.',
    notes: [
      '소재·문구·랜딩은 배너 캠페인 관리가 소유 — 코너에서 직접 만들지 않음.',
      '단일형: 배너 1개. 스와이프형: 여러 배너를 순서로 묶어 노출(빌더에서 조합).',
      'CVM 타겟 배너: 고객 타겟이 맞을 때만 해당 배너 노출(선택).',
    ],
  },
  '업무 진입형': {
    when: '화면 진입 메뉴·바로가기를 노출할 때(대개 항상 고정).',
    notes: [
      '카테고리형(칩)·리스트형: 메뉴 항목을 반복 노출. 아이콘·라벨·링크는 코너 프리셋/메뉴 원장이 소유.',
      '프로필형·상태 안내형: 고객 상태(로그인·본인인증 케이스 등)에 따라 단일 카드 내용이 분기.',
      '값(이름·등급 등)은 런타임 개인 데이터(@me:key)로 채움.',
    ],
  },
  '콘텐츠 안내형': {
    when: '안내·추천할 콘텐츠(영화·공연·이용 가이드 등)가 있을 때.',
    notes: [
      '제목·설명·랜딩은 콘텐츠 원장이 소유 — 빌더는 불러오기로 교체(직접 수정 불가).',
      '영화 등: 포스터 + 제목 + 캡션(평점·예매율). 가격 없음.',
    ],
  },
  바코드형: {
    when: '멤버십 바코드 발급 대상일 때(로그인·멤버십 보유).',
    notes: [
      '바코드 값은 런타임 발급 — 코너는 멤버십 바코드 영역(규격)만 정의.',
    ],
  },
};
export function cornerExposure(cornerType: string): CornerExposure | null {
  return (CORNER_EXPOSURE_CONDITIONS as Record<string, CornerExposure>)[cornerType] ?? null;
}

// 코너 유형 설명(원장 출처·카테고리) — 유형별로 '무엇을 어디서 들고 오나'를 설명에 통합(2026-11-18 사용자 요청: 노출 조건 섹션 대신 설명으로). 코너 유형 설명(DB)이 비면 이 기본값을 노출.
export const CORNER_TYPE_SOURCE_NOTE: Record<CornerType, string[]> = {
  상품형: [
    '상품(EPC) 원장에서 ‘상품형’으로 등록된 상품만 불러와 노출',
    '카테고리: 요금제·부가서비스·구독·보험·단말기·악세사리·인터넷·IPTV',
    '노출 상품·순서는 빌더에서 선택(운영자 편성) 또는 CVM 데이터 연동(Top-N)',
    '이미지·가격·문구·링크는 상품 원장이 소유',
  ],
  '혜택·오퍼형': [
    '혜택·오퍼 원장에서 등록된 혜택만 불러와 노출',
    '멤버십·제휴·기프티콘·구독 혜택 등',
    'CVM 콘텐츠 연동이면 이미지·문구·랜딩까지 CVM이 내려줌',
    '카테고리형은 상단 칩으로 하위 혜택 묶음 교체',
  ],
  '혜택형': [
    'SB 혜택 프리셋(홈-혜택) 기반 — 상황 맞춤 혜택 카드',
    '세로형·상단 이미지형·리스트형·캐러셀·상품카드 5배열(모양 기준 묶음)',
    '멤버십 바코드는 옵션(On/Off) — 상단 이미지형에서 하단 바코드 추가',
    '이미지·문구·가격·랜딩은 혜택/상품(EPC) 원장이 소유',
  ],
  배너형: [
    '배너 캠페인 관리에 등록된 배너 소재만 불러와 노출',
    '소재·문구·랜딩은 배너 캠페인이 소유',
    '단일형=배너 1개 / 스와이프형=여러 배너 묶음',
  ],
  '업무 진입형': [
    '화면 진입 메뉴·바로가기를 노출',
    '카테고리형·리스트형=메뉴 항목(아이콘·라벨·링크) 반복',
    '프로필형·상태 안내형=고객 상태별 단일 카드',
    '이름·등급 등 값은 런타임 고객 정보',
  ],
  '콘텐츠 안내형': [
    '콘텐츠 원장에 등록된 콘텐츠만 불러와 노출',
    '영화·공연·이용 가이드 등',
    '제목·설명·랜딩은 콘텐츠 원장이 소유(불러오기로 교체)',
  ],
  바코드형: [
    '멤버십 바코드 영역만 노출',
    '바코드 값은 런타임 발급',
  ],
};
export function cornerTypeSourceNote(cornerType: string): string[] {
  return (CORNER_TYPE_SOURCE_NOTE as Record<string, string[]>)[cornerType] ?? [];
}

// ── 표시명 통일(2026-09) — 저장값(typeDetail)은 유지하고 화면 표기만 '형태 기준'으로 정리. ──
//  콘텐츠 이름(카테고리 탭·바코드…)을 형태명(탭형·바코드형…)으로. 매처/DB는 원값 그대로라 안전.
const LAYOUT_LABEL: Record<string, string> = {
  // 상단 이미지형(2026-11-17): 배너 옵션 폐지 → '+배너'를 '상단 이미지형'으로 표기. 저장값 '가로형+배너'·'세로형+배너'는 유지(미리보기 배너는 저장값 기준).
  '가로형+배너': '가로형(상단 이미지형)',
  '세로형+배너': '세로형(상단 이미지형)',
  // 카테고리형+배너(혜택형 benefitMap의 내부 저장값) — 카테고리형에는 배너를 붙이지 않는다(2026-11-17 규칙). 표기에서 '+배너'를 떼고 카테고리형으로만(2026-11-26 사용자 요청). 미리보기 배너 판정은 원본 저장값 기준이라 영향 없음.
  '세로형(카테고리형)+배너': '세로형(카테고리형)',
  '가로형(카테고리형)+배너': '가로형(카테고리형)',
  // 혜택형 전용 배열(2026-11-19): 세로 단일 상품 썸네일 카드.
  '세로형(상품카드)': '상품 카드형(세로)',
  // 업무 진입형 배열 표기(2026-11-30 사용자 요청): 카테고리형 → 퀵메뉴형으로 워딩 변경. 저장값 '카테고리 탭'은 유지.
  '카테고리 탭': '퀵메뉴형',
  // 탭형 → 퀵메뉴형(2026-11-26 사용자 요청). 저장값 '탭형'은 유지, 표기만.
  '탭형': '퀵메뉴형',
  '메뉴 리스트': '리스트형',
  '아이콘/이미지형': '상태 안내형',
  '바코드': '바코드형',
  // 레거시 cornerLayout/배열 표기 → 코너 유형 관리 배열명으로 정규화(2026-11-05 사용자 요청: 빌더·코너 유형 관리 라벨 통일).
  '가로 SWIPE형': '가로형',
  '가로 Swipe형': '가로형',
  '세로 리스트형': '세로형',
  '세로형(카테고리탭)': '세로형',
  '세로형(탭)': '세로형',
  // 배너형 배열 표기 = 단수형/복수형(2026-11-30 사용자 요청: 스와이프형 → 복수형, 배너 단일형 → 단수형). 저장값('배너 단일형'·'스와이프형')은 유지. '스와이프형'을 layoutLabel로 부르는 곳은 배너형뿐(퀵메뉴 CYW001은 raw 표기라 영향 없음).
  '배너 단일형': '단수형',
  '단일형': '단수형',
  '스와이프형': '복수형',
  '이미지형': '단수형',
  '이미지형/빅배너': '단수형',
  '빅배너': '단수형',
  '팝업배너형': '단수형',
  '텍스트배너': '단수형',
  '스몰배너': '단수형',
};
export function layoutLabel(detail?: string | null): string {
  if (!detail) return '';
  return LAYOUT_LABEL[detail] ?? detail;
}

// ── 한/영 병기(2026-09-28) — 유형·배열을 한국어(영어)로 함께 표기. 저장값은 그대로. ──
export const CORNER_TYPE_EN: Record<string, string> = {
  '상품형': 'Product',
  '배너형': 'Banner',
  '혜택·오퍼형': 'Benefit·Offer',
  '업무 진입형': 'Quick Entry',
  '콘텐츠 안내형': 'Content',
  '바코드형': 'Barcode',
  '개인화 추천형': 'Personalized',
};
// 배열(레이아웃) 영문 — 저장 원값 기준(표시 라벨도 함께 매핑해 안전).
const LAYOUT_EN: Record<string, string> = {
  '가로형': 'Horizontal', '가로형(2.5배열)': 'Horizontal (2.5)', '가로형(1.5배열)': 'Horizontal (1.5)',
  '세로형': 'Vertical', '세로형(카테고리탭)': 'Vertical (Tab)', '세로형(탭)': 'Vertical (Tab)',
  '가로형+배너': 'Horizontal (Top Image)', '세로형+배너': 'Vertical (Top Image)', '세로형+칩': 'Vertical + Chip',
  // 카테고리형 — 상품형·혜택오퍼형 신규 배열(2026-11-06).
  '가로형(카테고리형)': 'Horizontal (Category)', '세로형(카테고리형)': 'Vertical (Category)',
  '그리드형': 'Grid', '단일강조(1.5배열)': 'Single (1.5)', '단일 상품': 'Single', '단일강조': 'Single',
  // 업무진입형 '카테고리 탭'(구 칩형) → Category(2026-11-06 사용자 요청).
  '카테고리 탭': 'Quick Menu', '탭형': 'Tab', '메뉴 리스트': 'List', '리스트형': 'List', '메뉴형': 'Menu',
  '아이콘/이미지형': 'Card', '카드형': 'Card', '프로필형': 'Profile', '카테고리형': 'Category',
  '바코드': 'Barcode', '바코드형': 'Barcode', '이미지형': 'Image', '텍스트 고지형': 'Text Notice',
  '배너 단일형': 'Single', '단일형': 'Single', '스와이프형': 'Swipe',
  '가로형(무비)': 'Horizontal (Movie)', '상태 리스트형': 'Status Card',
  '칩형(ChipHome)': 'ChipHome', '칩형(ChipContents)': 'ChipContents', '칩형(ChipFilter)': 'ChipFilter', '칩형(ChipPage)': 'ChipPage', '칩형': 'Category',
};

export function cornerTypeEn(base?: string | null): string {
  return base ? (CORNER_TYPE_EN[base] ?? '') : '';
}
// 배열 영문 — 원값 또는 표시라벨 어느 쪽이 와도 매핑. 못 찾으면 빈 문자열.
export function layoutEn(detail?: string | null): string {
  if (!detail) return '';
  return LAYOUT_EN[detail] ?? LAYOUT_EN[layoutLabel(detail)] ?? '';
}
// "한국어 (English)" 병기 — 유형/배열 공용. 영문 없으면 한국어만.
export function cornerTypeBi(base?: string | null): string {
  const en = cornerTypeEn(base);
  return en ? `${base} (${en})` : (base ?? '');
}
export function layoutBi(detail?: string | null): string {
  const ko = layoutLabel(detail);
  const en = layoutEn(detail);
  return en ? `${ko} (${en})` : ko;
}
// 컴포넌트 표시명 — 정책명(선택형)은 유지하되, 애매한 '선택형'은 화면에서 '선택형(탭·메뉴)'로 명확히.
const COMPONENT_LABEL: Record<string, string> = { '선택형': '선택형(탭·메뉴)' };
export function componentLabel(c?: string | null): string {
  if (!c) return '';
  return COMPONENT_LABEL[c] ?? c;
}

// ── 3단 계층 ③: 구성 컴포넌트 유형(②) → 배열/레이아웃 상세 SSOT ──
//  코너 유형(①) → CORNER_COMPONENT_MAP → 컴포넌트 유형(②) → 여기 → 배열 상세(③).
//  같은 '상품형'이라도 ①(상품 코너 자체)과 ②(다른 코너 안 상품 모듈)는 계층이 다르며,
//  배열 상세는 언제나 ②(컴포넌트) 기준으로 정한다. (예: 콘텐츠 안내형 · 상품형 · 단일강조(1.5배열))
//  어휘는 CORNER_TYPE_DETAILS / LAYOUT_DETAILS_BY_FAMILY와 동일하게 유지(임의 문자열 금지).
export const COMPONENT_LAYOUT_DETAILS: Record<ComponentType, readonly string[]> = {
  // 빅배너는 배열이 아니라 '구분자'(bigBanner)로 분리 → 여기엔 순수 배열만 둔다.
  상품형: ['가로형(2.5배열)', '세로형', '단일강조(1.5배열)', '세로형(카테고리탭)', '그리드형', '단일 상품'],
  배너형: ['배너 단일형', '스와이프형', '이미지형', '이미지형/빅배너', '팝업배너형', '띠배너형', '텍스트배너'],
  정보형: ['아이콘/이미지형', '금액형', '사용량형', '카드형', '리스트형', '프로필형', '바코드', '고지형'],
  행동형: ['버튼형', '메뉴 리스트', '고정형(탭)', '바로가기'],
  혜택형: ['혜택 카드', '세로형', '그리드형', '쿠폰형'],
  선택형: ['칩형(ChipContents)', '칩형(ChipFilter)', '칩형(ChipPage)', '카테고리 탭', '메뉴 리스트'],
};
export function componentLayoutDetails(componentType?: string | null): readonly string[] {
  if (!componentType) return [];
  return (COMPONENT_LAYOUT_DETAILS as Record<string, readonly string[]>)[componentType] ?? [];
}
// 코너 유형(①) → 담을 수 있는 컴포넌트 유형(②) 후보 (CORNER_COMPONENT_MAP 그대로)
export function componentTypesForCorner(cornerType: string): readonly ComponentType[] {
  return (CORNER_COMPONENT_MAP as Record<string, readonly ComponentType[]>)[cornerType] ?? [];
}

/**
 * 역방향 조회: 이 Component 유형을 담을 수 있는 Corner 유형 목록.
 * Component.allowedCornerTypes 체크박스에서 "고를 수 있는" 후보를 이걸로 제한한다
 * (PI-DSP-CMP-003을 넘어서는 값은 애초에 못 고르게 한다).
 */
export function cornerTypesForComponent(componentType: ComponentType): CornerType[] {
  return CORNER_TYPES.filter((ct) => CORNER_COMPONENT_MAP[ct].includes(componentType));
}

// ── 전시 상태 10단계 (ST-DSP-001 ~ 010) ────────────────────
// key = DB 저장값(Template.status). code = 정책서 상태 코드. label = 화면 표기.
export const DISPLAY_STATUSES = [
  { key: 'DRAFT', code: 'ST-DSP-001', label: '초안 작성중' },
  { key: 'REVIEW', code: 'ST-DSP-002', label: '검수 대기' },
  { key: 'REJECTED', code: 'ST-DSP-003', label: '수정 필요' },
  { key: 'APPROVED', code: 'ST-DSP-004', label: '승인 완료' },
  { key: 'SCHEDULED', code: 'ST-DSP-005', label: '예약 대기' },
  { key: 'PUBLISHED', code: 'ST-DSP-006', label: '게시 중' },
  { key: 'SUSPENDED', code: 'ST-DSP-007', label: '게시 중지' },
  { key: 'ENDED', code: 'ST-DSP-008', label: '종료' },
  { key: 'ROLLED_BACK', code: 'ST-DSP-009', label: '롤백 완료' },
  { key: 'PERSONALIZATION_LIMITED', code: 'ST-DSP-010', label: '개인화 제한' },
] as const;

export type DisplayStatusKey = (typeof DISPLAY_STATUSES)[number]['key'];

export const DISPLAY_STATUS_LABEL: Record<DisplayStatusKey, string> = Object.fromEntries(
  DISPLAY_STATUSES.map((s) => [s.key, s.label]),
) as Record<DisplayStatusKey, string>;

// 허용 상태 전이 (정책서 "마. 상태 전이표"). 워크플로우 로직(Phase 4)에서 사용.
export const DISPLAY_STATUS_TRANSITIONS: Record<DisplayStatusKey, DisplayStatusKey[]> = {
  DRAFT: ['REVIEW'],
  REVIEW: ['APPROVED', 'REJECTED'],
  REJECTED: ['REVIEW'],
  APPROVED: ['SCHEDULED', 'PUBLISHED'], // 예약 또는 즉시 게시
  SCHEDULED: ['PUBLISHED', 'REJECTED'], // 도래 시 게시, 충돌 발견 시 수정 필요로 회귀
  PUBLISHED: ['ENDED', 'SUSPENDED', 'PERSONALIZATION_LIMITED'],
  SUSPENDED: ['ROLLED_BACK'], // Draft/Review/Rejected로는 롤백 불가 (PI-DSP-RBK-002)
  ENDED: [],
  ROLLED_BACK: ['REVIEW'], // 롤백 후 수정본을 재검수 대상으로
  PERSONALIZATION_LIMITED: ['PUBLISHED'], // 제한 만료/해제 시 복귀
};

// ── Container 유형 / 상태 ───────────────────────────────────
export const CONTAINER_TYPES = ['MAIN', 'MENU', 'CURATION', 'BENEFIT'] as const;
export type ContainerType = (typeof CONTAINER_TYPES)[number];

export const CONTAINER_STATUSES = ['active', 'inactive'] as const;
export type ContainerStatus = (typeof CONTAINER_STATUSES)[number];

// 컨테이너 승인 상태 — 승인 공통(BO-MNG-COMM-PG001) 6종(2026-12-15 Figma 컨테이너 SB 정렬). 전시(active/inactive)와 별개.
//  스테이징 저장=임시저장(DRAFT), 상용 저장=저장완료(SAVED) → 승인 요청=승인대기(REVIEW) → 승인완료/승인반려, 승인대기에서 요청 취소=요청취소(CANCELED).
export const CONTAINER_APPROVAL_STATUSES = [
  { key: 'DRAFT', label: '임시저장' },
  { key: 'SAVED', label: '저장완료' },
  { key: 'REVIEW', label: '승인대기' },
  { key: 'APPROVED', label: '승인완료' },
  { key: 'REJECTED', label: '승인반려' },
  { key: 'CANCELED', label: '요청취소' },
] as const;
export type ContainerApprovalStatusKey = (typeof CONTAINER_APPROVAL_STATUSES)[number]['key'];
export const CONTAINER_APPROVAL_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  CONTAINER_APPROVAL_STATUSES.map((s) => [s.key, s.label]),
);
// 허용 전이: 저장완료/요청취소/승인반려 → 승인대기 → 승인완료/승인반려/요청취소. 수정 저장 시 저장완료(상용)·임시저장(스테이징)으로.
export const CONTAINER_APPROVAL_TRANSITIONS: Record<string, ContainerApprovalStatusKey[]> = {
  DRAFT: ['REVIEW', 'SAVED'],
  SAVED: ['REVIEW'],
  CANCELED: ['REVIEW'],
  REVIEW: ['APPROVED', 'REJECTED', 'CANCELED'],
  REJECTED: ['REVIEW', 'SAVED'],
  APPROVED: ['DRAFT', 'SAVED'],
};

// ── 컨테이너 폐기(삭제 대체) 승인 상태 ──
// 물리 삭제 대신 '폐기'를 승인받는다. null(정상) → REVIEW(폐기 승인 대기) → RETIRED(폐기 완료). 반려 시 null 복귀.
export const CONTAINER_RETIRE_STATUS_LABEL: Record<string, string> = {
  REVIEW: '폐기 승인 대기',
  RETIRED: '폐기됨',
};

// ── 코너 검수 워크플로우 상태 ─────────────────────────────
// 코너 단위 생성 → 검수 요청 → 승인/반려. 운영자는 "검수 요청"만 보내고,
// 승인/반려는 승인권자가 처리한다(정책서 PI-DSP-WFL-002). 반려 시 사유를 남긴다.
export const CORNER_REVIEW_STATUSES = [
  { key: 'DRAFT', code: 'ST-DSP-001', label: '초안 작성중' },
  { key: 'REVIEW', code: 'ST-DSP-002', label: '검수 대기' },
  { key: 'REJECTED', code: 'ST-DSP-003', label: '수정 필요' },
  { key: 'APPROVED', code: 'ST-DSP-004', label: '승인 완료' },
] as const;
export type CornerReviewStatusKey = (typeof CORNER_REVIEW_STATUSES)[number]['key'];
export const CORNER_REVIEW_STATUS_LABEL: Record<string, string> = Object.fromEntries(
  CORNER_REVIEW_STATUSES.map((s) => [s.key, s.label]),
);
// 검수 상태 뱃지 색 (전시 워크플로우 STATUS_COLOR와 톤 일치)
export const CORNER_REVIEW_STATUS_COLOR: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
  REVIEW: 'bg-amber-100 text-amber-800 border-amber-200',
  REJECTED: 'bg-rose-100 text-rose-700 border-rose-200',
  APPROVED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};
// 허용 전이: 작성중/반려 → 검수 대기 → 승인 완료/수정 필요. 승인 후 수정 시 작성중 회귀.
export const CORNER_REVIEW_TRANSITIONS: Record<string, CornerReviewStatusKey[]> = {
  DRAFT: ['REVIEW'],
  REVIEW: ['APPROVED', 'REJECTED'],
  REJECTED: ['REVIEW'],
  APPROVED: ['DRAFT'],
};

// T우주 컨테이너 등록 화면 기준 (컨테이너정보 참고)
export const CONTAINER_KINDS = ['일반', '코너관리용'] as const; // 컨테이너 타입
export const CONTAINER_PLATFORMS = ['모바일', 'PC'] as const; // 플랫폼

// ── 재료(Atom/Component/Corner) 상태 = 사용/미사용 ──────────
// 10단계 워크플로우 상태는 Template에만 붙는다(Phase 1 결정). 재료는 라이브러리 자산이므로
// 사용(active)/미사용(inactive) 만 가진다.
export const MATERIAL_STATUSES = ['active', 'inactive'] as const;
export type MaterialStatus = (typeof MATERIAL_STATUSES)[number];

export const MATERIAL_STATUS_LABELS: Record<MaterialStatus, string> = {
  active: '사용',
  inactive: '미사용',
};
