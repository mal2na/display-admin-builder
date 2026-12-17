// 배너 캠페인 관리 목록 — BO-AIM-DSP-PG501
import { prisma } from '@/lib/prisma';
import { bannerMedia } from '@/lib/top-media';
import { BannerList, type BannerRow } from './banner-list';
import { isDirect, parseRows, type BannerRowData } from './banner-model';

export const dynamic = 'force-dynamic';

// 썸네일 = 첫 번째 배너 소재. 목록을 가볍게 하려고 로띠 파일은 대체 이미지로 바꿔 보낸다.
function previewOf(json: string | null): BannerRowData | null {
  const r = parseRows(json)[0];
  if (!r) return null;
  const m = bannerMedia(r);
  if (m?.mode === 'lottie') return m.fallbackUrl ? { type: r.type, detail: r.detail, useYn: true, imageUrl: m.fallbackUrl } : null;
  if (m) return { type: r.type, detail: r.detail, useYn: true, topMedia: { mode: 'html', html: m.html } };
  const { topMedia: _drop, ...rest } = r;
  return (isDirect(r.type) ? r.title || r.rightImageUrl : r.imageUrl) ? rest : null;
}

export default async function BannerCampaignsPage({ searchParams }: { searchParams: { back?: string } }) {
  const rows = await prisma.bannerCampaign.findMany({ orderBy: [{ createdAt: 'desc' }, { campaignCode: 'desc' }], include: { history: { where: { status: 'approved' }, orderBy: { version: 'desc' }, take: 1 } } });
  // 기본 조회 기간 = 최근 1개월(한국 시간)
  const kst = new Date(Date.now() + 9 * 3600000);
  const ago = new Date(kst); ago.setUTCMonth(ago.getUTCMonth() - 1);
  const list: BannerRow[] = rows.map((r) => ({
    id: r.id, code: r.campaignCode, title: r.title, exposeYn: r.exposeYn, approvalStatus: r.approvalStatus,
    publishStart: r.publishStart?.toISOString() ?? null, publishEnd: r.publishEnd?.toISOString() ?? null,
    createdBy: r.createdBy, createdAt: r.createdAt.toISOString(),
    // 최종 수정은 승인 완료 버전 기준. 승인 이력이 없으면 마지막 저장 기준.
    editor: r.history[0]?.requester ?? r.updatedBy ?? r.createdBy,
    editedAt: (r.history[0]?.requestedAt ?? r.updatedAt).toISOString(),
    preview: previewOf(r.typeDetails),
  }));
  return <BannerList rows={list} from={ago.toISOString().slice(0, 10)} to={kst.toISOString().slice(0, 10)} restore={searchParams.back === '1'} />;
}
