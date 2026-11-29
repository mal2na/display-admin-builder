// 전시화면 관리 (테스트) — 진입 화면. 실제 전시화면 관리처럼 좌측 트리 + 우측 안내.
//  트리에서 컨테이너를 고르면 상세, 템플릿을 고르면 디바이스-좌측 빌더로 들어간다(2026-10-20).
import { Box } from 'lucide-react';
import { ContainersTestShell } from './tree-shell';

export const dynamic = 'force-dynamic';

export default function ContainersTestIndexPage() {
  return (
    <ContainersTestShell>
      <div className="flex h-full items-center justify-center p-10">
        <div className="text-center text-[var(--ink3)]">
          <Box className="mx-auto mb-3 h-10 w-10 opacity-40" />
          <p className="text-sm">왼쪽에서 컨테이너(화면)를 선택하세요.</p>
          <p className="mt-1 text-[13px] text-[var(--ink4)]">템플릿·분기·기본 템플릿은 컨테이너 상세에서 관리하고, 거기서 빌더로 들어갑니다.</p>
        </div>
      </div>
    </ContainersTestShell>
  );
}
