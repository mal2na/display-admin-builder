// 배너 캠페인 등록 — BO-AIM-DSP-PG502
import { PageHeader } from '@/components/page-header';
import { getImageLibrary } from '@/lib/image-library';
import { BannerForm } from '../banner-form';
import { emptyRow } from '../banner-model';
import { getPromotionOptions } from '../event-options';

export const dynamic = 'force-dynamic';

export default async function BannerCampaignNewPage() {
  const [images, promotions] = await Promise.all([getImageLibrary(), getPromotionOptions()]);
  return (
    <div className="px-12 py-9 pb-28">
      <PageHeader trail={['전시관리', '배너 캠페인 관리', '배너 캠페인 등록']} title="배너 캠페인 등록" />
      <BannerForm images={images} promotions={promotions} rows={[{ data: emptyRow(), loc: [] }]}
        init={{ title: '', memo: '', exposeYn: true, publishStart: null, publishEnd: null, landingType: 'page', landingUrl: '', pageType: 'current' }} />
    </div>
  );
}
