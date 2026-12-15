// 매핑 템플릿 [템플릿 추가] — 빈 템플릿을 만들고 빌더 등록(PG558)으로 이동한다(2026-12-15 Figma 컨테이너 SB 정렬).
//  수정 화면에서 이탈 확인을 거친 뒤 이 주소로 온다(변경 내용이 있으면 Dialog).
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function NewTemplatePage({ params }: { params: { containerId: string } }) {
  const c = await prisma.container.findUnique({ where: { id: params.containerId }, select: { id: true } });
  if (!c) notFound();
  const t = await prisma.template.create({ data: { containerId: c.id, name: '', conditionGroup: '로그인', isDefault: false, status: 'DRAFT', version: 1 } });
  redirect(`/admin/containers-test/t/${t.id}?new=1`);
}
