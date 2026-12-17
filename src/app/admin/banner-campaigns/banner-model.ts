// 배너 캠페인 관리 공용 모델 — 서버·클라이언트 겸용 순수 함수(2026-12-17 Figma SB BO-AIM-DSP-PG501~504·463 정렬).
import type { TopMedia } from '@/lib/top-media';
import { bannerMedia, TOP_MEDIA_LABEL } from '@/lib/top-media';

// ── 유형 상세(배너 소재) 한 건. 저장 = BannerCampaign.typeDetails(JSON 배열) ──
export type BannerRowData = {
  type: string;               // 리스트형(=직접 만들기) · 이미지형 · 팝업배너형 · 위젯배너형
  detail: string;             // 규격 라벨. 노출 위치(Corner.layoutDetail)와 같은 문자열로 맞춘다
  useYn: boolean;
  altText?: string;
  imageUrl?: string;          // 이미지형 계열
  rightImageUrl?: string;     // 직접 만들기
  imageName?: string;
  topMedia?: TopMedia | null; // 작동 방식(이미지 업로드 · HTML 에디터 · 로띠 업로드)
  approved?: boolean;         // 승인완료된 버전에 포함된 소재 — 삭제할 수 없다
  bannerType?: string;        // DS 배너 유형 id
  title?: string; subtitle?: string; titleColor?: string; subColor?: string; bgColor?: string;
  titleBasic?: boolean; subBasic?: boolean; bgBasic?: boolean; // '기본 색상' 체크
  bgColor2?: string; bgType?: string; titleSize?: string; align?: string; imagePos?: string; imgSize?: string; imgShape?: string;
  badgeText?: string; badgeColor?: string; ctaText?: string; ctaColor?: string;
};

export const DIRECT = '리스트형'; // 저장값은 유지, 표기는 '직접 만들기'
export const BANNER_TYPES = [
  { v: DIRECT, label: '직접 만들기' }, { v: '이미지형', label: '이미지형' },
  { v: '팝업배너형', label: '팝업배너형' }, { v: '위젯배너형', label: '위젯배너형' },
];
export const isDirect = (type: string) => type === DIRECT || type === '텍스트형';
export const typeLabel = (type: string) => (isDirect(type) ? '직접 만들기' : type);
export const DIRECT_SIZE = '텍스트혼합 (672×124)';
// 규격 사이즈는 FO 설계 확정 후 반영(TBD). 위젯배너형은 규격 자체가 TBD.
export const SIZES: Record<string, string[]> = {
  이미지형: ['빅배너 (672×460)', '스몰배너 (672×324)', '띠배너 (702×156)'],
  팝업배너형: ['팝업배너 (702×600)'],
  위젯배너형: [],
};
export const MAX_ROWS = 10;
export const emptyRow = (type = DIRECT): BannerRowData => ({
  type, detail: isDirect(type) ? DIRECT_SIZE : '', useYn: true, altText: '', imageUrl: '', rightImageUrl: '', imageName: '', topMedia: null,
  bannerType: '', title: '', subtitle: '', titleColor: '#000000', subColor: '#000000', bgColor: '#FFFFFF',
  titleBasic: false, subBasic: false, bgBasic: false,
  bgType: 'solid', align: 'left', imagePos: 'right', imgSize: 'lg', imgShape: 'square', titleSize: 'lg', badgeText: '', ctaText: '',
});
export function parseRows(json: string | null | undefined): BannerRowData[] {
  try { const a = JSON.parse(json ?? ''); return Array.isArray(a) ? a : []; } catch { return []; }
}
/** 규격 문자열의 (가로×세로) */
export function sizeOf(detail?: string | null): { w: number; h: number } | null {
  const m = (detail ?? '').match(/(\d+)\s*[×xX*]\s*(\d+)/);
  return m ? { w: Number(m[1]), h: Number(m[2]) } : null;
}

// ── 승인 상태 5종 · 전시 상태 4종 ──
export const APPROVALS = [
  { v: 'draft', label: '저장완료', tone: 'info' }, { v: 'requested', label: '승인대기', tone: 'warning' }, { v: 'approved', label: '승인완료', tone: 'success' },
  { v: 'rejected', label: '승인반려', tone: 'negative' }, { v: 'cancelled', label: '요청취소', tone: 'neutral' },
] as const;
export const approvalOf = (s: string) => APPROVALS.find((a) => a.v === s) ?? APPROVALS[0];
export const EXPOSES = [
  { v: '전시중', tone: 'emphasis' }, { v: '전시예정', tone: 'info' }, { v: '전시종료', tone: 'neutral' }, { v: '전시중지', tone: 'warning' },
] as const;
/** 전시 상태 — 승인완료가 아니면 없음('-'). 종료 > 전시 여부 N(중지) > 시작 전(예정) > 전시중 */
export function exposeOf(c: { approvalStatus: string; exposeYn: boolean; publishStart: string | null; publishEnd: string | null }, now = Date.now()): string | null {
  if (c.approvalStatus !== 'approved') return null;
  if (c.publishEnd && new Date(c.publishEnd).getTime() < now) return '전시종료';
  if (!c.exposeYn) return '전시중지';
  if (c.publishStart && new Date(c.publishStart).getTime() > now) return '전시예정';
  return '전시중';
}

// ── 랜딩 ──  저장값: landingType(direct·product·event·none + page) · pageType(current·external + inapp)
export const LANDINGS = [
  { v: 'page', label: '페이지' }, { v: 'product', label: '상품' }, { v: 'event', label: '프로모션' }, { v: 'direct', label: '직접 입력' }, { v: 'none', label: '연결 안함' },
];
export const MOVES = [{ v: 'current', label: '화면 이동' }, { v: 'inapp', label: '앱 내 브라우저' }, { v: 'external', label: '외부 브라우저' }];
export const landingLabel = (v?: string | null) => LANDINGS.find((l) => l.v === (v ?? 'direct'))?.label ?? '-';
export const moveLabel = (v?: string | null) => MOVES.find((m) => m.v === v)?.label ?? '화면 이동';
/** 조회로 고른 항목은 '항목명 (ID)'. 예전 저장값 'ID (항목명)'은 순서만 바꿔 보여준다. */
export const landingText = (v?: string | null) => (v ?? '').replace(/^([A-Z]{2,}\d{4,}) \((.+)\)$/, '$2 ($1)');
export const landingId = (v?: string | null) => landingText(v).match(/\(([^()]+)\)$/)?.[1] ?? '';
export type PickItem = { id: string; name: string; kind: string; off?: string }; // off = 선택할 수 없는 사유(종료 · 미전시 등)
// 예시 데이터 — 공통 조회 팝업(BO-COMM-PU10 · PU14) 연동 시 교체.
export const PAGES: PickItem[] = [
  { id: 'PG000230', name: '쇼핑 홈', kind: 'T world' }, { id: 'PG000323', name: '전체 혜택', kind: 'T world' },
  { id: 'PG000310', name: 'T 멤버십', kind: 'T world' }, { id: 'PG000120', name: '요금제 추천', kind: 'T world' },
  { id: 'PG000500', name: '이벤트', kind: 'T world' }, { id: 'PG000420', name: '1:1 문의', kind: '고객지원' },
];
export const PRODUCTS: PickItem[] = [
  { id: 'PRD20260415001', name: '5G 다이렉트 34', kind: '요금제' }, { id: 'PRD20260415002', name: '5G 다이렉트 42', kind: '요금제' },
  { id: 'PRD20260415003', name: '5G 다이렉트 55', kind: '요금제', off: '판매 종료' }, { id: 'PRD20260415004', name: 'T 우주패스', kind: '구독' },
  { id: 'PRD20260415005', name: 'T day 혜택', kind: '혜택' }, { id: 'PRD20260415006', name: '휴대폰 보험', kind: '보험' },
  { id: 'PRD20260415007', name: '데이터 함께쓰기', kind: '부가서비스', off: '미전시' }, { id: 'PRD20260415008', name: '로밍 onePass', kind: '로밍' },
  { id: 'PRD20260415009', name: 'T 멤버십', kind: '멤버십' }, { id: 'PRD20260415010', name: '결합할인', kind: '결합상품' },
];

// ── 일시 표기(초 단위 없음) ──
const pad = (n: number) => String(n).padStart(2, '0');
export function fmtDT(v?: string | null): string {
  if (!v) return '-';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '-' : `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export const fmtPeriod = (s?: string | null, e?: string | null) => (s || e ? `${fmtDT(s)} ~ ${e ? fmtDT(e) : '종료일 없음'}` : '-');

// ── 저장 값 ──
export type BannerPayload = {
  title: string; memo: string; exposeYn: boolean; publishStart: string | null; publishEnd: string | null;
  landingType: string; landingUrl: string; pageType: string; rows: BannerRowData[];
};
export const SAVE_MAX_BYTES = 3.5 * 1024 * 1024; // 저장 요청 한도(4MB, next.config) 안쪽

// ── 변경 내용 — 이력 changeNote에 '항목::수정 전::수정 후' 줄로 남긴다 ──
export type ChangeDiff = { item: string; before: string; after: string };
export function parseChanges(note?: string | null): ChangeDiff[] {
  return (note ?? '').split(/\r?\n/).map((l) => l.split('::').map((x) => x.trim())).filter((p) => p.length === 3 && p[0]).map(([item, before, after]) => ({ item, before, after }));
}
export const changesToNote = (d: ChangeDiff[]) => d.map((c) => `${c.item}::${c.before}::${c.after}`).join('\n');
const one = (v?: string | null) => (v ?? '').replace(/\s*\n\s*/g, ' ').replace(/::/g, ':').trim() || '-';
const yn = (v: boolean) => (v ? 'Y' : 'N');
const imageName = (r: BannerRowData) => {
  const m = bannerMedia(r);
  if (m) return `${TOP_MEDIA_LABEL[m.mode!]}${m.mode === 'lottie' && m.lottie ? ` ${m.lottie.name}` : ''}`;
  const u = isDirect(r.type) ? r.rightImageUrl : r.imageUrl;
  return u ? r.imageName || (u.startsWith('data:') ? '등록된 이미지' : u.split('/').pop() ?? '') : '-';
};
const imageKey = (r: BannerRowData) => JSON.stringify([bannerMedia(r), isDirect(r.type) ? r.rightImageUrl || '' : r.imageUrl || '']);
export function diffBanner(a: BannerPayload, b: BannerPayload): ChangeDiff[] {
  const out: ChangeDiff[] = [];
  const add = (item: string, x: string, y: string) => { if (x !== y) out.push({ item, before: x, after: y }); };
  add('배너 캠페인명', one(a.title), one(b.title));
  add('비고', one(a.memo), one(b.memo));
  add('전시 여부', yn(a.exposeYn), yn(b.exposeYn));
  add('전시 기간', fmtPeriod(a.publishStart, a.publishEnd), fmtPeriod(b.publishStart, b.publishEnd));
  add('이동 경로', landingLabel(a.landingType), landingLabel(b.landingType));
  add('경로 상세', one(landingText(a.landingUrl)), one(landingText(b.landingUrl)));
  add('이동 방식', moveLabel(a.pageType), moveLabel(b.pageType));
  for (let i = 0; i < Math.max(a.rows.length, b.rows.length); i += 1) {
    const x = a.rows[i]; const y = b.rows[i]; const n = `배너 소재 ${i + 1}`;
    const name = (r: BannerRowData) => `${typeLabel(r.type)} ${r.detail}`.trim();
    if (!x || !y) { out.push({ item: n, before: x ? name(x) : '-', after: y ? name(y) : '삭제' }); continue; }
    add(`${n} 유형`, typeLabel(x.type), typeLabel(y.type));
    add(`${n} 규격`, one(x.detail), one(y.detail));
    add(`${n} 사용 여부`, yn(x.useYn !== false), yn(y.useYn !== false));
    if (isDirect(y.type)) {
      add(`${n} 메인 타이틀`, one(x.title), one(y.title)); add(`${n} 서브 타이틀`, one(x.subtitle), one(y.subtitle));
      add(`${n} 메인 타이틀 색상`, one(x.titleColor).toUpperCase(), one(y.titleColor).toUpperCase()); add(`${n} 서브 타이틀 색상`, one(x.subColor).toUpperCase(), one(y.subColor).toUpperCase());
      add(`${n} BG 컬러`, one(x.bgColor).toUpperCase(), one(y.bgColor).toUpperCase());
    }
    if (imageKey(x) !== imageKey(y)) { const p = imageName(x); const q = imageName(y); out.push({ item: `${n} 이미지`, before: one(p), after: p === q ? `${one(q)} (교체)` : one(q) }); }
    add(`${n} 대체 텍스트`, one(x.altText), one(y.altText));
  }
  return out;
}
/** 승인본 이후 여러 번 저장한 변경을 항목별로 합친다 — 최초 '수정 전' + 마지막 '수정 후'. 원래 값으로 돌아간 항목은 뺀다. */
export function mergeChanges(list: ChangeDiff[][]): ChangeDiff[] {
  const m = new Map<string, ChangeDiff>();
  for (const d of list.flat()) m.set(d.item, { ...d, before: m.get(d.item)?.before ?? d.before });
  return [...m.values()].filter((d) => d.before !== d.after);
}
