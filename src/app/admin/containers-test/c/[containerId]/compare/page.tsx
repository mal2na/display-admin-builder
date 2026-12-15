// 템플릿 조건그룹 비교 — BO-AIM-DSP-PG583 (2026-12-15 Figma 컨테이너 SB 정렬). 컨테이너 상세 [조건 템플릿 비교]에서 진입.
import { notFound } from 'next/navigation';
import { loadProcessData } from '../../../process-data';
import { ContainersTestShell, TRAIL_BASE } from '../../../tree-shell';
import { CompareView } from './compare-view';

export const dynamic = 'force-dynamic';

export default async function ComparePage({ params }: { params: { containerId: string } }) {
  const data = await loadProcessData(params.containerId);
  if (!data) notFound();
  return (
    <ContainersTestShell
      trail={[...TRAIL_BASE, { label: '컨테이너 상세', href: `/admin/containers-test/c/${data.containerId}` }, { label: '템플릿 조건그룹 비교' }]}
      title="컨테이너 상세">
      <CompareView containerId={data.containerId} containerName={data.containerName} templates={data.templates} />
    </ContainersTestShell>
  );
}
