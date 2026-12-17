// 배너 캠페인 상세 — BO-AIM-DSP-PG504 (변경/승인 이력 탭 PG463)
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { BannerDetail, type HistoryRow } from '../banner-detail';
import { landingId, parseRows, PRODUCTS } from '../banner-model';
import { getBannerUsage, placementText } from '../banner-usage';
import { getPromotionOptions } from '../event-options';

export const dynamic = 'force-dynamic';

export default async function BannerCampaignDetailPage({ params }: { params: { id: string } }) {
  const b = await prisma.bannerCampaign.findUnique({ where: { id: params.id }, include: { history: { orderBy: [{ version: 'asc' }, { createdAt: 'asc' }] } } });
  if (!b) notFound();
  const usage = (await getBannerUsage([b.id]))[b.id] ?? [];
  const rows = parseRows(b.typeDetails).map((r) => ({ ...r, altText: r.altText || b.bannerAlt || '' }));

  // 이력은 회차 단위 — 예전 데이터는 승인 요청과 처리 결과가 따로 쌓여 있어, 처리된 요청 줄은 감춘다.
  let v = 0;
  const history: HistoryRow[] = b.history
    .filter((h, i) => h.status !== 'requested' || (i === b.history.length - 1 && b.approvalStatus === 'requested'))
    .map((h) => ({
      id: h.id, status: h.status, approvalId: h.approvalId, version: h.status === 'approved' ? `V.${(v += 1)}` : '-', requester: h.requester, manager: h.manager,
      requestedAt: h.requestedAt?.toISOString() ?? null, requestReason: h.requestReason, processedAt: h.processedAt?.toISOString() ?? null, processReason: h.processReason, changeNote: h.changeNote,
    })).reverse();
  const approved = b.history.filter((h) => h.status === 'approved').pop();
  const target = landingId(b.landingUrl);
  const items = b.landingType === 'product' ? PRODUCTS : b.landingType === 'event' ? await getPromotionOptions() : [];

  return (
    <div className="px-12 py-9 pb-28">
      <BannerDetail history={history} d={{
        id: b.id, code: b.campaignCode, title: b.title, memo: b.purpose, exposeYn: b.exposeYn, publishStart: b.publishStart?.toISOString() ?? null, publishEnd: b.publishEnd?.toISOString() ?? null,
        landingType: b.landingType, landingUrl: b.landingUrl, landingOff: !!items.find((x) => x.id === target)?.off, pageType: b.pageType, statCode: b.statCode,
        approvalStatus: b.approvalStatus, rows,
        places: rows.map((r) => usage.filter((u) => u.sizeDetail === r.detail).map((u) => ({ text: placementText(u), href: `/admin/containers-test/t/${u.templateId}` }))),
        createdBy: b.createdBy, createdAt: b.createdAt.toISOString(), editor: approved?.requester ?? b.updatedBy ?? b.createdBy, editedAt: (approved?.requestedAt ?? b.updatedAt).toISOString(),
      }} />
    </div>
  );
}
