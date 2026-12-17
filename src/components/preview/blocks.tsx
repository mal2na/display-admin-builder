import { Signal, Wifi, BatteryFull, ChevronRight, ChevronLeft, ChevronDown, User, Lock, GripVertical, Sparkles, ImageIcon, Share, Menu, Info } from 'lucide-react';
import { IconGlyph, isIconRef } from '@/lib/icon-library';
import { PresetDesignCard, hasPresetDesign } from './preset-design-card';
import { resolveCvmSample, cvmBindingLabel, isCvmSource } from '@/lib/display-taxonomy';
import { PreviewImage } from './preview-image';
import { cn } from '@/lib/utils';
import { parseBannerOptions } from '@/lib/banner-options';
import { BannerCarousel } from './banner-carousel';
import { topMediaNode } from './top-media';
import type { TopMedia } from '@/lib/top-media';

// 카드 규격 상수 — 레퍼런스(T우주 앱 Figma) 실측값. radius 28px · padding 세로30/가로28px.
//  주의: 레퍼런스 HTML의 '혜택' 페이지는 0.954 배율로 export돼 26.718/28.626으로 보이지만(=28·30×0.954), '마이' 페이지 원본은 px:28 py:30 radius:28. 원본(정수) 기준으로 통일.
//  3개 관리 화면(코너유형·배너·전시) 공유.
const CARD_PAD_X = 'px-[28px]';
const CARD_PAD = `${CARD_PAD_X} py-[30px]`;
const CARD_PAD_BARCODE = `${CARD_PAD_X} py-[32px]`; // 바코드 카드는 레퍼런스 h:163 px:28 py:32 — 세로만 +2
const CARD_RADIUS = 'rounded-[28px]';
// 코너 UI 카드를 배경 위로 '떠 보이게' 하는 플로팅 쉐도우(2026-10-29(2) 사용자 요청).
//  미리보기 박스(section)가 overflow-hidden이라 큰 쉐도우는 잘려 '보더'처럼 보임 → 본문 패딩(16px) 안에 들어오는 작은 블러로.
const CARD_FLOAT_SHADOW = 'shadow-[0_2px_12px_rgba(20,22,40,0.13)]';
// 가로형(CarouselItem) 카드 크기 변형 — 상품형 스튜디오(H_VARIANT)와 동일: Small 112 정사각 / Medium 폭 그대로·이미지만 세로(4:5) / Large 170 정사각(2026-10-29(2)).
const CARD_SIZE: Record<string, { w: string; aspect: string }> = {
  Small: { w: 'w-[112px]', aspect: 'aspect-square' },
  Medium: { w: 'w-[112px]', aspect: 'aspect-[4/5]' },
  Large: { w: 'w-[170px]', aspect: 'aspect-square' },
};
// 업무 진입형 chip형(퀵칩 라벤더 카드)은 일반 카드 패딩이 과해 보여 더 타이트하게(상하좌우, 2026-10-01 사용자 요청).
const CHIP_CARD_PAD = 'px-[12px] py-[10px]';

export type PreviewAtom = {
  id: string;
  name: string;
  atomType: string;
  content: string | null;
  contentVariants?: { text: string; target?: string; enabled?: boolean }[]; // 문구 베리에이션(+타겟, +노출 통제). enabled=false면 CVM 매칭 제외
  imageUrl: string | null;
  altText: string | null;
  linkUrl: string | null;
  menuRole?: string; // FIXED(고정) | EDITABLE(편집가능)
};
export type PreviewComponent = { id: string; name: string; componentType: string; atoms: PreviewAtom[]; rec?: boolean; /* 추천 자리 — 운영자 콘텐츠 대신 추천이 채우는 행(빌더 미리보기 표시용) */ selectedIndex?: number; chipRows?: number; chipVariant?: string; emptyImages?: boolean; chipPlain?: boolean; chipEmpty?: boolean /* 카테고리 Y인데 담긴 카테고리 없음 → 점선 '{카테고리}' 자리표시자 칩 */ };
export type PreviewCorner = {
  id: string;
  name: string;
  cornerType: string;
  shell?: boolean; // 껍데기 미리보기 — 메뉴 등 라벨을 실제값 대신 '메뉴1·메뉴2'로(코너 유형 상세용). 2026-10-28 사용자 요청
  title: string | null;
  maxItems: number | null;
  components: PreviewComponent[];
  mainTitle?: string | null;
  mainTitleVariants?: { text: string; target?: string; enabled?: boolean }[] | null; // 코너 타이틀 문구 베리에이션(타겟별 CVM 택1)
  subTitle?: string | null;
  cornerLayout?: string | null;
  layoutDetail?: string | null;
  subTitleIcon?: string | null;
  moreButtonUse?: boolean | null;
  moreButtonLabel?: string | null;
  cvmFillCount?: number | null; // CVM 보충 — 노출 개수(max)보다 운영자 등록이 적을 때 CVM이 채우는 칸 수(가안). 범위면 cvmFillMin~cvmFillCount.
  cvmFillMin?: number | null; // CVM 보충 최소(최소~최대 범위 표기용). 없으면 단일 개수(cvmFillCount)로 표기.
  bigBanner?: boolean | null; // 배치(인스턴스) 옵션 — 상단 빅배너로 강조
  cardShape?: string | null; // 상품형 2.5배열 카드 모양 (정사각형 | 직사각형)
  cardSize?: string | null; // 가로형(CarouselItem) 카드 크기 변형 Small/Medium/Large (2026-10-29(2): 모든 가로형 코너 유형 공통)
  titleLines?: number | null; // 상품 카드 제목 줄 수 (2=두 줄)
  // 수급 방식별 보관(2026-12-10) — 지금 보고 있지 않은 수급 방식에서 담아 둔 컴포넌트. 방식을 다시 고르면 여기서 되살린다. 미리보기 렌더에는 안 쓴다.
  modeStash?: Record<string, { components: PreviewComponent[] }> | null;
  bannerImageUrl?: string | null;
  topMedia?: TopMedia | null; // 코너 대표 이미지 작동 방식(HTML·로띠). 미설정 = 이미지 업로드(bannerImageUrl)
  bannerName?: string | null;
  bannerPosition?: string | null;
  bannerOptions?: string | null; // 배너형 코너 노출 옵션 (JSON {mode,intervalSec,showIndicator,loop})
  sampleImageUrl?: string | null;
  recSource?: string | null; // (대표) 1순위 추천 수급 방식 (CVM 기반이면 후보·순위·근거 런타임 판정)
  recSourcePlan?: string | null; // 우선순위 편성(JSON 배열, 1순위→폴백)
  showRecReason?: boolean | null; // 추천 근거(추천 사유) 카드 표시 여부
  // 코너별 표시 항목(상품 카드 요소 on/off) — 끄면 미리보기에서 해당 아톰을 숨김(비파괴적). 기본 노출.
  showImage?: boolean | null;
  showPrice?: boolean | null;
  showBadge?: boolean | null;
  showDesc?: boolean | null;
  emptyImages?: boolean | null; // 신규 등록 가이드 폼 — 이미지/배너 영역을 빈 자리로만 보여줌(여기 채우세요)
  withBarcode?: boolean | null; // 혜택형 세로형(상단 이미지형) 바코드 옵션(useBarcode) — 켜면 본문 하단에 멤버십 바코드 블록 추가(2026-11-19)
  presetDesignId?: string | null; // SB 프리셋 설계 ID — 있으면 PresetDesignCard로 설계도 그대로 렌더(2026-11-19)
  // CN-DSP-0001 정의 — 추천 맥락 헤더(개인화 전용 · 추천 근거 노출)와 추가 인포메이션(수동 운영 전용) On/Off (2026-11-25 SB 정의 반영).
  contextHeader?: boolean | null; // [추천 맥락 헤더] 상단 추천 근거 밴드(✦ 어제 찾으신 내용으로 골랐어요). 개인화 코너에서만 On 가능.
  contextHeaderText?: string | null; // 추천 맥락 헤더 문구(없으면 플레이스홀더)
  information?: boolean | null; // [추가 인포메이션] 하단 운영 정보성 영역(ⓘ). 수동(수기) 운영일 때만 노출, 개인화시 x.
  informationText?: string | null; // 추가 인포메이션 문구(없으면 플레이스홀더)
  indicator?: boolean | null; // [인디케이터] 리스트/캐러셀 스와이프 점. 탭(카테고리)과 택1.
  // 홈형 추천카드(DSP_05 CN-DSP-0100) — 개인화(CVM NBA 3개) / 운영(수동 입력) 동작 방식(2026-11-30 사용자 스펙).
  home?: {
    mode?: '개인화' | '운영';       // 개인화=추천엔진 NBA 3개 / 운영=운영자 수동 입력
    topTitle?: string | null;       // 추천 카드 위 타이틀(운영 수동, 미입력 시 타이틀 없는 Case)
    cardTitle?: string | null;      // 카드 내 타이틀(운영 수동)
    btnLabel?: string | null;       // 액션 버튼명
    btnRoute?: string | null;       // 이동 경로(페이지 / 상품 / 프로모션 / 직접 입력)
    btnOpenMode?: string | null;    // 이동 방식(화면 이동 / 앱 내 브라우저 / 외부 브라우저)
    btnLink?: string | null;        // 경로 상세(불러온 대상명 또는 직접 입력값)
    imageOn?: boolean;              // 카드 이미지 노출 여부
    imageUrl?: string | null;       // 폴백 카드 이미지(공통 ImageDropzone 등록). 없으면 원장 기본 이미지 자리(2026-11-30)
    imageAlt?: string | null;       // 이미지 대체텍스트(100자, 2026-12-14)
    q1?: string | null;             // 추천 질의 1(운영 수동)
    q2?: string | null;             // 추천 질의 2(운영 수동)
  } | null;
};

const byType = (atoms: PreviewAtom[], ...types: string[]) => atoms.filter((a) => types.includes(a.atomType));
const first = (atoms: PreviewAtom[], ...types: string[]) => byType(atoms, ...types)[0];

/** 실제로 <img>로 그릴 수 있는 소스인지 (AI 생성 data URI / 외부 http / 로컬 public 자산) */
// 실제 존재하는 파일만 렌더: data URI · http · /assets/(corner-samples·concept 등 public 자산). 그 외는 placeholder 처리.
const isRenderableImg = (src?: string | null) => !!src && (src.startsWith('data:') || src.startsWith('http') || src.startsWith('/assets/'));

function ImageBox({ atom, className }: { atom?: PreviewAtom; className?: string }) {
  // 실제 파일이 없으면 onError로 깔끔한 영역+슬러그 라벨(PreviewImage)로 대체 — 깨진 이미지 방지
  return <PreviewImage src={atom?.imageUrl} alt={atom?.altText} className={className} />;
}

// 칩(선택형) 렌더 — DS Chip 계열 4종을 배열(chipVariant)에 따라 다르게 그린다.
//  home    : 아이콘+라벨 퀵메뉴, 최대 2행(ChipHome)
//  contents: 콘텐츠 필터 칩 — 선택 1개를 진하게 강조(ChipContents)
//  page    : 페이지 탭 칩 — 선택 언더라인 탭(ChipPage)
//  filter  : 필터 칩 — 아웃라인 + 필터 글리프(ChipFilter)
function ChipsView({ component }: { component: PreviewComponent }) {
  const sel = component.selectedIndex ?? 0;
  const variant = component.chipVariant ?? (component.atoms.some((a) => a.imageUrl) ? 'home' : 'contents');
  // 전부 placeholder(Chip1·전체·카테고리 등)면 미리보기엔 'Category' 칩 하나만 — 실제 카테고리가 들어오면 전부(2026-11-06 워딩 변경).
  //  단, 업무 진입형 퀵메뉴(ChipHome)는 접지 않고 2행 8개를 그대로 보여준다('Chip' 라벨, 2026-11-09 사용자 요청).
  // 카테고리 Y인데 카테고리를 다 지운 상태 — 점선 보더 '{카테고리}' 칩 하나(2026-12-09 사용자). 퀵메뉴(home)는 해당 없음.
  if (component.chipEmpty && variant !== 'home') {
    return <div className="flex pb-1"><span className="flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border border-dashed border-[#b3b9c0] bg-white px-3.5 text-[12px] font-medium text-[#8b949e]">{'{카테고리}'}</span></div>;
  }
  const CHIP_PH = /^(chip\d*|전체|카테고리|tab\d*|category\d*)$/i;
  const allPh = variant !== 'home' && component.atoms.length > 0 && component.atoms.every((a) => CHIP_PH.test((a.content ?? a.name ?? '').trim()));
  //  → 카테고리형 상단 탭 placeholder는 영문 'Category' 3개(첫 칩 선택)로 그린다(2026-11-12 사용자 요청: 다른 placeholder와 동일하게 영어). 업무 진입형 퀵메뉴(home)는 위에서 제외.
  //  2026-12-09 사용자: 칩 자리표시자는 전부 '{카테고리}'(SB v0.41 35072-200272 워딩). 실제 카테고리와 섞여 있어도 필드코드(Chip1·Category2·Tab3)는 '{카테고리}'로 그린다. 퀵메뉴(home)는 'Menu' 유지.
  const CHIP_CODE = /^(chip|tab|category)\d*$/i;
  const atoms = allPh
    ? [0, 1, 2].map((k) => ({ ...component.atoms[0], id: `${component.atoms[0].id}-ph${k}`, content: '{카테고리}' }))
    : variant === 'home' ? component.atoms
    : component.atoms.map((x) => (CHIP_CODE.test((x.content ?? x.name ?? '').trim()) ? { ...x, content: '{카테고리}' } : x));

  // ChipHome — 아이콘 뱃지(흰 원형)+라벨 pill. 2행이면 윗줄=개인화(최대 6)·아랫줄=운영자 지정(6). 가로 스크롤.
  if (variant === 'home') {
    const twoRows = component.chipRows === 2;
    // 개인화 마커 — 운영자 등록 리스트 중 '✦'로 시작하는 라벨이 개인화 추천 픽(윗줄 우선). 라벨에서는 마커 제거.
    const isPers = (a: PreviewAtom) => (a.content ?? a.name ?? '').trim().startsWith('✦');
    // 퀵메뉴 placeholder 라벨 'Chip'/'Chip1'… → 'Menu' 워딩(2026-11-30 사용자 요청: Chip이 아니라 Menu). 실제 메뉴명은 그대로.
    const label = (a: PreviewAtom) => { const raw = (a.content ?? a.name ?? '').replace(/^✦\s*/, ''); return /^chip\d*$/i.test(raw.trim()) ? 'Menu' : raw; };
    // 아이콘 뱃지 — 퀵메뉴 아이콘은 '이미지 등록' 대상(2026-12-03 사용자). 실제 등록 이미지(업로드/URL)만 그리고, 미등록(글리프 placeholder·null)은 '이미지 등록' 빈 아이콘(점선 박스)으로 — 좌측 디바이스 미리보기에도 동일.
    const iconBadge = (a: PreviewAtom) => (a.imageUrl && isRenderableImg(a.imageUrl) && !isIconRef(a.imageUrl))
      ? <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#eef2fa]"><PreviewImage src={a.imageUrl} alt="" className="h-6 w-6 object-cover" /></span>
      : <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-dashed border-slate-300 bg-white text-slate-400"><ImageIcon className="h-3.5 w-3.5" /></span>;
    const chip = (a: PreviewAtom) => (
      <span key={a.id} className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white py-1 pl-1 pr-3.5 text-[12px] font-medium text-slate-800 shadow-sm">
        {iconBadge(a)}
        {label(a)}
      </span>
    );
    if (twoRows) {
      // 퀵메뉴 12칸 모델(2026-11-30 사용자 확정) — 2번(index1)=고정, 앞자리=추천(개인화). 단 '운영자 편성'(chipPlain)은 고정·추천 마커 없이 2행 평면만(2026-12-03 사용자: 운영자 편성도 2줄 유지·고정 숨김).
      const plain = component.chipPlain === true;
      const PERSO_MAX = 5;
      const persoIdx = new Set<number>();
      if (!plain) for (let i = 0; i < 6 && persoIdx.size < PERSO_MAX; i++) { if (i === 1) continue; persoIdx.add(i); }  // 12칸으로 채워 그리므로 항목 수와 무관하게 상단 추천 자리 5칸
      const chipAt = (a: PreviewAtom, i: number) => {
        const fixed = !plain && i === 1;
        const pers = !plain && persoIdx.has(i) && !fixed;
        // 운영자 편성+추천 — 앞자리(1·3·4·5·6)는 추천(CVM)이 채우는 자리 → 'Menu' 대신 '추천' 라벨 + 연한 보라 바탕·보더. 2번은 운영자 고정(칩 + '고정' 배지)(2026-12-04 사용자 요청).
        if (pers) {
          return (
            <span key={a.id} className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-dotted border-[#a78bfa] bg-[#f5f3ff] py-1 pl-1 pr-3 text-[12px] font-semibold text-[#6D28D9] shadow-sm">
              {iconBadge(a)}
              추천
            </span>
          );
        }
        return (
          <span key={a.id} className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white py-1 pl-1 pr-3 text-[12px] font-medium text-slate-800 shadow-sm">
            {iconBadge(a)}
            {label(a)}
            {fixed && <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ede9fe] px-1 py-0.5 text-[9px] font-bold text-[#6D28D9]"><Lock className="h-2 w-2" />고정</span>}
          </span>
        );
      };
      // 미리보기는 상단 6 + 하단 6 = 12칸 고정(2026-12-03 사용자). 실제 항목이 12개 미만이면 빈 'Menu' 칩(아이콘 등록 빈 상태)으로 채운다.
      const slots: PreviewAtom[] = atoms.length >= 12 ? atoms.slice(0, 12)
        : [...atoms, ...Array.from({ length: 12 - atoms.length }, (_, k) => ({ id: `qm-pad-${k}`, name: 'Menu', atomType: 'TEXT', content: 'Menu' }) as PreviewAtom)];
      const top = slots.slice(0, 6);
      const bottom = slots.slice(6, 12);
      return (
        <div className="flex flex-col gap-2 overflow-x-auto pb-1">
          <div className="flex w-max items-start gap-2">{top.map((a, j) => chipAt(a, j))}</div>
          <div className="flex w-max items-start gap-2">{bottom.map((a, j) => chipAt(a, j + 6))}</div>
        </div>
      );
    }
    return (
      <div className="flex flex-nowrap items-start gap-2 overflow-x-auto pb-1">{atoms.map(chip)}</div>
    );
  }

  // ChipPage — 페이지 탭(선택 언더라인)
  if (variant === 'page') {
    return (
      <div className="flex flex-nowrap items-center gap-4 overflow-x-auto border-b border-slate-100 pb-0">
        {atoms.map((a, i) => (
          <span key={a.id} className={'shrink-0 whitespace-nowrap border-b-2 pb-2 text-[13px] ' + (i === sel ? 'border-slate-900 font-semibold text-slate-900' : 'border-transparent font-medium text-slate-400')}>
            {a.content ?? a.name}
          </span>
        ))}
      </div>
    );
  }

  // ChipFilter — 아웃라인 필터 칩(필터 글리프)
  if (variant === 'filter') {
    return (
      <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
        {atoms.map((a) => (
          <span key={a.id} className="flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-600">
            {a.content ?? a.name} <ChevronDown className="h-3 w-3 text-slate-400" />
          </span>
        ))}
      </div>
    );
  }

  // ChipContents(기본) — 선택 1개를 강조하는 콘텐츠 필터 칩. 카테고리 필터는 항상 한 줄(가로 스크롤).
  //  스타일: 선택=연회색 채움(진한 글씨) · 비선택=흰색+연한 보더. 2026-11-09 사용자 확정(검정 선택 아님).
  return (
    <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
      {atoms.map((a, i) => (
        <span key={a.id} className={'flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[12px] ' + (i === sel ? 'bg-[#eceef1] font-semibold text-[#1a1a1a]' : 'border border-[#e8ecef] bg-white font-medium text-[#8b949e]')}>
          {a.content ?? a.name}
        </span>
      ))}
    </div>
  );
}

// 메뉴 리스트(업무 진입형 리스트형) — 세로 메뉴 행만. 쉐브론·순서변경(드래그) 없음(2026-10-28 사용자 요청). 행 구분선도 없음.
//  placeholder(Chip·메뉴·list 등)는 '리스트형'이므로 'List'로 표기(2026-11-12 사용자 요청: 칩이 아니라 List). 실제 메뉴 라벨은 그대로.
function MenuListView({ component, shell }: { component: PreviewComponent; shell?: boolean }) {
  const PH = /^(chip\d*|메뉴\d*|list\d*|리스트\d*|menu\d*)$/i;
  return (
    <div>
      {component.atoms.map((a, i) => {
        const raw = (a.content ?? a.name ?? '').trim();
        const label = shell || PH.test(raw) ? 'List' : raw;
        return (
          <div key={a.id} className="flex items-center gap-2 py-2.5">
            <span className="flex-1 truncate text-[14px] text-slate-800">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

function ProductCard({ component, shape, cardSize, reason, titleLines, emphasis = false, grid = false, movie = false, parts }: { component: PreviewComponent; shape?: string | null; cardSize?: string | null; reason?: string; titleLines?: number | null; emphasis?: boolean; grid?: boolean; movie?: boolean; parts?: CardParts }) {
  // 코너별 표시 항목 — 끈 요소는 렌더하지 않는다(미지정=노출). 배지는 가격에 종속(가격 꺼지면 배지도 숨김).
  const showImg = parts?.image !== false;
  const showPrice = parts?.price !== false;
  const showBadge = parts?.badge !== false && showPrice;
  const showDesc = parts?.desc !== false;
  // 이름 기반 조회 — DS ListProductGrid 속성(브랜드·가격기준·할인율·기간·용량·서브텍스트)을 아톰 이름으로 찾는다(기존 카드와 호환).
  const byName = (...names: string[]) => component.atoms.find((a) => names.includes(a.name) && a.content);
  const poster = showImg ? first(component.atoms, 'IMAGE') : undefined;
  const brand = byName('브랜드', '서브타이틀'); // Apple
  const title = byName('상품명') ?? first(component.atoms, 'TEXT'); // iPhone 20 Pro
  const priceCaption = byName('가격 기준'); // 선택 약정 12개월 기준
  const discount = byName('할인율'); // 99%
  const priceAtom = showPrice ? first(component.atoms, 'PRICE') : null; // 99,999원
  const period = byName('기간'); // /12개월
  const subText = byName('서브텍스트'); // SubText02
  const capacity = byName('용량'); // 256GB | 512GB | 1TB
  const descAtom = showDesc ? first(component.atoms, 'INFO', 'BENEFIT_TEXT') : null; // 레거시 설명
  const hasRich = !!(brand || priceCaption || discount || period || capacity || subText);
  const badge = showBadge ? first(component.atoms, 'BADGE') : null;
  const cta = first(component.atoms, 'CTA');
  const square = shape === '1:1' || shape === '정사각형';
  const wide = shape === '4:3';
  // 가로형 카드 크기 변형(Small/Medium/Large) — 상품형 스튜디오 ItemCard와 동일: Medium은 폭 그대로·이미지만 세로로. grid/emphasis는 제외.
  const sz = !grid && !emphasis ? CARD_SIZE[cardSize ?? ''] : undefined;
  // 세로 포스터(3/4)는 '영화(콘텐츠 안내형)'에만. 상품형 등 그 외는 1:1 스몰이 기본(2026-11-05 사용자 요청).
  const ratioCls = emphasis ? 'aspect-[16/10]' : grid ? (square ? 'aspect-square' : 'aspect-[4/3]') : sz ? sz.aspect : movie ? 'aspect-[3/4]' : wide ? 'aspect-[4/3]' : 'aspect-square';
  const wCls = grid ? 'w-full' : emphasis ? 'w-[224px]' : sz ? sz.w : movie ? 'w-[156px]' : wide ? 'w-[168px]' : square ? 'w-[150px]' : 'w-[112px]';
  const nameCls = titleLines === 2 ? 'line-clamp-2' : 'truncate';
  return (
    <div className={cn('shrink-0', wCls)}>
      {showImg && <ImageBox atom={poster} className={cn('w-full rounded-xl', ratioCls)} />}
      {reason && <RecReason text={reason} />}
      {/* 브랜드(서브타이틀) */}
      {brand?.content && <p className="mt-1.5 truncate text-[11px] leading-tight text-slate-500">{brand.content}</p>}
      {/* 상품명 */}
      <p className={cn('font-semibold leading-tight text-slate-900', brand?.content ? 'mt-0' : 'mt-1.5', nameCls, emphasis ? 'text-[15px]' : 'text-[13px]')}>{title?.content ?? component.name}</p>
      {hasRich ? (
        <>
          {priceCaption?.content && <p className="mt-1 truncate text-[10px] text-slate-400">{priceCaption.content}</p>}
          {(discount?.content || priceAtom?.content) && (
            <p className="mt-0.5 flex items-baseline gap-1 whitespace-nowrap">
              {discount?.content && <span className="shrink-0 text-[12px] font-bold text-indigo-600">{discount.content}</span>}
              {priceAtom?.content && <span className="text-[13px] font-bold text-slate-900">{priceAtom.content}</span>}
              {/* 기간(/12개월)은 가격과 같은 줄이면 좁은 카드에서 깨져 내려오므로 가격 옆 작은 회색으로만, 넘치면 아래 줄 */}
              {period?.content && <span className="text-[11px] font-normal text-slate-400">{period.content}</span>}
            </p>
          )}
          {subText?.content && <p className="mt-0.5 truncate text-[11px] text-slate-500">{subText.content}</p>}
          {capacity?.content && <p className="mt-0.5 truncate text-[11px] text-slate-400">{capacity.content}</p>}
          {badge?.content && <span className="mt-1 inline-block rounded bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white">{badge.content}</span>}
        </>
      ) : (
        /* 레거시: 배지 + 설명 인라인 */
        (badge?.content || (priceAtom ?? descAtom)?.content) && (
          <p className="mt-0.5 flex items-center gap-1">
            {badge?.content && <span className="shrink-0 rounded bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white">{badge.content}</span>}
            {(priceAtom ?? descAtom)?.content && <span className="truncate text-[11px] font-normal text-slate-400">{(priceAtom ?? descAtom)!.content}</span>}
          </p>
        )
      )}
      {cta?.content && (
        <span className="mt-1.5 flex items-center justify-center rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700">{cta.content}</span>
      )}
    </div>
  );
}

// 추천 근거(추천 사유) — CVM이 런타임에 내려주는 '왜 추천했는지'. 빌더 미리보기에선 예시 문구로 표시.
function RecReason({ text }: { text: string }) {
  // '예:' 접두 — 실제 사유는 CVM이 고객별 런타임 생성, 미리보기는 예시임을 명시.
  return (
    <span className="mt-1.5 inline-flex max-w-full items-center gap-0.5 truncate rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-600" title="추천 사유는 노출 시 CVM이 고객마다 자동 생성합니다 (미리보기는 예시)">
      <Sparkles className="h-2.5 w-2.5 shrink-0" /> <span className="text-violet-400">예:</span> {text}
    </span>
  );
}

export function BannerCard({ component, sizeDetail }: { component: PreviewComponent; sizeDetail?: string | null }) {
  const title = first(component.atoms, 'TEXT', 'BENEFIT_TEXT');
  const sub = first(component.atoms, 'INFO');
  const cta = first(component.atoms, 'BUTTON', 'CTA');
  const img = first(component.atoms, 'IMAGE', 'ICON');
  const src = img?.imageUrl ?? '';
  const hasImg = isRenderableImg(src);
  // 완성형 배너 이미지(업로드 사진·banner-* 마커)는 규격 비율로 꽉 채우고,
  // 로고·상품 이미지(lotteworld·product-*·airpods 등)는 타이틀 옆에 붙이는 콤포즈형으로 렌더(로고가 홀로 떠 보이지 않게).
  //  판정 기준을 '확장자'가 아니라 '완성형 마커(data/http · /banner- 접두)'로 한정 — 로고 .png가 전체 이미지로 잘못 렌더되던 문제 수정.
  //  단, ICON 아톰(로고 글리프)은 언제나 콤포즈형.
  const isFullBanner = img?.atomType !== 'ICON' && /(^data:|^https?:|\/banner-)/i.test(src);
  // 배너 규격(layoutDetail의 W×H)으로 실제 비율을 잡는다 — 빅/스몰/띠/팝업이 눈에 보이게.
  //  규격에 W×H가 없으면(예: '배너 단일형'): 완성형 이미지는 빅배너(672×460), 콤포즈형(타이틀+로고)은 납작한 띠 비율(672×260)로 → 뚱뚱한 박스 방지.
  const m = (sizeDetail ?? '').match(/(\d+)\s*[×xX*]\s*(\d+)/);
  // 배너 기본 비율 = SB Figma(node 29032-27462) 기준 353:112(≈3.15:1, 가로 긴 띠)로 통일(2026-11-26 사용자 요청). 규격(W×H)이 있으면 그 비율 사용.
  const ratio = m ? `${m[1]} / ${m[2]}` : '353 / 112';
  // 콤포즈형(타이틀+이미지)도 353:112 기본 — 규격이 더 세로로 길어도 353:112 비율까지만 캡(뚱뚱 방지).
  const composeRatio = (() => {
    if (!m) return '353 / 112';
    const w = Number(m[1]), h = Number(m[2]);
    const capH = Math.round((w * 112) / 353);
    return `${w} / ${Math.min(h, capH)}`;
  })();
  // 추천 자리 배너(운영자 편성 + 추천) — 운영자 소재 대신 '추천이 채우는 자리'로 그린다(2026-12-14 사용자, SB v0.42).
  if (component.rec) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-0.5 rounded-[28px] border border-dashed border-[#c9b8f5] bg-[#faf8ff] text-[#6D28D9]" style={{ aspectRatio: composeRatio }}>
        <b className="text-[14px]">추천 배너</b>
        <span className="text-[11px] text-[#8b7fc0]">추천이 고객마다 채워요</span>
      </div>
    );
  }
  if (ratio) {
    if (hasImg && isFullBanner) {
      return (
        <div className="overflow-hidden rounded-[28px] bg-white shadow-sm ring-1 ring-white">
          <div className="flex w-full items-center justify-center bg-gradient-to-br from-[#eef0f6] to-[#E3E9F5]" style={{ aspectRatio: ratio }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={img?.altText ?? title?.content ?? ''} className="h-full w-full object-contain" />
          </div>
        </div>
      );
    }
    // 콤포즈형: 타이틀(좌) + 로고(우) — 롯데월드 배너처럼 딱 맞게. 규격이 커도 세로는 캡(뚱뚱 방지).
    return (
      <div className="flex items-center gap-3 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#eef0f6] to-[#E3E9F5] px-4 shadow-sm ring-1 ring-white" style={{ aspectRatio: composeRatio }}>
        <div className="min-w-0 flex-1 py-3">
          <p className="line-clamp-2 whitespace-pre-line text-[14px] font-bold leading-snug text-slate-900">{title?.content ?? component.name}</p>
          {sub?.content && <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{sub.content}</p>}
          {cta?.content && <span className="mt-1.5 inline-flex rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-semibold text-white">{cta.content}</span>}
        </div>
        {hasImg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={img?.altText ?? ''} className="max-h-[76%] w-auto max-w-[36%] shrink-0 object-contain" />
        )}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-[28px] bg-gradient-to-br from-[#eef0f6] to-[#E3E9F5] p-4 shadow-sm ring-1 ring-white">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="whitespace-pre-line text-[15px] font-bold leading-snug text-slate-900">{title?.content ?? component.name}</p>
        {sub && <p className="text-[12px] text-slate-500">{sub.content}</p>}
        {cta && (
          <span className="mt-1 inline-flex rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white">
            {cta.content}
          </span>
        )}
      </div>
      {img && <ImageBox atom={img} className="h-16 w-16 shrink-0 rounded-xl" />}
    </div>
  );
}

// 배너 캐러셀 — 한 배너형 코너에 담긴 배너 여러 장. 스와이프(수동) / 자동 슬라이드는 클라이언트 컴포넌트로 분리.
//  옵션(mode·간격·인디케이터·루프)은 Corner.bannerOptions(JSON) → parseBannerOptions.
function BannerCarouselBlock({ corner }: { corner: PreviewCorner }) {
  const list = corner.components ?? [];
  if (list.length === 0) return null;
  // 배너 단일형 = 스와이프(캐러셀) 없이 배너 1장만(2026-10-29(2) 사용자 요청).
  if (/단일/.test(corner.layoutDetail ?? '')) return <BannerCard component={list[0]} sizeDetail={corner.layoutDetail} />;
  return (
    <BannerCarousel
      options={parseBannerOptions(corner.bannerOptions)}
      items={list.map((c) => <BannerCard key={c.id} component={c} sizeDetail={corner.layoutDetail} />)}
    />
  );
}

// 세로 리스트 행: [로고/아이콘] + [혜택문구(굵게) / 브랜드(작게)]. 상품형·세로형, 혜택형 공용.
function BenefitRow({ component, reason, parts }: { component: PreviewComponent; reason?: string; parts?: CardParts }) {
  // 코너별 표시 항목 — 이미지 로고(상품형), 가격(PRICE)/설명(INFO) 텍스트 노출 제어(미지정=노출).
  const logoRaw = first(component.atoms, 'ICON', 'IMAGE');
  const logo = parts?.image === false && logoRaw?.atomType === 'IMAGE' ? undefined : logoRaw;
  const texts = byType(component.atoms, 'BENEFIT_TEXT', 'TEXT', 'INFO', 'PRICE').filter(
    (a) => !((a.atomType === 'PRICE' && parts?.price === false) || (a.atomType === 'INFO' && parts?.desc === false)),
  );
  const title = texts[0];
  const brand = texts[1];
  const cta = first(component.atoms, 'CTA'); // 선택적 CTA (숨김=미사용이면 프리뷰 제외)
  return (
    <div className="flex items-center gap-3 py-2">
      {/* 로고 = 타일을 꽉 채우는 object-cover(회색 여백 최소화). 로고 파일이 없는 브랜드는 브랜드 색/이니셜 타일로 폴백(2026-11-09 사용자 요청). */}
      {/* 껍데기 미리보기(이미지 미지정) = 상품형과 같은 회색 이미지 박스(2026-11-10 사용자 요청). */}
      {logo && !logo.imageUrl ? (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><ImageIcon className="h-4 w-4 opacity-60" /></div>
      ) : logo && <PreviewImage src={logo.imageUrl} alt={logo.altText ?? ''} brand={brand?.content ?? title?.content ?? component.name} className="h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-slate-50 object-cover" />}
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-[14px] font-semibold text-slate-900')}>{title?.content ?? component.name}</p>
        {brand && <p className="truncate text-[12px] text-slate-400">{brand.content}</p>}
        {reason && <RecReason text={reason} />}
      </div>
      {cta?.content && (
        <span className="shrink-0 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700">{cta.content}</span>
      )}
    </div>
  );
}

// 상품형 · 세로형+배너 요금제 행 — 라벨 카드 썸네일 + [요금제명 / 월정액(굵게) / 스펙]. (참고: 약정 만료 요금제)
function PlanBannerRow({ component }: { component: PreviewComponent }) {
  const thumb = first(component.atoms, 'IMAGE');
  const badge = first(component.atoms, 'BADGE');
  const name = first(component.atoms, 'TEXT');
  const price = first(component.atoms, 'PRICE');
  const spec = first(component.atoms, 'INFO');
  const label = badge?.content ?? '';
  const isUnlimited = /무제한|무료/.test(label);
  return (
    <div className="flex items-center gap-3 py-2.5">
      {isRenderableImg(thumb?.imageUrl)
        ? <ImageBox atom={thumb} className="h-14 w-14 shrink-0 rounded-2xl" />
        : component.emptyImages
          ? <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl bg-slate-100 text-slate-400"><ImageIcon className="h-4 w-4 opacity-60" /><span className="text-[9px] font-medium">이미지</span></div>
          : <div className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl px-1 text-center text-[11px] font-bold text-white', isUnlimited ? 'bg-gradient-to-br from-[#3617ce] to-[#3617ce]' : 'bg-gradient-to-br from-[#3617ce] to-[#3617ce]')}>{label || '요금제'}</div>}
      <div className="min-w-0 flex-1">
        {name?.content && <p className="truncate text-[13px] text-slate-700">{name.content}</p>}
        {price?.content && <p className="truncate text-[15px] font-bold text-slate-900">{price.content}</p>}
        {spec?.content && <p className="truncate text-[11px] text-slate-400">{spec.content}</p>}
      </div>
    </div>
  );
}

// 아이콘을 IconGlyph(icon:ref) 또는 이미지로 렌더
function AtomIcon({ atom, className }: { atom?: PreviewAtom; className?: string }) {
  if (!atom) return null;
  if (isIconRef(atom.imageUrl)) return <IconGlyph name={atom.imageUrl!} className={className} />;
  return <ImageBox atom={atom} className={`rounded-xl ${className ?? ''}`} />;
}

// 고정·필수 노출형·정보형·프로필형: [원형 사진][이름·번호] … [나의 가입 현황 CTA]. (my-profile.png 기준)
function ProfileCard({ component }: { component?: PreviewComponent }) {
  const atoms = component?.atoms ?? [];
  const avatar = first(atoms, 'ICON', 'IMAGE');
  const name = first(atoms, 'TEXT');
  const phone = first(atoms, 'INFO');
  const cta = first(atoms, 'CTA', 'BUTTON');
  // 아바타가 IMAGE면 원형을 꽉 채우는 사진(object-cover), ICON이면 글리프. (참고 이미지: 프로필 사진 + 이름·번호 + '나의 가입 현황' 필)
  const avatarIsImage = avatar?.atomType === 'IMAGE' && isRenderableImg(avatar.imageUrl);
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400">
        {avatarIsImage
          ? <PreviewImage src={avatar!.imageUrl} alt={avatar!.altText ?? ''} className="h-full w-full object-cover" />
          : avatar ? <AtomIcon atom={avatar} className="h-6 w-6" /> : <User className="h-6 w-6" />}
      </div>
      <div className="flex min-w-0 flex-1 items-baseline gap-2">
        {/* '님'은 실제 이름(한글)에만 — 영문 라벨 placeholder(Title 등)엔 붙이지 않음(2026-10-29(2) 사용자 요청). */}
        {(() => { const nm = resolveCvmSample(name?.content) || '고객'; return <span className="shrink-0 text-[15px] font-bold text-slate-900">{nm}{/^[A-Za-z]/.test(nm) ? '' : '님'}</span>; })()}
        {phone && <span className="truncate text-[13px] font-medium text-slate-400">{resolveCvmSample(phone.content)}</span>}
      </div>
      {cta && <span className="shrink-0 whitespace-nowrap rounded-full bg-slate-200/70 px-3 py-1.5 text-[12px] font-medium text-slate-600">{cta.content}</span>}
    </div>
  );
}

// 상태 안내형·정보형 카드(마이 홈 아이콘/이미지형): [값(크게)+배지 / 라벨] + 우측 아이콘(원형) 또는 이미지(사각 썸네일).
function InfoCard({ component }: { component: PreviewComponent }) {
  const iconAtom = first(component.atoms, 'ICON', 'IMAGE');
  const value = first(component.atoms, 'PRICE') ?? first(component.atoms, 'TEXT');
  const badge = first(component.atoms, 'BADGE');
  const label = byType(component.atoms, 'TEXT', 'INFO').find((a) => a !== value) ?? first(component.atoms, 'INFO');
  // 아이콘/이미지형: 아톰이 이미지면 사각 썸네일, 아이콘이면 원형 배경 — 빌더에서 아이콘/이미지 중 선택.
  const isImage = iconAtom?.atomType === 'IMAGE';
  return (
    // 상태 안내형 카드형 — 높이는 내용에 맞춤(카드 패딩은 CornerBlock 래퍼가 담당). 강제 비율 제거: 래퍼 패딩과 겹쳐 위아래가 뚱뚱해지던 문제(2026-10-01).
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className="text-[17px] font-bold leading-tight text-slate-900">{resolveCvmSample(value?.content) || component.name}</p>
          {/* 배지 = 상태 안내(납부완료 등) — DS 참고: 튀지 않는 중립 회색 칩(2026-10-29(2) 사용자 요청). */}
          {badge && <span className="rounded-[4px] bg-[#eef0f3] px-1.5 py-0.5 text-[10px] font-medium text-[#8b949e]">{resolveCvmSample(badge.content)}</span>}
        </div>
        {label && <p className="truncate text-[12px] text-slate-400">{resolveCvmSample(label.content)}</p>}
      </div>
      {iconAtom && (
        isImage ? (
          // 상태 카드 아이콘 이미지(마이1~6 등)는 자체 색/모양이 있으므로 회색 박스 없이 그대로(contain).
          <div className="h-12 w-12 shrink-0">
            <PreviewImage src={iconAtom.imageUrl} alt={iconAtom.altText} className="h-full w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-50 text-indigo-500">
            <AtomIcon atom={iconAtom} className="h-6 w-6" />
          </div>
        )
      )}
    </div>
  );
}

// 멤버십 바코드 카드 — 회원별 런타임 발급(동적). 어드민은 라벨·유효(갱신)시간 정책만 관리.
function BarcodeCard({ component }: { component?: PreviewComponent }) {
  const atoms = component?.atoms ?? [];
  const label = first(atoms, 'TEXT');
  const number = first(atoms, 'INFO');
  const barcode = first(atoms, 'BARCODE'); // content = 유효/갱신 분(어드민 정책)
  const refreshMin = Number(barcode?.content?.trim() || '20') || 20;
  // 타이머는 어드민이 정한 유효시간(분)에서 시작하는 런타임 카운트다운 → 시작값 mm:00으로 표시
  const timerStart = `${String(refreshMin).padStart(2, '0')}:00`;
  // 번호는 CVM 바인딩이면 sample로 대체 표시(런타임엔 회원 값)
  const numberText = resolveCvmSample(number?.content);
  // 하이드레이션 안정(랜덤 X): 고정 패턴을 flex로 배분해 카드 폭을 꽉 채운다(실제 값은 런타임 발급).
  const bars = [3, 1, 2, 1, 4, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 4, 1, 2, 1, 1, 3, 1, 2, 4, 1, 2, 1, 3, 1, 1, 2, 1, 4, 2, 1, 3, 1, 2, 1, 1, 3, 1, 2, 1, 4, 1, 2, 3];
  // 참고 이미지: [T멤버십 라벨(회색)] · [풀폭 바코드] · [번호(좌) ─ 남은시간(파랑, 우)]
  return (
    <div>
      <p className="text-[13px] font-medium text-slate-500">{label?.content ?? component?.name ?? 'T멤버십'}</p>
      <div className="mt-3 flex h-[76px] w-full items-stretch gap-[2px] overflow-hidden bg-white">
        {bars.map((w, i) => (
          <span key={i} style={{ flex: `${w} 0 0` }} className="bg-slate-900" />
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <p className="text-[13.5px] font-medium tracking-[0.12em] text-slate-500">{numberText || '1234 4561 1506 4932'}</p>
        <span className="text-[13.5px] font-semibold tabular-nums text-blue-600">{timerStart}</span>
      </div>
    </div>
  );
}

function DefaultCard({ component }: { component: PreviewComponent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-[12px] text-slate-700">
      {component.atoms.length ? component.atoms.map((a) => <div key={a.id}>{a.content ?? a.name}</div>) : component.name}
    </div>
  );
}

// emphasis = 단일강조(1.5배열): 큰 카드 1.5장(하나 강조). horizontal(2.5배열)보다 카드가 크다.
type LayoutMode = 'horizontal' | 'emphasis' | 'grid' | 'single' | 'list';
// 코너별 표시 항목(상품 카드 요소 on/off) — 미지정(undefined)은 노출로 본다.
type CardParts = { image?: boolean; price?: boolean; badge?: boolean; desc?: boolean };

function ComponentView({ component, mode, cardShape, cardSize, reason, titleLines, movie = false, parts }: { component: PreviewComponent; mode?: LayoutMode; cardShape?: string | null; cardSize?: string | null; reason?: string; titleLines?: number | null; movie?: boolean; parts?: CardParts }) {
  switch (component.componentType) {
    case '선택형':
      return <ChipsView component={component} />;
    case '상품형':
      // 세로 리스트형 코너에서는 큰 포스터 카드가 아니라 로고+문구 행 구조로 렌더 (참고 디자인)
      //  세로형+배너 요금제 행(PRICE 아톰 있음) = 라벨 카드 + 이름/월정액/스펙(PlanBannerRow), 그 외 리스트 = BenefitRow.
      if (mode === 'list') {
        return component.atoms.some((a) => a.atomType === 'PRICE')
          ? <PlanBannerRow component={component} />
          : <BenefitRow component={component} reason={reason} parts={parts} />;
      }
      return <ProductCard component={component} shape={cardShape} cardSize={cardSize} reason={reason} titleLines={titleLines} emphasis={mode === 'emphasis'} grid={mode === 'grid'} movie={movie} parts={parts} />;
    case '배너형':
      return <BannerCard component={component} />;
    case '혜택형':
      return <BenefitRow component={component} reason={reason} />;
    case '정보형':
      return <InfoCard component={component} />;
    default:
      return <DefaultCard component={component} />;
  }
}

/** 한 Corner를 화면 영역으로 렌더 (프리뷰/빌더 공용) */
export function CornerBlock({ corner }: { corner: PreviewCorner }) {
  // SB 프리셋 설계도가 지정된 코너(혜택형)는 스캐폴드 대신 설계도를 '그대로' 렌더(2026-11-19 사용자 요청).
  if (corner.presetDesignId && hasPresetDesign(corner.presetDesignId)) {
    return <PresetDesignCard designId={corner.presetDesignId} />;
  }
  const isBanner = corner.cornerType === '배너형';
  // 영화(콘텐츠 안내형)만 세로 포스터 비율 — 상품형 등은 1:1(2026-11-05 사용자 요청).
  const isMovie = corner.cornerType === '콘텐츠 안내형';
  // 메뉴 리스트(업무진입형 메뉴·리스트형) — 서브타이틀 없음(2026-10-28 사용자 요청). 타이틀만.
  const isMenuList = /메뉴/.test(corner.layoutDetail ?? '') || (corner.cornerType === '업무 진입형' && /리스트/.test(corner.layoutDetail ?? ''));
  // 프로필형 = 고객정보 행(사진·이름·번호·CTA) 자체가 콘텐츠 → '내 정보/프로필·가입현황' 코너 헤딩 숨김(2026-11-05 사용자 요청).
  const isProfileLayout = /프로필/.test(corner.layoutDetail ?? '');
  // 배너형은 코너 타이틀/서브타이틀을 두지 않는다(배너 자체가 콘텐츠). 헤딩 숨김. (2026-09-28 사용자 결정)
  const heading = (isBanner || isProfileLayout) ? null : (corner.mainTitle ?? corner.title);
  const sub = (isBanner || isMenuList || isProfileLayout) ? null : (corner.subTitle ?? corner.name);
  const showChevron = (corner.subTitleIcon ?? '화살표') !== '사용안함';

  // 코너 레이아웃(노출 방식) → 본문 배치 모드. 5종이 각각 다르게 렌더된다.
  const layoutMode = ((): LayoutMode => {
    switch (corner.cornerLayout) {
      case '가로 SWIPE형':
        return 'horizontal';
      case '그리드형':
        return 'grid';
      case '단일형':
      case '단일 고정형':
        return 'single';
      case '세로 리스트형':
        return 'list';
      default: {
        // 코너 레이아웃이 비어 있으면 유형 상세로 배치를 추론
        const d = corner.layoutDetail ?? '';
        if (d.includes('단일강조') || d.includes('1.5')) return 'emphasis'; // 단일강조(1.5배열) = 큰 카드 강조
        if (d.includes('그리드')) return 'grid';
        if (d.includes('상품카드') || d.includes('가로') || d.includes('2.5') || d.includes('SWIPE')) return 'horizontal';
        if (d.includes('세로') || d.includes('리스트')) return 'list';
        if (corner.cornerType === '상품형') return 'horizontal';
        if (isBanner) return 'single';
        return 'list';
      }
    }
  })();

  // 추천 수급 방식의 1순위(코너 상단 리본 표기용).
  const recPrimary = ((): string | null => {
    try { const a = JSON.parse(corner.recSourcePlan ?? ''); if (Array.isArray(a) && a[0]) return a[0]; } catch { /* noop */ }
    return corner.recSource ?? null;
  })();
  // ★ 빌더 미리보기 = '폴백(운영자 편성)' 상태 — 실제 고객이 없어 CVM/채널데이터가 계산할 수 없으므로,
  //   카드별 개인화 추천 근거(예: '최근 본 상품과 연관')는 표시하지 않는다. (근거는 런타임에 CVM이 고객별로 생성)
  const reasonFor = (_i: number): string | undefined => undefined;

  // 코너별 표시 항목(상품 카드 요소 on/off) — 끈 요소는 미리보기에서 렌더하지 않는다(비파괴적, 상품형 카드 한정).
  //  이미지=IMAGE, 가격=PRICE, 배지=BADGE(가격 앞), 설명=INFO(정보값). 기본 노출(undefined=true).
  const parts: CardParts = {
    image: corner.showImage !== false,
    price: corner.showPrice !== false,
    badge: corner.showBadge !== false,
    desc: corner.showDesc !== false,
  };

  // 배치 모드에 맞춰 컴포넌트 묶음을 렌더
  const renderComps = (comps: PreviewComponent[], mode: LayoutMode) => {
    if (mode === 'horizontal' || mode === 'emphasis') // 둘 다 가로 스크롤. emphasis는 카드가 커서 ~1.5장 노출.
      return (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {comps.map((c, i) => (
            <ComponentView key={c.id} component={c} mode={mode} cardShape={corner.cardShape} cardSize={corner.cardSize} titleLines={corner.titleLines} reason={reasonFor(i)} movie={isMovie} parts={parts} />
          ))}
        </div>
      );
    if (mode === 'grid')
      // 그리드형은 최대 4개(2×2)까지만 노출해 미리보기에서 잘리지 않고 다 보이게 한다.
      return (
        <div className="grid grid-cols-2 gap-2">
          {comps.slice(0, 4).map((c, i) => (
            <ComponentView key={c.id} component={c} mode={mode} cardShape={corner.cardShape} titleLines={corner.titleLines} reason={reasonFor(i)} parts={parts} />
          ))}
        </div>
      );
    if (mode === 'single')
      return (
        <div className="space-y-2 [&>*]:w-full">
          {comps.map((c, i) => (
            <ComponentView key={c.id} component={c} mode={mode} cardShape={corner.cardShape} titleLines={corner.titleLines} reason={reasonFor(i)} parts={parts} />
          ))}
        </div>
      );
    return (
      <div>{/* 행 구분선 제거(2026-10-28 사용자 요청) */}
        {comps.map((c, i) => (
          <ComponentView key={c.id} component={c} mode={mode} reason={reasonFor(i)} parts={parts} />
        ))}
      </div>
    );
  };

  // 선택형(카테고리 탭/칩)은 항상 상단 전체폭, 나머지 본문은 코너 레이아웃대로 배치.
  // (예: 상품형·세로형(카테고리탭) = 상단 카테고리 탭 + 아래 세로 리스트)
  const chipComps = corner.components.filter((c) => c.componentType === '선택형');
  const bodyComps = corner.components.filter((c) => c.componentType !== '선택형');
  // 바코드 코너(고정·필수 노출형 · 바코드)는 상태카드가 아니라 멤버십 바코드 카드로 렌더
  const isBarcode = /바코드/.test(corner.layoutDetail ?? '');
  // isMenuList = 상단에서 계산(메뉴 리스트는 서브타이틀 없음). 칩이 아니라 세로 메뉴 리스트(쉐브론·순서변경 없음)로 렌더.
  const menuComp = corner.components.find((c) => c.componentType === '선택형') ?? corner.components[0];
  // 프로필형(고정·필수 노출형 · 정보형 · 프로필형)은 상태카드가 아니라 프로필 행([사진][이름·번호]…[CTA])으로 렌더
  const isProfile = /프로필/.test(corner.layoutDetail ?? '');
  // '칩' 배열(예: 세로형+칩) → 카테고리 칩 탭을 본문 상단에 붙여 렌더(코너와 한 덩어리)
  const hasChipTab = /칩/.test(corner.layoutDetail ?? '') && !isBanner && chipComps.length === 0;
  const chipTabEl = hasChipTab ? (
    <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1">
      {['카페', '베이커리', '외식', '쇼핑', '문화생활'].map((c, i) => (
        <span key={c} className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', i === 0 ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-500')}>{c}</span>
      ))}
    </div>
  ) : null;

  const body =
    corner.components.length === 0 ? (
      // 컴포넌트가 아직 없으면: 코너 유형 관리에서 상속한 유형 샘플 썸네일을 보여준다(불러온 유형 확인용).
      corner.sampleImageUrl && isRenderableImg(corner.sampleImageUrl.split('\n')[0]) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={corner.sampleImageUrl.split('\n')[0]}
          alt={corner.name}
          className="w-full overflow-hidden rounded-xl border border-slate-200 object-cover [filter:contrast(1.05)_saturate(1.1)]"
        />
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 p-3 text-center text-[11px] text-slate-400">
          {corner.name} — Component를 추가하세요
        </div>
      )
    ) : isBarcode ? (
      <BarcodeCard component={corner.components[0]} />
    ) : isProfile ? (
      <ProfileCard component={corner.components[0]} />
    ) : isMenuList ? (
      <MenuListView component={menuComp} shell={corner.shell} />
    ) : isBanner ? (
      <BannerCarouselBlock corner={corner} />
    ) : chipComps.length > 0 && bodyComps.length > 0 ? (
      <div className="space-y-3">
        {chipComps.map((c) => (
          <ComponentView key={c.id} component={c} />
        ))}
        {renderComps(bodyComps, layoutMode)}
      </div>
    ) : (
      renderComps(corner.components, layoutMode)
    );

  // 퀵메뉴(아이콘 칩) 전용 코너는 칩이 라벤더 배경 위에 흰 칩으로 떠 보이게(레퍼런스 퀵칩) — 흰 카드 대신 라벤더 배경.
  // 아이콘 퀵칩(ChipHome)만 라벤더 배경. 메뉴 리스트(세로 메뉴)는 칩이 아니라 흰 배경(2026-10-01 사용자 요청).
  const isChipHomeOnly = !isBanner && !isMenuList && corner.components.length > 0 && corner.components.every((c) => c.componentType === '선택형' && (c.chipVariant === 'home' || c.atoms.some((a) => a.imageUrl)));
  // 카드 규격 — 레퍼런스(T우주 앱) 기준 통일: radius 26px · padding 28/26px. 소수점 무시(26.718→26, 28.626→28).
  //  코너유형관리·배너캠페인관리·전시화면관리 미리보기 모두 이 blocks.tsx CornerBlock을 공유하므로 여기서만 바꾸면 3곳 동일.
  // 바코드 카드는 세로 패딩만 +2(레퍼런스 py:32). 그 외는 표준 카드 패딩.
  const hasBarcode = corner.components.some((c) => c.atoms.some((a) => a.atomType === 'BARCODE'));
  const stdPad = hasBarcode ? CARD_PAD_BARCODE : CARD_PAD;
  // 실제 프리셋 디자인 이미지만 보여주는 경우(컴포넌트 없음 + sampleImageUrl) = 이미지가 곧 카드라 래퍼 패딩·그림자 없이 플러시로(2026-11-19).
  const isSampleImageOnly = corner.components.length === 0 && !!corner.sampleImageUrl && isRenderableImg(corner.sampleImageUrl.split('\n')[0]);
  const wrapClass = isBanner || isSampleImageOnly ? '' : (isChipHomeOnly ? `${CARD_RADIUS} bg-[#e8ecef] ${CHIP_CARD_PAD} ${CARD_FLOAT_SHADOW}` : `${CARD_RADIUS} bg-white ${stdPad} ${CARD_FLOAT_SHADOW}`);

  // 코너 부속 배너 — DS 포털처럼 항상 코너 상단에 고정(상/하단 선택 없음).
  // 빅배너 = 배치 옵션. 첨부 배너 이미지가 있으면 그걸, 없으면 코너 첫 이미지 Atom을 상단 히어로로 승격.
  const firstImg = corner.components.flatMap((c) => c.atoms).find((a) => a.atomType === 'IMAGE' && isRenderableImg(a.imageUrl))?.imageUrl ?? null;
  // 상단 히어로 배너는 '빅배너로 강조'(배치 옵션) 전용 — 상품형·혜택·오퍼형·콘텐츠 안내형에서 bigBanner일 때만.
  //  · 배너형 코너는 히어로로 승격하지 않는다. 배너 자체가 본문(BannerCard 컴포넌트)으로 렌더된다.
  //  · 빅배너를 끄면 첨부 배너 이미지가 있어도 상단 배너를 표시하지 않는다(빅배너 토글이 유일한 스위치).
  const bannerSrc = corner.bigBanner && !isBanner ? (corner.bannerImageUrl ?? firstImg) : null;
  // 빅배너 히어로 — 이미지의 '자연 비율' 그대로 full-bleed(고정 aspect 강제 금지).
  //  배너 소재마다 비율이 달라(예: 2.05:1 카운트다운·500GB, 1.6:1 요금제 히어로) 16/10로 강제하면
  //  좌우가 잘리고 위/아래 빈 여백이 생겨서, w-full·높이 auto로 이미지를 있는 그대로 보여준다.
  const bannerEl = (corner.bigBanner && !isBanner && topMediaNode(corner.topMedia, 'aspect-[16/10]')) || (bannerSrc ? (
    isRenderableImg(bannerSrc) ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={bannerSrc}
        alt={corner.bannerName ?? ''}
        className="block aspect-[16/10] w-full bg-gradient-to-b from-sky-50 to-white object-cover object-center"
      />
    ) : (
      <div className="flex aspect-[16/10] w-full items-center justify-center bg-[#eef0f3] text-[12px] font-medium text-slate-500">
        {corner.bannerName ?? bannerSrc.split('/').pop()}
      </div>
    )
  ) : corner.bigBanner && !isBanner ? (
    corner.emptyImages ? (
      // 신규 등록 가이드 — 상단 배너를 빈 영역으로(여기 이미지 등록)
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400">
        <ImageIcon className="h-5 w-5 opacity-60" />
        <span className="text-[11px] font-medium">배너 이미지</span>
      </div>
    ) : (
      <div className="flex aspect-[16/10] w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-500 px-4 text-center text-[16px] font-bold leading-snug text-white">
        {corner.mainTitle || corner.name}
      </div>
    )
  ) : null);

  // [추천 맥락 헤더] — CN-DSP-0001 정의. 개인화 추천 근거 밴드(✦). 코너 타이틀 위에 노출. 문구 없으면 플레이스홀더.
  const ctxHeaderEl = corner.contextHeader ? (
    <div className="flex items-center gap-1 rounded-md bg-[#eef1ff] px-2.5 py-1.5 text-[11px] font-semibold leading-tight text-[#3617ce]">
      <Sparkles className="h-3 w-3 shrink-0" />
      <span className="truncate">{corner.contextHeaderText || '{추천 맥락 헤더}'}</span>
    </div>
  ) : null;
  // [추가 인포메이션] — CN-DSP-0001 정의. 하단 운영 정보성 영역(ⓘ). 수동 운영일 때만. 문구 없으면 플레이스홀더.
  const infoEl = corner.information ? (
    <div className="flex items-center gap-1 text-[11px] leading-tight text-slate-400">
      <Info className="h-3 w-3 shrink-0" />
      <span className="truncate">{corner.informationText || '{추가 인포메이션}'}</span>
    </div>
  ) : null;

  // 혜택형 바코드 옵션(useBarcode) — 본문 하단에 멤버십 바코드 블록(T 멤버십 라벨 · 바코드 줄무늬 · 번호). 값은 런타임 발급.
  const barcodeEl = corner.withBarcode ? (
    <div className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-3">
      <div className="mb-1.5 text-[10px] font-semibold tracking-wide text-slate-400">T 멤버십</div>
      <div className="h-10 w-full rounded bg-[repeating-linear-gradient(90deg,#1a1a1a_0,#1a1a1a_2px,transparent_2px,transparent_4px)]" />
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500"><span>1234 5678 9012</span><span className="font-medium text-[#3617ce]">바코드 발급(런타임)</span></div>
    </div>
  ) : null;

  // 히어로가 있으면 카드는 패딩 없이(overflow-hidden) 배너를 꼭대기 full-bleed로, 본문만 패딩.
  if (bannerEl && !isBanner) {
    return (
      <section className={`overflow-hidden ${CARD_RADIUS} bg-white ${CARD_FLOAT_SHADOW}`}>
        {bannerEl}
        <div className={`space-y-2 ${CARD_PAD_X} pb-[30px] pt-[20px]`}>
          {ctxHeaderEl}
          {heading && (
            <div>
              <h3 className="whitespace-pre-line text-[16px] font-bold leading-snug text-slate-900">{heading}</h3>
              {sub && <p className="mt-0.5 flex items-center gap-0.5 text-[12px] text-slate-400">{sub} {showChevron && <ChevronRight className="h-3 w-3" />}</p>}
            </div>
          )}
          {chipTabEl}
          {body}
          {barcodeEl}
          {/* 'CVM 추천 n~m칸 · 고객마다 채움' 점선 보충 박스 제거 — 2026-12-03 사용자 요청(미리보기에 과거 이력성 CVM 텍스트, 아예 삭제). */}
          {infoEl}
          {corner.moreButtonUse && (
            <div className="pt-1 text-center">
              <span className="flex w-full items-center justify-center gap-0.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-[12px] font-medium text-slate-600">{corner.moreButtonLabel || 'CTA'} <ChevronRight className="h-3 w-3" /></span>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={`space-y-2 ${wrapClass}`}>
      {bannerEl}
      {(() => {
        // 추천 수급 방식 배지 — 1순위 + 폴백 체인 표시 (예: CVM 개인화 추천 · 없으면 → 운영자 편성)
        let plan: string[] = [];
        try { const a = JSON.parse(corner.recSourcePlan ?? ''); if (Array.isArray(a)) plan = a.filter((x) => typeof x === 'string'); } catch { /* noop */ }
        if (!plan.length && corner.recSource) plan = [corner.recSource];
        if (!plan.length) return null;
        const primary = plan[0];
        const fallbacks = plan.slice(1);
        const isCvm = isCvmSource(primary);
        const personalized = isCvm; // 개인화 방식(CVM)이면 실제 노출이 미리보기(폴백)와 달라짐
        return (
          <div
            className="flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[10px] font-semibold leading-tight text-violet-600"
            title={personalized
              ? `CVM이 고객마다 후보·순위를 생성해 노출. 미리보기는 폴백(운영자 편성) 상태 — 실제는 고객마다 다르게 노출됩니다.${fallbacks.length ? ` 없으면 → ${fallbacks.join(' → ')}.` : ''}`
              : `${primary} 기반 노출.${fallbacks.length ? ` 없으면 → ${fallbacks.join(' → ')}.` : ''}`}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{isCvm ? 'CVM 개인화 · 미리보기는 폴백' : `${primary} 기반`}</span>
          </div>
        );
      })()}
      {ctxHeaderEl}
      {heading && (
        <div>
          <h3 className="whitespace-pre-line text-[16px] font-bold leading-snug text-slate-900">{heading}</h3>
          {sub && (
            <p className="mt-0.5 flex items-center gap-0.5 text-[12px] text-slate-400">
              {sub} {showChevron && <ChevronRight className="h-3 w-3" />}
            </p>
          )}
        </div>
      )}
      {chipTabEl}
      {body}
      {barcodeEl}
      {/* 'CVM 추천 n~m칸 · 고객마다 채움' 점선 보충 박스 제거 — 2026-12-03 사용자 요청(미리보기에 과거 이력성 CVM 텍스트, 아예 삭제). */}
      {infoEl}
      {corner.moreButtonUse && !isBanner && (
        <div className="pt-1 text-center">
          <span className="flex w-full items-center justify-center gap-0.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-[12px] font-medium text-slate-600">
            {corner.moreButtonLabel || 'CTA'} <ChevronRight className="h-3 w-3" />
          </span>
        </div>
      )}
    </section>
  );
}

/** 디바이스 프레임 (상태바 + 헤더 + 스크롤 바디 + 하단 네비). width/bodyHeight로 기종 조절 */
export function DeviceFrame({
  width,
  bodyHeight,
  headerLabel,
  children,
  slim = false,
  fill = false,
  fillBox = false,
  bodyClassName,
  footer,
}: {
  width: number;
  bodyHeight: number | string;
  headerLabel: string;
  children: React.ReactNode;
  /** 바디 배경 오버라이드(예: 메인홈 AI 그라데이션). 없으면 기본 톤. */
  bodyClassName?: string;
  /** 바디 하단 고정 영역(예: 메인홈 AI 입력바). 스크롤 바깥에 shrink-0으로 붙는다. */
  footer?: React.ReactNode;
  /** 얇은 테두리(3px·radius30) + 좌우 8px 콘텐츠 패딩 — order3-create 레퍼런스(2026-10-21). 기본(실제 빌더)은 두꺼운 프레임 유지. */
  slim?: boolean;
  /** 부모 컬럼 높이를 flex로 꽉 채움(order3 .pv-panel .phone flex:1). 바디가 남은 높이를 차지하고 내부 스크롤. 너비는 유지. */
  fill?: boolean;
  /** 부모가 height+aspect-ratio 박스를 쥐고, 프레임은 그 박스를 100% 채운다(너비 고정 안 함). 2026-11-19 디바이스 미리보기 정식 스펙: 너비는 비율로 자동. */
  fillBox?: boolean;
}) {
  const boxed = fill || fillBox;
  return (
    <div style={fillBox ? undefined : { width }} className={cn(fillBox ? 'flex h-full w-full flex-col' : 'mx-auto max-w-full', fill && 'flex min-h-0 flex-1 flex-col')}>
      <div className={cn('overflow-hidden shadow-xl', boxed && 'flex min-h-0 flex-1 flex-col', slim ? 'rounded-[30px] border-[3px] border-[#1d1e2c] bg-white' : 'rounded-[2.2rem] border-[10px] border-slate-900 bg-slate-100')}>
        {slim ? (
          // 앱 헤더(뒤로/공유·메뉴) 제거 — 미리보기 콘텐츠 위 헤더 바 숨김(2026-11-26 사용자 요청).
          null
        ) : (
          <>
            <div className="flex shrink-0 items-center justify-between bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-900">
              <span>9:41</span>
              <div className="flex items-center gap-1"><Signal className="h-3.5 w-3.5" /><Wifi className="h-3.5 w-3.5" /><BatteryFull className="h-3.5 w-3.5" /></div>
            </div>
            <div className="shrink-0 border-b bg-white px-4 py-2 text-sm font-semibold text-slate-700">{headerLabel}</div>
          </>
        )}
        <div style={boxed ? undefined : { height: bodyHeight }} className={cn('overflow-y-auto', boxed && 'min-h-0 flex-1', slim ? 'space-y-3 px-2 py-2.5' : 'space-y-4 px-5 py-4', bodyClassName ?? (slim ? 'bg-[#e9ebf4]' : 'bg-slate-200'))}>
          {children}
        </div>
        {footer}
        {/* 하단 네비(혜택/쇼핑/마이·T⁺) 제거 — 미리보기에서 탭 UI는 빼기로(2026-11-11 사용자 요청). 탭 전환은 IA 레이어의 몫. */}
      </div>
    </div>
  );
}
