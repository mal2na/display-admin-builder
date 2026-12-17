// 배너 캠페인 수정 — BO-AIM-DSP-PG503
import { notFound, redirect } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { getImageLibrary } from '@/lib/image-library';
import { prisma } from '@/lib/prisma';
import { BannerForm } from '../../banner-form';
import { emptyRow, isDirect, MOVES, parseRows } from '../../banner-model';
import { getBannerUsage, placementText } from '../../banner-usage';
import { getPromotionOptions } from '../../event-options';

export const dynamic = 'force-dynamic';

export default async function BannerCampaignEditPage({ params }: { params: { id: string } }) {
  const b = await prisma.bannerCampaign.findUnique({ where: { id: params.id } });
  if (!b) notFound();
  if (b.approvalStatus === 'requested') redirect(`/admin/banner-campaigns/${b.id}`); // 승인대기는 수정할 수 없다
  const [images, promotions, usageMap] = await Promise.all([getImageLibrary(), getPromotionOptions(), getBannerUsage([b.id])]);
  const usage = usageMap[b.id] ?? [];
  const rows = parseRows(b.typeDetails).map((r) => ({
    data: {
      ...emptyRow(r.type), ...r, useYn: r.useYn !== false, altText: r.altText ?? b.bannerAlt ?? '',
      bannerType: r.bannerType || (isDirect(r.type) ? 'basic' : ''), // 예전 직접 만들기 소재는 유형 표시 없이 저장됐다
      approved: r.approved || b.approvalStatus === 'approved',
    },
    loc: usage.filter((u) => u.sizeDetail === r.detail).map(placementText),
  }));
  return (
    <div className="px-12 py-9 pb-28">
      <PageHeader trail={['전시관리', '배너 캠페인 관리', '배너 캠페인 수정']} title="배너 캠페인 수정" />
      <BannerForm id={b.id} code={b.campaignCode} images={images} promotions={promotions} rows={rows.length ? rows : [{ data: emptyRow(), loc: [] }]}
        init={{
          title: b.title, memo: b.purpose ?? '', exposeYn: b.exposeYn, publishStart: b.publishStart?.toISOString() ?? null, publishEnd: b.publishEnd?.toISOString() ?? null,
          landingType: b.landingType ?? 'direct', landingUrl: b.landingUrl ?? '', pageType: MOVES.some((m) => m.v === b.pageType) ? b.pageType! : 'current',
        }} />
    </div>
  );
}
