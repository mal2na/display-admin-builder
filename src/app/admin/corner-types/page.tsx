// 코너 유형 관리 — 지금 코너 유형 목록(조회 전용). 레거시 전체 매니저(?edit=1)는 2026-12-14 삭제.
import fs from 'fs';
import path from 'path';
import { benefitTypes } from '@/lib/benefit-corner-types';
import { BenefitTypeList, type BenefitTypeRow } from './benefit-type-list';

export const dynamic = 'force-dynamic';

// 대표 미리보기 이미지 URL(mtime 쿼리로 캐시 무효화).
function imgSrc(id: string): string {
  try {
    const st = fs.statSync(path.join(process.cwd(), 'public/assets/preset-images', `${id}.png`));
    return `/assets/preset-images/${id}.png?v=${Math.floor(st.mtimeMs)}`;
  } catch {
    return `/assets/preset-images/${id}.png`;
  }
}

// 혜택형 코너 유형(11종) → 리스트 행. 공용 정의(benefit-corner-types) + 대표 미리보기 이미지.
function benefitRows(): BenefitTypeRow[] {
  const rows: BenefitTypeRow[] = benefitTypes().map((t) => ({
    top: '혜택형',
    typeId: t.typeId,
    mid: t.mid,
    layout: t.layout,
    name: t.name,
    repImg: t.presetIds[0] ? imgSrc(t.presetIds[0]) : null,
    presetCount: t.presetIds.length,
    source: t.source,
    presetKey: t.presetKey,
    updatedBy: '김마리나',
    updatedAt: '2026-11-23 10:21',
    unused: t.unused,
  }));
  // 배너형·업무진입형 추가(2026-11-25 사용자 요청) — 코너 유형 필터로 묶기 위해 중분류 포함 3뎁스로 등록.
  //  SB 프리셋 이미지는 아직 없어 미리보기는 껍데기(placeholder). 상세 라우트 없음(조회 목록 노출용).
  const extra: BenefitTypeRow[] = [
    // 배너형 코너 구분 = '배너형'(SB 29226: 코너 구분 옵션·CYB 상세 모두 배너형). 11-30 '–' 결정은 SB 기준으로 정정(2026-12-01).
    { top: '배너형', typeId: 'CYB001', mid: '배너형', layout: '단수형', name: '배너형 · 단수형', repImg: null, presetCount: 0, source: '[TBD] 어드민 > 배너 캠페인 관리', presetKey: 'banner-single', updatedBy: '김마리나', updatedAt: '2026-11-25 09:00' },
    { top: '배너형', typeId: 'CYB002', mid: '배너형', layout: '복수형', name: '배너형 · 복수형', repImg: null, presetCount: 0, source: '[TBD] 어드민 > 배너 캠페인 관리', presetKey: 'banner-multi', updatedBy: '김마리나', updatedAt: '2026-11-25 09:00' },
    { top: '업무 진입형', typeId: 'CYW001', mid: '퀵메뉴형', layout: '가로 스크롤형', name: '퀵메뉴형 · 가로 스크롤형', repImg: null, presetCount: 0, source: '-', presetKey: 'tab-swipe', updatedBy: '김마리나', updatedAt: '2026-11-25 09:00' },
    // 홈형(메인 홈) 코너 유형 2종 — DSP_05 [홈]유형 추천카드(CN-DSP-0100, 2026-11-29 Figma). ① 타이틀 + 추천 카드(타이틀 있는 경우) ② 추천 카드(타이틀 없는 경우). 둘 다 추천 질의 1·2 포함. 상세 = SPECIAL_TYPES.
    { top: '메인형', typeId: 'CYM001', mid: '추천형', layout: '타이틀 + 추천 카드', name: '메인형 · 타이틀 + 추천 카드', repImg: null, presetCount: 0, source: '추천 결과는 CVM Next Best Action, 문구와 추천 질의는 CVM 전달 또는 운영 입력, 이미지는 원장 홈용 이미지', presetKey: 'home-title-card', updatedBy: '김마리나', updatedAt: '2026-11-29 09:00' },
    { top: '메인형', typeId: 'CYM002', mid: '추천형', layout: '추천 카드', name: '메인형 · 추천 카드', repImg: null, presetCount: 0, source: '추천 결과는 CVM Next Best Action, 문구와 추천 질의는 CVM 전달 또는 운영 입력, 이미지는 원장 홈용 이미지', presetKey: 'home-card', updatedBy: '김마리나', updatedAt: '2026-11-29 09:00' },
  ];
  return [...rows, ...extra];
}

export default async function CornerTypesPage() {
  // 코너 유형 목록(조회 전용). 레거시 전체 코너 유형 매니저(?edit=1)는 2026-12-14 삭제.
  return (
    <div className="px-12 py-9 pb-28">
      <BenefitTypeList rows={benefitRows()} />
    </div>
  );
}
