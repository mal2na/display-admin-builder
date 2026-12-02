/**
 * 스토리보드 대조용 JSON 추출 — 두 화면의 현재 상태를 DB에서 그대로 덤프.
 *   exports/코너유형관리.json  — CornerType 카탈로그(코너 유형 관리 화면)
 *   exports/전시화면관리.json  — Container → Template → Corner (전시화면 관리 빌더)
 * 실행: npx tsx scripts/export-screens-json.ts
 */
import { PrismaClient } from '@prisma/client';
import { writeFileSync, mkdirSync } from 'node:fs';
import { normalizeRecSource, layoutLabel, REC_SOURCE_METHODS } from '../src/lib/display-taxonomy';

const prisma = new PrismaClient();

const J = (s?: string | null) => { if (!s) return null; try { return JSON.parse(s); } catch { return s; } };

// 배치된 코너(레거시 baseCategory·layoutDetail)를 코너 유형 관리 '15종'으로 해석.
//  매핑 안 되는 것(상품형·혜택 레거시·업무진입형 비퀵메뉴)은 사유와 함께 범위 밖으로 표시.
function resolve15(cornerType: string, layoutDetail?: string | null): { name15: string | null; inScope: boolean; reason?: string } {
  const ld = layoutDetail ?? '';
  if (cornerType === '홈형') return { name15: `메인형 · 추천형 · ${/타이틀/.test(ld) ? '타이틀 + 추천카드형' : '추천카드형'}`, inScope: true };
  if (cornerType === '배너형') return { name15: `배너형 · ${/스와이프|복수|이미지형/.test(ld) ? '복수형' : '단수형'}`, inScope: true };
  if (cornerType === '바코드형') return { name15: '바코드형 · 리스트형', inScope: true };
  if (cornerType === '업무 진입형') {
    if (/카테고리|퀵|스와이프|탭/.test(ld)) return { name15: '퀵메뉴형 · 가로 스크롤형', inScope: true };
    return { name15: null, inScope: false, reason: '업무 진입형 — 퀵메뉴 외 변형(프로필/아이콘/메뉴 리스트)은 이번 15종 밖' };
  }
  if (cornerType === '혜택·오퍼형' || cornerType === '혜택형')
    return { name15: null, inScope: false, reason: '혜택 레거시 — 15종 중분류(제휴사/이벤트/미션/혜택프로그램/이용지원) 미지정 시드' };
  if (cornerType === '상품형') return { name15: null, inScope: false, reason: '상품형 — 상품 라운드(이번 15종 밖)' };
  return { name15: null, inScope: false, reason: '기타' };
}

async function main() {
  mkdirSync('exports', { recursive: true });

  // ※ 코너유형관리.json 은 scripts/export-corner-types-15.ts 가 '화면 기준 15종'으로 뽑는다(이 스크립트는 전시화면만).

  // ── 전시화면 관리 (빌더) ─────────────────────────────────────
  const containers = await prisma.container.findMany({
    orderBy: { createdAt: 'asc' },
    include: {
      templates: {
        orderBy: { createdAt: 'asc' },
        include: {
          templateCorners: {
            orderBy: { order: 'asc' },
            include: { corner: { include: { banner: true, cornerComponents: { orderBy: { order: 'asc' }, include: { component: { include: { componentAtoms: { orderBy: { order: 'asc' }, include: { atom: true } } } } } } } } },
          },
        },
      },
    },
  });

  // 범위 집계 — 이번 15종 안/밖
  let inScope = 0, outScope = 0;
  for (const c of containers) for (const t of c.templates) for (const tc of t.templateCorners) {
    (resolve15(tc.corner.cornerType, tc.corner.layoutDetail).inScope ? inScope++ : outScope++);
  }

  const displayJson = {
    screen: '전시화면 관리 (빌더)',
    exportedAt: new Date().toISOString(),
    주의: '로컬 dev.db 기준. 혜택 홈은 예전 시드(코너 3개)라 스크린샷의 "혜택 로그인 19개" 구성과 다름. 각 코너에 코너유형_15종·이번라운드범위 부여(매핑 불가=범위밖사유).',
    범위집계: { 이번15종: inScope, 범위밖: outScope },
    containerCount: containers.length,
    recSourceMethods: REC_SOURCE_METHODS,
    containers: containers.map((c) => ({
      name: c.name, id: c.id, channel: c.channel, status: c.status,
      templates: c.templates.map((tpl) => ({
        name: tpl.name, conditionGroup: tpl.conditionGroup, isDefault: tpl.isDefault,
        displayOn: tpl.displayOn, status: tpl.status, version: tpl.version,
        personalSlots: J(tpl.personalSlots),
        cornerCount: tpl.templateCorners.length,
        corners: tpl.templateCorners.map((tc) => {
          const k = tc.corner;
          const r15 = resolve15(k.cornerType, k.layoutDetail);
          return {
            배치: { order: tc.order, visible: tc.visible, pinned: tc.pinned, zone: tc.zone },
            코너유형_15종: r15.name15, 이번라운드범위: r15.inScope, 범위밖사유: r15.reason ?? null,
            name: k.name, cornerType: k.cornerType, typeLabel: k.typeLabel,
            layoutDetail: k.layoutDetail, 배열표기: layoutLabel(k.layoutDetail),
            cornerLayout: k.cornerLayout, markupId: k.markupId,
            mainTitle: k.mainTitle, mainTitleVariants: J(k.mainTitleVariants),
            subTitle: k.subTitle, subTitleIcon: k.subTitleIcon, subTitleLink: k.subTitleLink,
            minItems: k.minItems, maxItems: k.maxItems, sortStrategy: k.sortStrategy, noDisplayCondition: k.noDisplayCondition,
            수급: {
              recSource: k.recSource ? normalizeRecSource(k.recSource) : null,
              recSourcePlan: J(k.recSourcePlan),
              cvmCatalog: k.cvmCatalog, cvmTopN: k.cvmTopN, cvmSlotId: k.cvmSlotId, cvmFallback: k.cvmFallback,
              showRecReason: k.showRecReason,
            },
            상단이미지: { bigBanner: k.bigBanner, bannerPosition: k.bannerPosition, bannerId: k.bannerId, bannerOptions: J(k.bannerOptions), banner: k.banner ? { name: k.banner.name, imageUrl: k.banner.imageUrl, linkUrl: k.banner.linkUrl } : null },
            하단CTA: { moreButtonUse: k.moreButtonUse, moreButtonLabel: k.moreButtonLabel, moreButtonLink: k.moreButtonLink },
            표시항목: { showImage: k.showImage, showPrice: k.showPrice, showBadge: k.showBadge, showDesc: k.showDesc },
            cardShape: k.cardShape, titleLines: k.titleLines,
            displayVariants: J(k.displayVariants),
            fo_사용자설정: { userCustomizable: k.userCustomizable, userMinItems: k.userMinItems, userMaxItems: k.userMaxItems },
            reviewStatus: k.reviewStatus,
            sourceCornerTypeId: k.sourceCornerTypeId,
            components: k.cornerComponents.map((cc) => ({
              type: cc.component.componentType, name: cc.component.name,
              atoms: cc.component.componentAtoms.map((ca) => ({
                type: ca.atom.atomType, content: ca.atom.content,
                imageUrl: ca.atom.imageUrl, altText: ca.atom.altText, linkUrl: ca.atom.linkUrl,
                visible: ca.visible,
              })),
            })),
          };
        }),
      })),
    })),
  };
  writeFileSync('exports/전시화면관리.json', JSON.stringify(displayJson, null, 2), 'utf-8');

  console.log(`✅ 전시화면관리.json — 컨테이너 ${displayJson.containerCount}개 / 템플릿 ${containers.reduce((n, c) => n + c.templates.length, 0)}개 · 이번15종 ${inScope} / 범위밖 ${outScope}`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
