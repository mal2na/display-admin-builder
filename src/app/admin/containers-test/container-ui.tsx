'use client';

import { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

// 컨테이너 등록·상세 공통 — 접힘 가능한 섹션 카드(제목 + 쉐브론).
export function CollapseCard({ title, right, children, defaultOpen = true }: { title: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-[12px] border border-[var(--line2)] bg-white">
      <div className="flex items-center justify-between gap-3 px-6 py-4">
        <h2 className="text-[16px] font-bold text-[var(--ink)]">{title}</h2>
        <div className="flex items-center gap-2">
          {right}
          <button type="button" onClick={() => setOpen((o) => !o)} aria-label={open ? '접기' : '펼치기'}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--ink3)] hover:bg-[var(--th)]">
            <ChevronUp className={cn('h-4 w-4 transition-transform', !open && 'rotate-180')} />
          </button>
        </div>
      </div>
      {open && <div className="px-6 pb-6">{children}</div>}
    </section>
  );
}
