'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

// 컨테이너 상세 — 상세 정보 / 변경·승인 이력 탭 전환(패널은 서버에서 렌더해 넘겨받음).
export function DetailTabs({ detail, history }: { detail: React.ReactNode; history: React.ReactNode }) {
  const [tab, setTab] = useState<'detail' | 'history'>('detail');
  const Tab = ({ id, children }: { id: 'detail' | 'history'; children: React.ReactNode }) => (
    <button type="button" onClick={() => setTab(id)}
      className={cn('-mb-px border-b-2 px-4 py-2.5 text-[15px] font-bold',
        tab === id ? 'border-[var(--ac)] text-[var(--ac)]' : 'border-transparent text-[var(--ink4)] hover:text-[var(--ink2)]')}>
      {children}
    </button>
  );
  return (
    <>
      <div className="mt-4 flex gap-1 border-b border-[var(--line2)]">
        <Tab id="detail">상세 정보</Tab>
        <Tab id="history">변경/승인 이력</Tab>
      </div>
      <div className="mt-6">{tab === 'detail' ? detail : history}</div>
    </>
  );
}
