'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { changesToNote, diffBanner, mergeChanges, parseChanges, parseRows, MAX_ROWS, type BannerPayload } from './banner-model';

const OPERATOR = '홍길동(P123456)';
const MANAGER = '정지솔(SSP12344)';

// 배너 캠페인 ID 자동 채번: BC-YYYYMM-NNN
async function nextCampaignCode(): Promise<string> {
  const now = new Date();
  const prefix = `BC-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const last = await prisma.bannerCampaign.findFirst({ where: { campaignCode: { startsWith: prefix } }, orderBy: { campaignCode: 'desc' }, select: { campaignCode: true } });
  return `${prefix}${String(last ? Number(last.campaignCode.slice(prefix.length)) + 1 : 1).padStart(3, '0')}`;
}
function revalidate(id?: string) {
  revalidatePath('/admin/banner-campaigns');
  if (id) revalidatePath(`/admin/banner-campaigns/${id}`);
}
// 승인 요청 번호 채번(표시용)
const nextApprovalId = () => String(Math.floor(Math.random() * 90000000) + 10000000).padStart(10, '0');
async function nextVersion(campaignId: string): Promise<number> {
  return (await prisma.bannerCampaignHistory.count({ where: { campaignId } })) + 1;
}

const toData = (p: BannerPayload) => ({
  title: p.title.trim(),
  purpose: p.memo.trim() || null, // 비고
  exposeYn: p.exposeYn,
  publishStart: p.publishStart ? new Date(p.publishStart) : null,
  publishEnd: p.publishEnd ? new Date(p.publishEnd) : null,
  landingType: p.landingType,
  landingUrl: p.landingType === 'none' ? null : p.landingUrl.trim() || null,
  pageType: p.landingType === 'direct' ? p.pageType : 'current',
  bannerAlt: p.rows.find((r) => r.altText)?.altText ?? null, // 대표 대체 텍스트 — 코너 유형 관리·빌더가 읽는다
  typeDetails: JSON.stringify(p.rows),
});

export type SaveResult = { ok: boolean; id?: string };

/** 등록(id 없음) · 수정 — 저장하면 승인 상태는 '저장완료'(draft). 수정은 바뀐 항목을 이력에 남긴다. 승인대기는 수정할 수 없다. */
export async function saveBannerCampaign(id: string | null, p: BannerPayload): Promise<SaveResult> {
  if (!p.title.trim() || !p.publishStart || !p.rows.length || p.rows.length > MAX_ROWS) return { ok: false };
  const data = toData(p);
  if (!id) {
    const row = await prisma.bannerCampaign.create({
      data: {
        ...data, campaignCode: await nextCampaignCode(), approvalStatus: 'draft', createdBy: OPERATOR, updatedBy: OPERATOR,
        history: { create: { version: 1, status: 'draft', requester: OPERATOR } },
      },
    });
    revalidate(row.id);
    return { ok: true, id: row.id };
  }
  const prev = await prisma.bannerCampaign.findUnique({ where: { id } });
  if (!prev || prev.approvalStatus === 'requested') return { ok: false };
  const diff = diffBanner({
    title: prev.title, memo: prev.purpose ?? '', exposeYn: prev.exposeYn, publishStart: prev.publishStart?.toISOString() ?? null, publishEnd: prev.publishEnd?.toISOString() ?? null,
    landingType: prev.landingType ?? 'direct', landingUrl: prev.landingUrl ?? '', pageType: prev.pageType ?? 'current',
    rows: parseRows(prev.typeDetails).map((r) => ({ ...r, altText: r.altText ?? prev.bannerAlt ?? '' })),
  }, p);
  await prisma.bannerCampaign.update({
    where: { id },
    data: {
      ...data, updatedBy: OPERATOR, approvalStatus: 'draft',
      approvalRequester: null, approvalManager: null, approvalRequestedAt: null, approvalProcessedAt: null,
      history: { create: { version: await nextVersion(id), status: 'draft', requester: OPERATOR, changeNote: changesToNote(diff) || null } },
    },
  });
  revalidate(id);
  return { ok: true, id };
}

// ── 승인 ── 이력은 회차 단위다. 승인 요청이 한 줄을 만들고, 승인·반려·요청 취소는 그 줄의 상태를 바꾼다.
/** 승인 요청(저장완료 → 승인대기) — 직전 승인본 이후 저장한 변경 내용을 모아 함께 남긴다. */
export async function requestBannerApproval(id: string, reason: string) {
  const cur = await prisma.bannerCampaign.findUnique({ where: { id }, select: { approvalStatus: true, history: { orderBy: { version: 'asc' } } } });
  if (!cur || cur.approvalStatus !== 'draft') return;
  const since = cur.history.map((h) => h.status).lastIndexOf('approved') + 1;
  const note = changesToNote(mergeChanges(cur.history.slice(since).filter((h) => h.status === 'draft').map((h) => parseChanges(h.changeNote))));
  const now = new Date();
  await prisma.bannerCampaign.update({
    where: { id },
    data: {
      approvalStatus: 'requested', approvalRequester: OPERATOR, approvalManager: MANAGER, approvalRequestedAt: now, approvalProcessedAt: null,
      history: { create: { version: await nextVersion(id), approvalId: nextApprovalId(), status: 'requested', requester: OPERATOR, manager: MANAGER, requestedAt: now, requestReason: reason.trim() || null, changeNote: note || null } },
    },
  });
  revalidate(id);
}

async function settle(id: string, status: 'approved' | 'rejected' | 'cancelled', processReason?: string) {
  const cur = await prisma.bannerCampaign.findUnique({ where: { id }, select: { approvalStatus: true, typeDetails: true } });
  if (!cur || cur.approvalStatus !== 'requested') return;
  const now = new Date();
  const req = await prisma.bannerCampaignHistory.findFirst({ where: { campaignId: id, status: 'requested' }, orderBy: { version: 'desc' } });
  if (req) await prisma.bannerCampaignHistory.update({ where: { id: req.id }, data: { status, processedAt: now, processReason: processReason ?? null } });
  await prisma.bannerCampaign.update({
    where: { id },
    data: {
      approvalStatus: status, approvalProcessedAt: now,
      // 승인본에 포함된 소재는 이후 삭제할 수 없다.
      ...(status === 'approved' ? { typeDetails: JSON.stringify(parseRows(cur.typeDetails).map((r) => ({ ...r, approved: true }))) } : {}),
    },
  });
  revalidate(id);
}
/** 요청 취소(승인대기 → 요청취소) */
export async function cancelBannerApproval(id: string) { await settle(id, 'cancelled'); }
/** 승인(승인대기 → 승인완료) */
export async function approveBannerCampaign(id: string) { await settle(id, 'approved'); }
/** 반려(승인대기 → 승인반려) — 사유 필수 */
export async function rejectBannerCampaign(id: string, reason: string) { if (reason.trim()) await settle(id, 'rejected', reason.trim()); }
