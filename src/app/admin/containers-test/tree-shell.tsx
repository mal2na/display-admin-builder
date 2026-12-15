// 전시화면 관리 — 컨테이너 화면 공통 틀(2026-12-15 Figma 컨테이너 SB 정렬).
//  흰 페이지 패널 안에 브레드크럼 · 페이지 제목 · 구분선, 그 아래 [좌: 컨테이너 목록 카드 | 우: 콘텐츠].
//  목록·상세·등록·수정·조건그룹 비교가 모두 같은 틀을 쓴다. 빌더(t/[id])는 전체 화면이라 쓰지 않는다.
import { ChevronRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ContainerListCard } from './container-list-card';
import { GuardLink } from './ct-ui';
import { IS_STAGING } from './ct-format';

export type Crumb = { label: string; href?: string };

export async function ContainersTestShell({ trail, title, newDisabled, children }: { trail: Crumb[]; title: string; newDisabled?: boolean; children: React.ReactNode }) {
  const containers = await prisma.container.findMany({
    // 쇼핑·마이는 숨김(2026-11-25 사용자 요청: 메인홈·혜택만). 새로 등록한 컨테이너는 노출. 데이터는 보존 — 되돌리려면 필터만 조정.
    where: { NOT: [{ containerType: 'PROMOTION' }, { name: { contains: '쇼핑' } }, { name: { contains: '마이' } }] },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, name: true, status: true, approvalStatus: true, startAt: true, endAt: true, noEndDate: true, createdAt: true,
      parent: { select: { name: true } },
      templates: {
        where: { archivedAt: null },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        select: { id: true, name: true, status: true, displayOn: true, startAt: true, endAt: true },
      },
    },
  });
  // 목록 노출(SB PG489): 상용은 전시 Y·승인완료만 + 최초 등록(승인 이력 없음)은 최하단. 스테이징은 승인 단계가 없어 전체.
  const shown = IS_STAGING ? containers : [
    ...containers.filter((c) => c.status === 'active' && c.approvalStatus === 'APPROVED'),
    ...containers.filter((c) => c.approvalStatus !== 'APPROVED'),
  ];
  const iso = (d: Date | null) => (d ? d.toISOString() : null);
  const list = shown.map((c) => ({
    id: c.id, name: c.name, createdAt: c.createdAt.toISOString(),
    templates: c.templates.map((t) => ({ ...t, startAt: iso(t.startAt), endAt: iso(t.endAt) })),
  }));
  const allRows = containers.map((c) => ({
    id: c.id, name: c.name, parentName: c.parent?.name ?? null, status: c.status, approvalStatus: c.approvalStatus,
    startAt: iso(c.startAt), endAt: iso(c.endAt), noEndDate: c.noEndDate, createdAt: c.createdAt.toISOString(),
  }));

  return (
    <div className="h-full overflow-y-auto bg-[#ebeef6] pb-3 pr-3">
      <div className="min-h-full rounded-[16px] bg-white px-10 pb-16 pt-8">
        <nav className="flex flex-wrap items-center gap-1 text-[14px] leading-[20px] text-[var(--ink3)]">
          {trail.map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
              {i === trail.length - 1 ? <span className="text-[var(--ink)]">{c.label}</span>
                : c.href ? <GuardLink href={c.href} className="hover:underline">{c.label}</GuardLink> : <span>{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 className="mt-2 text-[24px] font-bold leading-[32px] tracking-[-0.6px] text-[var(--ink)]">{title}</h1>
        <div className="mt-6 border-t border-[var(--line)]" />
        <div className="mt-8 flex items-start gap-6">
          <aside className="sticky top-0 w-[320px] shrink-0">
            <ContainerListCard containers={list} allRows={allRows} newDisabled={newDisabled} />
          </aside>
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

export const TRAIL_BASE: Crumb[] = [{ label: '홈' }, { label: '전시 관리' }, { label: '전시화면 관리', href: '/admin/containers-test' }];
