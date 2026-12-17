'use client';

/**
 * 전시화면 관리 (테스트) — 주문 프로세스 등록(order3-create) 레이아웃을 전시 데이터로 이식.
 *  좌: 미리보기(디바이스, 고정) · 우: 기본 정보(폼) + 템플릿 구성(카드>코너 2단) + 구성 검증 · 하단 고정 액션 바.
 *  실제 혜택 홈 등 Container·Template·Corner 를 채운다. 배치·노출 테스트용(코너 추가/저장은 데모).
 *  레퍼런스: https://nc-channel.vercel.app/order3-create.html (2026-10-20 사용자 요청).
 */
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { addCornersFromTypes, reorderTestCorners, setTestCornerZone, removeCornerFromTemplate, renameCorner, savePersonalSlots, patchTestCornerContent, setTestCornerVisible, saveBuilderTemplateMeta } from './actions';
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DeviceFrame, CornerBlock, BannerCard, type PreviewComponent, type PreviewCorner } from '@/components/preview/blocks';
import { BenefitPreviewCard, benefitDesignKey, benefitItemPh } from '@/components/preview/benefit-card';
import { RecQueryCard } from '@/components/preview/rec-query-card';
import { BannerShellPreview } from '@/components/preview/banner-shell-preview';
import { MainHomeOfferCard } from '@/components/preview/main-home-card';
import { benefitTypes, canPersonalize, cornerAttrSpec, sbPreviewSrc } from '@/lib/benefit-corner-types';
import { BenefitCornerPreview } from '@/app/admin/corner-types/benefit-corner-preview';
import { PreviewImage } from '@/components/preview/preview-image';
import { compositionToPreviewCorner, chipIconForLabel } from '@/components/preview/composition-preview';
import { FieldRow } from '@/components/ops-ui';
import { LottieView } from '@/components/preview/top-media';
import { parseLottie, topMediaIssues, TOP_MEDIA_LABEL, TOP_MEDIA_MAX_BYTES, type TopMedia, type TopMediaMode } from '@/lib/top-media';
import { HtmlEditor } from './html-editor';
import { cornerTypeChipClass, cornerTypeDisplay, layoutLabel, displayLayout, cornerFieldSpec, ZONE_META, ZONE_RANK, type Zone } from '@/lib/display-taxonomy';
import { persoOptionsFor } from '@/lib/personalization-options';
import { PRESET_SHAPE_GROUPS } from '@/lib/preset-shape-groups';
import { presetDesignName } from '@/components/preview/preset-design-card';
import { ChevronRight, ChevronDown, GripVertical, X, Plus, Minus, Maximize2, Copy, Pencil, ShieldCheck, EyeOff, Lock, Trash2, Sparkles, UserCog, Search, Link2, Check, ImageIcon, Info, AlertTriangle, Barcode, ArrowRight, LayoutGrid, Ticket } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

// 아이템 아이콘 — 'lucide:<Name>'은 벡터 아이콘, 그 외는 실제 이미지(포스터·로고). 2026-11-05 사용자 요청(메뉴 아이콘을 텍스트에 맞는 벡터로).
function ItemIcon({ src, brand, iconClass = 'h-4 w-4', imgClass = 'h-5 w-5 object-contain' }: { src?: string | null; brand?: string | null; iconClass?: string; imgClass?: string }) {
  // 로고 파일이 없는 제휴 브랜드 = 브랜드 색/이니셜 타일로 폴백(회색 아이콘 대신, 2026-11-09 사용자 요청). brand 지정 시만.
  if (!src || src.startsWith('icon:')) {
    if (brand && brand.trim()) return <PreviewImage src={null} brand={brand} className={cn('h-full w-full', imgClass?.includes('object') ? '' : '')} />;
    return <ImageIcon className={iconClass} />;
  }
  if (src.startsWith('lucide:')) {
    // 아웃라인(보더) 대신 'fill 아이콘'으로 — 미리보기 칩의 보라 채운 아이콘과 같은 느낌(2026-11-05 사용자 요청).
    const Cmp = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string; fill?: string; strokeWidth?: number }>>)[src.slice(7)] ?? ImageIcon;
    return <Cmp className={iconClass} fill="currentColor" strokeWidth={1.25} />;
  }
  // 미리보기 칩 아이콘(퀵메뉴) — 인라인 SVG 마크업이면 그대로.
  if (src.includes('<svg')) return <span className={cn('inline-flex', iconClass)} aria-hidden dangerouslySetInnerHTML={{ __html: src }} />;
  // 실제 이미지 — 파일이 없으면(404) 브랜드 타일/슬러그로 폴백(PreviewImage).
  return <PreviewImage src={src} alt="" brand={brand} className={imgClass} />;
}

// 보조 설명(hint)을 라벨 옆 ⓘ 툴팁으로 — 인라인 문구 대신(2026-11-05 사용자 요청, 코너 유형 관리와 동일). DS tooltip 토큰.
function Tip({ text }: { text: string }) {
  return (
    <span className="group/tip relative inline-flex shrink-0 align-middle" onClick={(e) => e.stopPropagation()}>
      <Info className="h-3.5 w-3.5 cursor-help text-[var(--ink4)] transition group-hover/tip:text-[var(--ink2)]" />
      <span role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-30 mt-1.5 hidden w-max max-w-[240px] -translate-x-1/2 whitespace-normal break-keep rounded-[8px] bg-[#fcfcfd] px-3 py-2 text-left text-[11px] font-normal leading-relaxed text-[var(--ink2)] shadow-[0_0_8px_-2px_#0000001f] ring-1 ring-black/5 group-hover/tip:block">
        {text}
      </span>
    </span>
  );
}
import type { ProcessData, PTemplate, PCorner, LibCorner } from './process-data';
import type { ProductOption } from '../corner-types/corner-type-core';
import { seedCategories, isPageExposed, type MenuPage } from '@/lib/menu/model';
import { BENEFIT_PROGRAMS, programToOptions, autoBadge, ledgerTagsByTitle, type BenefitProgram } from '@/lib/benefit-programs';

const EXPOSE_OPTS = ['항상 노출', '조건 노출', '로그인 시 노출', '비로그인 시 노출', '미노출'];

// 코너 '채우기 → 불러오기' 카탈로그 — 유형별(상품형=상품, 혜택·오퍼형=혜택). ProcessBuilder가 Provider로 내려준다(2026-10-28 사용자 요청).
const ProductCatalogCtx = React.createContext<Record<string, ProductOption[]>>({});
// ③ 채우기 아이템(칩형 메뉴 등) — 아이콘·텍스트·링크를 '불러오기(메뉴에서 한 번에)' 또는 '직접입력'으로 채운다(2026-11-05 사용자 요청).
// linkType — 이동 링크를 '내부(앱 내 노출)'로 띄울지 '외부(아웃링크, 외부 브라우저)'로 띄울지. 과금 팝업 호출 기준(2026-11-10 회의: 내부=비과금·외부=과금, 미등록 링크는 과금). 기본 외부.
type FillItem = { id: string; label: string; icon?: string | null; link?: string; linkType?: 'internal' | 'external'; sub?: string; mode: 'direct' | 'load'; priority?: '필수' | '후보'; btnLabel?: string; cat?: string; tag?: string; price?: string; rec?: boolean };
const EMPTY_ITEMS: FillItem[] = [];
const APPEND_LOAD = '__append__'; // '메뉴 추가' = 카탈로그에서 골라 현재 메뉴에 덧붙이기(2026-10-28 사용자 요청)
// 한글 조사 — 받침 유무로 이/가·은/는을 붙인다(유형별 itemWord가 '미션'·'혜택'·'이벤트' 등으로 달라 하드코딩 불가, 2026-12-04 사용자). 비-한글(FAQ 등)은 받침 없음으로 처리.
const hasJongseong = (w: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : false; };
const withIGa = (w: string) => w + (hasJongseong(w) ? '이' : '가');
const withEunNeun = (w: string) => w + (hasJongseong(w) ? '은' : '는');
// 라벨 → 딥링크 슬러그(링크를 비워두지 않고 세트로 채우기용, 2026-11-05 사용자 요청). 한글/영숫자 유지, 나머지는 '-'.
const slugLink = (s: string) => (s || '').trim().toLowerCase().replace(/[^\w가-힣]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'item';

// AI 추천(데모) — 혜택 문구가 비어 있거나 매핑 안 된 경우, 브랜드·카테고리에 맞는 '원본' 혜택 문구를 하나씩 생성(2026-11-10 사용자 요청).
//  ※ 실제 브랜드 슬로건/카피 복제가 아니라, 카테고리 특성에 맞춘 일반 혜택 문구 템플릿. 운영자가 보고 다듬는 '초안' 용도.
const AI_BENEFIT_POOL: Record<string, string[]> = {
  '카페': ['시즌 음료 2,000원 할인', '아메리카노 사이즈업 무료', '음료 2잔 주문 시 1잔 무료', '1,000원당 100원 적립', '디저트 세트 15% 할인'],
  '아이스크림': ['싱글레귤러 1,000원 할인', '파인트 20% 할인', '2개 구매 시 1개 무료', '멤버십 결제 10% 적립'],
  '베이커리': ['오늘의 빵 20% 할인', '1만원 이상 1,000원 즉시 할인', '시그니처 메뉴 1+1', '케이크 예약 10% 할인', '멤버십 적립 2배'],
  '외식': ['전 메뉴 10% 즉시 할인', '2인 세트 15% 할인', '디저트 메뉴 무료 제공', '식사 금액 5% 적립', '평일 런치 20% 할인'],
  '피자·치킨': ['라지 피자 30% 할인', '사이드 메뉴 무료 추가', '1+1 교환 쿠폰', '배달비 무료', '세트 주문 시 음료 증정'],
  '쇼핑': ['첫 구매 10% 쿠폰', '3만원 이상 3,000원 할인', '멤버십 적립 2배', '무료 배송 쿠폰', '시즌 특가 최대 50%'],
  '문화생활': ['영화 예매 2,000원 할인', '전시 관람권 30% 할인', '2인 예매 시 팝콘 무료', '주말 공연 10% 할인', '멤버십 우선 예매'],
  '교통': ['대여 요금 15% 할인', '첫 이용 5,000원 할인', '주중 최대 20% 할인', '포인트 2배 적립', '편도 이용권 10% 할인'],
  '편의점': ['1,000원당 100원 할인', '행사 상품 1+1', '도시락 10% 할인', '멤버십 포인트 적립', '음료 2+1 쿠폰'],
};
const AI_BENEFIT_DEFAULT = ['멤버십 전용 10% 할인', '첫 이용 2,000원 할인', '1+1 혜택 쿠폰', '결제 금액 5% 적립', '시즌 한정 특가', '2인 이용 시 추가 혜택'];
function aiBenefitCopy(category: string | null | undefined, seed: number): string {
  const key = Object.keys(AI_BENEFIT_POOL).find((k) => (category ?? '').includes(k));
  const pool = (key && AI_BENEFIT_POOL[key]) || AI_BENEFIT_DEFAULT;
  return pool[((seed % pool.length) + pool.length) % pool.length];
}

// 코너 타이틀 AI 추천 — 코너 유형(+활성 카테고리)에 맞는 영역 제목 초안을 하나씩 생성(2026-11-10 사용자 요청).
// 코너 타이틀은 코너 구성(운영자 소유) 영역이라 CVM이 주는 값이 아니다 → 운영자용 초안 도우미. 매핑된 아이템과 무관한 '영역 이름'을 빠르게 잡는 용도.
const AI_CORNER_TITLE_POOL: Record<string, string[]> = {
  '상품형': ['지금 딱 맞는 추천 상품', '이번 달 인기 상품', '나를 위한 맞춤 추천', '놓치면 아쉬운 특가', '요즘 많이 찾는 상품'],
  '혜택·오퍼형': ['나를 위한 맞춤 혜택', '이번 주 놓치면 아쉬운 혜택', '오늘의 멤버십 혜택', '지금 받을 수 있는 혜택', '자주 가는 곳 할인'],
  '혜택형': ['나를 위한 맞춤 혜택', '오늘의 멤버십 혜택', '지금 받을 수 있는 혜택', '자주 가는 곳 할인'],
  '배너형': ['지금 주목할 소식', '이번 주 기획전', '놓치지 마세요', '한정 기간 이벤트'],
  '콘텐츠 안내형': ['지금 뜨는 콘텐츠', '취향 저격 추천', '이번 주 인기작', '오늘의 추천 콘텐츠'],
  '업무 진입형': ['자주 쓰는 메뉴', '바로가기', '많이 찾는 서비스', '빠른 업무 처리'],
};
const AI_CORNER_TITLE_DEFAULT = ['맞춤 추천 영역', '이번 주 추천', '지금 주목할 소식', '나를 위한 추천'];
function aiCornerTitle(cornerType: string, category: string | null | undefined, seed: number): string {
  const pool = AI_CORNER_TITLE_POOL[cornerType] || AI_CORNER_TITLE_DEFAULT;
  const base = pool[((seed % pool.length) + pool.length) % pool.length];
  // 카테고리 칩이 켜져 있으면 '카페 추천 혜택'처럼 앞에 카테고리를 붙여 더 구체적인 초안으로.
  const catKey = category && Object.keys(AI_BENEFIT_POOL).find((k) => category.includes(k));
  return catKey ? `${category} 맞춤${cornerType === '상품형' ? ' 상품' : ' 혜택'}` : base;
}

// 이동 링크 행 — 링크는 원장/캠페인에 '연결된' 값이라 기본 읽기 전용, '수정'을 눌러야 편집(2026-11-10 사용자 요청: 문구는 열어두고 수정은 링크에만).
//  모듈 스코프 컴포넌트로 둬 입력 중 리마운트(IME) 방지.
function LinkEditRow({ link, editing, onToggle, onChange, source, locked }: { link?: string | null; editing: boolean; onToggle: () => void; onChange: (v: string) => void; source: '캠페인' | '원장' | '콘텐츠'; locked?: boolean }) {
  // locked = 수정 자체 불가(콘텐츠 안내형=iframe 연결). 읽기 전용 표시만, 수정 버튼 없음.
  if (locked) {
    return (
      <div className="flex h-[28px] min-w-0 items-center gap-1 rounded-[6px] bg-[var(--th)] px-2 text-[12px] text-[var(--ink3)]" title="연결 링크 — 콘텐츠 연결(iframe)이라 수정 불가">
        <Link2 className="h-3 w-3 shrink-0 text-[var(--ink4)]" />
        <span className="min-w-0 flex-1 truncate">{link || '연결 링크 (콘텐츠 연결)'}</span>
        <span className="shrink-0 rounded-[4px] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink4)]">콘텐츠 연결</span>
      </div>
    );
  }
  if (editing) {
    return (
      <div className="flex h-[28px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--ac)] px-2" title="이동 링크(랜딩)">
        <Link2 className="h-3 w-3 shrink-0 text-[var(--ac)]" />
        <input value={link ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="이동 링크" autoFocus className="h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none" />
        <button type="button" onClick={onToggle} title="편집 잠금" className="flex shrink-0 items-center gap-0.5 rounded-[4px] bg-[var(--ac2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ac)]"><Check className="h-3 w-3" /> 완료</button>
      </div>
    );
  }
  return (
    <div className="flex h-[28px] min-w-0 items-center gap-1 rounded-[6px] bg-[var(--th)] px-2 text-[12px] text-[var(--ink3)]" title={`이동 링크 — ${source}에서 연결됨(수정하려면 '수정')`}>
      <Link2 className="h-3 w-3 shrink-0 text-[var(--ink4)]" />
      <span className="min-w-0 flex-1 truncate">{link || `이동 링크 (${source}에서 연결)`}</span>
      <button type="button" onClick={onToggle} title="링크 수정" className="flex shrink-0 items-center gap-0.5 rounded-[4px] border border-[var(--line2)] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink3)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Pencil className="h-3 w-3" /> 수정</button>
    </div>
  );
}

// 배너·칩·CTA 옵션 토글 → 선택 코너 미리보기에 반영(코너 유형 미리보기와 동일, 2026-11-05 사용자 요청).
// CTA On이면 버튼 라벨은 입력값, 비어 있으면 무조건 'CTA'를 기본으로 박는다(2026-11-05 사용자 요청).
function applyOptsToPreview(preview: PCorner['preview'], opts: Record<string, boolean>, ctaLabel?: string): PCorner['preview'] {
  if (!preview) return preview;
  const next = { ...preview };
  // 배너 Off면 배너 이미지를 비워 '실제로' 배너가 사라지게(채워진 코너도 꺼지게, 2026-11-05 사용자 요청: 토글 끄면 꺼져야 함).
  if ('배너' in opts) { next.bigBanner = opts['배너']; next.bannerImageUrl = opts['배너'] ? (next.bannerImageUrl || 'Banner') : null; }
  if ('CTA' in opts) { next.moreButtonUse = opts['CTA']; if (opts['CTA']) next.moreButtonLabel = (ctaLabel ?? '').trim() || 'CTA'; }
  if ('칩' in opts) {
    // 칩(선택형) 컴포넌트 전체를 대상으로 — '칩옵션' 가이드뿐 아니라 '카테고리 탭' 등 실제 칩도 On/Off(2026-11-05 사용자 요청).
    const isChip = (c: { componentType: string }) => c.componentType === '선택형';
    const hasChip = next.components.some(isChip);
    if (opts['칩'] && !hasChip) {
      // chipEmpty = 카테고리 Y인데 아직 담긴 카테고리가 없음 → 미리보기에 점선 '{카테고리}' 칩(2026-12-09 사용자).
      const chip = { id: 'chip-opt', name: '칩옵션', componentType: '선택형', chipVariant: 'contents', selectedIndex: 0, chipEmpty: true,
        atoms: ['Chip1', 'Chip2', 'Chip3', 'Chip4'].map((c, i) => ({ id: `co${i}`, name: c, atomType: 'TEXT', content: c, imageUrl: null, altText: null, linkUrl: null })) };
      next.components = [chip, ...next.components];
    } else if (!opts['칩'] && hasChip) {
      next.components = next.components.filter((c) => !isChip(c));
    }
  }
  return next;
}

/** 코너 레이아웃 표시 텍스트 — cornerLayout이 있으면 그 라벨, 없으면 layoutDetail(배너형: 빅배너·스몰배너·띠배너 등, 치수 괄호 제거) */
function cornerLayoutText(cornerType: string | null, layout: string | null, layoutDetail: string | null): string {
  // 메인형(구 홈형) 추천형 — 배열·레이아웃 = '추천 카드'(타이틀 변형은 '타이틀 + 추천 카드'). SB 코너 유형 관리(29226, 2026-12-01).
  if (cornerType === '홈형') {
    const l = (layoutDetail ?? layout ?? '').trim();
    return l.includes('타이틀') ? '타이틀+추천카드타입' : '추천카드타입';
  }
  // 코너 유형 관리 목록과 '동일한' 배열명으로 — displayLayout(옵션 유형은 +배너/+칩/탭 접기) + layoutLabel(레거시 정규화).
  //  '· 빅배너' 배치 마커는 배열명이 아니므로 떼고 유형의 배열(typeDetail) 기준으로 접는다(2026-11-05 사용자 요청).
  const detail = (layoutDetail ?? layout ?? '').replace(/\s*·\s*빅배너\s*$/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!detail) return '';
  const folded = cornerType ? displayLayout(cornerType, detail) : detail;
  return layoutLabel(folded) || folded;
}

/** 코너의 '코너 유형 관리 15종' 중분류·배열 분리.
 *  배너형=중분류 '배너형', 홈형(메인형)=중분류 '추천형'(SB 29226). 혜택형(혜택·오퍼형)은 저장된 typeLabel(제휴사형 · 리스트형)에서 분리.
 *  매핑 불가(상품형 등)면 null. 2026-11-30 사용자 요청. */
function corner15Parts(c: PCorner): { mid: string; layout: string } | null {
  const ld = `${c.layoutDetail ?? ''} ${c.layout ?? ''}`.trim();
  // 대분류=중분류 중복 유형 — 중분류 '–', 배열만(코너 유형 관리와 동일).
  if (c.cornerType === '배너형') return { mid: '배너형', layout: /스와이프|복수/.test(ld) ? '복수형' : '단수형' };
  if (c.cornerType === '홈형') { const l = (c.layoutDetail ?? c.layout ?? '').trim(); return { mid: '추천형', layout: l.includes('타이틀') ? '타이틀 + 추천 카드' : '추천 카드' }; }
  if (c.cornerType === '바코드형') return { mid: '바코드형', layout: '리스트형' };
  if (c.cornerType === '업무 진입형' && /카테고리|퀵|탭/.test(ld)) return { mid: '퀵메뉴형', layout: '가로 스크롤형' };
  if (c.typeLabel) { const [m, ...rest] = c.typeLabel.split(' · '); return { mid: m, layout: rest.join(' · ') }; }
  return null;
}

/** 코너 유형 표기(2026-12-10 사용자 요청) — 대분류 표기 폐지: 중분류가 '코너 유형', 배열은 '~타입'(제휴사형 > 리스트타입).
 *  업무 진입형만 코너 유형으로 남고 그 아래가 '퀵메뉴타입'. 매핑 불가(상품형 등)면 null → 기존 표기 폴백. 저장값은 그대로. */
export function cornerDisp(c: PCorner): { type: string; sub: string } | null {
  const p = corner15Parts(c);
  if (!p) return null;
  const d = cornerTypeDisplay(c.cornerType, p.mid, p.layout);
  return c.cornerType === '업무 진입형' ? { type: cornerTypeLabel(c.cornerType), sub: d.sub } : d;
}
/** 자동 생성된 코너명('제휴사형 · 리스트형' = 중분류 · 배열 그대로)이면 새 표기('제휴사형 · 리스트타입')로 보여 준다. 운영자가 고친 이름은 그대로. */
// 구좌 전체 추천의 추천 범위(2026-12-10) — self = 이 코너 그대로 / pool = 후보 유형 중에서 선택. 저장분이 없으면 후보가 담겨 있을 때만 pool.
function recScopeOf(c: PCorner): 'self' | 'pool' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ps = (c.preview as any)?.perso as { scope?: string; types?: string[] } | undefined;
  return (ps?.scope ?? ((ps?.types?.length ?? 0) > 0 ? 'pool' : 'self')) === 'pool' ? 'pool' : 'self';
}
// '추천 구좌' 빈 슬롯으로 그릴 코너인가 — 구좌 전체 추천 중 내용을 그릴 수 없는 경우만.
//  메인형·바코드형은 전용 카드로, 혜택형 '이 코너 그대로'는 그 코너 모양으로 그린다(2026-12-10 사용자: 이 코너 그대로면 미리보기가 보여야). 혜택형 '후보 유형 중에서 선택'은 빈 슬롯.
function isRecSlotCorner(c: PCorner): boolean {
  if (c.recSource !== 'CVM 콘텐츠 연동' || c.cornerType === '홈형' || c.cornerType === '바코드형') return false;
  const isBenefit = c.cornerType === '혜택·오퍼형' || c.cornerType === '혜택형';
  return !(isBenefit && recScopeOf(c) === 'self');
}
export function cornerNameDisp(c: PCorner): string {
  const p = corner15Parts(c);
  const sb = sbCornerSpec(c);
  if (sb && c.cornerType === '홈형' && /^(홈형|메인형|추천형) · /.test(c.name)) return sb.name; // 추천형 자동 이름(2026-12-14)
  return p && sb && c.name === `${p.mid} · ${p.layout}` ? sb.name : c.name;
}
// 컴포넌트 행 버튼(조회·추천·직접편성·삭제) — SB v0.42: 아이콘 없는 둥근 보더 텍스트 버튼(2026-12-14 사용자).
const ROW_PILL = 'whitespace-nowrap rounded-full border border-[var(--line3)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]';
const ROW_PILL_DEL = 'whitespace-nowrap rounded-full border border-[var(--line3)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--ink2)] hover:border-[var(--bad)] hover:text-[var(--bad)]';
// 혜택 태그(뱃지) 드롭다운의 '미노출' 값(FillItem.tag). 빈 값=자동(2026-12-14).
const BADGE_NONE = '__none__';
/** SB v0.41 코너 유형 정보(6-1·6-2) — 코너 유형 ID(CN-DSP-xxxx) · 운영 규칙 · 기본 코너명('제휴사형_리스트타입'). 2026-12-14.
 *  ID·운영 규칙은 SB 화면설명 기준값(코너 유형 관리 원장 연동 전까지 여기서 매핑). 매핑 불가(상품형 등)면 null. */
const SB_CORNER_SPECS: { re: RegExp; id: string; rule: string; name: string }[] = [
  { re: /^제휴사형 리스트/, id: 'CN-DSP-0001', rule: '개인화/수동', name: '제휴사형_리스트타입' },
  { re: /^이벤트형 리스트/, id: 'CN-DSP-0002', rule: '개인화/수동', name: '이벤트형_리스트타입' },
  { re: /^미션형 리스트/, id: 'CN-DSP-0003', rule: '개인화/수동', name: '미션형_리스트타입' },
  { re: /출석/, id: 'CN-DSP-0004', rule: '개인화', name: '미션형_출석체크타입' },
  { re: /룰렛/, id: 'CN-DSP-0005', rule: '개인화', name: '이벤트형_룰렛타입' },
  { re: /^혜택프로그램형 리스트/, id: 'CN-DSP-0007', rule: '개인화/수동', name: '혜택프로그램형_리스트타입' },
  { re: /^혜택프로그램형 캐러셀/, id: 'CN-DSP-0008', rule: '개인화/수동', name: '혜택프로그램형_캐러셀타입' },
  { re: /^이용지원형 리스트/, id: 'CN-DSP-0011', rule: '수동', name: '이용지원형_리스트타입' },
  { re: /^이용지원형 캐러셀/, id: 'CN-DSP-0012', rule: '수동', name: '이용지원형_캐러셀타입' },
  { re: /^바코드형/, id: 'CN-DSP-0013', rule: '개인화', name: '바코드형_리스트타입' },
  { re: /^퀵메뉴형/, id: 'CN-DSP-0019', rule: '개인화/수동', name: '업무진입형_퀵메뉴타입' },
  { re: /^배너형 단수/, id: 'CN-DSP-0020', rule: '수동', name: '배너형_단수타입' },
  { re: /^배너형 복수/, id: 'CN-DSP-0021', rule: '수동', name: '배너형_복수타입' },
  { re: /^추천형 타이틀/, id: 'CN-DSP-0022', rule: '개인화/수동', name: '추천형_타이틀+추천카드타입' },
  { re: /^추천형 추천/, id: 'CN-DSP-0023', rule: '개인화/수동', name: '추천형_추천카드타입' },
];
function sbCornerSpec(c: PCorner): { id: string; rule: string; name: string } | null {
  const p = corner15Parts(c);
  if (!p) return null;
  const key = `${p.mid} ${p.layout}`;
  return SB_CORNER_SPECS.find((x) => x.re.test(key)) ?? null;
}
const CORNER_NAME_MAX = 18;

/** ISO 문자열 → datetime-local 입력값(YYYY-MM-DDTHH:mm, 로컬). 값 없으면 빈 문자열 */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/* ───────── 구성 검증 ───────── */
type Issue = { level: '오류' | '경고'; area: string; detail: string; templateId?: string; cornerId?: string };
// ── 자동 저장 스토어(모듈 스코프) — 코너별 변경을 0.6초 디바운스로 모아 contentJson에 부분 저장하고, 하단 바가 저장 상태를 읽는다(2026-12-09 사용자: 저장됐는지 보이게).
type SaveState = { pending: number; queued: number; lastAt: string | null; error: boolean; touched?: number; blankNames?: string[] };
const saveStore = (() => {
  let state: SaveState = { pending: 0, queued: 0, lastAt: null, error: false };
  const subs = new Set<() => void>();
  const timers: Record<string, ReturnType<typeof setTimeout>> = {};
  const queue: Record<string, Record<string, unknown>> = {};
  //  알림은 마이크로태스크로 미룬다 — save()가 setState 업데이터(렌더 중) 안에서 불려도 '렌더 중 다른 컴포넌트 setState' 경고가 나지 않게.
  let notifyQueued = false;
  const set = (patch: Partial<SaveState>) => {
    state = { ...state, ...patch };
    if (notifyQueued) return;
    notifyQueued = true;
    queueMicrotask(() => { notifyQueued = false; subs.forEach((f) => f()); });
  };
  const hhmm = () => new Date().toTimeString().slice(0, 5);
  const track = async (fn: () => Promise<unknown>) => {
    set({ pending: state.pending + 1 });
    try { await fn(); set({ pending: state.pending - 1, lastAt: hhmm(), error: false }); }
    catch { set({ pending: state.pending - 1, error: true }); }
  };
  const send = (tcid: string) => {
    const patch = queue[tcid];
    clearTimeout(timers[tcid]); delete timers[tcid];
    if (!patch) return Promise.resolve();
    delete queue[tcid];
    set({ queued: Object.keys(queue).length });
    let failed = false;
    return track(async () => { try { await patchTestCornerContent(tcid, patch); } catch (e) { failed = true; throw e; } })
      .then(() => {
        // 실패한 저장분은 버리지 않고 대기열로 되돌린다 — '임시저장'을 누르면 다시 보낸다(이후 입력분이 우선).
        if (failed) { queue[tcid] = { ...patch, ...(queue[tcid] ?? {}) }; set({ queued: Object.keys(queue).length }); }
      });
  };
  return {
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
    get: () => state,
    /** 코너 추가·삭제·순서·코너명처럼 서버에 바로 저장되는 변경 — 이탈 확인의 '변경 있음' 판정에 쓴다(2026-12-14). */
    touch() { set({ touched: (state.touched ?? 0) + 1 }); },
    /** 코너명이 비어 있는 코너 — 저장을 막고 검증 목록에 띄운다(SB 6-2 필수, 2026-12-14). */
    setBlankName(id: string, blank: boolean) {
      const cur = state.blankNames ?? [];
      if (blank === cur.includes(id)) return;
      set({ blankNames: blank ? [...cur, id] : cur.filter((x) => x !== id) });
    },
    /** 코너 콘텐츠 부분 저장 예약 — 같은 코너의 대기분과 키 단위로 합친다. */
    save(tcid: string, patch: Record<string, unknown>) {
      queue[tcid] = { ...(queue[tcid] ?? {}), ...patch };
      clearTimeout(timers[tcid]);
      timers[tcid] = setTimeout(() => { void send(tcid); }, 600);
      set({ queued: Object.keys(queue).length });
    },
    /** 대기 중인 저장을 즉시 보낸다(임시저장). */
    flush: async () => { await Promise.all(Object.keys(queue).map(send)); if (!state.error) set({ lastAt: hhmm() }); },
    track,
  };
})();
function useSaveState(): SaveState { return React.useSyncExternalStore(saveStore.subscribe, saveStore.get, saveStore.get); }

// 미리보기 placeholder 라벨(코너 속성 영문 코드 등) — 실제 콘텐츠가 아닌 값.
const PV_PLACEHOLDER_RE = /^(CornerTitle|ItemTitle|SubTitle|SubText|ButtonText|Caption\d*|Chip\d+|Title|라벨|주요 값|배너 타이틀|상품 \d|혜택 \d)/;
// 코너에 담긴 컴포넌트 수(추천 자리 포함) — 껍데기(isShell)는 0. CornerDetailBody.previewItems와 같은 판정.
function cornerFilledCount(c: PCorner): number {
  if (c.isShell) return 0;
  let n = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const comp of ((c.preview?.components ?? []) as any[])) {
    if (comp?.componentType === '선택형') continue;
    if (comp?.rec) { n++; continue; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const atoms: any[] = comp?.atoms ?? [];
    const hasImg = atoms.some((a) => (a.atomType === 'IMAGE' || a.atomType === 'ICON') && typeof a.imageUrl === 'string' && a.imageUrl.startsWith('/'));
    const benefit = atoms.find((a) => a.atomType === 'BENEFIT_TEXT')?.content;
    const text = atoms.find((a) => a.atomType === 'TEXT' && a.content && !PV_PLACEHOLDER_RE.test(String(a.content).trim()))?.content;
    const label = String(benefit || text || '').trim();
    if ((label && !PV_PLACEHOLDER_RE.test(label)) || hasImg) n++;
  }
  return n;
}
// 코너 콘텐츠 점검 — 검수 요청 전 필수값 체크(PG-DSP-WFL-001)의 코너 단위 항목.
//  SB v0.41(PG558) 코너 카드·컴포넌트·운영자 편성 대체의 필수값과 글자수를 본다(2026-12-14). 저장된 미리보기 값(preview) 기준.
const realText = (v: unknown, ph?: RegExp) => { const t = String(v ?? '').trim(); return t && !(ph && ph.test(t)) ? t : ''; };
// 코너 타이틀 최대 글자수 — 리스트·룰렛 36, 캐러셀·출석체크 24(SB 8-2·8-3).
function cornerTitleMaxOf(c: PCorner): number {
  const lay = `${c.layoutDetail ?? ''} ${c.layout ?? ''} ${c.name}`;
  return /캐러셀|가로|출석/.test(lay) ? 24 : 36;
}
// 컴포넌트 행(혜택 설명 문구) 최대 글자수 — 리스트 36, 캐러셀 24, 미션 설명 24(SB 9-2).
function rowTextMaxOf(c: PCorner): number {
  const lay = `${c.layoutDetail ?? ''} ${c.layout ?? ''} ${c.name}`;
  return /캐러셀|가로/.test(lay) || /^미션형/.test(c.name.trim()) ? 24 : 36;
}
// 컴포넌트 개수 범위 — 혜택프로그램·이용지원 캐러셀 3~5, 그 외 리스트 1~4(SB 9-2).
function fillRangeOf(c: PCorner): { min: number; max: number } {
  const lay = `${c.layoutDetail ?? ''} ${c.layout ?? ''} ${c.name}`;
  if (/캐러셀|가로/.test(lay) && /^(혜택프로그램형|이용지원형)/.test(c.name.trim())) return { min: 3, max: 5 };
  return { min: 1, max: 4 };
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cardIssues(pv: any, c: PCorner, where: string, opts: { roulette: boolean; info?: boolean }): string[] {
  const out: string[] = [];
  const max = cornerTitleMaxOf(c);
  const title = realText(pv?.mainTitle, /^CornerTitle$/);
  if (!title) out.push(`${where}코너 타이틀을 입력하세요`);
  else if (title.length > max) out.push(`${where}코너 타이틀은 ${max}자 이하로 입력하세요`);
  if (pv?.bigBanner) {
    if ((pv.topMedia?.mode ?? 'image') !== 'image') out.push(...topMediaIssues(pv.topMedia).map((m) => `${where}${m}`));
    else if (!realText(pv?.bannerImageUrl)) out.push(`${where}코너 대표 이미지를 등록하세요`);
  }
  if (pv?.information && opts.info !== false) {
    const t = realText(pv?.informationText);
    if (!t) out.push(`${where}추가 인포메이션 문구를 입력하세요`);
    else if (t.length > 30) out.push(`${where}추가 인포메이션은 30자 이하로 입력하세요`);
  }
  if (pv?.moreButtonUse || opts.roulette) {
    const t = realText(pv?.moreButtonLabel, /^(CTA|ButtonText)$/);
    if (!t) out.push(`${where}액션 버튼명을 입력하세요`);
    else if (t.length > 10) out.push(`${where}액션 버튼명은 10자 이하로 입력하세요`);
    if (!where) {
      const link = realText(pv?.moreButtonLink);
      if (!link) out.push('액션 버튼 경로 상세를 입력하세요');
      else if ((pv?.moreButtonRoute ?? '페이지') === '직접 입력' && !/^https?:\/\//i.test(link)) out.push('액션 버튼 주소는 http:// 또는 https://로 시작해야 해요');
    }
  }
  return out;
}
function cornerContentIssues(c: PCorner): string[] {
  const out: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pv: any = c.preview ?? {};
  const isBenefit = c.cornerType === '혜택·오퍼형' || c.cornerType === '혜택형';
  const lay = `${c.layoutDetail ?? ''} ${c.layout ?? ''} ${c.name}`;
  const isMission = isBenefit && /(출석체크|룰렛)/.test(lay);
  const isRoulette = isMission && /룰렛/.test(lay);
  const isBarcode = isBenefit && /바코드/.test(lay);
  const fullRec = c.recSource === 'CVM 콘텐츠 연동';
  const replaceFb = c.isCvm && c.fallback === '운영자 편성으로 대체';
  // 홈형 — 대체 노출 설정 필수(SB 홈형 10). 폴백이 항상 운영자 편성이라 버튼명·경로 상세·카드 타이틀을 본다.
  if (c.cornerType === '홈형') {
    const h = pv.home ?? {};
    if (!realText(h.cardTitle)) out.push('대체 노출 카드 내 타이틀을 입력하세요');
    if (!realText(h.btnLabel)) out.push('대체 노출 버튼명을 입력하세요');
    if (!realText(h.btnLink)) out.push('대체 노출 경로 상세를 입력하세요');
    return out;
  }
  if (c.cornerType === '배너형') {
    if (!fullRec && cornerFilledCount(c) === 0) out.push('담긴 배너가 없어요');
    if (replaceFb && !((pv.fallbackSet?.items ?? []).length)) out.push('운영자 편성 대체 배너를 담으세요');
    return out;
  }
  // 퀵메뉴 — 같은 메뉴 중복 노출 금지(SB v0.41 퀵메뉴 8-1).
  if (c.cornerType === '업무 진입형') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const labels = ((pv.components ?? []) as any[]).filter((x) => x?.componentType === '선택형').flatMap((x) => (x.atoms ?? []).map((a: any) => String(a.content ?? '').trim())).filter((l: string) => l && l !== 'Menu');
    if (new Set(labels).size !== labels.length) out.push('같은 메뉴가 중복으로 들어가 있어요');
    return out;
  }
  if (!isBenefit || isBarcode) return out;
  // ③ 코너 콘텐츠 설정 — 운영자 편성·운영자 편성+추천.
  if (!fullRec) {
    // 혜택프로그램형 캐러셀은 액션 버튼 기본 Y(SB) — 저장값이 아직 없으면(undefined) 켜진 것으로 본다.
    const progCarouselCta = /혜택프로그램/.test(lay) && /캐러셀/.test(lay) && pv.moreButtonUse !== false;
    out.push(...cardIssues(pv, c, '', { roulette: isRoulette || progCarouselCta, info: (c.recSource ?? '운영자 편성') === '운영자 편성' }));
    if (!isMission) {
      const n = cornerFilledCount(c);
      const { min, max } = fillRangeOf(c);
      if (n === 0) out.push('담긴 컴포넌트가 없어요');
      else if (n < min) out.push(`컴포넌트를 ${min}개 이상 담으세요`);
      else if (n > max) out.push(`컴포넌트는 ${max}개 이하로 담으세요`);
      const rMax = rowTextMaxOf(c);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const long = ((pv.components ?? []) as any[]).filter((x) => x?.componentType !== '선택형' && !x?.rec).some((x) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const a = (x?.atoms ?? []).find((y: any) => y.atomType === 'BENEFIT_TEXT') ?? (x?.atoms ?? []).find((y: any) => y.atomType === 'TEXT');
        return realText(a?.content, PV_PLACEHOLDER_RE).length > rMax;
      });
      if (long) out.push(`컴포넌트 문구는 ${rMax}자 이하로 입력하세요`);
    }
  }
  // ⑤ 운영자 편성 대체 — 대체를 고른 추천 코너만 검증(미노출이면 값은 두고 검증에서 뺀다, SB 11-1·14).
  if (replaceFb) {
    const fs = pv.fallbackSet ?? {};
    out.push(...cardIssues(fs, c, '운영자 편성 대체 — ', { roulette: isRoulette }));
    if (!isMission && !((fs.items ?? []).length)) out.push('운영자 편성 대체 컴포넌트를 담으세요');
  }
  return out;
}
function cornerContentIssue(c: PCorner): string | null { return cornerContentIssues(c)[0] ?? null; }

function validate(data: ProcessData): Issue[] {
  const issues: Issue[] = [];
  if (!data.containerName.trim()) issues.push({ level: '오류', area: '설정 항목', detail: '기본 정보의 컨테이너명이 입력되지 않았습니다.' });
  data.templates.forEach((t, i) => {
    if (t.corners.length === 0) issues.push({ level: '오류', area: '설정 항목', detail: `${i + 1}번째 템플릿 '${t.name}'에 배치된 코너가 없습니다.`, templateId: t.id });
    if (!t.conditionGroup) issues.push({ level: '경고', area: '분기 조건', detail: `'${t.name}' 템플릿에 조건그룹이 설정되지 않았습니다.`, templateId: t.id });
    // '노출 개수 미지정' 경고는 제거 — 빌더 안에 고칠 곳이 없는 경고였다(노출 개수는 코너 유형의 범위·추천이 정함). 2026-12-09 사용자.
  });
  return issues;
}

/* 코너의 '선택지'(선택형 컴포넌트의 아톰 라벨)를 노출 옵션 체크박스로 — 없으면 옵션 설정 대상 아님 */
function cornerOptions(preview: PCorner['preview']): string[] {
  const out: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const c of ((preview as any)?.components ?? [])) {
    if (c?.componentType !== '선택형') continue;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const a of (c.atoms ?? [])) {
      const t = String(a?.content ?? a?.name ?? '').trim();
      if (t && !t.startsWith('@me') && !t.startsWith('@cvm') && !out.includes(t)) out.push(t);
    }
  }
  return out.slice(0, 6);
}

/* ───────── 코너 상세(카드 내부 우측) ───────── */
const REC_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  'CVM 데이터 연동': Sparkles, 'CVM 콘텐츠 연동': Sparkles, '운영자 편성': UserCog,
};

const CVM_CATALOGS = ['요금제', '단말', '멤버십', '혜택', '마케팅 프로그램', '업무'];

/* 접이식 섹션 — 번호·제목·상태배지·(?)·접기 토글(모듈 스코프: 상태 유지).
   SB(상품 전시 수정) 섹션 카드 규격: 소프트 보더(line2) · 헤더 → 1px 구분선 → 본문 · 우측 상태배지/토글 슬롯. 2026-11-11. */
function Sec({ n, title, help, hint, badge, aside, children, defaultOpen = true }: { n: number; title: string; help?: boolean; hint?: string; badge?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-[var(--collapse-r)] border border-[var(--line2)] bg-white">
      <div className="flex items-center gap-2 px-4 py-3">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex min-w-0 flex-1 items-center gap-2">
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--ac)] text-[11px] font-bold text-white">{n}</span>
          <h4 className="shrink-0 text-left text-[14px] font-bold text-[var(--ink)]">{title}</h4>
          {/* SB 스타일 설명 힌트 알약 — 섹션이 무엇을 하는지 한 줄(작업자 SB BO-AIM-DSP-PG557). */}
          {hint && <span className="hidden min-w-0 truncate rounded-full bg-[var(--th)] px-2 py-0.5 text-[11px] font-normal text-[var(--ink4)] sm:inline-block">{hint}</span>}
          {badge}
          {help && !hint && <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-[var(--line2)] text-[10px] text-[var(--ink4)]">?</span>}
        </button>
        {aside}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? '접기' : '펼치기'} className="shrink-0">
          <ChevronDown className={cn('h-4 w-4 text-[var(--ink4)] transition', !open && '-rotate-90')} />
        </button>
      </div>
      {/* 헤더 아래 구분 보더는 제거하되(2026-11-12), 라벨이 너무 붙지 않게 적당한 상단 여백 유지. */}
      {open && <div className="px-4 pb-4 pt-3">{children}</div>}
    </div>
  );
}

// 코너 카드 폼블록 — '템플릿 기본 정보'(FieldRow) 테이블과 동일 스타일(2026-11-12 사용자 요청: 전 테이블 통일). 좌우 보더 없음.
// 코너 카드 버튼 — 이동 경로 / 열기 방식 선택지(SB PG557 상품형 가로형, 2026-11-17 사용자 요청).
type BtnRoute = '페이지' | '상품' | '프로모션' | '직접 입력';
// 경로 상세 '불러오기' 후보 — 메뉴 조회(BO-COMM-PU15)·프로모션 조회(PG126-PU05) 팝업이 붙기 전까지 쓰는 샘플. 결과는 '항목명(ID)'로 넣는다(SB v0.41 8-4).
const BTN_ROUTE_SAMPLES: Record<string, { id: string; name: string }[]> = {
  '페이지': [{ id: 'MN-0001', name: '홈' }, { id: 'MN-0102', name: '혜택 홈' }, { id: 'MN-0215', name: '요금제 안내' }, { id: 'MN-0310', name: 'T 멤버십' }],
  '상품': [{ id: 'PD-5G01', name: '5G 프리미엄 요금제' }, { id: 'PD-DR02', name: '다이렉트 요금제' }, { id: 'PD-S24U', name: '갤럭시 S24' }],
  '프로모션': [{ id: 'PR-1201', name: '12월 데이터 플러스' }, { id: 'PR-1145', name: '첫 가입 혜택' }, { id: 'PR-1180', name: '친구 추천 이벤트' }],
};
type BtnOpen = '화면 이동' | '앱 내 브라우저' | '외부 브라우저';  // 이동 방식(SB BO-AIM-DSP-PG558, 2026-11-29 Figma)
// 코너 타이틀 최대 글자수 — CN-DSP-0001 정의(최대 36자 · 줄바꿈 포함 25자 권장 · 2줄 이하). 초과 시 경고 토스트.
// 코너 유형 표시 라벨 — 코너 유형 관리와 워딩 통일(혜택·오퍼형 → 혜택형, 2026-11-25 사용자 요청).
// 표기: 혜택·오퍼형→혜택형, '업무 진입형'→'업무진입형'(띄어쓰기 제거, 표기만 · 2026-11-26 사용자 요청). 저장값은 그대로.
const cornerTypeLabel = (ct: string | null | undefined) => (ct === '혜택·오퍼형' ? '혜택형' : ct === '바코드형' ? '혜택형' : ct === '업무 진입형' ? '업무진입형' : ct === '홈형' ? '메인형' : (ct ?? ''));
// ↑ 바코드형은 코너 유형 관리 기준 혜택형 하위 중분류(혜택형 > 바코드형 > 리스트형, 2026-11-26 회의)라 대분류 라벨=혜택형. 중분류 '바코드형'은 corner15Parts가 표시. isBarcode는 cornerType 기준이라 무관.
// 미리보기 디바이스 프리셋 — 디바이스 선택 드롭다운(SB 디바이스 프레임, 2026-11-17 사용자 요청).
//  최소/최대 폭 = FO 반응형 한계(min 320 · max 768)로 양끝 확인용(2026-11-19 사용자 요청).
const DEVICE_PRESETS = [
  { label: '최소 폭 (min)', w: 320, h: 640 },
  { label: 'iPhone 15 Pro', w: 393, h: 852 },
  { label: 'iPhone SE', w: 375, h: 667 },
  { label: 'Galaxy S24', w: 360, h: 800 },
  { label: 'Pixel 8', w: 412, h: 915 },
  { label: 'iPad mini', w: 744, h: 1133 },
  { label: '최대 폭 (max)', w: 768, h: 1024 },
] as const;
// ── 미팅 2026-11-17 결론 — 코너는 SB 스튜디오 프리셋 → BO FE 코드 개발물(고정). 빌더는 배치·아이템 선택·공통 속성(타이틀·CTA)만 편집한다.
//    코너마다 다른 임의 콘텐츠 속성(배너 이미지·대체텍스트, 카테고리/메뉴 아이콘, 개별 링크, 서브 텍스트)은 상품(EPC) 원장·코너 프리셋이 소유 → 조회 전용.
//    값과 코드는 그대로 두고 상호작용만 잠근다(기획 내부 합의 후 이 플래그만 내리면 원복). 근거: corner-composition-ds-owned, PI-DSP-CMP.
const LOCK_PRESET = true;
const LOCK_HINT = '코너 프리셋·원장이 정의 · 조회 전용 (미팅 2026-11-17)';
// 조회 전용 배지 — 블록 제목 옆 자물쇠 칩.
function LockChip() {
  return <span title={LOCK_HINT} className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--th)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink4)]"><Lock className="h-2.5 w-2.5" />조회 전용</span>;
}
// 조회 전용 래퍼 — 자식을 그대로(값 보존) 보여주되 상호작용만 차단하고 톤다운.
function Locked({ on, children }: { on?: boolean; children: React.ReactNode }) {
  if (!on) return <>{children}</>;
  return <div aria-disabled className="pointer-events-none select-none opacity-60">{children}</div>;
}
// 폼블록. table=SB(30294-78183) 코너 콘텐츠 설정 연속 테이블 — 제목은 th-row-bg 서브헤더 행(풀폭·bold·14), 아래 FormRow(라벨|컨트롤) 데이터 행.
//  블록 사이 간격 없이 붙여 하나의 표로(상단 테두리는 그룹 래퍼 border-t, 행 구분은 각 행 border-b). table 미지정은 기존 스타일(칩 섹션 등 — 제목 + border-t + 하단 간격).
function FormBlock({ title, desc, locked, table, children }: { title: string; desc?: string; locked?: boolean; table?: boolean; children: React.ReactNode }) {
  // SB ✅Release 31339-153141 '코너 속성' 테이블 스펙(2026-12-03 사용자 확정):
  //  서브타이틀 = 불릿(•) + title-16(16/700/lh24) + desc(12/400 #b3b9c0). 불릿은 표 왼쪽 edge에 flush(들여쓰기 금지).
  //  간격: 타이틀 → 표 = 16(SubTitle pb-4) / 블록 → 블록 = 32(pt-8, 첫 블록 flush). table=연속표 보더(#dce0e5), 비table=기본 보더.
  return (
    <div className="pt-8 first:pt-0">
      <SubTitle desc={desc} locked={locked}>{title}</SubTitle>
      <div className={cn('border-t', table ? 'border-[#dce0e5]' : 'border-[var(--line2)]')}><Locked on={locked}>{children}</Locked></div>
    </div>
  );
}
// 타이틀(서브) — 불릿(•) + 16/700 + desc(12/400 #b3b9c0). 표 단위 섹션 타이틀(컴포넌트·상단 이미지·코너 타이틀 등). 2026-12-03 사용자: 전부 불릿.
function SubTitle({ children, desc, locked, tip }: { children: React.ReactNode; desc?: React.ReactNode; locked?: boolean; tip?: string }) {
  return (
    <div className="flex items-center gap-1.5 pb-2 text-[14px] font-bold leading-[20px] tracking-[-0.2px] text-[var(--ink)] [&:not(:first-child)]:mt-6">
      <span aria-hidden className="shrink-0">•</span>
      <span>{children}{desc != null && desc !== '' && <span className="ml-1.5 text-[12px] font-normal leading-[18px] tracking-[-0.2px] text-[#b3b9c0]">{desc}</span>}</span>
      {tip && <Tip text={tip} />}
      {locked && <LockChip />}
    </div>
  );
}
// 대타이틀(GroupTitle) 제거 — 2026-12-03 사용자 요청으로 2단 위계를 접고 컴포넌트(요소)·개인화 기준 모두 불릿 SubTitle(16px)로 통일. 그룹 구분은 바깥 박스로.
// 라벨-좌(회색 셀) / 컨트롤-우(흰 셀) 테이블 행 — FieldRow와 동일(라벨 bg-th·14/500·ink2·px-4 py-3, 값 px-4 py-2.5, border-b #dce0e5).
function FormRow({ label, en, req, children }: { label: string; en?: string; req?: boolean; children: React.ReactNode }) {
  void en; // 영문 필드 코드(ImageSrc·CornerTitle·ButtonText 등) 표시는 제거(2026-11-26 사용자 요청). prop은 호출부 호환 위해 유지.
  return (
    <div className="grid min-h-[56px] grid-cols-[132px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5]">
      <div className="flex flex-col justify-center whitespace-nowrap bg-[var(--th)] px-3 py-3 text-[14px] font-medium leading-[20px] text-[#454f59]">
        <span>{label}{req && <span className="text-[var(--bad)]"> *</span>}</span>
      </div>
      <div className="flex min-w-0 flex-col justify-center bg-white px-3 py-3">{children}</div>
    </div>
  );
}
// 숫자 스텝퍼 — 노출 개수(최소/최대) 등 작은 정수 입력. −/＋ 버튼으로 범위 내에서 증감.
function Stepper({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  return (
    <span className="inline-flex items-center overflow-hidden rounded-[6px] border border-[var(--line2)]">
      <button type="button" aria-label="감소" onClick={dec} disabled={value <= min} className="grid h-[30px] w-7 place-items-center text-[var(--ink3)] hover:bg-[var(--th)] disabled:opacity-30"><Minus className="h-3 w-3" /></button>
      <span className="grid h-[30px] w-8 place-items-center border-x border-[var(--line2)] text-[13px] font-semibold text-[var(--ink)] tabular-nums">{value}</span>
      <button type="button" aria-label="증가" onClick={inc} disabled={value >= max} className="grid h-[30px] w-7 place-items-center text-[var(--ink3)] hover:bg-[var(--th)] disabled:opacity-30"><Plus className="h-3 w-3" /></button>
    </span>
  );
}
// 인터랙티브 라디오 그룹(가로). SB의 ◉Y ○N, ○네이티브 ○상품… 등.
function RadioRow<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
      {options.map((o) => {
        const on = o === value;
        return (
          <button key={o} type="button" onClick={() => onChange(o)} className="inline-flex items-center gap-1 text-[12px] text-[var(--ink2)]">
            <span className={cn('grid h-3.5 w-3.5 place-items-center rounded-full border', on ? 'border-[var(--ac)] bg-[var(--ac)]' : 'border-[var(--line3)] bg-white')}>{on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
            {o}
          </button>
        );
      })}
    </div>
  );
}

// 상단 이미지 드롭존 — 점선 테두리 + 가운데 '+'(클릭=로컬에서 불러오기). 이미지가 있으면 채워서 노출(SB Figma 30027-55149, 2026-11-30).
// square=정사각 업로드 칸(SB 메인형 카드 560×560 등 1:1 이미지 — 148px 고정, BO-AX Image Upload Narrow). 미지정은 와이드(배너·상단 이미지형 750×560).
function ImageDropzone({ img, onPick, onClear, square, sm }: { img?: string; onPick: () => void; onClear?: () => void; square?: boolean; sm?: boolean }) {
  return (
    <div className={cn('relative', sm ? 'h-[80px] w-[80px]' : square ? 'h-[148px] w-[148px]' : 'h-[172px] w-full max-w-[340px]')}>
      <button type="button" onClick={onPick} title="클릭해 로컬에서 이미지 불러오기"
        className="group grid h-full w-full place-items-center overflow-hidden rounded-[6px] border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] transition hover:border-[var(--ac)] hover:bg-[var(--th)]">
        {img
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="코너 대표 이미지 미리보기" className="h-full w-full object-cover" />
          : <Plus className="h-7 w-7 text-[var(--ink4)] transition group-hover:text-[var(--ac)]" />}
      </button>
      {img && onClear && (
        <button type="button" onClick={onClear} title="이미지 제거"
          className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><X className="h-3.5 w-3.5" /></button>
      )}
    </div>
  );
}

// 코너 대표 이미지 작동 방식 — 이미지 업로드 / HTML 에디터 / 로띠 업로드(2026-12-17 사용자 요청). children = 기존 '이미지' 행(이미지 업로드일 때만 노출).
//  ③ 코너 카드·바코드형·⑤ 대체 데이터가 같이 쓴다. 방식을 바꿔도 다른 방식에 입력한 값은 남는다.
function TopMediaRows({ media, onChange, onToast, children }: { media?: TopMedia | null; onChange: (m: TopMedia) => void; onToast: (m: string) => void; children: React.ReactNode }) {
  const m = media ?? {};
  const mode: TopMediaMode = m.mode ?? 'image';
  const set = (p: Partial<TopMedia>) => onChange({ ...m, ...p });
  const lottieRef = React.useRef<HTMLInputElement | null>(null);
  const fbRef = React.useRef<HTMLInputElement | null>(null);
  const [err, setErr] = React.useState('');
  const modes: TopMediaMode[] = ['image', 'html', 'lottie'];
  const readImage = (f: File) => new Promise<string | null>((res) => {
    if (!/^image\/(png|jpeg|gif|bmp)$/.test(f.type)) { onToast('JPG, JPEG, PNG, GIF, BMP 파일만 등록할 수 있습니다.'); return res(null); }
    if (f.size > TOP_MEDIA_MAX_BYTES) { onToast('1MB 이하 이미지만 등록할 수 있습니다.'); return res(null); }
    const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsDataURL(f);
  });
  const onLottie = async (f?: File) => {
    if (!f) return;
    setErr('');
    try {
      if (!/\.json$/i.test(f.name)) throw new Error('JSON 파일만 등록할 수 있습니다.');
      if (f.size > TOP_MEDIA_MAX_BYTES) throw new Error('1MB 이하 파일만 등록할 수 있습니다.');
      set({ lottie: { name: f.name, size: f.size, data: parseLottie(await f.text()) } });
      onToast(`로띠 ‘${f.name}’ 적용`);
    } catch (e) { setErr(e instanceof Error ? e.message : '파일을 읽지 못했습니다.'); }
  };
  return (
    <>
      <FormRow label="작동 방식" req>
        <RadioRow options={modes.map((k) => TOP_MEDIA_LABEL[k])} value={TOP_MEDIA_LABEL[mode]} onChange={(v) => { setErr(''); set({ mode: modes.find((k) => TOP_MEDIA_LABEL[k] === v) }); }} />
      </FormRow>
      {mode === 'image' && children}
      {mode === 'html' && (
        <FormRow label="본문" req>
          <HtmlEditor value={m.html ?? ''} onChange={(html) => set({ html })} readImage={readImage} onToast={onToast} />
          <p className="mt-2 text-[12px] leading-[18px] text-[var(--ink4)]">스크립트와 외부 삽입 코드는 자동으로 제거됩니다.</p>
        </FormRow>
      )}
      {mode === 'lottie' && (<>
        <FormRow label="로띠 파일" req>
          <div className="flex flex-col gap-2">
            <div className="relative h-[172px] w-full max-w-[340px]">
              <button type="button" onClick={() => lottieRef.current?.click()} title="클릭해 로컬에서 로띠 파일 불러오기" className="group grid h-full w-full place-items-center overflow-hidden rounded-[6px] border border-dashed border-[var(--line3)] bg-white transition hover:border-[var(--ac)] hover:bg-[var(--th)]">
                {m.lottie ? <LottieView data={m.lottie.data} loop={m.loop !== false} alt={m.lottieAlt} className="h-[170px] w-full" /> : <Plus className="h-7 w-7 text-[var(--ink4)] transition group-hover:text-[var(--ac)]" />}
              </button>
              {m.lottie && <button type="button" onClick={() => set({ lottie: null })} title="로띠 파일 제거" className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><X className="h-3.5 w-3.5" /></button>}
            </div>
            <input ref={lottieRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void onLottie(f); }} />
            {m.lottie && <p className="break-all text-[12px] leading-[18px] text-[var(--ink3)]">{m.lottie.name} ({Math.max(1, Math.round(m.lottie.size / 1024))}KB)</p>}
            {err && <p role="alert" className="text-[12px] leading-[18px] text-[var(--bad)]">{err}</p>}
            <input value={m.lottieAlt ?? ''} maxLength={100} onChange={(e) => set({ lottieAlt: e.target.value || null })} placeholder="대체 텍스트를 입력하세요" className="h-[38px] w-full max-w-[340px] rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
            <div className="text-[12px] leading-[18px] text-[var(--ink4)]">
              <p>권장 규격 : 750 × 560 px</p>
              <p>업로드 형식 : JSON, 1MB 이하</p>
            </div>
          </div>
        </FormRow>
        <FormRow label="반복 재생" req>
          <RadioRow options={['Y', 'N'] as const} value={m.loop === false ? 'N' : 'Y'} onChange={(v) => set({ loop: v === 'Y' })} />
        </FormRow>
        <FormRow label="대체 이미지" req>
          <ImageDropzone square img={m.fallbackUrl ?? undefined} onPick={() => fbRef.current?.click()} onClear={m.fallbackUrl ? () => set({ fallbackUrl: null }) : undefined} />
          <input ref={fbRef} type="file" accept="image/png,image/jpeg,image/gif,image/bmp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; const url = f && await readImage(f); if (url) set({ fallbackUrl: url }); }} />
          <p className="mt-2 text-[12px] leading-[18px] text-[var(--ink4)]">로띠가 재생되지 않을 때 노출됩니다.</p>
        </FormRow>
      </>)}
    </>
  );
}

// 코너 유형 ID — 코너 유형 관리가 부여하는 식별자(CY+7자리). 데모에선 코너 유형명으로 안정적으로 파생.
function cornerTypeDisplayId(cornerType: string): string {
  let h = 0;
  for (let i = 0; i < cornerType.length; i++) h = (h * 31 + cornerType.charCodeAt(i)) % 10000000;
  return 'CY' + String(h).padStart(7, '0');
}

function CornerDetail({ template, corner, index, libCorners, onPreviewFallback, onFallbackChange, onRecSourceChange, onOptionsChange, onPreviewPatch, onToast, onPersonalChange }: {
  template: PTemplate; corner: PCorner | null; index: number; libCorners: LibCorner[]; onPreviewFallback: (on: boolean) => void; onFallbackChange: (fb: '미노출' | '운영자 편성으로 대체', sync?: boolean) => void; onRecSourceChange: (src: string) => void; onOptionsChange: (opts: Record<string, boolean>, ctaLabel?: string, sync?: boolean) => void; onPreviewPatch: (patch: Record<string, unknown>, sync?: boolean) => void; onToast: (m: string) => void; onPersonalChange: (on: boolean) => void;
}) {
  if (!corner) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-[12px] border border-dashed border-[var(--line2)] bg-[var(--th)] px-6 text-center text-[13px] leading-relaxed text-[var(--ink4)]">
        왼쪽의 코너를 선택하면<br />상세 설정이 여기에 표시됩니다
      </div>
    );
  }
  return <CornerDetailBody key={corner.id} template={template} corner={corner} libCorners={libCorners} onPreviewFallback={onPreviewFallback} onFallbackChange={onFallbackChange} onRecSourceChange={onRecSourceChange} onOptionsChange={onOptionsChange} onPreviewPatch={onPreviewPatch} onToast={onToast} onPersonalChange={onPersonalChange} />;
}

// 카테고리 불러오기 모달(2단) — 좌: 카테고리, 우: 그 카테고리의 브랜드/항목 멀티선택.
//  카테고리(칩)와 그 안에 담을 컴포넌트를 한 번에 가져온다(2026-11-06 사용자 요청: T멤버십 제휴 브랜드 참조).
function ChipLoadModal({ catalog, current, onClose, onAdd, titlePrimary }: { catalog: ProductOption[]; current: string[]; onClose: () => void; onAdd: (picks: { category: string; items: ProductOption[] }[]) => void; titlePrimary?: boolean }) {
  const cats = React.useMemo(() => [...new Set(catalog.map((c) => c.category).filter((c): c is string => !!c))], [catalog]);
  const [active, setActive] = React.useState(cats[0] ?? '');
  const [sel, setSel] = React.useState<Record<string, Set<string>>>({});
  const itemsOf = (cat: string) => catalog.filter((c) => c.category === cat);
  const toggle = (cat: string, key: string) => setSel((p) => { const n = new Set(p[cat] ?? []); n.has(key) ? n.delete(key) : n.add(key); return { ...p, [cat]: n }; });
  const selCount = (cat: string) => sel[cat]?.size ?? 0;
  const totalPicked = Object.values(sel).reduce((s, v) => s + v.size, 0);
  const activeItems = itemsOf(active);
  const submit = () => onAdd(cats.filter((c) => selCount(c) > 0).map((c) => ({ category: c, items: itemsOf(c).filter((it) => sel[c].has(it.key)) })));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex h-[72vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[14px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-4 py-3">
          <h2 className="text-[14px] font-bold text-[var(--ink)]">카테고리 · 컴포넌트 불러오기</h2>
          <span className="text-[12px] text-[var(--ink4)]">왼쪽 카테고리 → 오른쪽에서 담을 항목 선택</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          {/* 좌: 카테고리 목록 */}
          <div className="w-[190px] shrink-0 overflow-y-auto border-r border-[var(--line2)] p-2">
            {cats.length === 0 ? <p className="py-8 text-center text-[12px] text-[var(--ink4)]">카테고리 없음</p> : cats.map((c) => {
              const exists = current.includes(c); const cnt = selCount(c);
              return (
                <button key={c} type="button" onClick={() => setActive(c)}
                  className={cn('mb-0.5 flex w-full items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-left text-[13px]', active === c ? 'bg-[var(--ac2)] font-semibold text-[var(--ac)]' : 'text-[var(--ink2)] hover:bg-[var(--th)]')}>
                  <span className="min-w-0 flex-1 truncate">{c}</span>
                  {cnt > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[var(--ac)] px-1 text-[10px] font-bold text-white">{cnt}</span>}
                  {exists && cnt === 0 && <span className="text-[10px] text-[var(--ink4)]">추가됨</span>}
                </button>
              );
            })}
          </div>
          {/* 우: 해당 카테고리 항목 멀티선택 */}
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <p className="px-1 pb-1.5 pt-1 text-[12px] font-semibold text-[var(--ink3)]">{active || '카테고리 선택'} <span className="font-normal text-[var(--ink4)]">· {activeItems.length}개</span></p>
            {activeItems.length === 0 ? <p className="py-8 text-center text-[13px] text-[var(--ink4)]">항목이 없습니다.</p> : activeItems.map((it) => {
              const on = sel[active]?.has(it.key) ?? false;
              return (
                <button key={it.key} type="button" onClick={() => toggle(active, it.key)}
                  className={cn('flex w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left', on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                  <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border', on ? 'border-[var(--ac)] bg-[var(--ac)] text-white' : 'border-[var(--line3)]')}>{on && <Check className="h-3 w-3" />}</span>
                  {/* titlePrimary(이용지원형 FAQ 등) = 콘텐츠명(질문)을 큰 글씨, 보조(2단계 카테고리)를 작은 글씨로. 그 외(제휴사 등) = 브랜드명이 큰 글씨. */}
                  <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-[6px] border border-[var(--line2)] bg-[var(--th)] text-[var(--ink4)]"><ItemIcon src={it.imageUrl} brand={(titlePrimary ? it.title : it.brand) || it.title} iconClass="h-4 w-4" imgClass="h-full w-full object-cover" /></span>
                  {titlePrimary ? (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-[var(--ink)]">{it.title || it.brand}</span>
                      {it.brand && it.brand !== it.title && <span className="block truncate text-[11px] text-[var(--ink4)]">{it.brand}</span>}
                    </span>
                  ) : (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-[var(--ink)]">{it.brand || it.title}</span>
                      {it.title && it.title !== it.brand && <span className="block truncate text-[11px] text-[var(--ink4)]">{it.title}</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="border-t border-[var(--line2)] p-3">
          <button type="button" disabled={totalPicked === 0} onClick={submit}
            className="h-[42px] w-full rounded-[10px] bg-[var(--ac)] text-[14px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">가져오기{totalPicked > 0 ? ` (${totalPicked})` : ''}</button>
        </div>
      </div>
    </div>
  );
}

// 이용지원형 FAQ 불러오기 모달 — 프로토타입(이용지원형 프로토타입.html 'FAQ 조회')을 그대로 포팅(2026-12-04 사용자: 모달 불러오는건 그대로 가져와줘).
//  좌: 1단계▸2단계 카테고리 트리(선택/전체 건수) · 우: 제목 검색 + 전체 선택 + 2단계 소제목으로 묶인 FAQ 리스트(이미 추가=비활성).
//  2단계 카테고리는 ③ '내용'(리스트형)/'태그'(캐러셀형)에 자동으로 들어간다. 가져오기 = 선택 FAQ를 1단계별로 묶어 카테고리 탭+항목으로 추가.
//  디자인은 빌더 기본 폼(디자인 토큰) — 구조·동작만 프로토타입과 동일.
function FaqLoadModal({ catalog, existingTitles, subWord, maxPick, maxPerCat, existingPerCat, onLimit, onClose, onAdd }: { catalog: ProductOption[]; existingTitles: Set<string>; subWord: string; maxPick?: number; maxPerCat?: number; existingPerCat?: Record<string, number>; onLimit?: () => void; onClose: () => void; onAdd: (picks: { category: string; items: ProductOption[] }[]) => void }) {
  const cats = React.useMemo(() => [...new Set(catalog.map((c) => c.category).filter((c): c is string => !!c))], [catalog]);
  const subsOf = React.useCallback((c1: string) => [...new Set(catalog.filter((x) => x.category === c1).map((x) => x.brand).filter((b): b is string => !!b))], [catalog]);
  const [node, setNode] = React.useState<{ c1: string; c2: string }>({ c1: cats[0] ?? '', c2: '' });
  const [open, setOpen] = React.useState<Record<string, boolean>>(cats[0] ? { [cats[0]]: true } : {});
  const [q, setQ] = React.useState('');
  const [picked, setPicked] = React.useState<Set<string>>(new Set());
  const isAdded = (it: ProductOption) => existingTitles.has(it.title);
  // 선택 상한(maxPick) — 초과해서 체크하면 토스트(onLimit)로 막고 더 담지 않는다(2026-12-04 사용자: 이용지원형 최대 4개).
  //  onLimit(토스트=부모 setState)은 setPicked 업데이터 '밖'에서 호출 — 렌더 중 부모 업데이트 경고 회피.
  // 카테고리당 상한(maxPerCat) — 카테고리 Y일 때 카테고리마다 최대 4개(SB v0.41 이용지원 11-2). 이미 담긴 수(existingPerCat) 포함(2026-12-14).
  const catFull = (cat: string | undefined, set: Set<string>) => maxPerCat != null && !!cat && ((existingPerCat?.[cat] ?? 0) + catalog.filter((f) => f.category === cat && set.has(f.key)).length) >= maxPerCat;
  const toggle = (key: string) => {
    if (picked.has(key)) { setPicked((p) => { const n = new Set(p); n.delete(key); return n; }); return; }
    if (maxPick != null && picked.size >= maxPick) { onLimit?.(); return; }
    if (catFull(catalog.find((f) => f.key === key)?.category, picked)) { onLimit?.(); return; }
    setPicked((p) => { const n = new Set(p); n.add(key); return n; });
  };
  const pickedCnt = (pred: (f: ProductOption) => boolean) => catalog.filter((f) => pred(f) && picked.has(f.key)).length;
  const totalCnt = (pred: (f: ProductOption) => boolean) => catalog.filter(pred).length;
  // 현재 노드(1단계, 선택 시 2단계) + 검색에 맞는 FAQ. 소제목(2단계)별로 안정 정렬.
  const list = catalog
    .filter((f) => f.category === node.c1 && (!node.c2 || f.brand === node.c2) && (!q || f.title.includes(q)))
    .sort((a, b) => subsOf(node.c1).indexOf(a.brand ?? '') - subsOf(node.c1).indexOf(b.brand ?? ''));
  const openable = list.filter((f) => !isAdded(f));
  const allOn = openable.length > 0 && openable.every((f) => picked.has(f.key));
  const toggleAll = () => {
    if (allOn) { setPicked((p) => { const n = new Set(p); openable.forEach((f) => n.delete(f.key)); return n; }); return; }
    const n = new Set(picked);
    let hit = false;
    for (const f of openable) { if (n.has(f.key)) continue; if ((maxPick != null && n.size >= maxPick) || catFull(f.category, n)) { hit = true; break; } n.add(f.key); }
    setPicked(n);
    if (hit) onLimit?.();
  };
  const submit = () => {
    const byCat = new Map<string, ProductOption[]>();
    for (const f of catalog) if (picked.has(f.key)) { const a = byCat.get(f.category as string) ?? []; a.push(f); byCat.set(f.category as string, a); }
    onAdd([...byCat.entries()].map(([category, items]) => ({ category, items })));
  };
  let lastSub = '';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex h-[72vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[14px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-2 border-b border-[var(--line2)] px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-[14px] font-bold text-[var(--ink)]">FAQ 조회</h2>
            <p className="text-[13px] text-[var(--ink4)]">2단계 카테고리는 <b className="text-[var(--ink2)]">{subWord}</b>에 자동으로 들어갑니다.</p>
          </div>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[230px_minmax(0,1fr)]">
          {/* 좌: 1단계▸2단계 트리 */}
          <nav className="min-h-0 overflow-y-auto border-r border-[var(--line2)] bg-[var(--th2,#fafbfc)] p-2" aria-label="FAQ 카테고리">
            {cats.map((c1) => {
              const isOpen = !!open[c1]; const p1 = pickedCnt((f) => f.category === c1); const n1 = totalCnt((f) => f.category === c1);
              const on1 = node.c1 === c1 && !node.c2;
              return (
                <div key={c1}>
                  <button type="button" onClick={() => { setNode({ c1, c2: '' }); setOpen((o) => ({ ...o, [c1]: node.c1 === c1 && !node.c2 ? !o[c1] : true })); }}
                    className={cn('flex w-full items-center gap-1 rounded-[6px] px-2 py-2 text-left text-[14px]', on1 ? 'bg-[var(--ac2)] font-semibold text-[var(--ac)]' : 'text-[var(--ink2)] hover:bg-[var(--surface-hover,#f1f3f5)]')}>
                    <span className="grid h-3.5 w-3.5 shrink-0 place-items-center text-[var(--ink4)]">{isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}</span>
                    <span className="min-w-0 flex-1 truncate">{c1}</span>
                    <span className={cn('shrink-0 text-[12px] tabular-nums', on1 ? 'text-[var(--ac)]' : 'text-[var(--ink4)]')}>{p1 ? `${p1} / ` : ''}{n1}</span>
                  </button>
                  {isOpen && (
                    <div className="ml-[18px] border-l border-[var(--line2)] pl-1">
                      {subsOf(c1).map((c2) => {
                        const p2 = pickedCnt((f) => f.brand === c2 && f.category === c1); const n2 = totalCnt((f) => f.brand === c2 && f.category === c1);
                        const on2 = node.c1 === c1 && node.c2 === c2;
                        return (
                          <button key={c2} type="button" onClick={() => setNode({ c1, c2 })}
                            className={cn('flex w-full items-center gap-1 rounded-[6px] px-2 py-2 text-left text-[13px]', on2 ? 'bg-[var(--ac2)] font-semibold text-[var(--ac)]' : 'text-[var(--ink3)] hover:bg-[var(--surface-hover,#f1f3f5)]')}>
                            <span className="min-w-0 flex-1 truncate">{c2}</span>
                            <span className={cn('shrink-0 text-[12px] tabular-nums', on2 ? 'text-[var(--ac)]' : 'text-[var(--ink4)]')}>{p2 ? `${p2} / ` : ''}{n2}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          {/* 우: 검색 + 전체 선택 + FAQ 리스트(2단계 소제목 묶음) */}
          <div className="flex min-h-0 flex-col p-3">
            <div className="flex h-[36px] items-center gap-1.5 rounded-[6px] border border-[var(--line2)] px-2">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="FAQ 제목 검색" className="h-full min-w-0 flex-1 bg-transparent text-[14px] focus:outline-none" />
            </div>
            <label className="mt-2 flex items-center gap-2 rounded-[6px] bg-[var(--th)] px-2 py-2 text-[13px] font-semibold text-[var(--ink2)]">
              <input type="checkbox" checked={allOn} disabled={openable.length === 0} onChange={toggleAll} className="h-3.5 w-3.5 accent-[var(--ac)]" />
              <span>{node.c1}{node.c2 ? ` › ${node.c2}` : ''} 전체 선택</span>
              <span className="ml-auto text-[12px] font-normal text-[var(--ink4)]">{list.length}건</span>
            </label>
            <div className="mt-1.5 min-h-0 flex-1 overflow-y-auto">
              {list.length === 0 ? <p className="py-10 text-center text-[14px] text-[var(--ink4)]">조건에 맞는 FAQ가 없습니다.</p> : (() => { lastSub = ''; return list.map((f) => {
                const added = isAdded(f); const on = picked.has(f.key);
                const head = !node.c2 && f.brand !== lastSub ? (lastSub = f.brand ?? '') : null;
                return (
                  <React.Fragment key={f.key}>
                    {head && <p className="px-1 pb-1 pt-2 text-[12px] font-bold text-[var(--ink4)]">{head}</p>}
                    <button type="button" disabled={added} onClick={() => toggle(f.key)}
                      className={cn('flex w-full items-center gap-2.5 rounded-[8px] px-2 py-2 text-left', added ? 'cursor-not-allowed opacity-55' : on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                      <span className={cn('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] border', on ? 'border-[var(--ac)] bg-[var(--ac)] text-white' : 'border-[var(--line3)]')}>{on && <Check className="h-3 w-3" />}</span>
                      <span className="min-w-0 flex-1 truncate text-[14px] text-[var(--ink)]">{f.title}</span>
                      {added && <span className="shrink-0 text-[12px] text-[var(--ink4)]">이미 추가됨</span>}
                    </button>
                  </React.Fragment>
                );
              }); })()}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-[var(--line2)] p-3">
          <span className="text-[13px] text-[var(--ink4)]">{picked.size}개 선택{maxPick != null ? ` · 최대 ${maxPick}개` : ''}</span>
          <button type="button" disabled={picked.size === 0} onClick={submit}
            className="ml-auto h-[40px] rounded-[10px] bg-[var(--ac)] px-6 text-[14px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">가져오기{picked.size > 0 ? ` (${picked.size})` : ''}</button>
        </div>
      </div>
    </div>
  );
}

// 아이콘 선택 모달 — 메뉴/칩 아이템의 아이콘을 아이콘 세트에서 고른다(2026-11-05 사용자 요청: 아이콘 영역 클릭 시 모달).
const MENU_ICON_SET = ['Grid2x2', 'LayoutGrid', 'Gift', 'Tag', 'Crown', 'Star', 'Ticket', 'Film', 'Globe', 'Smartphone', 'Headphones', 'Gauge', 'Receipt', 'Coins', 'Users', 'CreditCard', 'Boxes', 'Signal', 'IdCard', 'RefreshCw', 'Repeat', 'FileText', 'Bell', 'Heart', 'MapPin', 'Wallet', 'ShoppingBag', 'Percent', 'Calendar', 'Bookmark'];
function IconPickerModal({ current, onClose, onPick }: { current?: string | null; onClose: () => void; onPick: (icon: string) => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md overflow-hidden rounded-[14px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-4 py-3">
          <ImageIcon className="h-4 w-4 text-[var(--ac)]" />
          <h2 className="text-[14px] font-bold text-[var(--ink)]">아이콘 선택</h2>
          <span className="text-[12px] text-[var(--ink4)]">아이콘 세트에서 고르세요</span>
          <button type="button" onClick={onClose} className="ml-auto grid h-7 w-7 place-items-center rounded-[6px] text-[var(--ink4)] hover:bg-[var(--th)]"><X className="h-4 w-4" /></button>
        </div>
        <div className="grid max-h-[50vh] grid-cols-6 gap-2 overflow-y-auto p-4">
          {MENU_ICON_SET.map((n) => {
            const src = `lucide:${n}`; const on = current === src;
            return (
              <button key={n} type="button" onClick={() => onPick(src)} title={n}
                className={cn('grid aspect-square place-items-center rounded-[8px] border transition', on ? 'border-[var(--ac)] bg-[var(--ac2)] text-[var(--ac)]' : 'border-[var(--line2)] bg-white text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                <ItemIcon src={src} iconClass="h-5 w-5" imgClass="h-5 w-5" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// '채우기 → 불러오기' 모달(2단) — 좌: 분류, 우: 그 분류의 항목 멀티선택(2026-11-09 사용자 요청: 3번 카테고리 모달처럼 좌우 2단으로).
//  ※ 3번(ChipLoadModal)과의 차이 = 여기서는 '항목만' 담는다(카테고리 탭/칩을 만들지 않음). 좌측 분류는 탐색용 필터일 뿐이고, 담기면 평면 리스트(onAdd(ps))로만 들어간다.
function ProductLoadModal({ catalog, cornerType, onClose, onAdd, single, promo, mission, maxPick, onLimit, existing }: { catalog: ProductOption[]; cornerType: string; onClose: () => void; onAdd: (ps: ProductOption[]) => void; single?: boolean; promo?: boolean; mission?: boolean; maxPick?: number; onLimit?: () => void; existing?: { label: string; sub?: string }[] }) {
  const [q, setQ] = React.useState('');
  // 좌측 분류 = '전체' + 카탈로그 실제 카테고리. 전체는 전 항목(검색 가능), 나머지는 해당 분류만.
  const realCats = React.useMemo(() => { const s: string[] = []; for (const o of catalog) { const c = o.category ?? '기타'; if (!s.includes(c)) s.push(c); } return s; }, [catalog]);
  const cats = React.useMemo(() => ['전체', ...realCats], [realCats]);
  const [active, setActive] = React.useState('전체');
  const [checked, setChecked] = React.useState<Set<string>>(new Set());
  const query = q.trim().toLowerCase();
  const list = catalog.filter((o) => (active === '전체' || (o.category ?? '기타') === active) && (!query || `${o.brand} ${o.title}`.toLowerCase().includes(query)));
  // 혜택형 = 3단(분류 → 브랜드 → 혜택). 가운데 칸엔 '브랜드'만 떠서 브랜드×혜택 폭발을 막고,
  //  브랜드를 누르면 '옆 칸(3단)'에 그 브랜드 혜택이 바로 뜬다(드릴인 아님, 2026-12-04 사용자). 상품·배너 등은 2단 평면 목록 유지.
  const isBenefit = cornerType === '혜택·오퍼형' || cornerType === '혜택형';
  // 이벤트형 = 프로모션 이벤트 리스트 불러오기(2026-12-04 사용자). 브랜드×혜택 3단이 아니라 '이벤트 평면 목록 + 유형 칩 필터'로 띄운다.
  //  brandMode = 제휴사형 등 '브랜드→혜택 택1' 마스터-디테일(이벤트형은 제외). chipFilter = 상단 분류 칩(혜택형·이벤트형 공용).
  // 미션형 = 적립/참여 미션 평면 목록(브랜드×혜택 3단 아님) — 이벤트형(promo)과 같은 평면 리스트, 우측에 CTA 라벨 칩(2026-12-04 사용자).
  const brandMode = isBenefit && !promo && !mission;
  // 미션형도 '프로모션 미션 리스트형' — 상단 '미션 유형(적립/돈 버는 미션)' 칩 필터 + 평면 목록(2026-12-04 사용자 확정).
  const chipFilter = isBenefit || promo || mission;
  const [brandSel, setBrandSel] = React.useState<string | null>(null);
  const brandKey = (o: ProductOption) => o.brand || o.title;
  // 이미 리스트에 담긴 항목은 다시 못 담게 비활성(2026-12-09 사용자: 공차가 담겨 있으면 공차를 또 채울 수 없어야 함).
  //  행 매핑(addFromCatalog)과 같은 기준 — label=title, sub=size ?? brand. 브랜드형(제휴사)은 '브랜드당 혜택 1개'라 브랜드 단위로 막는다.
  const isAdded = (o: ProductOption) => !!existing?.some((e) => e.label === o.title && (e.sub ?? '') === (o.size ?? o.brand ?? ''));
  const brandAdded = (brand: string) => !!existing?.some((e) => (e.sub || e.label) === brand);
  const brandGroups = React.useMemo(() => {
    const m = new Map<string, ProductOption[]>();
    for (const o of list) { const b = brandKey(o); if (!m.has(b)) m.set(b, []); m.get(b)!.push(o); }
    return Array.from(m, ([brand, items]) => ({ brand, items, logo: items.find((i) => i.imageUrl)?.imageUrl ?? null }));
  }, [list]);
  const detailItems = React.useMemo(() => (brandSel ? catalog.filter((o) => brandKey(o) === brandSel) : []), [brandSel, catalog]);
  // 단수형(배너 단수형 등)은 라디오 — 한 번에 하나만 선택(이전 선택을 교체). 다중형은 체크박스 누적(2026-12-03 사용자 요청: 배너 단수형 모달 라디오).
  // 상한(maxPick) 초과 체크 시 토스트(onLimit)로 막는다 — onLimit(부모 setState)은 setChecked 업데이터 '밖'에서 호출(렌더 중 부모 업데이트 경고 회피). 2026-12-04 사용자: 혜택 리스트 전체 최대 4개.
  const toggle = (k: string) => {
    if (single) { setChecked((prev) => (prev.has(k) ? new Set() : new Set([k]))); return; }
    if (checked.has(k)) { setChecked((prev) => { const n = new Set(prev); n.delete(k); return n; }); return; }
    if (maxPick != null && checked.size >= maxPick) { onLimit?.(); return; }
    setChecked((prev) => { const n = new Set(prev); n.add(k); return n; });
  };
  // 혜택형 3단 디테일 = 브랜드당 '문구(혜택) 택1' — 라디오. 같은 브랜드의 다른 혜택을 고르면 이전 선택 해제(2026-12-04 사용자).
  const pickBenefit = (k: string) => {
    if (checked.has(k)) { setChecked((prev) => { const n = new Set(prev); n.delete(k); return n; }); return; } // 같은 혜택 재클릭 → 해제
    const brandHad = detailItems.some((it) => checked.has(it.key)); // 같은 브랜드에 이미 선택이 있으면 교체(순증 아님)라 상한에 안 걸림
    if (!brandHad && maxPick != null && checked.size >= maxPick) { onLimit?.(); return; }
    setChecked((prev) => { const n = new Set(prev); for (const it of detailItems) n.delete(it.key); n.add(k); return n; }); // 같은 브랜드 기존 선택 해제 후 교체
  };
  // 분류별 선택 개수(좌측 배지) — '항목만' 담는 것을 드러내되, 어느 분류에서 몇 개 골랐는지 보이게.
  const countIn = (c: string) => catalog.filter((o) => (o.category ?? '기타') === c && checked.has(o.key)).length;
  const submit = () => onAdd(catalog.filter((o) => checked.has(o.key)));
  const kindWord = promo ? '이벤트' : mission ? '미션' : cornerType === '상태 안내형' ? '상태 카드' : cornerType === '프로필형' ? '프로필 카드' : cornerType === '업무 진입형' ? '메뉴' : cornerType === '콘텐츠 안내형' ? '영화' : cornerType === '배너형' ? '배너' : cornerType === '혜택·오퍼형' ? '혜택' : '상품';
  const kindLabel = promo ? '프로모션 관리에 등록된 이벤트에서 선택(이름·전시기간·상태 함께)' : mission ? '프로모션 관리에 등록된 미션에서 선택(미션 유형·미션명·문구 함께)' : cornerType === '콘텐츠 안내형' ? '지금 등록된 영화에서 선택' : cornerType === '상태 안내형' ? '완성된 상태 카드를 통째로 선택 — 값은 고객 데이터로 자동' : cornerType === '프로필형' ? '완성된 프로필 카드를 통째로 선택 — 값은 고객 데이터로 자동' : cornerType === '배너형' ? '배너 캠페인 관리에 등록된 배너에서 선택(이미지·문구·랜딩 함께)' : cornerType === '업무 진입형' ? '메뉴 관리에 등록된 메뉴에서 선택' : `${kindWord} 분류에서 선택`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className={cn('flex h-[72vh] w-full flex-col overflow-hidden rounded-[14px] bg-white shadow-xl', brandMode ? 'max-w-[860px]' : 'max-w-[760px]')} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ac)]" />
          <h2 className="text-[14px] font-bold text-[var(--ink)]">{kindWord} 불러오기</h2>
          <span className="text-[12px] text-[var(--ink4)]">{kindLabel} · 항목만 담기(카테고리 탭 없음)</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
        </div>
        {/* 상단: 이름 검색(전체 폭) — 2026-12-04 사용자: 검색 필터를 맨 위로. */}
        <div className="border-b border-[var(--line2)] p-2.5">
          <div className="flex items-center gap-2 rounded-[8px] border border-[var(--line3)] bg-white px-3">
            <Search className="h-4 w-4 text-[var(--ink4)]" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setBrandSel(null); }} placeholder="이름 검색…" className="h-9 flex-1 bg-transparent text-sm outline-none" autoFocus />
          </div>
        </div>
        {/* 혜택형·이벤트형: 분류를 '상단 칩 행'으로(좌측 컬럼 제거) → 본문을 브랜드|혜택(혜택형) 또는 이벤트 평면 목록(이벤트형)으로 안정화(2026-12-04 사용자). */}
        {chipFilter && (
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--line2)] px-2.5 py-2">
            {cats.map((c) => {
              const cnt = c === '전체' ? checked.size : countIn(c);
              const on = active === c;
              return (
                <button key={c} type="button" onClick={() => { setActive(c); setBrandSel(null); }}
                  className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] transition', on ? 'bg-[var(--ac)] font-semibold text-white' : 'bg-[var(--th)] text-[var(--ink2)] hover:bg-[var(--line2)]')}>
                  {c}{cnt > 0 && <span className={cn('tabular-nums font-bold', on ? 'text-white' : 'text-[var(--ac)]')}>{cnt}</span>}
                </button>
              );
            })}
          </div>
        )}
        <div className="flex min-h-0 flex-1">
          {/* 상품·배너 등: 좌측 분류 컬럼(혜택형·이벤트형은 위 칩 행으로 대체). */}
          {!chipFilter && (
          <div className="w-[170px] shrink-0 overflow-y-auto border-r border-[var(--line2)] p-2">
            {cats.map((c) => {
              const cnt = c === '전체' ? checked.size : countIn(c);
              return (
                <button key={c} type="button" onClick={() => { setActive(c); setBrandSel(null); }}
                  className={cn('mb-0.5 flex w-full items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-left text-[13px]', active === c ? 'bg-[var(--ac2)] font-semibold text-[var(--ac)]' : 'text-[var(--ink2)] hover:bg-[var(--th)]')}>
                  <span className="min-w-0 flex-1 truncate">{c}</span>
                  {cnt > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[var(--ac)] px-1 text-[10px] font-bold text-white">{cnt}</span>}
                </button>
              );
            })}
          </div>
          )}
          {brandMode ? (
            <>
              {/* 좌: 브랜드 목록(마스터) — 누르면 옆에 그 브랜드 혜택이 바로 뜬다(드릴인 아님). */}
              <div className="w-[300px] shrink-0 overflow-y-auto border-r border-[var(--line2)] p-2">
                <p className="px-1 pb-1.5 pt-1 text-[12px] font-semibold text-[var(--ink3)]">{active} <span className="font-normal text-[var(--ink4)]">· 브랜드 {brandGroups.length}개</span></p>
                {brandGroups.length === 0 ? <p className="py-10 text-center text-[13px] text-[var(--ink4)]">검색 결과가 없습니다.</p> : brandGroups.map((g) => {
                  const sel = g.items.filter((i) => checked.has(i.key)).length;
                  const on = brandSel === g.brand;
                  const added = brandAdded(g.brand);
                  return (
                    <button key={g.brand} type="button" disabled={added} onClick={() => setBrandSel(g.brand)} className={cn('flex w-full items-center gap-2.5 rounded-[8px] px-2 py-2 text-left', added ? 'cursor-not-allowed opacity-55' : on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-[var(--ac2)] text-[var(--ac)]"><ItemIcon src={g.logo} brand={g.brand} iconClass="h-5 w-5" imgClass="h-full w-full object-cover" /></span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-[13px] font-semibold', on ? 'text-[var(--ac)]' : 'text-[var(--ink)]')}>{g.brand}</span>
                        <span className="block truncate text-[11px] text-[var(--ink4)]">혜택 {g.items.length}개</span>
                      </span>
                      {sel > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-[var(--ac)] px-1 text-[10px] font-bold text-white">{sel}</span>}
                      {added
                        ? <span className="shrink-0 text-[12px] text-[var(--ink4)]">이미 추가됨</span>
                        : <ChevronRight className={cn('h-4 w-4 shrink-0', on ? 'text-[var(--ac)]' : 'text-[var(--ink4)]')} />}
                    </button>
                  );
                })}
              </div>
              {/* 우: 선택한 브랜드의 혜택(디테일) — 문구 택1 라디오. */}
              <div className="min-h-0 flex-1 overflow-y-auto p-2">
                {!brandSel ? (
                  <p className="grid h-full place-items-center px-4 text-center text-[13px] leading-relaxed text-[var(--ink4)]">왼쪽에서 브랜드를 선택하면<br />담을 수 있는 혜택이 여기 표시됩니다.</p>
                ) : (
                  <>
                    <p className="px-1 pb-1.5 pt-1 text-[13px] font-bold text-[var(--ink)]">{brandSel} <span className="font-normal text-[var(--ink4)]">· 혜택 {detailItems.length}개 · 문구 1개만 선택</span></p>
                    {detailItems.map((p) => {
                      const on = checked.has(p.key);
                      return (
                        <button key={p.key} type="button" onClick={() => pickBenefit(p.key)} className={cn('flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left', on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                          <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">{p.title || <span className="text-[var(--ink4)]">(혜택 문구 미등록 · 운영자 입력)</span>}</span>
                            <span className="block truncate text-[11px] text-[var(--ink4)]">{[p.brand, p.badge].filter(Boolean).join(' · ') || '혜택'}</span>
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            </>
          ) : (
            /* 이벤트형(promo)=프로모션 이벤트 평면 목록 / 그 외(상품·배너·메뉴)=분류 | 평면 목록 */
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              <p className="px-1 pb-1.5 pt-1 text-[12px] font-semibold text-[var(--ink3)]">{active} <span className="font-normal text-[var(--ink4)]">· {promo ? '이벤트' : mission ? '미션' : ''} {list.length}개</span></p>
              {list.length === 0 ? <p className="py-10 text-center text-[13px] text-[var(--ink4)]">검색 결과가 없습니다.</p> : list.map((p) => {
                const on = checked.has(p.key);
                const added = isAdded(p);
                return (
                  <button key={p.key} type="button" disabled={added} onClick={() => toggle(p.key)} className={cn('flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left', added ? 'cursor-not-allowed opacity-55' : on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                    {single
                      ? <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                      : <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border', on ? 'border-[var(--ac)] bg-[var(--ac)] text-white' : 'border-[var(--line3)]')}>{on && <Check className="h-3 w-3" />}</span>}
                    {promo ? (
                      /* 이벤트 = 로고 대신 티켓 아이콘(프로모션엔 브랜드 이미지가 없음) */
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] bg-[var(--ac2)] text-[var(--ac)]"><Ticket className="h-5 w-5" /></span>
                    ) : (
                      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-[var(--ac2)] text-[var(--ac)]">
                        <ItemIcon src={p.imageUrl} brand={p.brand || p.title} iconClass="h-5 w-5" imgClass="h-full w-full object-cover" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      {/* 미션 = 유형 배지(적립/돈 버는 미션) + 미션 타이틀 한 줄. 이벤트 등은 타이틀만. */}
                      <span className="flex items-center gap-1.5">
                        {mission && p.category && <span className="shrink-0 rounded-[4px] bg-[var(--ac2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ac)]">{p.category}</span>}
                        <span className="min-w-0 truncate text-[13px] font-semibold text-[var(--ink)]">{p.title}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-[var(--ink4)]">{[p.brand, p.price].filter(Boolean).join(' · ')}</span>
                    </span>
                    {(promo || mission) && p.badge && (
                      /* 상태 칩 — 프로모션 목록의 상태 표기를 그대로(진행중·기간종료 등) */
                      <span className={cn('shrink-0 rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold', /진행중/.test(p.badge) ? 'bg-[#e6f6ec] text-[#00a058]' : /중단|종료/.test(p.badge) ? 'bg-[var(--th)] text-[var(--ink4)]' : 'bg-[var(--ac2)] text-[var(--ac)]')}>{p.badge}</span>
                    )}
                    {/* 미션 CTA 라벨 칩(지금 받기·쇼핑하기 등) 제거 — 버튼 글씨는 불러오기 목록에 안 보여준다(2026-12-09 사용자). 버튼 라벨은 담은 뒤 행에서 운영자가 정한다. */}
                    {added && <span className="shrink-0 text-[12px] text-[var(--ink4)]">이미 추가됨</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="border-t border-[var(--line2)] p-3">
          <button type="button" disabled={checked.size === 0} onClick={submit}
            className="h-[44px] w-full rounded-[10px] bg-[var(--ac)] text-[14px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">{promo ? '이벤트 담기' : mission ? '미션 담기' : kindWord === '배너' ? '배너 가져오기' : (kindWord === '상태 카드' || kindWord === '프로필 카드') ? `${kindWord} 가져오기` : (kindWord === '메뉴' || kindWord === '영화' ? `${kindWord} 추가` : '이 항목 담기')}{!single && checked.size > 0 ? ` (${checked.size})` : ''}</button>
        </div>
      </div>
    </div>
  );
}

// 혜택 프로그램형 전용 불러오기 모달 — '한 카드 = 한 프로그램'(2026-12-04 사용자: 한 카드엔 하나만 불러온다).
//  좌: 프로그램 리스트(라디오 택1) · 우: 그 프로그램의 혜택을 '체크박스 다중 선택'해 담을 것만 고른다(2026-12-04 사용자: 담길 혜택 여러 개 중에 고름). 타이틀(상단 문구)은 가져오지 않는다.
function ProgramLoadModal({ current, onClose, onPick }: { current?: string | null; onClose: () => void; onPick: (p: BenefitProgram, benefits: BenefitProgram['benefits']) => void }) {
  const [sel, setSel] = React.useState<string | null>(current ?? null);
  const [q, setQ] = React.useState('');
  const [checked, setChecked] = React.useState<Set<string>>(new Set());
  const query = q.trim().toLowerCase();
  const list = BENEFIT_PROGRAMS.filter((p) => !query || p.title.toLowerCase().includes(query));
  const selected = BENEFIT_PROGRAMS.find((p) => p.key === sel) ?? null;
  // 프로그램을 고르면 혜택은 '전부 미선택'으로 시작 — 운영자가 담을 혜택을 직접 클릭해 체크한다(2026-12-04 사용자: 초기부터 체크하지 말고 클릭하면 체크).
  const pickProgram = (key: string) => {
    setSel(key);
    setChecked(new Set());
  };
  const toggleBenefit = (k: string) => setChecked((prev) => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const allOn = !!selected && selected.benefits.length > 0 && selected.benefits.every((b) => checked.has(b.key));
  const toggleAll = () => { if (!selected) return; setChecked(allOn ? new Set() : new Set(selected.benefits.map((b) => b.key))); };
  const pickedBenefits = selected ? selected.benefits.filter((b) => checked.has(b.key)) : [];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex h-[72vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[14px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ac)]" />
          <h2 className="text-[14px] font-bold text-[var(--ink)]">혜택 프로그램 불러오기</h2>
          <span className="text-[12px] text-[var(--ink4)]">프로그램 1개를 고르고, 담을 혜택을 선택하세요</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
        </div>
        <div className="border-b border-[var(--line2)] p-2.5">
          <div className="flex items-center gap-2 rounded-[8px] border border-[var(--line3)] bg-white px-3">
            <Search className="h-4 w-4 text-[var(--ink4)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="프로그램 검색…" className="h-9 flex-1 bg-transparent text-sm outline-none" autoFocus />
          </div>
        </div>
        <div className="flex min-h-0 flex-1">
          {/* 좌: 혜택 프로그램(페이지) 리스트 — 라디오 택1('한 카드 = 한 프로그램') */}
          <div className="w-[260px] shrink-0 overflow-y-auto border-r border-[var(--line2)] p-2">
            <p className="px-1 pb-1.5 pt-1 text-[12px] font-semibold text-[var(--ink3)]">혜택 프로그램 <span className="font-normal text-[var(--ink4)]">· {list.length}개</span></p>
            {list.length === 0 ? <p className="py-10 text-center text-[13px] text-[var(--ink4)]">검색 결과가 없습니다.</p> : list.map((p) => {
              const on = sel === p.key;
              return (
                <button key={p.key} type="button" onClick={() => pickProgram(p.key)} className={cn('mb-0.5 flex w-full items-center gap-2.5 rounded-[8px] px-2 py-2 text-left', on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                  <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-[13px] font-semibold', on ? 'text-[var(--ac)]' : 'text-[var(--ink)]')}>{p.title}</span>
                    <span className="block truncate text-[11px] text-[var(--ink4)]">혜택 {p.benefits.length}개</span>
                  </span>
                  <ChevronRight className={cn('h-4 w-4 shrink-0', on ? 'text-[var(--ac)]' : 'text-[var(--ink4)]')} />
                </button>
              );
            })}
          </div>
          {/* 우: 선택한 프로그램의 혜택 — 체크박스 다중 선택(담을 혜택만 고른다). 타이틀은 가져오지 않음. */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {!selected ? (
              <p className="grid h-full place-items-center px-4 text-center text-[13px] leading-relaxed text-[var(--ink4)]">왼쪽에서 혜택 프로그램을 선택하면<br />담을 혜택을 고를 수 있습니다.</p>
            ) : (
              <>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <p className="text-[13px] font-bold text-[var(--ink)]">{selected.title} <span className="font-normal text-[var(--ink4)]">· 담을 혜택 {pickedBenefits.length}/{selected.benefits.length}</span></p>
                  <button type="button" onClick={toggleAll} className="text-[12px] font-semibold text-[var(--ac)] hover:underline">{allOn ? '전체 해제' : '전체 선택'}</button>
                </div>
                <ul className="space-y-1">
                  {selected.benefits.map((b) => {
                    const on = checked.has(b.key);
                    return (
                      <li key={b.key}>
                        <button type="button" onClick={() => toggleBenefit(b.key)} className={cn('flex w-full items-center gap-3 rounded-[8px] border px-3 py-2 text-left transition', on ? 'border-[var(--ac)] bg-[var(--ac2)]' : 'border-[var(--line2)] hover:bg-[var(--th)]')}>
                          <span className={cn('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border', on ? 'border-[var(--ac)] bg-[var(--ac)] text-white' : 'border-[var(--line3)] text-transparent')}>{on && <Check className="h-3 w-3" />}</span>
                          <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--th)] text-[var(--ink4)]"><ItemIcon src={null} brand={b.sub} iconClass="h-4 w-4" imgClass="h-full w-full object-cover" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">{b.title}</span>
                            <span className="block truncate text-[11px] text-[var(--ink4)]">{b.sub}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </div>
        <div className="border-t border-[var(--line2)] p-3">
          <button type="button" disabled={!selected || pickedBenefits.length === 0} onClick={() => selected && pickedBenefits.length > 0 && onPick(selected, pickedBenefits)}
            className="h-[44px] w-full rounded-[10px] bg-[var(--ac)] text-[14px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">{!selected ? '프로그램을 선택하세요' : pickedBenefits.length === 0 ? '담을 혜택을 선택하세요' : `혜택 ${pickedBenefits.length}개 담기`}</button>
        </div>
      </div>
    </div>
  );
}

// 퀵메뉴(업무 진입형) 전용 불러오기 모달 — 판매 카탈로그가 아니라 '메뉴 관리(전체메뉴)'의 분류→그룹→페이지에서 고른다(2026-12-03 사용자 요청).
//  ProductLoadModal과 껍데기(좌 분류 / 우 검색·멀티선택 / 하단 담기)는 동일하되, 데이터가 메뉴 트리이고 FO 노출 가능한 페이지만 선택할 수 있다.
function MenuLoadModal({ onClose, onAdd, existingNames }: { onClose: () => void; onAdd: (pages: MenuPage[]) => void; existingNames?: Set<string> }) {
  const cats = React.useMemo(() => seedCategories(), []);
  const [active, setActive] = React.useState(cats[0]?.id ?? '');
  const [q, setQ] = React.useState('');
  // 메뉴는 한 번에 하나만 불러온다 — 라디오 단일 선택(2026-12-03 사용자 요청). 한 행에 하나의 메뉴.
  const [selected, setSelected] = React.useState<string | null>(null);
  const query = q.trim().toLowerCase();
  const cat = cats.find((c) => c.id === active) ?? cats[0];
  // 페이지(id) → 페이지 객체, 선택·담기용.
  const pageById = React.useMemo(() => { const m = new Map<string, MenuPage>(); for (const c of cats) for (const g of c.groups) for (const p of g.pages) m.set(p.id, p); return m; }, [cats]);
  const pick = (k: string) => setSelected((prev) => (prev === k ? null : k)); // 라디오 — 같은 항목 재클릭 시 해제
  const selectedInCat = (cid: string) => { const c = cats.find((x) => x.id === cid); if (!c || !selected) return false; return c.groups.some((g) => g.pages.some((p) => p.id === selected)); };
  const submit = () => { const p = selected ? pageById.get(selected) : null; onAdd(p ? [p] : []); };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex h-[72vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[14px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--ac)]" />
          <h2 className="text-[14px] font-bold text-[var(--ink)]">메뉴 불러오기</h2>
          <span className="text-[12px] text-[var(--ink4)]">메뉴 관리(전체메뉴)에 등록된 페이지에서 선택</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex min-h-0 flex-1">
          {/* 좌: 메뉴 분류(마이·혜택·상품·고객지원) */}
          <div className="w-[190px] shrink-0 overflow-y-auto border-r border-[var(--line2)] p-2">
            {cats.map((c) => (
                <button key={c.id} type="button" onClick={() => setActive(c.id)}
                  className={cn('mb-0.5 flex w-full items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-left text-[13px]', active === c.id ? 'bg-[var(--ac2)] font-semibold text-[var(--ac)]' : 'text-[var(--ink2)] hover:bg-[var(--th)]')}>
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  {selectedInCat(c.id) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ac)]" />}
                </button>
            ))}
          </div>
          {/* 우: 검색 + 그룹별 페이지 멀티선택(FO 노출 가능한 페이지만) */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-[var(--line2)] p-2.5">
              <div className="flex items-center gap-2 rounded-[8px] border border-[var(--line3)] bg-white px-3">
                <Search className="h-4 w-4 text-[var(--ink4)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="페이지명 검색…" className="h-9 flex-1 bg-transparent text-sm outline-none" autoFocus />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {(cat?.groups ?? []).map((g) => {
                const pages = g.pages.filter((p) => !query || p.name.toLowerCase().includes(query));
                if (!pages.length) return null;
                return (
                  <div key={g.id} className="mb-1.5">
                    <p className="px-1 pb-1 pt-1.5 text-[12px] font-semibold text-[var(--ink3)]">{g.name}</p>
                    {pages.map((p) => {
                      const exposed = isPageExposed(cat, g, p); // 서비스 차단·미노출 페이지는 선택 불가
                      const added = !!existingNames?.has(p.name); // 이미 리스트에 담긴 메뉴는 다시 못 담는다(2026-12-09 사용자)
                      const on = selected === p.id;
                      return (
                        <button key={p.id} type="button" disabled={!exposed || added} onClick={() => pick(p.id)}
                          className={cn('flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left', !exposed ? 'cursor-not-allowed opacity-45' : added ? 'cursor-not-allowed opacity-55' : on ? 'bg-[var(--ac2)]' : 'hover:bg-[var(--th)]')}>
                          <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">{p.name}</span>
                            <span className="block truncate text-[11px] text-[var(--ink4)]">{p.url}</span>
                          </span>
                          {!exposed && <span className="shrink-0 rounded-[4px] bg-[var(--th)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink4)]">{p.blocked ? '서비스 차단' : '미노출'}</span>}
                          {exposed && added && <span className="shrink-0 text-[12px] text-[var(--ink4)]">이미 추가됨</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
              {!(cat?.groups ?? []).some((g) => g.pages.some((p) => !query || p.name.toLowerCase().includes(query))) && (
                <p className="py-10 text-center text-[13px] text-[var(--ink4)]">검색 결과가 없습니다.</p>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-[var(--line2)] p-3">
          <button type="button" disabled={!selected} onClick={submit}
            className="h-[44px] w-full rounded-[10px] bg-[var(--ac)] text-[14px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">이 메뉴 담기</button>
        </div>
      </div>
    </div>
  );
}

// ③ 컴포넌트 리스트 행 — dnd-kit 정렬 래퍼(드래그 핸들만 활성화, 2026-11-06 사용자 요청: 우측 패널 순서 변경).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function SortableFillRow({ id, noBorder, children }: { id: string; noBorder?: boolean; children: (h: { setRef: (el: HTMLElement | null) => void; props: any }) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  // noBorder = 자식(ChipRow)이 스스로 border-b를 그린다 → 래퍼는 보더 생략(이중 보더 방지, 2026-12-03 사용자: 퀵메뉴 한 줄씩).
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn('bg-white', !noBorder && 'border-b border-[var(--line2)] last:border-b-0', isDragging && 'relative z-10 opacity-80 shadow-lg')}>
      {children({ setRef: setActivatorNodeRef, props: { ...attributes, ...listeners } })}
    </div>
  );
}

// 미션(출석체크·룰렛) 콘텐츠 프리셋 — '연결할 미션'을 고르면 보상 행(아이콘·보상명·설명·버튼명)이 자동 생성되고,
//  운영자가 ③ 컴포넌트에서 자유롭게 바꿀 수 있다(2026-12-04 사용자 요청: SB node 34161-163935처럼 인풋으로 변경 가능). 아이콘은 로컬 등록.
const MISSION_PRESETS: Record<string, { title: string; sub: string; btn: string }> = {
  '출석체크 7일 챌린지': { title: '룰렛 응모권 1장', sub: '7일 연속 출석 시', btn: '출석하기' },
  '매일 출석 이벤트': { title: '포인트 100P', sub: '출석할 때마다', btn: '출석하기' },
  '주말 출석 보너스': { title: '데이터 쿠폰 1GB', sub: '주말 출석 완료 시', btn: '출석하기' },
  '행운 룰렛 이벤트 (상시)': { title: '매일 룰렛 1회', sub: '하루 한 번 참여', btn: '룰렛 돌리기' },
  '매일 룰렛 챌린지': { title: '추가 응모권', sub: '일일 미션 달성 시', btn: '참여하기' },
  '신규 가입 룰렛': { title: '웰컴 룰렛', sub: '가입 첫 주 한정', btn: '룰렛 돌리기' },
};

function CornerDetailBody({ template, corner, libCorners, onPreviewFallback, onFallbackChange, onRecSourceChange, onOptionsChange, onPreviewPatch, onToast, onPersonalChange }: { template: PTemplate; corner: PCorner; libCorners: LibCorner[]; onPreviewFallback: (on: boolean) => void; onFallbackChange: (fb: '미노출' | '운영자 편성으로 대체', sync?: boolean) => void; onRecSourceChange: (src: string) => void; onOptionsChange: (opts: Record<string, boolean>, ctaLabel?: string, sync?: boolean) => void; onPreviewPatch: (patch: Record<string, unknown>, sync?: boolean) => void; onToast: (m: string) => void; onPersonalChange: (on: boolean) => void }) {
  // 프로필형(업무 진입형) = 고객 정보(이름·휴대폰 등)라 '무조건 CVM 데이터 연동' 고정(2026-11-05 사용자 요청).
  const layoutDetailStr = corner.layoutDetail ?? corner.layout ?? '';
  const isProfile = corner.cornerType === '업무 진입형' && /프로필/.test(layoutDetailStr);
  // 상태 안내형 = '어떤 상태 카드를 어떤 순서로'는 운영자가 뭉텅이로 편성, 값·보조문구는 런타임 고객 데이터(@me). → 운영자 편성 고정(2026-11-05 사용자 요청).
  const isStatus = corner.cornerType === '업무 진입형' && /상태|아이콘.?이미지/.test(layoutDetailStr);
  // 바코드형 = 멤버십 바코드. 값(번호)은 회원 인증 기반 런타임 발급 → 어드민은 라벨·갱신 주기 정책만(2026-11-05 사용자 요청).
  const isBarcode = corner.cornerType === '바코드형';
  // 추천질의형(홈 AI) = 콘텐츠 '불러오기'가 아니라 추천 질의어를 AI로 생성/직접 입력(최대 2개·≤20자). SB [홈]유형(2026-11-25 사용자 요청).
  const isRecQuery = corner.cornerType === '업무 진입형' && /추천\s*질의/.test(`${layoutDetailStr} ${corner.name}`);
  // 퀵메뉴(업무 진입형 카테고리 탭) = 메뉴 아이템 6+6(운영자+추천). 채우는 방식 노출 대상(프로필·상태·바코드·추천질의 제외, 2026-11-25 사용자 요청).
  const isQuickMenu = corner.cornerType === '업무 진입형' && !isProfile && !isStatus && !isRecQuery;
  // 홈형 추천카드(DSP_05 CN-DSP-0100) = 개인화(CVM NBA 3개) / 운영(수동 입력) 택1. 전용 ②/③ 폼(2026-11-30 사용자 스펙).
  const isHome = corner.cornerType === '홈형';
  // 메인형 '추천 카드'(무타이틀)는 상단 타이틀이 없는 유형 — ⑤ 운영자 편성 대체의 '상단 타이틀' 입력을 숨긴다. 판정은 미리보기(HomeCardPreview hasTitle)와 동일(2026-12-09 사용자 요청).
  const homeHasTitle = isHome && `${corner.layoutDetail ?? ''} ${corner.layout ?? ''} ${corner.name}`.includes('타이틀');
  // 출석체크형·룰렛형 = '무조건 개인화'(2026-11-25 사용자 요청). 운영자 구성 선택 불가 · 자동으로 개인화로 고정.
  // 미션(출석체크·룰렛) — 코너 카드(미션/룰렛 타이틀·내용)는 일반 코너처럼 편집하되(forcePersonal=false로 ②/③·코너 카드 유지), '연결할 미션' 드롭다운(어떤 출석체크/룰렛을 들고올지)은 살려둔다(2026-11-30 사용자 요청).
  const forcePersonal = false;
  const isMission = /(출석체크|룰렛)/.test(corner.name) && corner.canPersonal;
  // 미션형(출석체크·룰렛) = 고정 틀 → 콘텐츠를 조립하지 않고 '운영 중인 미션'에 연결(2026-11-26 사용자 확정 A안). 데모 로컬 상태.
  const isRoulette = /룰렛/.test(corner.name);
  // 출석체크형·룰렛형 = '여러 출석체크 중 고객에게 맞는 1개를 보여준다'(단일 노출) — 2026-12-04 사용자 재확정.
  //  2택: ① 운영자 편성 + 추천(기본·CVM 데이터 연동) = 운영자가 껍데기(상단 이미지·타이틀·CTA) 고정 + '어떤 출석체크냐(ID)'만 추천이 고객마다 택1.
  //         ② 운영자 편성 = 운영자가 '모두에게 동일한' 출석체크 1개 고정(개인화 없음).
  //  '전부 추천(구좌 전체 추천=껍데기까지 CVM이 채우는 빈 구좌)'은 출석체크 껍데기를 운영자가 세팅해야 하므로 차단(missionNoFullRec).
  const isBenefitCorner = corner.cornerType === '혜택·오퍼형' || corner.cornerType === '혜택형';
  const benefitLayout = (corner.name.split('·')[1] ?? corner.layoutDetail ?? '').trim();
  const isListLayout = /리스트형/.test(benefitLayout);
  const isCarouselLayout = /캐러셀|가로/.test(benefitLayout); // 캐러셀형(가로 스크롤 카드) — 혜택프로그램 캐러셀의 금액·뱃지 노출 판정
  const missionNoFullRec = isMission;  // 출석체크·룰렛 = '전부 추천(구좌 전체 추천)' 차단, 운영자 편성 ↔ 운영자 편성 + 추천 2택
  const missionUnit = isRoulette ? '룰렛' : '출석체크';  // 미션 유형별 단위어(안내문·셀렉터 공용)
  const recChoice = (isBenefitCorner || isBarcode) && corner.canPersonal && !isMission;  // 운영자 직접 + 운영자 편성 + 추천 선택
  // 구좌 전체 추천은 제휴사형 리스트타입만 선택 가능(2026-12-14 사용자: 협의용으로 UI에 남김). 추천형·바코드형은 구좌 전체 추천 고정(별도 분기), 나머지는 전부 차단.
  const recChoiceFull = recChoice && isListLayout && /^제휴사형/.test(`${corner.typeLabel ?? ''} ${corner.name}`.trim());
  // 빌더 ③ 필드 게이팅 — 혜택형 코너는 코너 유형 SB 정의(cornerAttrSpec)의 카드에 있는 필드만 노출(2026-12-01 사용자: 유형에 없는 컬럼은 빌더에서도 제거).
  //  예) 출석체크형 = 랜딩 링크 버튼·추가 인포메이션 없음. typeLabel '중분류 · 레이아웃'에서 파생, 비혜택형은 게이팅 안 함(모두 true).
  const benefitCornerType = corner.cornerType === '혜택·오퍼형';
  const specCardLabels = React.useMemo(() => {
    if (!benefitCornerType) return null;
    const parts = (corner.typeLabel ?? corner.name ?? '').split('·').map((s) => s.trim());
    const mid = parts[0] || '';
    const layout = parts[1] || corner.layout || corner.layoutDetail || '';
    try { return new Set(cornerAttrSpec(mid, layout).card.flat().map((r) => r.label)); } catch { return null; }
  }, [benefitCornerType, corner.typeLabel, corner.name, corner.layout, corner.layoutDetail]);
    const specHasInfo = !specCardLabels || specCardLabels.has('추가 인포메이션');
  // 코너 타이틀 글자수(SB v0.41 8-2·8-3) — 리스트·룰렛 36(권장 25), 캐러셀·출석체크 24(권장 15). 최대를 넘으면 입력이 막히고 권장을 넘으면 경고(2026-12-14).
  const titleMax = cornerTitleMaxOf(corner);
  const titleRec = titleMax === 24 ? 15 : 25;
  // ②·③ 섹션 상태 배지(SB v0.41 7·8) — ②는 구성 방식이 저장돼 있으면, ③은 코너 콘텐츠 필수값(대체 세트 제외)이 모두 채워지면 '작성완료'(2026-12-14).
  const secModeDone = corner.recSource != null || isHome;
  const secFillDone = cornerContentIssues(corner).filter((m) => !m.startsWith('운영자 편성 대체')).length === 0;
  const rowMax = rowTextMaxOf(corner);  // 컴포넌트 문구(혜택 설명·미션 설명) — 리스트 36, 캐러셀·미션 24(SB 9-2)
  const MISSION_OPTS = isRoulette
    ? ['행운 룰렛 이벤트 (상시)', '매일 룰렛 챌린지', '신규 가입 룰렛']
    : ['출석체크 7일 챌린지', '매일 출석 이벤트', '주말 출석 보너스'];
  // 선택한 미션·보상 행은 저장된 미리보기에서 복원(새로고침하면 선택칸만 비어 보이던 문제, 2026-12-09). 미션명=preview.mission.name, 보상 행=mission-reward 컴포넌트.
  const missionSavedName = String(((corner.preview as any)?.mission?.name) ?? '');
  const missionSavedAtoms = ((((corner.preview as any)?.components ?? []) as any[]).find((c) => c?.id === 'mission-reward')?.atoms ?? []) as any[];
  const missionSavedAtom = (id: string, k: 'content' | 'imageUrl' | 'linkUrl') => String(missionSavedAtoms.find((a) => a?.id === id)?.[k] ?? '');
  const [linkedMission, setLinkedMission] = React.useState<string>(missionSavedName);
  // 미션 보상 콘텐츠(출석체크 보상 행) — 연결 미션에서 자동 생성 후 운영자가 편집(2026-12-04 사용자 요청). 아이콘은 data:URL(로컬).
  const [missionTitle, setMissionTitle] = React.useState(() => missionSavedAtom('mr-tt', 'content'));
  const [missionSub, setMissionSub] = React.useState(() => missionSavedAtom('mr-sb', 'content'));
  const [missionBtn, setMissionBtn] = React.useState(() => missionSavedAtom('mr-bt', 'content'));
  const [missionIcon, setMissionIcon] = React.useState(() => missionSavedAtom('mr-ic', 'imageUrl'));
  // 버튼명 '링크 불러오기' — 미션형(출석·룰렛) 프로모션 링크를 불러와 CTA linkUrl로 연결(2026-12-04 사용자 요청). 데모 로컬 상태.
  const [missionBtnLink, setMissionBtnLink] = React.useState(() => missionSavedAtom('mr-bt', 'linkUrl'));
  const [missionLinkOpen, setMissionLinkOpen] = React.useState(false);
  // 보상 행 → 미리보기 반영 — 혜택형 컴포넌트 1개(ICON 아이콘 + BENEFIT_TEXT 보상명 + INFO 설명 + CTA 버튼명+링크).
  //  benefit-card attendance가 itemsOf(제목·설명·이미지)·ctaOf(버튼)로 읽는다. link 미지정 시 현재 연결 링크(missionBtnLink) 유지.
  const pushMissionReward = (next: { title: string; sub: string; btn: string; icon: string; link?: string }, extra?: Record<string, unknown>) => {
    onPreviewPatch({ ...(extra ?? {}), components: [{
      id: 'mission-reward', name: '미션 보상', componentType: '혜택형',
      atoms: [
        { id: 'mr-ic', name: '아이콘', atomType: 'ICON', content: null, imageUrl: next.icon || null, altText: '보상 아이콘', linkUrl: null },
        { id: 'mr-tt', name: '보상명', atomType: 'BENEFIT_TEXT', content: next.title || null, imageUrl: null, altText: null, linkUrl: null },
        { id: 'mr-sb', name: '설명', atomType: 'INFO', content: next.sub || null, imageUrl: null, altText: null, linkUrl: null },
        { id: 'mr-bt', name: '버튼', atomType: 'CTA', content: next.btn || null, imageUrl: null, altText: null, linkUrl: (next.link ?? missionBtnLink) || null },
      ],
    }] });
  };
  // 연결 미션 선택 → 보상 콘텐츠 자동 생성 + 미리보기 반영.
  const linkMission = (name: string) => {
    setLinkedMission(name);
    const p = MISSION_PRESETS[name];
    if (p) {
      setMissionTitle(p.title); setMissionSub(p.sub); setMissionBtn(p.btn);
      pushMissionReward({ title: p.title, sub: p.sub, btn: p.btn, icon: missionIcon }, { mission: { name } });
    } else {
      onPreviewPatch({ mission: { name } });
    }
  };
  const missionIconRef = React.useRef<HTMLInputElement | null>(null);
  const onMissionIconFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { const url = String(r.result); setMissionIcon(url); pushMissionReward({ title: missionTitle, sub: missionSub, btn: missionBtn, icon: url }); onToast(`로컬 이미지 ‘${f.name}’ 등록`); };
    r.readAsDataURL(f);
  };
  // CN-DSP-0001 — 개인화 코너만 CVM/MLS 추천(맥락 헤더 노출). forcePersonal은 zone 저장 전이라도 개인화로 취급.
  const isPersonal = corner.zone === 'personal' || forcePersonal;
  // 강제 개인화인데 아직 zone이 personal이 아니면(예: 방금 추가) 한 번 저장해 리스트·미리보기에도 반영.
  //  ref 가드 — 저장(비동기)·router.refresh 사이에 zone이 잠깐 비-personal로 돌아와도 재발화하지 않게(2026-11-26 사용자: 룰렛 추가 시 화면 왔다갔다/루프).
  const forcedOnceRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (forcePersonal && corner.zone !== 'personal' && forcedOnceRef.current !== corner.templateCornerId) {
      forcedOnceRef.current = corner.templateCornerId;
      onPersonalChange(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [corner.templateCornerId, forcePersonal, corner.zone]);
  const [srcState, setSrc] = React.useState<string>(isBarcode ? 'CVM 콘텐츠 연동' : (corner.recSource ?? '운영자 편성'));  // 바코드형 = 구좌 전체 추천 고정(2026-12-10 사용자)
  // 프로필형·상태 안내형 = 'CVM 추천'이 아니라 '고객정보 바인딩(@me:key)'. 무엇을 노출할지는 운영자가 정하고 값만 런타임 고객 데이터로 자동.
  //  바코드형도 추천 대상이 아니라 시스템 카드(런타임 발급) → 모두 운영자 편성 고정(CVM 추천 잠금). (2026-11-05 사용자 확정)
  //  운영/픽스 영역(비개인화)도 운영자 편성 고정 — ② 수급 방식은 개인화 영역에서만 의미(2026-11-25 사용자 요청).
  // 미션(출석·룰렛)·바코드형 = 운영자 편성 + 추천 둘 다(2026-12-03 회의 DSP_04: 구 11-30 '운영자 편성 고정' 철회, operModeOf='개인화/수동'과 일치).
  //  운영자가 '연결할 미션'·껍데기(상단 이미지·타이틀·CTA)를 세팅하고, 아이템은 운영자 편성 또는 매핑 풀→추천 택1. 값(출석·응모·바코드)만 @me 런타임 바인딩(수급 축과 별개).
  //  프로필형·상태 안내형만 운영자 편성 고정 유지 — @me 고객정보라 추천 대상이 아님.
  const src = (isProfile || isStatus || forcePersonal || !isPersonal) ? '운영자 편성' : srcState;
  const srcLocked = isProfile || isStatus || forcePersonal;
  // 개인화 구성(2026-11-25 통화 결론) — 개인화 코너는 '추천 후보 코너 유형'을 여러 개 등록하고, 추천 엔진이 노출 개수(최소~최대, 1~3)만큼 골라 노출(없으면 미노출). 데모 로컬 상태.
  // 개인화 기준·후보 코너 유형·추천 개수는 preview.perso에 함께 저장한다 — 코너를 다시 열거나 새로고침해도 유지(2026-12-09 사용자: 설정 전부 자동 저장).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const persoSaved = ((corner.preview as any)?.perso ?? null) as { cats?: string[]; types?: string[]; min?: number; max?: number; scope?: 'self' | 'pool' } | null;
  // 후보 코너 유형(perso.types) — 선택 UI는 코너 구성 목록의 '추천 자리' 묶음으로 옮겼다(2026-12-10). 저장돼 있던 값은 지우지 않고 그대로 실어 둔다.
  const [persoTypes, setPersoTypes] = React.useState<string[]>(() => persoSaved?.types ?? []);
  // 추천 범위(2026-12-10 사용자: 2안) — '구좌 전체 추천'의 두 경우를 가른다.
  //  self = 이 코너(예: 미션형 리스트타입) 구좌를 그대로 추천에 넘김 / pool = 후보 코너 유형을 여러 개 담아 두고 추천이 그중 하나를 골라 이 자리에 노출.
  //  어느 쪽이든 미리보기는 구좌 하나(후보를 전부 그리지 않는다). 저장 = preview.perso.scope. 저장분이 없으면 후보가 담겨 있을 때만 pool.
  const persoScope0: 'self' | 'pool' = persoSaved?.scope ?? ((persoSaved?.types ?? []).length > 0 ? 'pool' : 'self');
  const [persoScope, setPersoScope] = React.useState<'self' | 'pool'>(persoScope0);
  // 개인화 옵션(대분류) 복수 선택 상태 — 옵션 목록(persoOpts)은 benefitMidKey 확정 후 아래에서 계산.
  const [persoCats, setPersoCats] = React.useState<string[]>(() => persoSaved?.cats ?? []);
  const togglePersoCat = (c: string) => setPersoCats((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]));
  // 퀵메뉴는 추천 개수 1~5 고정 — 상단 6칸 중 2번째가 운영자 고정이라 추천은 최대 5자리(2026-12-09 사용자: '1~5로 박아야'). 저장분이 달라도 이 값으로 연다.
  // 출석체크·룰렛은 미션 1개만 노출하는 구좌라 추천 개수 1개 고정(2026-12-09 사용자: '1개 고정으로 박아야').
  const persoMin0 = (isQuickMenu || isMission) ? 1 : (persoSaved?.min ?? 1);
  const persoMax0 = isQuickMenu ? 5 : isMission ? 1 : (persoSaved?.max ?? 3);
  const [persoMin, setPersoMin] = React.useState(persoMin0);
  const [persoMax, setPersoMax] = React.useState(persoMax0);
  // 값이 '저장된 것과 달라졌을 때만' 저장 — 마운트·StrictMode 재실행으로는 저장하지 않는다(코너 선택만으로 과저장 방지).
  const persoSnapRef = React.useRef(JSON.stringify({ cats: persoSaved?.cats ?? [], types: persoSaved?.types ?? [], min: persoMin0, max: persoMax0, scope: persoScope0 }));
  React.useEffect(() => {
    const cur = { cats: persoCats, types: persoTypes, min: persoMin, max: persoMax, scope: persoScope };
    const snap = JSON.stringify(cur);
    if (snap === persoSnapRef.current) return;
    persoSnapRef.current = snap;
    onPreviewPatch({ perso: cur });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persoCats, persoTypes, persoMin, persoMax, persoScope]);
  const [persoPickerOpen, setPersoPickerOpen] = React.useState(false);
  const BENEFIT_TYPE_LIST = React.useMemo(() => benefitTypes(), []);
  // 추천 정보 원장(CVM/C360/데이터실) 구분 제거(2026-12-03 사용자 요청) — 어느 원장이 줄지는 CVM 협의 사항이라 빌더에선 나누지 않는다.
  // 채우는 방식(2026-11-25 사용자 요청: '개인화 클릭'을 없애고 콘텐츠 채우기 안의 선택지로 통합).
  //  운영자 직접 / 운영자 고정+추천(혼합) / 전부 추천(후보 여러 개). '추천' 계열 = isPersonal.
  const FILL_MODES = ['운영자 직접', '운영자 고정 + 추천', '전부 추천'] as const;
  // 표시명(2026-11-26 회의) — 저장값은 유지, 라벨만 명확화: '운영자 고정 + 추천' → '코너 고정 · 콘텐츠 추천'(코너 하나 고정 후 콘텐츠 일부 입력+나머지 추천).
  const FILL_MODE_LABEL: Record<string, string> = { '운영자 직접': '운영자 직접', '운영자 고정 + 추천': '코너 고정 · 콘텐츠 추천', '전부 추천': '전부 추천' };
  // ③ 섹션 타이틀 = ② 채우는 방식에서 고른 라벨과 동일하게(2026-11-26 사용자 요청). ② 라디오 라벨과 일치.
  // ③ 코너 콘텐츠 설정 — SB(30294-78183) 섹션명. 운영자 편성·운영자 편성+추천 모두 '코너 콘텐츠 설정', 전부 추천은 '구좌 전체 추천'.
  // ③ 섹션 제목은 수급(fillMode) 바뀌어도 항상 '코너 콘텐츠 설정' 고정(2026-12-03 사용자 요청: 운영자 편성→구좌 전체 추천 전환해도 제목 안 바뀜).
  const FILL_MODE_SEC_TITLE: Record<string, string> = { '운영자 직접': '코너 콘텐츠 설정', '운영자 고정 + 추천': '코너 콘텐츠 설정', '전부 추천': '코너 콘텐츠 설정' };
  // fillMode 기본값 = 코너 recSource에서 파생(③ 섹션·미리보기 일치). null/운영자 편성 → 운영자 직접(내용 표시), CVM 콘텐츠 연동 → 전부 추천(빈 구좌). 새로고침해도 DB 그대로라 안 바뀜(2026-11-26 사용자 요청).
  const [fillMode, setFillMode] = React.useState<string>(() => {
    if (isQuickMenu) return corner.recSource === 'CVM 데이터 연동' ? '운영자 고정 + 추천' : '운영자 직접';  // 퀵메뉴 — 저장된 방식 복원, 기본은 운영자 편성(SB v0.41 퀵메뉴 7, 2026-12-14). 구좌 전체 추천 불가
    if (isHome) return '전부 추천';  // 메인 홈 = 구좌 전체 추천 고정(운영자 편성·운영자 편성+추천은 비활성 노출, 2026-12-06 사용자)
    if (missionNoFullRec) return corner.recSource === '운영자 편성' ? '운영자 직접' : '운영자 고정 + 추천';  // 출석체크·룰렛 = 운영자 편성+추천(껍데기 고정·ID 추천) 기본, 운영자 편성(동일 노출)은 선택 시(2026-12-04)
    if (isBarcode) return '전부 추천';  // 바코드형 = 구좌 전체 추천 고정 — 메인형과 같다(2026-12-10 사용자: 바코드형도 구좌 전체 추천. 타이틀·이미지·버튼·바코드까지 추천이 채움). 12-04의 '운영자 편성 + 추천 고정'을 대체.
    // 배너형 = 운영자 편성 / 운영자 편성+추천만(구좌 전체 추천 없음). 단수·복수 모두 두 방식 허용. 2026-12-03 사용자. (isBanner는 아래서 정의되므로 cornerType 직접 비교 — TDZ 회피)
    if (corner.cornerType === '배너형') return (corner.recSource && corner.recSource !== '운영자 편성') ? '운영자 고정 + 추천' : '운영자 직접';
    const rec = corner.recSource ?? '';
    if (recChoice) {  // 리스트형은 구좌 전체 추천까지, 캐러셀형은 전부 추천 제외
      if (rec === 'CVM 콘텐츠 연동') return recChoiceFull ? '전부 추천' : '운영자 고정 + 추천';
      return rec === 'CVM 데이터 연동' ? '운영자 고정 + 추천' : '운영자 직접';
    }
    return rec === 'CVM 콘텐츠 연동' || rec === 'CVM 데이터 연동' ? '운영자 고정 + 추천' : '운영자 직접';  // 구좌 전체 추천 차단(2026-12-14) — 저장분은 운영자 편성 + 추천으로
  });
  // 채우는 방식(fillMode) → 수급(recSource) 매핑. ② 라디오 선택이 코너 recSource에 반영돼야 미리보기가 'CVM 구좌'로 바뀐다(2026-11-26 사용자 요청: 개인화면 뚫린 구좌).
  const FILL_TO_REC: Record<string, string> = { '운영자 직접': '운영자 편성', '운영자 고정 + 추천': 'CVM 데이터 연동', '전부 추천': 'CVM 콘텐츠 연동' };
  // 모드 전환(운영자 편성 ↔ 운영자 편성+추천)은 미리보기를 바꾸지 않는다 — 추천 맥락 헤더는 여기서 자동 토글하지 않고, 아래 Y/N 토글(ctxHeaderOn)로만 제어(2026-11-26 사용자 요청: 클릭할 때마다 좌측 이미지가 변하면 안 됨).
  // 수급 방식별 화면 상태 보관(메모리) — 행·편집 여부·카테고리. 저장용 보관분은 preview.modeStash(2026-12-10).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const modeSnapRef = React.useRef<Record<string, { itemsByKey: Record<string, any[]>; dirty: Record<string, boolean>; chips: string[]; activeChip: number; catOn: boolean }>>({});
  const pickFillMode = (m: string) => {
    // 배너형 — 수급 모드별로 담은 배너를 '따로' 보관한다(2026-12-07 사용자). 모드를 바꾸면 그 모드의 보관분으로 미리보기를 갈아끼운다(없으면 비움).
    //  → 운영자 편성에서 담은 배너는 운영자 편성+추천으로 넘어가지 않고(각자 비어 보임), 다시 운영자 편성으로 돌아오면 그대로 복원된다. 퀵메뉴는 12칸 보존이라 리셋 안 함.
    if (corner.cornerType === '배너형' && m !== fillMode) {
      // 보관분을 preview.modeStash에도 저장한다 — 메모리에만 두면 새로고침 뒤 다른 방식의 목록이 사라졌다(2026-12-14 버그 수정).
      const stashPrev = corner.preview?.modeStash ?? {};
      const stash = { ...stashPrev, [fillMode]: { components: corner.preview?.components ?? [] } };
      const nextItems = itemsByKey[`__flat__:${m}`] ?? [];
      if (nextItems.length) loadCardsToPreview(nextItems.map((it) => ({ key: it.id, title: it.label, imageUrl: it.icon ?? undefined, landing: it.link ?? undefined, brand: it.sub })) as ProductOption[]);
      else {
        const saved = stash[m]?.components ?? [];
        onPreviewPatch({ components: saved });
        setItemsByKey((prev) => ({ ...prev, [`__flat__:${m}`]: previewItems(saved) }));
      }
      onPreviewPatch({ modeStash: stash });
    }
    // 혜택형 리스트·캐러셀 — 수급 방식별로 담은 컴포넌트를 '따로' 보관한다(2026-12-10 사용자: 운영자 편성에서 넣은 데이터가 운영자 편성+추천에 넘어가면 안 되고, 다시 운영자 편성을 누르면 남아 있어야 함).
    //  나갈 때: 지금 방식의 화면 상태(행·카테고리)를 메모리에, 미리보기 컴포넌트를 preview.modeStash[방식]에 넣어 저장(새로고침·다른 코너 갔다 와도 유지).
    //  들어올 때: 그 방식의 보관분으로 되살리고, 없으면 빈 상태로 시작. 퀵메뉴(12칸 보존)·출석체크·룰렛·바코드·메인형은 대상 아님. 배너형은 위 전용 로직.
    const modeSplit = (corner.cornerType === '혜택·오퍼형' || corner.cornerType === '혜택형') && !isMission;
    if (modeSplit && m !== fillMode) {
      const curComps = corner.preview?.components ?? [];
      const stashPrev = corner.preview?.modeStash ?? {};
      const snap = modeSnapRef.current[m];
      const curHas = previewItems().length > 0 || Object.values(itemsByKey).some((arr) => arr.some(rowHasContent)) || chips.length > 0;
      // 지금 방식에 담은 게 없고 갈 방식에도 보관분이 없으면 나눌 게 없다 — 아무것도 안 건드린다(껍데기 코너를 누르기만 해도 저장되던 걸 방지).
      if (curHas || snap || stashPrev[m]) {
        modeSnapRef.current[fillMode] = { itemsByKey, dirty, chips, activeChip, catOn };
        const stash = { ...stashPrev, [fillMode]: { components: curComps } };
        const saved = stash[m]?.components ?? [];
        if (snap) {
          setItemsByKey(snap.itemsByKey); setDirty(snap.dirty); setChips(snap.chips); setActiveChip(snap.activeChip); setCatOn(snap.catOn);
        } else {
          // 메모리에 없으면(새로고침·다른 코너 다녀옴) 저장된 미리보기 컴포넌트에서 행·카테고리를 다시 만든다. 보관분이 없으면 빈 상태.
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const chipC: any = saved.find((c: any) => c.componentType === '선택형');
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const labels: string[] = chipC?.chipEmpty ? [] : (chipC?.atoms ?? []).map((a: any) => String(a.content || a.name || '').trim())
            .filter((l: string) => l && !/^(chip\d*|전체|카테고리|tab\d*|category\d*|\{카테고리\})$/i.test(l));
          const its = previewItems(saved);
          const sel = Math.min(Math.max(0, Number(chipC?.selectedIndex ?? 0)), Math.max(0, labels.length - 1));
          setChips(labels); setActiveChip(sel); setCatOn(labels.length > 0 || !!chipC?.chipEmpty);
          setItemsByKey(labels.length ? { __flat__: its, [`${isCategory ? 'cat' : 'chip'}:${labels[sel]}`]: its } : { __flat__: its });
          setDirty({});
        }
        onPreviewPatch({ components: saved, modeStash: stash });
      }
    }
    setFillMode(m); onPersonalChange(m !== '운영자 직접'); const rec = FILL_TO_REC[m] ?? '운영자 편성'; setSrc(rec); onRecSourceChange(rec);
    // 추천 맥락 헤더 디폴트를 '수급 전환 즉시' 반영(effect[ fillMode ] 타이밍에 의존하지 않음). '운영자 편성 + 추천'만 Y, 나머지는 끈다(2026-12-03 사용자 확정).
    const ctxOn = m === '운영자 고정 + 추천' && !isQuickMenu && corner.cornerType !== '배너형';
    setCtxHeaderOn(ctxOn);
    onPreviewPatch({ contextHeader: ctxOn, contextHeaderText: ctxOn ? (ctxHeaderText || null) : null });
  };

  // ── 홈형 추천카드(DSP_05 CN-DSP-0100) — 개인화(CVM NBA 3개) / 운영(수동 입력). 운영일 때 아래 폼값을 미리보기(HomeCardPreview)에 반영(2026-11-30 사용자 스펙). ──
  const homePv = corner.preview?.home;
  // 메인형(추천형) = 추천 전용 고정(2026-12-01 사용자 확정 A안). 미리보기는 운영자 폴백 카드로(안 비게) → homeMode '운영' 고정.
  const homeMode: '개인화' | '운영' = '운영';
  const [homeTopTitle, setHomeTopTitle] = React.useState(homePv?.topTitle ?? '');
  const [homeCardTitle, setHomeCardTitle] = React.useState(homePv?.cardTitle ?? '');
  const [homeBtnLabel, setHomeBtnLabel] = React.useState(homePv?.btnLabel ?? '');
  // 액션 버튼 설정(SB 30510-213721) — 이동 경로(무엇으로) · 경로 상세(불러오기/직접 입력) · 이동 방식(어떻게 열까).
  const HOME_ROUTES = ['페이지', '상품', '프로모션', '직접 입력'] as const;        // 이동 경로
  const HOME_OPENS = ['화면 이동', '앱 내 브라우저', '외부 브라우저'] as const;      // 이동 방식
  const ROUTE_SAMPLES: Record<string, string[]> = {
    '페이지': ['홈', '혜택 홈', '요금제 안내', 'T 멤버십'],
    '상품': ['5G 프리미엄 요금제', '다이렉트 요금제', '갤럭시 S24'],
    '프로모션': ['12월 데이터 플러스', '첫 가입 혜택', '친구 추천 이벤트'],
  };
  const [homeRoute, setHomeRoute] = React.useState<(typeof HOME_ROUTES)[number]>((homePv?.btnRoute as (typeof HOME_ROUTES)[number]) ?? '페이지');
  const [homeBtnLink, setHomeBtnLink] = React.useState(homePv?.btnLink ?? '');      // 경로 상세(불러온 대상명 또는 직접 입력값)
  const [homeOpenMode, setHomeOpenMode] = React.useState<(typeof HOME_OPENS)[number]>((homePv?.btnOpenMode as (typeof HOME_OPENS)[number]) ?? '화면 이동');
  const [routePickerOpen, setRoutePickerOpen] = React.useState(false);              // 경로 상세 '불러오기' 드롭다운
  // 홈형 폴백 추천 질의 — 2개 고정(추가·삭제 없음, 2026-12-09 사용자: 폴백에서 추천 질의는 2개 고정). 미리보기(HomeCardPreview)는 q1·q2.
  const HOME_Q_SHOW = 2;    // 폴백 추천 질의 개수(고정)
  const [homeQueries, setHomeQueries] = React.useState<string[]>(() => [homePv?.q1 ?? '', homePv?.q2 ?? '']);
  // (홈 폼값 → 미리보기 동기화 효과는 bannerImg 선언 이후로 이동 — 아래 참조)
  // 메인 홈 = 다른 유형처럼 운영자 편성 / 운영자 편성+추천 / 구좌 전체 추천 3단(2026-12-06 사용자). 폴백은 필수(홈 최상단은 비울 수 없음).
  //  마운트 1회 — 추천 계열이면 개인화 플래그로 수급 카드 활성, 폴백이 '미노출'이면 '운영자 편성으로 대체'로 강제(필수).
  const homeFixRef = React.useRef(false);
  React.useEffect(() => {
    if (!isHome || homeFixRef.current) return;
    homeFixRef.current = true;
    onPersonalChange(true);
    setSrc('CVM 콘텐츠 연동'); onRecSourceChange('CVM 콘텐츠 연동');
    if (corner.fallback === '미노출') { setFb('운영자 편성으로 대체'); onFallbackChange('운영자 편성으로 대체', true); }  // sync=true — 마운트 강제라 저장 안 함
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHome]);
  // 바코드형 = 구좌 전체 추천 고정(2026-12-10 사용자). 마운트 1회 — 수급 값을 맞춰 둔다(메인형 homeFixRef와 같은 방식). 고정 영역·순서는 건드리지 않는다.
  const barcodeFixRef = React.useRef(false);
  React.useEffect(() => {
    if (!isBarcode || barcodeFixRef.current) return;
    barcodeFixRef.current = true;
    onRecSourceChange('CVM 콘텐츠 연동');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBarcode]);
  const RQ_SAMPLES = ['이번 달 통신비 아끼는 법', '지금 받을 수 있는 혜택은?', '내게 맞는 요금제 추천받기', '로밍 저렴하게 쓰는 법', '데이터 선물하는 방법', '멤버십 등급 올리는 법', '남은 데이터 확인하기', '가족 결합 할인 알아보기', '기기 할부금 조회하기', '요금제 바로 변경하기', 'T멤버십 쿠폰 받기', '오늘의 맞춤 혜택 보기', '해외 데이터 로밍 신청', '소액결제 한도 변경', '유독(구독) 추천받기', '약정 만료일 확인', '포인트 적립 내역 보기', '단말기 보험 가입 확인', '자동이체 할인 신청', 'VIP 전용 혜택 보기'];
  const RQ_MAX = 20;      // 등록 풀 상한(운영자가 여기까지 추가 가능).
  const RQ_SEED = 10;     // 기본 채움 개수(2026-11-26 사용자: 20개 말고 10개만 우선).
  // 추천 질의어 — 코너 컴포넌트(선택형) TEXT 아톰에서 초기값. 적게 저장돼 있으면 기본 10개로 채워 '개인 맞춤 운영'을 보여준다.
  const [rqList, setRqList] = React.useState<string[]>(() => {
    const qs = (corner.preview?.components ?? []).flatMap((c) => c.atoms ?? []).filter((a) => a.atomType === 'TEXT').map((a) => a.content ?? '').filter(Boolean);
    return qs.length > 2 ? qs.slice(0, RQ_MAX) : RQ_SAMPLES.slice(0, RQ_SEED);
  });
  const [rqMin, setRqMin] = React.useState(1); // FO 노출 개수(최소~최대) — 개인화가 고객마다 이 범위로 노출.
  const [rqMax, setRqMax] = React.useState(2);
  // 추천 질의어 → 미리보기(RecQueryCard) 동기화: 선택형 컴포넌트의 TEXT 아톰으로 반영.
  const syncRecQuery = (list: string[]) => {
    const atoms = list.filter((q) => q.trim()).map((q, i) => ({ id: `rq-${i}`, name: `질의어${i + 1}`, atomType: 'TEXT', content: q, imageUrl: null, altText: null, linkUrl: null }));
    onPreviewPatch({ components: [{ id: 'rq-comp', name: '추천 질의어', componentType: '선택형', atoms }] });
  };
  // 카드 1장 = 코너 1개인 유형(프로필형·상태 안내형) — 코너/아이템 분리 없음. 세그먼트 컨트롤 제거, 코너 세팅 + '한번에 가져오기'만(2026-11-05 사용자 요청).
  const cardOnly = isProfile || isStatus;
  const [fb, setFb] = React.useState<'미노출' | '운영자 편성으로 대체'>(corner.fallback);
  const [cat, setCat] = React.useState('혜택'); // 요청 중분류 기본 = 혜택
  // CVM 데이터 연동 — 운영자 고정(위 아이템 리스트 그대로) + 나머지는 CVM이 중분류에서 채움(최소~최대).
  //  한 구좌=데이터 연동 그대로 유지(새 수급 케이스 아님). 데모라 세션 로컬 상태.
  const [cvmMin, setCvmMin] = React.useState(3);
  const [cvmMax, setCvmMax] = React.useState(5);
  // ① 코너 정보 — 코너명만 편집 가능(유형·레이아웃·개수는 코너 유형 관리에서 불러오는 껍데기)
  const router = useRouter();
  // 코너명(SB 6-2) — 필수 · 18자 이하 · 기본값은 코너 유형명('제휴사형_리스트타입'). 비우면 저장하지 않고 '미작성'으로 남긴다.
  const [nameVal, setNameVal] = React.useState(() => cornerNameDisp(corner).slice(0, CORNER_NAME_MAX));
  const savedNameRef = React.useRef(nameVal);
  const saveName = async () => {
    const n = nameVal.trim();
    if (!n || n === savedNameRef.current) return;
    try { await renameCorner(template.id, corner.id, n); savedNameRef.current = n; saveStore.touch(); router.refresh(); }
    catch { onToast('코너명을 저장하지 못했습니다.'); }
  };
  React.useEffect(() => { saveStore.setBlankName(corner.id, !nameVal.trim()); }, [corner.id, nameVal]);
  React.useEffect(() => () => saveStore.setBlankName(corner.id, false), [corner.id]);
  const options = cornerOptions(corner.preview);
  const isCvmSrc = src.startsWith('CVM');
  const isData = src === 'CVM 데이터 연동';
  // CVM 콘텐츠 연동(③가 '구좌만 넘김')에서 폴백을 '운영자 편성으로 대체'로 고르면, CVM이 비었을 때 대신 노출할 운영자 편성 항목을 등록해야 한다 → ⑤ 채우기 UI를 띄운다(2026-11-10 사용자 요청).
  const fillForFallback = isCvmSrc && !isData && fb === '운영자 편성으로 대체' && !isProfile && !isStatus && !isBarcode;
  // 섹션 번호 — CVM 코너는 ③ 폴백(채우기 위로)이 끼어 번호가 하나씩 밀린다(2026-11-10 사용자 요청: 폴백이 채우기 결과를 좌우하므로 위로). 번호 공백 방지.
  //  운영/픽스 영역(비개인화)은 ② 수급 선택을 숨기므로 콘텐츠 설정이 ②로 당겨진다(2026-11-25 사용자 요청).
  // nFillSec·nFallback은 showFillMode 확정 후 아래에서 정의(채우는 방식 ② 유무에 따라 번호 이동).
  // '채우기 → 불러오기' — 유형별 카탈로그(상품형=상품, 혜택·오퍼형=혜택)에서 멀티 셀렉으로 담는다(2026-10-28 사용자 요청).
  const catalogByType = React.useContext(ProductCatalogCtx);
  // 혜택형 코너는 '불러오기' 시 그 코너의 중분류 구좌만 뜨게 한다(2026-11-25 사용자 요청: 이벤트면 이벤트 구좌, 미션은 미션, 제휴사면 브랜드).
  //  중분류는 코너명 앞 토막('이벤트형 · 리스트형' → '이벤트형')에서 파생.
  const benefitMidKey = (() => {
    if (corner.cornerType !== '혜택형' && corner.cornerType !== '혜택·오퍼형') return null;
    const seg = (corner.name.split('·')[0] ?? '').trim();
    return /형$/.test(seg) ? seg : null;
  })();
  // 개인화 기준(대분류) — 코너 중분류에 맞는 시트 분류(SKT NC_정보 분류, 2026-11-26). 대분류만 복수 선택.
  //  바코드형은 benefitMidKey가 없으니 '바코드형'으로 직접 조회(2026-12-04 사용자: 바코드도 개인화 기준 노출).
  const persoOpts = persoOptionsFor(isBarcode ? '바코드형' : benefitMidKey);
  // 혜택프로그램형 캐러셀형 = 가로 스크롤 상품 카드(카테고리/혜택명/금액/뱃지). 금액은 행별 입력, 뱃지는 코너 단위 on/off(2026-12-04 사용자 요청·SB 29527-70899 '뱃지' 수동 운영).
  const progCarousel = benefitMidKey === '혜택프로그램형' && isCarouselLayout;
  // 개인화 기준은 자동 체크하지 않는다 — 운영자가 직접 선택(2026-12-03 사용자 요청: 자동체크되게 나오지 마). 코너 유형이 바뀌면 이전 선택만 비운다.
  //  마운트 때는 비우지 않는다 — 저장해 둔 개인화 기준을 복원해야 하므로(2026-12-09).
  const persoMidRef = React.useRef(benefitMidKey);
  React.useEffect(() => {
    if (persoMidRef.current === benefitMidKey) return;
    persoMidRef.current = benefitMidKey;
    setPersoCats([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [benefitMidKey]);
  // 상태 안내형(업무 진입형)은 '상태 카드' 전용 카탈로그에서 가져온다 — 메뉴 카탈로그와 구분(2026-11-05 사용자 요청).
  const catalog = (isStatus ? catalogByType['상태 안내형'] : isProfile ? catalogByType['프로필형']
    : (benefitMidKey ? catalogByType['혜택형·' + benefitMidKey] : undefined) ?? catalogByType[corner.cornerType]) ?? [];
  const canLoad = catalog.length > 0;
  // 옵션(배너·칩·CTA) — 코너 유형이 허용하는 옵션을 빌더에서 On/Off 설정(2026-10-28 사용자: "배너·칩·CTA는 옵션, 여기서 설정").
  const optSpec = cornerFieldSpec(corner.cornerType, corner.layoutDetail ?? corner.layout);
  const availOptions = optSpec?.options ?? [];
  const rawDetail = corner.layoutDetail ?? corner.layout ?? '';
  // 옵션 토글은 코너의 '실제 미리보기 상태'에서 시작한다(2026-11-05 사용자 요청: 옵션 꺼져 있는데 전체보기 나오는 불일치 수정).
  //  CTA=moreButtonUse / 배너=bigBanner / 칩=선택형 컴포넌트 유무. 토글을 끄면 applyOptsToPreview로 미리보기도 함께 꺼진다.
  const pv = corner.preview;
  const hasChipComp = !!pv?.components?.some((c) => c.componentType === '선택형');
  // 불러올 때 기본값 — 칩 등은 ON으로 로드. 상단 이미지(배너)는 저장된 bigBanner 기준(미설정=기본 N, 2026-11-30 사용자 요청: 모든 코너 상단 이미지 디폴트 N·Y로 켜면 수정). 하단 CTA는 잘 안 쓰므로 기본 OFF.
  const [optOn, setOptOn] = React.useState<Record<string, boolean>>(() =>
    // 액션 버튼(CTA) — 저장된 버튼명이 있으면 Y로 복원, 없으면 기본값: 혜택프로그램 캐러셀 Y·룰렛 필수(Y), 그 외 N(SB v0.41 8-4, 2026-12-14).
    Object.fromEntries(availOptions.map((o) => [o, o === '배너' ? !!pv?.bigBanner : o === 'CTA' ? (isRoulette || progCarousel || (!!pv?.moreButtonUse && !!pv?.moreButtonLabel && pv.moreButtonLabel !== 'CTA')) : true])));
  void rawDetail; void hasChipComp; // (풀 패키지 로드로 더 이상 조건 분기 안 함 — 참조 보존)
  // 코너 공통 필드(코너 타이틀·버튼 텍스트) — 코너 유형 required 중 corner 그룹. 빌더에 입력란이 없던 문제 수정(2026-11-05 사용자 요청).
  const cornerReqFields = (optSpec?.required ?? []).filter((f) => f.group === 'corner');
  // 프로필형 = '내 정보/프로필·가입현황' 같은 코너 타이틀/서브를 두지 않는다(고객정보 행 자체가 콘텐츠). 코너 세팅 없이 '고객정보 가져오기'만(2026-11-05 사용자 요청).
  const hasCornerTitle = !isProfile && cornerReqFields.some((f) => f.key === 'CornerTitle');
  const hasButtonText = !isProfile && cornerReqFields.some((f) => f.key === 'ButtonText');
  const [cornerTitleVal, setCornerTitleVal] = React.useState(() => (pv?.mainTitle && pv.mainTitle !== 'CornerTitle' ? pv.mainTitle : ''));
  // 바코드형 정책 — 바코드명(라벨)·유효 갱신 주기(분). 번호는 회원별 런타임 발급(어드민 미입력). (2026-11-05 사용자 요청)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bcAtoms: any[] = pv?.components?.[0]?.atoms ?? [];
  // 바코드형 코너 타이틀 — 저장값이 플레이스홀더 코드(CornerTitle·Title·SubTitle 등)면 빈 값으로 시작해 입력 플레이스홀더가 보이게 한다(2026-12-07 사용자: '코너 타이틀 입력' 플레이스홀더가 떠야 함, 'CornerTitle'·'T멤버십' 같은 기본값 금지).
  const [barcodeLabel, setBarcodeLabel] = React.useState(() => { const t = bcAtoms.find((a) => a.atomType === 'TEXT')?.content; return (t && !/^(CornerTitle|Title|SubTitle|ItemTitle|ButtonText)/i.test(String(t).trim())) ? String(t) : ''; });
  const [barcodeRefresh, setBarcodeRefresh] = React.useState(() => { const b = bcAtoms.find((a) => a.atomType === 'BARCODE')?.content; return String(Number(b) || 20); });
  // 바코드 유형 — 일반 바코드 / 매직 바코드(SB BO-AIM-DSP-PG557 코너 레이아웃). 데모 로컬 상태.
  // 바코드 2종(2026-12-02 사용자: 쿠폰 바코드 제외): 통합(상시)·매직 중 택1. 멤버십 바코드=원타임(런타임 발급).
  const [barcodeKind, setBarcodeKind] = React.useState<'통합 바코드' | '매직 바코드'>('통합 바코드');
  // 바코드 '택1' — 운영자 편성(운영자 직접)에서 세 바코드 중 하나를 골라 모두에게 노출(2026-12-04 사용자). 운영자 편성+추천에선 어떤 바코드인지 추천이 택1.
  const BARCODE_OPTS = ['통합 바코드', '매직 바코드', '쿠폰 바코드'] as const;
  const [linkedBarcode, setLinkedBarcode] = React.useState<string>(() => { const t = bcAtoms.find((a) => a.atomType === 'TEXT')?.content; return (BARCODE_OPTS as readonly string[]).includes(String(t)) ? String(t) : ''; });
  // 버튼 텍스트(ButtonText) = 미리보기의 '서브 타이틀'(타이틀 아래 보조 문구, 예: T 영화예매). CTA(전체보기)와는 별개(2026-11-05 사용자 요청).
  const [buttonTextVal, setButtonTextVal] = React.useState(() => (pv?.subTitle && pv.subTitle !== 'ButtonText' ? pv.subTitle : ''));
  // CTA 라벨(전체보기 등) = 하단 더보기 버튼. CTA 옵션을 켤 때만 입력, 버튼 텍스트와 별개(2026-11-05 사용자 요청).
  const [ctaLabelVal, setCtaLabelVal] = React.useState(() => (pv?.moreButtonLabel && pv.moreButtonLabel !== 'CTA' ? pv.moreButtonLabel : ''));
  // CTA 링크 — 문구와 별도 입력(2026-11-05 사용자 요청: 인풋 두 개).
  const [ctaLinkVal, setCtaLinkVal] = React.useState(() => ((pv as { moreButtonLink?: string | null } | undefined)?.moreButtonLink ?? ''));
  // SB(BO-AIM-DSP-PG557) 코너 카드 버튼 — 이동 경로(페이지·상품·프로모션·직접 입력) / 열기 방식(현재 화면·내부·외부 브라우저). 데모 로컬 상태(미리보기 비연동 필드, 2026-11-17 사용자 SB).
  // 서브 CTA(상단 CTA) — 코너 타이틀 옆 CTA. 하단 CTA와 함께 'CTA 2개' 케이스(카테고리형 한정, 2026-11-17 사용자 요청). 버튼 텍스트 = buttonTextVal 공용.
  // 하단 CTA 버튼
  // 액션 버튼 이동 경로·방식 — 저장분에서 복원(새로고침하면 기본값으로 돌아가던 문제). SB v0.41 8-4: 직접 입력이면 http(s)만 받고 이동 방식을 고를 수 있고,
  //  그 외 경로는 조회 팝업으로 고른 '항목명(ID)'이 들어가며 이동 방식은 '화면 이동' 고정(2026-12-14).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [btnRoute, setBtnRoute] = React.useState<BtnRoute>(() => ((pv as any)?.moreButtonRoute as BtnRoute) ?? '페이지');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [btnOpen, setBtnOpen] = React.useState<BtnOpen>(() => ((pv as any)?.moreButtonOpen as BtnOpen) ?? '화면 이동');
  const [btnPickOpen, setBtnPickOpen] = React.useState(false);
  const pickBtnRoute = (r: BtnRoute) => {
    setBtnRoute(r); setBtnPickOpen(false); setCtaLinkVal('');
    if (r !== '직접 입력') setBtnOpen('화면 이동');
    onPreviewPatch({ moreButtonRoute: r, moreButtonLink: '', ...(r !== '직접 입력' ? { moreButtonOpen: '화면 이동' } : {}) });
  };
  // CN-DSP-0001 정의(2026-11-25) — 추천 맥락 헤더(개인화 전용)·추가 인포메이션(수동 전용)·인디케이터. 모두 기본 N.
  const [ctxHeaderOn, setCtxHeaderOn] = React.useState(false);     // [추천 맥락 헤더] 기본 N(2026-11-30 사용자 요청) — 운영자 편성+추천에서만 세팅
  const [ctxHeaderText] = React.useState('');    // 추천 맥락 헤더 문구 — 입력칸 폐지(2026-12-07), 항상 빈 값이라 미리보기는 플레이스홀더로 노출
  const [infoOn, setInfoOn] = React.useState(false);               // [추가 인포메이션] 기본 N(2026-11-30 사용자 요청) — 운영자 편성·운영자 편성+추천에서 세팅
  const [infoText, setInfoText] = React.useState('');              // 추가 인포메이션 문구
  // 인디케이터(스와이프) 제외 — 리스트 타입은 좌우 스와이프 탐색이 없어 효용 낮고 접근성 이슈(2026-11-25 임태은/SKT 확정, Slack). 전 코너에서 삭제.
  // ③채우기를 '코너 | 아이템' 탭으로 나눠 등록(2026-11-05 사용자 요청). 코너 속성이 없는 유형(배너형 등)은 아이템만.
  const [fillTab, setFillTab] = React.useState<'코너' | '아이템'>('코너');
  // 칩(카테고리 탭) — 실제로 '불러온 카테고리'만 저장. 나머지 빈 자리는 점선 'Chip' 플레이스홀더로 표시, 불러오기로 채우면 반영(2026-11-05 사용자 요청).
  //  placeholder(Chip/전체/카테고리 등 필드코드)는 실제 칩이 아니므로 제외하고, 미리보기 선택형 아톰의 '진짜 카테고리'만 초기값으로.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chipComp0 = (pv?.components ?? []).find((c: any) => c.componentType === '선택형');
  const [chips, setChips] = React.useState<string[]>(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const labels = (chipComp0?.atoms ?? []).map((a: any) => (a.content || a.name || '').trim())
      .filter((l: string) => l && !/^(chip\d*|전체|카테고리|tab\d*|category\d*|\{카테고리\})$/i.test(l));
    return labels; // 진짜 카테고리만(없으면 빈 배열 → 전부 점선 placeholder)
  });
  const [chipLoadOpen, setChipLoadOpen] = React.useState(false);
  // 배너 옵션 콘텐츠 — 배너 On이면 이미지. CTA 라벨은 '버튼 텍스트(buttonTextVal)'로 통합(2026-11-05 사용자 요청).
  // 배너 옵션 썸네일 — 좌측 미리보기에 이미 배너가 있으면(코너 배너 이미지/첫 이미지 아톰) 그걸 기본값으로(2026-11-05 사용자 요청: 미리보기 배너를 ③에 반영).
  const [bannerImg, setBannerImg] = React.useState(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pvAny = pv as any;
    if (isHome && pvAny?.home?.imageUrl) return pvAny.home.imageUrl as string;  // 홈형은 home.imageUrl에 저장(쓰는 키와 읽는 키가 달라 복원 안 되던 버그, 2026-12-14)
    if (pvAny?.bannerImageUrl) return pvAny.bannerImageUrl as string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const img = (pv?.components ?? []).flatMap((c: any) => c.atoms ?? []).find((a: any) => (a.atomType === 'IMAGE' || a.atomType === 'ICON') && typeof a.imageUrl === 'string' && a.imageUrl.startsWith('/'))?.imageUrl;
    return img ?? '';
  });
  // SB 배너 설정 — 이미지 소스 선택(배너 캠페인/DS 포탈/로컬). 기본=로컬(PC).
  const [bannerSource, setBannerSource] = React.useState<'배너 캠페인' | 'DS 포탈' | '로컬(PC)'>('로컬(PC)');
  // 배너 설정 '이미지' 클릭 → 소재 선택 모달(2026-11-12 사용자 요청: 이미지 클릭하면 모달).
  const [bannerImgModal, setBannerImgModal] = React.useState(false);
  // 배너 소재 불러오기 — 소스별 분기(2026-11-16 사용자 요청): 로컬(PC)은 OS 파일 선택창, 배너 캠페인/DS 포탈은 소재 선택 모달.
  const bannerFileRef = React.useRef<HTMLInputElement | null>(null);
  const openBannerPicker = () => { if (bannerSource === '로컬(PC)') bannerFileRef.current?.click(); else setBannerImgModal(true); };
  const onBannerFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    // blob URL은 새로고침하면 사라지고 미리보기에서도 그려지지 않아 data URL로 저장한다(2026-12-14).
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result ?? '');
      setBannerImg(url); setBannerFileName(f.name); if (!isHome) onPreviewPatch({ bannerImageUrl: url }); onToast(`로컬 이미지 ‘${f.name}’ 적용`);
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };
  // 배너 — 업로드 파일명 캡션 + 대체텍스트(alt). 이미지/아이콘 대체텍스트 필수(PI-DSP-CMP-004). SB PG557(2026-11-17 사용자 요청).
  const [bannerFileName, setBannerFileName] = React.useState('');
  // 대체텍스트 — 저장분에서 복원하고 바뀌면 저장(로컬 state뿐이라 사라지던 버그, 2026-12-14). 홈형은 home.imageAlt, 그 외는 preview.bannerName.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [bannerAlt, setBannerAltState] = React.useState(() => String((isHome ? (pv as any)?.home?.imageAlt : (pv as any)?.bannerName) ?? ''));
  const setBannerAlt = (v: string) => { setBannerAltState(v); if (!isHome) onPreviewPatch({ bannerName: v || null }); };
  const homeSnapRef = React.useRef<string | null>(null);
  // 홈 폼값 → 미리보기 동기화(bannerImg 선언 이후에 둬야 TDZ 안 남). 폴백 이미지는 공통 ImageDropzone(bannerImg)로 등록 — 있으면 실제 이미지, 없으면 원장 기본 이미지 자리(2026-11-30 사용자 요청).
  React.useEffect(() => {
    if (!isHome) return;
    // 마운트(코너 선택)만으로는 저장하지 않는다 — 값이 실제로 바뀐 뒤부터 저장(페이지를 열자마자 '저장됨'이 뜨던 과저장 방지, 2026-12-09).
    const homePatch = { home: { mode: homeMode, topTitle: homeTopTitle || null, cardTitle: homeCardTitle || null, btnLabel: homeBtnLabel || null, btnRoute: homeRoute, btnOpenMode: homeOpenMode, btnLink: homeBtnLink || null, imageOn: true, imageUrl: bannerImg || null, imageAlt: bannerAlt || null, q1: homeQueries[0] || null, q2: homeQueries[1] || null } };
    const homeSnap = JSON.stringify(homePatch);
    if (homeSnap === homeSnapRef.current) return;
    const firstSync = homeSnapRef.current === null;
    homeSnapRef.current = homeSnap;
    onPreviewPatch(homePatch, firstSync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHome, homeMode, homeTopTitle, homeCardTitle, homeBtnLabel, homeRoute, homeOpenMode, homeBtnLink, bannerImg, bannerAlt, homeQueries]);
  // 카테고리 설정(상품형·혜택 카테고리형) — 카테고리별 메뉴 메타(아이콘·링크·이동경로·열기방식). SB PG557 '카테고리 설정' 테이블(2026-11-17 사용자 요청).
  // 카테고리 설정 기본 N — 빈/새 코너는 N으로 시작(2026-12-03 사용자 요청). 단, 이미 '진짜 카테고리 칩'을 담고 있는 코너(세로형(카테고리형) 등 불러온/저장분)는 Y로 초기화한다 —
  //  catOn이 무조건 false면 사용 여부 라벨은 'N'인데 미리보기엔 칩(카페 등)이 뜨고, 아무 상호작용(클릭)에 재푸시되면 칩이 사라지던 불일치 버그(2026-12-07 사용자: "N인데 왜 나와 / 클릭하면 사라져").
  //  2026-12-09: 카테고리 Y인데 카테고리를 다 지운 상태(chipEmpty — 미리보기에 점선 '{카테고리}')로 저장된 코너도 Y로 복원한다.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [catOn, setCatOn] = React.useState(() => chips.length > 0 || !!(chipComp0 as any)?.chipEmpty);
  type CatMeta = { icon: string | null; link: string; linkType: 'internal' | 'external'; mode: 'direct' | 'load' };
  const [catMeta, setCatMeta] = React.useState<Record<string, CatMeta>>({});
  const [catIconFor, setCatIconFor] = React.useState<string | null>(null);
  const catMetaOf = (c: string): CatMeta => catMeta[c] ?? { icon: null, link: '', linkType: 'internal', mode: 'direct' };
  const patchCat = (c: string, patch: Partial<CatMeta>) => setCatMeta((m) => ({ ...m, [c]: { ...catMetaOf(c), ...patch } }));
  // 카테고리형(상품형·혜택·오퍼형 세로형/가로형(카테고리형)) — 상단 카테고리 칩 + 카테고리별 컴포넌트 리스트(2026-11-06 사용자 요청).
  const isCategory = (corner.cornerType === '상품형' || corner.cornerType === '혜택·오퍼형') && /카테고리형|칩|카테고리/.test(corner.layoutDetail ?? corner.layout ?? '');
  // 마운트 1회 — 토글 기본값(모두 N)을 미리보기에 반영해 '우측 N → 좌측 숨김'(2026-11-25). + 개인화/수동 분기(추천 맥락 헤더 vs 추가 인포메이션).
  const didSyncRef = React.useRef(false);
  React.useEffect(() => {
    if (didSyncRef.current) return;
    didSyncRef.current = true;
    const opts: Record<string, boolean> = { ...optOn };
    delete opts['배너']; // 배너(상단 이미지)는 마운트에서 강제하지 않는다 — 코너를 '선택'할 때 배너가 '뿅' 나타나던 문제(2026-11-26 사용자 요청). 토글을 바꾸면 그때 반영.
    if (isCategory || availOptions.includes('칩')) opts['칩'] = catOn; // 카테고리 설정(catOn)에 칩 노출 동기화 — off면 칩 제거(2026-11-25 사용자 요청)
    onOptionsChange(opts, ctaLabelVal, true); // sync=true — 마운트 동기화라 DB 저장(contentJson) 트리거 안 함(코너 '선택'만으로 파생 preview가 저장되던 과저장 방지, 2026-12-04).
    const patch: Record<string, unknown> = {
      // 추천 맥락 헤더도 마운트에서 강제하지 않는다 — 선택 시 헤더가 '뿅' 나타나지 않게. 토글(아래 Y/N)로만 켠다(2026-11-26 사용자 요청).
      information: infoOn,  // 추가 인포메이션 기본값 — 구좌 전체 추천 미리보기(cvmContent)는 이 값을 무시하므로 개인화 코너에서도 복원(2026-11-30 사용자 요청).
    };
    // 코너 랜딩 링크(서브 CTA) — 코너 타이틀이 있는 코너는 사용 여부(subCtaOn) 기본 Y → 값이 비어도 '{Label}'로 노출. N이면 숨김(2026-11-30 사용자 요청: 랜딩 링크가 모든 코너에서 안 뜨던 문제).
    if (hasCornerTitle || isBarcode) patch.subTitle = null; // 랜딩 링크 버튼 없음(SB v0.41, 2026-12-14)
    onPreviewPatch(patch, true); // sync=true — 마운트 동기화라 저장 트리거 안 함.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // [룰] 추천 맥락 헤더 디폴트(2026-12-03 사용자 확정) — '운영자 편성 + 추천'이면 '무조건 디폴트 Y', '운영자 편성'이면 '무조건 N'(헤더 미노출).
  //  '구좌 전체 추천'은 이미지·문구·랜딩까지 전부 추천이 채우는 '빈 구좌'라 추천 맥락 헤더를 두지 않는다(2026-12-03 사용자: 지금처럼 빈 구좌 유지).
  //  수급 모드를 바꾸면 이 디폴트로 되돌린다(운영자가 그 안에서 Y/N 재조정은 가능).
  const ctxHeaderShown = fillMode === '운영자 고정 + 추천' && !isQuickMenu && !isMission && corner.cornerType !== '배너형';  // 배너형·출석체크·룰렛은 추천 맥락 헤더 없음(배너형 2026-12-03·출석체크/룰렛 2026-12-04 사용자 요청). isBanner는 아래 정의라 cornerType 직접 비교.
  React.useEffect(() => {
    setCtxHeaderOn(ctxHeaderShown);
    onPreviewPatch({ contextHeader: ctxHeaderShown, contextHeaderText: ctxHeaderShown ? (ctxHeaderText || null) : null }, true); // sync=true — fillMode 디폴트 동기화라 저장 트리거 안 함(헤더는 재로드 시 fillMode로 재계산).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fillMode]);
  // ③ 채우기 항목 — 칩/카테고리 On 이면 카테고리마다 별도 리스트(카테고리별 컴포넌트 연동). 아니면 단일 리스트(__flat__).
  //  카테고리 '사용 여부'(catOn)=N이면 카테고리 구분 자체가 없으므로 단일 리스트로(2026-11-25 사용자 요청: N이면 아예 안 떠야).
  const chipMode = ((!!optOn['칩'] || isCategory) && chips.length > 0 && catOn);
  const [activeChip, setActiveChip] = React.useState(0);
  const chipIdx = Math.min(activeChip, Math.max(0, chips.length - 1));
  // 배너형은 수급 모드별로 '따로' 보관한다(2026-12-07 사용자) — 운영자 편성에서 담은 배너가 운영자 편성+추천으로 넘어가지 않고, 돌아오면 복원되게 키에 fillMode를 섞는다.
  const chipKey = chipMode ? `${isCategory ? 'cat' : 'chip'}:${chips[chipIdx] ?? chipIdx}` : (corner.cornerType === '배너형' ? `__flat__:${fillMode}` : '__flat__');
  // 불러오기 전용(직접입력 없음) 유형 — 콘텐츠 안내형(영화) · 혜택·오퍼형 세로형(제휴 혜택). 이미지+텍스트+보조값을 한 번에 불러온다(2026-11-05 사용자 요청).
  const detailStr = corner.layoutDetail ?? corner.layout ?? '';
  const isBenefitList = (corner.cornerType === '혜택·오퍼형' || corner.cornerType === '혜택형') && /세로/.test(detailStr);
  const isBenefitType = corner.cornerType === '혜택·오퍼형' || corner.cornerType === '혜택형';
  // 채우는 방식(운영자 직접/운영자 고정+추천/전부 추천) 노출 대상 — 혜택형 + 퀵메뉴(업무 진입형 카테고리 탭) + 바코드형. 후보 코너 유형은 혜택형만(2026-11-25 사용자 요청).
  // 바코드형도 ② 채우는 방식 카드를 노출하되 '운영자 편성'만 활성(아래 blocked), 나머지 비활성(2026-11-30 사용자 요청: 바코드는 무조건 운영자 편성).
  // 배너형도 ①②③ 동일 구조로 — 운영자 편성(비로그인 등록순·순서 변경)·구좌 전체 추천(로그인 CVM이 자리째 1~10위 순서 추천) 활성, 운영자 편성+추천(앵커)은 배너에 안 맞아 비활성(2026-11-30 사용자 정정·회의 2).
  const showFillMode = (isBenefitType || isQuickMenu || isBarcode || corner.cornerType === '배너형') && !forcePersonal;
  // 섹션 번호(2026-11-26 사용자 요청: 채우는 방식 ② / 채우기 ③ 분리) — 채우는 방식(②)이 있으면 채우기=③·폴백=④, 없으면(프로필·CVM 등) 채우기=②·폴백=③.
  const nFillSec = showFillMode ? 3 : 2;
  const nFallback = showFillMode ? 4 : 3;
  // 배너형 = '배너 캠페인 관리'에서 가져오기 전용(직접 입력 없음). 가져오기 버튼으로 등록된 배너를 담는다(2026-11-05 사용자 요청).
  const isBanner = corner.cornerType === '배너형';
  // 상품형 = 컴포넌트(아이템) 테이블을 가격 규격 컬럼으로(No·이미지·타이틀·할인율·가격·기간·서브 텍스트·경로 상세·상품 조회·삭제). 할인율/가격/기간은 상품(EPC) 원장 값(상품 조회) — 데모는 플레이스홀더. SB PG557(2026-11-17 사용자 요청).
  const isProduct = corner.cornerType === '상품형';
  // 콘텐츠 안내형 = 아이프레임 연결 가능성이 커 링크 수정 자체가 불가(읽기 전용, 수정 버튼 없음). 2026-11-10 사용자 요청.
  const isContentGuide = corner.cornerType === '콘텐츠 안내형';
  // 배너 단일형 = 배너 1장 → 순서 변경 없음(드래그 핸들 제거). 스와이프형만 여러 장 재정렬(2026-11-05 사용자 요청).
  const bannerSingle = isBanner && !/스와이프|swipe|복수/i.test(detailStr);
  // '직접 추가'(운영자가 라벨·아이콘·링크를 직접 입력)는 업무 진입형 칩형(퀵메뉴)에만. 나머지는 전부 불러오기(로드)만(2026-11-05 사용자 확정).
  const isChip = corner.cornerType === '업무 진입형' && /칩|카테고리/.test(detailStr);
  // 상태 안내형 = '상태 카드'를 뭉텅이로 가져오기 전용(값·보조문구는 런타임 고객 데이터 @me, 2026-11-05 사용자 요청).
  //  칩형을 제외한 모든 아이템 리스트 유형은 '불러오기 전용'(행=변경, 직접 입력 없음).
  const loadOnly = !isChip;
  // 폴백 '운영자 편성으로 대체' 시 운영자 편성 콘텐츠를 ⑤ 섹션에 띄우는 유형.
  //  전부 추천(구좌 전체 추천)은 모두, 운영자 편성+추천은 비-퀵메뉴·비-미션(제휴사형 리스트형 등)도 ⑤로.
  //  이 코너들은 ③에 운영자 고정 리스트가 없어(개인화 기준만), 대체 콘텐츠를 넣을 곳이 ⑤뿐이다.
  //  퀵메뉴는 '추가 퀵메뉴'가 자체 폴백, 미션(출석·룰렛)은 매핑 풀에서 추천이 대체(2026-12-03 사용자 요청: 제휴사형 리스트형은 운영자 편성으로 대체 누르면 5번에 떠야 함).
  const fillMixToFifth = fillMode === '운영자 고정 + 추천' && !isChip && !isMission;
  const fallbackToFifth = showFillMode && (fillMode === '전부 추천' || fillMixToFifth);
  const itemWord = corner.cornerType === '콘텐츠 안내형' ? '영화' : isStatus ? '상태' : isProfile ? '고객정보' : corner.cornerType === '업무 진입형' ? '메뉴' : isBanner ? '배너' : benefitMidKey === '이벤트형' ? '이벤트' : benefitMidKey === '미션형' ? '미션' : benefitMidKey === '이용지원형' ? 'FAQ' : (isBenefitList || benefitMidKey === '혜택프로그램형') ? '혜택' : '항목';
  // 미션형 리스트형 = 적립/참여 미션 행(미션명·적립=원장 조회 전용, CTA 버튼 라벨=운영자 편집). 제휴사형 단일 행과 다른 전용 행(SB v0.41 34100, 2026-12-04 사용자).
  //  출석체크·룰렛(isMission)은 '연결할 미션' 플로우라 아이템 행을 쓰지 않으므로 제외.
  const isMissionRow = benefitMidKey === '미션형' && !isMission;
  // 이용지원형 = 자주 묻는 질문(FAQ) 구좌(2026-12-04 사용자: 이용지원형 프로토타입 데이터 기준). ③ 행 라벨을 FAQ용으로 — 콘텐츠명(질문) + 내용(리스트)/태그(캐러셀, 2단계 카테고리). FAQ 문구·랜딩은 FAQ 원장 소유 → 조회 전용.
  const isSupport = benefitMidKey === '이용지원형';
  // 혜택프로그램형 = '한 카드 = 한 프로그램'(2026-12-04 사용자). 불러오기는 ProgramLoadModal(프로그램 택1 → 혜택 묶음 통째로).
  const isProgram = benefitMidKey === '혜택프로그램형';
  // 혜택프로그램형 리스트타입 = 카드 하나가 프로그램 하나 → 프로그램은 하나만 담는다(2026-12-14 사용자). 다시 고르면 목록을 그 프로그램으로 갈아끼운다.
  const progSingle = isProgram && !isCarouselLayout;
  const supportSubLabel = /가로|캐러셀/.test(detailStr) ? '태그' : '내용'; // 리스트형(세로형(카테고리형))=내용 · 캐러셀형(가로형(카테고리형))=태그
  // 컴포넌트 행 라벨 = 왼쪽 미리보기 자리표시자와 같은 이름(2026-12-09 사용자: 라벨을 컬럼명 말고 미리보기 문구와 맞춤).
  //  미리보기의 {…} 문구(benefitItemPh)에서 괄호만 떼어 쓴다 → 미리보기 워딩이 바뀌면 라벨도 같이 바뀐다. rowBig=큰 글씨 줄, rowSmall=작은 글씨 줄.
  const rowPhName = (t: string) => t.replace(/[{}]/g, '');
  const rowPh = benefitItemPh(benefitMidKey ?? undefined, /가로|캐러셀/.test(detailStr) ? 'carousel' : 'list');
  //  중분류가 없는 코너(구 혜택·오퍼형 등)는 미리보기가 이 문구를 쓰지 않으므로 기존 라벨 그대로.
  const rowBig = benefitMidKey ? rowPhName(rowPh.big) : '타이틀';
  const rowSmall = benefitMidKey ? rowPhName(rowPh.small) : '제휴사명';
  // 혜택형 행·헤더 공용 그리드 — 캐러셀(금액·혜택 태그 2칸 추가) / 이용지원 리스트(첫 칸 라벨 '이용 지원 콘텐츠 명'이 길어 폭 확보) / 그 외.
  const benefitRowGrid = progCarousel ? 'grid-cols-[22px_40px_minmax(56px,0.62fr)_minmax(0,1.2fr)_64px_minmax(64px,0.6fr)_minmax(52px,0.7fr)_auto]'
    : isSupport && !/가로|캐러셀/.test(detailStr) ? 'grid-cols-[22px_40px_minmax(100px,0.9fr)_minmax(0,1.45fr)_minmax(60px,0.8fr)_auto]'
    : 'grid-cols-[22px_40px_minmax(68px,0.78fr)_minmax(0,1.55fr)_minmax(66px,0.92fr)_auto]';
  const rewardPh = benefitItemPh(benefitMidKey ?? undefined, 'attendance'); // 출석체크 보상 행(리워드 설명 문구 · 미션 설명 문구)
  // 혜택 리스트 전체(③ 아이템 테이블형 혜택 코너 — 제휴사·이벤트·혜택프로그램·미션 리스트·이용지원) = 깡통(빈 상태) 시작 + 불러오기 최대 4개(2026-12-04 사용자: 이용지원형 → 혜택 리스트 전체로 확대).
  //  출석체크·룰렛(isMission·셀렉터)·바코드(isBarcode·셀렉터)는 아이템 테이블을 안 쓰므로 제외.
  const isBenefitFill = isBenefitType && !isMission && !isBarcode;
  // 컴포넌트 개수 상한 — 리스트 4, 혜택프로그램·이용지원 캐러셀 5(최소 3, SB v0.41 9-2, 2026-12-14).
  const FILL_MAX = isBenefitFill && isCarouselLayout && (benefitMidKey === '혜택프로그램형' || benefitMidKey === '이용지원형') ? 5 : 4;
  const loadFields = corner.cornerType === '콘텐츠 안내형' ? '이미지·제목·평점·예매율' : (isStatus || isProfile) ? '값 자동(@me)' : isBanner ? '배너 이미지·문구·랜딩' : isSupport ? 'FAQ 질문·카테고리·랜딩' : '로고·혜택 문구·브랜드';
  // 좌측 미리보기에 '실제로 보이는' 항목을 ③채우기 기본값으로 — 채워진 코너는 그 코너의 콘텐츠와 1:1 일치(2026-11-05 사용자 요청).
  const PV_PLACEHOLDER = PV_PLACEHOLDER_RE;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const previewItems = (comps: any[] = corner.preview?.components ?? []): FillItem[] => {
    const out: FillItem[] = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    comps.forEach((comp: any, i: number) => {
      if (comp.componentType === '선택형') {
        // 업무 진입형 칩형(퀵메뉴)은 '칩 하나하나가 아이템' — 라벨+아이콘(미리보기 칩의 보라 아이콘)+링크를 그대로 가져온다(2026-11-05 사용자 요청).
        //  그 외(혜택·오퍼형 세로형+칩의 카테고리 탭)는 아이템이 아니라 칩 설정이므로 스킵.
        if (corner.cornerType !== '업무 진입형') return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (comp.atoms ?? []).forEach((a: any, j: number) => {
          const label = (a.content || a.name || '').trim();
          // 아이콘은 기본 비움(null) — 퀵메뉴 아이콘은 '이미지 등록' 빈 상태(점선 박스)로 시작한다(2026-12-03 사용자). 링크는 라벨 기반 딥링크로 세트.
          if (label && !PV_PLACEHOLDER.test(label)) out.push({ id: `pv-chip-${i}-${j}`, label, icon: null, link: a.linkUrl || `/menu/${slugLink(label)}`, mode: 'load' });
        });
        return;
      }
      // 추천 자리(rec) — 운영자 콘텐츠 없이 '추천이 채우는 자리'로 복원(2026-12-09).
      if (comp.rec) { out.push({ id: `pv-${i}-rec`, label: '', mode: 'load', rec: true }); return; }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const atoms: any[] = comp.atoms ?? [];
      const img = atoms.find((a) => (a.atomType === 'IMAGE' || a.atomType === 'ICON') && typeof a.imageUrl === 'string' && a.imageUrl.startsWith('/'))?.imageUrl ?? null;
      const benefit = atoms.find((a) => a.atomType === 'BENEFIT_TEXT')?.content;
      const text = atoms.find((a) => a.atomType === 'TEXT' && a.content && !PV_PLACEHOLDER.test(String(a.content).trim()))?.content;
      const label = (benefit || text || '').trim();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const linkA = atoms.find((a: any) => typeof a.linkUrl === 'string' && a.linkUrl)?.linkUrl ?? undefined;
      let sub = atoms.find((a) => a.atomType === 'INFO' && a.content)?.content ?? undefined;
      let link = linkA;
      // 배너는 랜딩 링크·사이즈를 배너 캠페인(카탈로그)에서 매칭해 채운다(2026-11-05 사용자 요청: 랜딩 다 넣기).
      if (isBanner) {
        const m = catalog.find((p) => p.title === label || p.title === text || p.imageUrl === img);
        if (m) { if (!link) link = m.landing; if (m.size) sub = m.size; }
      }
      // 링크는 비워두지 않고 세트로 채운다 — 유형별 딥링크 경로 + 라벨 슬러그(2026-11-05 사용자 요청: 플레이스홀더로 두지 말고 다 채워).
      if (!link) { const base = corner.cornerType === '배너형' ? 'event' : (corner.cornerType === '혜택·오퍼형' || corner.cornerType === '혜택형') ? 'benefit' : corner.cornerType === '상품형' ? 'product' : corner.cornerType === '콘텐츠 안내형' ? 'movie' : 'link'; link = `/${base}/${slugLink(label || String(comp.id ?? i))}`; }
      // 미션형 리스트 = 행별 참여 버튼 문구(CTA 아톰)도 함께 복원(2026-12-09 사용자: 참여 버튼 문구를 미리보기에 반영 → 저장분에서 되살린다).
      const btnLabel = isMissionRow ? (String(atoms.find((a) => a.atomType === 'CTA' && a.content)?.content ?? '').trim() || undefined) : undefined;
      // 금액(PRICE 아톰, 혜택프로그램 캐러셀)도 복원 — 안 하면 새로고침 뒤 카테고리 Y/N 전환·행 편집으로 미리보기를 다시 그릴 때 저장된 금액이 사라진다(2026-12-09 발견).
      const price = String(atoms.find((a) => a.atomType === 'PRICE' && a.content)?.content ?? '').trim() || undefined;
      // 혜택 태그(BADGE 아톰, 혜택프로그램 캐러셀) — 행별 운영자 입력값을 저장분에서 복원(2026-12-09 사용자).
      //  2026-12-14 드롭다운: altText에 선택 방식(auto=자동·none=미노출·pick=원장 태그 지정)을 남긴다. 표식 없는 예전 값은 그대로(지정).
      const badgeAtom = progCarousel ? atoms.find((a) => a.atomType === 'BADGE') : undefined;
      const tag = !badgeAtom ? undefined : badgeAtom.altText === 'none' ? BADGE_NONE : badgeAtom.altText === 'auto' ? undefined : (String(badgeAtom.content ?? '').trim() || undefined);
      if ((label && !PV_PLACEHOLDER.test(label)) || img) out.push({ id: `pv-${i}-${comp.id ?? i}`, label: label || itemWord, icon: img, link, sub, mode: 'load', ...(btnLabel ? { btnLabel } : {}), ...(price ? { price } : {}), ...(tag ? { tag } : {}) });
    });
    return out;
  };
  // 기본 아이템 — 불러오기 전용 유형: ①미리보기에 보이는 실제 항목 → ②없으면 카탈로그(영화/혜택/배너)로 '채워진 채' 시작. 그 외는 라벨 슬롯.
  const defaultItems = (): FillItem[] => {
    // 배너형 — '깡통(껍데기) 불러오기'라 ③ 콘텐츠 설정은 비어서 시작한다(2026-11-19 사용자 요청). 배너 소재는 '배너 캠페인'에서 등록하고,
    //  운영자가 '배너 불러오기/조회'로 직접 담는다(미팅 2026-11-17: 배너 이미지·링크는 조회 전용, 어드민은 선택만). 처음부터 데이터가 차 있으면 안 됨.
    if (isBanner) return corner.isShell ? [] : previewItems();  // 저장된 배너는 복원(새로고침하면 ③ 목록이 비던 문제, 2026-12-14)
    // 퀵메뉴(업무 진입형 카테고리형) — 운영자 편성 12칸 '고정'으로 시작한다(2026-12-03 사용자 요청).
    //  12칸이 미리 차 있어 '메뉴 추가' 버튼은 비활성이 기본, 행을 삭제하면 활성화된다. 아이콘은 빈 상태(이미지 등록)·행은 조회(불러오기) 기본.
    if (isChip) return Array.from({ length: 12 }, (_, i) => ({ id: `qm-${i}`, label: '', mode: 'load' as const }));
    // 혜택형도 '껍데기(깡통) 불러오기' — ③ 컴포넌트는 비워서 시작하고, 운영자가 '등록된 혜택에서 불러오기'(모달)로 직접 담는다(2026-11-26 사용자 요청: 껍데기인데 컴포넌트가 다 차있는 게 이상).
    //  카테고리 탭을 실제로 켠 경우(chipMode)만 제외 — 그땐 아래 카테고리별 시드가 처리. 카테고리형 '정의'만 가진 코너(세로형(카테고리형) 등)라도 카테고리 설정이 OFF(flat)면 빈 상태로 시작(2026-12-03 사용자 요청: 데이터 안 들어있는 상태로 제공).
    // 단, 이미 불러와 저장된(미리보기에 실제 반영된) 항목이 있으면 그걸로 복원한다 — 다른 페이지 갔다 와도 ③ 리스트가 사라지지 않게(2026-12-04 사용자 요청: 좌측 미리보기는 남는데 ③에서 사라짐). 신규 shell은 previewItems()가 플레이스홀더를 걸러 [].
    //  리스트형(세로형) 혜택 코너는 ③ 컴포넌트를 '빈 제휴사 컴포넌트 3개'로 시작한다 — 좌측 미리보기 3슬롯과 개수를 맞춘다(2026-12-04 사용자: 컴포넌트에도 비어있는 상태로 3개). 로드/입력 전이라 전부 빈 행, 하단 '불러오기'로 담으면 빈 행을 치우고 채운다.
    //  운영자 편성 + 추천(과 전부 추천)인 리스트형은 ③ 컴포넌트를 '아예 0개'로 시작한다 — 좌측 미리보기는 디폴트 레이아웃(추천 보충 슬롯)을 그대로 보여주고, 운영자가 한 개 채우면 미리보기가 1개로, 두 개면 2개로 바뀐다(2026-12-04 사용자 요청: 빈 행이 미리 깔려 있으면 헷갈림). 운영자 편성(직접)만 빈 행 3개로 시작.
    // 이용지원형(FAQ) = 디폴트 빈 상태 — 미리 깔린 행이 있으면 여러 개를 FAQ 불러오기로 담을 때 하나씩 고쳐야 해 불편(2026-12-04 사용자). FAQ 불러오기로만 1~4개 채운다.
    // 혜택 리스트/캐러셀 전체 = 깡통(빈 상태) 시작 — 좌측은 프리셋 껍데기(placeholder)로 뜨고, '○○ 불러오기'로 담으면 바로 반영(2026-12-04 사용자). 구 '리스트형 운영자 직접 = 빈 행 3개' 폐지.
    //  '껍데기 여부'는 서버 판정(corner.isShell = 원장 콘텐츠 없음 + 저장분 없음)을 신뢰한다 — 상품형 캐러셀의 placeholder('99%'·'SubText' 등)까지 일일이 거르던 PV_PLACEHOLDER 땜질 대신, 껍데기면 무조건 빈 상태. 실제 콘텐츠·불러와 저장한 코너(isShell=false)는 previewItems로 복원(캐러셀 '빈 행 3개' 문제 해결).
    if (isBenefitType && !chipMode) { if (corner.isShell) return []; const pv = previewItems(); return pv.length ? pv : []; }
    // 카테고리형 — 활성 카테고리(칩)에 해당하는 카탈로그 항목으로 시드. 카테고리를 바꾸면 그 카테고리 리스트로 교체된다(2026-11-09 사용자 요청: 카페·베이커리·외식 전환 시 변경).
    if (chipMode && isCategory && catalog.length) {
      const activeCat = chips[chipIdx];
      const inCat = catalog.filter((p) => (p.category ?? '') === activeCat);
      const pickFrom = inCat.length ? inCat : catalog;
      return pickFrom.slice(0, 3).map((p, i) => ({ id: `seed-${activeCat}-${i}-${p.key}`, label: p.title, icon: p.imageUrl ?? null, link: p.landing ?? `/benefit/${slugLink(p.title)}`, sub: p.brand ?? undefined, mode: 'load' as const }));
    }
    // 미리보기에 '실제 항목'이 있으면 유형과 무관하게 그걸로 채운다(기프티콘·단말 등 가로형 포함, 2026-11-05 사용자 요청).
    const pv = previewItems();
    if (pv.length) return pv;
    if (loadOnly && catalog.length) return catalog.slice(0, 3).map((p, i) => ({ id: `seed-${i}-${p.key}`, label: p.title, icon: p.imageUrl ?? null, link: `/${p.category ?? 'menu'}/${p.key}`, sub: p.brand ?? undefined, mode: 'load' as const }));
    return (options.length ? options : ['대표 아이템 1', '대표 아이템 2', '대표 아이템 3']).map((o, i) => ({ id: `it-${i}-${o}`, label: o, mode: 'direct' as const }));
  };
  const [itemsByKey, setItemsByKey] = React.useState<Record<string, FillItem[]>>(() => ({ __flat__: defaultItems() }));
  // ③ 항목을 운영자가 '실제로' 편집/불러오기 했는지(키별). 마운트·클릭만으로는 미리보기를 재구성하지 않고, 편집이 일어난 뒤에만 재구성한다.
  //  (placeholder 미리보기 → FillItem 왕복이 손실형이라, 건드리지 않으면 코너 기본 미리보기가 그대로 유지돼 '금액이 사라지는' 현상 방지. 2026-11-09 사용자 요청)
  const [dirty, setDirty] = React.useState<Record<string, boolean>>({});
  const markDirty = (key = chipKey) => setDirty((d) => (d[key] ? d : { ...d, [key]: true }));
  // 칩 On으로 바꾸면 칩별 리스트는 아직 비어 있다 → 빈 화면처럼 보이지 않게 칩마다 기본 시드로 채워 시작(2026-11-05 사용자 요청: 칩 On 시 데이터 영역 유지). 편집 시 그대로 저장된다.
  const seedForKey = React.useMemo(() => defaultItems(), [chipKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = itemsByKey[chipKey] ?? seedForKey;
  // 수급(fillMode) 전환 시 리스트형 ③ 행 개수를 수급에 맞춰 재시드(2026-12-04 사용자 요청: 운영자 편성+추천이면 빈 행 없이 0개로 시작, 채운 만큼만 미리보기 반영).
  //  운영자 직접=빈 행 3개(좌측 3슬롯과 개수 맞춤), 운영자 편성+추천·전부 추천=0개. itemsByKey는 마운트 시 __flat__을 고정 시드로 채우므로(아래 useState),
  //  라디오만 바꿔선 재계산이 안 돼 effect로 재시드한다. 단, 이미 불러오기/편집한(dirty) 키는 보존 — 운영자 작업물이 날아가지 않게.
  const prevFillMode = React.useRef(fillMode);
  React.useEffect(() => {
    if (prevFillMode.current === fillMode) return;
    prevFillMode.current = fillMode;
    // 혜택형은 수급 방식별 보관(pickFillMode)이 행을 직접 갈아 끼우므로 여기서 다시 시드하지 않는다(2026-12-10).
    if (isBenefitType && !isMission) return;
    if (!isBenefitList || isMission || chipMode || dirty[chipKey]) return;
    setItemsByKey((m) => ({ ...m, [chipKey]: defaultItems() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fillMode]);
  const updateItems = (fn: (xs: FillItem[]) => FillItem[]) => {
    markDirty();
    setItemsByKey((m) => ({ ...m, [chipKey]: fn(m[chipKey] ?? seedForKey) }));
  };
  // 아이템 → '맵핑 카테고리' — item.cat 우선, 없으면 카탈로그에서 제휴사명(brand)·타이틀로 매칭해 category를 찾는다. 못 찾으면 '기타'.
  const catOfItem = (it: FillItem): string =>
    it.cat
    || catalog.find((p) => !!p.brand && !!it.sub && p.brand === it.sub)?.category
    || catalog.find((p) => !!p.title && !!it.label && p.title === it.label)?.category
    || '기타';
  // 카테고리 사용 여부 N→Y 전환 시, 이미 담긴 항목(items)의 맵핑 카테고리를 자동으로 칩으로 띄운다(2026-12-07 사용자: "Y로 바꾸면 맵핑된 카테고리가 자동으로 떠야 하는데 안 뜸").
  //  담긴 항목을 카테고리별로 묶어 각 칩 탭(cat:/chip:<카테고리>)에 넣고 dirty로 표시 → chipMode 활성 + 미리보기에 카테고리 밴드가 바로 반영. 담긴 게 없으면 아무것도 안 함(기존대로 '불러오기'로 담음).
  const autoCategorizeFromItems = (): boolean => {
    const src = items.filter((it) => !!(it.label || it.icon));
    if (!src.length) return false;
    const order: string[] = [];
    const grouped: Record<string, FillItem[]> = {};
    src.forEach((it) => { const c = catOfItem(it); if (!grouped[c]) { grouped[c] = []; order.push(c); } grouped[c].push(it); });
    if (!order.length) return false;
    const keyFor = (c: string) => `${isCategory ? 'cat' : 'chip'}:${c}`;
    setChips(order);
    setActiveChip(0);
    setItemsByKey((m) => { const n = { ...m }; order.forEach((c) => { n[keyFor(c)] = grouped[c]; }); return n; });
    setDirty((d) => { const n = { ...d }; order.forEach((c) => { n[keyFor(c)] = true; }); return n; });
    return true;
  };
  // ③ 컴포넌트 리스트 드래그 정렬(2026-11-06 사용자 요청: 우측 패널 순서 변경).
  const itemSensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const onItemDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const cur = itemsByKey[chipKey] ?? seedForKey;
    const oi = cur.findIndex((x) => x.id === active.id);
    const ni = cur.findIndex((x) => x.id === over.id);
    if (oi < 0 || ni < 0) return;
    const next = arrayMove(cur, oi, ni);
    updateItems(() => next);
    // 배너형은 미리보기 자동 동기화 effect에서 제외돼 있어, 재정렬 결과를 좌측 미리보기에 직접 반영한다(2026-12-07 사용자: 배너 순서 변경 핸들).
    if (isBanner) loadCardsToPreview(next.map((it) => ({ key: it.id, title: it.label, imageUrl: it.icon ?? undefined, landing: it.link ?? undefined, brand: it.sub })) as ProductOption[]);
  };
  // 새 행은 세그먼트 기본값을 '불러오기'로(2026-11-05 사용자 요청) → 우측 '불러오기' 버튼이 바로 뜬다. 직접 입력하려면 '직접' 선택.
  const addItem = () => updateItems((xs) => [...xs, { id: `new-${Date.now()}`, label: '', mode: 'load' }]);
  const removeItem = (id: string) => updateItems((xs) => xs.filter((x) => x.id !== id));
  // 칩형(퀵메뉴) 아이템 편집(아이콘·라벨·링크)을 좌측 미리보기 선택형 아톰에 반영(2026-11-05 사용자 요청: 미리보기에서 바꾸면 아이콘도 바뀌어야).
  const pushChipPreview = (next: FillItem[]) => {
    if (!isChip) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const comps = (pv?.components ?? []).map((c: any) => c.componentType === '선택형'
      ? { ...c, atoms: next.map((o, i) => ({ id: `ci-${i}-${o.id}`, name: o.label || `Chip${i + 1}`, atomType: 'TEXT', content: o.label || `Chip${i + 1}`, imageUrl: o.icon ?? null, altText: null, linkUrl: o.link ?? null })) }
      : c);
    onPreviewPatch({ components: comps });
  };
  const editItems = (id: string, patch: Partial<FillItem>) => {
    const next = items.map((x) => (x.id === id ? { ...x, ...patch } : x));
    updateItems(() => next);
    pushChipPreview(next);
  };
  const setItemLabel = (id: string, label: string) => editItems(id, { label });
  const setItemLink = (id: string, link: string) => editItems(id, { link });
  const setItemBtnLabel = (id: string, btnLabel: string) => editItems(id, { btnLabel }); // 미션형 리스트 = 행별 CTA 버튼 라벨(2026-12-04 사용자: 리스트마다 버튼 세팅).
  const setItemSub = (id: string, sub: string) => editItems(id, { sub }); // 미션형 문구(리워드) — 불러온 뒤 운영자 편집 가능(2026-12-04 사용자 요청).
  const setItemTag = (id: string, tag: string) => editItems(id, { tag }); // 혜택프로그램 캐러셀 = 카드 혜택 태그 행별 입력(2026-12-09 사용자: 컴포넌트에서 태그를 만들 수 있어야 함).
  const setItemPrice = (id: string, price: string) => editItems(id, { price }); // 혜택프로그램 캐러셀 = 카드 금액(99%·가격) 행별 입력(2026-12-04 사용자 요청).
  const setItemLinkType = (id: string, linkType: 'internal' | 'external') => editItems(id, { linkType });
  // 이동 링크 내부/외부 세그먼트 라디오 — 2택이라 토글보다 라디오가 명확(2026-11-10 사용자 요청). 기본값 외부(아웃링크).
  const LinkTypeRadio = ({ o }: { o: FillItem }) => {
    const v = o.linkType ?? 'external';
    return (
      <div className="flex shrink-0 overflow-hidden rounded-[6px] border border-[var(--line2)] text-[11px]" title="내부=앱 안에서 노출(비과금) · 외부=아웃링크로 외부 브라우저(과금)">
        {(['internal', 'external'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setItemLinkType(o.id, t)}
            className={cn('px-2 py-1 font-medium transition', v === t ? (t === 'external' ? 'bg-[#fff1e6] text-[#b67a12]' : 'bg-[var(--ac2)] text-[var(--ac)]') : 'bg-white text-[var(--ink4)] hover:text-[var(--ink2)]')}>
            {t === 'internal' ? '내부' : '외부'}
          </button>
        ))}
      </div>
    );
  };
  // AI 추천(데모) — 혜택 문구를 브랜드/카테고리에 맞게 하나씩 생성. 클릭할 때마다 다른 후보로 순환(2026-11-10 사용자 요청).
  // 혜택 문구 AI 추천(genAiCopy)은 ③ 행에서 제거(2026-12-04 사용자 요청) — 헬퍼 aiBenefitCopy는 재사용 대비 유지.
  // 코너 타이틀 AI 추천 — 코너 유형(+활성 카테고리)에 맞는 영역 제목을 하나 생성(눌러서 다른 후보). 운영자 초안이며 CVM이 주는 값 아님(코너 타이틀=코너 구성).
  const [titleSeed, setTitleSeed] = React.useState(Math.floor(Math.random() * 6));
  // 코너 타이틀 'AI 추천'은 컴포넌트가 하나라도 채워졌을 때만 활성 — 담긴 내용이 있어야 그에 맞는 제목을 추천할 수 있다(2026-12-09 사용자).
  //  추천 자리(rec)만 있는 건 내용이 없으므로 제외. 출석체크·룰렛은 연결한 미션, 바코드형은 컴포넌트가 고정이라 항상 활성.
  const aiTitleHint = isMission ? `${isRoulette ? '룰렛을' : '출석체크를'} 선택하면 AI 추천을 쓸 수 있어요` : '컴포넌트를 담으면 AI 추천을 쓸 수 있어요';
  const filledRow = (o: FillItem) => !o.rec && !!((o.label && o.label.trim()) || o.icon || (o.link && o.link.trim()) || o.sub);
  // 출석체크·룰렛: '운영자 편성'일 때만 고를 미션이 있다 → 그때만 선택을 요구. '운영자 편성 + 추천'은 추천이 고르므로 항상 활성(고를 게 없어 버튼이 영영 꺼져 있던 문제, 2026-12-09).
  const hasFilledComp = isBarcode ? true : isMission ? (fillMode !== '운영자 직접' || !!linkedMission || !!missionTitle.trim()) : (items.some(filledRow) || Object.values(itemsByKey).some((arr) => arr.some(filledRow)));
  const genAiTitle = () => {
    const category = chipMode ? chips[chipIdx] : undefined;
    const t = aiCornerTitle(corner.cornerType, category, titleSeed).slice(0, titleMax);
    setTitleSeed((s) => s + 1);
    setCornerTitleVal(t);
    onPreviewPatch({ mainTitle: t || 'CornerTitle' });
  };
  const setItemMode = (id: string, mode: FillItem['mode']) => updateItems((xs) => xs.map((x) => (x.id === id ? { ...x, mode } : x)));
  // 퀵메뉴 추가 항목 우선순위(SB v0.41 퀵메뉴 11-2) — 미지정 행은 앞 6개=필수·나머지=후보로 시작하고, 한 번 바꾸면 모든 추가 행 값을 확정해 드래그해도 그대로 유지(2026-12-14).
  const QM_REQ_MAX = 6;
  // 같은 메뉴 중복 노출 금지(SB v0.41 퀵메뉴 8-1·11-2) — 직접 입력한 행도 검사한다(2026-12-14).
  const isDupMenu = (o: FillItem) => isChip && !!o.label.trim() && items.some((x) => x.id !== o.id && x.label.trim() === o.label.trim());
  const qmPri = (o: FillItem, i: number): '필수' | '후보' => o.priority ?? (i < QM_REQ_MAX ? '필수' : '후보');
  const setQmPriority = (id: string, priority: '필수' | '후보') => updateItems((xs) => xs.map((x, i) => (i === 0 ? x : { ...x, priority: x.id === id ? priority : qmPri(x, i - 1) })));
  const setItemIcon = (id: string, icon: string) => editItems(id, { icon });
  // 링크로 연결된(불러오기) 항목은 기본 읽기 전용 → '수정'을 눌러야 편집 가능(2026-11-10 사용자 요청). 실수로 원장/캠페인 값을 건드리지 않게.
  const [rowEdit, setRowEdit] = React.useState<Record<string, boolean>>({});
  const toggleRowEdit = (id: string) => setRowEdit((s) => ({ ...s, [id]: !s[id] }));
  const [loadForId, setLoadForId] = React.useState<string | null>(null); // 불러오기 모달 대상 항목 id
  const [iconForId, setIconForId] = React.useState<string | null>(null); // 아이콘 선택 모달 대상 항목 id(2026-11-05 사용자 요청)
  // 퀵메뉴 아이콘 — '직접' 입력 행은 아이콘을 로컬(PC)에서 등록한다(2026-12-03 사용자). '불러온'(조회) 행은 메뉴 아이콘이라 수정 불가.
  //  data: URL로 읽어 미리보기 iconBadge(isRenderableImg)가 바로 렌더하도록 한다(blob:은 isRenderableImg 통과 못 함).
  const iconFileRef = React.useRef<HTMLInputElement | null>(null);
  const iconUploadId = React.useRef<string | null>(null);
  const openIconUpload = (id: string) => { iconUploadId.current = id; iconFileRef.current?.click(); };
  const onIconFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; const id = iconUploadId.current; e.target.value = '';
    if (!f || !id) return;
    const r = new FileReader();
    r.onload = () => { setItemIcon(id, String(r.result)); onToast(`로컬 이미지 ‘${f.name}’ 등록`); };
    r.readAsDataURL(f);
  };
  // 삭제 — 데이터 있는 항목은 확인 모달, 빈 항목은 바로 삭제(2026-11-05 사용자 요청).
  const [removeTarget, setRemoveTarget] = React.useState<FillItem | null>(null);
  // 행 단위 '추천 자리'(2026-12-09 사용자: 컴포넌트 중간에 추천 버튼을 누르면 미리보기에서도 '이 항목은 추천 받는구나'가 보이게).
  //  '운영자 편성 + 추천'에서만 유효. 추천 자리 행은 운영자 콘텐츠 대신 추천이 채우고, 기존에 담았던 값은 지우지 않고 보존(토글 해제 시 복원).
  const recMode = fillMode === '운영자 고정 + 추천';
  // 추천 자리(행)로 추천 개수를 정하는 유형 — 혜택형 리스트의 운영자 편성 + 추천. 이때는 아래 '추천 개수' 입력 대신 행 수를 그대로 쓴다(2026-12-09 사용자: 위 추천 자리와 아래 개수 입력이 겹쳐 헷갈림).
  const fillFull = isBenefitFill && items.filter((o) => !!((o.label && o.label.trim()) || o.icon || (o.link && o.link.trim()) || o.sub || o.rec)).length >= FILL_MAX;
  const recRowMode = recMode && ((isBenefitType && !isMission && !isBarcode && !isCarouselLayout) || isBanner);  // 배너도 추천 자리 추가(SB v0.42, 2026-12-14)  // 추천 자리 추가는 리스트형만(SB v0.41 혜택프로그램 9-3, 2026-12-14)  // 리스트형 전부(제휴사·이벤트·미션 리스트·혜택프로그램·이용지원) — 2026-12-09 사용자: 리스트형 전부 같은 방식
  const itemHasData = (o: FillItem) => !!((o.label && o.label.trim()) || o.icon || (o.link && o.link.trim()) || o.sub || o.rec);
  const toggleRec = (id: string) => updateItems((xs) => xs.map((x) => (x.id === id ? { ...x, rec: !x.rec } : x)));
  const addRecSlot = () => {
    if (isBenefitFill && items.filter(itemHasData).length >= FILL_MAX) { onToast(`${withEunNeun(itemWord)} 최대 ${FILL_MAX}개까지 담을 수 있어요.`); return; }
    if (isBanner && items.filter(itemHasData).length >= (bannerSingle ? 1 : 10)) { onToast(`배너는 최대 ${bannerSingle ? 1 : 10}개까지 담을 수 있어요.`); return; }
    updateItems((xs) => [...xs.filter((x) => x.label || x.icon || x.link || x.sub || x.rec), { id: `rec-${Date.now()}`, label: '', mode: 'load', rec: true }]);
  };
  // 삭제 확인 기준 — 운영자가 치거나 불러온 내용이 있는 행만 확인창을 띄운다. 빈 행·빈 추천 자리는 바로 삭제,
  //  금액·버튼명만 친 행도 내용이 있는 것으로 본다(2026-12-09 사용자: 아무것도 안 넣었으면 그냥 삭제, 치거나 불러왔으면 확인).
  const rowHasContent = (o: FillItem) => !!((o.label && o.label.trim()) || o.icon || (o.link && o.link.trim()) || (o.sub && o.sub.trim()) || (o.price && o.price.trim()) || (o.tag && o.tag.trim()) || (o.btnLabel && o.btnLabel.trim()));
  const tryRemove = (o: FillItem) => (rowHasContent(o) ? setRemoveTarget(o) : removeItem(o.id));
  // 카테고리(칩) 삭제 — 그 카테고리에 담은 컴포넌트도 함께 지운다. 담긴 게 있으면 확인 모달, 없으면 바로 삭제(2026-12-09 사용자: 카테고리 Y에서 카테고리를 지우면 속한 것도 다 지워진다고 떠야).
  const chipTouchedRef = React.useRef(false);
  const [chipRemoveIdx, setChipRemoveIdx] = React.useState<number | null>(null);
  const chipKeyOf = (c: string) => `${isCategory ? 'cat' : 'chip'}:${c}`;
  const chipFilledRows = (i: number): FillItem[] => { const k = chipKeyOf(chips[i] ?? ''); return (k === chipKey ? items : (itemsByKey[k] ?? [])).filter(rowHasContent); };
  const doRemoveChip = (i: number) => {
    const k = chipKeyOf(chips[i] ?? '');
    const gone = new Set((k === chipKey ? items : (itemsByKey[k] ?? [])).map((x) => x.id));
    chipTouchedRef.current = true;
    setChips((cs) => cs.filter((_, j) => j !== i));
    // 평면 리스트(__flat__)에 같은 항목이 남아 있으면 함께 지운다 — 카테고리를 다 지웠을 때 지운 항목이 평면 리스트로 되살아나지 않게.
    setItemsByKey((m) => { const n = { ...m }; delete n[k]; if (n.__flat__) n.__flat__ = n.__flat__.filter((x) => !gone.has(x.id)); return n; });
    setDirty((d) => { const n = { ...d }; delete n[k]; return n; });
    setActiveChip((a) => (i < a ? a - 1 : a));
  };
  const tryRemoveChip = (i: number) => (chipFilledRows(i).length > 0 ? setChipRemoveIdx(i) : doRemoveChip(i));
  // 멀티 셀렉으로 담기 — 아이콘+텍스트+링크를 '한 번에' 불러온다. 첫 항목은 누른 행을 채우고, 나머지는 그 뒤 새 행으로.
  const addFromCatalog = (ps: ProductOption[]) => {
    if (ps.length === 0) return;
    updateItems((xs0) => {
      // '빈 컴포넌트 3개' 시작(리스트형)에서 하단 '불러오기'(APPEND)로 담으면 손 안 댄 빈 행을 먼저 치운다(2026-12-04 사용자). 행별 불러오기(idx>=0)는 그 슬롯만 교체하므로 그대로 둔다.
      const xs = loadForId === APPEND_LOAD ? xs0.filter((x) => x.label || x.icon || x.link || x.sub || x.rec) : xs0;
      const idx = xs.findIndex((x) => x.id === loadForId);
      const mapped: FillItem[] = ps.map((p, i) => ({
        id: i === 0 && idx >= 0 ? loadForId! : `load-${Date.now()}-${i}`,
        // 이동링크 = 배너 등 캠페인의 랜딩값을 그대로(없으면 카테고리 경로). 사이즈/브랜드는 보조 표기로(2026-11-05 사용자 요청).
        label: p.title, icon: p.imageUrl ?? null, link: p.landing ?? `/${(p.category ?? 'menu')}/${p.key}`, sub: p.size ?? p.brand ?? undefined, mode: 'load', btnLabel: p.cta, cat: p.category ?? undefined,
      }));
      const next = idx < 0 ? [...xs, ...mapped] : [...xs.slice(0, idx), ...mapped, ...xs.slice(idx + 1)];
      // 배너형 상한 — 단수형 1개·복수형 10개(2026-12-03 사용자 요청). 이용지원형(FAQ) 상한 — 4개(2026-12-04 사용자). 초과분은 담지 않는다.
      return corner.cornerType === '배너형' ? next.slice(0, bannerSingle ? 1 : 10) : isBenefitFill ? next.slice(0, FILL_MAX) : next;
    });
    setLoadForId(null);
  };
  // 혜택 프로그램 담기 — '한 카드 = 한 프로그램'(2026-12-04 사용자). 고른 프로그램에서 '체크한 혜택만' 카드에 통째로 교체한다.
  //  타이틀(상단 문구)은 가져오지 않는다(2026-12-04 사용자). 미리보기 컴포넌트는 items 변경 → 동기화 effect가 재구성.
  const loadProgram = (p: BenefitProgram, benefits: BenefitProgram['benefits']) => {
    const opts = programToOptions(p, benefits);
    const mapped: FillItem[] = opts.map((o, i) => ({
      id: `prog-${Date.now()}-${i}`,
      // 혜택프로그램 캐러셀 = 금액(price)도 혜택과 함께 불러온다(2026-12-04 사용자 요청). 캐러셀형이 아니면 금액 슬롯이 없어 그대로 무시된다.
      label: o.title, icon: o.imageUrl ?? null, link: o.landing ?? `/${o.category ?? 'program'}/${o.key}`, sub: o.brand ?? undefined, mode: 'load' as const, cat: o.category ?? undefined, price: o.price ?? undefined,
    }));
    // SB v0.41(혜택프로그램 9-4) — 하단 [혜택 추가]는 목록 끝에 덧붙이고, 행별 [조회]는 그 행만 바꾼다. 목록 전체를 갈아끼우던 버그 수정(2026-12-14).
    const xsNow = items;
    const xs = loadForId === APPEND_LOAD ? xsNow.filter(itemHasData) : xsNow;
    const idx = xs.findIndex((x) => x.id === loadForId);
    if (idx >= 0) mapped[0] = { ...mapped[0], id: loadForId! };
    const merged = progSingle ? mapped : idx < 0 ? [...xs, ...mapped] : [...xs.slice(0, idx), ...mapped, ...xs.slice(idx + 1)];
    const next = merged.slice(0, FILL_MAX);
    updateItems(() => next);
    setLoadForId(null);
    const added = mapped.length - (merged.length - next.length);
    onToast(merged.length > next.length ? `최대 ${FILL_MAX}개까지 담을 수 있어 ${Math.max(0, added)}개만 담았어요.` : `${p.title} 혜택 ${benefits.length}개를 담았어요.`);
  };
  // 카드 1장 유형(프로필·상태) = 가져온 '완성 카드'를 미리보기 컴포넌트로 만들어 코너 preview에 실제 반영(2026-11-05 사용자 요청: 가져오면 그려져야 함).
  //  값은 @me 바인딩이라 미리보기는 sample로 표시(프로필=이름·휴대폰/등급, 상태=값·배지·라벨·아이콘).
  const mkAtom = (atomType: string, content: string | null, imageUrl: string | null = null) => ({
    id: `a-${atomType}-${Math.random().toString(36).slice(2, 8)}`, name: atomType, atomType, content, imageUrl, altText: null, linkUrl: null,
  });
  const cardToComponent = (p: ProductOption) => {
    const base = { id: `c-${p.key}-${Math.random().toString(36).slice(2, 8)}`, name: p.title };
    // 배너 — 이미지+타이틀+서브(브랜드)+랜딩. 스와이프/단일 모두 BannerCard로 렌더(2026-11-05 사용자 요청: 불러오면 미리보기에 반영).
    if (isBanner) {
      return { ...base, componentType: '배너형', atoms: [
        { id: `a-img-${p.key}`, name: 'IMAGE', atomType: 'IMAGE', content: null, imageUrl: p.imageUrl ?? null, altText: p.title, linkUrl: p.landing ?? null },
        mkAtom('TEXT', p.title),
        ...(p.brand ? [mkAtom('INFO', p.brand)] : []),
      ] };
    }
    if (isProfile) {
      const info = p.key === 'pf-card-grade' ? '@me:membership.grade' : '@me:customer.phone';
      // 아바타 아톰은 넣지 않음 → ProfileCard가 기본 User 글리프로 렌더(@me 회원 사진은 런타임). 2026-11-05.
      return { ...base, componentType: '정보형', atoms: [
        mkAtom('TEXT', '@me:customer.name'),
        mkAtom('INFO', info),
        mkAtom('CTA', '나의 가입 현황'),
      ] };
    }
    // 상태 카드 — brand "값 · 보조문구"를 값(PRICE)+배지(BADGE)로 분리, 라벨은 title, 아이콘은 imageUrl.
    const [val, ...rest] = (p.brand ?? '').split('·').map((s) => s.trim());
    const badge = rest.join(' · ');
    return { ...base, componentType: '정보형', atoms: [
      mkAtom('PRICE', val || p.title),
      ...(badge ? [mkAtom('BADGE', badge)] : []),
      mkAtom('TEXT', p.title),
      mkAtom('ICON', null, p.imageUrl ?? null),
    ] };
  };
  // 프로필=카드 1장(첫 선택), 상태=여러 카드 묶음(세로로 쌓임). 가져오면 preview.components를 교체해 바로 그려지게 한다.
  const loadCardsToPreview = (ps: ProductOption[]) => {
    if (!ps.length) return;
    const comps = ps.map(cardToComponent);
    // 프로필·단일형 배너=1장만, 상태·스와이프 배너=여러 장 모두 반영.
    onPreviewPatch({ components: (isProfile || bannerSingle) ? comps.slice(0, 1) : comps });
  };
  // 미리보기 — 운영자 고정(실제 항목)은 실카드로, 나머지 CVM 보충은 '개별 카드'가 아니라 하단 점선 박스('CVM 추천 n~m칸')로 표현(2026-11-06 사용자 요청).
  //  min/max 를 넘기면 범위로, min=0 이면 CVM 박스 미표시(운영자 편성).
  const pushDataPreview = (ancs: FillItem[], cvmMinN: number, cvmMaxN: number) => {
    const fillMax = Math.max(0, cvmMaxN);
    const fillMin = Math.max(0, Math.min(cvmMinN, fillMax));
    if (isChip) {
      // 퀵메뉴(선택형) — 항상 2행(12칸) 유지. 운영자 편성(chipPlain)은 고정·추천 마커 없이 평면 2행, 운영자 편성+추천(isData)은 2번째 고정·앞자리 추천(2026-12-03 사용자: 운영자 편성도 2줄 유지·고정 숨김).
      // 초기 플레이스홀더 라벨은 'Menu'로(빈 라벨에 '고정 N' 쓰지 않음, 2026-12-03 사용자).
      // 고정·추천 마커(2번째 고정)는 '운영자 편성 + 추천' 모드에서만. isData(개인화 여부)와 무관하게 fillMode가 기준이다(퀵메뉴는 isPersonal 아니어도 mix UI, 2026-12-03 사용자).
      const mixMode = fillMode === '운영자 고정 + 추천';
      const chipPlain = !mixMode;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mk = (o: FillItem | null, i: number) => ({ id: `anc-${i}-${o?.id ?? 'e'}`, name: o?.label || 'Menu', atomType: 'TEXT', content: o?.label || 'Menu', imageUrl: o?.icon ?? null, altText: null, linkUrl: o?.link ?? null });
      // 운영자 편성+추천 — 상단 6칸은 전부 '추천(CVM)'이고 2번째(index 1)만 운영자 고정이다. 운영자가 담은 '추가 퀵메뉴'(items[1..])는
      //  상단을 비집고 들어가지 않고 하단 행(7번째, index 6)부터 순서대로 채운다(2026-12-04 사용자: 상위가 다 추천이라 1번을 채우면 7번부터 chip 데이터).
      //  → 상단=[추천, 고정, 추천, 추천, 추천, 추천], 하단=[추가1, 추가2 …]. ChipHome이 index 0·2~5=추천, 1=고정, 6+=실데이터로 그린다.
      const chipAtoms = mixMode
        ? [...Array.from({ length: 6 }, (_, i) => mk(i === 1 ? (ancs[0] ?? null) : null, i)), ...ancs.slice(1).map((o, i) => mk(o, 6 + i))]
        : ancs.map((o, i) => mk(o, i));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const comps = (pv?.components ?? []).map((c: any) => c.componentType === '선택형' ? { ...c, atoms: chipAtoms, chipRows: 2, chipPlain, chipVariant: 'home' } : c);
      onPreviewPatch({ components: comps.length ? comps : [{ id: 'sel-anchor', name: '칩옵션', componentType: '선택형', chipRows: 2, chipPlain, chipVariant: 'home', atoms: chipAtoms }], cvmFillCount: fillMax, cvmFillMin: fillMin });
      return;
    }
    // 상품형·혜택·오퍼형 등 리스트 — 코너 유형 관리와 동일한 카드 UI. 운영자 고정만 실카드, CVM 보충은 점선 박스.
    const comp = corner.cornerType === '상품형' || corner.cornerType === '콘텐츠 안내형' ? '상품형' : '혜택형';
    // 혜택 문구(title)가 비어 있으면 '아이템' 같은 임시 텍스트 대신 ''로 넘겨, 카드가 유형별 플레이스홀더('{제휴사 내용}' 등)를 쓰게 한다(2026-12-04 사용자).
    //  혜택프로그램 캐러셀 = 행별 금액(price)을 함께 넘겨 카드 금액 슬롯으로 그린다(2026-12-04 사용자 요청). 뱃지는 세팅 미정이라 미노출.
    const its = ancs.map((o) => (recMode && o.rec
      ? { title: '', brand: undefined, imageUrl: undefined, linkUrl: undefined }
      : { title: o.label || '', brand: o.sub, imageUrl: o.icon ?? undefined, linkUrl: o.link ?? undefined, ...(progCarousel ? { price: o.price || undefined } : {}) }));
    const opComps = its.length === 0 ? [] : compositionToPreviewCorner({
      base: corner.cornerType, detail: corner.layoutDetail,
      composition: [{ componentType: comp as never, count: its.length, image: true, desc: true, items: its }],
      placeholder: false, emptyImages: false,
    }).components;
    // 추천 자리 행 → 미리보기 컴포넌트에 rec 표시(BenefitPreviewCard가 '추천' 자리로 그린다). 칩 unshift 전이라 인덱스가 행 순서와 같다.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (recMode) ancs.forEach((o, i) => { if (o.rec && opComps[i]) (opComps[i] as any).rec = true; });
    // 미션형 리스트 = 행별 참여 버튼 문구를 CTA 아톰으로 실어 미리보기 우측 버튼에 반영한다(2026-12-09 사용자). 비어 있으면 카드가 '{참여 버튼}' 자리표시자를 쓴다.
    if (isMissionRow) ancs.forEach((o, i) => {
      const t = (o.btnLabel ?? '').trim();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const oc = opComps[i] as any;
      if (t && oc && !(recMode && o.rec)) oc.atoms = [...(oc.atoms ?? []), { id: `mbtn-${o.id}`, name: '참여 버튼', atomType: 'CTA', content: t, imageUrl: null, altText: null, linkUrl: null }];
    });
    // 혜택프로그램 캐러셀 = 행별 혜택 태그를 BADGE 아톰으로 실어 카드 금액 아래 태그 칩으로 그린다(2026-12-09 사용자). 비어 있으면 태그 없음.
    //  2026-12-14 드롭다운: 자동(기본)=원장 태그 중 우선순위 1개(PI-DSP-0191) / 지정=고른 태그 / 미노출=칩 없음. 선택 방식은 altText에 남겨 새로고침 후 복원.
    if (progCarousel) ancs.forEach((o, i) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const oc = opComps[i] as any;
      if (!oc || (recMode && o.rec)) return;
      const mode = o.tag === BADGE_NONE ? 'none' : (o.tag ?? '').trim() ? 'pick' : 'auto';
      const t = mode === 'none' ? null : mode === 'pick' ? o.tag!.trim() : autoBadge(ledgerTagsByTitle(o.label));
      oc.atoms = [...(oc.atoms ?? []), { id: `tag-${o.id}`, name: '혜택 태그', atomType: 'BADGE', content: t, imageUrl: null, altText: mode, linkUrl: null }];
    });
    // 카테고리형(상품형·혜택·오퍼형 가로/세로형(카테고리형)) — 상단 카테고리 칩(선택형)을 항상 유지해서 붙인다.
    //  재구성 시 칩이 사라지던 버그 수정(2026-11-09 사용자 요청: 카테고리가 미리보기에 떠야 함). 본문은 선택된 카테고리의 아이템.
    if (chipMode && chips.length) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const chipAtoms: any[] = chips.map((c, i) => ({ id: `catchip-${i}-${c}`, name: c || '{카테고리}', atomType: 'TEXT', content: c || '{카테고리}', imageUrl: null, altText: null, linkUrl: null }));
      opComps.unshift({ id: 'cat-chip', name: '탭', componentType: '선택형', selectedIndex: chipIdx, chipVariant: 'contents', atoms: chipAtoms } as never);
    }
    // 카테고리 Y인데 카테고리를 다 지웠으면(또는 아직 없음) 점선 '{카테고리}' 자리표시자 칩 하나를 둔다(2026-12-09 사용자: 다 지우면 점선 보더 + {카테고리}).
    else if (catOn && (isCategory || availOptions.includes('칩'))) {
      opComps.unshift({ id: 'cat-chip', name: '탭', componentType: '선택형', selectedIndex: 0, chipVariant: 'contents', chipEmpty: true,
        atoms: [{ id: 'catchip-ph', name: '{카테고리}', atomType: 'TEXT', content: '{카테고리}', imageUrl: null, altText: null, linkUrl: null }] } as never);
    }
    onPreviewPatch({ components: opComps, cvmFillCount: fillMax, cvmFillMin: fillMin });
  };
  // 미리보기 동기화 — 리스트/칩 유형만. 데이터 연동=아이템+CVM 보충 박스, 운영자 편성=아이템만(CVM 박스 없음).
  //  카드1장(프로필·상태)·바코드·배너는 자체 미리보기 경로라 제외. 콘텐츠 연동은 구좌만 넘김이라 건드리지 않음.
  React.useEffect(() => {
    if (isProfile || isStatus || isBarcode || isBanner) return;
    // 카테고리형 — 칩(카테고리)을 바꾸면 항상 미리보기 갱신(활성 칩 강조 + 그 카테고리 아이템). 카테고리 항목은 실제 카탈로그 값이라 왕복 손실 없음(2026-11-09 사용자 요청).
    if (chipMode && isCategory) {
      if (isData) pushDataPreview(items, cvmMin, cvmMax);
      else pushDataPreview(items, 0, 0);
      return;
    }
    // 그 외 — 운영자가 ③ 항목을 실제로 편집/불러오기 한 키만 재구성한다. 손 안 댄 코너는 기본(placeholder) 미리보기를 그대로 유지(금액·타이틀 보존).
    //  CVM 데이터 연동의 '추천 보충 박스'는 미리보기 렌더 게이트에서 항상 표시되므로, 여기서 재구성하지 않아도 박스는 나온다.
    //  단, 카테고리를 방금 지운 경우(chipTouchedRef)는 지워진 칩이 미리보기에 남지 않게 한 번 재구성한다(2026-12-09).
    const chipTouched = chipTouchedRef.current;
    chipTouchedRef.current = false;
    if (!dirty[chipKey] && !chipTouched) return;
    if (isData) pushDataPreview(items, cvmMin, cvmMax);
    else if (src === '운영자 편성' || fillForFallback || chipTouched) pushDataPreview(items, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isData, src, items, cvmMin, cvmMax, dirty, chipKey, chipIdx, fillForFallback, fillMode, chips.length, catOn]);
  // 배너형 — 손댄 경우에만 ③ 목록(추천 자리 포함)을 미리보기에 반영(2026-12-14 사용자: 배너도 추천 자리 추가). 추천 자리는 rec 컴포넌트로 → '추천 배너' 자리.
  React.useEffect(() => {
    if (!isBanner || !dirty[chipKey]) return;
    const list = items.filter((o) => o.rec || o.label || o.icon);
    const comps = list.map((o) => (o.rec && recMode
      ? { id: `rec-${o.id}`, name: '추천 배너', componentType: '배너형', atoms: [], rec: true }
      : cardToComponent({ key: o.id, title: o.label, imageUrl: o.icon ?? undefined, landing: o.link ?? undefined, brand: o.sub } as ProductOption)));
    onPreviewPatch({ components: bannerSingle ? comps.slice(0, 1) : comps });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBanner, items, dirty, chipKey, recMode]);

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-start gap-3 py-1.5 text-[13px]">
      <span className="w-[76px] shrink-0 text-[var(--ink3)]">{label}</span>
      <span className="min-w-0 flex-1 text-[var(--ink)]">{children}</span>
    </div>
  );
  const MiNoChul = (
    <div className="mt-3">
      <label className="mb-1 flex items-center gap-1 text-[12px] font-semibold text-[var(--ink3)]">미 노출 조건</label>
      <div className="relative">
        <select defaultValue="선택 없음" className="h-[38px] w-full appearance-none rounded-[var(--r-field)] border border-[var(--line3)] bg-white px-3 pr-9 text-[13px] text-[var(--ink)] focus:border-[var(--ac)] focus:outline-none">
          <option>선택 없음</option><option>비로그인 시 미노출</option><option>보유 고객 미노출</option><option>기간 외 미노출</option>
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink4)]" />
      </div>
    </div>
  );

  const sbSpec = sbCornerSpec(corner);
  const cornerTypeId = sbSpec?.id ?? cornerTypeDisplayId(corner.cornerType);

  // 운영자 편성 fill 콘텐츠(코너 카드 그룹 + 아이템 리스트) — ③(운영자 편성)과 ⑤(운영자 편성 대체)에서 공용. 전부 추천 시 ③엔 미노출하고, ④ '운영자 편성으로 대체' 선택 시 ⑤에서 풀 편집(2026-11-30 사용자 요청: 5번도 3번처럼 풀 콘텐츠).
  // 배너형 + 운영자 편성+추천 = 운영자가 데이터를 채우지 않고 추천이 자리째 채움 → ③ 컴포넌트(요소) 리스트·불러오기 없음(2026-12-03 사용자 요청: 컴포넌트 요소 지워도 됨). 셸 미리보기는 좌측 디바이스에서.
  // 퀵메뉴(업무 진입형) 행 — 고정/추가/운영자 편성 공용. SB v0.41(34034-142325) 내용 반영, UI는 우리 스타일(2026-12-03 사용자 요청).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ChipRow = (o: FillItem, no: number | null, opts: { locked?: boolean; showPriority?: boolean; h?: any; pri?: '필수' | '후보'; canReq?: boolean } = {}) => {
    const loaded = o.mode === 'load';
    const { locked, showPriority, h } = opts;
    return (
      <div className="grid grid-cols-[96px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 border-b border-[var(--line2)] px-2.5 py-2">
        {/* 1열 — 고정(잠금+배지) / 추가(번호+필수·후보 토글) / 운영자 편성(번호+그립) */}
        {locked ? (
          <span className="flex items-center gap-1 text-[var(--ink4)]"><Lock className="h-3.5 w-3.5" /><span className="rounded-[4px] bg-[#f6f3ff] px-1.5 py-0.5 text-[11px] font-bold text-[#6D28D9]">2번 고정</span></span>
        ) : (
          <span className="flex items-center gap-1">
            <span ref={h?.setRef} {...(h?.props ?? {})} className="flex cursor-grab touch-none items-center gap-0.5 text-[var(--ink4)]"><GripVertical className="h-3.5 w-3.5" /><b className="text-[12px] tabular-nums text-[var(--ink2)]">{no}</b></span>
            {showPriority && (() => {
              // 필수는 '개수' 기준 최대 6(SB v0.41 퀵메뉴 11-2) — 6개가 차면 나머지 행은 필수로 바꿀 수 없다. 위치로 판정하던 버그 수정(2026-12-14).
              const pri = opts.pri ?? '필수';
              const blocked = pri === '후보' && opts.canReq === false;
              return (
                <button type="button" disabled={blocked} title={blocked ? `필수는 최대 ${QM_REQ_MAX}개까지 지정할 수 있어요` : undefined} onClick={() => setQmPriority(o.id, pri === '필수' ? '후보' : '필수')}
                  className={cn('rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold leading-[18px] transition disabled:cursor-not-allowed disabled:opacity-50', pri === '필수' ? 'border-[#cfd2ff] bg-[var(--ac2)] text-[var(--ac)]' : 'border-[var(--line2)] bg-[var(--th)] text-[var(--ink3)] hover:text-[var(--ink2)]')}>
                  {pri}
                </button>
              );
            })()}
          </span>
        )}
        {/* 이동 경로 — 직접 | 조회 */}
        <div className="flex gap-0.5 rounded-[7px] border border-[var(--line2)] bg-[var(--th)] p-[2px] text-[10px] font-semibold">
          <button type="button" onClick={() => setItemMode(o.id, 'direct')} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', !loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>직접</button>
          <button type="button" onClick={() => setItemMode(o.id, 'load')} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>조회</button>
        </div>
        {/* 아이콘 — '직접' 행은 클릭 시 로컬(PC)에서 이미지 등록, '불러온(조회)' 행은 메뉴 아이콘이라 수정 불가(2026-12-03 사용자). */}
        {loaded ? (
          <span title="불러온 메뉴의 아이콘" className={cn('grid h-8 w-8 place-items-center justify-self-center overflow-hidden rounded-[7px]', o.icon ? 'bg-[var(--ac2)] text-[var(--ac)]' : 'border border-dashed border-[var(--line3)] bg-[var(--th)] text-[var(--ink4)]')}>
            {o.icon ? <ItemIcon src={o.icon} iconClass="h-[18px] w-[18px]" imgClass="h-5 w-5 object-contain" /> : <ImageIcon className="h-4 w-4" />}
          </span>
        ) : (
          <button type="button" onClick={() => openIconUpload(o.id)} title="클릭해 로컬에서 아이콘 이미지 등록"
            className={cn('grid h-8 w-8 place-items-center justify-self-center overflow-hidden rounded-[7px] transition', o.icon ? 'bg-[var(--ac2)] text-[var(--ac)] hover:ring-1 hover:ring-[var(--ac)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
            {o.icon ? <ItemIcon src={o.icon} iconClass="h-[18px] w-[18px]" imgClass="h-5 w-5 object-contain" /> : <ImageIcon className="h-4 w-4" />}
          </button>
        )}
        {/* 메뉴명 — 직접=편집 / 조회=비활성 */}
        <input value={o.label} disabled={loaded} onChange={(e) => setItemLabel(o.id, e.target.value)} placeholder={loaded ? '불러오기로 메뉴 선택' : '메뉴명'} title={isDupMenu(o) ? '같은 메뉴가 이미 있어요 — 중복 노출할 수 없어요' : undefined} data-dup={isDupMenu(o) ? '1' : undefined}
          className={cn('h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:outline-none', loaded ? 'cursor-not-allowed bg-[var(--th)] text-[var(--ink4)]' : 'focus:border-[var(--ac)]', isDupMenu(o) && '!border-[var(--bad)]')} />
        {/* 열기 방식 — 직접: 내부/외부 / 조회: 불러오기 */}
        <div className="flex justify-center">
          {!loaded ? <LinkTypeRadio o={o} /> : <button type="button" onClick={() => setLoadForId(o.id)} title="메뉴 관리에서 불러오기" className="flex shrink-0 items-center gap-1 rounded-[7px] border border-[var(--line3)] bg-white px-2 py-1.5 text-[11px] font-semibold text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Search className="h-3 w-3" /> 불러오기</button>}
        </div>
        {/* 경로 상세 */}
        <div className={cn('flex h-[32px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] px-2', loaded && 'bg-[var(--th)]')} title="경로 상세(이동 링크)">
          <Link2 className={cn('h-3.5 w-3.5 shrink-0', loaded ? 'text-[var(--ink5)]' : 'text-[var(--ink4)]')} />
          <input value={o.link ?? ''} disabled={loaded} onChange={(e) => setItemLink(o.id, e.target.value)} placeholder={loaded ? '불러오면 채워져요' : '/menu/...'}
            className={cn('h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none', loaded && 'cursor-not-allowed text-[var(--ink4)]')} />
        </div>
        {/* 삭제 — 고정 행은 삭제 없음 */}
        {locked ? <span /> : <button type="button" onClick={() => tryRemove(o)} className="grid h-6 w-6 place-items-center justify-self-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>}
      </div>
    );
  };
  const chipColHeader = (first: string) => (
    <div className="grid grid-cols-[96px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
      <span>{first}</span><span className="text-center">이동 경로</span><span className="text-center">아이콘</span><span>메뉴명</span><span className="text-center">열기 방식</span><span>경로 상세</span><span />
    </div>
  );
  // 퀵메뉴(업무 진입형) 전용 ③ — SB v0.41(34034-142325): 운영자 편성=단일 리스트(최대 12), 운영자 편성+추천=추천 개수 + 고정 퀵메뉴(1, 항상 2번째) + 추가 퀵메뉴(최대 11, 필수/후보). UI는 우리 스타일(2026-12-03 사용자 요청).
  const QM_MAX = 12;
  const quickMenuFillEl = (() => {
    const mix = fillMode === '운영자 고정 + 추천';
    if (!mix) {
      // 운영자 편성 — 등록 순서대로, 최대 12개
      return (
        <div>
          <SubTitle tip={`운영자가 등록한 메뉴를 등록 순서대로 노출합니다. 최대 ${QM_MAX}개까지 등록할 수 있습니다.`}>퀵메뉴 설정</SubTitle>
          <div className="border-t border-[var(--line2)]">
            {chipColHeader('우선순위')}
            <DndContext sensors={itemSensors} collisionDetection={closestCorners} onDragEnd={onItemDragEnd}>
              <SortableContext items={items.map((o) => o.id)} strategy={verticalListSortingStrategy}>
                <div>
                  {items.length === 0 && <p className="px-3 py-5 text-center text-[12px] text-[var(--ink4)]">아직 메뉴가 없어요 · ‘메뉴 추가’로 등록하세요</p>}
                  {items.map((o, idx) => <SortableFillRow key={o.id} id={o.id} noBorder>{(h) => ChipRow(o, idx + 1, { h })}</SortableFillRow>)}
                </div>
              </SortableContext>
            </DndContext>
          </div>
          <div className="mt-2 flex justify-end">
            <button type="button" disabled={items.length >= QM_MAX} title={items.length >= QM_MAX ? `최대 ${QM_MAX}개예요. 행을 지우면 추가할 수 있어요` : undefined} onClick={addItem} className="inline-flex items-center gap-1 rounded-[8px] border border-[#cfd2ff] bg-[var(--ac2)] px-4 py-2 text-[12px] font-bold text-[var(--ac)] hover:bg-[#e6e8ff] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)]"><Plus className="h-3.5 w-3.5" /> 메뉴 추가 ({items.length}/{QM_MAX})</button>
          </div>
        </div>
      );
    }
    // 운영자 편성 + 추천 — 추천 개수 + 고정(1, 2번째) + 추가(최대 11, 필수/후보)
    const fixed = items[0];
    const extras = items.slice(1);
    const EXTRA_MAX = QM_MAX - 1;
    return (
      <div className="space-y-5">
        {/* 고정 + 추가 퀵메뉴 — 하나의 박스로 묶음, 테이블 최하단 보더 포함(2026-12-03 사용자 요청). */}
        <div className="space-y-5 rounded-[12px] border border-[var(--line2)] bg-white p-4">
          {/* 고정 퀵메뉴 */}
          <div>
            <SubTitle desc="추천과 관계없이 항상 2번째 자리에 노출됩니다">고정 퀵메뉴 설정</SubTitle>
            <div className="border-t border-[var(--line2)]">
              {chipColHeader('구분')}
              {fixed ? ChipRow(fixed, null, { locked: true }) : (
                <button type="button" onClick={addItem} className="flex w-full items-center justify-center gap-1 border-b border-[var(--line2)] px-3 py-4 text-[12px] font-semibold text-[var(--ac)] hover:bg-[var(--th)]"><Plus className="h-3.5 w-3.5" /> 고정 메뉴 추가</button>
              )}
            </div>
          </div>
          {/* 추가 퀵메뉴 */}
          <div>
            <SubTitle desc={`추천이 채우고 남은 자리에 우선순위대로 · 최대 ${EXTRA_MAX}개`}>추가 퀵메뉴 설정</SubTitle>
            <div className="border-t border-[var(--line2)]">
              {chipColHeader('우선순위')}
              <DndContext sensors={itemSensors} collisionDetection={closestCorners} onDragEnd={onItemDragEnd}>
                <SortableContext items={extras.map((o) => o.id)} strategy={verticalListSortingStrategy}>
                  <div>
                    {extras.length === 0 && <p className="border-b border-[var(--line2)] px-3 py-5 text-center text-[12px] text-[var(--ink4)]">아직 추가 메뉴가 없어요 · ‘메뉴 추가’로 등록하세요</p>}
                    {(() => { const reqCnt = extras.filter((x, i) => qmPri(x, i) === '필수').length; return extras.map((o, idx) => <SortableFillRow key={o.id} id={o.id} noBorder>{(h) => ChipRow(o, idx + 1, { showPriority: true, h, pri: qmPri(o, idx), canReq: reqCnt < QM_REQ_MAX })}</SortableFillRow>); })()}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
            <p className="mt-1.5 px-0.5 text-[11px] leading-relaxed text-[var(--ink4)]">추가 항목은 <b>추천 메뉴를 받아오지 못할 경우</b> 노출됩니다.</p>
            <div className="mt-2 flex justify-end">
              <button type="button" disabled={items.length >= QM_MAX} title={items.length >= QM_MAX ? `최대 ${EXTRA_MAX}개예요. 행을 지우면 추가할 수 있어요` : undefined} onClick={addItem} className="inline-flex items-center gap-1 rounded-[8px] border border-[#cfd2ff] bg-[var(--ac2)] px-4 py-2 text-[12px] font-bold text-[var(--ac)] hover:bg-[#e6e8ff] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)]"><Plus className="h-3.5 w-3.5" /> 메뉴 추가 ({extras.length}/{EXTRA_MAX})</button>
            </div>
          </div>
        </div>
        {/* 개인화 설정 박스 — 개인화 기준 + 추천 개수(테이블 헤더). 하나의 박스로 묶음(2026-12-03 사용자 요청). */}
        <div className="space-y-5 rounded-[12px] border border-[var(--line2)] bg-white p-4">
          {/* 개인화 기준(대분류) — 복수 선택. 코너 유형(중분류)마다 다름. */}
          <SubTitle desc={`· ${persoCats.length}`}>개인화 기준</SubTitle>
          <div className="border-t border-[var(--line2)]">
            <div className="grid grid-cols-[132px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-[var(--th)] px-1 py-2.5 text-[14px] font-semibold tracking-[-0.1px] text-[var(--ink2)]">
              <span>개인화 옵션</span><span>세부 개인화 항목</span><span>구체적인 데이터 예시</span>
            </div>
            {persoOpts.map(({ category, items: pitems }) => {
              const on = persoCats.includes(category);
              return (
                <button key={category} type="button" onClick={() => togglePersoCat(category)}
                  className="group grid w-full grid-cols-[132px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-white px-1 py-3 text-left transition hover:bg-[var(--th)]">
                  <span className={cn('flex items-start gap-2 text-[14px] font-semibold leading-[20px] [word-break:keep-all]', on ? 'text-[#6D28D9]' : 'text-[var(--ink2)]')}>
                    <span className={cn('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border transition', on ? 'border-[#6D28D9] bg-[#6D28D9] text-white' : 'border-[var(--line3)] bg-white text-transparent group-hover:border-[#c9b8ec]')}>
                      {on && <Check className="h-3 w-3" />}
                    </span>
                    {category.replace(' 기반', '')}
                  </span>
                  <span className="flex flex-col gap-1 text-[14px] leading-[20px] text-[var(--ink2)] [word-break:keep-all]">
                    {pitems.map((it) => <span key={it.label}>{it.label}</span>)}
                  </span>
                  <span className="flex flex-col gap-1 text-[14px] leading-[20px] text-[var(--ink4)] [word-break:keep-all]">
                    {pitems.map((it) => <span key={it.label}>{it.ex}</span>)}
                  </span>
                </button>
              );
            })}
          </div>
          {/* 추천 개수 — '추천 개수'를 테이블 헤더로(별도 타이틀 제거, 2026-12-03 사용자 요청) */}
          <div className="border-t border-[var(--line2)]">
            <div className="border-b border-[var(--line2)] bg-[var(--th)] px-3 py-2.5 text-[14px] font-medium text-[var(--ink2)]">추천 개수</div>
            <div className="flex items-center gap-2 border-b border-[var(--line2)] bg-white px-3 py-3 text-[14px]">
              {/* 퀵메뉴 추천 개수는 1~5 고정(입력 없음) — 상단 6칸 중 2번째는 운영자 고정 메뉴라 추천은 최대 5자리(2026-12-09 사용자). */}
              <b className="font-bold tabular-nums text-[var(--ink)]">1 ~ 5</b>
              <span className="text-[13px] text-[var(--ink4)]">자리 추천 (고정) · 고객마다 개인 맞춤으로 노출</span>
            </div>
          </div>
        </div>
      </div>
    );
  })();

  // 출석체크·룰렛 미션 셀렉터 — ③ '운영자 편성'(개인화 없이 모두에게 동일한 미션 1개 고정)에서만 노출. '운영자 편성 + 추천'이면 추천이 ID를 택1하므로 지정 없음.
  const missionSelectorEl = () => {
    const unit = missionUnit;
    const rowInput = 'h-[32px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none';
    return (
      <div className="mb-4 rounded-[12px] border border-[var(--line2)] bg-white p-4">
        <FormBlock table title={`고정 ${unit}`} desc={`개인화 없이 모두에게 동일한 ${unit} 1개`}>
          <FormRow label={`${unit} 선택`} req>
            <div className="relative">
              <select value={linkedMission} onChange={(e) => linkMission(e.target.value)}
                className="h-[32px] w-full appearance-none rounded-[6px] border border-[var(--line2)] bg-white px-2 pr-8 text-[13px] text-[var(--ink)] focus:border-[var(--ac)] focus:outline-none">
                <option value="">운영 중인 {unit} 미션 선택…</option>
                {MISSION_OPTS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink4)]" />
            </div>
          </FormRow>
        </FormBlock>
        {/* 컴포넌트 — 연결 미션에서 자동 생성 후 직접 수정(좌 라벨·우 인풋, FormRow). 룰렛 카드엔 보상 행이 없어 출석체크만. 2026-12-04 사용자: 기본 테이블 구조로 통일 · '보상 콘텐츠'→'컴포넌트' 워딩. */}
        {linkedMission && !isRoulette && (
          <FormBlock table title="컴포넌트" desc="연결 미션에서 자동 생성 · 직접 수정">
            <FormRow label="아이콘">
              <ImageDropzone sm img={missionIcon || undefined} onPick={() => missionIconRef.current?.click()}
                onClear={missionIcon ? () => { setMissionIcon(''); pushMissionReward({ title: missionTitle, sub: missionSub, btn: missionBtn, icon: '' }); } : undefined} />
              <input ref={missionIconRef} type="file" accept="image/*" onChange={onMissionIconFile} className="hidden" />
            </FormRow>
            <FormRow label={rowPhName(rewardPh.big)}>
              <input value={missionTitle} onChange={(e) => { setMissionTitle(e.target.value); pushMissionReward({ title: e.target.value, sub: missionSub, btn: missionBtn, icon: missionIcon }); }} placeholder="예: 룰렛 응모권 1장" className={rowInput} />
            </FormRow>
            <FormRow label={rowPhName(rewardPh.small)}>
              <input value={missionSub} onChange={(e) => { setMissionSub(e.target.value); pushMissionReward({ title: missionTitle, sub: e.target.value, btn: missionBtn, icon: missionIcon }); }} placeholder="예: 7일 연속 출석 시" className={rowInput} />
            </FormRow>
            {/* 버튼 — 버튼명(텍스트)과 링크(미션형 불러오기)를 한 행에서 함께 설정(2026-12-04 사용자 요청: '버튼명' → '버튼', 버튼명·링크 모두 연결). */}
            <FormRow label="참여 버튼">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <input value={missionBtn} onChange={(e) => { setMissionBtn(e.target.value); pushMissionReward({ title: missionTitle, sub: missionSub, btn: e.target.value, icon: missionIcon }); }} placeholder="버튼명 (예: 출석하기)" className={rowInput + ' flex-1'} />
                  {/* 링크 불러오기 — '미션 불러오기' 모달(ProductLoadModal mission)로 미션 리스트를 띄워 택1, CTA linkUrl로 연결(2026-12-04 사용자 요청). */}
                  <button type="button" onClick={() => setMissionLinkOpen(true)} title="미션 불러오기"
                    className="flex h-[32px] shrink-0 items-center gap-1 rounded-[6px] border border-[var(--line3)] bg-white px-2 text-[11px] font-semibold text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]">
                    <Search className="h-3 w-3" /> 링크 불러오기
                  </button>
                </div>
                {missionBtnLink && (
                  <div className="flex items-center gap-1.5 rounded-[6px] bg-[var(--th)] px-2 py-1.5">
                    <Link2 className="h-3 w-3 shrink-0 text-[var(--ink4)]" />
                    <span className="flex-1 truncate text-[12px] text-[var(--ink3)]">{missionBtnLink}</span>
                    <button type="button" onClick={() => { setMissionBtnLink(''); pushMissionReward({ title: missionTitle, sub: missionSub, btn: missionBtn, icon: missionIcon, link: '' }); }}
                      className="shrink-0 text-[11px] font-medium text-[var(--ink4)] hover:text-[var(--ac)]">연결 해제</button>
                  </div>
                )}
              </div>
            </FormRow>
          </FormBlock>
        )}
        {/* 미션 불러오기 모달 — 미션형 리스트형과 동일한 평면 미션 목록(유형 칩 + CTA). 택1 → 버튼 링크(+비어있으면 버튼명)로 연결(2026-12-04 사용자 요청). */}
        {missionLinkOpen && (
          <ProductLoadModal catalog={catalog} cornerType={corner.cornerType} mission single onClose={() => setMissionLinkOpen(false)}
            onAdd={(ps) => {
              const p = ps[0];
              if (p) {
                const link = `/promotion/mission/${encodeURIComponent(p.title)}`;
                const btn = missionBtn || p.cta || '참여하기';
                setMissionBtnLink(link); setMissionBtn(btn);
                pushMissionReward({ title: missionTitle, sub: missionSub, btn, icon: missionIcon, link });
                onToast(`‘${p.title}’ 링크 연결`);
              }
              setMissionLinkOpen(false);
            }} />
        )}
      </div>
    );
  };

  // 바코드 '택1' 선택 → 좌측 미리보기 바코드 카드 라벨에 반영(BarcodeCard는 components[0]의 TEXT atom을 라벨로 씀). 2026-12-04 사용자: 운영자 편성이면 세 바코드 중 하나로 노출.
  const linkBarcode = (name: string) => {
    setLinkedBarcode(name);
    onPreviewPatch({ components: name ? [{
      id: 'barcode-sel', name, componentType: '정보형',
      atoms: [
        { id: 'bc-tt', name: '바코드명', atomType: 'TEXT', content: name, imageUrl: null, altText: null, linkUrl: null },
        { id: 'bc-no', name: '번호', atomType: 'INFO', content: null, imageUrl: null, altText: null, linkUrl: null },
        { id: 'bc-bar', name: '바코드', atomType: 'BARCODE', content: String(barcodeRefresh), imageUrl: null, altText: null, linkUrl: null },
      ],
    }] : [] });
  };
  // 바코드형 운영자 편성 — 세 바코드(통합·매직·쿠폰) 중 하나를 골라 모두에게 동일 노출(미션 '고정 미션'과 동형). 운영자 편성+추천은 아래 read-only 안내로 분기.
  const barcodeSelectorEl = () => (
    <div className="rounded-[12px] border border-[var(--line2)] bg-white p-4">
      <FormBlock table title="고정 바코드" desc="개인화 없이 모두에게 동일한 바코드 1개">
        <FormRow label="바코드 선택" req>
          <div className="relative">
            <select value={linkedBarcode} onChange={(e) => linkBarcode(e.target.value)}
              className="h-[32px] w-full appearance-none rounded-[6px] border border-[var(--line2)] bg-white px-2 pr-8 text-[13px] text-[var(--ink)] focus:border-[var(--ac)] focus:outline-none">
              <option value="">노출할 바코드 선택…</option>
              {BARCODE_OPTS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink4)]" />
          </div>
        </FormRow>
      </FormBlock>
      <div className="mt-2 flex items-start gap-2 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] px-3 py-2.5">
        <Barcode className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ac)]" />
        <p className="min-w-0 text-[12px] leading-relaxed text-[var(--ink4)]">바코드 번호는 회원 인증 기반 <b className="text-[var(--ink2)]">런타임 발급</b>이에요. 운영자는 어떤 바코드를 노출할지만 고릅니다.</p>
      </div>
    </div>
  );

  // ── ⑤ 운영자 편성 대체 세트 — ③과 '따로' 관리한다(SB v0.41 14·15). ⑤가 ③의 items를 그대로 공유해 대체용 데이터를 따로 둘 수 없던 문제 수정(2026-12-14).
  //  저장 = preview.fallbackSet. 폴백 미리보기(운영자 편성으로 대체)에서만 이 값으로 그린다. '코너 콘텐츠 설정 불러오기'는 위 값을 복사(복사 후 수정 가능, 해제해도 값 유지).
  type FbSet = { topMedia?: TopMedia | null; bigBanner?: boolean; bannerImageUrl?: string | null; mainTitle?: string | null; information?: boolean; informationText?: string | null; moreButtonUse?: boolean; moreButtonLabel?: string | null; items?: FillItem[]; components?: unknown[]; copied?: boolean };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fbSet: FbSet = (((corner.preview as any)?.fallbackSet) ?? {}) as FbSet;
  const fbItems: FillItem[] = fbSet.items ?? [];
  const fbMax = isBanner ? (bannerSingle ? 1 : 10) : FILL_MAX;
  const fbHasItems = !isMission;            // 출석체크·룰렛은 코너 카드만(SB 13-1·12-1)
  const fbHasCard = !isBanner;              // 배너형은 배너 목록만(SB 11-1)
  const [fbLoadOpen, setFbLoadOpen] = React.useState(false);
  const fbImgRef = React.useRef<HTMLInputElement | null>(null);
  const fbCompsOf = (its: FillItem[]) => {
    if (!its.length) return [];
    if (isBanner) return its.map((o) => cardToComponent({ key: o.id, title: o.label, imageUrl: o.icon ?? undefined, landing: o.link, brand: o.sub } as ProductOption));
    return compositionToPreviewCorner({
      base: corner.cornerType, detail: corner.layoutDetail,
      composition: [{ componentType: '혜택형' as never, count: its.length, image: true, desc: true, items: its.map((o) => ({ title: o.label || '', brand: o.sub, imageUrl: o.icon ?? undefined, linkUrl: o.link ?? undefined, ...(progCarousel ? { price: o.price || undefined } : {}) })) }],
      placeholder: false, emptyImages: false,
    }).components;
  };
  const patchFb = (p: Partial<FbSet>) => {
    const next: FbSet = { ...fbSet, ...p };
    if (p.items) next.components = fbCompsOf(p.items);
    onPreviewPatch({ fallbackSet: next });
  };
  const copyFromMain = (on: boolean) => {
    if (!on) { patchFb({ copied: false }); return; }
    // 구좌 전체 추천이면 ③에 운영자 콘텐츠가 없으므로 '운영자 편성' 보관분에서 가져온다.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const srcComps = (fillMode === '전부 추천' ? (corner.preview as any)?.modeStash?.['운영자 직접']?.components : corner.preview?.components) ?? [];
    const its = previewItems(srcComps).filter((o) => !o.rec).slice(0, fbMax).map((o, i) => ({ ...o, id: `fb-${Date.now()}-${i}` }));
    patchFb({
      copied: true, items: its,
      ...(fbHasCard ? { mainTitle: cornerTitleVal || null, bigBanner: !!optOn['배너'], bannerImageUrl: bannerImg || null, topMedia: corner.preview?.topMedia ?? null, information: infoOn, informationText: infoText || null, moreButtonUse: !!optOn['CTA'] || isRoulette, moreButtonLabel: ctaLabelVal || null } : {}),
    });
    onToast('코너 콘텐츠 설정 값을 복사했어요.');
  };
  const fbTitleMax = titleMax;
  const fbInput = 'h-[32px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none';
  const fallbackSetEl = (
    <div className="space-y-4">
      <label className="flex cursor-pointer items-start gap-2 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] px-3 py-2.5 text-[13px]">
        <input type="checkbox" checked={!!fbSet.copied} onChange={(e) => copyFromMain(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--ac)]" />
        <span><b className="text-[var(--ink)]">코너 콘텐츠 설정 불러오기</b><span className="block text-[12px] text-[var(--ink4)]">위 코너 콘텐츠 설정 값을 복사합니다. 복사한 뒤 수정할 수 있고, 체크를 풀어도 값은 남아요.</span></span>
      </label>
      {fbHasCard && (
        <FormBlock table title="코너 카드">
          <FormRow label="코너 대표 이미지" req>
            <RadioRow options={['Y', 'N'] as const} value={fbSet.bigBanner ? 'Y' : 'N'} onChange={(v) => patchFb({ bigBanner: v === 'Y' })} />
          </FormRow>
          {fbSet.bigBanner && (
            <TopMediaRows media={fbSet.topMedia} onChange={(topMedia) => patchFb({ topMedia })} onToast={onToast}>
            <FormRow label="이미지" req>
              <ImageDropzone img={fbSet.bannerImageUrl ?? undefined} onPick={() => fbImgRef.current?.click()} onClear={fbSet.bannerImageUrl ? () => patchFb({ bannerImageUrl: null }) : undefined} />
              <input ref={fbImgRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0]; if (!f) return;
                const r = new FileReader(); r.onload = () => patchFb({ bannerImageUrl: String(r.result ?? '') }); r.readAsDataURL(f); e.target.value = '';
              }} />
            </FormRow>
            </TopMediaRows>
          )}
          <FormRow label="코너 타이틀" req>
            <input value={fbSet.mainTitle ?? ''} maxLength={fbTitleMax} onChange={(e) => patchFb({ mainTitle: e.target.value || null })} placeholder="코너 타이틀을 입력하세요" className={fbInput} />
            <p className="mt-1 text-right text-[11px] tabular-nums text-[var(--ink4)]">{(fbSet.mainTitle ?? '').length}/{fbTitleMax}</p>
          </FormRow>
          {specHasInfo && !isMission && (
            <FormRow label="추가 인포메이션">
              <RadioRow options={['Y', 'N'] as const} value={fbSet.information ? 'Y' : 'N'} onChange={(v) => patchFb({ information: v === 'Y' })} />
              {fbSet.information && <input value={fbSet.informationText ?? ''} maxLength={30} onChange={(e) => patchFb({ informationText: e.target.value || null })} placeholder="노출 문구를 입력하세요(30자 이하)" className={cn(fbInput, 'mt-2')} />}
            </FormRow>
          )}
          <FormRow label="액션 버튼" req={isRoulette}>
            {!isRoulette && <RadioRow options={['Y', 'N'] as const} value={fbSet.moreButtonUse ? 'Y' : 'N'} onChange={(v) => patchFb({ moreButtonUse: v === 'Y' })} />}
            {(fbSet.moreButtonUse || isRoulette) && <input value={fbSet.moreButtonLabel ?? ''} maxLength={10} onChange={(e) => patchFb({ moreButtonUse: true, moreButtonLabel: e.target.value || null })} placeholder="버튼명(10자 이하)" className={cn(fbInput, !isRoulette && 'mt-2')} />}
          </FormRow>
        </FormBlock>
      )}
      {fbHasItems && (
        <div>
          <SubTitle desc={`최대 ${fbMax}개`}>{isBanner ? '배너' : '컴포넌트'} ({fbItems.length}/{fbMax})</SubTitle>
          <div className="mt-2 border-t border-[var(--line2)]">
            {fbItems.length === 0 && <p className="border-b border-[var(--line2)] px-3 py-5 text-center text-[12px] text-[var(--ink4)]">아직 담은 항목이 없어요 · ‘{itemWord} 추가’로 담으세요</p>}
            {fbItems.map((o, i) => (
              <div key={o.id} className="grid grid-cols-[28px_40px_minmax(0,1fr)_minmax(0,0.8fr)_24px] items-center gap-2 border-b border-[var(--line2)] px-2.5 py-2 text-[12px]">
                <b className="tabular-nums text-[var(--ink3)]">{i + 1}</b>
                <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-[6px] bg-[var(--th)]">{o.icon ? <ItemIcon src={o.icon} iconClass="h-4 w-4" imgClass="h-8 w-8 object-cover" /> : <ImageIcon className="h-4 w-4 text-[var(--ink4)]" />}</span>
                <span className="truncate text-[var(--ink)]">{o.label}</span>
                <span className="truncate text-[var(--ink4)]">{o.sub ?? ''}</span>
                <button type="button" onClick={() => patchFb({ items: fbItems.filter((x) => x.id !== o.id) })} className="grid h-6 w-6 place-items-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
          <button type="button" disabled={fbItems.length >= fbMax} onClick={() => setFbLoadOpen(true)}
            className="mt-2 inline-flex h-[32px] items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[12px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)] disabled:cursor-not-allowed disabled:opacity-50">
            {itemWord} 추가
          </button>
          {fbLoadOpen && isProgram && (
            // 혜택프로그램형은 ③과 같은 프로그램 모달로 담는다(덧붙임, 최대 개수까지).
            <ProgramLoadModal current={null} onClose={() => setFbLoadOpen(false)} onPick={(pg, bs) => {
              const add: FillItem[] = programToOptions(pg, bs).map((o, i) => ({ id: `fb-${Date.now()}-${i}`, label: o.title, icon: o.imageUrl ?? null, link: o.landing ?? undefined, sub: o.brand ?? undefined, mode: 'load' as const, cat: o.category ?? undefined, price: o.price ?? undefined }));
              const next = [...fbItems, ...add];
              patchFb({ items: next.slice(0, fbMax) }); setFbLoadOpen(false);
              onToast(next.length > fbMax ? `최대 ${fbMax}개까지 담을 수 있어 일부만 담았어요.` : `${add.length}개 담음`);
            }} />
          )}
          {fbLoadOpen && !isProgram && (
            <ProductLoadModal catalog={catalog} cornerType={corner.cornerType} single={isBanner && bannerSingle} promo={benefitMidKey === '이벤트형'} mission={benefitMidKey === '미션형'}
              maxPick={Math.max(0, fbMax - fbItems.length)} onLimit={() => onToast(`${withEunNeun(itemWord)} 최대 ${fbMax}개까지 담을 수 있어요.`)} onClose={() => setFbLoadOpen(false)}
              existing={fbItems.map((x) => ({ label: x.label, sub: x.sub }))}
              onAdd={(ps) => {
                const add: FillItem[] = ps.map((p, i) => ({ id: `fb-${Date.now()}-${i}`, label: p.title, icon: p.imageUrl ?? null, link: p.landing ?? undefined, sub: p.size ?? p.brand ?? undefined, mode: 'load' as const, price: p.price ?? undefined }));
                patchFb({ items: [...fbItems, ...add].slice(0, fbMax) }); setFbLoadOpen(false); onToast(`${ps.length}개 담음`);
              }} />
          )}
        </div>
      )}
    </div>
  );
  const fillContentEl = (<>
          {fillForFallback && (
            <div className="mb-3 flex items-start gap-1.5 rounded-[8px] bg-[#fff8ef] px-3 py-2 text-[12px] leading-relaxed text-[#b67a12]">
              <span className="mt-0.5">⚠</span><span>이 코너는 <b>구좌 전체 추천</b>이라 평소엔 추천 완성본이 노출됩니다. <b>추천이 비면</b> 아래에 등록한 운영자 편성 항목이 대신 노출돼요(폴백 미리보기에서 확인).</span>
            </div>
          )}
          {/* 카테고리 삭제 확인 — 담긴 컴포넌트가 있는 카테고리만(2026-12-09 사용자). */}
          {chipRemoveIdx !== null && chips[chipRemoveIdx] !== undefined && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={() => setChipRemoveIdx(null)}>
              <div className="w-full max-w-xs rounded-[16px] bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <p className="text-[15px] font-bold text-[var(--ink)]">카테고리를 삭제할까요?</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink3)]"><b className="text-[var(--ink)]">{chips[chipRemoveIdx]}</b> 카테고리에 담은 컴포넌트 <b className="text-[var(--ink)]">{chipFilledRows(chipRemoveIdx).length}개</b>도 함께 삭제됩니다.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" onClick={() => setChipRemoveIdx(null)} className="rounded-[8px] border border-[var(--line2)] bg-white px-4 py-2 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">취소</button>
                  <button type="button" onClick={() => { doRemoveChip(chipRemoveIdx); setChipRemoveIdx(null); onToast('카테고리를 삭제했습니다.'); }} className="rounded-[8px] bg-[var(--bad)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90">삭제</button>
                </div>
              </div>
            </div>
          )}
          {/* 칩 불러오기 모달 — 탭(코너 속성)에서 눌러도 뜨도록 탭 바깥(최상단)에 렌더(2026-11-05 사용자 요청). */}
          {/* 이용지원형(FAQ)만 프로토타입 'FAQ 조회' 모달(트리+검색+소제목+전체선택+중복방지)로, 그 외는 공용 2단 모달(2026-12-04 사용자: 이용지원형 모달 불러오는건 그대로 가져와줘). */}
          {chipLoadOpen && isSupport && (() => {
            const addItems = (picks: { category: string; items: ProductOption[] }[], toastKind: string) => {
              const addedCats = picks.map((p) => p.category).filter((c) => !chips.includes(c));
              const nextChips = [...chips, ...addedCats];
              setChips(nextChips);
              setItemsByKey((m) => {
                const next = { ...m };
                for (const p of picks) {
                  const key = `${isCategory ? 'cat' : 'chip'}:${p.category}`;
                  const base = next[key] ?? [];
                  next[key] = [...base, ...p.items.map((it, i) => ({ id: `cat-${p.category}-${base.length + i}-${it.key}`, label: it.title || it.brand || '', icon: it.imageUrl ?? null, link: it.landing ?? undefined, sub: it.brand ?? undefined, mode: 'load' as const }))];
                }
                return next;
              });
              setDirty((d) => { const n = { ...d }; for (const p of picks) n[`${isCategory ? 'cat' : 'chip'}:${p.category}`] = true; return n; });
              const firstCat = picks[0]?.category;
              if (firstCat) setActiveChip(Math.max(0, nextChips.indexOf(firstCat)));
              setChipLoadOpen(false);
              const itemN = picks.reduce((s, p) => s + p.items.length, 0);
              onToast(toastKind.replace('{n}', String(itemN)));
            };
            const existingTitles = new Set(Object.values(itemsByKey).flat().map((o) => o.label).filter((s): s is string => !!s));
            // 카테고리당 최대 4(SB v0.41 이용지원 11-2) — 상한이 없어 몇 개든 담기던 버그(2026-12-14).
            const existingPerCat = Object.fromEntries(chips.map((c) => [c, (itemsByKey[`${isCategory ? 'cat' : 'chip'}:${c}`] ?? []).filter(itemHasData).length]));
            return <FaqLoadModal catalog={catalog} existingTitles={existingTitles} subWord={supportSubLabel} maxPerCat={FILL_MAX} existingPerCat={existingPerCat}
              onLimit={() => onToast(`카테고리마다 FAQ는 최대 ${FILL_MAX}개까지 담을 수 있어요.`)} onClose={() => setChipLoadOpen(false)}
              onAdd={(picks) => addItems(picks, 'FAQ {n}건을 담았어요.')} />;
          })()}
          {chipLoadOpen && !isSupport && (
            <ChipLoadModal catalog={catalog} current={chips} titlePrimary={false} onClose={() => setChipLoadOpen(false)}
              onAdd={(picks) => {
                // 카테고리(칩) 추가 + 카테고리별 컴포넌트 리스트(itemsByKey)를 한 번에 세팅(2026-11-06).
                setChips((prev) => [...prev, ...picks.map((p) => p.category).filter((c) => !prev.includes(c))]);
                setItemsByKey((m) => {
                  const next = { ...m };
                  for (const p of picks) {
                    const key = `${isCategory ? 'cat' : 'chip'}:${p.category}`;
                    next[key] = p.items.map((it, i) => ({ id: `cat-${p.category}-${i}-${it.key}`, label: it.title || it.brand || '', icon: it.imageUrl ?? null, link: it.landing ?? undefined, sub: it.brand ?? undefined, mode: 'load' as const }));
                  }
                  return next;
                });
                setDirty((d) => { const n = { ...d }; for (const p of picks) n[`${isCategory ? 'cat' : 'chip'}:${p.category}`] = true; return n; });
                setChipLoadOpen(false);
                const itemN = picks.reduce((s, p) => s + p.items.length, 0);
                onToast(`카테고리 ${picks.length}개 · 컴포넌트 ${itemN}개 담음`);
              }} />
          )}
          {/* ── 코너 속성 / 아이템 탭 — 등록을 나눠서(2026-11-05 사용자 요청). 코너 속성이 없으면(배너형 등) 아이템만 노출. 카드 1장 유형(프로필·상태)은 탭 없음.
               컴포넌트가 0이면(출석체크·룰렛 등 연결할 미션으로만 구성 → 컴포넌트 탭이 빈 경우) 세그먼티드 컨트롤을 숨기고 코너 카드만 노출(2026-12-03 사용자 요청). ── */}
          {/* 출석체크·룰렛(미션)도 코너 카드/컴포넌트 탭으로 분리 — '모두에게 보여줄 미션' 선택·추천 선택을 컴포넌트 탭으로(2026-12-04 사용자 요청). */}
          {/* 바코드형도 코너 카드/컴포넌트 탭으로 분리(2026-12-04 사용자 요청). 바코드는 availOptions·hasCornerTitle이 없어 isBarcode로 탭을 띄운다. */}
          {((hasCornerTitle || hasButtonText || availOptions.length > 0) || isBarcode) && !cardOnly && (
            <div className="mb-3 mt-1 flex gap-1.5 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] p-1 text-[12px] font-semibold">
              <button type="button" onClick={() => setFillTab('코너')} className={cn('flex-1 rounded-[6px] border px-3 py-1.5 text-center transition', fillTab === '코너' ? 'border-[var(--line3)] bg-white text-[var(--ac)] shadow-sm' : 'border-transparent text-[var(--ink3)] hover:text-[var(--ink2)]')}>코너 카드</button>
              <button type="button" onClick={() => setFillTab('아이템')} className={cn('flex-1 rounded-[6px] border px-3 py-1.5 text-center transition', fillTab === '아이템' ? 'border-[var(--line3)] bg-white text-[var(--ac)] shadow-sm' : 'border-transparent text-[var(--ink3)] hover:text-[var(--ink2)]')}>컴포넌트{!isMission && !isBarcode && <span className="font-normal opacity-70"> · {items.length}</span>}</button>
            </div>
          )}
          {/* ── 코너 카드 — SB(BO-AIM-DSP-PG557) 폼블록: 배너 설정 · 코너 타이틀 · 버튼 설정 · 카테고리. 2026-11-12 사용자 요청(작업자 SB 정렬). 카드 1장 유형(상태 안내형)은 타이틀 없이 '카드 가져오기'만(2026-11-12 사용자 요청). ── */}
          {(hasCornerTitle || hasButtonText || availOptions.length > 0) && fillTab === '코너' && !cardOnly && (
            <div className="mb-1">
              {/* 상단 이미지 → 추천 맥락 헤더 → 코너 타이틀 순(CN-DSP-0001 정의: 이미지가 맨 위, 2026-11-25 사용자 요청). */}
              {/* 배너 설정 — 배너 옵션이 있는 유형만 */}
              {availOptions.includes('배너') && (
                // 상단 이미지 On/Off — 2026-11-25 사용자 요청으로 잠금 해제(빌더에서 켜고 끄기) + '배너' 워딩 제거.
                <FormBlock table title="코너 대표 이미지">
                  <FormRow label="사용 여부" req>
                    <RadioRow options={['Y', 'N'] as const} value={optOn['배너'] ? 'Y' : 'N'} onChange={(v) => { const no = { ...optOn, ['배너']: v === 'Y' }; setOptOn(no); onOptionsChange(no, ctaLabelVal); }} />
                  </FormRow>
                  {optOn['배너'] && (
                    /* 이미지 — 점선 드롭존 + 가운데 '+'(클릭=로컬에서 불러오기) · 대체텍스트 · 권장 규격/형식(SB Figma 30027-55149, 2026-11-30 사용자 요청). */
                    <TopMediaRows media={corner.preview?.topMedia} onChange={(topMedia) => onPreviewPatch({ topMedia })} onToast={onToast}>
                    <FormRow label="이미지" en="ImageSrc" req>
                      <div className="flex flex-col gap-2">
                        <ImageDropzone img={bannerImg} onPick={() => bannerFileRef.current?.click()} onClear={bannerImg ? () => { setBannerImg(''); setBannerFileName(''); onPreviewPatch({ bannerImageUrl: null }); } : undefined} />
                        <input ref={bannerFileRef} type="file" accept="image/*" onChange={onBannerFile} className="hidden" />
                        <input value={bannerAlt} onChange={(e) => setBannerAlt(e.target.value)} placeholder="대체 텍스트를 입력하세요" className="h-[38px] w-full max-w-[340px] rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                        <div className="text-[12px] leading-[18px] text-[var(--ink4)]">
                          <p>권장 규격 : TBD</p>
                          <p>권장 형식 : TBD</p>
                        </div>
                      </div>
                    </FormRow>
                    </TopMediaRows>
                  )}
                </FormBlock>
              )}
              {/* 추천 맥락 헤더 — '운영자 편성 + 추천'에서만 Y/N 노출, 디폴트 Y([룰] 2026-12-03). 운영자 편성·퀵메뉴·구좌 전체 추천(빈 구좌)·배너형·출석체크/룰렛에는 없음(배너형 2026-12-03·출석체크/룰렛 2026-12-04 사용자 요청: 추천형이어도 미사용). */}
              {fillMode === '운영자 고정 + 추천' && !isQuickMenu && !isBanner && !isMission && (
                <FormBlock table title="추천 맥락 헤더" desc="개인화 추천 근거 밴드 · API 활동 기록일">
                  <FormRow label="사용 여부" req>
                    <RadioRow options={['Y', 'N'] as const} value={ctxHeaderOn ? 'Y' : 'N'} onChange={(v) => { const on = v === 'Y'; setCtxHeaderOn(on); onPreviewPatch({ contextHeader: on, contextHeaderText: null }); }} />
                  </FormRow>
                </FormBlock>
              )}
              {/* 코너 타이틀 */}
              {hasCornerTitle && (
                <FormBlock table title="코너 타이틀">
                  <FormRow label="코너 타이틀" en="CornerTitle">
                    {/* 코너 유형에 맞는 영역 제목 초안 생성(눌러서 다른 후보). 운영자 초안 — CVM 값 아님. */}
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={genAiTitle} disabled={!hasFilledComp} title={hasFilledComp ? '코너 유형에 맞는 영역 제목을 하나 생성해요 (초안 · 눌러서 다른 후보)' : aiTitleHint}
                        className="flex h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)]"><Sparkles className="h-3 w-3" /> AI 추천</button>
                      {/* 글자수 — 최대 36자(줄바꿈 포함 25자 권장, 2줄 이하). 36자 초과 시 경고 토스트(2026-11-25 SB 정의). */}
                      <input value={cornerTitleVal} maxLength={titleMax} onChange={(e) => {
                          const v = e.target.value.slice(0, titleMax);
                          setCornerTitleVal(v); onPreviewPatch({ mainTitle: v || 'CornerTitle' });
                        }} placeholder="코너 타이틀을 입력해 주세요" className={cn('h-[32px] min-w-0 flex-1 rounded-[6px] border bg-white px-2 text-[13px] focus:outline-none', !cornerTitleVal.trim() ? 'border-[var(--bad)] focus:border-[var(--bad)]' : 'border-[var(--line2)] focus:border-[var(--ac)]')} />
                      <span className={cn('shrink-0 text-[11px] tabular-nums', cornerTitleVal.length > titleRec ? 'font-bold text-[#b67a12]' : 'text-[var(--ink4)]')}>{cornerTitleVal.length}/{titleMax}</span>
                    </div>
                    {!cornerTitleVal.trim() && <p className="mt-1 text-[11px] text-[var(--bad)]">코너 타이틀을 입력하세요.</p>}
                    {cornerTitleVal.length > titleRec && <p className="mt-1 text-[11px] text-[#b67a12]">권장 {titleRec}자를 넘었어요. 화면에서 2줄을 넘으면 말줄임될 수 있어요.</p>}
                    {/* AI 추천이 꺼져 있을 때만 켜는 조건을 안내(플레이스홀더에 넣으면 잘리고 입력 시 사라짐, 2026-12-09 사용자). */}
                    {!hasFilledComp && <p className="mt-1 text-[11px] leading-[16px] text-[var(--ink4)]">{aiTitleHint}</p>}
                  </FormRow>
                </FormBlock>
              )}
              {/* 랜딩 링크 버튼 설정 — SB v0.41(PG558, 12-06) 코너 카드에 없음 → 제거(2026-12-14). */}
              {/* 추가 인포메이션 — CN-DSP-0001. 운영 정보성 영역(ⓘ). 구좌 전체 추천 제외 + 유형에 추가 인포메이션이 있는 코너만(출석체크형 등 없는 유형은 숨김, 2026-12-01). */}
              {fillMode === '운영자 직접' && specHasInfo && (  /* 추가 인포메이션은 운영자 편성일 때만(SB v0.41 12 기타, 2026-12-14) */
                <FormBlock table title="추가 인포메이션" desc="운영 정보성 영역 · 코너 하단 ⓘ 안내">
                  <FormRow label="사용 여부" req>
                    <RadioRow options={['Y', 'N'] as const} value={infoOn ? 'Y' : 'N'} onChange={(v) => { const on = v === 'Y'; setInfoOn(on); onPreviewPatch({ information: on, informationText: infoText || null }); }} />
                  </FormRow>
                  {infoOn && (
                    <FormRow label="노출 문구" en="Information" req>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => { const v = '혜택은 조건에 따라 달라질 수 있어요'; setInfoText(v); onPreviewPatch({ information: true, informationText: v }); onToast('노출 문구 초안을 생성했어요'); }} className="flex h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Sparkles className="h-3 w-3" /> AI 추천</button>
                        <input value={infoText} maxLength={30} onChange={(e) => { setInfoText(e.target.value); onPreviewPatch({ information: true, informationText: e.target.value || null }); }} placeholder="노출 문구를 입력하세요" className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                      </div>
                    </FormRow>
                  )}
                </FormBlock>
              )}
              {/* 하단 CTA 버튼 설정 — 코너 하단 더보기/CTA 버튼. 사용 여부(Y/N) + 문구·이동 경로·경로 상세·열기 방식(SB PG557, 2026-11-17 사용자 요청). 추가 인포 '아래'. */}
              {availOptions.includes('CTA') && (
                <FormBlock table title="액션 버튼 설정">
                  {/* 룰렛은 액션 버튼 필수 — 사용 여부 없이 항상 노출(SB v0.41 룰렛 8-4, 2026-12-14). */}
                  {!isRoulette && <FormRow label="사용 여부" req>
                    <RadioRow options={['Y', 'N'] as const} value={optOn['CTA'] ? 'Y' : 'N'} onChange={(v) => { const no = { ...optOn, ['CTA']: v === 'Y' }; setOptOn(no); onOptionsChange(no, ctaLabelVal); }} />
                  </FormRow>}
                  {optOn['CTA'] && (<>
                    <FormRow label="버튼 텍스트" en="ButtonText" req>
                      <input value={ctaLabelVal} maxLength={10} onChange={(e) => { setCtaLabelVal(e.target.value); onPreviewPatch({ moreButtonUse: true, moreButtonLabel: e.target.value || 'CTA' }); }} placeholder="예: 자세히 보기(10자 이하)" className="h-[32px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                    </FormRow>
                    <FormRow label="이동 경로" req>
                      <RadioRow options={['페이지', '상품', '프로모션', '직접 입력'] as const} value={btnRoute} onChange={(r) => pickBtnRoute(r)} />
                    </FormRow>
                    <FormRow label="경로 상세" req>
                      <div className="relative flex items-center gap-1.5">
                        {btnRoute !== '직접 입력' && <button type="button" onClick={() => setBtnPickOpen((v) => !v)} className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[12px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Search className="h-3.5 w-3.5" /> 불러오기</button>}
                        {btnRoute !== '직접 입력' ? (
                          <span className={cn('flex h-[32px] min-w-0 flex-1 items-center gap-1 rounded-[6px] border px-2 text-[12px]', ctaLinkVal ? 'border-[var(--line2)] bg-[var(--th)] text-[var(--ink2)]' : 'border-dashed border-[var(--line3)] text-[var(--ink4)]')}>
                            <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" /><span className="truncate">{ctaLinkVal || `${btnRoute}를 불러오세요`}</span>
                          </span>
                        ) : (
                          <div className={cn('flex h-[32px] min-w-0 flex-1 items-center gap-1 rounded-[6px] border px-2', ctaLinkVal && !/^https?:\/\//i.test(ctaLinkVal) ? 'border-[var(--bad)]' : 'border-[var(--line2)]')}>
                            <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" />
                            <input value={ctaLinkVal} onChange={(e) => { setCtaLinkVal(e.target.value); onPreviewPatch({ moreButtonLink: e.target.value }); }} placeholder="https://" className="h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none" />
                          </div>
                        )}
                        {btnPickOpen && btnRoute !== '직접 입력' && (
                          <div className="absolute left-0 top-[36px] z-20 w-[260px] overflow-hidden rounded-[8px] border border-[var(--line2)] bg-white py-1 shadow-lg">
                            {(BTN_ROUTE_SAMPLES[btnRoute] ?? []).map((t) => (
                              <button key={t.id} type="button" onClick={() => { const v = `${t.name}(${t.id})`; setCtaLinkVal(v); onPreviewPatch({ moreButtonLink: v }); setBtnPickOpen(false); }} className="block w-full px-3 py-1.5 text-left text-[12px] hover:bg-[var(--th)]">{t.name} <span className="text-[var(--ink4)]">({t.id})</span></button>
                            ))}
                          </div>
                        )}
                      </div>
                      {btnRoute === '직접 입력' && ctaLinkVal && !/^https?:\/\//i.test(ctaLinkVal) && <p className="mt-1 text-[11px] text-[var(--bad)]">http:// 또는 https://로 시작하는 주소만 입력할 수 있어요.</p>}
                    </FormRow>
                    <FormRow label="이동 방식" req>
                      {btnRoute === '직접 입력'
                        ? <RadioRow options={['화면 이동', '앱 내 브라우저', '외부 브라우저'] as const} value={btnOpen} onChange={(v) => { setBtnOpen(v); onPreviewPatch({ moreButtonOpen: v }); }} />
                        : <span className="text-[13px] text-[var(--ink3)]">화면 이동 <span className="text-[11px] text-[var(--ink4)]">(직접 입력일 때만 선택)</span></span>}
                    </FormRow>
                  </>)}
                </FormBlock>
              )}
            </div>
          )}
          {/* ── 카드 1장 유형(프로필·상태) = 아이템 리스트 없이 '한번에 가져오기'만. 값은 런타임 고객 데이터(@me) 자동. ── */}
          {cardOnly && (
            <div className="rounded-[8px] border border-[var(--line3)] bg-white p-2.5">
              <div className="mb-2 flex items-start gap-2 text-[12px] leading-relaxed text-[var(--ink2)]">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ac)]" />
                <span>{isProfile
                  ? <>완성된 <b className="text-[var(--ac)]">프로필 카드</b>(사진·이름·휴대폰·가입현황)를 통째로 가져오세요. 값은 런타임 고객 데이터(<b>@me</b>)로 자동 표시됩니다.</>
                  : <>완성된 <b className="text-[var(--ac)]">상태 카드</b>(이용요금·포인트 등)를 통째로 가져오세요. 값·보조문구는 런타임 고객 데이터(<b>@me</b>)로 자동 표시됩니다.</>}</span>
              </div>
              {items.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {items.map((o) => (
                    <span key={o.id} className="inline-flex items-center gap-1 rounded-full bg-[var(--ac2)] py-1 pl-1.5 pr-2 text-[12px] font-medium text-[var(--ac)]">
                      <span className="grid h-4 w-4 place-items-center overflow-hidden"><ItemIcon src={o.icon} iconClass="h-3.5 w-3.5" imgClass="h-3.5 w-3.5 object-contain" /></span>
                      {o.label}
                      <button type="button" onClick={() => removeItem(o.id)} className="text-[var(--ac)] opacity-60 hover:text-[var(--bad)] hover:opacity-100"><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => setLoadForId(APPEND_LOAD)} className="flex w-full items-center justify-center gap-1 rounded-[8px] border border-[#cfd2ff] bg-[var(--ac2)] py-2 text-[12px] font-bold text-[var(--ac)] hover:bg-[#e6e8ff]"><Plus className="h-3.5 w-3.5" /> {isProfile ? '프로필 카드 가져오기' : '상태 카드 가져오기'}</button>
              {loadForId && (
                <ProductLoadModal catalog={catalog} cornerType={isStatus ? '상태 안내형' : isProfile ? '프로필형' : corner.cornerType} onClose={() => setLoadForId(null)}
                  existing={items.filter((x) => x.id !== loadForId && itemHasData(x) && !(recMode && x.rec)).map((x) => ({ label: x.label, sub: x.sub }))}
                  onAdd={(ps) => { addFromCatalog(ps); loadCardsToPreview(ps); onToast(`${ps.length}개 담음`); }} />
              )}
            </div>
          )}
          {/* ── 바코드형 = 상단 이미지 + 라벨·갱신 주기 정책. 번호는 회원별 런타임 발급(미리보기엔 sample). ── */}
          {/* ── 바코드형 코너 카드 탭 — 상단 이미지 + 코너 타이틀 + 랜딩 링크 버튼(2026-12-04 사용자: 코너 레이아웃 블록 제외, 코너 카드/컴포넌트 탭 분리). ── */}
          {isBarcode && fillTab === '코너' && (<>
            <div>
            {/* 상단 이미지 — 바코드형도 상단 이미지(배너) 세팅 영역 제공(2026-11-30 사용자 요청). 미리보기에 직접 반영(옵션 싱크는 바코드 제외라 onPreviewPatch로). */}
            <FormBlock table title="코너 대표 이미지">
              <FormRow label="사용 여부" req>
                <RadioRow options={['Y', 'N'] as const} value={optOn['배너'] ? 'Y' : 'N'}
                  onChange={(v) => { const on = v === 'Y'; setOptOn({ ...optOn, ['배너']: on }); onPreviewPatch({ bigBanner: on, bannerImageUrl: on ? (bannerImg ?? null) : null, bannerName: on ? (bannerAlt || null) : null }); }} />
              </FormRow>
              {optOn['배너'] && (
                /* 이미지 — 점선 드롭존 + '+'(로컬 불러오기) · 대체텍스트 · 권장 규격/형식(SB Figma 30027-55149, 2026-11-30). */
                <TopMediaRows media={corner.preview?.topMedia} onChange={(topMedia) => onPreviewPatch({ topMedia })} onToast={onToast}>
                <FormRow label="이미지" en="ImageSrc" req>
                  <div className="flex flex-col gap-2">
                    <ImageDropzone img={bannerImg} onPick={() => bannerFileRef.current?.click()} onClear={bannerImg ? () => { setBannerImg(''); setBannerFileName(''); onPreviewPatch({ bannerImageUrl: null }); } : undefined} />
                    <input ref={bannerFileRef} type="file" accept="image/*" onChange={onBannerFile} className="hidden" />
                    <input value={bannerAlt} onChange={(e) => setBannerAlt(e.target.value)} placeholder="대체 텍스트를 입력하세요" className="h-[38px] w-full max-w-[340px] rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                    <div className="text-[12px] leading-[18px] text-[var(--ink4)]">
                      <p>권장 규격 : TBD</p>
                      <p>권장 형식 : TBD</p>
                    </div>
                  </div>
                </FormRow>
                </TopMediaRows>
              )}
            </FormBlock>
            {/* 코너 타이틀 — 바코드명(공통 속성). 2026-12-04 사용자: '코너 레이아웃'(바코드 유형·갱신 주기) 블록은 제외, 타이틀만 유지. */}
            <FormBlock table title="코너 타이틀">
              <FormRow label="코너 타이틀" en="CornerTitle">
                <input value={barcodeLabel} onChange={(e) => { setBarcodeLabel(e.target.value); onPreviewPatch({ mainTitle: e.target.value || 'CornerTitle' }); }} placeholder="코너 타이틀을 입력해 주세요" className="h-[32px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
              </FormRow>
            </FormBlock>
            </div>
          </>)}
          {/* ── 바코드형 컴포넌트 탭 — 운영자 편성(운영자 직접)이면 세 바코드 중 '택1' 셀렉터, 운영자 편성+추천이면 '어떤 바코드인지 추천이 택1'(조회 전용 안내). 2026-12-04 사용자 요청: 미션형처럼 운영자 편성 살리고 바코드 선택. 개인화 기준은 아래 추천 설정 박스(역시 컴포넌트 탭)에서. ── */}
          {isBarcode && fillTab === '아이템' && fillMode !== '운영자 고정 + 추천' && (
            <div>
              <SubTitle>컴포넌트</SubTitle>
              <div className="mt-2">{barcodeSelectorEl()}</div>
            </div>
          )}
          {isBarcode && fillTab === '아이템' && fillMode === '운영자 고정 + 추천' && (
            <div className="rounded-[12px] border border-[var(--line2)] bg-white p-4">
              <SubTitle>컴포넌트</SubTitle>
              <div className="mt-2 flex items-start gap-2 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] px-3 py-2.5">
                <Barcode className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ac)]" />
                <div className="min-w-0 text-[12px] leading-relaxed text-[var(--ink2)]">
                  <p className="font-semibold">멤버십 바코드 · 추천 택1</p>
                  <p className="text-[var(--ink4)]">세 바코드(통합·매직·쿠폰) 중 <b className="text-[var(--ink2)]">어떤 바코드를 보여줄지 추천이 고객마다 택1</b>해요. 바코드 번호는 회원 인증 기반 <b className="text-[var(--ink2)]">런타임 발급</b> — 조회 전용이에요.</p>
                </div>
              </div>
            </div>
          )}
          {/* ── 미션(출석체크·룰렛) 컴포넌트 — '컴포넌트' 탭에서 '모두에게 보여줄 미션 1개'를 고른다(운영자 편성). 운영자 편성+추천의 추천 선택은 아래 추천 설정 박스(역시 컴포넌트 탭)에서. 2026-12-04 사용자 요청: 코너 카드/컴포넌트 분리 + 미션·추천 선택을 컴포넌트로. ── */}
          {isMission && fillTab === '아이템' && fillMode === '운영자 직접' && missionSelectorEl()}
          {/* ── 아이템 탭(또는 코너 속성이 없는 유형)에서만 아이템 리스트 노출 — 미션은 위 전용 블록으로 대체 ── */}
          {!cardOnly && !isBarcode && !isMission && (!(hasCornerTitle || hasButtonText || availOptions.length > 0) || fillTab === '아이템') && (
          <>
          {/* 카테고리 설정 + 컴포넌트를 하나의 박스로 묶는다(2026-12-03 사용자 요청: 개인화 기준 박스처럼 하나로). 내부는 카테고리 설정 ─ (간격) ─ 컴포넌트. */}
          <div className="rounded-[12px] border border-[var(--line2)] bg-white p-4">
          {/* 탭(카테고리) 설정 — 컴포넌트 탭으로 이동(2026-11-25 사용자 요청: 코너 카드 아님). 사용 여부 + 카테고리 선택(불러오기) + 메뉴 테이블. */}
          {(isCategory || availOptions.includes('칩')) && (
            <FormBlock table title="카테고리 탭 설정" desc="카테고리 구분(탭)">
              <FormRow label="사용 여부" req>
                <RadioRow options={['Y', 'N'] as const} value={catOn ? 'Y' : 'N'} onChange={(v) => { const on = v === 'Y'; setCatOn(on); if (on && chips.length === 0) autoCategorizeFromItems(); onOptionsChange({ ...optOn, ['칩']: on }, ctaLabelVal); }} />
              </FormRow>
              {/* 카테고리형(상품형·혜택·오퍼형) — SB PG558 9-1/11-2: 사용 여부 Y면 '카테고리 선택'(불러오기 + 항목명 칩). 칩을 눌러 카테고리별 컴포넌트 내용을 구성(2026-12-03 사용자 요청: 카테고리 UI를 SB 폼으로. 기존 별도 칩 박스는 제거하고 이 폼블록으로 통합). */}
              {catOn && isCategory && (
                <FormRow label="카테고리 선택" req>
                  <div className="flex flex-col gap-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => setChipLoadOpen(true)} className="inline-flex h-[28px] items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-2.5 text-[12px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Search className="h-3 w-3" /> 불러오기</button>
                      {chips.map((c, i) => (
                        <span key={i} onClick={() => setActiveChip(i)}
                          className={cn('inline-flex cursor-pointer items-center gap-1 rounded-[6px] border px-2 py-1 text-[12px] font-medium', i === chipIdx ? 'border-[var(--ac)] bg-[var(--ac2)] text-[var(--ac)]' : 'border-[var(--line3)] bg-white text-[var(--ink2)]')}>
                          {c}
                          <button type="button" title="카테고리 삭제" onClick={(e) => { e.stopPropagation(); tryRemoveChip(i); }} className="text-[var(--ink4)] hover:text-[var(--bad)]"><X className="h-3 w-3" /></button>
                        </span>
                      ))}
                    </div>
                  </div>
                </FormRow>
              )}
              {/* 메뉴 테이블(이동경로·아이콘·열기방식·경로상세)은 업무진입형 '메뉴'에만 필요. 카테고리형은 탭이 컴포넌트 리스트에 바로 이어지므로 이동경로 불필요(2026-11-25 사용자 요청). */}
              {catOn && !isCategory && (<>
                <FormRow label="카테고리 선택" req>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button type="button" onClick={() => setChipLoadOpen(true)} className="inline-flex h-[28px] items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-2.5 text-[12px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Search className="h-3 w-3" /> 불러오기</button>
                    {chips.map((c, i) => (
                      <span key={i} onClick={() => setActiveChip(i)}
                        className={cn('inline-flex cursor-pointer items-center gap-1 rounded-[6px] border px-2 py-1 text-[12px] font-medium', i === chipIdx ? 'border-[#f2c47a] bg-[#fff8ef] text-[#b67a12]' : 'border-[var(--line3)] bg-white text-[var(--ink2)]')}>
                        {c}
                        <button type="button" title="카테고리 삭제" onClick={(e) => { e.stopPropagation(); tryRemoveChip(i); }} className="text-[var(--ink4)] hover:text-[var(--bad)]"><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                  </div>
                </FormRow>
                {/* 메뉴 테이블 — 카테고리별 아이콘·링크·이동경로·열기방식(업무 진입형 메뉴 테이블과 동일 규격). */}
                {chips.length > 0 && (
                  <div className="mt-2 border-y border-[var(--line2)]">
                    <div className="grid grid-cols-[26px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
                      <span className="text-center">순서</span><span className="text-center">이동 경로</span><span className="text-center">아이콘</span><span>메뉴명</span><span className="text-center">열기 방식</span><span>경로 상세</span><span />
                    </div>
                    {chips.map((c, i) => {
                      const m = catMetaOf(c); const loaded = m.mode === 'load';
                      return (
                        <div key={i} className="grid grid-cols-[26px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 px-2.5 py-2">
                          <span className="flex justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                          <div className="flex gap-0.5 rounded-[7px] border border-[var(--line2)] bg-[var(--th)] p-[2px] text-[10px] font-semibold">
                            <button type="button" onClick={() => patchCat(c, { mode: 'direct' })} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', !loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>직접</button>
                            <button type="button" onClick={() => patchCat(c, { mode: 'load' })} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>조회</button>
                          </div>
                          <button type="button" disabled={LOCK_PRESET} onClick={() => setCatIconFor(c)} title={LOCK_PRESET ? LOCK_HINT : '아이콘 선택'}
                            className={cn('grid h-8 w-8 place-items-center justify-self-center overflow-hidden rounded-[7px] transition', m.icon ? 'bg-[var(--ac2)] text-[var(--ac)] hover:ring-1 hover:ring-[var(--ac)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]', LOCK_PRESET && 'pointer-events-none opacity-60')}>
                            {m.icon ? <ItemIcon src={m.icon} iconClass="h-[18px] w-[18px]" imgClass="h-5 w-5 object-contain" /> : <ImageIcon className="h-4 w-4" />}
                          </button>
                          <input value={c} onChange={(e) => {
                              const nn = e.target.value;
                              setChips((cs) => cs.map((x, j) => (j === i ? nn : x)));
                              const oldKey = `cat:${c}`, newKey = `cat:${nn}`;
                              setItemsByKey((mm) => { if (!(oldKey in mm)) return mm; const n = { ...mm }; n[newKey] = n[oldKey]; delete n[oldKey]; return n; });
                              setCatMeta((mm) => { const n = { ...mm }; n[nn] = catMetaOf(c); if (nn !== c) delete n[c]; return n; });
                            }} placeholder="카테고리명"
                            className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                          <div className="flex justify-center">
                            {!loaded ? (
                              <div className="flex items-center gap-2 whitespace-nowrap text-[11px] text-[var(--ink2)]">
                                {(['내부', '외부'] as const).map((t) => { const on = (t === '내부' ? 'internal' : 'external') === m.linkType; return (
                                  <button key={t} type="button" onClick={() => patchCat(c, { linkType: t === '내부' ? 'internal' : 'external' })} className="inline-flex shrink-0 items-center gap-1">
                                    <span className={cn('grid h-3.5 w-3.5 place-items-center rounded-full border', on ? 'border-[var(--ac)] bg-[var(--ac)]' : 'border-[var(--line3)] bg-white')}>{on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>{t}
                                  </button>
                                ); })}
                              </div>
                            ) : (
                              <button type="button" onClick={() => setChipLoadOpen(true)} title="메뉴 관리에서 불러오기" className="flex shrink-0 items-center gap-1 rounded-[7px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Search className="h-3 w-3" /> 불러오기</button>
                            )}
                          </div>
                          <div className="flex h-[32px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] px-2" title="경로 상세(이동 링크)">
                            <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" />
                            <input value={m.link} readOnly={LOCK_PRESET} onChange={(e) => patchCat(c, { link: e.target.value })} placeholder="/category/..." title={LOCK_PRESET ? LOCK_HINT : undefined} className={cn('h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none', LOCK_PRESET && 'pointer-events-none text-[var(--ink3)]')} />
                          </div>
                          <button type="button" onClick={() => setChips((cs) => cs.filter((_, j) => j !== i))} className="grid h-6 w-6 place-items-center justify-self-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="mt-2 flex justify-end">
                  <button type="button" onClick={() => setChipLoadOpen(true)} className="inline-flex items-center gap-1 rounded-[6px] bg-[var(--ac)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--ac-h)]"><Plus className="h-3.5 w-3.5" /> 추가</button>
                </div>
              </>)}
              {catIconFor && (
                <IconPickerModal current={catMetaOf(catIconFor).icon} onClose={() => setCatIconFor(null)}
                  onPick={(ic) => { patchCat(catIconFor, { icon: ic }); setCatIconFor(null); onToast('아이콘을 적용했습니다.'); }} />
              )}
            </FormBlock>
          )}
          {/* 인디케이터(스와이프) 폼 제거 — 리스트 코너에서 인디케이터 사용 안 함(2026-11-25 Slack 확정). */}
          {/* 카테고리형 칩 관리(카테고리 선택·불러오기)는 위 '카테고리 탭 설정' 폼블록으로 통합 — SB PG558대로(2026-12-03 사용자 요청: 카테고리 UI를 SB 폼으로). 별도 칩 박스 제거. */}
          {/* 배너 안내문구(노란 경고 박스) 제거 → 아래 '컴포넌트(요소)' 타이틀의 ⓘ 툴팁으로 이동(2026-12-03 사용자 요청). */}
          {/* ── 아이템 — 실제 노출 항목 리스트. SB(상품 전시 수정) 표 규격: 회색 헤더 + 단일 보더 컨테이너 + 행 구분선(행은 인라인 편집 유지). ── */}
          {/* 카테고리 '카페'의 컴포넌트 — 위 카테고리를 눌러 따로 구성' 안내 제거(2026-12-04 사용자 요청). */}
          {/* 카테고리 설정 블록과 컴포넌트 영역이 붙어 보이지 않게 간격(2026-12-03 사용자 요청: 카테고리 설정이랑 컴포넌트 UI가 너무 붙어 있어). */}
          {(isCategory || availOptions.includes('칩')) && <div aria-hidden className="h-6" />}
          {/* 컴포넌트 라벨 + 양 옆 없는 테이블(border-y). 비배너형은 컬럼 헤더(순서·이미지·컴포넌트 타이틀·이동 링크·불러오기·삭제). 2026-11-11 사용자 요청. */}
          <SubTitle desc={isBanner ? undefined : `${itemWord} ${items.length}개`} tip={isBanner ? ("배너 소재는 ‘배너 캠페인 관리’에서 등록하고, 이 화면에서는 ‘배너 추가’로 선택해 구성합니다." + (bannerSingle ? " 단수형은 배너 1개만 담을 수 있어요." : "")) : undefined}>{isBanner ? '컴포넌트(요소)' : '컴포넌트'}</SubTitle>
          <div className={cn('border-y border-[var(--line2)]', isProduct && 'overflow-x-auto')}>
          {/* 미션형 — SB v0.41(34100) 행: 순서·이미지·미션명·적립·버튼(CTA 라벨)·조회·삭제. 미션명·적립=원장, 버튼 라벨=운영자 편집(2026-12-04 사용자: 리스트마다 버튼 세팅). */}
          {isMissionRow && !isBanner && !isChip && !isProduct && items.length > 0 && (
            <div className="grid grid-cols-[22px_40px_minmax(0,1.2fr)_minmax(0,0.9fr)_70px_minmax(0,0.9fr)_auto] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
              <span className="text-center">순서</span><span className="text-center">이미지</span><span>{rowBig}</span><span>{rowSmall}</span><span>참여 버튼</span><span>버튼 경로</span><span />
            </div>
          )}
          {/* 혜택형(제휴사 등) — SB v0.41(34117) 단일 행: 순서·이미지·제휴사명·타이틀·경로 상세·조회·삭제(2026-12-04 사용자 요청: 한 줄로·조회 버튼 경로 뒤). */}
          {isBenefitType && !isMissionRow && !isBanner && !isChip && !isProduct && items.length > 0 && (
            <div className={cn('grid items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap', benefitRowGrid)}>
              <span className="text-center">순서</span><span className="text-center">이미지</span><span>{rowSmall}</span><span>{rowBig}</span>{progCarousel && <span>금액</span>}{progCarousel && <span>혜택 태그</span>}<span>경로 상세</span><span />
            </div>
          )}
          {!isBenefitType && !isBanner && !isChip && !isProduct && items.length > 0 && (
            <div className="grid grid-cols-[26px_42px_minmax(0,1.6fr)_minmax(0,1fr)_64px_22px] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
              <span className="text-center">순서</span><span className="text-center">이미지</span><span>타이틀</span><span>링크</span><span className="text-center">불러오기</span><span />
            </div>
          )}
          {/* 상품형 테이블 컬럼 헤더 — No·이미지·컴포넌트 타이틀·할인율·가격·기간·서브 텍스트·경로 상세·(액션). SB PG557(2026-11-17 사용자 요청). */}
          {isProduct && items.length > 0 && (
            <div className="grid grid-cols-[30px_46px_132px_52px_112px_56px_118px_124px_118px] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
              <span className="text-center">No.</span><span className="text-center">이미지</span><span>컴포넌트 타이틀</span><span>할인율</span><span>가격</span><span>기간</span><span>서브 텍스트</span><span>경로 상세</span><span />
            </div>
          )}
          {/* 배너형 테이블 컬럼 헤더 — 배너 이미지 | 링크 URL (SB 사용자 목업 2026-11-12). */}
          {isBanner && items.length > 0 && (
            <div className="grid grid-cols-[minmax(150px,170px)_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-[var(--line2)] bg-[var(--th)] px-3 py-2.5 text-[13px] font-medium text-[var(--ink2)]">
              <span className="text-center">배너 이미지</span><span>링크 URL</span><span />
            </div>
          )}
          {/* 업무 진입형(메뉴) 테이블 컬럼 헤더 — 순서·이동 경로·아이콘·메뉴명·열기 방식·경로 상세·삭제. 라벨 13px로 다른 테이블과 맞춤(2026-11-12 사용자 요청). */}
          {isChip && items.length > 0 && (
            <div className="grid grid-cols-[42px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 border-b border-[var(--line2)] bg-[var(--th)] px-2.5 py-2.5 text-[13px] font-medium text-[var(--ink2)] whitespace-nowrap">
              <span className="text-center">순서</span><span className="text-center">이동 경로</span><span className="text-center">아이콘</span><span>메뉴명</span><span className="text-center">열기 방식</span><span>경로 상세</span><span />
            </div>
          )}
          <DndContext sensors={itemSensors} collisionDetection={closestCorners} onDragEnd={onItemDragEnd}>
          <SortableContext items={items.map((o) => o.id)} strategy={verticalListSortingStrategy}>
          <div>
            {items.length === 0 && <p className="px-3 py-5 text-center text-[12px] text-[var(--ink4)]">{isBenefitFill ? <>담긴 {withIGa(itemWord)} 없어요 · 아래 &lsquo;{itemWord} 추가&rsquo;로 <b className="text-[var(--ink2)]">최대 {FILL_MAX}개</b>까지 담으세요</> : isBanner ? <>아직 {itemWord}가 없어요 · &lsquo;배너 추가&rsquo;로 등록된 배너에서 담으세요{bannerSingle && <><br /><span className="text-[11px]">단수형은 배너 1개만 담을 수 있어요.</span></>}</> : <>아직 {itemWord}가 없어요 · &lsquo;{itemWord} 추가&rsquo;로 {canLoad ? (loadOnly ? '등록된 ' + itemWord + '에서 담으세요' : '카탈로그에서 끌어오세요') : '추가하세요'}</>}</p>}
            {items.map((o, idx) => (
              <SortableFillRow key={o.id} id={o.id}>{(h) => {
              // 배너형 — 2열 테이블 행: [배너 이미지=진짜 배너 합성 미리보기(클릭→불러오기) | 타이틀·링크(읽기전용)] + 배너 조회/삭제. 문구는 불필요, 타이틀만(2026-11-12 사용자 확정).
              if (isBanner) {
                // 추천 자리 배너 — 소재 대신 '추천 배너' 자리(SB v0.42, 2026-12-14). 직접편성 = 운영자 소재로 되돌리기(담았던 배너가 있으면 복원).
                if (recMode && o.rec) {
                  return (
                  <div className={cn('grid items-center gap-2.5 bg-[#faf8ff] px-3 py-3', bannerSingle ? 'grid-cols-[minmax(150px,170px)_minmax(0,1fr)_auto]' : 'grid-cols-[auto_minmax(150px,170px)_minmax(0,1fr)_auto]')}>
                    {!bannerSingle && <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none items-center gap-0.5 text-[var(--ink4)]"><b className="text-[12px] tabular-nums text-[var(--ink2)]">{idx + 1}</b><GripVertical className="h-3.5 w-3.5" /></span>}
                    <BannerCard component={{ id: `rec-${o.id}`, name: '추천 배너', componentType: '배너형', atoms: [], rec: true }} sizeDetail={corner.layoutDetail} />
                    <div className="flex h-[34px] min-w-0 items-center gap-1.5 rounded-[6px] border border-dashed border-[#c9b8f5] bg-white px-2.5 text-[12px] text-[#6D28D9]">
                      <b className="shrink-0">추천 자리</b><span className="min-w-0 truncate text-[#8b7fc0]">추천이 고객마다 채워요</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button type="button" onClick={() => toggleRec(o.id)} title="추천 자리를 풀고 운영자가 직접 채워요 (담았던 배너가 있으면 그대로 돌아와요)" className={ROW_PILL}>직접편성</button>
                      <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                    </div>
                  </div>
                  );
                }
                const bannerComp: PreviewComponent = {
                  id: String(o.id), name: o.label || '배너', componentType: '배너형',
                  atoms: [
                    { id: 't', name: 'title', atomType: 'TEXT', content: o.label || '배너 타이틀', imageUrl: null, altText: null, linkUrl: null },
                    ...(o.sub ? [{ id: 's', name: 'sub', atomType: 'INFO', content: o.sub, imageUrl: null, altText: null, linkUrl: null }] : []),
                    { id: 'i', name: 'img', atomType: 'IMAGE', content: null, imageUrl: o.icon ?? null, altText: o.label ?? null, linkUrl: null },
                  ],
                };
                return (
                <div className={cn('grid items-start gap-2.5 px-3 py-3', bannerSingle ? 'grid-cols-[minmax(150px,170px)_minmax(0,1fr)_auto]' : 'grid-cols-[auto_minmax(150px,170px)_minmax(0,1fr)_auto]')}>
                  {/* 순서 — 번호 + 드래그 핸들(복수형만. 단수형은 1장이라 재정렬 없음). 2026-12-07 사용자 요청. */}
                  {!bannerSingle && <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none items-center gap-0.5 pt-1 text-[var(--ink4)]"><b className="text-[12px] tabular-nums text-[var(--ink2)]">{idx + 1}</b><GripVertical className="h-3.5 w-3.5" /></span>}
                  {/* 배너 이미지 — 진짜 배너처럼 합성 미리보기(타이틀+이미지). 클릭하면 배너 불러오기 모달 */}
                  <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('불러오기 (데모)'))} title="클릭해 배너 불러오기" className="w-full text-left [&_>div]:rounded-[8px]">
                    <BannerCard component={bannerComp} sizeDetail={corner.layoutDetail} />
                  </button>
                  {/* 링크 URL 열 — 타이틀·링크(읽기전용). 배너는 배너 캠페인에서 '가져오기'만 — 수정 불가. */}
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex h-[34px] min-w-0 items-center rounded-[6px] border border-[var(--line2)] bg-[var(--th)] px-2.5 text-[13px] text-[var(--ink2)]" title="배너 타이틀 — 배너 캠페인 관리에서만 수정">
                      <span className="min-w-0 flex-1 truncate">{o.label || <span className="text-[var(--ink4)]">배너 타이틀 (배너 캠페인)</span>}</span>
                    </div>
                    <div className="flex h-[34px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-[var(--th)] px-2.5 text-[12px] text-[var(--ink3)]" title="랜딩 링크 — 배너 캠페인 관리에서만 수정">
                      <Link2 className="h-3 w-3 shrink-0 text-[var(--ink4)]" />
                      <span className="min-w-0 flex-1 truncate">{o.link || '랜딩 링크 (배너 캠페인)'}</span>
                    </div>
                  </div>
                  {/* 추천 · 삭제(배너 조회 제거, 2026-12-14) — SB v0.42 둥근 텍스트 버튼(아이콘 없음). 추천 = 이 자리를 추천 배너로(운영자 편성 + 추천). */}
                  <div className="flex shrink-0 items-center gap-1">
                    {recMode && <button type="button" onClick={() => toggleRec(o.id)} title="이 자리를 추천이 채우게 해요" className={ROW_PILL}>추천</button>}
                    <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                  </div>
                </div>
                );
              }
              // 업무 진입형(카테고리형/메뉴) — 테이블 행: 순서·이동 경로(직접/불러오기)·아이콘·메뉴명·열기 방식·경로 상세·삭제. 2026-11-12 사용자 요청(테이블화).
              //  아이콘은 '아이콘 선택' 모달에서 고른 벡터 — brand 프롭을 주면 브랜드 타일(블롭)로 폴백되니 주지 않는다.
              if (isChip) {
                const loaded = o.mode === 'load';
                return (
                <div className="grid grid-cols-[42px_58px_42px_minmax(60px,1fr)_auto_minmax(72px,1.05fr)_20px] items-center gap-1.5 px-2.5 py-2">
                  {/* 순서 — 번호 + 드래그 핸들(몇 번째인지 셀 수 있게, 2026-11-30 사용자 요청) */}
                  <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none items-center justify-center gap-0.5 text-[var(--ink4)]"><b className="text-[12px] tabular-nums text-[var(--ink2)]">{idx + 1}</b><GripVertical className="h-3.5 w-3.5" /></span>
                  {/* 이동 경로 — 직접 | 불러오기 */}
                  <div className="flex gap-0.5 rounded-[7px] border border-[var(--line2)] bg-[var(--th)] p-[2px] text-[10px] font-semibold">
                    <button type="button" onClick={() => setItemMode(o.id, 'direct')} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', !loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>직접</button>
                    <button type="button" onClick={() => setItemMode(o.id, 'load')} className={cn('flex-1 rounded-[5px] px-1 py-1 transition', loaded ? 'bg-white text-[var(--ac)] shadow-sm ring-1 ring-[#cfd2ff]' : 'text-[var(--ink4)] hover:text-[var(--ink2)]')}>조회</button>
                  </div>
                  {/* 아이콘 — 클릭 시 아이콘 라이브러리 모달(2026-11-30 사용자 요청: 퀵메뉴 아이콘은 라이브러리에서 선택). */}
                  <button type="button" onClick={() => setIconForId(o.id)} title="아이콘 선택 (라이브러리)"
                    className={cn('grid h-8 w-8 place-items-center justify-self-center overflow-hidden rounded-[7px] transition', o.icon ? 'bg-[var(--ac2)] text-[var(--ac)] hover:ring-1 hover:ring-[var(--ac)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                    {o.icon ? <ItemIcon src={o.icon} iconClass="h-[18px] w-[18px]" imgClass="h-5 w-5 object-contain" /> : <ImageIcon className="h-4 w-4" />}
                  </button>
                  {/* 메뉴명 — 직접=편집 / 조회(불러오기)=비활성(메뉴 관리에서 가져온 값). 2026-11-30 사용자 요청. */}
                  <input value={o.label} disabled={loaded} onChange={(e) => setItemLabel(o.id, e.target.value)} placeholder={loaded ? '불러오기로 메뉴 선택' : '메뉴명'} title={isDupMenu(o) ? '같은 메뉴가 이미 있어요 — 중복 노출할 수 없어요' : undefined} data-dup={isDupMenu(o) ? '1' : undefined}
                    className={cn('h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:outline-none', loaded ? 'cursor-not-allowed bg-[var(--th)] text-[var(--ink4)]' : 'focus:border-[var(--ac)]', isDupMenu(o) && '!border-[var(--bad)]')} />
                  {/* 열기 방식 — 직접: 내부/외부 라디오 · 불러오기: 메뉴 관리에서 불러오기 버튼 */}
                  <div className="flex justify-center">
                    {!loaded ? <LinkTypeRadio o={o} /> : <button type="button" onClick={() => setLoadForId(o.id)} title="메뉴 관리에서 불러오기" className="flex shrink-0 items-center gap-1 rounded-[7px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 py-1.5 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Search className="h-3 w-3" /> 불러오기</button>}
                  </div>
                  {/* 경로 상세 — 이동 링크. 직접=편집 / 조회(불러오기)=비활성(불러온 링크). 2026-11-30 사용자 요청. */}
                  <div className={cn('flex h-[32px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] px-2', loaded && 'bg-[var(--th)]')} title="경로 상세(이동 링크)">
                    <Link2 className={cn('h-3.5 w-3.5 shrink-0', loaded ? 'text-[var(--ink5)]' : 'text-[var(--ink4)]')} />
                    <input value={o.link ?? ''} disabled={loaded} onChange={(e) => setItemLink(o.id, e.target.value)} placeholder={loaded ? '불러오면 채워져요' : '/menu/...'}
                      className={cn('h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none', loaded && 'cursor-not-allowed text-[var(--ink4)]')} />
                  </div>
                  {/* 삭제 */}
                  <button type="button" onClick={() => tryRemove(o)} className="grid h-6 w-6 place-items-center justify-self-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>
                </div>
                );
              }
              // 상품형 — 가격 규격 테이블 행: No·이미지·컴포넌트 타이틀(편집)·할인율·가격·기간·서브 텍스트·경로 상세·상품 조회·삭제.
              //  할인율/가격/기간은 상품(EPC) 원장 값 → '상품 조회'로 불러옴. 데모는 플레이스홀더 표시(편집 불가). SB PG557(2026-11-17 사용자 요청).
              if (isProduct) {
                return (
                <div className="grid grid-cols-[30px_46px_132px_52px_112px_56px_118px_124px_118px] items-center gap-1.5 px-2.5 py-2.5">
                  {/* No. — 드래그 핸들(번호 표시) */}
                  <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[13px] font-semibold text-[var(--ink3)]">{idx + 1}</span>
                  {/* 이미지 — 클릭해 상품 조회(불러오기) */}
                  <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('상품 조회 (데모)'))} title="상품 이미지 불러오기"
                    className={cn('grid h-14 w-11 place-items-center overflow-hidden rounded-[6px] transition', o.icon ? 'border border-[var(--line2)] bg-[var(--th)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                    {o.icon ? <ItemIcon src={o.icon} brand={o.sub || o.label} iconClass="h-5 w-5" imgClass="h-full w-full object-contain" /> : <ImageIcon className="h-4 w-4" />}
                  </button>
                  {/* 컴포넌트 타이틀 — 편집 가능(상품형은 문구/노출 편집) */}
                  <input value={o.label} maxLength={rowMax} onChange={(e) => setItemLabel(o.id, e.target.value)} placeholder="컴포넌트 타이틀"
                    className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  {/* 할인율 · 가격 · 기간 — 상품(EPC) 원장 값(상품 조회) */}
                  <span className="text-[13px] text-[var(--ink3)]" title="상품(EPC) 원장 값">00 %</span>
                  <span className="text-[13px] text-[var(--ink3)]" title="상품(EPC) 원장 값">000,000,000원</span>
                  <span className="text-[13px] text-[var(--ink3)]" title="상품(EPC) 원장 값">00개월</span>
                  {/* 서브 텍스트 — 2줄 */}
                  <span className="text-[12px] leading-tight text-[var(--ink3)]">{o.sub || 'TEXT TEXT TEXT TEXT'}</span>
                  {/* 경로 상세 */}
                  <span className="min-w-0 truncate text-[12px] text-[var(--ink3)]" title={o.link ?? ''}>{o.link || '/path'}</span>
                  {/* 상품 조회 / 삭제 */}
                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('상품 조회 (데모)'))} className="whitespace-nowrap rounded-full border border-[var(--line3)] px-2 py-1 text-[11px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]">상품 조회</button>
                    <button type="button" onClick={() => tryRemove(o)} className="whitespace-nowrap rounded-full border border-[var(--line3)] px-2 py-1 text-[11px] font-medium text-[var(--ink2)] hover:border-[var(--bad)] hover:text-[var(--bad)]">삭제</button>
                  </div>
                </div>
                );
              }
              // 미션형 리스트형 — SB v0.41(34100) 행: 순서·이미지·미션명(원장)·적립(원장)·버튼(CTA 라벨, 편집)·조회·삭제.
              //  미션명·적립·이동은 연결된 미션 원장 소유(런타임) → 조회 전용. 운영자는 FO 우측 버튼 라벨만 행별로 세팅(2026-12-04 사용자: 리스트마다 버튼 세팅).
              if (isMissionRow) {
                // 추천 자리 행 — 미션명·문구·버튼 대신 '추천이 채우는 자리' 한 칸(제휴사형 리스트와 동일, 2026-12-09 사용자: 리스트형 전부).
                if (recMode && o.rec) {
                  return (
                  <div className="grid grid-cols-[22px_40px_minmax(0,1.2fr)_minmax(0,0.9fr)_70px_minmax(0,0.9fr)_auto] items-center gap-1.5 bg-[#faf8ff] px-2.5 py-2">
                    <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                    <span className="grid h-9 w-9 place-items-center rounded-[6px] bg-[#ede9fe] text-[#6D28D9]"><Sparkles className="h-4 w-4" /></span>
                    <div className="col-span-4 flex h-[32px] min-w-0 items-center gap-1.5 rounded-[6px] border border-dashed border-[#c9b8f5] bg-white px-2.5 text-[12px] text-[#6D28D9]">
                      <b className="shrink-0">추천 자리</b><span className="min-w-0 truncate text-[#8b7fc0]">추천이 고객마다 채워요</span>
                    </div>
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => toggleRec(o.id)} title="추천 자리를 풀고 운영자가 직접 채워요 (담았던 미션이 있으면 그대로 돌아와요)" className={ROW_PILL}>직접편성</button>
                      <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                    </div>
                  </div>
                  );
                }
                return (
                <div className="grid grid-cols-[22px_40px_minmax(0,1.2fr)_minmax(0,0.9fr)_70px_minmax(0,0.9fr)_auto] items-center gap-1.5 px-2.5 py-2">
                  {/* 순서 */}
                  <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                  {/* 이미지 — 클릭 시 미션 불러오기 */}
                  <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('조회 (데모)'))} title="미션 불러오기"
                    className={cn('grid h-9 w-9 place-items-center overflow-hidden rounded-[6px] transition', o.icon ? 'border border-[var(--line2)] bg-[var(--th)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                    {o.icon ? <ItemIcon src={o.icon} brand={o.label} iconClass="h-4 w-4" imgClass="h-full w-full object-contain" /> : <ImageIcon className="h-4 w-4" />}
                  </button>
                  {/* 미션명 — 미션 원장 소유(조회 전용). 앞에 미션 유형(적립/돈 버는 미션) 배지(2026-12-04 사용자: 미션 type 표기). */}
                  <div className="flex h-[32px] min-w-0 items-center gap-1.5 rounded-[6px] border border-[var(--line2)] bg-[var(--th)] px-2" title="미션 유형·미션명 — 연결된 미션 원장이 소유해 조회 전용이에요.">
                    {o.cat && <span className="shrink-0 rounded-[4px] bg-[var(--ac2)] px-1 py-0.5 text-[9px] font-semibold text-[var(--ac)]">{o.cat}</span>}
                    <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink3)]">{o.label || <span className="text-[var(--ink4)]">{rowBig} (원장)</span>}</span>
                  </div>
                  {/* 문구 — 리워드 문구. 불러온 뒤 운영자가 편집 가능(2026-12-04 사용자 요청: 미션 불러온 후 문구 변경). */}
                  <input value={o.sub ?? ''} maxLength={rowMax} onChange={(e) => setItemSub(o.id, e.target.value)} placeholder={`${rowSmall} (예: 최대 100P)`} title={`${rowSmall} — 불러온 값을 운영자가 수정할 수 있어요.`}
                    className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[12px] focus:border-[var(--ac)] focus:outline-none" />
                  {/* 버튼 — CTA 라벨(운영자 편집). 이동은 미션 원장(런타임). */}
                  <input value={o.btnLabel ?? ''} onChange={(e) => setItemBtnLabel(o.id, e.target.value)} maxLength={6} placeholder="예: 받기" title="참여 버튼 라벨 — 운영자가 직접 설정해요(4글자 내외). 버튼 이동은 연결된 미션 원장이 처리해요."
                    className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-center text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  {/* 버튼 경로 — 버튼을 누르면 이동하는 곳. 연결된 미션 원장이 소유해 조회 전용(2026-12-09 사용자: 버튼이 어디로 가는지 보여야 함). */}
                  <div className="flex h-[32px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-2" title={o.link ? `버튼 경로: ${o.link} — 연결된 미션 원장이 소유해 조회 전용이에요.` : '버튼 경로 — 미션을 불러오면 원장의 경로가 표시돼요.'}>
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink5)]" />
                    <input value={o.link ?? ''} onChange={(e) => setItemLink(o.id, e.target.value)} placeholder="상세 링크 또는 URL" title="경로 상세 — 미션 상세 링크가 기본으로 들어오고, URL을 직접 입력할 수 있어요(SB v0.41 미션 9-2)." className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-[var(--ink2)] focus:outline-none" />
                  </div>
                  {/* 조회 — 담은 미션 불러오기/교체 */}
                  {/* 추천 · 삭제 — 행 조회는 빼고 하단 '추가'로 담는다(2026-12-14 사용자). */}
                  <div className="flex justify-end gap-1">
                    {recMode && <button type="button" onClick={() => toggleRec(o.id)} title="이 자리를 추천이 채우게 해요" className={ROW_PILL}>추천</button>}
                    <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                  </div>
                </div>
                );
              }
              // 혜택형(제휴사·혜택프로그램 등) — SB v0.41(34117) 단일 행: 순서·이미지·제휴사명(원장)·타이틀(편집)·경로 상세(원장)·삭제.
              //  제휴사명·경로 상세는 제휴사 혜택 원장이 소유 → 조회 전용. 타이틀(혜택 문구)만 편집. 이미지 클릭 = 불러오기(2026-12-04 사용자 요청: 한 줄로).
              if (isBenefitType) {
                const GRID = benefitRowGrid;
                // 추천 자리 행 — 제휴사명·타이틀·경로 대신 '추천이 채우는 자리' 한 칸으로. 담았던 값은 보존(토글 해제 시 복원).
                if (recMode && o.rec) {
                  return (
                  <div className={cn('grid items-center gap-1.5 bg-[#faf8ff] px-2.5 py-2', GRID)}>
                    <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                    <span className="grid h-9 w-9 place-items-center rounded-[6px] bg-[#ede9fe] text-[#6D28D9]"><Sparkles className="h-4 w-4" /></span>
                    <div className={cn('flex h-[32px] min-w-0 items-center gap-1.5 rounded-[6px] border border-dashed border-[#c9b8f5] bg-white px-2.5 text-[12px] text-[#6D28D9]', progCarousel ? 'col-span-5' : 'col-span-3')}>
                      <b className="shrink-0">추천 자리</b><span className="min-w-0 truncate text-[#8b7fc0]">추천이 고객마다 채워요</span>
                    </div>
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => toggleRec(o.id)} title="추천 자리를 풀고 운영자가 직접 채워요 (담았던 혜택이 있으면 그대로 돌아와요)" className={ROW_PILL}>직접편성</button>
                      <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                    </div>
                  </div>
                  );
                }
                return (
                <div className={cn('grid items-center gap-1.5 px-2.5 py-2', benefitRowGrid)}>
                  {/* 순서 */}
                  <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                  {/* 이미지 — 썸네일(클릭 시 불러오기) */}
                  <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('불러오기 (데모)'))} title={isSupport ? 'FAQ 불러오기' : '혜택 불러오기'}
                    className={cn('grid h-9 w-9 place-items-center overflow-hidden rounded-[6px] transition', o.icon ? 'border border-[var(--line2)] bg-[var(--th)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                    {o.icon ? <ItemIcon src={o.icon} brand={o.sub || o.label} iconClass="h-4 w-4" imgClass="h-full w-full object-contain" /> : <ImageIcon className="h-4 w-4" />}
                  </button>
                  {/* 제휴사명/내용·태그 — 원장 소유(조회 전용). 이용지원형은 2단계 FAQ 카테고리(내용/태그). */}
                  <input value={o.sub ?? ''} disabled readOnly placeholder={`${rowSmall} (원장)`} title={`${rowSmall} — ${isSupport ? 'FAQ' : benefitMidKey === '이벤트형' ? '프로모션' : '제휴사 혜택'} 원장이 소유해 조회 전용이에요.`}
                    className="h-[32px] min-w-0 cursor-not-allowed rounded-[6px] border border-[var(--line2)] bg-[var(--th)] px-2 text-[13px] text-[var(--ink3)]" />
                  {/* 타이틀/콘텐츠명 — 편집. 이용지원형은 FAQ 질문(콘텐츠명). */}
                  <input value={o.label} maxLength={rowMax} onChange={(e) => setItemLabel(o.id, e.target.value)} placeholder={rowBig} className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  {/* 금액 — 혜택프로그램 캐러셀 카드 금액 슬롯(99%·가격). 행별 운영자 입력(2026-12-04 사용자 요청). */}
                  {progCarousel && (
                    <input value={o.price ?? ''} onChange={(e) => setItemPrice(o.id, e.target.value)} placeholder="예: 99%" title="카드 금액 — 예: 99%, 월 9,900원" className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-center text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  )}
                  {/* 혜택 태그 — 카드 금액 아래 태그 칩. 행별 운영자 입력, 비우면 태그 없음(2026-12-09 사용자). */}
                  {progCarousel && (
                    // 혜택 태그(뱃지) 드롭다운(2026-12-14 사용자) — 자동(원장 태그 중 우선순위 1개, 기본) / 그 혜택의 원장 태그 / 미노출. 뱃지 유형은 Phase 2 TBD.
                    (() => {
                      const ledger = ledgerTagsByTitle(o.label);
                      const auto = autoBadge(ledger);
                      const cur = o.tag === BADGE_NONE ? BADGE_NONE : (o.tag ?? '').trim();
                      const opts = cur && cur !== BADGE_NONE && !ledger.includes(cur) ? [...ledger, cur] : ledger;
                      return (
                        <select value={cur} onChange={(e) => setItemTag(o.id, e.target.value)} title={`혜택 태그(뱃지) — ${cur === '' ? (auto ? `자동: ${auto}` : '자동: 원장 태그 없음') : cur === BADGE_NONE ? '미노출' : cur}. 혜택 태그 중 가장 중요한 1개를 노출해요(PI-DSP-0191). 뱃지 유형은 Phase 2에서 정의(TBD).`}
                          className="h-[32px] min-w-0 rounded-[6px] border border-[var(--line2)] bg-white px-1.5 text-[13px] focus:border-[var(--ac)] focus:outline-none">
                          <option value="">자동</option>
                          {opts.map((t) => <option key={t} value={t}>{t}</option>)}
                          <option value={BADGE_NONE}>미노출</option>
                        </select>
                      );
                    })()
                  )}
                  {/* 경로 상세 — 원장 소유(조회 전용) */}
                  <div className="flex h-[32px] min-w-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-[var(--th)] px-2" title={isSupport ? '경로 상세 — FAQ 원장이 소유해 조회 전용이에요.' : '경로 상세 — 제휴사 혜택 원장이 소유해 조회 전용이에요.'}>
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink5)]" />
                    <input value={o.link ?? ''} disabled readOnly placeholder="/path (원장)" className="h-full min-w-0 flex-1 cursor-not-allowed bg-transparent text-[12px] text-[var(--ink4)]" />
                  </div>
                  {/* 조회 — 경로 뒤 독립 컬럼. 담은 항목 불러오기/교체(삭제 후 재등록 대신). */}
                  {/* 추천 · 삭제 — 행 조회는 빼고 하단 '추가'로 담는다(2026-12-14 사용자). */}
                  <div className="flex justify-end gap-1">
                    {recMode && !isSupport && <button type="button" onClick={() => toggleRec(o.id)} title="이 자리를 추천이 채우게 해요" className={ROW_PILL}>추천</button>}
                    <button type="button" onClick={() => tryRemove(o)} className={ROW_PILL_DEL}>삭제</button>
                  </div>
                </div>
                );
              }
              // 이미지 기반 유형(영화·콘텐츠·상품) — 양 옆 없는 테이블 행(컬럼 헤더 정렬). 썸네일 클릭 시 이미지 교체. 2026-11-11 사용자 요청.
              //  ③ 화면이 편집 상태 → 문구(제목)는 항상 편집 가능. '수정'은 원장에 연결된 '링크'에만(2026-11-10 사용자 요청).
              const connected = o.mode === 'load';
              const linkEdit = !connected || !!rowEdit[o.id];
              return (
              <div className="grid grid-cols-[26px_42px_minmax(0,1.6fr)_minmax(0,1fr)_64px_22px] items-center gap-1.5 px-2.5 py-2">
                {/* 순서 */}
                <span ref={h.setRef} {...h.props} className="flex cursor-grab touch-none justify-center text-[var(--ink4)]"><GripVertical className="h-4 w-4" /></span>
                {/* 이미지 — 썸네일(불러온 이미지, 클릭 시 교체) */}
                <button type="button" onClick={() => (canLoad ? setLoadForId(o.id) : onToast('불러오기 (데모)'))} title="이미지 불러오기"
                  className={cn('grid h-8 w-8 place-items-center overflow-hidden rounded-[6px] transition', o.icon ? 'border border-[var(--line2)] bg-[var(--th)]' : 'border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] hover:border-[var(--ac)] hover:text-[var(--ac)]')}>
                  {o.icon ? <ItemIcon src={o.icon} brand={o.sub || o.label} iconClass="h-4 w-4" imgClass="h-full w-full object-contain" /> : <ImageIcon className="h-4 w-4" />}
                </button>
                {/* 타이틀 셀 */}
                <div className="flex min-w-0 flex-col gap-1">
                  {isContentGuide ? (
                    <span className="flex h-[30px] min-w-0 items-center truncate rounded-[6px] bg-[var(--th)] px-2 text-[13px] text-[var(--ink2)]" title="제목 — 콘텐츠 연결이라 수정 불가(불러오기로 교체)">{o.label || <span className="text-[var(--ink4)]">콘텐츠 제목</span>}</span>
                  ) : (
                    <input value={o.label} onChange={(e) => setItemLabel(o.id, e.target.value)} placeholder={`${itemWord} 제목`} className="h-[30px] w-full min-w-0 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  )}
                </div>
                {/* 링크 칼럼 */}
                <div className="min-w-0">
                  <LinkEditRow link={o.link} editing={linkEdit} onToggle={() => toggleRowEdit(o.id)} onChange={(v) => setItemLink(o.id, v)} source={isContentGuide ? '콘텐츠' : '원장'} locked={isContentGuide || LOCK_PRESET} />
                </div>
                {/* 불러오기 — 텍스트 버튼(2026-12-04 사용자 요청: 돋보기 → [불러오기]) */}
                <div className="flex justify-center">
                  {canLoad ? (
                    <button type="button" onClick={() => setLoadForId(o.id)} title="카탈로그에서 불러오기" className="whitespace-nowrap rounded-[6px] border border-[var(--line2)] bg-white px-2.5 py-1 text-[11px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]">불러오기</button>
                  ) : <span className="text-[var(--ink4)]">-</span>}
                </div>
                {/* 삭제 */}
                <button type="button" onClick={() => tryRemove(o)} className="grid h-6 w-6 place-items-center justify-self-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>
              </div>
              );
            }}</SortableFillRow>
            ))}
          </div>
          </SortableContext>
          </DndContext>
          </div>
          {/* 불러오기 모달 — 유형별 카탈로그에서 멀티 셀렉으로 담기. 이용지원형(FAQ)만 FAQ 조회 모달(체크박스·최대 4개)로(2026-12-04 사용자: 디폴트 빈 상태 → FAQ 불러오기로 1~4개 채움, 4개 초과 토스트). */}
          {loadForId && isProgram ? (
            // 혜택 프로그램형 = '한 카드 = 한 프로그램'. 프로그램 택1 → 그 프로그램의 혜택으로 카드 통째 교체(2026-12-04 사용자).
            //  현재 담긴 프로그램(첫 혜택의 cat)을 current로 넘겨 재선택 시 그 프로그램이 미리 선택돼 보인다.
            <ProgramLoadModal current={items.find((o) => o.cat)?.cat ? (BENEFIT_PROGRAMS.find((p) => p.title === items.find((o) => o.cat)?.cat)?.key ?? null) : null}
              onClose={() => setLoadForId(null)} onPick={(p, bs) => loadProgram(p, bs)} />
          ) : loadForId && isSupport ? (() => {
            // 남은 자리 = 최대 4 − 현재 담긴 FAQ 수. 행 교체(특정 행 불러오기)면 그 자리 1개를 비우므로 +1.
            const supportCount = items.filter(itemHasData).length;
            const remain = Math.max(0, FILL_MAX - supportCount + (loadForId !== APPEND_LOAD ? 1 : 0));
            const existingTitles = new Set(items.map((o) => o.label).filter((s): s is string => !!s));
            return <FaqLoadModal catalog={catalog} existingTitles={existingTitles} subWord={supportSubLabel} maxPick={remain}
              onLimit={() => onToast(`FAQ는 최대 ${FILL_MAX}개까지 담을 수 있어요.`)} onClose={() => setLoadForId(null)}
              onAdd={(picks) => { const flat = picks.flatMap((p) => p.items); addFromCatalog(flat); onToast(`FAQ ${flat.length}건을 담았어요.`); }} />;
          })() : loadForId ? (() => {
            // 혜택 리스트 전체(isBenefitFill)는 불러오기도 최대 4개로 제한 — 남은 자리 = 4 − 현재 담긴 수(행 교체면 +1). 배너·상태·프로필 등은 상한 없음(remain=undefined).
            // 배너 복수형도 남은 자리(10 − 담긴 수)만큼만 고르게 한다 — 상한 없이 고르면 10개로 말없이 잘리던 버그(2026-12-14).
            const bannerMulti = isBanner && !bannerSingle;
            const capMax = bannerMulti ? 10 : FILL_MAX;
            const remain = (isBenefitFill || bannerMulti) ? Math.max(0, capMax - items.filter(itemHasData).length + (loadForId !== APPEND_LOAD ? 1 : 0)) : undefined;
            return <ProductLoadModal catalog={catalog} cornerType={isStatus ? '상태 안내형' : corner.cornerType} single={isBanner && bannerSingle} promo={benefitMidKey === '이벤트형'} mission={benefitMidKey === '미션형'}
              maxPick={remain} onLimit={() => onToast(`${withEunNeun(itemWord)} 최대 ${capMax}개까지 담을 수 있어요.`)} onClose={() => setLoadForId(null)}
              existing={items.filter((x) => x.id !== loadForId && itemHasData(x) && !(recMode && x.rec)).map((x) => ({ label: x.label, sub: x.sub }))}
              onAdd={(ps) => { addFromCatalog(ps); if (isBanner) loadCardsToPreview(ps); onToast(`${ps.length}개 담음`); }} />;
          })() : null}
          {/* 아이콘 선택 모달 — 행 아이콘 영역 클릭 시(2026-11-05 사용자 요청) */}
          {iconForId && (
            <IconPickerModal current={items.find((x) => x.id === iconForId)?.icon ?? null} onClose={() => setIconForId(null)}
              onPick={(ic) => { setItemIcon(iconForId, ic); setIconForId(null); onToast('아이콘을 적용했습니다.'); }} />
          )}
          {/* 배너 소재 선택 모달 — 배너 설정 '이미지'/'불러오기' 클릭 시(2026-11-12 사용자 요청). 데모 소재 그리드. */}
          {bannerImgModal && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={() => setBannerImgModal(false)}>
              <div className="w-full max-w-md rounded-[16px] bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-1 flex items-center gap-2">
                  <h2 className="text-[15px] font-bold text-[var(--ink)]">배너 소재 선택</h2>
                  <span className="text-[12px] text-[var(--ink4)]">{bannerSource}</span>
                  <button type="button" onClick={() => setBannerImgModal(false)} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]" aria-label="닫기"><X className="h-4 w-4" /></button>
                </div>
                <p className="mb-3 text-[12px] text-[var(--ink4)]">등록된 배너 소재에서 하나를 선택하세요 (데모).</p>
                <div className="grid grid-cols-3 gap-2">
                  {['/assets/banner-starbucks.svg', '/assets/banner-plan-ott.svg', '/assets/lotteworld.png'].map((src) => (
                    <button key={src} type="button" onClick={() => { setBannerImg(src); onPreviewPatch({ bannerImageUrl: src }); setBannerImgModal(false); onToast('배너 소재를 적용했습니다.'); }}
                      className="grid aspect-[4/3] place-items-center overflow-hidden rounded-[8px] border border-[var(--line3)] bg-[var(--th)] hover:border-[var(--ac)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="배너 소재" className="h-full w-full object-contain" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {/* 삭제 확인 모달 — 데이터 있는 항목만(빈 항목은 바로 삭제, 2026-11-05 사용자 요청). */}
          {removeTarget && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={() => setRemoveTarget(null)}>
              <div className="w-full max-w-xs rounded-[16px] bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <p className="text-[15px] font-bold text-[var(--ink)]">항목을 삭제할까요?</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink3)]"><b className="text-[var(--ink)]">{removeTarget.label || '이 항목'}</b> 의 내용이 함께 삭제됩니다.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" onClick={() => setRemoveTarget(null)} className="rounded-[8px] border border-[var(--line2)] bg-white px-4 py-2 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">취소</button>
                  <button type="button" onClick={() => { removeItem(removeTarget.id); setRemoveTarget(null); onToast('항목을 삭제했습니다.'); }} className="rounded-[8px] bg-[var(--bad)] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90">삭제</button>
                </div>
              </div>
            </div>
          )}
          {/* 추가 — 직접 추가는 칩형(퀵메뉴)에만. 배너형은 우측 정렬 '배너 불러오기'(SB 목업). 나머지는 '불러오기' 단일. */}
          {isChip ? (
            <button type="button" onClick={addItem} className="mt-2 flex w-full items-center justify-center gap-1 rounded-[8px] border border-[#cfd2ff] bg-[var(--ac2)] py-2 text-[12px] font-bold text-[var(--ac)] hover:bg-[#e6e8ff]"><Plus className="h-3.5 w-3.5" /> 추가</button>
          ) : (isBanner || canLoad) ? (
            /* 하단 추가 버튼 — SB v0.42: 우측 정렬 '추천 자리 추가'(운영자 편성 + 추천) + '{항목} 추가'. 아이콘 없는 같은 모양의 보더 버튼(2026-12-14 사용자).
               최대 개수가 차면 둘 다 비활성(배너 단수형 1 · 복수형 10 · 그 외 FILL_MAX). */
            (() => {
              const addFull = isBanner ? items.filter(itemHasData).length >= (bannerSingle ? 1 : 10) : (fillFull || (progSingle && items.some(itemHasData)));
              const fullTip = progSingle && items.some(itemHasData) ? '혜택프로그램은 하나만 담을 수 있어요. 바꾸려면 담은 혜택을 삭제한 뒤 다시 추가하세요.' : undefined;
              const btn = 'rounded-[8px] border border-[var(--line3)] bg-white px-4 py-2 text-[13px] font-bold text-[var(--ink)] hover:border-[var(--ac)] hover:text-[var(--ac)] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)] disabled:hover:border-[var(--line2)] disabled:hover:text-[var(--ink4)]';
              return (
                <div className="mt-3 flex justify-end gap-2">
                  {recRowMode && <button type="button" disabled={addFull} title={fullTip} onClick={addRecSlot} className={btn}>추천 자리 추가</button>}
                  <button type="button" disabled={addFull} title={fullTip} onClick={() => setLoadForId(APPEND_LOAD)} className={btn}>{itemWord} 추가</button>
                </div>
              );
            })()
          ) : null}
          </div>
          </>
          )}
          {/* CVM 데이터 연동 요청(요청 중분류·나머지 요청 개수·CVM 미제공 목록) UI 제거 — 채우는 방식(운영자 고정+추천)으로 대체(2026-11-25 사용자 요청). */}
  </>);
  return (
    <div className="space-y-3">

      {/* ① 코너 기본 정보(SB 6) — 코너 유형 정보(읽기 전용) + 코너명. 섹션 상태 배지는 코너명 입력 기준. */}
      <Sec n={1} title="코너 기본 정보" defaultOpen={false} badge={<SecStatus done={!!nameVal.trim()} />}>
        {/* 6-1 코너 유형 정보 — 코너 유형 ID → 코너 유형 → 배열·레이아웃 → 운영 규칙(코너 유형 관리 기준값, 빌더에서 변경 불가). */}
        <SubTitle>코너 유형 정보</SubTitle>
        <div className="border-t border-[#dce0e5] text-[14px] [&>div]:min-h-12">
          <div className="grid grid-cols-[120px_minmax(0,1fr)_120px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5]">
            <div className="flex items-center whitespace-nowrap bg-[var(--th)] px-4 py-3 font-medium text-[var(--ink2)]">코너 유형 ID</div>
            <div className="flex min-w-0 items-center border-r border-[#dce0e5] bg-white px-4 py-2.5 font-mono text-[12px] text-[var(--ink3)]">{cornerTypeId}</div>
            <div className="flex items-center whitespace-nowrap bg-[var(--th)] px-4 py-3 font-medium text-[var(--ink2)]">코너 유형</div>
            <div className="flex min-w-0 items-center bg-white px-4 py-2.5"><span className={cornerTypeChipClass(cornerTypeLabel(corner.cornerType))}>{cornerDisp(corner)?.type ?? cornerTypeLabel(corner.cornerType)}</span></div>
          </div>
          <div className="grid grid-cols-[120px_minmax(0,1fr)_120px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5]">
            <div className="flex items-center whitespace-nowrap bg-[var(--th)] px-4 py-3 font-medium text-[var(--ink2)]">배열·레이아웃</div>
            <div className="flex min-w-0 items-center border-r border-[#dce0e5] bg-white px-4 py-2.5 text-[13px] text-[var(--ink)]">{cornerDisp(corner)?.sub ?? (cornerLayoutText(corner.cornerType, corner.layout, corner.layoutDetail) || '—')}</div>
            <div className="flex items-center whitespace-nowrap bg-[var(--th)] px-4 py-3 font-medium text-[var(--ink2)]">운영 규칙</div>
            <div className="flex min-w-0 items-center bg-white px-4 py-2.5 text-[13px] text-[var(--ink)]">{sbSpec?.rule ?? (corner.canPersonal ? '개인화/수동' : '수동')}</div>
          </div>
        </div>
        {/* 6-2 코너명 — 필수 · 18자 이하. 입력을 마치면(blur) 저장. */}
        <SubTitle>코너명</SubTitle>
        <div className="relative">
          <input value={nameVal} maxLength={CORNER_NAME_MAX} onChange={(e) => setNameVal(e.target.value)} onBlur={() => void saveName()} placeholder="코너명을 입력하세요"
            className={cn('h-[38px] w-full rounded-[6px] border bg-white pl-3 pr-14 text-[14px] focus:outline-none', nameVal.trim() ? 'border-[var(--line3)] focus:border-[var(--ac)]' : 'border-[#ea5154]')} />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] tabular-nums text-[var(--ink4)]">{nameVal.length}/{CORNER_NAME_MAX}</span>
        </div>
        {!nameVal.trim() && <p className="mt-1 text-[12px] text-[#ea5154]">코너명을 입력하세요.</p>}
        {/* 코너 속성 섹션 제거(2026-11-30 사용자 요청: 빌더 ① 코너 속성 전부 삭제). */}
      </Sec>

      {/* ② 개인화 구성은 아래 '코너 콘텐츠 설정' 섹션 안으로 이동(2026-11-25 사용자 요청: 구성 방식이 코너 콘텐츠 설정으로 들어가야 함). */}

      {/* ══ 메인 홈 — 다른 유형처럼 운영자 편성 / 운영자 편성+추천 / 구좌 전체 추천 3단(2026-12-06 사용자). 추천 계열이면 추천 엔진 채움 기준(Figma 표) 노출 + 폴백 필수. ══ */}
      {isHome && (<>
        {/* ② 코너 콘텐츠 구성 방식 — 3단 수급 카드. 홈은 세 방식 모두 허용(추천 엔진이 카드를 채우되, 운영자 직접 편성도 가능). */}
        <Sec n={2} title="코너 콘텐츠 구성 방식" hint="추천 카드를 누가·어떻게 채우는지 고릅니다" badge={<SecStatus done={secModeDone} />}>
          {/* 메인 홈 = 구좌 전체 추천만 활성. 운영자 편성·운영자 편성+추천은 비활성(지우지 않고 노출만, 2026-12-06 사용자). */}
          <div className="grid grid-cols-3 gap-2 pb-1">
            {([
              { mode: '운영자 직접', label: '운영자 편성', sub: '운영자가 노출 항목과 순서를 직접 정해요' },
              { mode: '운영자 고정 + 추천', label: '운영자 편성 + 추천', sub: '운영자가 일부를 정하고 나머지는 추천이 채워요' },
              { mode: '전부 추천', label: '구좌 전체 추천', sub: '구좌 전체를 추천이 고객마다 채워요' },
            ] as const).map(({ mode, label, sub }) => {
              const on = fillMode === mode;
              const disabled = mode !== '전부 추천';
              return (
                <button key={mode} type="button" disabled={disabled} title={disabled ? '메인형은 구좌 전체 추천만 쓸 수 있어요' : undefined} onClick={() => { if (!disabled) pickFillMode(mode); }} className={cn('flex h-full flex-col gap-1 rounded-[10px] border px-3 py-2.5 text-left transition', disabled ? 'cursor-not-allowed border-[var(--line2)] bg-[#f6f7f9] opacity-55' : on ? 'border-[var(--ac)] bg-[var(--ac2)]' : 'border-[var(--line2)] bg-white hover:border-[var(--line3)]')}>
                  <span className="flex items-center gap-1.5">
                    <span className={cn('grid h-[16px] w-[16px] shrink-0 place-items-center rounded-full border', on && !disabled ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && !disabled && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                    <span className={cn('text-[13px] font-bold', disabled ? 'text-[var(--ink4)]' : on ? 'text-[var(--ac)]' : 'text-[var(--ink)]')}>{label}</span>
                  </span>
                  <span className="text-[11.5px] leading-[16px] text-[var(--ink3)] [word-break:keep-all]">{sub}</span>
                </button>
              );
            })}
          </div>
        </Sec>

        {/* ③ 코너 콘텐츠 설정 — 다른 코너 유형 ③의 '개인화 기준' 표 자리에 '추천 카드 우선순위' 표를 둔다(2026-12-06 사용자). 로그인 고객은 이 기준(SB v0.41 34438-6234)으로 추천 엔진이 완성본을 채움. */}
        <Sec n={3} title="코너 콘텐츠 설정" hint="노출할 데이터를 설정합니다" badge={<SecStatus done={secFillDone} />}>
          <RecCardPriorityTable />
        </Sec>

        {/* ④ 대체 노출 설정(폴백) — 미노출(홈은 비활성) / 운영자 편성으로 대체. 홈 최상단은 비울 수 없어 폴백 필수. 다른 코너 유형의 ④와 동일(2026-12-06 사용자). */}
        <Sec n={4} title="대체 노출 설정 (폴백)" hint="비로그인·최초 진입·추천 공백 시 노출을 설정합니다">
          <div className="mb-3 flex items-start gap-1.5 rounded-[8px] bg-[#fff8ef] px-3 py-2 text-[12px] leading-relaxed text-[#b67a12]">
            <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>홈 최상단은 비울 수 없어 <b>폴백이 필수</b>예요. <b>비로그인·최초 진입·추천 공백</b>이면 아래에서 고른 방식으로 노출합니다(빌더 미리보기도 이 카드).</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(['운영자 편성으로 대체', '미노출'] as const).map((f) => {
              const on = fb === f;
              const disabled = f === '미노출';
              return (
                <button key={f} type="button" disabled={disabled} onClick={() => { if (!disabled) { setFb(f); onFallbackChange(f); onPreviewFallback(true); } }} className={cn('flex h-full w-full items-start gap-2 rounded-[10px] border px-3 py-2.5 text-left text-[12px] transition', disabled ? 'cursor-not-allowed border-[var(--line2)] bg-[#f6f7f9] opacity-55' : on ? 'border-[#6D28D9] bg-[#f6f3ff]' : 'border-[var(--line2)] bg-white hover:border-[#c9b8ec]')}>
                  <span className={cn('mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border', on && !disabled ? 'border-[#6D28D9] bg-[#6D28D9]' : 'border-[var(--line3)]')}>{on && !disabled && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
                  <span className="min-w-0 flex-1">
                    <b className={cn(disabled ? 'text-[var(--ink4)]' : 'text-[var(--ink)]')}>{f === '미노출' ? '미노출 (기본)' : '운영자 편성으로 대체'}</b>
                    <span className="block text-[var(--ink4)]">{f === '미노출' ? '추천이 비면 이 코너는 노출되지 않아요.' : '추천이 비면 아래 ⑤에 등록한 카드를 대신 노출해요.'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Sec>

        {/* ⑤ 운영자 편성 대체 — 추천이 비면 노출할 폴백 카드를 운영자가 직접 등록. ④에서 '운영자 편성으로 대체'일 때만. 다른 코너 유형의 ⑤ '운영자 편성 대체'와 동일(2026-12-06 사용자). */}
        {fb === '운영자 편성으로 대체' && (
          <Sec n={5} title="운영자 편성 대체" hint="추천이 비면 노출할 폴백 카드를 운영자가 등록합니다">
            <div>
              {/* 상단 타이틀(§8-2) — 선택. 미입력 시 타이틀 없는 카드로 노출. '타이틀 + 추천 카드' 유형만(추천 카드 유형은 입력 없음). */}
              {homeHasTitle && <FormBlock table title="상단 타이틀">
                <FormRow label="상단 타이틀" en="Title">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <textarea rows={2} value={homeTopTitle} maxLength={26} onChange={(e) => setHomeTopTitle(e.target.value.split('\n').slice(0, 2).join('\n'))} placeholder="노출 문구를 입력하세요(최대 2줄)" className="min-w-0 flex-1 resize-none rounded-[6px] border border-[var(--line2)] bg-white px-2 py-1.5 text-[13px] leading-[18px] focus:border-[var(--ac)] focus:outline-none" />
                      <span className="w-11 shrink-0 text-right text-[11px] tabular-nums text-[var(--ink4)]">{homeTopTitle.length}/26</span>
                    </div>
                    <p className="text-[11px] text-[var(--ink4)]">로그인 시 <b>{'{고객명}'}님</b> 자동 노출 · 26자 이하(띄어쓰기 포함) · 최대 2줄 · 미입력 시 타이틀 없는 카드로 노출</p>
                  </div>
                </FormRow>
              </FormBlock>}
              {/* 카드 내 타이틀 */}
              <FormBlock table title="추천 카드">
                <FormRow label="카드 내 타이틀" en="CardTitle">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <textarea rows={2} value={homeCardTitle} maxLength={39} onChange={(e) => setHomeCardTitle(e.target.value)} placeholder="예: 이번 달 데이터 혜택 받기" className="min-w-0 flex-1 resize-none rounded-[6px] border border-[var(--line2)] bg-white px-2 py-1.5 text-[13px] leading-[18px] focus:border-[var(--ac)] focus:outline-none" />
                      <span className={cn('w-11 shrink-0 text-right text-[11px] tabular-nums', homeCardTitle.length > 26 ? 'font-bold text-[#b67a12]' : 'text-[var(--ink4)]')}>{homeCardTitle.length}/39</span>
                    </div>
                    {homeCardTitle.length > 26 && <p className="text-[11px] text-[#b67a12]">권장 26자를 넘었어요. 화면에서 말줄임될 수 있어요.</p>}
                    <p className="text-[11px] text-[var(--ink4)]">최대 39자 · <b>권장 26자</b> · 줄바꿈 가능</p>
                  </div>
                </FormRow>
                {/* 이미지 — 폴백 카드 이미지. 공통 이미지 등록 UI(ImageDropzone, 점선 드롭존 + '+' 로컬 불러오기 + alt). 미등록이면 원장 홈 기본 이미지로 노출(2026-11-30 사용자 요청). */}
                <FormRow label="이미지" en="ImageSrc">
                  <div className="flex flex-col gap-2">
                    <ImageDropzone square img={bannerImg} onPick={() => bannerFileRef.current?.click()} onClear={bannerImg ? () => { setBannerImg(''); setBannerFileName(''); } : undefined} />
                    <input ref={bannerFileRef} type="file" accept="image/*" onChange={onBannerFile} className="hidden" />
                    <input value={bannerAlt} maxLength={100} onChange={(e) => setBannerAlt(e.target.value)} placeholder="대체 텍스트를 입력하세요" className="h-[28px] w-[200px] rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                    <div className="text-[12px] leading-[16px] text-[var(--ink4)]">
                      <p>권장 규격 : 560 × 560 px</p>
                      <p>권장 형식 : JPG, JPEG, PNG, GIF, BMP</p>
                    </div>
                    <p className="text-[11px] text-[var(--ink4)]">미등록 시 원장(EPC) 홈 기본 이미지로 노출됩니다.</p>
                  </div>
                </FormRow>
              </FormBlock>
              {/* 액션 버튼 설정(SB 30510-213721) — 버튼명 · 이동 경로 · 경로 상세 · 이동 방식 4행. */}
              <FormBlock table title="액션 버튼 설정">
                <FormRow label="버튼명" req>
                  <div className="flex items-center gap-1">
                    <input value={homeBtnLabel} maxLength={10} onChange={(e) => setHomeBtnLabel(e.target.value)} placeholder="버튼명을 입력하세요" className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                    <span className="w-11 shrink-0 text-right text-[11px] tabular-nums text-[var(--ink4)]">{homeBtnLabel.length}/10</span>
                  </div>
                </FormRow>
                {/* 이동 경로 — 페이지 / 상품 / 프로모션 / 직접 입력 (라디오) */}
                <FormRow label="이동 경로" req>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-0.5">
                    {HOME_ROUTES.map((r) => { const on = homeRoute === r; return (
                      <button key={r} type="button" onClick={() => { setHomeRoute(r); setRoutePickerOpen(false); setHomeBtnLink(''); }} className="flex items-center gap-1.5">
                        <span className={cn('grid h-[18px] w-[18px] place-items-center rounded-full border transition', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2.5 w-2.5 rounded-full bg-[var(--ac)]" />}</span>
                        <span className={cn('text-[13px] font-bold', on ? 'text-[var(--ink)]' : 'text-[var(--ink4)]')}>{r}</span>
                      </button>
                    ); })}
                  </div>
                </FormRow>
                {/* 경로 상세 — 랜딩 링크 버튼 설정(2211)과 동일 패턴: [🔍 불러오기] + 🔗 편집 입력. 직접 입력은 불러오기 숨김(2026-12-06 사용자: 불러오기 이거랑 맞춰줘). */}
                <FormRow label="경로 상세" req>
                  <div className="relative flex items-center gap-1.5">
                    {homeRoute !== '직접 입력' && (
                      <button type="button" onClick={() => setRoutePickerOpen((o) => !o)} className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[12px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Search className="h-3.5 w-3.5" /> 불러오기</button>
                    )}
                    <div className="flex h-[32px] min-w-0 flex-1 items-center gap-1 rounded-[6px] border border-[var(--line2)] px-2">
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" />
                      <input value={homeBtnLink} onChange={(e) => setHomeBtnLink(e.target.value)} placeholder="예: /benefit/list" className="h-full min-w-0 flex-1 bg-transparent text-[12px] focus:outline-none" />
                    </div>
                    {routePickerOpen && homeRoute !== '직접 입력' && (
                      <div className="absolute left-0 top-[calc(100%+4px)] z-20 w-[220px] overflow-hidden rounded-[8px] border border-[var(--line2)] bg-white py-1 shadow-[0_8px_20px_rgba(0,0,0,0.1)]">
                        <p className="px-3 py-1.5 text-[11px] font-semibold text-[var(--ink4)]">{homeRoute} 불러오기</p>
                        {(ROUTE_SAMPLES[homeRoute] ?? []).map((name) => (
                          <button key={name} type="button" onClick={() => { setHomeBtnLink(name); setRoutePickerOpen(false); }} className={cn('flex w-full items-center px-3 py-2 text-left text-[13px] hover:bg-[var(--th)]', homeBtnLink === name ? 'font-semibold text-[var(--ac)]' : 'text-[var(--ink2)]')}>{name}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </FormRow>
                {/* 이동 방식 — 화면 이동 / 앱 내 브라우저 / 외부 브라우저 (라디오) */}
                <FormRow label="이동 방식" req>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-0.5">
                    {HOME_OPENS.map((o) => { const on = homeOpenMode === o; return (
                      <button key={o} type="button" onClick={() => setHomeOpenMode(o)} className="flex items-center gap-1.5">
                        <span className={cn('grid h-[18px] w-[18px] place-items-center rounded-full border transition', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2.5 w-2.5 rounded-full bg-[var(--ac)]" />}</span>
                        <span className={cn('text-[13px] font-bold', on ? 'text-[var(--ink)]' : 'text-[var(--ink4)]')}>{o}</span>
                      </button>
                    ); })}
                  </div>
                </FormRow>
                <p className="mt-1.5 text-[11px] text-[var(--ink4)]">버튼명 최대 10자 · <b>카드 영역을 선택해도 버튼과 동일한 랜딩</b>으로 이동합니다.</p>
              </FormBlock>
              {/* 추천 질의 — 폴백은 2개 고정(추가·삭제 없음). AI 초안·직접 입력. */}
              <FormBlock table title="추천 질의">
                <p className="mb-2 flex items-start gap-1.5 rounded-[8px] bg-[#f5f1ff] px-3 py-2 text-[11.5px] leading-relaxed text-[#6D28D9]">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>폴백 추천 질의는 <b>{HOME_Q_SHOW}개 고정</b>이에요. 질문당 20자·1줄, 선택 시 AI 대화로 이동.</span>
                </p>
                <div className="space-y-1.5">
                  {homeQueries.slice(0, HOME_Q_SHOW).map((q, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <span className="w-5 shrink-0 text-center text-[12px] tabular-nums text-[var(--ink4)]">{i + 1}</span>
                      <button type="button" title="AI 추천 초안" onClick={() => { const v = RQ_SAMPLES[Math.floor(Math.random() * RQ_SAMPLES.length)]; setHomeQueries((a) => a.map((x, j) => (j === i ? v : x))); }} className="flex h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Sparkles className="h-3 w-3" /> AI</button>
                      <input value={q} maxLength={20} onChange={(e) => setHomeQueries((a) => a.map((x, j) => (j === i ? e.target.value : x)))} placeholder={i === 0 ? '예: 이번 달 통신비 아끼는 법' : '예: 내게 맞는 요금제 추천받기'} className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                      <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-[var(--ink4)]">{q.length}/20</span>
                    </div>
                  ))}
                </div>
              </FormBlock>
            </div>
          </Sec>
        )}
      </>)}

      {/* ② 채우는 방식 — 콘텐츠를 누가·어떻게 채우는지. 채우기(③)·폴백(④)과 분리(2026-11-26 사용자 요청: AS-IS 구조). */}
      {!isHome && showFillMode && (
        <Sec n={2} title="코너 콘텐츠 구성 방식" hint="콘텐츠를 누가·어떻게 채우는지 고릅니다" badge={<SecStatus done={secModeDone} />}>
          {/* 코너 콘텐츠 구성 방식 — 가로 3단 카드(타이틀 + 설명). SB Figma(29898-101143, 2026-11-29). 박스는 텍스트에 딱 붙게 타이트하게. 내부 fillMode 매핑은 유지. */}
          <div className="grid grid-cols-3 gap-2 pb-1">
            {([
              { method: '운영자 편성', mode: '운영자 직접', label: '운영자 편성', sub: '운영자가 노출 항목과 순서를 직접 정해요' },
              { method: 'CVM 데이터 연동', mode: '운영자 고정 + 추천', label: '운영자 편성 + 추천', sub: '운영자가 일부를 정하고 나머지는 추천이 채워요' },
              { method: 'CVM 콘텐츠 연동', mode: '전부 추천', label: '구좌 전체 추천', sub: '구좌 전체를 추천이 고객마다 채워요' },
            ] as const).map(({ method, mode, label, sub }) => {
              const on = fillMode === mode;
              // 퀵메뉴(업무진입형 카테고리 탭)는 '구좌 전체 추천'(자리째 위임) 불가(2026-11-26 사용자 요청).
              // 미션(출석·룰렛) = '여러 출석체크 중 맞는 1개를 보여준다'(단일 노출) → 운영자 편성 ↔ 운영자 편성 + 추천 2택, '전부 추천(구좌 전체 추천)'만 차단. 2026-12-04 사용자 재확정.
              //  '운영자 편성 + 추천' = 껍데기는 운영자가 고정하고 '어떤 출석체크냐(ID)'만 추천이 택1(= 다중 슬롯의 '일부 자리 고정'이 아님).
              // 배너형 = '운영자 편성' + '운영자 편성 + 추천'만 허용, '구좌 전체 추천'만 차단(추천이 순번·소재를 개인화 기준·노출 개수로 채움). 2026-12-03 사용자 요청.
              // 바코드형 = 룰렛처럼 단일 노출 구좌 → '운영자 편성 + 추천' 하나만 활성(2026-12-04 사용자). 그 외는 기존 규칙.
              const blocked = isBarcode
                ? mode !== '전부 추천'  // 바코드형 = 구좌 전체 추천 하나만 활성(2026-12-10 사용자: 메인형과 같다). 운영자 편성·운영자 편성 + 추천은 비활성 노출.
                : (!corner.canPersonal && mode !== '운영자 직접') || (forcePersonal && mode === '운영자 직접') || (isQuickMenu && mode === '전부 추천') || (missionNoFullRec && mode === '전부 추천') || (!recChoiceFull && mode === '전부 추천');
              // 미션(출석·룰렛)은 '미션 1개 통째 노출'이라 설명을 단일 노출 기준으로 재서술(라벨은 공용 유지).
              // 바코드형도 '바코드 1개 노출'이라 미션과 동일하게 재서술(2026-12-04 사용자: 운영자 편성=바코드 택1, 운영자+추천=어떤 바코드인지 추천 택1).
              // 수급 방식 설명은 모든 유형에서 같은 문구(2026-12-14 사용자: 유형마다 달라 한 줄·두 줄로 들쭉날쭉). 유형별 차이는 카드 아래 안내로.
              const sub2 = sub;
              // 못 고르는 카드는 이유를 툴팁으로(흐리게만 보여 왜 안 되는지 알 수 없던 문제, 2026-12-09).
              const blockedWhy = !blocked ? undefined
                : isBarcode ? '바코드형은 구좌 전체 추천만 쓸 수 있어요'
                : (!corner.canPersonal && mode !== '운영자 직접') ? '이 코너 유형은 추천을 쓰지 않아 운영자 편성만 쓸 수 있어요'
                : isQuickMenu ? '퀵메뉴는 구좌 전체 추천을 쓸 수 없어요'
                : missionNoFullRec ? `${missionUnit}형은 1개만 노출해 구좌 전체 추천을 쓸 수 없어요`
                : isBanner ? '배너형은 구좌 전체 추천을 쓸 수 없어요'
                : '구좌 전체 추천은 제휴사형 리스트타입에서만 쓸 수 있어요';
              return (
                <button key={method} type="button" disabled={blocked} title={blockedWhy} onClick={() => { if (!blocked) pickFillMode(mode); }}
                  className={cn('flex h-full flex-col gap-1 rounded-[10px] border px-3 py-2.5 text-left transition', on ? 'border-[#6D28D9] bg-[#f6f3ff]' : 'border-[var(--line2)] bg-white hover:border-[#c9b8ec]', blocked && 'cursor-not-allowed opacity-40')}>
                  <b className="text-[13px] font-bold leading-[17px] text-[var(--ink)] [word-break:keep-all]">{label}</b>
                  <span className="text-[11.5px] leading-[16px] text-[var(--ink3)] [word-break:keep-all]">{sub2}</span>
                </button>
              );
            })}
          </div>
          {forcePersonal && <p className="mt-1.5 text-[11px] text-[#6D28D9]">· 출석체크·룰렛형은 개인화 전용입니다(운영자 편성 불가).</p>}
          {missionNoFullRec && <p className="mt-1.5 text-[11px] leading-relaxed text-[#6D28D9]">· 출석체크·룰렛형은 <b>여러 {missionUnit} 중 고객에게 맞는 1개</b>를 노출하는 구좌예요. 껍데기(코너 대표 이미지·타이틀·액션 버튼)는 운영자가 세팅하고, 기본은 <b>운영자 편성 + 추천</b>(어떤 {missionUnit}를 보여줄지 추천이 택1)이에요. 모두에게 같은 것을 보이려면 <b>운영자 편성</b>으로 1개를 고정하세요.</p>}
        </Sec>
      )}

      {/* ③ 채우기 — 선택한 방식으로 노출할 데이터를 설정. 대체 노출(폴백)은 ④로 아래에. */}
      {!isHome && (src === '운영자 편성' || (isData && !isProfile) || fillForFallback || fillMode === '전부 추천') ? (
        <Sec n={nFillSec} title={forcePersonal ? '연결할 미션' : (fillForFallback && fillMode !== '전부 추천') ? '대체 항목 (추천이 비면 노출)' : (FILL_MODE_SEC_TITLE[fillMode] ?? '채우기')} hint={forcePersonal ? '노출할 미션을 선택합니다' : '노출할 데이터를 설정합니다'} badge={<SecStatus done={secFillDone} />}>

          {/* 바코드형 = 구좌 전체 추천 — 타이틀·이미지·버튼·바코드까지 추천으로 받는다는 걸 적어 둔다(2026-12-10 사용자: 메인형과 같게). */}
          {isBarcode && (
            <p className="mb-3 flex items-start gap-1.5 rounded-[8px] bg-[#f5f1ff] px-3 py-2 text-[12px] leading-relaxed text-[#6D28D9]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>바코드형은 <b>구좌 전체 추천</b>이에요. <b>코너 타이틀, 코너 대표 이미지, 랜딩 버튼, 어떤 바코드인지</b>까지 추천이 고객마다 채워요. 운영자는 추천이 비었을 때의 대체 노출(폴백)만 설정합니다.</span>
            </p>
          )}
          {/* 미션 연결(출석체크·룰렛)의 '모두에게 보여줄 미션 1개' 선택은 컴포넌트 탭(fillContentEl) 안으로 이동(2026-12-04 사용자 요청). */}

          {/* ── 컴포넌트(요소) 영역 — 개인화 기준 위 박스(네모)는 제거(2026-12-03 사용자 요청). 타이틀만 두고 바깥 박스 없음. '전부 추천'은 운영자 콘텐츠 없음. ── */}
          <div>
          {/* 전부 추천(구좌 전체 추천) — ③에는 아이템을 노출하지 않는다. 대체 항목은 ④ 아래 ⑤ '운영자 편성 대체' 섹션으로 분리(2026-11-30 사용자 요청: ④에서 대체 선택 시 ③가 바뀌지 않고 ⑤에 카드가 생김). */}
          {forcePersonal || (showFillMode && fillMode === '전부 추천') ? null : isRecQuery ? (
          /* ── 추천 질의어 — 운영자가 풀(최대 20개)을 등록, 개인화가 고객마다 맞춤(FO 최대 2개 노출). SB [홈]유형(2026-11-26 사용자 요청). ── */
          <div>
            <p className="mb-3 flex items-start gap-1.5 rounded-[8px] bg-[#f5f1ff] px-3 py-2 text-[12px] leading-relaxed text-[#6D28D9]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>질의어를 <b>여러 개(최대 {RQ_MAX}개) 등록</b>해 두면, <b>개인화 On</b> 시 고객마다 맞춤으로 골라 <b>최대 2개</b>를 노출해요(질문당 20자·1줄). <b>Off</b>면 입력한 순서대로. 선택 시 AI 대화로 이동해 답변을 제공해요.</span>
            </p>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[var(--ink3)]">등록 질의어 <span className="text-[var(--ac)]">{rqList.filter((q) => q.trim()).length}</span><span className="text-[var(--ink4)]">/{RQ_MAX}</span> <span className="font-normal text-[var(--ink4)]">· 개인 맞춤 풀</span></span>
              <button type="button" onClick={() => { const picks = [...RQ_SAMPLES].sort(() => Math.random() - 0.5).slice(0, RQ_SEED); setRqList(picks); syncRecQuery(picks); onToast(`AI가 추천 질의어 ${picks.length}개를 생성했어요`); }}
                className="inline-flex h-[30px] items-center gap-1 rounded-[6px] border border-[#cfd2ff] bg-[var(--ac2)] px-2.5 text-[12px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Sparkles className="h-3.5 w-3.5" /> AI로 풀 채우기</button>
            </div>
            <div className="space-y-1.5">
              {rqList.map((q, i) => (
                <div key={i} className="flex items-center gap-1">
                  <span className="w-5 shrink-0 text-center text-[12px] tabular-nums text-[var(--ink4)]">{i + 1}</span>
                  <button type="button" title="AI 추천으로 채우기" onClick={() => { const v = RQ_SAMPLES[Math.floor(Math.random() * RQ_SAMPLES.length)]; const next = [...rqList]; next[i] = v; setRqList(next); syncRecQuery(next); }}
                    className="flex h-[32px] shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#cfd2ff] bg-[var(--ac2)] px-2 text-[11px] font-semibold text-[var(--ac)] hover:bg-[#e6e8ff]"><Sparkles className="h-3 w-3" /> AI</button>
                  <input value={q} maxLength={20} onChange={(e) => { const next = [...rqList]; next[i] = e.target.value; setRqList(next); syncRecQuery(next); }}
                    placeholder="추천 질의어를 입력해 주세요" className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[var(--line2)] bg-white px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
                  <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-[var(--ink4)]">{q.length}/20</span>
                  <button type="button" title="삭제" disabled={rqList.length <= 1} onClick={() => { const next = rqList.filter((_, j) => j !== i); setRqList(next); syncRecQuery(next); }}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-[6px] text-[var(--ink4)] hover:bg-[#fff0f1] hover:text-[var(--bad)] disabled:opacity-30"><X className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
            {rqList.length < RQ_MAX && (
              <button type="button" onClick={() => { const next = [...rqList, '']; setRqList(next); }}
                className="mt-2 inline-flex h-[32px] items-center gap-1 rounded-[6px] border border-dashed border-[#cfd2ff] px-3 text-[12px] font-semibold text-[var(--ac)] hover:bg-[var(--ac2)]"><Plus className="h-3.5 w-3.5" /> 질의어 추가</button>
            )}
            {/* 노출 개수(최소~최대) — 개인화가 고객마다 이 범위로 노출. FO는 독립 칩이라 최대 2개 권장(2026-11-26 사용자 요청). */}
            <div className="mt-4 border-t border-[var(--line2)] pt-3">
              <p className="mb-1.5 text-[13px] font-bold text-[var(--ink2)]">노출 개수 <span className="font-normal text-[var(--ink4)]">· 고객마다 개인 맞춤으로 노출</span></p>
              <div className="flex items-center gap-2 text-[13px]">
                <span className="text-[var(--ink3)]">최소</span>
                <Stepper value={rqMin} min={1} max={rqMax} onChange={(v) => setRqMin(v)} />
                <span className="text-[var(--ink4)]">~</span>
                <span className="text-[var(--ink3)]">최대</span>
                <Stepper value={rqMax} min={rqMin} max={2} onChange={(v) => setRqMax(v)} />
                <span className="ml-1 text-[12px] text-[var(--ink4)]">개 노출 (독립 칩, 최대 2개)</span>
              </div>
            </div>
          </div>
          ) : isChip ? quickMenuFillEl : fillContentEl}
          {/* 퀵메뉴 '불러오기'(열기방식 조회) → 메뉴 관리(전체메뉴) 리스트 모달. 판매 카탈로그가 아니라 메뉴 트리에서 고른다(2026-12-03 사용자 요청). */}
          {isChip && loadForId && (
            <MenuLoadModal onClose={() => setLoadForId(null)} existingNames={new Set(items.filter((x) => x.id !== loadForId).map((x) => x.label).filter(Boolean))}
              onAdd={(pages) => { addFromCatalog(pages.map((p) => ({ key: p.id, title: p.name, brand: '', imageUrl: chipIconForLabel(p.name), price: null, badge: null, landing: p.url }))); onToast(`${pages.length}개 담음`); }} />
          )}
          {/* 퀵메뉴 '직접' 행 아이콘 = 로컬(PC) 이미지 등록용 숨은 파일 입력(2026-12-03 사용자). */}
          {isChip && <input ref={iconFileRef} type="file" accept="image/*" onChange={onIconFile} className="hidden" />}
          </div>
          {/* 개인화(추천) 설정 — '운영자 고정 + 추천' 또는 '전부 추천'일 때. 위 '불러오기(추가)' 블록과 붙지 않게 상단 간격. 출석체크·룰렛(미션)은 '연결할 미션'으로 채우므로 이 영역 제외(2026-11-30 사용자 요청). 퀵메뉴는 전용 블록(quickMenuFillEl)에서 추천 개수까지 처리하므로 이 공용 개인화 box 제외(2026-12-03 SB v0.41).
              코너 카드/컴포넌트 탭이 있으면 '컴포넌트' 탭에서만(= 컴포넌트 리스트 아래) 노출하고 '코너 카드' 탭에는 숨긴다(2026-12-03 사용자 요청: 개인화 기준·추천 개수는 코너 카드에 안 뜨고 컴포넌트 밑으로). 탭이 없는 유형은 항상 노출. */}
          {/* '전부 추천'(구좌 전체 추천)은 코너 카드/컴포넌트 탭과 무관하게 개인화 박스(후보 코너 유형·추천 개수)를 항상 노출 — 탭 게이트에 가려 '코너 여러 개 선택' UI가 사라지던 버그(2026-12-03 사용자 요청). 운영자 편성+추천만 '컴포넌트' 탭에서(운영자 고정 리스트 아래). */}
          {fillMode !== '운영자 직접' && !forcePersonal && !isChip && (fillMode === '전부 추천' || !((hasCornerTitle || hasButtonText || availOptions.length > 0 || isBarcode) && !cardOnly && fillTab === '코너')) && (
          /* 개인화(추천) 설정도 '운영자 고정 항목'과 짝을 맞춰 하나의 박스로 묶음(개인화 기준·추천 개수 등). 2026-12-03 사용자 요청. */
          <div className={cn('mb-4 mt-4 rounded-[12px] border border-[var(--line2)] bg-white p-4')}>
            {/* 안내문구(Sparkles 설명문) 제거 — 2026-12-03 사용자 요청: 쓸데없는 설명문 다 지움. */}
            {/* 추천 정보 원장 — 어디서 고객 개인정보를 받아 추천하나(CVM/C360/데이터실). MLS 제외(2026-11-30 사용자 요청). 퀵메뉴 제외(자체 6+6 규칙). */}
            {/* 추천 정보 원장(CVM/C360/데이터실) 선택 UI 제거 — 2026-12-03 사용자 요청. 원장 분배는 CVM 협의 사항이라 빌더에서 나누지 않는다. */}
            {/* 퀵메뉴(12칸 고정 + 교체) 개인화 규칙 — 2번 고정 · 개인화 노출 최대 5(수신 6) · 후순위 교체 · 추천 0이면 전부 운영자(2026-11-30 사용자 확정). */}
            {isQuickMenu && (
            <div className="mb-3 rounded-[8px] border border-[#e8ddff] bg-white px-3 py-2.5 text-[12px] leading-relaxed text-[var(--ink2)]">
              <p className="mb-1.5 flex items-center gap-1.5 font-bold text-[#6D28D9]"><Lock className="h-3.5 w-3.5" /> 퀵메뉴 개인화 규칙</p>
              <ul className="space-y-1 text-[11.5px]">
                <li className="flex gap-1.5"><span className="shrink-0 font-bold text-[#6D28D9]">·</span><span>노출은 항상 <b>12칸 고정</b> — 운영자 편성이 기본값이고, 추천이 그 <b>값을 교체</b>해요(빈칸 보충 아님).</span></li>
                <li className="flex gap-1.5"><span className="shrink-0 font-bold text-[#6D28D9]">·</span><span><b>2번 자리는 항상 고정</b>입니다 — 추천이 들어와도 교체되지 않아요(프로모션 보장).</span></li>
                <li className="flex gap-1.5"><span className="shrink-0 font-bold text-[#6D28D9]">·</span><span>추천은 운영 등록 메뉴 중 <b>맨 후순위부터</b> 교체 — 개인화는 <b>최대 5칸</b> 노출(2번 제외).</span></li>
                <li className="flex gap-1.5"><span className="shrink-0 font-bold text-[#6D28D9]">·</span><span>추천은 <b>최대 6개 수신</b>(2번 고정 메뉴와 겹칠 수 있어 여유 1) → 실 교체는 5칸 이하.</span></li>
                <li className="flex gap-1.5"><span className="shrink-0 font-bold text-[#6D28D9]">·</span><span>추천이 <b>없으면</b> 교체 없이 <b>12칸 전부 운영자 편성</b>으로 노출돼요.</span></li>
              </ul>
            </div>
            )}
            {/* 후보 코너 유형 블록은 코너 구성 목록의 '추천 자리' 묶음으로 옮겼다(2026-12-10 사용자: 1안). 여기 '구좌 전체 추천'은 이 코너를 통째로 추천에 맡기는 한 가지 뜻만 남는다. 저장돼 있던 perso.types 값은 지우지 않고 둔다. */}
            {/* 추천 범위(2026-12-10 사용자: 2안) — 혜택형 '구좌 전체 추천'의 두 경우를 여기서 고른다. ① 이 코너 그대로 넘김 ② 후보 코너 유형 여러 개 중 추천이 고름.
                미리보기는 어느 쪽이든 '추천 구좌' 하나만 보인다(후보를 전부 그리지 않는다). 퀵메뉴는 아이템 추천이라 대상 아님. */}
            {isBenefitType && fillMode === '전부 추천' && (
            <div className="pt-8 first:pt-0">
              <SubTitle>추천 범위</SubTitle>
              <div className="grid grid-cols-2 gap-2 px-0.5 py-2.5">
                {([
                  ['self', '이 코너 그대로', `${cornerDisp(corner) ? `${cornerDisp(corner)!.type} ${cornerDisp(corner)!.sub}` : '이 코너'} 구좌를 통째로 추천에 넘겨요`],
                  ['pool', '후보 유형 중에서 선택', '코너 유형을 여러 개 담아 두면 추천이 그중 하나를 골라 이 자리에 보여줘요'],
                ] as const).map(([v, label, desc]) => {
                  const on = persoScope === v;
                  return (
                    <button key={v} type="button" onClick={() => setPersoScope(v)}
                      className={cn('flex items-start gap-2 rounded-[8px] border px-3 py-2.5 text-left transition', on ? 'border-[var(--ac)] bg-[#f6f3ff]' : 'border-[var(--line2)] bg-white hover:border-[var(--line3)]')}>
                      <span className={cn('mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border', on ? 'border-[var(--ac)]' : 'border-[var(--line3)]')}>{on && <span className="h-2 w-2 rounded-full bg-[var(--ac)]" />}</span>
                      <span className="min-w-0">
                        <span className={cn('block text-[13px] font-bold', on ? 'text-[var(--ac)]' : 'text-[var(--ink)]')}>{label}</span>
                        <span className="mt-0.5 block text-[12px] leading-[17px] text-[var(--ink3)] [word-break:keep-all]">{desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            )}
            {/* 후보 코너 유형 — 추천 범위 '후보 유형 중에서 선택'일 때만. 담은 유형 중 추천이 하나를 고른다. */}
            {isBenefitType && fillMode === '전부 추천' && persoScope === 'pool' && (
            <div className="pt-4">
              <SubTitle desc={`· ${persoTypes.length}`}>후보 코너 유형</SubTitle>
              <div className="px-0.5 py-2.5">
                {persoTypes.length === 0 ? (
                  <p className="mb-2 rounded-[8px] border border-dashed border-[var(--line3)] bg-white px-3 py-3 text-center text-[12px] text-[var(--ink4)]">아직 담은 후보가 없어요. 아래에서 후보 유형을 불러오세요.</p>
                ) : (
                  <ul className="mb-2 space-y-1.5">
                    {persoTypes.map((id, i) => {
                      const t = BENEFIT_TYPE_LIST.find((x) => x.typeId === id);
                      if (!t) return null;
                      const img = sbPreviewSrc(t.mid, t.layout);
                      const d = cornerTypeDisplay('혜택형', t.mid, t.layout);
                      return (
                        <li key={id} className="flex items-center gap-2 rounded-[8px] border border-[var(--line2)] bg-white px-2 py-1.5">
                          <span className="shrink-0 text-[11px] font-bold tabular-nums text-[var(--ink5)]">{i + 1}</span>
                          <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-[5px] bg-[var(--th)]">
                            {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt={t.name} className="h-full w-full object-cover object-top" /> : <LayoutGrid className="h-3.5 w-3.5 text-[var(--ink5)]" />}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[var(--ink2)]">{d.type} · {d.sub}</span>
                          <button type="button" aria-label="후보 제거" onClick={() => setPersoTypes((a) => a.filter((x) => x !== id))} className="grid h-5 w-5 shrink-0 place-items-center rounded-[5px] text-[var(--ink4)] hover:bg-[var(--th)] hover:text-[var(--ink2)]"><X className="h-3 w-3" /></button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <button type="button" onClick={() => setPersoPickerOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-[#c9b8ec] bg-white px-2 py-2 text-[12px] font-semibold text-[#6D28D9] transition hover:bg-[#faf7ff]">
                  <Plus className="h-3.5 w-3.5" /> 후보 유형 불러오기
                </button>
              </div>
            </div>
            )}
            {isBenefitType && fillMode === '전부 추천' && <div aria-hidden className="h-8" />}
            {/* 개인화 기준(대분류) — 복수 선택. 코너 유형(중분류)마다 다름(SKT NC_정보 분류 시트). 운영자가 복수로 제안 → CVM이 조정(2026-11-26). '옵션'→'기준' 워딩 통일(2026-12-01). */}
            {/* 개인화 기준 = 대타이틀(불릿 없음) + 표. 안내문구 없이 표만(2026-12-03 사용자). 가로 3단, 행 눌러 복수 선택. */}
            <SubTitle desc={`· ${persoCats.length}`}>개인화 기준</SubTitle>
            <div className="border-t border-[var(--line2)]">
              {/* 헤더 */}
              <div className="grid grid-cols-[132px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-[var(--th)] px-1 py-2.5 text-[14px] font-semibold tracking-[-0.1px] text-[var(--ink2)]">
                <span>개인화 옵션</span><span>세부 개인화 항목</span><span>구체적인 데이터 예시</span>
              </div>
              {persoOpts.map(({ category, items }) => {
                const on = persoCats.includes(category);
                return (
                  <button key={category} type="button" onClick={() => togglePersoCat(category)}
                    className="group grid w-full grid-cols-[132px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-white px-1 py-3 text-left transition hover:bg-[var(--th)]">
                    {/* 개인화 옵션(대분류) — 체크 + 이름 (체크박스는 첫 줄과 정렬) */}
                    <span className={cn('flex items-start gap-2 text-[14px] font-semibold leading-[20px] [word-break:keep-all]', on ? 'text-[#6D28D9]' : 'text-[var(--ink2)]')}>
                      <span className={cn('grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border transition', on ? 'border-[#6D28D9] bg-[#6D28D9] text-white' : 'border-[var(--line3)] bg-white text-transparent group-hover:border-[#c9b8ec]')}>
                        {on && <Check className="h-3 w-3" />}
                      </span>
                      {category.replace(' 기반', '')}
                    </span>
                    {/* 세부 개인화 항목 — 항목별 한 줄 */}
                    <span className="flex flex-col gap-1 text-[14px] leading-[20px] text-[var(--ink2)] [word-break:keep-all]">
                      {items.map((it) => <span key={it.label}>{it.label}</span>)}
                    </span>
                    {/* 구체적인 데이터 예시 — 항목별 한 줄(세부 항목과 행 정렬) */}
                    <span className="flex flex-col gap-1 text-[14px] leading-[20px] text-[var(--ink4)] [word-break:keep-all]">
                      {items.map((it) => <span key={it.label}>{it.ex}</span>)}
                    </span>
                  </button>
                );
              })}
            </div>
            {/* 단수형 배너는 노출 자리가 1개뿐이라 추천 개수(최소~최대)가 의미 없음 → 숨김(2026-12-03 사용자 요청). */}
            {/* 바코드형은 멤버십 바코드 1개 택1 노출이라 추천 개수가 의미 없음 → 제거(2026-12-04 사용자 요청: 막지 말고 그냥 지움). */}
            {recRowMode && (() => {
              const n = items.filter((x) => x.rec).length;
              return (
                <FormBlock title="추천 개수">
                  <FormRow label="추천 자리">
                    <div className="flex items-center gap-2 text-[13px]">
                      <span className={cn('inline-flex h-[26px] items-center rounded-[6px] px-2.5 text-[13px] font-bold tabular-nums', n > 0 ? 'bg-[#f1ecff] text-[#6D28D9]' : 'bg-[var(--th)] text-[var(--ink4)]')}>{n}자리</span>
                      <span className="text-[12px] text-[var(--ink4)]">{n > 0 ? '위 컴포넌트의 추천 자리 수를 그대로 써요' : "위에서 '추천 자리 추가'로 만들어 주세요"}</span>
                    </div>
                  </FormRow>
                </FormBlock>
              );
            })()}
            {/* 구좌 전체 추천 = 노출 개수 입력 없음 — 개수는 추천이 고른 코너 유형의 '노출 개수 범위'를 따른다(CLAUDE.md 2.3: 콘텐츠 연동은 구좌만 위임·요청 단계는 데이터 연동만 / PI-DSP-CMP-003: 최대 노출 개수는 코너 유형 소유). 2026-12-09 사용자 확인. */}
            {fillMode === '전부 추천' && !isBarcode && !(isBenefitType && persoScope === 'self') && (
              <FormBlock title="노출 개수">
                <p className="px-0.5 text-[13px] text-[var(--ink3)]">{isBenefitType && persoScope === 'pool' ? '노출 개수는 추천이 고른 코너 유형의 범위를 따라요.' : '노출 개수는 이 코너 유형의 범위를 따라요.'}</p>
              </FormBlock>
            )}
            {/* 출석체크 = 미션 1개만 노출 → 추천 개수 입력 없이 1개 고정으로 표시(2026-12-09 사용자). */}
            {/* 룰렛형은 추천 개수 항목 자체가 없다 → 블록을 두지 않는다(2026-12-09 사용자: '저건 추천 개수 없지 않나'). */}
            {fillMode !== '전부 추천' && isMission && !isRoulette && (
              <FormBlock title="추천 개수">
                <FormRow label="추천 개수">
                  <div className="flex items-center gap-2 text-[13px]">
                    <b className="font-bold tabular-nums text-[var(--ink)]">1개</b>
                    <span className="text-[12px] text-[var(--ink4)]">(고정) · {missionUnit} 1개만 노출하는 코너예요</span>
                  </div>
                </FormRow>
                {/* 출석체크 콘텐츠(SB v0.41 출석체크 9-1·9-2) — 운영자가 정하지 않는 값의 출처만 조회 전용으로 보여준다(2026-12-14). */}
                <FormRow label="출석체크 콘텐츠">
                  <p className="text-[12px] leading-relaxed text-[var(--ink3)]">오늘은 6번째 칸에 고정돼요. 일주일 출석 기록과 현재 요일은 API에서 받아요. <span className="text-[var(--ink4)]">(조회 전용)</span></p>
                </FormRow>
              </FormBlock>
            )}
            {/* 구좌 전체 추천 + '이 코너 그대로' = 이 코너의 노출 개수를 운영자가 정한다(2026-12-10 사용자). '후보 유형 중에서 선택'은 고른 유형의 범위를 따르므로 위 안내만. */}
            {(fillMode !== '전부 추천' || (isBenefitType && persoScope === 'self')) && !recRowMode && !isBarcode && !isMission && (  /* 배너형 단수·복수 모두 추천 개수(기본 1~3, SB v0.41 배너 10-2, 2026-12-14) */
            <FormBlock title={fillMode === '전부 추천' ? '노출 개수' : '추천 개수'}>
              <FormRow label="최소 ~ 최대" req>
                <div className="flex items-center gap-2 text-[13px]">
                  <Stepper value={persoMin} min={1} max={persoMax} onChange={(v) => setPersoMin(v)} />
                  <span className="text-[var(--ink4)]">~</span>
                  <Stepper value={persoMax} min={persoMin} max={isBanner ? 10 : 5} onChange={(v) => setPersoMax(v)} />
                  <span className="ml-1 text-[12px] text-[var(--ink4)]">{fillMode === '전부 추천' ? '개 노출' : '자리 추천'}</span>
                </div>
              </FormRow>
              <p className="mt-1.5 px-0.5 text-[11px] leading-relaxed text-[var(--ink4)]">추천 결과가 <b>최소 {persoMin}개 미만</b>이면 코너를 노출하지 않고 <b className="text-[#6D28D9]">④ 대체 노출(폴백)</b> 규칙을 따릅니다.</p>
            </FormBlock>
            )}
            {/* 노출 개수 요약(보라색 '후보 → 개인화 기준 → 노출' 파이프라인 pill) 제거 — UI가 복잡하다는 사용자 요청(2026-12-03). 값은 위 스테퍼·개인화 기준·후보 코너 유형에서 이미 보인다. */}
            {persoPickerOpen && (
              /* 후보 유형 불러오기 = '코너 추가'와 동일한 모달(LoadCornerModal). 개인화 가능 + '현재 코너와 같은 유형'만(혜택=혜택형만, 상품=상품형만, 2026-11-30 사용자 요청). LibCorner.id = `benefit-${typeId}` → 선택 결과를 후보 typeId로 환원. */
              <LoadCornerModal
                corners={libCorners.filter((c) => c.canPersonal && cornerTypeLabel(c.cornerType) === cornerTypeLabel(corner.cornerType)
                  // 출석체크형·룰렛형(미션 참여 정보)·바코드형(런타임 발급)은 '구좌 전체 추천' 후보에서 제외 — 콘텐츠 추천 대상이 아니다(2026-12-04 사용자 요청).
                  && !/출석|룰렛|바코드/.test(`${c.subType ?? ''} ${c.layout ?? ''} ${c.layoutDetail ?? ''}`))}
                targetZone="personal"
                title="후보 유형 추가"
                addLabel="후보로 담기"
                initialPicked={persoTypes.map((id) => `benefit-${id}`)}
                onToast={onToast}
                onClose={() => setPersoPickerOpen(false)}
                onAdd={(cs) => {
                  const ids = cs.map((c) => (c.id.startsWith('benefit-') ? c.id.slice('benefit-'.length) : '')).filter(Boolean);
                  setPersoTypes(ids); setPersoPickerOpen(false); onToast(`후보 유형 ${ids.length}개를 담았어요`);
                }} />
            )}
          </div>
          )}
        </Sec>
      ) : isProfile ? (
        <Sec n={nFillSec} title="프로필 항목">
          <div className="mb-2 flex items-start gap-1.5 rounded-[8px] bg-[#eef2ff] px-3 py-2 text-[12px] leading-relaxed text-[#2e4fd6]">
            <span className="mt-0.5">ⓘ</span><span><b>고객명·휴대폰 번호·프로필 이미지</b>는 고객 정보로 자동 표시(@me)됩니다. 아래 문구만 설정하세요.</span>
          </div>
          <label className="mb-2 block">
            <span className="mb-1 block text-[11px] font-semibold text-[var(--ink3)]">타이틀 <span className="font-normal text-[var(--ink4)]">CornerTitle · 예: 내 정보</span></span>
            <input value={cornerTitleVal} onChange={(e) => { setCornerTitleVal(e.target.value); onPreviewPatch({ mainTitle: e.target.value || 'CornerTitle' }); }} placeholder="예: 내 정보" className="h-[32px] w-full rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
          </label>
          <label className="mb-2 block">
            <span className="mb-1 block text-[11px] font-semibold text-[var(--ink3)]">서브 타이틀 <span className="font-normal text-[var(--ink4)]">ButtonText · 예: 프로필·가입현황</span></span>
            <input value={buttonTextVal} onChange={(e) => { setButtonTextVal(e.target.value); onPreviewPatch({ subTitle: e.target.value || 'ButtonText' }); }} placeholder="예: 프로필·가입현황" className="h-[32px] w-full rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
          </label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-[8px] bg-[var(--th)] px-3 py-2 text-[11px] text-[var(--ink3)]">
            <span className="font-semibold">고객 정보 자동</span>
            <span className="rounded-[4px] bg-white px-1.5 py-0.5">프로필 이미지</span>
            <span className="rounded-[4px] bg-white px-1.5 py-0.5">고객명</span>
            <span className="rounded-[4px] bg-white px-1.5 py-0.5">휴대폰 번호</span>
            <span className="text-[var(--ink4)]">— @me 바인딩</span>
          </div>
        </Sec>
      ) : isHome ? null : (
        <Sec n={nFillSec} title={FILL_MODE_SEC_TITLE[fillMode] ?? '구좌 전체 추천'} help>
          <p className="rounded-[8px] bg-[var(--ac2)] px-3 py-2.5 text-[12px] leading-relaxed text-[var(--ink2)]">
            <b className="text-[var(--ac)]">구좌 전체 추천</b> = 자리(구좌)만 넘깁니다. 이미지·문구·랜딩까지 <b>추천이 완성본을 내려주고</b> 전시 어드민은 받은 그대로 노출합니다. 별도 요청 범위(③) 설정은 없습니다.
          </p>
        </Sec>
      )}

      {/* ③ 대체 노출 설정(폴백) — 추천을 쓸 때(CVM 수급 또는 전부 추천)만 노출. 코너 콘텐츠 설정(②) '아래'(2026-11-25·2026-11-26 사용자 요청). 홈형은 전용 ②/③에서 처리. */}
      {/* 퀵메뉴형 + 운영자 편성+추천은 ④ 폴백 생략(추가 퀵메뉴가 자체 폴백) — 다른 코너는 유지(2026-12-03 사용자). */}
      {!isHome && (isCvmSrc || fillMode === '전부 추천') && (() => {  /* 퀵메뉴도 폴백 라디오 노출(SB v0.41 퀵메뉴 11, 2026-12-14) */
        const emptyWord = '추천이 비면';
        return (
        <Sec n={nFallback} title="대체 노출 설정 (폴백)" hint="추천이 없을 때 대체 노출을 설정합니다">
          <div className="grid grid-cols-2 gap-2">
            {(['운영자 편성으로 대체', '미노출'] as const).map((f) => {
              const on = fb === f;
              return (
                <button key={f} type="button" onClick={() => { setFb(f); onFallbackChange(f); onPreviewFallback(true); }} className={cn('flex h-full w-full items-start gap-2 rounded-[10px] border px-3 py-2.5 text-left text-[12px] transition', on ? 'border-[#6D28D9] bg-[#f6f3ff]' : 'border-[var(--line2)] bg-white hover:border-[#c9b8ec]')}>
                  <span className={cn('mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border', on ? 'border-[#6D28D9] bg-[#6D28D9]' : 'border-[var(--line3)]')}>{on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
                  <span className="min-w-0 flex-1">
                    <b className="text-[var(--ink)]">{f === '미노출' ? '미노출 (기본)' : '운영자 편성으로 대체'}</b>
                    <span className="block text-[var(--ink4)]">{f === '미노출' ? `${emptyWord} 이 코너는 노출되지 않아요.` : (isChip ? `${emptyWord} 12칸 모두 운영자 편성(고정·추가 퀵메뉴)으로 노출해요.` : (fallbackToFifth || isMission) ? `${emptyWord} 아래 ‘운영자 편성 대체’에 등록한 카드를 대신 노출해요.` : `${emptyWord} 위 ‘대체 항목’에 등록한 운영자 편성을 대신 노출해요.`)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Sec>
        );
      })()}

      {/* ⑤ 운영자 편성 대체 — 구좌 전체 추천이 비었을 때 노출할 카드를 운영자가 직접 등록. ④에서 '운영자 편성으로 대체'를 고르면 ③(구좌 전체 추천)를 바꾸지 않고 여기 ⑤에 카드가 생긴다(2026-11-30 사용자 요청). items 상태 공유 → 미리보기 폴백에 반영. */}
      {!isHome && fb === '운영자 편성으로 대체' && (fallbackToFifth || (isMission && isCvmSrc)) && (
        <Sec n={nFallback + 1} title="운영자 편성 대체" hint="추천이 비면 노출할 콘텐츠를 운영자 편성으로 등록합니다">
          <p className="mb-3 flex items-start gap-1.5 rounded-[8px] bg-[#fff8ef] px-3 py-2 text-[12px] leading-relaxed text-[#b67a12]">
            <UserCog className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>추천 응답이 비면 <b>아래 등록한 운영자 편성</b>을 대신 노출해요. 위 코너 콘텐츠 설정과는 따로 저장됩니다.</span>
          </p>
          {/* 혜택 리스트·캐러셀·배너·출석·룰렛 = ③과 따로 관리하는 대체 세트(2026-12-14). 바코드형은 ③에 운영자 입력이 없어 기존 편집 UI 그대로. */}
          {(isBenefitFill || isBanner || isMission) ? fallbackSetEl : fillContentEl}
        </Sec>
      )}

      {/* ⑥ 출처(컴포넌트/데이터 출처) 섹션 제거 — 2026-11-19 사용자 요청. 값·로직은 상단 수급(②)·채우기(③)로 충분. */}
    </div>
  );
}

/* 코너 칩 카드(존 밴드 내부) — 이미지2: 드래그·이름·복사/삭제·유형/레이아웃·고정 토글 */
/* 코너 순서 변경 행(order3 레퍼런스) — 드래그·번호·이름·유형칩 + 노출 토글 + 삭제. */
function CornerChip({ c, no, selected, on, isPersonal, onToggleOn, onSelect, onDelete, onToast }: { c: PCorner; no: number; selected: boolean; fixed: boolean; on: boolean; isPersonal: boolean; onToggleOn: () => void; onSelect: () => void; onToggleFixed: () => void; onDelete: () => void; onToast: (m: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.templateCornerId });
  const style = { transform: CSS.Transform.toString(transform), transition };
  // 혜택형 코너는 이름이 이미 '{중분류} · {배열}'(예: 제휴사형 · 리스트형)이라, 하단에 베이스 혜택·오퍼형 배열(세로형(카테고리형) 등)을 또 띄우면 혼란 → 숨긴다(2026-11-26 사용자 요청). 실제 cornerType은 '혜택·오퍼형'(cornerTypeLabel→혜택형)이라 라벨 기준으로 판정.
  // 구좌 전체 추천(= CVM 콘텐츠 연동) 코너는 '자리째 추천에 위임'이라 구체 유형(제휴사형 리스트형)을 드러내지 않고 '추천 구좌'로만 표기(2026-11-26 사용자 요청).
  // 홈형(추천카드)은 구좌 전체 추천이어도 '추천 구좌' 빈 슬롯 라벨로 표기하지 않는다 — 전용 카드(2026-11-30 사용자 요청).
  const isRecSlot = isRecSlotCorner(c);  // 메인형·바코드형·혜택형 '이 코너 그대로'는 제외(2026-12-10)
  const contentIssues = cornerContentIssues(c);
  const layoutText = isRecSlot || cornerTypeLabel(c.cornerType) === '혜택형' ? '' : cornerLayoutText(c.cornerType, c.layout, c.layoutDetail);
  // 이름에 '유형 · ' 접두가 붙은 자동생성 코너는 접두를 떼어 '배열(레이아웃)'만 제목으로(유형은 아래 칩으로만). 2026-11-05 사용자 요청.
  const typePrefix = `${c.cornerType} · `;
  // 추천형(홈형)은 자동 이름('홈형 · 타이틀 + 추천 카드')이면 다른 유형처럼 '추천형_타이틀+추천카드타입'으로(2026-12-14 사용자).
  const homeAuto = c.cornerType === '홈형' ? cornerNameDisp(c) : undefined;
  const displayName = isRecSlot ? '추천 구좌' : homeAuto ?? (c.name.startsWith(typePrefix) ? (c.cornerType === '바코드형' ? '바코드형' : c.name.slice(typePrefix.length)) : cornerNameDisp(c));
  return (
    <div ref={setNodeRef} style={style} id={`chip-${c.id}`} onClick={onSelect}
      className={cn('cursor-pointer rounded-[6px] border bg-white px-2 py-2.5 transition', // SB Figma(30060-56628) 코너 칩 규격: px8 py10 · radius6(2026-11-30 사용자 요청)
        isDragging && 'z-10 opacity-80 shadow-lg',
        selected ? 'border-[var(--ac)] bg-[var(--ac2)] ring-1 ring-[var(--ac)]' : 'border-[var(--line2)] hover:border-[var(--line3)]')}>
      {/* 그립을 좌측 레일로(위로 얼라인) + 우측 콘텐츠 2행(2026-11-12 사용자 요청: 순서변경 핸들 위로). */}
      <div className="flex items-start gap-1.5">
        <button type="button" {...attributes} {...listeners} onClick={(e) => e.stopPropagation()} title="드래그로 순서·밴드 이동"
          className="mt-[3px] flex shrink-0 cursor-grab touch-none items-center rounded p-0.5 text-[var(--ink4)] hover:bg-[var(--th)] active:cursor-grabbing">
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {/* 상단 행 — 번호·이름·고정 여부·삭제(원형 X). 행 간 gap 8px(SB Figma) */}
          <div className="flex items-center gap-2">
            <span className="w-[18px] shrink-0 text-center text-[13px] font-semibold text-[var(--ink3)]">{no}</span>
            <span className={cn('min-w-0 flex-1 truncate text-[13px] font-bold', on ? 'text-[var(--ink)]' : 'text-[var(--ink4)]')}>{displayName}</span>
            {/* 개인화 배지 — 상세 '구성 방식'에서 개인화로 지정된 코너 표시(2026-11-25). */}
            {isPersonal && <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#F2ECFB] px-1.5 py-0.5 text-[10px] font-bold text-[#6D28D9]"><Sparkles className="h-2.5 w-2.5" />개인화</span>}
            {/* 고정(픽스) 자물쇠 버튼 제거(2026-12-09 사용자 요청: 코너 카드에 락 불필요). 고정 값·toggleFixed 로직은 보존. */}
            <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} title="이 템플릿에서 코너 빼기"
              className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[var(--line2)] text-[var(--ink3)] transition hover:bg-[#fff0f1] hover:text-[var(--bad)]">
              <X className="h-3 w-3" />
            </button>
          </div>
          {/* 하단 행 — 유형 칩·매핑 라벨 · (우) 노출 토글. 배지↔라벨 gap 10px(SB Figma) */}
          <div className="flex items-center gap-2.5 pl-6">
            {isRecSlot
              ? <span className="whitespace-nowrap text-[11px] font-medium text-[#6D28D9]">자리째 추천 위임 · 내용 미표시</span>
              : <span className={cn(cornerTypeChipClass(cornerTypeLabel(c.cornerType)), 'shrink-0')}>{cornerDisp(c)?.type ?? cornerTypeLabel(c.cornerType)}</span>}
            {/* 코너 유형 관리 15종 매핑 이름(제휴사형 · 리스트형 등) — 있으면 표시, 없으면 기존 배열 텍스트(2026-11-30 사용자 요청: 코너 구성↔코너유형관리 매핑). */}
            {(() => { const m15 = !isRecSlot ? (cornerDisp(c)?.sub ?? null) : null; return m15
              ? <span className="truncate text-[11px] font-medium text-[var(--ink3)]">{m15}</span>
              : (layoutText && <span className="whitespace-nowrap text-[11px] text-[var(--ink4)]">{layoutText}</span>); })()}
            <span className="min-w-0 flex-1" />
            {/* 코너별 상태 칩(2026-12-15 사용자: 코너별 저장 대신 '다 끝났나'를 목록에서 보이게) — 작성완료 / 확인 필요 N.
                구성 검증과 같은 기준(cornerContentIssues)이라 노출 Off 코너도 표시(SB 5-2). 톤은 점 + 회색 글자(2026-12-14 색 줄이기). */}
            <span title={contentIssues.length ? contentIssues.join('\n') : '필수값이 모두 채워졌어요'}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[var(--ink3)]">
              <span aria-hidden className={cn('h-[6px] w-[6px] rounded-full', contentIssues.length ? 'bg-[#ed3b3e]' : 'bg-[#00a058]')} />
              {contentIssues.length ? `확인 필요 ${contentIssues.length}` : '작성완료'}
            </span>
            {/* 노출 on/off 토글 */}
            <button type="button" onClick={(e) => { e.stopPropagation(); onToggleOn(); }} title={on ? '노출 켜짐' : '노출 꺼짐'}
              className={cn('relative h-[20px] w-[34px] shrink-0 rounded-full transition-colors', on ? 'bg-[var(--ac)]' : 'bg-[var(--line3)]')}>
              <span className={cn('absolute top-[2px] h-[16px] w-[16px] rounded-full bg-white shadow-sm transition-all', on ? 'left-[16px]' : 'left-[2px]')} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── 코너 리스트 — 순서 그대로 + 연속 존 세그먼트(fixed-dynamic-fixed-dynamic) ─────────
   코너는 배치 순서대로 한 줄로 쌓인다. 드래그 = 순서만 변경(존 유지). '고정' 토글 = 그 자리에서 존만 Fixed↔Dynamic.
   연속된 같은 존을 한 세그먼트(존 라벨 + 좌측 액센트 바)로 묶어, 중간에서 고정하면 fixed-dynamic-fixed-dynamic로 나뉜다.
   존은 Fixed / Dynamic 둘뿐 — 레거시 semi 값은 Dynamic으로 취급(2026-10-28 사용자 요청: 제자리 고정). */
type Band = 'fixed' | 'dynamic';
const bandOf = (c: PCorner): Band => (c.zone === 'fixed' ? 'fixed' : 'dynamic');
// 상단 퀵메뉴(업무 진입형 = 앱 상단 탭 바)는 항상 맨 위. 나머지는 순서 유지(안정 정렬) → 교차 고정은 그대로(2026-10-28 사용자 요청).
// 내용 동일 여부 — props→rows 동기화가 '같은 내용, 다른 참조'로 무한 setState 루프를 만들지 않도록 비교(2026-11-05 버그픽스).
const sameRowList = (a: PCorner[], b: PCorner[]): boolean => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    // name·layoutDetail도 비교에 포함 — 코너명 수정이 목록 칩에 반영되게(2026-11-05 사용자 요청: 변경 안 되던 버그).
    if (x.templateCornerId !== y.templateCornerId || x.zone !== y.zone || x.recSource !== y.recSource || x.isCvm !== y.isCvm || x.name !== y.name || x.layoutDetail !== y.layoutDetail || recScopeOf(x) !== recScopeOf(y)) return false;  // 추천 범위가 바뀌면 칩 표기('추천 구좌' ↔ 코너명)도 바뀐다(2026-12-10)
  }
  return true;
};

function BandedCorners({ corners, onCornersChange, templateId, selCorner, onSelect, onAddCorner, onToast, hiddenIds, onToggleHidden }: {
  corners: PCorner[]; onCornersChange: (rows: PCorner[]) => void; templateId: string; selCorner: string | null; onSelect: (id: string) => void; onAddCorner: (zone?: Zone) => void; onToast: (m: string) => void;
  hiddenIds: Set<string>; onToggleHidden: (tcid: string) => void;
}) {
  const router = useRouter();
  // 낙관적 로컬 상태 — 드래그 즉시 반영, 서버 저장 후 refresh로 동기화.
  //  등록 순서(order) 그대로 노출한다 — 유형별 재정렬 금지(2026-11-05 사용자 요청: 순서 유지 + 고정은 제자리).
  const [rows, setRows] = React.useState<PCorner[]>(() => corners);
  // 코너 삭제 확인 모달 대상(2026-11-12 사용자 요청: 시스템 confirm → 디자인 모달).
  const [deleteTarget, setDeleteTarget] = React.useState<PCorner | null>(null);
  // props가 '같은 내용·다른 참조'로 와도 rows를 새로 만들지 않는다 → 아래 onCornersChange 효과와의 무한 루프 차단(2026-11-05 버그픽스).
  React.useEffect(() => {
    setRows((prev) => (sameRowList(prev, corners) ? prev : corners));
  }, [corners]);
  // 리스트의 순서·존 변화를 부모(미리보기 공유 상태)로 즉시 올려 미리보기가 바로 반영되게 한다.
  React.useEffect(() => { onCornersChange(rows); }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const rowsRef = React.useRef(rows); rowsRef.current = rows;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // 드래그 = 순서만 변경(존은 그대로). 존 변경은 '고정' 토글로만(제자리 고정). 2026-10-28 사용자 요청.
  async function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || String(active.id) === String(over.id)) return;
    setRows((prev) => {
      const oi = prev.findIndex((r) => r.templateCornerId === String(active.id));
      const ni = prev.findIndex((r) => r.templateCornerId === String(over.id));
      return oi >= 0 && ni >= 0 ? arrayMove(prev, oi, ni) : prev;
    });
    setTimeout(async () => {
      try {
        await reorderTestCorners(templateId, rowsRef.current.map((r) => r.templateCornerId));
        saveStore.touch();
        router.refresh();
      } catch {
        setRows(corners);
        onToast('이동을 저장하지 못했습니다.');
      }
    }, 0);
  }

  // 고정 토글 — 켜면 Fixed로 잠금, 끄면 Dynamic으로 복귀
  async function toggleFixed(c: PCorner) {
    const target: Zone = c.zone === 'fixed' ? 'dynamic' : 'fixed';
    setRows((prev) => prev.map((r) => (r.templateCornerId === c.templateCornerId ? { ...r, zone: target } : r))); // 낙관적
    try {
      await setTestCornerZone(templateId, c.templateCornerId, target);
      router.refresh();
      onToast(target === 'fixed' ? `‘${c.name}’ Fixed로 고정했습니다.` : `‘${c.name}’ 고정을 해제했습니다.`);
    } catch {
      setRows(corners);
      onToast('변경을 저장하지 못했습니다.');
    }
  }

  // 개인화↔운영 전환은 코너 상세 '구성 방식'(CornerDetailBody)으로 이동(2026-11-25). 여기선 고정 핀(toggleFixed)만.

  // 코너 삭제 — 시스템 confirm 대신 디자인 모달(2026-11-12 사용자 요청). 확인 시 템플릿에서 배치 제거(원본 코너는 유지).
  //  아무것도 담지 않은 코너(isShell)는 확인창 없이 바로 빼고, 치거나 불러온 내용이 있는 코너만 확인창을 띄운다(2026-12-09 사용자).
  async function confirmRemoveCorner(c: PCorner) {
    setDeleteTarget(null);
    setRows((prev) => prev.filter((r) => r.templateCornerId !== c.templateCornerId));
    try {
      await removeCornerFromTemplate(templateId, c.templateCornerId);
      saveStore.touch();
      router.refresh();
      onToast(`‘${c.name}’ 코너를 뺐습니다.`);
    } catch {
      setRows(corners);
      onToast('삭제하지 못했습니다.');
    }
  }

  // 연속 번호 — 배치 순서 그대로 1..N
  const noOf = (tcid: string) => rows.findIndex((r) => r.templateCornerId === tcid) + 1;
  // 2026-11-25 사용자 요청: 개인화 영역(존 섹션) 폐지 → 코너는 한 리스트. 고정/개인화는 코너별 설정(고정=칩 핀, 개인화=상세 '구성 방식').
  const chipOf = (c: PCorner) => (
    <CornerChip key={c.templateCornerId} c={c} no={noOf(c.templateCornerId)} selected={c.id === selCorner}
      fixed={c.zone === 'fixed'} isPersonal={c.zone === 'personal'} on={!hiddenIds.has(c.templateCornerId)} onToggleOn={() => onToggleHidden(c.templateCornerId)}
      onSelect={() => onSelect(c.id)} onToggleFixed={() => toggleFixed(c)} onDelete={() => setDeleteTarget(c)} onToast={onToast} />
  );
  // 코너 추가 버튼은 TemplateCard의 박스 하단에 고정 렌더(스크롤 바깥) — 여기(리스트 안)에선 렌더 안 함(2026-11-27 사용자 요청).
  const EmptyRow = ({ text }: { text: string }) => (
    <p className="rounded-[8px] bg-white px-3 py-2.5 text-center text-[11px] text-[var(--ink4)]">{text}</p>
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
      <SortableContext items={rows.map((c) => c.templateCornerId)} strategy={verticalListSortingStrategy}>
        {/* 코너 리스트 — 바깥(TemplateCard)에 이미 '코너 구성' 영역·제목이 있어 여기선 박스/헤더 없이 리스트만(2026-11-25 사용자 요청: 영역 중첩·카드 축소 방지). */}
        <div className="space-y-1.5">
          {rows.map(chipOf)}
          {rows.length === 0 && <EmptyRow text="아래에서 코너를 추가하세요" />}
          {/* 코너 추가 버튼은 스크롤 리스트 '바깥'(박스 하단)에 고정 — 코너 추가 시 같이 내려가지 않게(2026-11-27 사용자 요청). AddBtn은 TemplateCard에서 렌더. */}
        </div>
      </SortableContext>
      {/* 코너 삭제 Dialog(SB A1) — 삭제 아이콘을 누르면 항상 호출. */}
      {deleteTarget && <SbDialog title="코너를 삭제하시겠습니까?" body="선택한 코너가 템플릿에서 제거됩니다." confirmLabel="삭제" danger onConfirm={() => confirmRemoveCorner(deleteTarget)} onCancel={() => setDeleteTarget(null)} />}
    </DndContext>
  );
}

/* ───────── 개인화 영역(1-1~1-3) — 혜택 카테고리 칩 바로 하위. CVM 전용 · N개 등록→1개 노출 · OX만 (2026-11-23 미팅) ─────────
   마이크로 개인화 존: 1-1 맥락 / 1-2 선호 이력 / 1-3 활동. 순서 고정, 운영자 편성 없음(CVM 연동만).
   한 슬롯(구좌)에 코너 카드 N개 등록 → CVM이 고객마다 1개만 노출. 추천 없으면 미노출, 단 디폴트 1개는 상시.
   ※ 1차: 구조 밴드 신설(프레젠테이션). 코너 N개 등록 연결·미리보기 디바이스 반영은 다음 증분. */
const PERSONAL_SLOTS = [
  { code: '1-1', label: '맥락 기반', desc: '지금 상황·시점(해피아워·귀국 직후·대중교통 등)에 맞는 결정적 카드' },
  { code: '1-2', label: '선호 이력 기반', desc: '자주 쓰거나 선호하는 혜택' },
  { code: '1-3', label: '활동 기반', desc: '최근 조회·탐색·검색 이력 기반' },
] as const;

type SlotCard = { key: string; name: string };
type SlotState = { on: boolean; defaultKey: string | null; cards: SlotCard[] };
const presetImg = (id: string) => `/assets/preset-images/${id}.png`;
const SLOT_CODES = ['1-1', '1-2', '1-3'] as const;

// Template.personalSlots(JSON 문자열) → 슬롯 상태. 깨진 값은 기본값으로.
function parsePersonalSlots(json: string | null | undefined): Record<string, SlotState> {
  const base: Record<string, SlotState> = { '1-1': { on: true, defaultKey: null, cards: [] }, '1-2': { on: true, defaultKey: null, cards: [] }, '1-3': { on: true, defaultKey: null, cards: [] } };
  if (!json) return base;
  try {
    const o = JSON.parse(json) as Record<string, unknown>;
    for (const code of SLOT_CODES) {
      const s = o?.[code] as { on?: unknown; defaultKey?: unknown; cards?: unknown } | undefined;
      if (!s) continue;
      const cards = Array.isArray(s.cards) ? (s.cards as unknown[]).filter((c): c is SlotCard => !!c && typeof (c as SlotCard).key === 'string').map((c) => ({ key: (c as SlotCard).key, name: typeof (c as SlotCard).name === 'string' ? (c as SlotCard).name : (c as SlotCard).key })) : [];
      base[code] = { on: s.on !== false, defaultKey: typeof s.defaultKey === 'string' ? s.defaultKey : null, cards };
    }
  } catch { /* 기본값 */ }
  return base;
}

/* 슬롯에 코너(혜택 프리셋) N개 등록 — 코너 유형(프리셋)에서 불러와 복수 선택(한 벌 공용). */
function SlotRegisterModal({ slotCode, slotLabel, already, onClose, onAdd }: {
  slotCode: string; slotLabel: string; already: Set<string>; onClose: () => void; onAdd: (picks: SlotCard[]) => void;
}) {
  const [sel, setSel] = React.useState<Set<string>>(new Set());
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const submit = () => onAdd([...sel].map((id) => ({ key: id, name: presetDesignName(id) || id })));
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-[16px] bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-[var(--line2)] px-5 py-3.5">
          <span className="rounded-[5px] bg-[#ede9fe] px-1.5 py-0.5 text-[12px] font-extrabold text-[#6D4AFF]">{slotCode}</span>
          <p className="text-[14px] font-bold text-[var(--ink)]">{slotLabel} · 코너 등록</p>
          <span className="text-[12px] text-[var(--ink4)]">프리셋 코너를 골라 담습니다 (복수 선택)</span>
          <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {PRESET_SHAPE_GROUPS.map((g) => (
            <div key={g.key} className="mb-4">
              <p className="mb-1.5 text-[12px] font-bold text-[var(--ink3)]">{g.label}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {g.presetIds.map((id) => {
                  const picked = sel.has(id); const dup = already.has(id);
                  return (
                    <button key={id} type="button" disabled={dup} onClick={() => toggle(id)}
                      className={cn('flex items-center gap-2 rounded-[8px] border p-2 text-left transition',
                        dup ? 'cursor-not-allowed border-[var(--line2)] bg-[var(--th)] opacity-55' : picked ? 'border-[#6D4AFF] bg-[#f6f4ff]' : 'border-[var(--line2)] bg-white hover:border-[#cfc6ff]')}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={presetImg(id)} alt="" className="h-9 w-9 shrink-0 rounded-[6px] border border-[var(--line2)] object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-[var(--ink2)]">{presetDesignName(id) || id}</span>
                        <span className="block text-[10px] text-[var(--ink4)]">{id}{dup ? ' · 등록됨' : ''}</span>
                      </span>
                      {picked && <Check className="h-4 w-4 shrink-0 text-[#6D4AFF]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-[var(--line2)] px-5 py-3">
          <span className="mr-auto text-[12px] text-[var(--ink4)]">{sel.size}개 선택</span>
          <button type="button" onClick={onClose} className="rounded-[8px] border border-[var(--line2)] bg-white px-4 py-2 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">취소</button>
          <button type="button" disabled={sel.size === 0} onClick={submit} className="rounded-[8px] bg-[#6D4AFF] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-40">{sel.size}개 등록</button>
        </div>
      </div>
    </div>
  );
}

function PersonalZoneBand({ templateId, initial, onToast }: { templateId: string; initial: string | null; onToast: (m: string) => void }) {
  const init = React.useMemo(() => parsePersonalSlots(initial), [initial]);
  const [on, setOn] = React.useState<Record<string, boolean>>(() => ({ '1-1': init['1-1'].on, '1-2': init['1-2'].on, '1-3': init['1-3'].on }));
  const [cards, setCards] = React.useState<Record<string, SlotCard[]>>(() => ({ '1-1': init['1-1'].cards, '1-2': init['1-2'].cards, '1-3': init['1-3'].cards }));
  const [defKey, setDefKey] = React.useState<Record<string, string | null>>(() => ({ '1-1': init['1-1'].defaultKey, '1-2': init['1-2'].defaultKey, '1-3': init['1-3'].defaultKey }));
  const [picking, setPicking] = React.useState<{ code: string; label: string } | null>(null);
  const router = useRouter();

  // 변경 시 자동 저장(디바운스). 최초 하이드레이션 1회는 건너뛴다. 저장 후 router.refresh로 미리보기(디바이스) 반영.
  const hydrated = React.useRef(false);
  React.useEffect(() => {
    if (!hydrated.current) { hydrated.current = true; return; }
    const payload = JSON.stringify(Object.fromEntries(SLOT_CODES.map((c) => [c, { on: on[c], defaultKey: defKey[c], cards: cards[c] }])));
    const t = setTimeout(() => { savePersonalSlots(templateId, payload).then(() => router.refresh()).catch(() => onToast('개인화 영역 저장에 실패했습니다.')); }, 600);
    return () => clearTimeout(t);
  }, [on, cards, defKey, templateId]); // eslint-disable-line react-hooks/exhaustive-deps

  const addToSlot = (code: string, picks: SlotCard[]) => {
    setCards((prev) => {
      const merged = [...prev[code]];
      for (const p of picks) if (!merged.some((m) => m.key === p.key)) merged.push(p);
      // 디폴트 미지정이면 첫 카드로
      setDefKey((d) => (d[code] ? d : { ...d, [code]: merged[0]?.key ?? null }));
      return { ...prev, [code]: merged };
    });
    setPicking(null);
    onToast(`${code}에 코너 ${picks.length}개 등록`);
  };
  const removeCard = (code: string, key: string) => {
    setCards((prev) => { const next = prev[code].filter((c) => c.key !== key); setDefKey((d) => (d[code] === key ? { ...d, [code]: next[0]?.key ?? null } : d)); return { ...prev, [code]: next }; });
  };

  return (
    <section className="rounded-[12px] border border-[#d9d2ff] bg-[#f6f4ff] p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[#6D4AFF] text-[11px] font-bold text-white">P</span>
        <h3 className="text-[14px] font-bold text-[var(--ink)]">개인화 영역</h3>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#6D4AFF] ring-1 ring-[#d9d2ff]">혜택 카테고리 칩 바로 하위</span>
        <span className="rounded-full bg-[#6D4AFF] px-2 py-0.5 text-[11px] font-semibold text-white">추천 전용</span>
        <span className="ml-auto text-[11px] text-[var(--ink4)]">순서 고정 · 노출 OX만</span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {PERSONAL_SLOTS.map((s) => {
          const isOn = on[s.code]; const list = cards[s.code]; const def = defKey[s.code];
          return (
            <div key={s.code} className={cn('flex flex-col rounded-[10px] border bg-white p-3', isOn ? 'border-[#cfc6ff]' : 'border-[var(--line2)] opacity-60')}>
              <div className="flex items-center gap-1.5">
                <span className="rounded-[5px] bg-[#ede9fe] px-1.5 py-0.5 text-[12px] font-extrabold tabular-nums text-[#6D4AFF]">{s.code}</span>
                <span className="text-[13px] font-bold text-[var(--ink)]">{s.label}</span>
                {list.length > 0 && <span className="rounded-full bg-[#ede9fe] px-1.5 py-0.5 text-[10px] font-bold text-[#6D4AFF]">{list.length}개</span>}
                <button type="button" onClick={() => setOn((p) => ({ ...p, [s.code]: !p[s.code] }))}
                  className={cn('ml-auto flex h-[18px] w-[32px] items-center rounded-full px-[2px] transition', isOn ? 'justify-end bg-[#6D4AFF]' : 'justify-start bg-[var(--line2)]')}
                  title={isOn ? '노출 ON' : '노출 OFF'}>
                  <span className="h-[14px] w-[14px] rounded-full bg-white shadow-sm" />
                </button>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink4)] [word-break:keep-all]">{s.desc}</p>

              {/* 등록된 코너 카드 N개 — 디폴트 1개(CVM 추천 없을 때 노출) 지정 */}
              {list.length > 0 ? (
                <div className="mt-2 space-y-1 border-t border-dashed border-[var(--line2)] pt-2">
                  {list.map((c) => {
                    const isDef = def === c.key;
                    return (
                      <div key={c.key} className="flex items-center gap-1.5 rounded-[6px] bg-[var(--th)] px-1.5 py-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={presetImg(c.key)} alt="" className="h-6 w-6 shrink-0 rounded-[4px] border border-[var(--line2)] object-cover" />
                        <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-[var(--ink2)]">{c.name}</span>
                        <button type="button" onClick={() => setDefKey((d) => ({ ...d, [s.code]: c.key }))}
                          className={cn('shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold', isDef ? 'bg-[#6D4AFF] text-white' : 'border border-[var(--line2)] text-[var(--ink4)] hover:text-[#6D4AFF]')}
                          title="추천 없을 때 노출할 디폴트">{isDef ? '디폴트' : '디폴트 지정'}</button>
                        <button type="button" onClick={() => removeCard(s.code, c.key)} className="shrink-0 rounded-[4px] p-0.5 text-[var(--ink4)] hover:bg-white hover:text-[var(--bad)]"><X className="h-3.5 w-3.5" /></button>
                      </div>
                    );
                  })}
                  <p className="pt-0.5 text-[10px] text-[var(--ink4)]">추천이 {list.length}개 중 1개 노출 · 추천 없으면 <b className="text-[var(--ink3)]">디폴트</b> 노출</p>
                </div>
              ) : (
                <div className="mt-2 border-t border-dashed border-[var(--line2)] pt-2 text-[11px] text-[var(--ink4)]">
                  카드 <b className="text-[#6D4AFF]">N개 등록</b> → 추천이 <b className="text-[#6D4AFF]">1개만 노출</b> · 디폴트 1개 상시
                </div>
              )}

              <button type="button" onClick={() => setPicking({ code: s.code, label: s.label })}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-[8px] border border-dashed border-[#cfc6ff] bg-[#f6f4ff] py-1.5 text-[11px] font-bold text-[#6D4AFF] hover:bg-[#ede9fe]">
                <Plus className="h-3.5 w-3.5" /> 코너 등록
              </button>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink4)]">* 운영자 편성 없음(추천 연동만) · 노출 순서 1-1 → 1-2 → 1-3 고정 · 각 슬롯은 OX로만 끄고 켭니다. 아래 ‘코너 구성’은 운영(고정형) 영역입니다.</p>

      {picking && (
        <SlotRegisterModal slotCode={picking.code} slotLabel={picking.label} already={new Set(cards[picking.code].map((c) => c.key))}
          onClose={() => setPicking(null)} onAdd={(picks) => addToSlot(picking.code, picks)} />
      )}
    </section>
  );
}

/* ───────── 템플릿 카드(= order3 '컨테이너' 카드) ───────── */
function TemplateCard({ t, corners, onCornersChange, idx, open, active, onToggle, onActivate, selCorner, onSelCorner, onAddCorner, libCorners, onPreviewFallback, onToast, hiddenIds, onToggleHidden }: {
  t: PTemplate; corners: PCorner[]; onCornersChange: React.Dispatch<React.SetStateAction<PCorner[]>>;
  idx: number; open: boolean; active: boolean;
  onToggle: () => void; onActivate: () => void;
  selCorner: string | null; onSelCorner: (id: string) => void;
  onAddCorner: (zone?: Zone) => void; libCorners: LibCorner[]; onPreviewFallback: (on: boolean) => void; onToast: (m: string) => void;
  hiddenIds: Set<string>; onToggleHidden: (tcid: string) => void;
}) {
  const selIndex = corners.findIndex((c) => c.id === selCorner);
  const selected = selIndex >= 0 ? corners[selIndex] : null;
  // 빌더 콘텐츠(preview) 자동 저장(디바운스) — 운영자가 불러오기/편집하면 TemplateCorner.contentJson에 저장해 페이지를 이동해도 유지(2026-12-04 사용자).
  //  조용히 저장(토스트·리렌더 없음), 같은 코너는 마지막 값만. 코너별 타이머는 ref로 관리.
  //  수급 방식(recSource)도 같이 저장 — 새로고침하면 '운영자 편성'으로 돌아가 추천 행·추천 버튼이 사라지던 문제 해결(2026-12-09 사용자: 왜 다시 돌렸어).
  //  저장은 모듈 스코프 saveStore가 맡는다(디바운스·부분 병합·하단 바 저장 표시).
  const persistContent = React.useCallback((tcid: string, preview: PreviewCorner, recSource?: string | null) => {
    saveStore.save(tcid, recSource ? { preview, recSource } : { preview });
  }, []);
  return (
    <div className={cn('rounded-[12px] border bg-white', active ? 'border-[var(--ac)]' : 'border-[var(--line2)]')}>
      {/* 카드 헤더 */}
      <div className="flex items-center gap-2.5 rounded-t-[11px] bg-white px-4 py-3">
        {/* 드래그 핸들 제거 — 단일 템플릿이라 순서 변경이 없음(2026-10-28 사용자 요청) */}
        <button type="button" onClick={onActivate} className="min-w-0 flex-1 text-left">
          <span className="text-[20px] font-bold tracking-[-0.6px] text-[var(--ink)]">템플릿 구성</span>
          <span className="ml-1.5 text-[12px] text-[var(--ink4)]">· {t.name}{t.conditionGroup ? ` · ${t.conditionGroup}` : ''}</span>
        </button>
        {/* 코너 수 바 그래프 — 코너별 존 색으로(이미지 레퍼런스) */}
        <span className="hidden items-end gap-[2px] md:flex" title={`코너 ${corners.length}개`}>
          {corners.slice(0, 24).map((c, i) => (
            <span key={i} className="w-[3px] rounded-[1px]" style={{ height: 14, background: ZONE_META[c.zone]?.hex ?? 'var(--ac)' }} />
          ))}
        </span>
        <span className="shrink-0 text-[12px] font-medium text-[var(--ink3)]">코너 {corners.length}개</span>
        {t.status !== 'PUBLISHED' && <span className="shrink-0 rounded-[4px] border border-[#ffd8a8] bg-[#fff4e6] px-1.5 py-0.5 text-[11px] font-semibold text-[#e8820c]">확인 필요</span>}
        {t.isDefault && <span className="shrink-0 rounded-[4px] bg-[var(--ac2)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--ac)]">기본</span>}
        <SecStatus done={corners.length > 0} />
        <button type="button" onClick={onToggle} className="shrink-0 rounded-[6px] p-1 text-[var(--ink3)] hover:bg-white/60" title={open ? '접기' : '펼치기'}>
          <ChevronDown className={cn('h-4 w-4 transition', !open && '-rotate-90')} />
        </button>
      </div>

      {/* 카드 본문 */}
      {open && (
        <div className="space-y-4 p-4">
          {/* 2026-11-25 사용자 요청: 개인화 영역은 코너 구성 위 별도 블록(PersonalZoneBand) 폐지 → 코너 구성 안 '개인화 영역' 섹션으로 통일. */}
          <div>
            {/* 타이틀↔카드 간격 확보(2026-11-19 사용자 요청: 너무 붙어 있음) — 폰트 키우고 아래 여백 확대 */}
            <p className="mb-3.5 text-[14px] font-bold text-[var(--ink)]">코너 구성 <span className="font-semibold text-[var(--ink4)]">{corners.length}개</span> <span className="ml-1 text-[11px] font-normal text-[var(--ink4)]">드래그로 순서 변경 · 고정/개인화는 코너별 설정</span></p>
            {/* order3 레퍼런스: 좌측 순서변경 박스만 그레이 배경 + 해상도 기준 고정 높이(내부 스크롤) + 코너 추가 하단 고정.
               코너가 0개여도 밴드(Fixed·Dynamic)는 항상 표시 — 각 밴드에 '추가 가능' 노출(2026-10-21). */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[340px_minmax(0,1fr)] lg:h-[calc(100vh-300px)] lg:min-h-[420px]">
              {/* 코너 순서변경 박스 — 그레이 배경, 리스트 스크롤. 코너 추가는 각 영역(픽스·개인화·운영) 안의 버튼으로만(2026-11-25 사용자 요청: 하단 중복 제거). */}
              <div className="flex min-h-0 flex-col rounded-[12px] border border-[var(--line2)] bg-[var(--th)] p-2.5">
                <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  <BandedCorners corners={corners} onCornersChange={onCornersChange} templateId={t.id} selCorner={selCorner}
                    onSelect={(id) => { onActivate(); onSelCorner(id); }} onAddCorner={onAddCorner} onToast={onToast}
                    hiddenIds={hiddenIds} onToggleHidden={onToggleHidden} />
                </div>
                {/* 코너 추가 — 스크롤 리스트 바깥, 박스 하단에 고정(코너 추가해도 안 내려감, 2026-11-27 사용자 요청) */}
                <button type="button" onClick={() => onAddCorner()}
                  className="mt-2 flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-[var(--line3)] bg-white px-2 py-2.5 text-[13px] font-semibold text-[var(--ink3)] transition hover:border-[var(--ac)] hover:text-[var(--ac)]">
                  <Plus className="h-4 w-4" /> 코너 추가
                </button>
              </div>
              {/* 코너 상세 — 독립 스크롤 */}
              <div className="min-h-0 overflow-y-auto pr-0.5">
                <CornerDetail template={t} corner={selected} index={selIndex} libCorners={libCorners} onPreviewFallback={onPreviewFallback}
                  onFallbackChange={(fb, sync) => { if (!selected) return; const tcid = selected.templateCornerId; onCornersChange((prev) => prev.map((c) => { if (c.templateCornerId !== tcid) return c; if (!sync && c.fallback !== fb) saveStore.save(tcid, { fallback: fb }); return { ...c, fallback: fb }; })); }}
                  onRecSourceChange={(src) => { if (!selected) return; const tcid = selected.templateCornerId; onCornersChange((prev) => prev.map((c) => { if (c.templateCornerId !== tcid) return c; if (c.cornerType !== '홈형' && (c.recSource ?? '운영자 편성') !== src) saveStore.save(tcid, { recSource: src }); return { ...c, recSource: src, isCvm: src.startsWith('CVM') }; })); }}
                  onOptionsChange={(opts, ctaLabel, sync) => { if (!selected) return; const tcid = selected.templateCornerId; onCornersChange((prev) => prev.map((c) => { if (c.templateCornerId !== tcid) return c; const nextPreview = applyOptsToPreview(c.preview, opts, ctaLabel); if (nextPreview && !sync) persistContent(tcid, nextPreview, c.recSource); return { ...c, preview: nextPreview, isShell: nextPreview && !sync ? false : c.isShell }; })); }}
                  onPreviewPatch={(patch, sync) => { if (!selected) return; const tcid = selected.templateCornerId; onCornersChange((prev) => prev.map((c) => { if (c.templateCornerId !== tcid) return c; const nextPreview = c.preview ? { ...c.preview, ...patch } : c.preview; if (nextPreview && !sync) persistContent(tcid, nextPreview, c.recSource); return { ...c, preview: nextPreview, isShell: nextPreview && !sync ? false : c.isShell }; })); }}
                  onPersonalChange={(on) => {
                    if (!selected) return;
                    const target: Zone = on ? 'personal' : 'dynamic';
                    onCornersChange((prev) => prev.map((c) => c.templateCornerId === selected.templateCornerId ? { ...c, zone: target } : c)); // 낙관적
                    setTestCornerZone(t.id, selected.templateCornerId, target).catch(() => onToast('구성 방식을 저장하지 못했습니다.'));
                  }}
                  onToast={onToast} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── 코너 추가 모달(order3 레퍼런스 + 우리 코너 유형 탭, 멀티셀렉) ───────── */
// 코너 = 껍데기 → 같은 (유형·배열) 껍데기는 하나로(2026-10-28 사용자 요청).
//  상품형 = 모든 배열을 가로형/세로형 2개로. 배너형 = 배너 수로 단일형/스와이프형 2개로(2개 이상=스와이프형).
function shellLayout(c: Pick<LibCorner, 'cornerType' | 'layout' | 'layoutDetail' | 'bannerCount'>): string {
  const raw = c.layoutDetail ?? c.layout ?? '';
  // 상품형 = 가로형/세로형으로 접되, 카테고리형(상단 칩)은 전용 배열로 구분 유지(2026-11-06).
  if (c.cornerType === '상품형') {
    if (/카테고리/.test(raw)) return /세로/.test(raw) ? '세로형(카테고리형)' : '가로형(카테고리형)';
    if (/세로/.test(raw)) return '세로형';
    if (/가로/.test(raw)) return '가로형';
  }
  // 배너형 = 단일형/스와이프형. 카탈로그 typeDetail(배너 단일형/스와이프형) 또는 배너 수로 구분.
  if (c.cornerType === '배너형') return (/스와이프/.test(raw) || c.bannerCount >= 2) ? '스와이프형' : '단일형';
  // 업무 진입형 = 퀵메뉴형으로 표기(2026-11-26 사용자 요청: 탭형 → 퀵메뉴형).
  if (c.cornerType === '업무 진입형') return '퀵메뉴형';
  return displayLayout(c.cornerType, raw) || raw;
}
// 추천 카드 우선 순위 — 메인 홈 추천 엔진(NBA)이 카드를 채우는 기준. SB v0.41 34438-6234 표를 어드민에 그대로 노출(2026-12-06 사용자 요청).
const REC_CARD_PRIORITY: { p: string; basis: string; content: string }[] = [
  { p: 'P1', basis: '즉시 확인 또는 조치가 필요한 상태', content: '미납 / 이용 정지 예정 / 데이터 소진' },
  { p: 'P2', basis: '진행 중인 업무 또는 미완료 행동', content: '단말 개통 / 신청 미완료 / 주문 완료' },
  { p: 'P3', basis: '이용 가능 기간 제한된 콘텐츠', content: '쿠폰 소멸 임박 / 약정 만료 / 혜택 종료' },
  { p: 'P4', basis: '고객에게 새롭게 발생한 혜택 및 상태 변화', content: 'VIP 등급 변경 / 신규 혜택 발급' },
  { p: 'P5', basis: '고객의 이용 이력 및 선호 기반 추천', content: '선호 브랜드 / 상품 / 구독 추천' },
  { p: 'Fallback', basis: '유효한 추천 콘텐츠 없는 경우', content: '마이 기본 콘텐츠 (TBD) / 공통 서비스 안내' },
];
// 추천 카드 우선순위 표 — 홈형 ③ '코너 콘텐츠 설정'에서 다른 코너 유형의 '개인화 기준' 표 자리에 노출(2026-12-06 사용자).
//  불릿 SubTitle + 가로 보더만 테이블(bg --th 헤더). 바깥 박스 보더 없음 — 표 자체 border-t와 이중 보더가 돼서 제거(2026-12-06 사용자). SB v0.41 34438-6234 '추천 카드 우선 순위' 그대로.
function RecCardPriorityTable() {
  return (
    <div>
      <SubTitle desc="고객 상태에 따라 위에서부터 우선 노출 · 유효한 추천이 없으면 폴백">추천 카드 우선순위</SubTitle>
      <div className="border-t border-[var(--line2)]">
        <div className="grid grid-cols-[88px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-[var(--th)] px-1 py-2.5 text-[14px] font-semibold tracking-[-0.1px] text-[var(--ink2)]">
          <span>우선 순위</span><span>추천 기준</span><span>제공 콘텐츠</span>
        </div>
        {REC_CARD_PRIORITY.map((r) => {
          const fb = r.p === 'Fallback';
          return (
            <div key={r.p} className="grid grid-cols-[88px_1fr_1.25fr] gap-x-3 border-b border-[var(--line2)] bg-white px-1 py-3 text-[14px] leading-[20px] [word-break:keep-all]">
              <span className={cn('font-bold', fb ? 'text-[#b67a12]' : 'text-[var(--ac)]')}>{r.p}</span>
              <span className="text-[var(--ink2)]">{r.basis}</span>
              <span className="text-[var(--ink4)]">{r.content}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
// 홈형 추천카드 미리보기(DSP_05 CN-DSP-0100) — 코너 유형 관리 상세와 '동일한' 렌더. ① 타이틀 + 추천 카드 ② 추천 카드(무타이틀). 둘 다 추천 카드(내용·버튼·이미지) + 추천 질의 1·2(2026-11-30 사용자 요청).
function HomeCardPreview({ hasTitle, home }: { hasTitle: boolean; home?: PreviewCorner['home'] }) {
  // A안(추천 전용 고정, 2026-12-01) — 빌더 미리보기는 '폴백(운영자 편성 카드)'을 보여준다. mode 미지정(미편집 코너)도 운영으로 봐
  //  코너를 클릭(선택)해도 {타이틀}↔입력값으로 바뀌지 않게 항상 수동 렌더로 고정(2026-12-01 사용자 요청: 클릭했다고 타이틀이 변하면 안 됨).
  const manual = (home?.mode ?? '운영') === '운영';
  const v = (val: string | null | undefined, ph: string) => (manual ? (val && val.trim() ? { t: val, muted: false } : { t: ph, muted: true }) : { t: ph, muted: false });
  // 추천 카드 위 타이틀 — 타이틀 유형만. 운영 미입력 시 '타이틀 없는 Case'로 아예 노출 안 함.
  // 2026-12-14 사용자: 타이틀 유형은 비어 있어도 타이틀 자리를 placeholder(회색)로 보여 준다 — 아무것도 없으면 어디가 타이틀인지 모름.
  //  (실서비스에서 미입력이면 타이틀 없이 노출되는 건 그대로 — 미리보기 표기만.)
  const showTop = hasTitle;
  const top = v(home?.topTitle, manual ? '상단 타이틀' : '{타이틀}');
  const card = v(home?.cardTitle, manual ? '카드 내 타이틀' : '{추천 카드 내용}');
  const btn = v(home?.btnLabel, manual ? '버튼명' : '{버튼}');
  const showImage = manual ? home?.imageOn !== false : true; // 운영·미등록이면 카드 이미지 미노출
  const q1 = v(home?.q1, manual ? '추천 질의 1' : '{추천 질의 1}');
  const q2 = v(home?.q2, manual ? '추천 질의 2' : '{추천 질의 2}');
  return (
    <section className="space-y-3">
      {/* 상단 타이틀(타이틀 유형만) — FO 그대로 큰 제목(SB node 30470). */}
      {showTop && <p className={cn('px-0.5 text-[20px] font-bold leading-[28px] whitespace-pre-line [word-break:keep-all]', top.muted ? 'text-[#9aa6c4]' : 'text-[#1a1a1a]')}>{top.t}</p>}
      {/* 추천 카드 — 라벤더 카드: 좌(제목 + 버튼 알약) / 우(이미지). 타이틀 없는 유형은 제목을 더 크게(SB node 30130). */}
      <div className="flex items-center gap-3 rounded-[20px] bg-gradient-to-br from-[#eef1fc] to-[#ece7f8] p-5">
        <div className="min-w-0 flex-1">
          <p className={cn('whitespace-pre-line [word-break:keep-all] font-bold', showTop ? 'text-[15px] leading-[21px]' : 'text-[18px] leading-[26px]', card.muted ? 'text-[#9aa6c4]' : 'text-[#1a1a1a]')}>{card.t}</p>
          <span className={cn('mt-3 inline-block rounded-full border bg-white px-4 py-2 text-[12px] font-bold', btn.muted ? 'border-[#e3e6ef] text-[#9aa6c4]' : 'border-[#d2c7f0] text-[#5b4bd6]')}>{btn.t}</span>
        </div>
        {showImage && (home?.imageUrl
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={home.imageUrl} alt="홈 카드 이미지" className="h-[76px] w-[76px] shrink-0 rounded-[16px] object-cover" />
          : <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#cdd9f4] to-[#b6c6ec] text-[10px] font-semibold text-[#7c8bbf]">IMG</div>)}
      </div>
      {/* 추천 질의 — 전체폭 흰 알약(좌측 정렬). */}
      <div className="space-y-2">
        {[q1, q2].map((qq, i) => (
          <div key={i} className={cn('rounded-full bg-white px-4 py-3 text-[13px] font-medium shadow-sm', qq.muted ? 'text-[#9aa6c4]' : 'text-[#454f59]')}>{qq.t}</div>
        ))}
      </div>
    </section>
  );
}

function LoadCornerModal({ corners, targetZone, onClose, onAdd, onToast, initialPicked, title, addLabel }: { corners: LibCorner[]; targetZone?: Zone; onClose: () => void; onAdd: (cs: LibCorner[]) => void; onToast: (m: string) => void; initialPicked?: string[]; title?: string; addLabel?: string }) {
  const personalMode = targetZone === 'personal'; // 개인화 영역 등록 → 수동 전용 유형은 선택 불가
  const [q, setQ] = React.useState('');
  const [tab, setTab] = React.useState('전체');
  // 그룹 키 = 혜택형은 중분류(제휴사형·미션형…), 그 외(배너형)는 유형. 탭·칩·접기 기준.
  const gk = (c: Pick<LibCorner, 'cornerType' | 'subType'>) => c.subType ?? c.cornerType;
  // 껍데기 단위로 접기 — 같은 (그룹 · 배열) 는 대표 하나만. 제목 = '혜택형 · 제휴사형 · 리스트형' 3뎁스 경로(가운데점 통일, 2026-11-30 사용자 요청).
  const shells = React.useMemo(() => {
    const seen = new Set<string>(); const out: (LibCorner & { shell: string; shellTop: string; shellTitle: string; shellType: string; shellSub: string })[] = [];
    for (const c of corners) {
      // 혜택형(subType)은 카탈로그 레이아웃명(리스트형·출석체크형·룰렛형…)으로 구분 — detail이 같아도 접히지 않게.
      const sl = c.subType ? (c.layout ?? shellLayout(c)) : shellLayout(c);
      const key = `${c.cornerType}|${c.subType ?? ''}|${sl}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const top = c.subType ? '혜택형' : c.cornerType;
      const lay = layoutLabel(sl) || sl;
      // 표기(2026-12-10 사용자 요청): 대분류 폐지 — 중분류가 코너 유형, 배열은 '~타입'. 업무 진입형만 '업무진입형 › 퀵메뉴타입'.
      const d = c.subType ? cornerTypeDisplay('혜택형', c.subType, lay)
        : c.cornerType === '배너형' ? { type: '배너형', sub: /스와이프|복수/.test(`${sl} ${c.layoutDetail ?? ''}`) || c.bannerCount > 1 ? '복수타입' : '단수타입' }
        : c.cornerType === '홈형' ? cornerTypeDisplay('메인형', '추천형', lay)  // '타이틀+추천카드타입'·'추천카드타입'(2026-12-14 표기 통일)
        : c.cornerType === '업무 진입형' ? { type: cornerTypeLabel(c.cornerType), sub: /카테고리|퀵|탭/.test(`${sl} ${c.layoutDetail ?? ''} ${lay}`) ? '퀵메뉴타입' : lay.replace(/형$/, '타입') }
        : { type: cornerTypeLabel(c.cornerType) || c.cornerType, sub: lay.replace(/형$/, '타입') };
      out.push({ ...c, shell: sl, shellTop: top, shellTitle: `${d.type} · ${d.sub}`, shellType: d.type, shellSub: d.sub });
    }
    return out;
  }, [corners]);
  // 상단 탭 = 전체 + 코너 유형(제휴사형·이벤트형 … 배너형·업무진입형·추천형). 대분류(혜택형) 탭은 없앴다(2026-12-10 사용자 요청).
  const TYPE_ORDER = ['제휴사형', '이벤트형', '미션형', '혜택프로그램형', '이용지원형', '바코드형', '배너형', '업무진입형', '추천형'];
  const TABS = React.useMemo(() => {
    const set = new Set(shells.map((c) => c.shellType));
    return ['전체', ...TYPE_ORDER.filter((t) => set.has(t)), ...[...set].filter((t) => !TYPE_ORDER.includes(t))];
  }, [shells]);
  const countOf = (t: string) => (t === '전체' ? shells.length : shells.filter((c) => c.shellType === t).length);
  const list = shells.filter((c) => (tab === '전체' || c.shellType === tab) && (!q || c.shellTitle.includes(q) || gk(c).includes(q)));
  // 멀티셀렉 — 체크된 코너 집합 + 우측 미리보기용 포커스
  const [picked, setPicked] = React.useState<Set<string>>(new Set(initialPicked ?? []));
  const [focusId, setFocusId] = React.useState<string | null>(shells[0]?.id ?? null);
  const sel = shells.find((c) => c.id === focusId) ?? null;
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex h-[82vh] w-full max-w-[1040px] overflow-hidden rounded-[16px] bg-white shadow-[var(--dlg-shadow)]" onClick={(e) => e.stopPropagation()}>
        {/* 좌: 유형 상단 탭 + 검색 + 코너 목록 */}
        <div className="flex w-[380px] shrink-0 flex-col border-r border-[var(--line2)]">
          <div className="flex items-center justify-between px-5 pt-4">
            <h3 className="text-[17px] font-bold text-[var(--ink)]">{title ?? '코너 추가'} <span className="ml-1 text-[13px] font-medium text-[var(--ink4)]">코너 유형 관리</span></h3>
          </div>
          {/* 유형 탭 — 전체 + 7종(코너 유형 관리). 빈 유형은 비활성 */}
          <div className="flex flex-wrap gap-1.5 px-5 pb-1 pt-3">
            {TABS.map((t) => {
              const cnt = countOf(t); const active = tab === t; const empty = cnt === 0 && t !== '전체';
              return (
                <button key={t} type="button" disabled={empty} onClick={() => setTab(t)}
                  className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition',
                    active ? 'border-[var(--ac)] bg-[var(--ac)] text-white'
                    : empty ? 'cursor-not-allowed border-[var(--line2)] bg-[var(--th)] text-[var(--ink5)]'
                    : 'border-[var(--line2)] bg-white text-[var(--ink2)] hover:border-[var(--line3)] hover:bg-[var(--th)]')}>
                  {t}<span className={cn(active ? 'text-white/80' : 'text-[var(--ink4)]')}>{cnt}</span>
                </button>
              );
            })}
          </div>
          <div className="px-5 pb-3 pt-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="코너명 검색" className="h-[38px] w-full rounded-[var(--r-field)] border border-[var(--line3)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
          </div>
          <div className="px-5 pb-1 text-[12px] font-semibold text-[var(--ink3)]">{tab === '전체' ? '전체' : tab} <span className="text-[var(--ink4)]">{list.length}</span></div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
            {list.length === 0 ? <p className="py-8 text-center text-[13px] text-[var(--ink4)]">검색 결과가 없습니다.</p> : list.map((c) => {
              const on = picked.has(c.id);
              const blocked = personalMode && !c.canPersonal; // 개인화 영역 등록인데 수동 전용 → 선택 불가
              return (
                // 카드 본문 클릭 = 미리보기(보기)만, 선택(추가 대상)은 체크박스로 분리 — 다시 보려고 눌러도 선택이 꺼지지 않게(2026-11-10 사용자 요청).
                <div key={c.id} role="button" tabIndex={0} onClick={() => setFocusId(c.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFocusId(c.id); } }}
                  className={cn('flex w-full cursor-pointer items-start gap-2.5 rounded-[10px] border px-3.5 py-3 text-left transition', blocked && 'opacity-55', on ? 'border-[var(--ac)] bg-[var(--ac2)]' : focusId === c.id ? 'border-[var(--line3)] bg-[var(--th)]' : 'border-[var(--line2)] hover:border-[var(--line3)]')}>
                  <button type="button" aria-label="이 코너 선택" disabled={blocked} onClick={(e) => { e.stopPropagation(); if (blocked) { onToast('이 코너 유형은 수동(운영자 지정) 전용이라 개인화 영역에 등록할 수 없어요.'); return; } toggle(c.id); setFocusId(c.id); }}
                    className={cn('mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border transition', blocked ? 'cursor-not-allowed border-[var(--line3)] bg-[var(--th)]' : on ? 'border-[var(--ac)] bg-[var(--ac)] text-white' : 'border-[var(--line3)] bg-white hover:border-[var(--ac)]')}>{on && !blocked && <Check className="h-3 w-3" />}</button>
                  {/* 3뎁스 — 위: 제휴사형(중분류) 굵게 + 리스트형(배열) 보조 + 운영여부 배지(우) · 아래: 혜택형(대분류 칩) (2026-12-03 사용자 요청: 중분류 이름을 위로, 대분류 칩은 아래로). */}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="truncate text-[14px] font-bold text-[var(--ink)]">{c.shellType}</span>
                        <span className="shrink-0 text-[12px] font-medium text-[var(--ink4)]">{c.shellSub}</span>
                        {blocked && <span className="shrink-0 text-[11px] font-semibold text-[#b3b9c0]">· 개인화 불가</span>}
                      </span>
                      <span className={cn('ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold', c.canPersonal ? 'bg-[#F2ECFB] text-[#6D28D9]' : 'bg-[#eef0f2] text-[#697582]')}>{c.operMode}</span>
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        {/* 우: 선택 코너 — 화면 구성 미리보기 + 기본 노출 조건 + 추가 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 px-6 pt-5">
            {sel && <span className="rounded-[6px] bg-[var(--th)] px-2 py-1 text-[12px] font-semibold text-[var(--ink3)]">{sel.id.slice(-8).toUpperCase()}</span>}
            {sel ? (
              // 제휴사형(중분류)이 리스트형(배열)보다 중요 — 중분류 굵게, 배열은 보조(2026-11-25 사용자 요청).
              <span className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate text-[16px] font-bold text-[var(--ink)]">{sel.shellType}</span>
                <span className="shrink-0 text-[13px] font-medium text-[var(--ink4)]">{sel.shellSub}</span>
              </span>
            ) : <span className="text-[16px] font-bold text-[var(--ink)]">코너를 선택하세요</span>}
            {sel && <><span className="text-[12px] text-[var(--ink4)]">v1.0.0</span><span className="rounded-[6px] bg-[#eefaf1] px-2 py-0.5 text-[11px] font-semibold text-[#00a058]">운영</span></>}
            <button type="button" onClick={onClose} className="ml-auto rounded-[6px] p-1 text-[var(--ink3)] hover:bg-[var(--th)]"><X className="h-4.5 w-4.5" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            {sel ? (
              <>
                <p className="mb-2 text-[14px] font-bold text-[var(--ink)]">화면 구성</p>
                {/* 미리보기 폭 축소 — 코너 유형 관리처럼 폰 폭(최대 300px)으로 가운데 정렬(2026-11-05 사용자 요청). */}
                <div className="rounded-[14px] border border-[var(--line2)] bg-[var(--th)] p-4">
                  <div className="mx-auto w-full max-w-[320px]">
    {/* 혜택형(subType)은 코너 유형 관리·빌더와 '동일한' 렌더러(BenefitCornerPreview, 전 요소 ON)로 — 불러오기/미리보기 UI 일치(2026-11-26 사용자 요청). 그 외(배너형·업무진입형)는 껍데기 가이드. */}
                    {sel.subType
                      ? <BenefitCornerPreview mid={sel.subType} layout={sel.layout ?? sel.shell} variant="detail" />
                      : sel.cornerType === '배너형'
                      ? <BannerShellPreview multi={/스와이프|복수/.test(`${sel.shell ?? ''} ${sel.layout ?? ''} ${sel.layoutDetail ?? ''}`)} size="md" />
                      : sel.cornerType === '홈형'
                      ? <HomeCardPreview hasTitle={(sel.layout ?? '').includes('타이틀')} />
                      : <CornerBlock corner={sel.preview} />}
                  </div>
                </div>
                <p className="mb-2 mt-5 text-[14px] font-bold text-[var(--ink)]">기본 노출 조건</p>
                <div className="rounded-[10px] bg-[var(--th)] px-4 py-3 text-[13px] leading-relaxed text-[var(--ink2)]">
                  <b className="text-[var(--ink3)]">WHEN</b> 코너 유형 = <b className="text-[var(--ac)]">{sel.subType ?? sel.cornerType}</b> · 껍데기(레이아웃·노출 타입)만 들어옵니다. 내용은 추가 후 <b>② 수급</b>에서 채웁니다.
                </div>
              </>
            ) : <p className="py-10 text-center text-[13px] text-[var(--ink4)]">왼쪽에서 코너를 선택하세요.</p>}
          </div>
          <div className="border-t border-[var(--line2)] p-4">
            <button type="button" disabled={picked.size === 0} onClick={() => onAdd(corners.filter((c) => picked.has(c.id)))}
              className="h-[48px] w-full rounded-[10px] bg-[var(--ac)] text-[15px] font-bold text-white hover:bg-[var(--ac-h)] disabled:opacity-50">{addLabel ?? '이 코너 추가'}{picked.size > 0 ? ` (${picked.size})` : ''}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── SB 공통 Dialog · Alert · 섹션 상태 배지 (SB v0.41 PG558 A1~A7, 2026-12-14) ───────── */
// Dialog = [취소][확인/삭제] 두 버튼, Alert = [확인] 한 버튼. 토큰: r16 · padding 24 · 제목 20/700 · 버튼 gap 8.
function SbDialog({ title, body, confirmLabel = '확인', cancelLabel = '취소', danger, alert, busy, onConfirm, onCancel }: {
  title: string; body?: React.ReactNode; confirmLabel?: string; cancelLabel?: string; danger?: boolean; alert?: boolean; busy?: boolean;
  onConfirm: () => void; onCancel?: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4" onClick={() => { if (!busy) (onCancel ?? onConfirm)(); }}>
      <div role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] rounded-[16px] bg-white p-6 shadow-[0_24px_22px_#2222220d,0_0_2px_#2222221a]">
        <h3 className="text-[20px] font-bold leading-[28px] tracking-[-0.6px] text-[var(--ink)]">{title}</h3>
        {body && <p className="mt-2 text-[14px] leading-[20px] text-[var(--ink2)]">{body}</p>}
        <div className="mt-6 flex justify-end gap-2">
          {!alert && <button type="button" disabled={busy} onClick={onCancel} className="h-[38px] rounded-[6px] border border-[var(--line3)] bg-white px-4 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)] disabled:opacity-50">{cancelLabel}</button>}
          <button type="button" disabled={busy} onClick={onConfirm} autoFocus
            className={cn('h-[38px] rounded-[6px] px-4 text-[13px] font-bold text-white disabled:opacity-60', danger ? 'bg-[#ed3b3e] hover:opacity-90' : 'bg-[var(--ac)] hover:bg-[var(--ac-h)]')}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
/** 섹션 상태 배지 — '미작성' ↔ '작성완료'. 템플릿 기본 정보·템플릿 구성·코너 기본 정보·코너 콘텐츠 구성 방식·코너 콘텐츠 설정 헤더 공통(SB 4·5·6). */
function SecStatus({ done }: { done: boolean }) {
  return done
    ? <span className="shrink-0 rounded-[4px] bg-[#eefaf1] px-1.5 py-0.5 text-[11px] font-semibold text-[#00a058]">작성완료</span>
    : <span className="shrink-0 rounded-[4px] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink3)] ring-1 ring-inset ring-[var(--line2)]">미작성</span>;
}
/** 템플릿 기본 정보 편집값(SB 4-1~4-7). 저장은 '임시 저장'·'저장'에서 한다. */
type TplMeta = { name: string; login: string; isDefault: boolean; startAt: string; endAt: string; onApproval: boolean; displayOn: boolean; memo: string };
const TPL_NAME_MAX = 30;
const TPL_MEMO_MAX = 100;
function tplMetaOf(t: PTemplate | undefined, isNew: boolean): TplMeta {
  if (!t) return { name: '', login: '로그인', isDefault: false, startAt: '', endAt: '', onApproval: false, displayOn: false, memo: '' };
  const login = t.conditionGroup || '로그인';
  return {
    // 구버전에서 만든 신규 템플릿의 자동 이름('새 템플릿')은 빈 값으로 본다(SB: 진입 시 Default=빈 값).
    name: isNew && t.name === '새 템플릿' ? '' : t.name,
    login,
    isDefault: login === '로그인' ? false : t.isDefault,   // SB 4-2: 로그인이면 기본 템플릿 여부 N 고정
    startAt: toLocalInput(t.startAt), endAt: toLocalInput(t.endAt), onApproval: t.startAtOnApproval,
    displayOn: t.displayOn, memo: t.memo ?? '',
  };
}
/** 전시 기간 중복(SB 4-4, PI-DSP-PGE-003) — 같은 로그인 조건 · 기본 템플릿 제외 · 기간이 겹치는 다른 템플릿이 있으면 true. 기간이 하나도 없는 템플릿은 비교하지 않는다. */
function periodOverlaps(meta: TplMeta, selfId: string, all: PTemplate[]): boolean {
  if (meta.isDefault) return false;
  const now = Date.now();
  const ms = (v: string | null | undefined) => (v ? new Date(v).getTime() : NaN);
  const aS = meta.onApproval ? now : ms(meta.startAt);
  const aE = ms(meta.endAt);
  if (Number.isNaN(aS) && Number.isNaN(aE)) return false;
  return all.some((t) => {
    if (t.id === selfId || t.isDefault || (t.conditionGroup || '로그인') !== meta.login) return false;
    const bS = t.startAtOnApproval ? now : ms(t.startAt);
    const bE = ms(t.endAt);
    if (Number.isNaN(bS) && Number.isNaN(bE)) return false;
    const s1 = Number.isNaN(aS) ? -Infinity : aS, e1 = Number.isNaN(aE) ? Infinity : aE;
    const s2 = Number.isNaN(bS) ? -Infinity : bS, e2 = Number.isNaN(bE) ? Infinity : bE;
    return s1 < e2 && s2 < e1;
  });
}

/* ───────── 루트 ───────── */
export function ProcessBuilder({ data, isNew = false }: { data: ProcessData; isNew?: boolean }) {
  const router = useRouter();
  const [basicOpen, setBasicOpen] = React.useState(isNew); // 신규 추가=펼침, 기존 접근=접힘(2026-10-28)
  const [activeId, setActiveId] = React.useState(data.activeTemplateId);
  // 아코디언 — 한 번에 하나의 템플릿만 펼침
  const [openId, setOpenId] = React.useState<string | null>(data.activeTemplateId);
  const [selCorner, setSelCorner] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(data.templates.map((t) => [t.id, t.corners[0]?.id ?? ''])));
  const [loadModal, setLoadModal] = React.useState<{ tid: string; zone?: Zone } | null>(null); // 코너 불러오기 모달(대상 템플릿 + 등록할 영역)
  const [fbMode, setFbMode] = React.useState(false); // 미리보기 정상 ↔ 폴백(CVM 비었을 때)
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = React.useCallback((m: string) => {
    setToastMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 2400);
  }, []);
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // 템플릿 기본 정보(SB 4-1~4-7) — 편집값을 들고 있다가 '임시 저장'·'저장'에서 저장한다(2026-12-14 SB v0.41 정렬).
  const tplInit = React.useMemo(() => {
    const t = data.templates.find((x) => x.id === data.activeTemplateId) ?? data.templates[0];
    return tplMetaOf(t, isNew);
  }, [data.templates, data.activeTemplateId, isNew]);
  const [meta, setMeta] = React.useState<TplMeta>(tplInit);
  const [metaBase, setMetaBase] = React.useState<TplMeta>(tplInit);   // 마지막 저장 시점 값 — 변경 여부 판정용
  const patchMeta = (p: Partial<TplMeta>) => setMeta((m) => ({ ...m, ...p }));
  // SB Dialog/Alert — A2 저장 확인 · A3 저장 오류 · A5 이탈 · A6 기본 템플릿 교체 · A7 기간 오류
  const [dlg, setDlg] = React.useState<null | { kind: 'save' } | { kind: 'saveErr' } | { kind: 'leave'; href: string } | { kind: 'default' } | { kind: 'period' }>(null);
  const [busy, setBusy] = React.useState(false);

  // 구성 검증 — 하단 결과 패널(order3-create 레퍼런스)
  const [panelOpen, setPanelOpen] = React.useState(false);
  // 검증은 바꿀 때마다 자동으로 다시 계산한다(아래 liveIssues). 하단 알약·'필수 N/M'은 결과 패널만 연다(2026-12-09 사용자).
  //  이슈의 '코너로 이동' — 해당 코너를 선택해 리스트·미리보기를 그 위치로 스크롤한다.
  const gotoIssue = (it: Issue) => {
    if (it.templateId) { setActiveId(it.templateId); setOpenId(it.templateId); }
    if (it.templateId && it.cornerId) setSelCorner((m) => ({ ...m, [it.templateId as string]: it.cornerId as string }));
    setPanelOpen(false);
  };

  const activeTemplate = data.templates.find((t) => t.id === activeId) ?? data.templates[0];
  // 단일 템플릿 뷰 — 클릭해 들어온 그 템플릿 하나만 보여준다(2026-10-21)
  const templates = activeTemplate ? [activeTemplate] : [];
  const activeSel = activeTemplate ? selCorner[activeTemplate.id] : null;

  // 코너 순서·존의 공유 상태 — 리스트(BandedCorners)와 미리보기가 같은 state를 본다.
  //  드래그/고정으로 즉시 미리보기 반영, 서버 refresh 시 활성 템플릿 코너로 재동기화(2026-10-21).
  // 미리보기 코너는 DB recSource를 '그대로' 쓴다 — 강제 동기화(syncRec) 제거. 새로고침 때마다 '추천 구좌'로 바뀌던 문제 해결(2026-11-26 사용자 요청: 왜 자꾸 돌아가냐). '추천 구좌(빈 구좌)'는 코너의 recSource가 실제로 'CVM 콘텐츠 연동'일 때(또는 운영자가 ②에서 구좌 전체 추천 선택 시)만.
  const [liveCorners, setLiveCorners] = React.useState<PCorner[]>(activeTemplate?.corners ?? []);
  // 서버 코너를 liveCorners에 반영하되, 운영자가 ②에서 로컬로 바꾼 값(recSource·존·미리보기·폴백)은 '유지'한다.
  //  zone 저장(setTestCornerZone) 등으로 서버가 리렌더될 때 recSource가 시드로 덮여 '구좌 전체 추천'이 원복되던 문제 해결(2026-11-27 사용자 요청). 새 코너(코너 추가)는 그대로 추가.
  React.useEffect(() => {
    const server = activeTemplate?.corners ?? [];
    setLiveCorners((prev) => {
      const byId = new Map(prev.map((c) => [c.templateCornerId, c]));
      return server.map((sc) => {
        const local = byId.get(sc.templateCornerId);
        return local ? { ...sc, recSource: local.recSource, isCvm: local.isCvm, zone: local.zone, preview: local.preview, fallback: local.fallback } : sc;
      });
    });
  }, [activeTemplate?.corners]);
  const totalCorners = liveCorners.length;
  // 노출 토글(코너 카드)로 숨긴 코너 — 좌측 미리보기에서도 빠진다(2026-11-12 사용자 요청). templateCornerId 기준.
  //  TemplateCorner.visible에 저장 — 새로고침해도 숨김 유지(2026-12-09 사용자: 설정 전부 자동 저장).
  const [hiddenIds, setHiddenIds] = React.useState<Set<string>>(() => new Set(data.templates.flatMap((t) => t.corners.filter((c) => c.hidden).map((c) => c.templateCornerId))));
  const hiddenRef = React.useRef(hiddenIds);
  hiddenRef.current = hiddenIds;
  const onToggleHidden = React.useCallback((tcid: string) => {
    const willHide = !hiddenRef.current.has(tcid);
    setHiddenIds((prev) => { const n = new Set(prev); willHide ? n.add(tcid) : n.delete(tcid); return n; });
    void saveStore.track(() => setTestCornerVisible(tcid, !willHide));
  }, []);

  // 거버넌스 — 상품 전시 등록과 동일하게 '필수 섹션 완료' 상태로 관리(섹션 배지 + 하단 N/M 완료·승인요청). 2026-10-28 사용자 요청.
  // 필수 3개 = ① 기본 정보(템플릿 이름) ② 템플릿 구성(코너 1개 이상) ③ 구성 검증(오류 0건).
  //  ③은 컨테이너명·코너 유무에 더해 '노출 중인 코너에 담긴 컴포넌트가 있는가'(cornerContentIssue, PG-DSP-WFL-001 필수값 체크)를 코너별로 본다.
  const liveIssues = React.useMemo<Issue[]>(() => {
    if (!activeTemplate) return [];
    const base = validate({ ...data, templates: [{ ...activeTemplate, corners: liveCorners }] });
    const content: Issue[] = [];
    liveCorners.forEach((c, i) => {
      // SB 5-2: 노출 토글을 Off한 코너도 필수값을 검증한다.
      for (const msg of cornerContentIssues(c)) content.push({ level: '오류', area: '코너 콘텐츠', detail: `${i + 1}번 코너 '${cornerNameDisp(c)}' — ${msg}`, templateId: activeTemplate.id, cornerId: c.id });
    });
    // 오류를 먼저, 경고를 뒤에.
    const all = [...base, ...content];
    return [...all.filter((x) => x.level === '오류'), ...all.filter((x) => x.level === '경고')];
  }, [data, activeTemplate, liveCorners, hiddenIds]);
  const errCount = liveIssues.filter((i) => i.level === '오류').length;
  const warnCount = liveIssues.length - errCount;
  // SB 4: 템플릿 기본 정보 필수값 — 템플릿명 · 로그인 조건 · 기본 템플릿 여부 · 전시 기간(시작=승인일시 또는 입력, 종료=기본 템플릿 N일 때) · 전시 여부.
  const periodErr = !meta.onApproval && !!meta.startAt && !!meta.endAt && new Date(meta.startAt).getTime() >= new Date(meta.endAt).getTime();
  const overlap = activeTemplate ? periodOverlaps(meta, activeTemplate.id, data.templates) : false;
  const basicMissing = !meta.name.trim() ? '템플릿명을 입력해 주세요'
    : (!meta.onApproval && !meta.startAt) ? '전시 시작 일시를 입력해 주세요'
    : (!meta.isDefault && !meta.endAt) ? '전시 종료 일시를 입력해 주세요'
    : periodErr ? '종료일은 시작일보다 크게 입력해야 합니다'
    : overlap ? '같은 조건 그룹에 전시 기간이 겹치는 템플릿이 있습니다' : null;
  const basicDone = !basicMissing;
  const composeDone = totalCorners > 0;
  const validateDone = errCount === 0;
  const save = useSaveState();
  // 필수 항목 — 무엇이 남았는지 패널·저장 툴팁에서 그대로 보여 준다(2026-12-09 사용자: '필수 2/3'이 뭘 뜻하는지 안 보임).
  const reqItems = [
    { label: '템플릿 기본 정보', done: basicDone, hint: basicMissing ?? '' },
    { label: '템플릿 구성', done: composeDone, hint: '코너를 1개 이상 배치해 주세요' },
    { label: '구성 검증', done: validateDone && !(save.blankNames ?? []).length, hint: (save.blankNames ?? []).length ? '코너명을 입력해 주세요' : `오류 ${errCount}건을 해결해 주세요` },
  ];
  const reqDone = reqItems.filter((r) => r.done).length;
  const reqTotal = reqItems.length;
  const reqLeft = reqItems.filter((r) => !r.done).map((r) => r.label).join(', ');
  // 변경 여부 — 템플릿 기본 정보 편집값 또는 코너 편집(자동 저장 발생)이 있으면 이탈 Dialog(A5)를 띄운다.
  const [cornerTouched, setCornerTouched] = React.useState(false);
  React.useEffect(() => { if (save.queued > 0 || save.pending > 0 || (save.touched ?? 0) > 0) setCornerTouched(true); }, [save.queued, save.pending, save.touched]);
  const metaDirty = JSON.stringify(meta) !== JSON.stringify(metaBase);
  const dirty = metaDirty || cornerTouched;
  const containerHref = `/admin/containers-test/c/${data.containerId}`;
  const leaveTo = (href: string) => { if (dirty) setDlg({ kind: 'leave', href }); else router.push(href); };
  const persistMeta = async () => {
    if (!activeTemplate) return;
    await saveBuilderTemplateMeta(activeTemplate.id, {
      name: meta.name, conditionGroup: meta.login, isDefault: meta.isDefault,
      startAt: meta.onApproval ? null : (meta.startAt || null), endAt: meta.isDefault ? null : (meta.endAt || null),
      startAtOnApproval: meta.onApproval, displayOn: meta.displayOn, memo: meta.memo || null,
    });
    setMetaBase(meta);
  };
  // 임시 저장(SB 10-2) — 필수값 검증 없이 저장하고 화면 유지. 실패하면 저장 오류 Alert(A3).
  const [savingNow, setSavingNow] = React.useState(false);
  const onTempSave = async () => {
    if (savingNow) return;
    setSavingNow(true);
    try {
      await saveStore.flush();
      if (saveStore.get().error) throw new Error('corner save failed');
      await persistMeta();
      setCornerTouched(false);
      toast('템플릿이 임시 저장되었습니다.');
    } catch { setDlg({ kind: 'saveErr' }); }
    finally { setSavingNow(false); }
  };
  // 저장(SB 10-3) — 저장 확인 Dialog(A2) → 저장 → 템플릿 상세로 이동 후 토스트. 실패하면 A3.
  //  템플릿 상세(PG556) 화면이 아직 없어 템플릿 목록이 있는 컨테이너 상세로 이동한다.
  const nameBlank = (save.blankNames ?? []).length > 0;  // 코너명 비어 있음(SB 6-2 필수)
  const canSave = basicDone && composeDone && validateDone && !nameBlank;
  const doSave = async () => {
    setBusy(true);
    try {
      await saveStore.flush();
      if (saveStore.get().error) throw new Error('corner save failed');
      await persistMeta();
      setDlg(null);
      router.push(`${containerHref}?saved=template`);
    } catch { setDlg({ kind: 'saveErr' }); }
    finally { setBusy(false); }
  };

  // 선택한 코너를 '양쪽' 모두 그 위치로 스크롤 — 좌측 디바이스 미리보기(pv-)와 가운데 코너 구성 리스트(chip-).
  //  미리보기를 클릭하면 코너 구성에서도 같이 스크롤돼 복잡한 정보에서 길을 잃지 않게 한다(2026-11-05 사용자 요청).
  React.useEffect(() => {
    if (!activeSel) return;
    // '왔다갔다' 버그(2026-11-26) 근본 원인 — pv-(미리보기)와 chip-(리스트)이 '공통 바깥 스크롤러'를 공유하는데,
    //  네이티브 scrollIntoView는 모든 스크롤 조상을 움직여 그 공통 스크롤러를 pv 위치→chip 위치로 연달아 당긴다.
    //  개인화 코너(룰렛·출석체크)는 선택 시 개인화 박스가 추가돼 레이아웃이 밀리면서 이 당김이 더 크게 겹쳐 튄다.
    //  → 각 앵커를 '가장 가까운(전용) 스크롤러' 안에서만, 보이지 않을 때만 이동. 공통 바깥 스크롤러는 건드리지 않아 싸움이 사라진다.
    const scrollWithinNearest = (id: string) => {
      const el = document.getElementById(id);
      if (!el) return;
      let sc: HTMLElement | null = el.parentElement;
      while (sc) {
        const o = getComputedStyle(sc).overflowY;
        if ((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 1) break;
        sc = sc.parentElement;
      }
      if (!sc) return;
      const er = el.getBoundingClientRect(), cr = sc.getBoundingClientRect();
      if (er.top < cr.top) sc.scrollTop -= cr.top - er.top;
      else if (er.bottom > cr.bottom) sc.scrollTop += er.bottom - cr.bottom;
      // 이미 전부 보이면 아무것도 하지 않는다(튐 방지).
    };
    // 레이아웃(개인화 박스)이 자리잡은 뒤 한 번만 이동 — 리플로우 도중 측정으로 인한 튐 방지.
    const raf = requestAnimationFrame(() => {
      scrollWithinNearest(`pv-${activeSel}`);
      scrollWithinNearest(`chip-${activeSel}`);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeSel, liveCorners.length]);

  // Figma BO 공통 textfield 토큰 — h38·r6·inset-x 14·본문 14·border #c4c9cf·포커스 border #b3b9c0+ring 2 #dce0e5
  const inputCls = 'h-[38px] w-full rounded-[var(--r-field)] border border-[var(--line3)] bg-white px-[14px] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink5)] focus:border-[var(--focus-border)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]';

  // 미리보기 컨트롤 — 디바이스 선택·줌·전체화면(SB 디바이스 프레임, 2026-11-17 사용자 요청).
  const [deviceIdx, setDeviceIdx] = React.useState(3); // 기본 Galaxy S24(360×800) — 폭 360 기준(2026-12-01 사용자 요청: 393이 너무 커서 360 정도로). 다른 기기는 드롭다운에서 선택.
  const device = DEVICE_PRESETS[deviceIdx];
  // 미리보기(인라인) 가로 상한 320 — 360→340(2026-12-04)→320(2026-12-15 사용자 요청).
  const devW = Math.min(device.w, 320);
  // 미리보기는 좌측 열(좁힘)에 맞춰 리플로우 — 사이즈 조절(줌) 제거(2026-11-19 사용자 요청).
  const [fullscreen, setFullscreen] = React.useState(false);
  // 디바이스 높이 — CSS 변수로 관리(하드코딩 금지, 2026-11-19 정식 스펙).
  //  height = clamp(414px, calc(var(--sc-h) − var(--seg-h) − var(--gap) − var(--dev-bottom)), 800px)
  //  너비는 aspect-ratio(기기 비율)로 자동 계산 — 고정하지 않음. transform:scale 금지, 프레임 overflow로 하단 잘라내기 금지.
  //  가용 높이 = 스크롤 컨테이너(상단 탭바·하단 액션바 사이 메인 영역) clientHeight − 세그먼티드 컨트롤 행 − 간격 − 하단 여백.
  //   고정값 아닌 --sc-h(컨테이너)·--seg-h(컨트롤 행)는 ResizeObserver로 실측해 변수에 주입. window(100vh/100dvh) 대신 실제 스크롤 컨테이너 기준이라 sticky가 유지된다.
  const stickyRef = React.useRef<HTMLDivElement>(null); // 좌측 컬럼(컨트롤 행 + 디바이스) = sticky 래퍼, 변수 보유
  const segRef = React.useRef<HTMLDivElement>(null);    // 세그먼티드 컨트롤 행(기본/폴백·디바이스)
  React.useEffect(() => {
    let ro: ResizeObserver | null = null;
    let raf = 0;
    let rafScroll = 0;
    let scrollEl: HTMLElement | null = null;
    let onScroll: (() => void) | null = null;
    const onResize = () => wire();
    function wire() {
      const wrap = stickyRef.current, seg = segRef.current;
      // 아직 DOM이 안 붙었으면 다음 프레임에 재시도(마운트 타이밍에 ref가 비어도 결국 변수를 채운다).
      if (!wrap || !seg) { raf = requestAnimationFrame(wire); return; }
      // 스크롤 컨테이너 = 가장 가까운 overflow-y auto/scroll 조상(= 헤더+2열을 담은 .overflow-y-auto)
      let sc: HTMLElement | null = wrap.parentElement;
      while (sc) { const o = getComputedStyle(sc).overflowY; if (o === 'auto' || o === 'scroll') break; sc = sc.parentElement; }
      // 하단 고정 액션 바(스크롤 영역의 다음 형제) — 디바이스 바닥 기준점.
      const bar = sc ? (sc.nextElementSibling as HTMLElement | null) : null;
      // --sc-h = '디바이스 래퍼의 현재 top → 액션 바 상단'까지의 높이. 래퍼는 sticky라 첫 화면(타이틀 보임)엔 아래로 밀렸다가 스크롤하면 top:0으로 고정된다.
      //  이 거리를 매번 재서 넣으면, 타이틀이 보이는 첫 화면에서도 디바이스가 액션 바를 넘지 않고(핏), 스크롤로 타이틀이 올라가면 그만큼 늘어난다(2026-12-06 사용자: 자꾸 길어지던 문제).
      const apply = () => {
        const wrapTop = wrap.getBoundingClientRect().top;
        const floor = bar ? bar.getBoundingClientRect().top : (sc ? sc.getBoundingClientRect().bottom : window.innerHeight);
        const avail = Math.max(300, Math.round(floor - wrapTop));
        wrap.style.setProperty('--sc-h', `${avail}px`);
        wrap.style.setProperty('--seg-h', `${Math.round(seg.getBoundingClientRect().height)}px`);
      };
      apply();
      ro = new ResizeObserver(apply);
      if (sc) ro.observe(sc);
      if (bar) ro.observe(bar);
      ro.observe(seg);
      // 스크롤로 래퍼의 top이 바뀌므로 스크롤마다 재측정(rAF 스로틀).
      if (sc) { scrollEl = sc; onScroll = () => { if (!rafScroll) rafScroll = requestAnimationFrame(() => { rafScroll = 0; apply(); }); }; sc.addEventListener('scroll', onScroll, { passive: true }); }
    }
    wire();
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(rafScroll); ro?.disconnect(); window.removeEventListener('resize', onResize); if (scrollEl && onScroll) scrollEl.removeEventListener('scroll', onScroll); };
  }, []);
  // 개인화 영역(1-1~1-3) 미리보기 — 혜택 카테고리 칩 바로 하위(디바이스 최상단). ON 슬롯의 디폴트 카드(또는 첫 카드) 1개를 프리셋 이미지로 노출.
  //  저장된 personalSlots에서 읽는다(등록/토글 → 저장 → router.refresh로 반영). CVM 실서비스는 N개 중 1개 택1이지만 빌더 미리보기는 디폴트(폴백)만.
  const personalPreview = (() => {
    const slots = parsePersonalSlots(activeTemplate?.personalSlots);
    const shown = SLOT_CODES
      .map((code) => ({ code, label: PERSONAL_SLOTS.find((s) => s.code === code)?.label ?? code, slot: slots[code] }))
      .filter((x) => x.slot.on && x.slot.cards.length > 0);
    if (shown.length === 0) return null;
    return (
      <div className="mb-2 space-y-2">
        {shown.map(({ code, label, slot }) => {
          const key = slot.defaultKey && slot.cards.some((c) => c.key === slot.defaultKey) ? slot.defaultKey : slot.cards[0].key;
          return (
            <div key={code} className="overflow-hidden rounded-xl border border-[#e4e0ff] bg-white shadow-sm">
              <div className="flex items-center gap-1 bg-[#f6f4ff] px-2.5 py-1 text-[10px] font-bold text-[#6D4AFF]">
                <span className="rounded-[4px] bg-[#ede9fe] px-1 py-0.5 tabular-nums">{code}</span>
                <span>{label} · 개인화</span>
                <span className="ml-auto font-medium text-[#9b8cff]">{slot.cards.length}개 중 1개</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={presetImg(key)} alt="" className="block w-full" />
            </div>
          );
        })}
      </div>
    );
  })();

  // 미리보기 본문(코너 매핑) — 디바이스 프레임·전체화면 모달에서 공용. 선택/폴백/숨김 로직 포함.
  // 코너 1개 미리보기 렌더 — 메인/전체화면 공용. (CVM 콘텐츠 자리 · 미노출 · 일반 카드)
  const renderPreviewCorner = (c: PCorner) => {
    if (!activeTemplate) return null;
    // 메인홈 인사말 + 혜택 바코드 오퍼 — CVM 자리 placeholder 대신 SB [홈]유형 실제 카드로(2026-11-25 사용자 요청: 메인홈 UI 맞춤).
    if (/혜택 바코드/.test(c.name) && c.preview) {
      return (
        <div key={c.id} id={`pv-${c.id}`} onClick={() => setSelCorner((m) => ({ ...m, [activeTemplate.id]: c.id }))}
          className={cn('cursor-pointer scroll-mt-4 rounded-[20px] ring-offset-2 transition', c.id === activeSel && 'ring-2 ring-[var(--ac)]')}>
          <MainHomeOfferCard corner={c.preview} />
        </div>
      );
    }
    const hidden = fbMode && c.isCvm && c.fallback === '미노출';
    const replaced = fbMode && c.isCvm && c.fallback === '운영자 편성으로 대체';
    // 운영자 편성 대체 세트(preview.fallbackSet) — ③과 따로 등록한 대체 콘텐츠로 그린다(2026-12-14). 편집 보조 키(items·copied)는 빼고 미리보기 필드만 덮는다.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fbSetPv = replaced ? ((c.preview as any)?.fallbackSet as Record<string, unknown> | undefined) : undefined;
    if (fbSetPv && c.preview) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { items: _i, copied: _c, ...fbFields } = fbSetPv;
      c = { ...c, preview: { ...c.preview, topMedia: null, ...fbFields, components: (fbFields.components as never) ?? [] } as PCorner['preview'] };
    }
    // 메인홈 코너는 CVM이어도 '구좌 placeholder' 대신 실제 콘텐츠로 그린다(SB [홈]유형 UI 맞춤, 2026-11-25 사용자 요청).
    // 구좌 전체 추천(CVM 콘텐츠 연동) = 이미지·문구·랜딩까지 추천이 고객마다 채우므로 빌더 미리보기엔 내용을 그리지 않고 '빈 구좌'로만 표시(2026-11-30 사용자 요청: 미리보기 아예 안 보여줌. B안 샘플 카드 폐기).
    // 홈형(추천카드)은 구좌 전체 추천(CVM)이어도 전용 HomeCardPreview로 렌더 — 빈 '추천 구좌' 슬롯으로 가로채지 않는다(2026-11-30 사용자 요청).
    const cvmContent = isRecSlotCorner(c) && !hidden && !replaced && !/메인홈/.test(c.name);
    // 구좌 전체 추천 + '이 코너 그대로'(혜택형) — 빈 슬롯 대신 이 코너 모양을 그리고, 행은 '추천이 채우는 자리'로 노출 개수만큼 보여준다(2026-12-10 사용자).
    const selfRec = c.recSource === 'CVM 콘텐츠 연동' && (c.cornerType === '혜택·오퍼형' || c.cornerType === '혜택형') && recScopeOf(c) === 'self' && !hidden && !replaced;
    if (cvmContent) {
      return (
        <div key={c.id} id={`pv-${c.id}`} onClick={() => setSelCorner((m) => ({ ...m, [activeTemplate.id]: c.id }))}
          className={cn('group flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-1.5 scroll-mt-4 rounded-[20px] border-2 border-dashed border-[#c3b4f2] bg-[#f6f3ff] px-4 py-7 text-center transition hover:border-[var(--ac)]', c.id === activeSel && 'border-[var(--ac)] ring-2 ring-[var(--ac)] ring-offset-2')}>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-bold text-[#6D28D9]"><Sparkles className="h-3 w-3" />개인화</span>
          <p className="text-[13px] font-bold text-[var(--ink)]">추천 구좌</p>
          {/* 추천 범위(2026-12-10) — 구좌는 하나만 그리고, '이 코너 그대로'인지 '후보 유형 N개 중 선택'인지는 한 줄로만 알린다(후보를 전부 그리지 않는다). */}
          {(() => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ps = (c.preview as any)?.perso as { scope?: string; types?: string[] } | undefined;
            const n = ps?.types?.length ?? 0;
            if (c.cornerType !== '혜택·오퍼형' && c.cornerType !== '혜택형') return null;
            return <p className="text-[11px] font-semibold text-[#6D28D9]">{n > 0 ? `후보 유형 ${n}개 중 추천이 1개 선택` : '후보 유형을 담아 주세요'}</p>;
          })()}
          <p className="text-[11px] leading-relaxed text-[var(--ink4)]">이미지·문구·랜딩까지 <b className="text-[#6D28D9]">추천이 고객마다</b> 채웁니다 · 빌더엔 내용 미표시</p>
        </div>
      );
    }
    if (hidden) {
      return (
        <div key={c.id} id={`pv-${c.id}`} onClick={() => setSelCorner((m) => ({ ...m, [activeTemplate.id]: c.id }))}
          className={cn('cursor-pointer scroll-mt-4 rounded-xl border border-dashed border-[#f2c47a] bg-[#fff8ef] px-3 py-4 text-center', c.id === activeSel && 'ring-2 ring-[var(--ac)] ring-offset-2')}>
          <EyeOff className="mx-auto mb-1 h-4 w-4 text-[#b67a12]" />
          <p className="text-[11px] font-semibold text-[#b67a12]">{c.name} · 미노출</p>
          <p className="text-[10px] text-[#c99a4e]">추천이 비어 노출되지 않아요</p>
        </div>
      );
    }
    return (
      <div key={c.id} id={`pv-${c.id}`} onClick={() => setSelCorner((m) => ({ ...m, [activeTemplate.id]: c.id }))}
        className={cn('relative cursor-pointer scroll-mt-4 rounded-[28px] ring-offset-2 transition', c.id === activeSel && 'ring-2 ring-[var(--ac)]')}>
        {replaced && <span className="absolute right-1 top-1 z-10 rounded-[4px] bg-[#e59a2a] px-1.5 py-0.5 text-[9px] font-bold text-white">운영자 편성 대체</span>}
        {selfRec && <span className="absolute right-1 top-1 z-10 inline-flex items-center gap-0.5 rounded-[4px] bg-[#6D28D9] px-1.5 py-0.5 text-[9px] font-bold text-white"><Sparkles className="h-2.5 w-2.5" />구좌 전체 추천</span>}
        {/* 전부 '코드'로 렌더 — 혜택형 코너는 SB 디자인을 코드로 재현한 BenefitPreviewCard. sbImage가 없어도 레이아웃에서 디자인 파생(옛 코너도 최신 카드로, 2026-11-25 사용자 요청). 그 외 유형은 CornerBlock. */}
        {(() => {
          // 홈형 추천카드(CN-DSP-0100) — 타이틀 + 추천 카드 / 추천 카드 전용 렌더(2026-11-30 사용자 요청).
          if (c.cornerType === '홈형') return <HomeCardPreview hasTitle={`${c.layoutDetail ?? ''} ${c.layout ?? ''} ${c.name}`.includes('타이틀')} home={c.preview?.home} />;
          // 추천질의형(홈 AI 질의 칩) — 전용 렌더(SB DSP_06 [홈]유형). layoutDetail/name으로 판정.
          const isRecQuery = /추천\s*질의/.test(`${c.layoutDetail ?? ''} ${c.name}`);
          if (isRecQuery && c.preview) return <RecQueryCard corner={c.preview} />;
          // 배너형 — 불러오기 전(빈 구좌)엔 코너 유형 관리와 '동일한' 셸 UI(BannerShellPreview), 운영자가 배너를 담으면(조회·불러오기) 그 실제 배너를 미리보기에 반영(2026-12-03 사용자 요청). CornerBlock(배너 캠페인 관리 등)은 불변.
          if (c.cornerType === '배너형') {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const bComps = (c.preview?.components ?? []).filter((x: any) => x.componentType === '배너형');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const hasRealBanner = bComps.some((x: any) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const img = (x.atoms ?? []).find((a: any) => a.atomType === 'IMAGE' || a.atomType === 'ICON');
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const txt = (x.atoms ?? []).find((a: any) => a.atomType === 'TEXT');
              const src = (img?.imageUrl ?? img?.content ?? '') as string;
              const title = ((txt?.content ?? '') as string).trim();
              return (!!src && /(^data:|^https?:|\/banner-)/i.test(src)) || (!!title && !/^(배너|배너 타이틀|Title|SubTitle)$/i.test(title));
            });
            // 운영자 편성+추천(recFilled) = 추천이 자리를 채우므로 기본 미리보기는 '셸' — 담긴 배너(운영자 편성 대체 ⑤)는 '폴백' 미리보기에서만 실배너로(replaced). 운영자 편성(직접)이면 항상 실배너(2026-12-03 사용자 요청).
            const recFilled = !!c.recSource && c.recSource !== '운영자 편성';
            if (hasRealBanner && (!recFilled || replaced)) return <CornerBlock corner={{ ...c.preview, cvmFillCount: 0 }} />;
            return <BannerShellPreview multi={/스와이프|복수/.test(`${c.layout ?? ''} ${c.layoutDetail ?? ''}`)} size="md" />;
          }
          const isBenefit = c.cornerType === '혜택형' || c.cornerType === '혜택·오퍼형';
          const design = benefitDesignKey(c.sbImage) ?? (isBenefit ? (() => {
            const l = c.layoutDetail ?? c.layout ?? '';
            return /바코드/.test(l) ? 'barcode' as const : /출석/.test(l) ? 'attendance' as const : /룰렛/.test(l) ? 'roulette' as const : /캐러셀|가로/.test(l) ? 'carousel' as const : 'list' as const;
          })() : null);
          // 중분류(mid) — 코너명 '중분류 · 레이아웃'의 앞 토막(예: '이벤트형'). 한 디자인(리스트형 등)을 여러 중분류가 공유하므로
          //  BenefitPreviewCard에 넘겨 타이틀·아이템 플레이스홀더가 실제 중분류로 치환되게 한다(2026-11-25 버그픽스).
          const mid = isBenefit ? (() => { const seg = (c.name.split('·')[0] ?? '').trim(); return /형$/.test(seg) ? seg : undefined; })() : undefined;
          // 썸네일 모양·아이템 버튼 — sbImage가 있으면 경로로, 없으면 중분류로 판정(이벤트/이용지원=사각 썸네일, 미션 리스트=우측 라벨 버튼).
          const squareThumb = c.sbImage ? /event|support/.test(c.sbImage) : (mid === '이벤트형' || mid === '이용지원형');
          const itemButton = c.sbImage ? c.sbImage.includes('mission') : (mid === '미션형' && design === 'list');
          if (design && c.preview) {
            // 코너 추가 미리보기 = 코너 추가 모달(BenefitCornerPreview)과 '동일한' 풀 패키지 — 배너·추천 맥락 헤더·추가 인포·하단 CTA 모두 포함(2026-11-27 사용자 요청: 모달이랑 동일하게, 배너·버튼 지우지 말 것).
            //  모든 코너에 일관 적용하므로 '선택'해도 배너가 뿅 나타나지 않음(선택 전후 동일). 운영자 편성 ↔ 운영자 편성+추천도 동일(구좌 전체 추천만 빈 구좌).
            // [룰] 추천 맥락 헤더 — 추천이 들어가는 모드(운영자 편성 + 추천 · 구좌 전체 추천) 모두에서 '디폴트 Y'. 운영자 편성은 미노출(2026-12-03 사용자 확정).
            // [룰 확정 2026-12-03] 추천 맥락 헤더는 '운영자 편성 + 추천'(recSource='CVM 데이터 연동')에서만 노출, 디폴트 Y. '운영자 편성'·'구좌 전체 추천'은 컬럼·미리보기 모두 없음.
            //  recSource로 판정(pickFillMode가 동기 반영) → fillMode 토글 effect 타이밍과 무관하게 항상 일치. 운영자 편성으로 바꾸면 맥락 헤더가 즉시 사라진다(과거: c.preview.contextHeader 잔존값이 남아 안 사라지던 버그).
            const ctxAllowed = c.recSource === 'CVM 데이터 연동';
            // 출석체크형·룰렛형 = 단일 노출 구좌라 랜딩 링크 버튼·추천 맥락 헤더 없음(SB 29527-70301·70619, 2026-12-04 사용자: 추천형이어도 둘 다 미사용). 수급·입력값과 무관하게 미리보기에서 강제 제거.
            const noMissionExtras = design === 'attendance' || design === 'roulette';
            // ③ 폼 입력·토글을 좌측 미리보기에 '다 반영'한다 — 각 값은 c.preview(입력값)를 따르고, 미설정(undefined)일 때만 풀 패키지 기본값 적용(2026-11-27 사용자 요청: 배너 끄면 꺼지고·코너 타이틀/서브 CTA 타이핑하면 보여야).
            const fullPreview = {
              ...c.preview,  // mainTitle(코너 타이틀)·subTitle(서브 CTA 버튼 텍스트) 등 입력값 그대로 사용
              bigBanner: c.preview.bigBanner ?? false,         // 상단 이미지: 기본 OFF(N) · Y로 켜면 ON(2026-11-30 사용자 요청: 모든 코너 디폴트 N)
              subTitle: null,                 // 랜딩 링크 버튼 없음 — SB v0.41 코너 카드에 없음(2026-12-14)
              contextHeader: (noMissionExtras || fbMode) ? false : (ctxAllowed ? (c.preview.contextHeader ?? true) : false), // 출석체크·룰렛: 추천 맥락 헤더 없음 · 폴백(미리보기) 뷰에선 추천 비활성이라 추천 맥락 헤더 아예 없음(2026-12-04 사용자: 폴백만 — 좌측 미리보기) / 그 외는 운영자 편성+추천만 노출
              information: !!c.preview.information && (!!fbSetPv || (c.recSource ?? '운영자 편성') === '운영자 편성'),  // 추가 인포메이션: 토글 Y + 운영자 편성일 때만(SB v0.41, 2026-12-14). 대체 세트는 그 값대로
              moreButtonUse: !!c.preview.moreButtonUse,          // 하단 CTA: 기본 OFF
            };
            if (selfRec) {
              // 내용은 추천이 고객마다 채우므로 타이틀은 자리표시자, 행은 '추천 자리'로 노출 개수(최대)만큼만 그린다. 운영자 편성 대체(⑤)에 담은 항목은 폴백 미리보기에서만.
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const cnt = Math.min(5, Math.max(1, Number(((c.preview as any)?.perso as { max?: number } | undefined)?.max ?? 3)));
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const recRows = Array.from({ length: cnt }, (_, i) => ({ id: `self-rec-${i}`, name: '', componentType: '혜택형', atoms: [], rec: true })) as any;
              return <BenefitPreviewCard corner={{ ...fullPreview, mainTitle: null, subTitle: null, bigBanner: false, information: false, moreButtonUse: false, components: recRows }} design={design} mid={mid} squareThumb={squareThumb} itemButton={itemButton} />;
            }
            return <BenefitPreviewCard corner={fullPreview} design={design} mid={mid} squareThumb={squareThumb} itemButton={itemButton} />;
          }
          // 퀵메뉴(업무 진입형 카테고리 탭)는 '보충 모델'이 아니라 12칸 고정+교체 모델 → 'CVM 추천 n~m칸' 보충 박스 미표시(2026-11-30 사용자 확정). 혜택형만 보충 박스.
          const isQuickMenuPv = c.cornerType === '업무 진입형' && /카테고리|칩/.test(`${c.layoutDetail ?? ''} ${c.layout ?? ''}`);
          if (isQuickMenuPv) {
            // 항상 2행(12칸) 유지. 운영자 편성(chipPlain)은 고정·추천 마커 없이 평면, 운영자 편성+추천은 2번째 '고정'·앞자리 추천. recSource로 판정 → 미편집 상태에서도 반영(2026-12-03 사용자: 운영자 편성도 2줄·고정 숨김).
            // 퀵메뉴 기본값(fillMode)은 '운영자 편성 + 추천'(line 895)이라, recSource 미설정(null·시드)도 mix로 본다 → 추천·고정 마커가 디폴트로 보인다. '운영자 편성'을 명시적으로 고를 때만 평면(2026-12-04 사용자: 업무진입형 추천 마커가 안 떠서).
            const recMode = c.recSource !== '운영자 편성';
            // 아이콘 = 운영자가 '메뉴 불러오기'로 담으면 그 메뉴 아이콘(chipIconForLabel, /assets/quickchip/*)을 같이 가져와 노출한다(2026-12-03 사용자 "아이콘도 같이 가져와야해").
            //  불러오지 않은 빈 칸은 애초에 아이콘이 null이라 '이미지 등록' 빈 박스로 뜨므로(시드 칩도 imageUrl 없음), 더 이상 quickchip 경로를 스트립하지 않는다.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            // chipPlain은 '수급(recSource)'에서 직접 파생한다. pushDataPreview가 심어둔 값이나 시드에 굳어진 값(stale)을 존중하지 않는다 —
            //  pushDataPreview의 chipPlain(=!mixMode)과 recMode(=recSource≠'운영자 편성')는 항상 같은 fillMode에서 나와 일치하므로, recMode로 통일하면 시드 기본(운영자 편성+추천)도 추천·고정이 뜬다(2026-12-04 사용자: 업무진입형 추천 마커가 안 떠서 — 굳어진 chipPlain=true가 모든 모드를 평면으로 덮던 버그).
            //  퀵메뉴는 아이콘 유무와 무관하게 항상 12칸(ChipHome)으로 그린다 — 아이콘 없는 메뉴만 저장돼 있으면 칩 2~3개짜리 탭으로 접혀 보이던 문제(2026-12-09 사용자: 전처럼 12개 다 보이게).
            //  저장 당시 모드(평면/추천)와 현재 수급이 다르면 자리 배치만 현재 모드로 옮긴다(평면 [A,B…] ↔ 추천 [추천, A(고정), 추천×4, B…]).
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ph = (k: number): any => ({ id: `qm-ph-${k}`, name: 'Menu', atomType: 'TEXT', content: 'Menu', imageUrl: null, altText: null, linkUrl: null });
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const relayout = (cc: any) => {
              const atoms = cc.atoms ?? [];
              if (cc.chipPlain === true && recMode) return [ph(0), atoms[0] ?? ph(1), ph(2), ph(3), ph(4), ph(5), ...atoms.slice(1)];
              if (cc.chipPlain === false && !recMode) return [atoms[1], ...atoms.slice(6)].filter(Boolean);
              return atoms;
            };
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const sel = (c.preview?.components ?? []).filter((cc: any) => cc.componentType === '선택형');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const comps = sel.length
              ? (c.preview?.components ?? []).map((cc: any) => cc.componentType === '선택형' ? { ...cc, atoms: relayout(cc), chipRows: 2, chipPlain: !recMode, chipVariant: 'home' } : cc)
              : [{ id: 'sel-anchor', name: '칩옵션', componentType: '선택형', chipRows: 2, chipPlain: !recMode, chipVariant: 'home', atoms: [] }, ...(c.preview?.components ?? [])];
            return <CornerBlock corner={{ ...c.preview, components: comps, cvmFillCount: 0 }} />;
          }
          return <CornerBlock corner={(c.recSource === 'CVM 데이터 연동')
            ? { ...c.preview, cvmFillCount: (c.preview?.cvmFillCount ?? 0) || 5, cvmFillMin: (c.preview?.cvmFillMin ?? 0) || 3 }
            : { ...c.preview, cvmFillCount: 0 }} />;
        })()}
      </div>
    );
  };
  // 미리보기 = 코너 리스트와 '같은 순서'로(2026-11-25 사용자 요청: 좌측 순서≠코너 순서 문제). 존 묶음 폐지.
  //  개인화 코너는 그 자리에서 보라 점선 박스로 감싸 '해당 고객만 노출'을 표시(순서는 유지).
  // SB 5-2: 노출 토글을 Off한 코너도 미리보기에 남기되 비활성(흐림)으로 표시한다(2026-12-14).
  const visibleCorners = activeTemplate ? liveCorners : [];
  const dimWrap = (c: PCorner, node: React.ReactNode) => hiddenIds.has(c.templateCornerId)
    ? <div key={c.templateCornerId} className="pointer-events-none opacity-40 grayscale" title="노출 Off 코너">{node}</div>
    : node;
  const previewBody = (activeTemplate && visibleCorners.length > 0) ? (
    <>
      {/* 홈형(메인형)은 개인화 필수(항상 노출 + 폴백)라 '해당 고객만 노출 (비해당 시 미노출)' 경고 배너를 안 씌운다 — 그냥 바로 렌더(2026-12-06 사용자). */}
      {visibleCorners.map((c) => (c.zone === 'personal' && c.cornerType !== '홈형') ? (
        <div key={c.templateCornerId} className="space-y-1.5 rounded-xl border-2 border-dashed border-[#c9b8f0] bg-[#faf8fe] p-2">
          <div className="flex items-center gap-1 px-0.5 text-[10px] font-extrabold text-[#6D28D9]">
            {/* 출석체크·룰렛(미션)=콘텐츠 추천이 아니라 '개인 참여 정보' 바인딩(모두에게 같은 미션, 값만 고객별). 그 외 개인화=콘텐츠 추천(2026-11-30 사용자 A안). */}
            <Sparkles className="h-3 w-3" /><span>{/(출석체크|룰렛)/.test(c.name) ? '개인 참여 정보 · 고객별 참여 상태 (@me)' : '개인화 · 해당 고객만 노출 (비해당 시 미노출)'}</span>
          </div>
          {renderPreviewCorner(c)}
        </div>
      ) : renderPreviewCorner(c)).map((node, i) => dimWrap(visibleCorners[i], node))}
    </>
  ) : (
    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 text-[13px] text-slate-400">코너 구성 시 미리보기가 표시됩니다.</div>
  );

  // 메인홈(AI 어시스턴트) — SB [홈]유형 배경(연보라 그라데이션)만. 하단 AI 입력바는 제거(2026-11-26 사용자 요청).
  const isMainHome = /메인홈/.test(data.containerName);
  const mainHomeBg = 'bg-gradient-to-b from-[#fcfcff] via-[#f1f3ff] to-[#e6ebfb]';

  return (
    <ProductCatalogCtx.Provider value={data.catalogByType ?? {}}>
    <div className="relative flex h-full flex-col overflow-hidden rounded-t-[16px] border border-[var(--line2)] bg-white">
      {/* 헤더 + 2열을 한 스크롤 영역에 — 스크롤하면 헤더(타이틀)는 올라가고 디바이스는 sticky로 고정(2026-11-06 사용자 요청: 상품 전시 관리처럼). */}
      <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="px-6 pb-2 pt-4">
        {/* 브레드크럼 — 각 단계 클릭 시 상위(뒷) 페이지로 이동(2026-11-12 사용자 요청). 현재 페이지(컨테이너명)만 비링크. */}
        {/* SB 1: 홈 › 전시관리 › 전시화면 관리 › {컨테이너명}. '전시화면 관리' 클릭 → 컨테이너 상세(PG488), 변경 내용이 있으면 이탈 Dialog(A5). 제목 = 템플릿명. */}
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] leading-[18px] text-[var(--ink3)]">
          <span>홈</span><ChevronRight className="h-3.5 w-3.5 opacity-50" />
          <span>전시관리</span><ChevronRight className="h-3.5 w-3.5 opacity-50" />
          <button type="button" onClick={() => leaveTo(containerHref)} className="hover:text-[var(--ink)] hover:underline">전시화면 관리</button>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" /><span className="font-semibold text-[var(--ink)]">{data.containerName}</span>
        </nav>
        <div className="mt-1.5 flex items-center gap-2">
          <h1 className="text-[20px] font-bold leading-[28px] tracking-[-0.3px] text-[var(--ink)]">{meta.name.trim() || '템플릿 등록'}</h1>
        </div>
      </div>

      {/* 2열 — 좌 디바이스(sticky) · 우 콘텐츠. 좌측 열은 max-content = 디바이스 폭에 딱 맞춤(옆 빈 공간 0) → 나머지는 전부 템플릿 정보로(2026-11-19 사용자 요청). */}
      <div className="grid grid-cols-1 items-start gap-6 px-6 pb-3 pt-1 xl:grid-cols-[max-content_minmax(0,1fr)]">
          {/* 좌: 미리보기 — sticky 래퍼(컨트롤 행 + 디바이스). position:sticky; top:0; align-self:flex-start.
              스크롤하면 타이틀은 올라가고 이 래퍼가 스크롤 컨테이너 상단에 고정 → 세그먼티드 컨트롤이 위에 딱 붙는다.
              --gap=컨트롤↔디바이스 간격, --dev-bottom=디바이스 하단 여백(10px). --sc-h/--seg-h는 위 effect가 실측 주입. */}
          <div ref={stickyRef} className="sticky top-0 flex flex-col self-start" style={{ '--gap': '8px', '--dev-bottom': '10px' } as React.CSSProperties}>
          {/* 미리보기 컨트롤(세그먼티드 행) — 한 줄 압축 바.
              좌: 기본/폴백(주 보기 모드) · 우: 디바이스·전체화면(보조). 좁아지면 wrap으로 접힌다. */}
          <div ref={segRef} className="w-full shrink-0">
            <div className="flex w-full flex-wrap items-center gap-x-2 gap-y-1.5">
              {/* 기본/폴백 — 주 보기 토글 */}
              <div className="flex shrink-0 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] p-0.5 text-[12px] font-semibold">
                <button type="button" onClick={() => setFbMode(false)} className={cn('rounded-[6px] px-3.5 py-1 text-center', !fbMode ? 'bg-white text-[var(--ac)] shadow-sm' : 'text-[var(--ink3)]')}>기본</button>
                <button type="button" onClick={() => setFbMode(true)} className={cn('rounded-[6px] px-3.5 py-1 text-center', fbMode ? 'bg-[#e59a2a] text-white shadow-sm' : 'text-[var(--ink3)]')}>폴백</button>
              </div>
              {/* 보조 컨트롤 묶음 — 디바이스·전체화면 (줌=사이즈 조절은 제거, 2026-11-19 사용자 요청) */}
              <div className="ml-auto flex items-center gap-1.5">
                <div className="relative">
                  <select value={deviceIdx} onChange={(e) => setDeviceIdx(Number(e.target.value))} title={`${device.w}×${device.h}`} className="h-[30px] max-w-[122px] appearance-none truncate rounded-[8px] border border-[var(--line2)] bg-white pl-2.5 pr-7 text-[12px] font-medium text-[var(--ink2)] focus:border-[var(--ac)] focus:outline-none">
                    {DEVICE_PRESETS.map((d, i) => <option key={d.label} value={i}>{d.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink4)]" />
                </div>
                <button type="button" onClick={() => setFullscreen(true)} title="전체화면으로 보기" className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[8px] border border-[var(--line2)] bg-white text-[var(--ink3)] hover:border-[var(--ac)] hover:text-[var(--ac)]"><Maximize2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            {/* 폴백 안내 캡션 제거(2026-11-19 사용자 요청: 디바이스가 내려와 불편) — 폴백 여부는 토글 색/디바이스로 충분 */}
          </div>
          {/* 디바이스 박스 — 높이=clamp(414px, 가용, 800px), 너비=aspect-ratio(기기 비율)로 자동. 하단 여백 --dev-bottom.
              프레임(fillBox)이 이 박스를 100% 채우고 바디만 내부 스크롤 → 프레임은 안 잘리고 네비는 위에 붙는다. */}
          <div
            className="relative mx-auto"
            style={{
              // 너비 = 기기 실제 논리 폭(예: iPhone 393px) 고정 → 콘텐츠(393px 기준 설계)가 안 잘리고 그대로 보인다(2026-11-25 사용자 요청).
              //  높이는 가용 공간으로 clamp하고 바디만 세로 스크롤(기기 비율에 묶어 폭을 줄이던 방식 폐지 — 가로 여백 낭비·우측 클리핑 해소).
              // 가용 높이 = (디바이스 래퍼 top → 액션 바 상단, 실측 --sc-h) − 컨트롤 행 − 간격 − 하단 10pt. JS 측정 전 fallback은 100dvh 대신 '뷰포트 − 220(헤더·타이틀·액션바)'로 첫 프레임부터 액션 바를 안 넘게 한다(2026-12-06 사용자).
              '--dev-h': 'clamp(414px, calc(var(--sc-h, calc(100dvh - 220px)) - var(--seg-h, 40px) - var(--gap) - var(--dev-bottom)), 900px)',
              height: 'var(--dev-h)',
              width: `${devW}px`,
              maxWidth: '100%',
              marginTop: 'var(--gap)',
              marginBottom: 'var(--dev-bottom)',
            } as React.CSSProperties}
          >
          {/* 폴백 미리보기 표시 — 디바이스 위에 떠 있는 알약(레이아웃을 밀지 않음). ④ 폴백을 누르면 미리보기가 폴백 화면으로 바뀌는데,
              기본 화면과 구분이 안 돼 헷갈린다는 피드백(2026-12-09 사용자). 구 캡션은 디바이스를 밀어내려 제거했던 것(2026-11-19)이라 오버레이로 둔다. */}
          {fbMode && (
            <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center">
              <span className="pointer-events-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#e59a2a] py-1 pl-3 pr-1 text-[11px] font-bold text-white shadow-md">
                폴백 미리보기 <span className="font-medium text-white/85">추천이 비었을 때 화면</span>
                <button type="button" onClick={() => setFbMode(false)} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#b67a12] hover:bg-[#fff8ef]">기본으로</button>
              </span>
            </div>
          )}
          <DeviceFrame width={devW} bodyHeight={0} fillBox headerLabel={data.containerName} slim bodyClassName={isMainHome ? mainHomeBg : undefined}>
                  {previewBody}
          </DeviceFrame>
          </div>
        </div>

        {/* 전체화면 미리보기 — 같은 previewBody 재사용 + 기본/폴백(2026-11-17 사용자 요청) */}
        {fullscreen && (
          <div className="fixed inset-0 z-[60] flex flex-col bg-[#0b0f1a]/80 p-6" onClick={() => setFullscreen(false)}>
            <div className="mx-auto mb-3 flex w-full max-w-[560px] items-center gap-2 text-white" onClick={(e) => e.stopPropagation()}>
              <span className="truncate text-[13px] font-semibold">{data.containerName} · {device.label} · {device.w}×{device.h}</span>
              <div className="ml-auto flex items-center gap-2">
                <div className="flex rounded-[8px] bg-white/10 p-0.5 text-[12px] font-semibold">
                  <button type="button" onClick={() => setFbMode(false)} className={cn('rounded-[6px] px-3 py-1', !fbMode ? 'bg-white text-[var(--ac)]' : 'text-white/80')}>기본</button>
                  <button type="button" onClick={() => setFbMode(true)} className={cn('rounded-[6px] px-3 py-1', fbMode ? 'bg-[#e59a2a] text-white' : 'text-white/80')}>폴백</button>
                </div>
                <button type="button" onClick={() => setFullscreen(false)} title="닫기" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 justify-center overflow-auto py-1">
              <div className="h-full shrink-0" style={{ width: device.w }} onClick={(e) => e.stopPropagation()}>
                <DeviceFrame width={device.w} bodyHeight={0} fill headerLabel={data.containerName} slim bodyClassName={isMainHome ? mainHomeBg : undefined}>{previewBody}</DeviceFrame>
              </div>
            </div>
          </div>
        )}

        {/* 우: 기본 정보 + 템플릿 구성 — 페이지 스크롤에 함께 흐른다(디바이스는 sticky). */}
        <div className="space-y-6 pr-1">

            {/* 템플릿 기본 정보(SB v0.41 PG558 4~4-7) */}
            <section className="overflow-hidden rounded-[16px] border border-[var(--line2)] bg-white">
              <button type="button" onClick={() => setBasicOpen((v) => !v)} className="flex w-full items-center gap-2 bg-white px-5 py-4 transition">
                <h2 className="text-[20px] font-bold tracking-[-0.6px] text-[var(--ink)]">템플릿 기본 정보</h2>
                <span className="ml-auto flex items-center gap-2">
                  <SecStatus done={basicDone} />
                  <ChevronDown className={cn('h-4 w-4 text-[var(--ink3)] transition', !basicOpen && '-rotate-90')} />
                </span>
              </button>
              {basicOpen && activeTemplate && (
                <div className="border-t border-[var(--line2)] px-6 py-5">
                  <div className="border-t border-[var(--line2)]">
                  {/* 4-1 템플릿명 — 필수 · 30자 이하 */}
                  <FieldRow label="템플릿명" required>
                    <div className="relative">
                      <input value={meta.name} maxLength={TPL_NAME_MAX} onChange={(e) => patchMeta({ name: e.target.value })} placeholder="템플릿명을 입력하세요" className={cn(inputCls, 'pr-16')} />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] tabular-nums text-[var(--ink4)]">{meta.name.length}/{TPL_NAME_MAX}</span>
                    </div>
                  </FieldRow>
                  {/* 4-2 로그인 조건 — 로그인(Default) · 비로그인. 로그인이면 기본 템플릿 여부 N 고정 */}
                  <FieldRow label="로그인 조건" required>
                    <div className="flex h-[38px] items-center gap-5 text-[14px] text-[var(--ink)]">
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplLogin" checked={meta.login !== '비로그인'} onChange={() => patchMeta({ login: '로그인', isDefault: false })} className="accent-[var(--ac)]" /> 로그인</label>
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplLogin" checked={meta.login === '비로그인'} onChange={() => patchMeta({ login: '비로그인' })} className="accent-[var(--ac)]" /> 비로그인</label>
                    </div>
                  </FieldRow>
                  {/* 4-3 기본 템플릿 여부 — N(Default) · Y. 이미 기본 템플릿이 있으면 Y 선택 시 교체 Dialog(A6) */}
                  <FieldRow label="기본 템플릿 여부" required>
                    <div className={cn('flex h-[38px] items-center gap-5 text-[14px] text-[var(--ink)]', meta.login !== '비로그인' && 'text-[var(--ink4)]')}>
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplDefault" disabled={meta.login !== '비로그인'} checked={!meta.isDefault} onChange={() => patchMeta({ isDefault: false })} className="accent-[var(--ac)]" /> N</label>
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplDefault" disabled={meta.login !== '비로그인'} checked={meta.isDefault}
                        onChange={() => { const other = data.templates.some((t) => t.isDefault && t.id !== activeTemplate.id); if (other) setDlg({ kind: 'default' }); else patchMeta({ isDefault: true }); }} className="accent-[var(--ac)]" /> Y</label>
                    </div>
                  </FieldRow>
                  {/* 4-4 전시 기간 · 4-5 시작일을 승인일시로 설정 — 분은 10분 단위. 시작이 종료보다 늦으면 기간 오류 Alert(A7). 같은 조건 그룹 기간 중복이면 오류 표시 + [저장] 비활성 */}
                  <FieldRow label="전시 기간" required>
                    <div className="py-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <div className="flex min-w-[220px] flex-1 items-center gap-2">
                          <input type="datetime-local" step={600} value={meta.startAt} disabled={meta.onApproval}
                            onChange={(e) => patchMeta({ startAt: e.target.value })}
                            onBlur={(e) => { const v = e.target.value; if (v && meta.endAt && new Date(v) >= new Date(meta.endAt)) setDlg({ kind: 'period' }); }}
                            className={cn(inputCls, 'min-w-0 flex-1', meta.onApproval && 'bg-[var(--th)] text-[var(--ink4)]', overlap && 'border-[#ea5154]')} />
                          <span className="text-[13px] text-[var(--ink4)]">~</span>
                          <input type="datetime-local" step={600} value={meta.isDefault ? '' : meta.endAt} disabled={meta.isDefault}
                            onChange={(e) => patchMeta({ endAt: e.target.value })}
                            onBlur={(e) => { const v = e.target.value; if (v && !meta.onApproval && meta.startAt && new Date(meta.startAt) >= new Date(v)) setDlg({ kind: 'period' }); }}
                            className={cn(inputCls, 'min-w-0 flex-1', meta.isDefault && 'bg-[var(--th)] text-[var(--ink4)]', overlap && 'border-[#ea5154]')} />
                        </div>
                        <label className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] text-[var(--ink2)]">
                          <input type="checkbox" checked={meta.onApproval} onChange={(e) => patchMeta({ onApproval: e.target.checked })} className="accent-[var(--ac)]" /> 시작일을 승인일시로 설정
                        </label>
                      </div>
                      {overlap && <p className="mt-1.5 text-[12px] text-[#ea5154]">같은 조건 그룹에 전시 기간이 겹치는 템플릿이 있습니다. 전시 기간을 확인하세요.</p>}
                    </div>
                  </FieldRow>
                  {/* 4-6 전시 여부 — Y · N(Default) */}
                  <FieldRow label="전시 여부" required>
                    <div className="flex h-[38px] items-center gap-5 text-[14px] text-[var(--ink)]">
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplDisplay" checked={meta.displayOn} onChange={() => patchMeta({ displayOn: true })} className="accent-[var(--ac)]" /> Y</label>
                      <label className="flex items-center gap-1.5"><input type="radio" name="tplDisplay" checked={!meta.displayOn} onChange={() => patchMeta({ displayOn: false })} className="accent-[var(--ac)]" /> N</label>
                    </div>
                  </FieldRow>
                  {/* 4-7 비고 — 100자 이하, BO에서만 표시 */}
                  <FieldRow label="비고">
                    <input value={meta.memo} maxLength={TPL_MEMO_MAX} onChange={(e) => patchMeta({ memo: e.target.value })} placeholder="등록 기준과 설명을 입력하세요" className={inputCls} />
                  </FieldRow>
                  </div>
                </div>
              )}
            </section>

            {/* 템플릿 구성 — 클릭해 들어온 단일 템플릿만 (제목은 카드 헤더로) */}
            <section>
              <div className="space-y-3">
                {templates.map((t) => (
                  <TemplateCard
                    key={t.id}
                    t={t}
                    corners={liveCorners}
                    onCornersChange={setLiveCorners}
                    idx={0}
                    open={openId === t.id}
                    active
                    onToggle={() => setOpenId((cur) => (cur === t.id ? null : t.id))}
                    onActivate={() => setActiveId(t.id)}
                    selCorner={selCorner[t.id] ?? null}
                    onSelCorner={(id) => setSelCorner((m) => ({ ...m, [t.id]: id }))}
                    onAddCorner={(zone) => setLoadModal({ tid: t.id, zone })}
                    libCorners={data.libCorners}
                    onPreviewFallback={setFbMode}
                    onToast={toast}
                    hiddenIds={hiddenIds}
                    onToggleHidden={onToggleHidden}
                  />
                ))}
              </div>
            </section>
            {/* 구성 검증 섹션은 우측에서 제외 — 하단 바의 '구성 검증' 버튼으로 일원화(2026-11-06 사용자 요청). */}
        </div>
      </div>
      </div>

      {/* 구성 검증 결과 — 하단 시트(order3-create 레퍼런스) */}
      {panelOpen && (
        <div className="absolute inset-x-0 bottom-[60px] z-20 border-t border-[var(--line2)] bg-white shadow-[0_-12px_24px_rgba(25,25,60,.08)]">
          <div className="mx-auto max-w-[1100px] px-8 py-4">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-bold text-[var(--ink)]">구성 검증</h3>
              {errCount > 0 && <span className="rounded-full border border-[#ffd0d2] bg-[#fff0f1] px-2 py-0.5 text-[11px] font-semibold text-[var(--bad)]">오류 {errCount}건</span>}
              {warnCount > 0 && <span className="rounded-full border border-[#ffe2b0] bg-[#fff7e6] px-2 py-0.5 text-[11px] font-semibold text-[#b67a12]">경고 {warnCount}건</span>}
              {liveIssues.length === 0 && <span className="rounded-full border border-[#bfe7cf] bg-[#eefaf1] px-2 py-0.5 text-[11px] font-semibold text-[#00a058]">통과</span>}
              <span className="text-[12px] text-[var(--ink4)]">바꿀 때마다 자동으로 다시 검증해요</span>
              <button type="button" onClick={() => setPanelOpen(false)} title="닫기" className="ml-auto rounded-[6px] p-1.5 text-[var(--ink3)] hover:bg-[var(--th)]"><X className="h-4 w-4" /></button>
            </div>

            {/* 필수 항목 — 하단 '필수 N/M 완료'가 세는 항목 그대로. 남은 항목은 무엇을 하면 되는지 함께. */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] font-semibold text-[var(--ink3)]">필수 {reqDone}/{reqTotal}</span>
              {reqItems.map((r) => (
                <span key={r.label} className={cn('inline-flex items-center gap-1 rounded-[6px] border px-2 py-1 text-[12px]', r.done ? 'border-[#bfe7cf] bg-[#eefaf1] text-[#007a43]' : 'border-[#ffd0d2] bg-[#fff0f1] text-[var(--bad)]')}>
                  {r.done ? <Check className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                  <b className="font-semibold">{r.label}</b>{!r.done && <span>— {r.hint}</span>}
                </span>
              ))}
            </div>

            {liveIssues.length === 0 ? (
              <div className="mt-3 rounded-[12px] border border-[#bfe7cf] bg-[#eefaf1] px-4 py-3 text-[13px] font-medium text-[#007a43]">오류와 경고가 없어요.</div>
            ) : (
              <div className={cn('mt-3 max-h-[220px] overflow-y-auto rounded-[12px] border px-4 py-3', errCount > 0 ? 'border-[#ffd9db] bg-[#fff6f6]' : 'border-[#ffe2b0] bg-[#fffaf0]')}>
                <p className={cn('mb-2 text-[13px] font-bold', errCount > 0 ? 'text-[var(--bad)]' : 'text-[#b67a12]')}>
                  {errCount > 0 ? `오류 ${errCount}건을 해결해야 저장할 수 있어요` : `경고 ${warnCount}건 — 확인만 하면 되고 저장은 막지 않아요`}
                </p>
                <ul className="space-y-1.5">
                  {liveIssues.map((it, i) => (
                    <li key={i} className="flex items-center gap-2 text-[13px]">
                      <span className={cn('shrink-0 rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold', it.level === '오류' ? 'bg-[#ffe0e1] text-[var(--bad)]' : 'bg-[#fff0d6] text-[#b67a12]')}>{it.level}</span>
                      <span className="min-w-0 flex-1 text-[var(--ink2)]"><b className="text-[var(--ink)]">[{it.area}]</b> {it.detail}</span>
                      {it.cornerId && <button type="button" onClick={() => gotoIssue(it)} className="shrink-0 text-[12px] font-semibold text-[var(--ac)] hover:underline">코너로 이동</button>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SB Dialog/Alert(A2·A3·A5·A6·A7) */}
      {dlg?.kind === 'save' && <SbDialog title="템플릿을 저장하시겠습니까?" body="저장 후 템플릿 상세 화면으로 이동합니다." busy={busy} onConfirm={doSave} onCancel={() => setDlg(null)} />}
      {dlg?.kind === 'saveErr' && <SbDialog alert title="템플릿 저장에 실패했습니다. 다시 시도하세요." onConfirm={() => setDlg(null)} />}
      {dlg?.kind === 'leave' && <SbDialog title="입력한 내용을 삭제하시겠습니까?" confirmLabel="삭제" danger onConfirm={() => { const href = dlg.href; setDlg(null); router.push(href); }} onCancel={() => setDlg(null)} />}
      {dlg?.kind === 'default' && <SbDialog title="해당 컨테이너에 기본 템플릿이 이미 존재합니다. 해당 템플릿을 기본 템플릿으로 교체하시겠습니까?" onConfirm={() => { patchMeta({ isDefault: true }); setDlg(null); }} onCancel={() => setDlg(null)} />}
      {dlg?.kind === 'period' && <SbDialog alert title="종료일은 시작일보다 크게 입력해야 합니다." onConfirm={() => setDlg(null)} />}

      {/* 하단 고정 액션 바 — 고정 높이 flex 레이아웃의 바닥 고정 자식(order3 .sticky-acts) */}
      <div className="z-30 flex shrink-0 items-center gap-3 border-t border-[var(--line2)] bg-white px-6 py-3">
        <span className="text-[13px] text-[var(--ink3)]">{activeTemplate?.name} · 코너 <b className="text-[var(--ink)]">{totalCorners}</b>개</span>
        {/* 검증 알약 — 오류(빨강) > 경고(주황) > 통과(초록). 누르면 결과 패널. */}
        <button type="button" onClick={() => setPanelOpen((v) => !v)} title="검증 결과 보기"
          className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium',
            errCount > 0 ? 'border-[#ffd0d2] bg-[#fff0f1] text-[var(--bad)]' : warnCount > 0 ? 'border-[#ffe2b0] bg-[#fff7e6] text-[#b67a12]' : 'border-[#bfe7cf] bg-[#eefaf1] text-[#00a058]')}>
          <ShieldCheck className="h-3.5 w-3.5" /> {errCount > 0 ? `구성 검증 · 오류 ${errCount}건` : warnCount > 0 ? `구성 검증 · 경고 ${warnCount}건` : '구성 검증 통과'}
          <ChevronDown className={cn('h-3.5 w-3.5 transition', panelOpen && 'rotate-180')} />
        </button>
        {/* 거버넌스 — 상품 전시 등록과 동일: 필수 N/M 완료 + 초기화·임시저장·승인요청(필수 미완료면 승인요청 비활성) */}
        <div className="ml-auto flex items-center gap-3">
          {/* 자동 저장 상태 — 입력하면 0.6초 뒤 저장. 저장 중/저장됨 시각/실패를 보여준다(2026-12-09 사용자: 저장됐는지 보이게). */}
          <span className={cn('inline-flex items-center gap-1 text-[12px]', save.error ? 'font-semibold text-[var(--bad)]' : 'text-[var(--ink4)]')}>
            {save.error ? <><AlertTriangle className="h-3.5 w-3.5" /> 저장 실패 · 임시 저장으로 다시 시도</>
              : (save.pending > 0 || save.queued > 0) ? '저장 중…'
              : save.lastAt ? <><Check className="h-3.5 w-3.5 text-[#00a058]" /> 저장됨 · {save.lastAt}</>
              : '자동 저장'}
          </span>
          {/* 필수 N/M — 누르면 무엇이 남았는지 패널에서 보여 준다. */}
          <button type="button" onClick={() => setPanelOpen((v) => !v)} title={reqDone === reqTotal ? '필수 항목을 모두 채웠어요' : `남은 필수 항목: ${reqLeft}`}
            className="rounded-[6px] px-1.5 py-1 text-[13px] text-[var(--ink3)] hover:bg-[var(--th)]">필수 <b className={cn('tabular-nums', reqDone === reqTotal ? 'text-[#00a058]' : 'text-[var(--bad)]')}>{reqDone}/{reqTotal}</b> 완료</button>
          {/* SB 10: 취소 · 임시 저장 · 저장(초기화 버튼 미배치). 승인은 컨테이너 상세에서 컨테이너 단위로 요청한다. */}
          <button type="button" onClick={() => leaveTo(containerHref)} className="h-[38px] rounded-[var(--r-field)] border border-[var(--line3)] bg-white px-4 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">취소</button>
          <button type="button" disabled={savingNow} onClick={onTempSave} className="h-[38px] rounded-[var(--r-field)] border border-[var(--line3)] bg-white px-4 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)] disabled:opacity-60">{savingNow ? '저장 중…' : '임시 저장'}</button>
          <button type="button" disabled={!canSave} title={canSave ? undefined : `남은 필수 항목: ${reqLeft}`} onClick={() => setDlg({ kind: 'save' })}
            className="h-[38px] rounded-[var(--r-field)] bg-[var(--ac)] px-5 text-[13px] font-bold text-white hover:bg-[var(--ac-h)] disabled:cursor-not-allowed disabled:bg-[#d0d2ff]">저장</button>
        </div>
      </div>

      {loadModal && (
        <LoadCornerModal
          corners={data.libCorners}
          targetZone={loadModal?.zone}
          onToast={toast}
          onClose={() => setLoadModal(null)}
          onAdd={async (cs) => {
            const tid = loadModal?.tid;
            const zone = loadModal?.zone;
            setLoadModal(null);
            if (tid && cs.length) {
              // 코너 유형(카탈로그)에서 새 코너 껍데기를 생성해 배치 — 코너 유형 관리와 연동(2026-10-28). zone=등록 영역(픽스/개인화/운영).
              const created = await addCornersFromTypes(tid, cs.map((c) => c.id), zone);
              saveStore.touch();
              router.refresh();
              // 새로 추가한 코너(마지막)로 포커스 — 선택·상세 패널이 그 코너로 이동(2026-11-05 사용자 요청).
              if (created && created.length) {
                const newId = created[created.length - 1];
                setActiveId(tid); setOpenId(tid);
                setSelCorner((m) => ({ ...m, [tid]: newId }));
              }
              toast(`코너 ${cs.length}개를 추가했습니다.`);
            }
          }}
        />
      )}

      {toastMsg && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-[90] -translate-x-1/2">
          <div className="rounded-[8px] bg-[var(--toast-bg)] px-4 py-2.5 text-[13px] text-white shadow-[var(--dlg-shadow)]">{toastMsg}</div>
        </div>
      )}
    </div>
    </ProductCatalogCtx.Provider>
  );
}


