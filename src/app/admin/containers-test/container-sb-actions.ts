'use server';
// 컨테이너 등록·수정·승인 — 2026-12-15 Figma 컨테이너 SB(PG486·PG488·PG490·PU06) 정렬.
//  저장은 클라이언트에서 확인 Dialog를 거친 뒤 호출한다 → 결과를 돌려주고 이동은 클라이언트가 한다(저장 완료 토스트).
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { CONTAINER_APPROVAL_TRANSITIONS } from '@/lib/display-taxonomy';
import { IS_STAGING } from './ct-format';

export type ContainerPayload = {
  name: string;
  display: 'Y' | 'N';
  startAt: string | null; // 'YYYY-MM-DDTHH:mm'
  endAt: string | null;
  noEndDate: boolean;
  seoExpose: boolean;
  title: string | null;       // 직접 입력한 title(없으면 공통 규칙값 = 컨테이너명)
  description: string | null;
  keywords: string[];
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;     // 직접 등록 이미지(data URL) — 없으면 페이지 대표 이미지
};
export type SaveResult = { ok: true; id: string } | { ok: false; error: 'dup' | 'invalid' | 'notfound' };

const ACTOR = '운영자';

function toData(p: ContainerPayload) {
  return {
    name: p.name.trim(),
    status: p.display === 'Y' ? 'active' : 'inactive',
    startAt: p.startAt ? new Date(p.startAt) : null,
    endAt: p.noEndDate || !p.endAt ? null : new Date(p.endAt),
    noEndDate: p.noEndDate,
    metaUse: p.seoExpose,
    ogSiteName: p.title?.trim() || null, // title 저장 칸(기존 매핑 유지)
    metaDescription: p.description?.trim() || null,
    searchTags: p.keywords.length ? p.keywords.join(',') : null,
    ogTitle: p.ogTitle?.trim() || null,
    ogDescription: p.ogDescription?.trim() || null,
    ogImage: p.ogImage || null,
  };
}

/** 컨테이너명 중복 — 페이지명·컨테이너명 전체 범위. 연결 페이지(짝 객체)는 자기 자신이라 제외. */
async function isDupName(name: string, exceptId?: string) {
  const n = name.trim();
  const hit = await prisma.container.findFirst({ where: { name: n, ...(exceptId ? { NOT: { id: exceptId } } : {}) }, select: { id: true } });
  return !!hit;
}

/** 등록(PG486) — 스테이징 '임시저장'으로 저장, 전시 여부는 등록 경로와 관계없이 N. 기본 템플릿 1개 자동 생성. */
export async function saveNewContainer(p: ContainerPayload): Promise<SaveResult> {
  if (!p.name.trim() || p.name.trim().length > 20) return { ok: false, error: 'invalid' };
  if (await isDupName(p.name)) return { ok: false, error: 'dup' };
  const c = await prisma.container.create({ data: { ...toData({ ...p, display: 'N' }), containerType: 'MAIN', approvalStatus: IS_STAGING ? 'DRAFT' : 'SAVED' } });
  const t = await prisma.template.create({
    data: { containerId: c.id, name: `${c.name} 기본`, conditionGroup: '비로그인', isDefault: true, status: 'DRAFT', version: 1 },
  });
  await prisma.container.update({ where: { id: c.id }, data: { defaultTemplateId: t.id } });
  revalidatePath('/admin/containers-test');
  return { ok: true, id: c.id };
}

/** 수정(PG490) — 기본정보·메타 태그 + 매핑 템플릿 삭제분 반영. 스테이징 '임시저장', 상용 '저장완료'. */
export async function saveContainerEdit(id: string, p: ContainerPayload, deleteTemplateIds: string[]): Promise<SaveResult> {
  const before = await prisma.container.findUnique({ where: { id } });
  if (!before) return { ok: false, error: 'notfound' };
  if (!p.name.trim() || p.name.trim().length > 20) return { ok: false, error: 'invalid' };
  if (await isDupName(p.name, id)) return { ok: false, error: 'dup' };
  const data = { ...toData(p), approvalStatus: IS_STAGING ? 'DRAFT' : 'SAVED' };
  await prisma.container.update({ where: { id }, data });
  // 삭제 — 승인 이력이 없고 기본 템플릿이 아닌 것만(화면에서도 막지만 한 번 더).
  for (const tid of deleteTemplateIds) {
    const t = await prisma.template.findUnique({ where: { id: tid }, select: { containerId: true, isDefault: true, lastApprovedVersion: true } });
    if (!t || t.containerId !== id || t.isDefault || t.lastApprovedVersion) continue;
    await prisma.templateCorner.deleteMany({ where: { templateId: tid } });
    await prisma.template.delete({ where: { id: tid } });
  }
  // 임시저장은 이력에 남기지 않는다(SB PG499). 상용 저장완료만 기록.
  if (!IS_STAGING) {
    await prisma.auditLog.create({ data: { actor: ACTOR, targetType: 'Container', targetId: id, beforeValue: JSON.stringify({ name: before.name }), afterValue: JSON.stringify(data), reason: '컨테이너 정보 수정', result: 'SAVED' } }).catch(() => {});
  }
  revalidatePath('/admin/containers-test');
  revalidatePath(`/admin/containers-test/c/${id}`);
  return { ok: true, id };
}

/** 매핑 템플릿 복사 — 코너 배치까지 복사해 같은 컨테이너에 새 템플릿(복사본). */
export async function copyTemplate(containerId: string, templateId: string) {
  const src = await prisma.template.findUnique({ where: { id: templateId }, include: { templateCorners: { orderBy: { order: 'asc' } } } });
  if (!src || src.containerId !== containerId) return;
  await prisma.template.create({
    data: {
      containerId, name: `${src.name} 복사본`, conditionGroup: src.conditionGroup, isDefault: false, memo: src.memo,
      displayOn: src.displayOn, startAtOnApproval: src.startAtOnApproval, startAt: src.startAt, endAt: src.endAt, status: 'DRAFT', version: 1,
      templateCorners: { create: src.templateCorners.map((tc) => ({ cornerId: tc.cornerId, order: tc.order, visible: tc.visible, zone: tc.zone, contentJson: tc.contentJson })) },
    },
  });
  revalidatePath(`/admin/containers-test/c/${containerId}`);
}

/** 템플릿 조회(PU06) [적용] — 원본과 분리된 복사본을 만들어 현재 컨테이너에 매핑. */
export async function importTemplateCopy(containerId: string, sourceTemplateId: string) {
  const src = await prisma.template.findUnique({ where: { id: sourceTemplateId }, include: { templateCorners: { orderBy: { order: 'asc' } } } });
  if (!src) return;
  await prisma.template.create({
    data: {
      containerId, name: src.name, conditionGroup: src.conditionGroup, isDefault: false, memo: src.memo,
      displayOn: src.displayOn, startAt: src.startAt, endAt: src.endAt, status: 'DRAFT', version: 1,
      templateCorners: { create: src.templateCorners.map((tc) => ({ cornerId: tc.cornerId, order: tc.order, visible: tc.visible, zone: tc.zone, contentJson: tc.contentJson })) },
    },
  });
  revalidatePath(`/admin/containers-test/c/${containerId}`);
}

/** 승인 요청(상용 · 저장완료/요청취소 → 승인대기) */
export async function requestApproval(id: string) {
  const c = await prisma.container.findUnique({ where: { id }, select: { approvalStatus: true } });
  if (!c || !(CONTAINER_APPROVAL_TRANSITIONS[c.approvalStatus] ?? []).includes('REVIEW')) return;
  await prisma.container.update({ where: { id }, data: { approvalStatus: 'REVIEW', approvalRequestedAt: new Date() } });
  await prisma.auditLog.create({ data: { actor: ACTOR, targetType: 'Container', targetId: id, reason: '승인 요청', result: 'REVIEW_REQUESTED' } }).catch(() => {});
  revalidatePath(`/admin/containers-test/c/${id}`);
}

/** 요청 취소(상용 · 승인대기 → 요청취소) */
export async function cancelApproval(id: string) {
  const c = await prisma.container.findUnique({ where: { id }, select: { approvalStatus: true } });
  if (!c || c.approvalStatus !== 'REVIEW') return;
  await prisma.container.update({ where: { id }, data: { approvalStatus: 'CANCELED' } });
  await prisma.auditLog.create({ data: { actor: ACTOR, targetType: 'Container', targetId: id, reason: '요청 취소', result: 'CANCELED' } }).catch(() => {});
  revalidatePath(`/admin/containers-test/c/${id}`);
}
