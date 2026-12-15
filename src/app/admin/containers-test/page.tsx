// 전시화면 관리 — 컨테이너 목록(BO-AIM-DSP-PG489). 진입 시 컨테이너 미선택, 우측 컨텐츠 정보 영역에 안내 문구(2026-12-15 Figma 정렬).
import { ContainersTestShell, TRAIL_BASE } from './tree-shell';

export const dynamic = 'force-dynamic';

export default function ContainersTestIndexPage() {
  return (
    <ContainersTestShell trail={TRAIL_BASE} title="전시화면 관리">
      <div className="flex min-h-[calc(100vh-196px)] items-center justify-center rounded-[12px] border border-[var(--line2)] bg-white p-10">
        <ul className="list-disc space-y-1 pl-5 text-[14px] leading-[20px] text-[var(--ink2)]">
          <li>컨테이너를 선택하시면 컨테이너 상세정보를 확인하실 수 있습니다.</li>
          <li>템플릿을 선택하시면 빌더로 이동하실 수 있습니다.</li>
        </ul>
      </div>
    </ContainersTestShell>
  );
}
