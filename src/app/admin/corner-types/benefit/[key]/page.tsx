// 혜택형 코너 유형 상세 — 기존 코너 유형 관리 상세와 동일 레이아웃(좌측 sticky 미리보기 340 + 우측 코너 기본 정보).
//  조회 전용. 데이터 = benefit-corner-types(SSOT) → 프리셋 PNG 설계도 노출. 2026-11-23.
import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Database, Lock, Info, Scan } from 'lucide-react';
import { benefitTypeByKey, benefitGuide, operModeOf, cornerAttrSpec, pack2, type SpecRow } from '@/lib/benefit-corner-types';
import { cornerTypeDisplay } from '@/lib/display-taxonomy';
import { BannerShellPreview } from '@/components/preview/banner-shell-preview';
import { presetDesignName } from '@/components/preview/preset-design-card';
import { BenefitCornerPreview } from '../../benefit-corner-preview';
import { Collapse } from './collapse';

export const dynamic = 'force-dynamic';

function imgSrc(id: string): string {
  try {
    const st = fs.statSync(path.join(process.cwd(), 'public/assets/preset-images', `${id}.png`));
    return `/assets/preset-images/${id}.png?v=${Math.floor(st.mtimeMs)}`;
  } catch {
    return `/assets/preset-images/${id}.png`;
  }
}

const CHIP = 'inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-bold';

// 상세 읽기 테이블 — 공용 FieldRow(ops-ui) 규격과 동일(2026-11-25 사용자 요청: '하단 CTA 정보' 레퍼런스).
//  라벨 셀 톤 #f8f9fb + ink2(#454f59)·140px, 행마다 border-b #dce0e5. 세로 보더(border-r) 없음 — 라벨 톤으로만 구분.
const CELL_L = 'flex items-center whitespace-nowrap bg-[#f8f9fb] px-4 py-3 font-medium text-[#454f59]';
const CELL_V = 'flex min-w-0 items-center px-4 py-2.5 text-[#1a1a1a]';
// 4열(라벨|값|라벨|값) — 짧은 필드 2개를 한 행에. 세로 보더 없음.
function Row2({ l1, v1, l2, v2 }: { l1: string; v1: React.ReactNode; l2: string; v2: React.ReactNode }) {
  return (
    <div className="grid min-h-[60px] grid-cols-[140px_minmax(0,1fr)_140px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5] text-[14px]">
      <div className={CELL_L}>{l1}</div>
      <div className={CELL_V}>{v1}</div>
      <div className={CELL_L}>{l2}</div>
      <div className={CELL_V}>{v2}</div>
    </div>
  );
}
// 2열(라벨|값) — 긴 필드 전체 폭. 세로 보더 없음.
function RowFull({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[60px] grid-cols-[140px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5] text-[14px]">
      <div className={`${CELL_L} items-start`}>{label}</div>
      <div className={`${CELL_V} items-start`}>{children}</div>
    </div>
  );
}

// 코너 속성 표 — SB 코너 유형 상세(node 29527)와 동일하게 라벨|값 2쌍/행. 필수는 라벨 옆 빨간 별표.
//  라벨 셀 배경 없음(코너 기본 정보와 구분) · 상단/행 하단 보더만.
function AttrTable({ title, rows }: { title: string; rows: SpecRow[][] }) {
  const pairs = rows;
  const Label = ({ r }: { r: SpecRow }) => (
    <div className="flex items-center whitespace-nowrap bg-[#f8f9fb] px-4 py-3 text-[14px] text-[#697582]">
      {r.label}{r.req && <span className="ml-0.5 self-start text-[#ed3b3e]">*</span>}
    </div>
  );
  return (
    <div>
      <p className="mb-2 text-[14px] font-bold text-[#1a1a1a]">{title}</p>
      <div className="border-t border-[#dce0e5]">
        {pairs.map((pair, i) => (
          <div key={i} className="grid min-h-[60px] grid-cols-[160px_minmax(0,1fr)_160px_minmax(0,1fr)] items-stretch border-b border-[#dce0e5]">
            <Label r={pair[0]} />
            {/* 짝(둘째 셀)이 없으면 값이 나머지 칸을 꽉 채우고 빈 라벨 칸은 만들지 않는다(2026-12-01 사용자 요청: 라벨 없는 칸 색칠·여백 제거). */}
            <div className={`flex min-w-0 items-center px-4 py-3 text-[14px] text-[#1a1a1a]${pair[1] ? '' : ' col-span-3'}`}>{pair[0].value}</div>
            {pair[1] && (
              <>
                <Label r={pair[1]} />
                <div className="flex min-w-0 items-center px-4 py-3 text-[14px] text-[#1a1a1a]">{pair[1].value}</div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// 배너형·업무진입형·홈형 조회 전용 상세 — 혜택형 프리셋이 아닌 공통 유형. 레이아웃은 혜택형(event-list) 메인 상세와 동일(2026-11-26 사용자 요청).
const SPECIAL_TYPES: Record<string, { typeId: string; top: string; mid: string; layout: string; oper: string; source: string; desc: string; pager?: boolean; kind: 'banner' | 'tab' | 'home'; big?: boolean; cardAttr?: SpecRow[]; attrNote?: string }> = {
  'banner-single': { typeId: 'CYB001', top: '배너형', mid: '배너형', layout: '단수형', oper: '개인화/수동', source: '[TBD] 어드민 > 배너 캠페인 관리', desc: '• 배너 1개 노출\n• 소재, 문구, 랜딩은 배너 캠페인 관리에서 가져옴\n• 수급은 운영자 편성 또는 배너 캠페인 관리에서 추천 배너', kind: 'banner', attrNote: '배너 소재(이미지 · 문구 · 랜딩)는 배너 캠페인 관리에서 등록하세요\n코너 유형을 선택하고 노출 여부는 전시화면 관리[빌더]에서 선택합니다' },
  'banner-multi': { typeId: 'CYB002', top: '배너형', mid: '배너형', layout: '복수형', oper: '개인화/수동', source: '[TBD] 어드민 > 배너 캠페인 관리', desc: '• 여러 배너(최대 10개) 스와이프 노출(하단 1/N)\n• 노출 순서는 등록 순서 또는 개인화 순서\n• 비로그인은 등록 순서\n• 수급은 운영자 편성 또는 배너 캠페인 관리에서 추천 배너', pager: true, kind: 'banner', attrNote: '배너 소재(이미지 · 문구 · 랜딩)는 배너 캠페인 관리에서 등록하세요\n코너 유형을 선택하고 노출 여부는 전시화면 관리[빌더]에서 선택합니다' },
  'tab-swipe': { typeId: 'CYW001', top: '업무 진입형', mid: '퀵메뉴형', layout: '가로 스크롤형', oper: '개인화/수동', source: '[TBD] 전체 메뉴 관리', desc: '• 상단 진입 퀵메뉴(전체 메뉴 관리에서 가져옴)\n• 아이콘+라벨 칩 가로 스와이프\n• 운영자 최대 12개, 2번째 고정 + 개인화(Max 5) + 후순위 교체', kind: 'tab',
    cardAttr: [{ label: '아이콘', value: '필수', req: true }, { label: '라벨', value: '필수', req: true }] },
  'home-title-card': { typeId: 'CYM001', top: '메인형', mid: '추천형', layout: '타이틀 + 추천 카드', oper: '개인화',
    source: '추천 결과와 우선순위는 CVM Next Best Action이 내려줌(P1 긴급 상태부터 P5 선호 기반, 그다음 Fallback).\n문구(상단 타이틀, 카드 내 타이틀)와 추천 질의는 개인화면 CVM 전달, 운영이면 수동 입력.\n이미지는 원장에 등록된 홈용 이미지, 없으면 기본 이미지.',
    desc: '• 메인 홈 최상단 추천 영역\n• 그리팅(상단 타이틀) + 추천 카드 + 추천 질의 칩으로 구성\n• 상단 타이틀은 추천 이유와 맥락(로그인 시 고객명 붙음, 2줄 26자)\n• 카드 내 타이틀은 구체 정보(39자, 권장 26자)\n• CTA는 10자로 랜딩 이동\n• 추천 질의는 칩 최대 2개(질문당 20자)로 누르면 AI 대화로 이동하고 홈 재진입 때 새로 추천\n• 폴백 필수: 상단 타이틀을 못 받으면 타이틀 없는 카드로, 비로그인이거나 데이터가 없으면 운영 기본 카드로 노출', kind: 'home', big: true,
    cardAttr: [{ label: '코너 타이틀', value: '옵션 (기본 ON)' }, { label: '카드내 타이틀', value: '필수', req: true }, { label: '이미지', value: '필수', req: true }, { label: '액션 버튼(CTA)', value: '필수', req: true }, { label: '추천어', value: '필수', req: true }] },
  'home-card': { typeId: 'CYM002', top: '메인형', mid: '추천형', layout: '추천 카드', oper: '개인화',
    source: '추천 결과와 우선순위는 CVM Next Best Action이 내려줌(P1 긴급 상태부터 P5 선호 기반, 그다음 Fallback).\n문구(카드 내 타이틀)와 추천 질의는 개인화면 CVM 전달, 운영이면 수동 입력.\n이미지는 원장에 등록된 홈용 이미지, 없으면 기본 이미지.',
    desc: '• 메인 홈 최상단 추천 영역(타이틀 없는 카드)\n• 추천 카드 + 추천 질의 칩으로 구성\n• 상단 타이틀을 못 받거나 운영에서 미등록하면 이 케이스로 노출\n• 카드 내 타이틀은 구체 정보(39자, 권장 26자)\n• CTA는 10자로 랜딩 이동\n• 추천 질의는 칩 최대 2개(질문당 20자)로 누르면 AI 대화로 이동하고 홈 재진입 때 새로 추천\n• 폴백 필수: 비로그인이거나 데이터가 없으면 운영 기본 카드로 노출', kind: 'home',
    cardAttr: [{ label: '코너 타이틀', value: '옵션 (기본 OFF)' }, { label: '카드내 타이틀', value: '필수', req: true }, { label: '이미지', value: '필수', req: true }, { label: '액션 버튼(CTA)', value: '필수', req: true }, { label: '추천어', value: '필수', req: true }] },
};

// 코너 유형(top) → 칩 톤(코너 유형 리스트 TOP_TONE과 동일).
const SPECIAL_CHIP: Record<string, string> = {
  '배너형': 'bg-[#E6F0FF] text-[#2E6FF2]', '업무 진입형': 'bg-[#EAF7F0] text-[#0B8A75]', '메인형': 'bg-[#F2ECFB] text-[#6D28D9]',
};

function GenericTypeDetail({ sp }: { sp: (typeof SPECIAL_TYPES)[string] }) {
  const Preview = sp.kind === 'banner' ? (
    <BannerShellPreview multi={!!sp.pager} size="md" />
  ) : sp.kind === 'home' ? (
    /* 홈형 추천카드(DSP_05 CN-DSP-0100) — ① 타이틀 + 추천 카드 ② 추천 카드(무타이틀). 둘 다 추천 카드(이미지·버튼) + 추천 질의 1·2(2026-11-29 Figma). */
    <div className="mx-auto w-full max-w-[320px] space-y-3">
      {/* 타이틀형만 큰 타이틀 (SB FO node 30470) */}
      {sp.layout.includes('타이틀') && <p className="px-0.5 text-[20px] font-bold leading-[28px] text-[#1a1a1a] [word-break:keep-all]">{'{타이틀}'}</p>}
      {/* 추천 카드 — 라벤더 카드: 좌(제목/버튼)·우(이미지). 타이틀 없으면 제목 더 크게(SB FO node 30130). */}
      <div className="flex items-center gap-3 rounded-[20px] bg-gradient-to-br from-[#eef1fc] to-[#ece7f8] p-5">
        <div className="min-w-0 flex-1">
          <p className={`font-bold text-[#1a1a1a] [word-break:keep-all] ${sp.layout.includes('타이틀') ? 'text-[15px] leading-[21px]' : 'text-[18px] leading-[26px]'}`}>{'{추천 카드 내용}'}</p>
          <span className="mt-3 inline-block rounded-full border border-[#d2c7f0] bg-white px-4 py-2 text-[12px] font-bold text-[#5b4bd6]">{'{버튼}'}</span>
        </div>
        <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#cdd9f4] to-[#b6c6ec] text-[10px] font-semibold text-[#7c8bbf]">IMG</div>
      </div>
      {/* 추천 질의 1·2 — 전체폭 흰 알약 */}
      <div className="space-y-2">
        {['{추천 질의 1}', '{추천 질의 2}'].map((q, i) => (
          <div key={i} className="rounded-full bg-white px-4 py-3 text-[13px] font-medium text-[#454f59] shadow-sm">{q}</div>
        ))}
      </div>
    </div>
  ) : (
    /* 업무 진입형(상단 퀵메뉴) — 아이콘+라벨 칩 가로 스와이프(2행). SB 29527-69396: 흰 알약 + 라운드 사각 아이콘(Scan). */
    <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[16px] bg-[#dee5f5] p-2.5">
      <div className="flex w-max flex-col gap-2">
        {[[0, 1, 2, 3], [4, 5, 6, 7]].map((row, r) => (
          <div key={r} className="flex gap-2">
            {row.map((i) => (
              <span key={i} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white py-1 pl-1 pr-3.5 shadow-[0_1px_3px_rgba(20,22,40,0.08)]">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-[#eef2fa] text-[#6c7691]"><Scan className="h-4 w-4" /></span>
                <span className="text-[12px] font-medium text-[#1a1a1a]">Menu</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="px-12 py-9 pb-28">
      {/* 헤더 — 혜택형 상세와 동일(브레드크럼 + '코너 유형 상세' + 조회 전용). */}
      <nav className="mb-2 flex items-center gap-1.5 text-[14px] text-[#697582]">
        <span>홈</span><span>›</span><span>전시 관리</span><span>›</span>
        <Link href="/admin/corner-types" className="hover:text-[#3617ce]">코너 유형 관리</Link><span>›</span>
        <span className="text-[#1a1a1a]">코너 유형 상세</span>
      </nav>
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <h1 className="text-[24px] font-bold leading-[32px] tracking-[-0.6px] text-[#1a1a1a]">코너 유형 상세</h1>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#eef0f6] px-2.5 py-0.5 text-[12px] font-bold text-[#697582]"><Lock className="h-3 w-3" />조회 전용</span>
      </div>
      {/* 미리보기(좌·고정폭 340·sticky) + 코너 기본 정보(우·콜랩스) — 혜택형 상세와 동일. */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="w-[340px] max-w-full shrink-0 self-start lg:sticky lg:top-3">
          <div className="mb-2.5 flex items-center gap-2 px-1">
            <span className="text-[14px] font-bold text-[#1a1a1a]">코너 유형 미리보기</span>
          </div>
          <div className="flex justify-center rounded-[20px] bg-[#eceef5] p-6">{Preview}</div>
        </div>

        <div className="min-w-0 flex-1 space-y-6">
          <Collapse title="코너 기본 정보">
            <div className="px-5 pb-5 pt-4">
             <div className="border-t border-[#dce0e5]">
              <Row2
                l1="코너 유형 ID" v1={<span className="font-mono text-[13px] text-[#454f59]">{sp.typeId}</span>}
                l2="코너 유형" v2={<span className={`${CHIP} ${SPECIAL_CHIP[sp.top] ?? 'bg-[#EAF7F0] text-[#0B8A75]'}`}>{cornerTypeDisplay(sp.top, sp.mid, sp.layout).type}</span>} />
              {/* 상세 유형 행 삭제(2026-12-10 사용자 요청: 대분류 표기 폐지, 중분류가 코너 유형). */}
              <Row2
                l1="배열·레이아웃" v1={<span className="text-[#454f59]">{cornerTypeDisplay(sp.top, sp.mid, sp.layout).sub}</span>}
                l2="사용 여부" v2={<span className="text-[#1a1a1a]">Y</span>} />
              <RowFull label="운영 규칙"><span className="text-[#454f59]">{sp.oper}</span></RowFull>
              <RowFull label="노출 규격"><span className="whitespace-pre-line text-[14px] leading-relaxed text-[#1a1a1a] [word-break:keep-all]">{sp.desc}</span></RowFull>
              <RowFull label="원장 정보"><span className="whitespace-pre-line text-[14px] leading-relaxed text-[#1a1a1a] [word-break:keep-all]">{sp.source}</span></RowFull>
              <RowFull label="등록일"><span className="text-[#454f59]">2026.11.23 10:21</span></RowFull>
             </div>
            </div>
          </Collapse>

          {/* 코너 속성 정보 — SB ✅Release 코너 유형 상세. 배너형은 속성표 없이 안내 문구(소재=배너 캠페인 관리), 퀵메뉴·홈형은 코너 카드 속성. */}
          {sp.cardAttr && (
            <Collapse title="코너 속성 정보">
              <div className="space-y-6 px-5 pb-5 pt-4">
                <AttrTable title="코너 카드" rows={pack2(sp.cardAttr)} />
              </div>
            </Collapse>
          )}
          {sp.attrNote && (
            <Collapse title="코너 속성">
              <div className="px-5 py-10">
                <p className="whitespace-pre-line text-center text-[13px] leading-relaxed text-[#697582]">{sp.attrNote}</p>
              </div>
            </Collapse>
          )}

          <p className="flex items-start gap-1.5 rounded-[8px] bg-[#f8f9fb] px-3 py-2.5 text-[13px] leading-relaxed text-[#697582]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8b949e]" />
            <span>코너 유형은 SB 프리셋 → FE 고정 개발물이라 여기서는 조회만 합니다.</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function BenefitCornerTypeDetailPage({ params }: { params: { key: string } }) {
  const key = decodeURIComponent(params.key);
  const sp = SPECIAL_TYPES[key];
  if (sp) return <GenericTypeDetail sp={sp} />;
  const t = benefitTypeByKey(key);
  if (!t) notFound();
  const spec = cornerAttrSpec(t.mid, t.layout);

  return (
    <div className="px-12 py-9 pb-28">
      {/* 헤더 — SB Figma(node 29305-82718): 브레드크럼 + '코너 유형 상세'(2026-11-26 사용자 요청). */}
      <nav className="mb-2 flex items-center gap-1.5 text-[14px] text-[#697582]">
        <span>홈</span><span>›</span><span>전시 관리</span><span>›</span>
        <Link href="/admin/corner-types" className="hover:text-[#3617ce]">코너 유형 관리</Link><span>›</span>
        <span className="text-[#1a1a1a]">코너 유형 상세</span>
      </nav>
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <h1 className="text-[24px] font-bold leading-[32px] tracking-[-0.6px] text-[#1a1a1a]">코너 유형 상세</h1>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#eef0f6] px-2.5 py-0.5 text-[12px] font-bold text-[#697582]"><Lock className="h-3 w-3" />조회 전용</span>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="w-[340px] max-w-full shrink-0 self-start lg:sticky lg:top-3">
          <div className="mb-2.5 flex items-center gap-2 px-1">
            <span className="text-[14px] font-bold text-[#1a1a1a]">코너 유형 미리보기</span>
          </div>
          <div className="flex justify-center rounded-[20px] bg-[#eceef5] p-6">
            <BenefitCornerPreview mid={t.mid} layout={t.layout} typeId={t.typeId} name={t.name} variant="detail" image={t.presetIds[0] ? imgSrc(t.presetIds[0]) : null} />
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-6">
          <Collapse title="코너 기본 정보">
            <div className="px-5 pb-5 pt-4">
             <div className="border-t border-[#dce0e5]">
              {/* SB Figma(node 29305-82718) 필드·워딩 — 코너 구분/배열·레이아웃/사용여부/운영규칙/노출규격/DB원장 정보/등록일. 값은 plain 텍스트(2026-11-26 사용자 요청). */}
              <Row2
                l1="코너 유형 ID" v1={<span className="font-mono text-[13px] text-[#454f59]">{t.typeId}</span>}
                l2="코너 유형" v2={<span className={`${CHIP} bg-[#C8F6E1] text-[#038E52]`}>{cornerTypeDisplay('혜택형', t.mid, t.layout).type}</span>} />
              <Row2
                l1="배열·레이아웃" v1={<span className="text-[#454f59]">{cornerTypeDisplay('혜택형', t.mid, t.layout).sub}</span>}
                l2="사용 여부" v2={<span className="text-[#1a1a1a]">{t.unused ? 'N' : 'Y'}</span>} />
              <RowFull label="운영 규칙"><span className="text-[#454f59]">{operModeOf(t.mid, t.layout)}</span></RowFull>
              <RowFull label="노출 규격"><span className="whitespace-pre-line text-[14px] leading-relaxed text-[#1a1a1a] [word-break:keep-all]">{benefitGuide(t.mid, t.layout)}</span></RowFull>
              <RowFull label="원장 정보"><span className="whitespace-pre-line text-[14px] leading-relaxed text-[#1a1a1a] [word-break:keep-all]">{t.source}</span></RowFull>
              <RowFull label="등록일"><span className="text-[#454f59]">2026.11.23 10:21</span></RowFull>
             </div>
            </div>
          </Collapse>

          {/* 코너 속성 정보 — SB 코너 유형 상세(✅Release node 29527) 기준 코너 카드 + 컴포넌트 속성(2026-12-01 사용자 요청: 4종 스펙대로). */}
          <Collapse title="코너 속성 정보">
            <div className="space-y-6 px-5 pb-5 pt-4">
              <AttrTable title="코너 카드" rows={spec.card} />
              <AttrTable title="컴포넌트" rows={spec.component} />
            </div>
          </Collapse>

          {/* 등록된 프리셋 — 이 유형에 묶인 프리셋 목록. 기본 접힘(이후 삭제 가능성 높음, 2026-11-26 사용자 요청). */}
          <Collapse title="등록된 프리셋" hint={`${t.presetIds.length}개`} defaultOpen={false}>
            <div className="flex items-center px-4 pt-3">
              <Link href={`/admin/corner-types/preset#${t.presetKey}`} className="ml-auto text-[13px] font-medium text-[#3617ce] hover:underline">프리셋 페이지에서 보기 ›</Link>
            </div>
            {/* 균일 타일 — 고정 비율 사각형 프레임 안에 이미지 '전체'를 object-contain으로(잘림 없이). 높이 균일 + 전체 노출. */}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 px-4 pb-4 pt-2">
              {t.presetIds.map((id) => (
                <figure key={id} className="flex flex-col gap-2">
                  <div className="flex aspect-[5/8] items-center justify-center overflow-hidden rounded-[14px] border border-[#e8ecef] bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {/* 보더 2겹 — 균일 타일 프레임(영역) + 프리셋 이미지 자신(실제 크기)에 각각. 프리셋끼리 크기가 달라 보이는 문제 방지(2026-11-26 사용자 요청). */}
                    <img src={imgSrc(id)} alt={presetDesignName(id)} className="max-h-full max-w-full rounded-[10px] border border-[#dce0e5] object-contain" />
                  </div>
                  <figcaption className="px-0.5 text-[12px] leading-tight [word-break:keep-all]">
                    <span className="font-medium text-[#454f59]">{presetDesignName(id)}</span>
                    <span className="ml-1 text-[#b3b9c0]">{id}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Collapse>
        </div>
      </div>
    </div>
  );
}
