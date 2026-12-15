// 컨테이너 수정 — BO-AIM-DSP-PG490 (2026-12-15 Figma 컨테이너 SB 정렬). 컨테이너 ID는 바꿀 수 없고, 나머지는 등록과 같은 규칙.
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { ContainersTestShell, TRAIL_BASE } from '../../../tree-shell';
import { ContainerForm } from '../../../container-form';
import { ctCode } from '../../../ct-format';

export const dynamic = 'force-dynamic';

const APPROVED = ['APPROVED', 'SCHEDULED', 'PUBLISHED', 'SUSPENDED', 'ENDED'];
const local = (d: Date | null) => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : null);
const iso = (d: Date | null) => (d ? d.toISOString() : null);

export default async function ContainerEditPage({ params }: { params: { containerId: string } }) {
  const c = await prisma.container.findUnique({
    where: { id: params.containerId },
    include: { templates: { where: { archivedAt: null }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }], include: { _count: { select: { templateCorners: true } } } } },
  });
  if (!c) notFound();
  // 템플릿 조회(PU06) 후보 — 다른 컨테이너 포함 전체(승인완료 여부는 팝업에서 거른다)
  const all = await prisma.template.findMany({ where: { archivedAt: null }, include: { container: { select: { name: true } } }, orderBy: { createdAt: 'desc' } });

  return (
    <ContainersTestShell trail={[...TRAIL_BASE, { label: '컨테이너 수정' }]} title="컨테이너 수정">
      <ContainerForm mode="edit" containerId={c.id}
        init={{
          code: ctCode(c.id), name: c.name, display: c.status === 'active' ? 'Y' : 'N',
          startAt: local(c.startAt), endAt: c.noEndDate ? null : local(c.endAt), noEndDate: c.noEndDate,
          startLocked: !!c.startAt && c.startAt.getTime() < Date.now(), // 이미 지난 시작 일시는 수정할 수 없다
          seoExpose: c.metaUse, title: c.ogSiteName, description: c.metaDescription,
          keywords: (c.searchTags ?? '').split(/[,\s]+/).map((x) => x.replace(/^#/, '').trim()).filter(Boolean),
          ogTitle: c.ogTitle, ogDescription: c.ogDescription, ogImage: c.ogImage,
        }}
        templates={c.templates.map((t) => ({
          id: t.id, name: t.name, conditionGroup: t.conditionGroup, isDefault: t.isDefault, corners: t._count.templateCorners,
          startAt: iso(t.startAt), endAt: iso(t.endAt), status: t.status, displayOn: t.displayOn, approvedOnce: t.lastApprovedVersion != null,
        }))}
        pickRows={all.map((t) => ({
          id: t.id, name: t.name, containerName: t.container.name, conditionGroup: t.conditionGroup, status: t.status, displayOn: t.displayOn,
          approved: APPROVED.includes(t.status) || t.lastApprovedVersion != null, startAt: iso(t.startAt), endAt: iso(t.endAt), createdAt: t.createdAt.toISOString(),
        }))}
      />
    </ContainersTestShell>
  );
}
