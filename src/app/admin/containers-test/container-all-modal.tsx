'use client';
// 컨테이너 전체 목록 (팝업) — BO-AIM-DSP-PG489-PU01 (2026-12-15 Figma 컨테이너 SB 정렬).
//  조회 조건 Default: 전시 여부 전체 · 승인 상태 전체 · 전시기간 최근 1개월 · 검색어 기준 컨테이너명. 처음엔 자동 조회하지 않고 빈 목록.
//  [조회]/Enter로 1페이지 조회 · 10개씩 · 등록 일시 내림차순 · 선택 Radio 1건(페이지 이동해도 유지) · [적용] → 상세 이동.
import * as React from 'react';
import { ChevronDown, X } from 'lucide-react';
import { FilterPanel, Pager, StatusPill, TABLE_CLS, THEAD_TR_CLS, TBODY_TR_CLS } from '@/components/ops-ui';
import { CONTAINER_APPROVAL_STATUSES } from '@/lib/display-taxonomy';
import { cn } from '@/lib/utils';
import { BTN_OUT, BTN_PRI, CtPopup, DateRange, EmptyRow, INPUT_CLS, Radios, SELECT_CLS, lastMonth, overOneYear } from './ct-ui';
import { IS_STAGING, approvalLabel, ctCode, fmtPeriod } from './ct-format';

export type ContainerAllRow = {
  id: string; name: string; parentName: string | null; status: string; approvalStatus: string;
  startAt: string | null; endAt: string | null; noEndDate: boolean; createdAt: string;
};
type Field = 'name' | 'id' | 'path';
const PAGE = 10;

/** 승인 상태 복수 선택 — 전체 ↔ 개별은 서로 배타(전체를 고르면 개별 해제, 개별을 고르면 전체 해제, 다 비우면 전체). */
function ApprovalMulti({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const all = value.length === 0;
  const toggle = (k: string) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  const chip = (label: string, onX: () => void) => (
    <span key={label} className="inline-flex h-[24px] shrink-0 items-center gap-1 rounded-[4px] bg-[var(--th)] px-2 text-[12px] font-medium text-[var(--ink2)]">
      {label}<button type="button" onClick={(e) => { e.stopPropagation(); onX(); }} aria-label={`${label} 해제`}><X className="h-3 w-3" /></button>
    </span>
  );
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex h-[38px] w-[420px] items-center gap-1 overflow-hidden rounded-[6px] border border-[var(--line3)] bg-white px-2 text-left">
        <span className="flex min-w-0 flex-1 gap-1 overflow-hidden">
          {all ? chip('전체', () => {}) : value.map((k) => chip(approvalLabel(k), () => toggle(k)))}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink3)]" />
      </button>
      {open && (
        <div className="absolute left-0 top-[42px] z-10 w-[220px] rounded-[8px] border border-[var(--line2)] bg-white py-1 shadow-[0_0_8px_-2px_#0000001f]">
          {[{ key: '', label: '전체' }, ...CONTAINER_APPROVAL_STATUSES].map((s) => (
            <label key={s.key || 'all'} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-[14px] text-[var(--ink)] hover:bg-[var(--th)]">
              <input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={s.key ? value.includes(s.key) : all}
                onChange={() => (s.key ? toggle(s.key) : onChange([]))} />{s.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContainerAllModal({ rows, onClose, onApply }: { rows: ContainerAllRow[]; onClose: () => void; onApply: (id: string) => void }) {
  const [d0, d1] = lastMonth();
  const init = { expose: 'all' as 'all' | 'Y' | 'N', approvals: [] as string[], from: d0, to: d1, field: 'name' as Field, q: '' };
  const [f, setF] = React.useState(init);
  const [result, setResult] = React.useState<ContainerAllRow[] | null>(null); // null = 조회 전
  const [page, setPage] = React.useState(1);
  const [sel, setSel] = React.useState<string | null>(null);
  const [err, setErr] = React.useState('');
  const dateRef = React.useRef<{ focusEmpty: () => boolean }>(null);

  const search = () => {
    setErr('');
    if (dateRef.current?.focusEmpty()) return;
    if (overOneYear(f.from, f.to)) { setErr('최대 조회 기간은 1년입니다.'); return; }
    const q = f.q.trim().slice(0, 50);
    const lo = new Date(`${f.from}T00:00:00`).getTime();
    const hi = new Date(`${f.to}T23:59:59`).getTime();
    const out = rows.filter((r) => {
      if (f.expose === 'Y' && r.status !== 'active') return false;
      if (f.expose === 'N' && r.status === 'active') return false;
      if (!IS_STAGING && f.approvals.length && !f.approvals.includes(r.approvalStatus)) return false;
      // 전시기간 — 컨테이너 전시 기간(시작 없으면 등록 일시부터)이 조회 기간과 겹치면 포함
      const s = new Date(r.startAt ?? r.createdAt).getTime();
      const e = r.noEndDate || !r.endAt ? Infinity : new Date(r.endAt).getTime();
      if (e < lo || s > hi) return false;
      if (q) {
        if (f.field === 'id') return ctCode(r.id) === q.toUpperCase(); // 컨테이너 ID 완전 일치
        const hay = f.field === 'path' ? r.parentName ?? '' : r.name; // 부분 일치
        if (!hay.toLowerCase().includes(q.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setResult(out);
    setPage(1);
  };
  const pages = Math.max(1, Math.ceil((result?.length ?? 0) / PAGE));
  const view = (result ?? []).slice((page - 1) * PAGE, page * PAGE);

  const filterRows: [React.ReactNode, React.ReactNode, boolean?][][] = [
    [
      ['전시 여부', <Radios key="e" name="ct-all-expose" value={f.expose} onChange={(v) => setF({ ...f, expose: v })} options={[{ v: 'all', label: '전체' }, { v: 'Y', label: 'Y' }, { v: 'N', label: 'N' }]} />],
      // 스테이징은 승인 단계가 없어(전부 임시저장) 승인 상태 조건을 노출하지 않는다.
      ...(IS_STAGING ? [] : [['승인 상태', <ApprovalMulti key="a" value={f.approvals} onChange={(v) => setF({ ...f, approvals: v })} />] as [React.ReactNode, React.ReactNode]]),
    ],
    [['전시기간', <div key="d" className="flex items-center gap-2"><DateRange ref={dateRef} from={f.from} to={f.to} onChange={(a, b) => setF({ ...f, from: a, to: b })} />{err && <span className="text-[12px] text-[var(--bad)]">{err}</span>}</div>]],
    [['검색어', (
      <div key="q" className="flex w-full items-center gap-2">
        <select value={f.field} onChange={(e) => setF({ ...f, field: e.target.value as Field })} className={cn(SELECT_CLS, 'w-[150px]')}>
          <option value="name">컨테이너명</option><option value="id">컨테이너 ID</option><option value="path">연결된 페이지 경로</option>
        </select>
        <input value={f.q} maxLength={50} onChange={(e) => setF({ ...f, q: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') search(); }}
          placeholder="검색어를 입력하세요" className={cn(INPUT_CLS, 'min-w-0 flex-1')} />
      </div>
    ), true]],
  ];

  return (
    <CtPopup title="컨테이너 전체 목록" onClose={onClose}
      footer={<><button type="button" className={BTN_OUT} onClick={onClose}>취소</button><button type="button" className={BTN_PRI} disabled={!sel} onClick={() => sel && onApply(sel)}>적용</button></>}>
      <FilterPanel rows={filterRows as never} onReset={() => { setF(init); setErr(''); }} onSearch={search} />
      <div className="mb-3 mt-8 flex items-baseline gap-1">
        <h4 className="text-[20px] font-bold leading-[28px] text-[var(--ink)]">조회 결과</h4>
        <span className="text-[14px] text-[var(--ink3)]">총 <b className="font-semibold text-[var(--ac)]">{(result?.length ?? 0).toLocaleString()}</b>건</span>
      </div>
      <table className={TABLE_CLS}>
        <thead><tr className={THEAD_TR_CLS}>
          <th className="w-[56px] text-center">선택</th><th className="text-left">컨테이너 ID</th><th className="text-left">컨테이너명</th>
          <th className="text-left">연결된 페이지 경로</th><th className="text-center">승인 상태</th><th className="text-center">전시 여부</th><th className="text-center">전시 기간</th>
        </tr></thead>
        <tbody>
          {result === null ? <EmptyRow colSpan={7}>조회 조건을 설정하고 조회하세요.</EmptyRow>
            : result.length === 0 ? <EmptyRow colSpan={7}>조회 결과가 없습니다.</EmptyRow>
            : view.map((r) => (
              <tr key={r.id} className={cn(TBODY_TR_CLS, 'cursor-pointer')} onClick={() => setSel(r.id)}>
                <td className="text-center"><input type="radio" name="ct-all-sel" checked={sel === r.id} onChange={() => setSel(r.id)} className="h-4 w-4 accent-[var(--ac)]" /></td>
                <td>{ctCode(r.id)}</td>
                <td className="font-medium">{r.name}</td>
                <td>{r.parentName ?? '-'}</td>
                <td className="text-center"><StatusPill label={approvalLabel(r.approvalStatus)} /></td>
                <td className="text-center">{r.status === 'active' ? 'Y' : 'N'}</td>
                <td className="whitespace-nowrap text-center">{fmtPeriod(r.startAt ?? r.createdAt, r.endAt, r.noEndDate)}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <div className="mt-4 flex justify-center"><Pager page={page} totalPages={pages} onChange={setPage} /></div>
    </CtPopup>
  );
}
