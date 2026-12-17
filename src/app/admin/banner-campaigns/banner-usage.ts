import { prisma } from '@/lib/prisma';

// 배너 캠페인이 실제로 편성된 위치(전시화면 > 템플릿 > 코너). 배너 상세/목록의 '노출 위치'에 쓴다.
export type BannerUsage = {
  containerId: string; containerName: string; containerType: string | null;
  templateId: string; templateName: string; templateStatus: string;
  cornerName: string;
  sizeDetail: string | null; // 이 위치에서 쓰는 유형상세(규격) = Corner.layoutDetail
};

// 배너 캠페인 → Component.sourceCampaignId ← CornerComponent → Corner ← TemplateCorner → Template → Container 로 역참조.
// 보관(archived)된 템플릿은 제외. 반환값: campaignId → 노출 위치 배열(중복 제거).
export async function getBannerUsage(campaignIds: string[]): Promise<Record<string, BannerUsage[]>> {
  if (campaignIds.length === 0) return {};
  const comps = await prisma.component.findMany({
    where: { sourceCampaignId: { in: campaignIds } },
    select: {
      sourceCampaignId: true,
      cornerComponents: {
        select: {
          corner: {
            select: {
              name: true, mainTitle: true, layoutDetail: true,
              templateCorners: {
                select: {
                  template: {
                    select: {
                      id: true, name: true, status: true, archivedAt: true,
                      container: { select: { id: true, name: true, containerType: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  const map: Record<string, BannerUsage[]> = {};
  const seen: Record<string, Set<string>> = {};
  const add = (cid: string, u: BannerUsage) => {
    const key = `${u.containerId}|${u.templateId}|${u.cornerName}|${u.sizeDetail ?? ''}`;
    if ((seen[cid] ??= new Set<string>()).has(key)) return;
    seen[cid].add(key);
    (map[cid] ??= []).push(u);
  };
  for (const c of comps) {
    const cid = c.sourceCampaignId;
    if (!cid) continue;
    for (const cc of c.cornerComponents) {
      const cornerName = cc.corner.mainTitle?.split('\n')[0]?.trim() || cc.corner.name;
      for (const tc of cc.corner.templateCorners) {
        const t = tc.template;
        if (t.archivedAt) continue; // 보관된 템플릿 제외
        add(cid, {
          containerId: t.container.id, containerName: t.container.name, containerType: t.container.containerType,
          templateId: t.id, templateName: t.name, templateStatus: t.status, cornerName,
          sizeDetail: cc.corner.layoutDetail ?? null,
        });
      }
    }
  }
  // 빌더에서 담은 배너는 코너 저장본(TemplateCorner.contentJson)에 '캠페인명 + 규격'으로만 남는다 → 이름과 규격으로 되찾는다.
  //  캠페인 ID가 함께 저장되지 않아, 편성 뒤 캠페인명을 바꾸면 연결을 찾지 못한다(빌더가 ID를 저장하면 ID 비교로 교체).
  const [campaigns, placed] = await Promise.all([
    prisma.bannerCampaign.findMany({ where: { id: { in: campaignIds } }, select: { id: true, title: true } }),
    prisma.templateCorner.findMany({
      where: { contentJson: { not: null }, corner: { cornerType: '배너형' }, template: { archivedAt: null } },
      select: { contentJson: true, corner: { select: { name: true, mainTitle: true } }, template: { select: { id: true, name: true, status: true, container: { select: { id: true, name: true, containerType: true } } } } },
    }),
  ]);
  for (const tc of placed) {
    let comps2: { name?: string; atoms?: { name?: string; content?: string | null }[] }[] = [];
    try { comps2 = JSON.parse(tc.contentJson!)?.preview?.components ?? []; } catch { continue; }
    for (const comp of comps2) {
      const size = comp.atoms?.find((x) => x.name === 'INFO')?.content ?? null;
      for (const b of campaigns.filter((x) => x.title === comp.name)) {
        add(b.id, {
          containerId: tc.template.container.id, containerName: tc.template.container.name, containerType: tc.template.container.containerType,
          templateId: tc.template.id, templateName: tc.template.name, templateStatus: tc.template.status,
          cornerName: tc.corner.mainTitle?.split('\n')[0]?.trim() || tc.corner.name, sizeDetail: size,
        });
      }
    }
  }
  return map;
}

/** 노출 위치 표기 — 컨테이너명 > 템플릿명 > 코너명 */
export const placementText = (u: BannerUsage) => `${u.containerName} > ${u.templateName} > ${u.cornerName}`;
