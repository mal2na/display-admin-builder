/**
 * 코너 유형 관리 '화면' 기준 15개만 추출 (DB 전체 50개 아님).
 *   SSOT = benefitTypes()(혜택형) + page.tsx extra(배너형 2·퀵메뉴 1·홈형 2).
 *   각 유형에 코너 속성(cornerAttrSpec)·가이드·운영여부·슬롯을 붙여 스토리보드 대조용으로.
 * 실행: npx tsx scripts/export-corner-types-15.ts
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { benefitTypes, operModeOf, benefitGuide, benefitMap, cornerAttrSpec, fullsetSlots, hasLandingLink, sbPreviewSrc } from '../src/lib/benefit-corner-types';

// page.tsx의 extra 목록(배너형·업무진입형·홈형) — 혜택형 외 5종. 코너 유형 관리 메인 리스트에 함께 노출.
const extra = [
  { top: '배너형', typeId: 'CYB001', mid: '–', layout: '단수형', name: '배너형 · 단수형', source: '배너 캠페인 관리', presetKey: 'banner-single' },
  { top: '배너형', typeId: 'CYB002', mid: '–', layout: '복수형', name: '배너형 · 복수형', source: '배너 캠페인 관리', presetKey: 'banner-multi' },
  { top: '업무 진입형', typeId: 'CYW001', mid: '퀵메뉴형', layout: '가로 스크롤형', name: '퀵메뉴형 · 가로 스크롤형', source: '-', presetKey: 'tab-swipe' },
  { top: '홈형', typeId: 'CYM001', mid: '–', layout: '타이틀 + 추천 카드', name: '홈형 · 타이틀 + 추천 카드', source: '어드민 · CVM Next Best Action + 추천 질의어 풀', presetKey: 'home-title-card' },
  { top: '홈형', typeId: 'CYM002', mid: '–', layout: '추천 카드', name: '홈형 · 추천 카드', source: '어드민 · CVM Next Best Action + 추천 질의어 풀', presetKey: 'home-card' },
];

mkdirSync('exports', { recursive: true });

// ── 혜택형 10종 — 코너 속성 spec 전부 포함
const benefit = benefitTypes().map((t) => {
  const attr = cornerAttrSpec(t.mid, t.layout);
  return {
    typeId: t.typeId,
    코너유형: t.top, 중분류: t.mid, 레이아웃: t.layout, name: t.name,
    원장source: t.source, presetKey: t.presetKey, presetIds: t.presetIds,
    unused: t.unused ?? false,
    운영여부: operModeOf(t.mid, t.layout),           // 개인화/수동 · 개인화 · 수동
    코너랜딩링크버튼: hasLandingLink(t.mid),
    노출규격가이드: benefitGuide(t.mid, t.layout),
    렌더매핑: benefitMap(t.mid, t.layout),            // base/detail/comp/barcode/items/price
    sbPreview: sbPreviewSrc(t.mid, t.layout),
    코너속성_카드: attr.card,                          // {label, value, req}
    컴포넌트_아이템: attr.component,
    풀셋슬롯: fullsetSlots(t.mid, t.layout),
  };
});

// ── 혜택형 외 5종 — 요약(상세 코너 속성은 각 특수 상세 라우트/SPECIAL_TYPES 소유)
const others = extra.map((e) => ({
  typeId: e.typeId,
  코너유형: e.top, 중분류: e.mid, 레이아웃: e.layout, name: e.name,
  원장source: e.source, presetKey: e.presetKey,
  note: e.top === '홈형'
    ? '홈형 추천 카드 — 상단 이미지·코너 타이틀·버튼·추천 질의 1·2. 수급=구좌 전체 추천(폴백만 운영). 상세=SPECIAL_TYPES.'
    : e.top === '배너형'
      ? '배너형 — 배너 캠페인 관리가 소재·문구 소유. 단수형=1장 / 복수형=스와이프 캐러셀.'
      : '퀵메뉴형(업무 진입형) — 전체 메뉴에서 불러오기, 아이콘=어드민 아이콘 라이브러리.',
}));

const out = {
  screen: '코너 유형 관리',
  기준: 'benefitTypes()(혜택형) + extra(배너·퀵메뉴·홈) = 화면 노출 15종. DB CornerType 50개(레거시 포함)는 ?edit=1 백업 모드.',
  exportedAt: new Date().toISOString(),
  count: benefit.length + others.length,
  혜택형: benefit,
  기타유형: others,
};

writeFileSync('exports/코너유형관리.json', JSON.stringify(out, null, 2), 'utf-8');
console.log(`✅ 코너유형관리.json — 총 ${out.count}종 (혜택형 ${benefit.length} + 기타 ${others.length})`);
console.log('  혜택형:', benefit.map((b) => b.name).join(' / '));
