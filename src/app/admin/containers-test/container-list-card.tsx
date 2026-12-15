'use client';
// 컨테이너 목록(BO-AIM-DSP-PG489 좌측) — 2026-12-15 Figma 컨테이너 SB 정렬.
//  헤더: 컨테이너 목록 · 총 N건 · [전체 목록] · [등록](스테이징만, 등록 화면에서는 비활성)
//  행: 1Depth 컨테이너명 · 템플릿 N건 / 전시중 N건 · 신규 'N' 배지(생성 30일). 컨테이너명 클릭 → 상세 + 아래에 매핑 템플릿 펼침.
//  템플릿 행: 템플릿명 · 빌더 바로가기 아이콘 · 전시 상태 → 클릭 시 빌더. 진입 시 컨테이너 미선택.
import * as React from 'react';
import { usePathname } from 'next/navigation';
import { SquareArrowOutUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BTN_SM_OUT, BTN_SM_PRI, useGuardedPush } from './ct-ui';
import { ContainerAllModal, type ContainerAllRow } from './container-all-modal';
import { IS_STAGING, isNewContainer, tplDisplayState } from './ct-format';

export type ListTemplate = { id: string; name: string; status: string; displayOn: boolean; startAt: string | null; endAt: string | null };
export type ListContainer = { id: string; name: string; createdAt: string; templates: ListTemplate[] };

export function ContainerListCard({ containers, allRows, newDisabled }: { containers: ListContainer[]; allRows: ContainerAllRow[]; newDisabled?: boolean }) {
  const pathname = usePathname();
  const push = useGuardedPush();
  // 선택 컨테이너 = 주소의 /c/{id}, 또는 지금 연 템플릿의 컨테이너
  const activeId = React.useMemo(() => {
    const m = pathname.match(/\/containers-test\/c\/([^/]+)/);
    if (m) return m[1];
    const t = pathname.match(/\/containers-test\/t\/([^/]+)/);
    return t ? containers.find((c) => c.templates.some((x) => x.id === t[1]))?.id ?? null : null;
  }, [pathname, containers]);
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? id === activeId;
  const [allOpen, setAllOpen] = React.useState(false);

  return (
    <div className="flex h-[calc(100vh-196px)] min-h-[480px] flex-col rounded-[12px] border border-[var(--line2)] bg-white">
      <div className="flex items-center gap-2 px-5 pb-3 pt-5">
        <h2 className="whitespace-nowrap text-[16px] font-bold leading-[24px] text-[var(--ink)]">컨테이너 목록</h2>
        <span className="whitespace-nowrap text-[13px] text-[var(--ink3)]">총 <b className="font-bold text-[var(--ac)]">{containers.length}</b>건</span>
        <div className="ml-auto flex gap-2">
          <button type="button" className={BTN_SM_OUT} onClick={() => setAllOpen(true)}>전체 목록</button>
          {IS_STAGING && <button type="button" className={BTN_SM_PRI} disabled={newDisabled} onClick={() => push('/admin/containers-test/new')}>등록</button>}
        </div>
      </div>
      {allOpen && <ContainerAllModal rows={allRows} onClose={() => setAllOpen(false)} onApply={(id) => { setAllOpen(false); push(`/admin/containers-test/c/${id}`); }} />}

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        {containers.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-[var(--ink4)]">등록된 컨테이너가 없습니다.</p>
        ) : (
          <ul className="border-t border-[var(--line)]">
            {containers.map((c) => {
              const on = c.id === activeId;
              const opened = isOpen(c.id);
              const live = c.templates.filter((t) => tplDisplayState(t) === '전시중').length;
              return (
                <li key={c.id} className="border-b border-[var(--line)]">
                  <div className={cn('flex items-center gap-1.5 rounded-[6px] px-2 py-3', on && 'bg-[var(--ac2)]')}>
                    <button type="button" aria-label={opened ? '접기' : '펼치기'} onClick={() => setOpen((p) => ({ ...p, [c.id]: !opened }))}
                      className="grid h-5 w-5 shrink-0 place-items-center text-[10px] text-[var(--ink3)] hover:text-[var(--ink)]">{opened ? '▼' : '▶'}</button>
                    <button type="button" onClick={() => { setOpen((p) => ({ ...p, [c.id]: true })); push(`/admin/containers-test/c/${c.id}`); }}
                      className={cn('min-w-0 truncate text-left text-[15px] font-bold leading-[22px] hover:underline', on ? 'text-[var(--ac)]' : 'text-[var(--ink)]')}>{c.name}</button>
                    <span className="shrink-0 whitespace-nowrap text-[12px] text-[var(--ink2)]">
                      템플릿 <b className="font-semibold text-[var(--ac)]">{c.templates.length}</b>건 / 전시중 <b className="font-semibold text-[var(--ac)]">{live}</b>건
                    </span>
                    {isNewContainer(c.createdAt) && <span title="신규 생성 컨테이너(30일)" className="grid h-[16px] w-[16px] shrink-0 place-items-center rounded-full bg-[#ed3b3e] text-[10px] font-bold leading-none text-white">N</span>}
                  </div>
                  {opened && c.templates.length > 0 && (
                    <ul className="mb-2 overflow-hidden rounded-[6px]">
                      {c.templates.map((t) => {
                        const st = tplDisplayState(t);
                        const cur = pathname.startsWith(`/admin/containers-test/t/${t.id}`);
                        return (
                          <li key={t.id} className="border-b border-[var(--line)] last:border-0">
                            <button type="button" onClick={() => push(`/admin/containers-test/t/${t.id}`)} title="빌더로 이동"
                              className={cn('flex w-full items-center gap-1.5 px-4 py-2.5 text-left text-[13px] hover:bg-[var(--surface-hover,#f1f3f5)]', cur ? 'font-semibold text-[var(--ac)]' : 'text-[var(--ink2)]')}>
                              <span className="min-w-0 truncate">{t.name || '(템플릿명 미입력)'}</span>
                              <SquareArrowOutUpRight aria-label="빌더 바로가기" className="h-3.5 w-3.5 shrink-0 text-[var(--ink4)]" />
                              {st !== '-' && (
                                <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--ink2)]">
                                  <span aria-hidden className={cn('h-[6px] w-[6px] rounded-full', st === '전시중' ? 'bg-[#00a058]' : 'bg-[var(--ink5)]')} />{st}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
