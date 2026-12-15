// 컨테이너 등록 — BO-AIM-DSP-PG486 (2026-12-15 Figma 컨테이너 SB 정렬). 스테이징 전용 · 등록 화면에서는 목록의 [등록] 비활성.
import { ContainersTestShell, TRAIL_BASE } from '../tree-shell';
import { ContainerForm } from '../container-form';

export const dynamic = 'force-dynamic';

export default function NewContainerPage() {
  return (
    <ContainersTestShell trail={[...TRAIL_BASE, { label: '컨테이너 등록' }]} title="컨테이너 등록" newDisabled>
      <ContainerForm mode="new" init={{
        code: null, name: '', display: 'N', startAt: null, endAt: null, noEndDate: false,
        seoExpose: true, title: null, description: null, keywords: [], ogTitle: null, ogDescription: null, ogImage: null,
      }} />
    </ContainersTestShell>
  );
}
