import { prisma } from '@/lib/prisma';
import type { PickItem } from './banner-model';

// 랜딩 '프로모션 조회' — 프로모션 관리(EventProgram, programKind='이벤트'). 종료·미사용은 보여주되 선택할 수 없다(off).
export async function getPromotionOptions(): Promise<PickItem[]> {
  const rows = await prisma.eventProgram.findMany({
    where: { programKind: '이벤트' },
    select: { id: true, name: true, programType: true, status: true, displayEndAt: true, displayNoEndDate: true },
    orderBy: { name: 'asc' },
  });
  const now = Date.now();
  return rows.map((r) => ({
    id: `EVN${r.id.slice(-6).toUpperCase()}`, name: r.name, kind: r.programType,
    off: r.status !== 'active' ? '미사용' : !r.displayNoEndDate && r.displayEndAt && r.displayEndAt.getTime() < now ? '종료' : undefined,
  }));
}
