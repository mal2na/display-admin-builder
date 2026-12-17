'use client';
// 배너 캠페인 관리 목록(PG501) — 2026-12-17 Figma SB 기준 재작성. 검색어 · 전시 상태 · 전시 기간 · 승인 상태(AND) + 목록 10건씩.
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FilterPanel, Pager, TABLE_CLS, TBODY_TR_CLS, THEAD_TR_CLS } from '@/components/ops-ui';
import { PageHeader } from '@/components/page-header';
import { BTN_PRI, DateRange, EmptyRow, INPUT_CLS, SELECT_CLS, overOneYear } from '../containers-test/ct-ui';
import { BannerVisual, Chip } from './ui';
import { APPROVALS, approvalOf, EXPOSES, exposeOf, fmtDT, fmtPeriod, type BannerRowData } from './banner-model';

export type BannerRow = {
  id: string; code: string; title: string; exposeYn: boolean; publishStart: string | null; publishEnd: string | null; approvalStatus: string;
  createdBy: string | null; createdAt: string; editor: string | null; editedAt: string; preview: BannerRowData | null;
};
const PER = 10;
const STORE = 'banner-campaign-list'; // 상세에서 [목록]으로 돌아올 때 쓰는 직전 조회 조건·페이지
type F = { field: 'code' | 'title' | 'editor'; q: string; expose: string[]; from: string; to: string; approval: string[] };
const ALL_EX = EXPOSES.map((e) => e.v as string);
const ALL_AP = APPROVALS.map((a) => a.v as string);

/** 체크박스 드롭다운 — '전체'는 모두 선택과 같고, 하나라도 풀면 해제된다. */
function MultiSelect({ label, options, value, onChange }: { label: string; options: { v: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [open]);
  const all = value.length === options.length;
  const text = all ? '전체' : value.length ? options.filter((o) => value.includes(o.v)).map((o) => o.label).join(', ') : '선택';
  const item = 'flex cursor-pointer items-center gap-2 whitespace-nowrap px-3 py-2 text-[14px] text-[var(--ink)] hover:bg-[var(--th)]';
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className={cn(SELECT_CLS, 'flex w-[160px] items-center justify-between gap-1')}>
        <span className="truncate">{text}</span><ChevronDown className="h-4 w-4 shrink-0 text-[var(--ink3)]" />
      </button>
      {open && (
        <div className="absolute left-0 top-[42px] z-20 min-w-full rounded-[8px] border border-[var(--line2)] bg-white py-1 shadow-[0_0_8px_-2px_#0000001f]">
          <label className={item}><input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={all} onChange={() => onChange(all ? [] : options.map((o) => o.v))} />전체</label>
          {options.map((o) => <label key={o.v} className={item}><input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={value.includes(o.v)} onChange={() => onChange(value.includes(o.v) ? value.filter((x) => x !== o.v) : [...value, o.v])} />{o.label}</label>)}
        </div>
      )}
    </div>
  );
}

export function BannerList({ rows, from, to, restore }: { rows: BannerRow[]; from: string; to: string; restore: boolean }) {
  const router = useRouter();
  const def: F = { field: 'code', q: '', expose: ALL_EX, from, to, approval: ALL_AP };
  const [f, setF] = React.useState<F>(def);
  const [applied, setApplied] = React.useState<F>(def);
  const [page, setPage] = React.useState(1);
  const [err, setErr] = React.useState('');
  const dateRef = React.useRef<{ focusEmpty: () => boolean }>(null);
  const topRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!restore) return;
    try { const s = JSON.parse(sessionStorage.getItem(STORE) ?? ''); setF(s.f); setApplied(s.f); setPage(s.page); } catch { /* 저장된 조건 없음 */ }
  }, [restore]);

  const reversed = !!f.from && !!f.to && f.to < f.from;
  const dateErr = reversed ? '기간 설정이 올바르지 않습니다. 종료일이 시작일보다 빠를 수 없습니다.' : err;
  const search = () => {
    if (dateRef.current?.focusEmpty() || reversed) return;
    if (overOneYear(f.from, f.to)) return setErr('조회 기간은 1년 이내로 설정하세요.');
    setErr(''); setApplied(f); setPage(1);
  };
  const found = React.useMemo(() => {
    const lo = new Date(`${applied.from}T00:00:00`).getTime(); const hi = new Date(`${applied.to}T23:59:59`).getTime();
    const q = applied.q.trim().toLowerCase();
    return rows.filter((r) => {
      if (applied.expose.length && applied.expose.length < ALL_EX.length && !applied.expose.includes(exposeOf(r) ?? '')) return false;
      if (applied.approval.length && applied.approval.length < ALL_AP.length && !applied.approval.includes(approvalOf(r.approvalStatus).v)) return false;
      if ((r.publishStart && new Date(r.publishStart).getTime() > hi) || (r.publishEnd && new Date(r.publishEnd).getTime() < lo)) return false;
      if (!q) return true;
      return applied.field === 'code' ? r.code.toLowerCase() === q : (applied.field === 'title' ? r.title : r.editor ?? '').toLowerCase().includes(q);
    });
  }, [rows, applied]);
  const pages = Math.max(1, Math.ceil(found.length / PER));
  const cur = Math.min(page, pages);
  const open = (id: string) => {
    try { sessionStorage.setItem(STORE, JSON.stringify({ f: applied, page: cur })); } catch { /* 저장 불가 — 기본 조건으로 돌아온다 */ }
    router.push(`/admin/banner-campaigns/${id}`);
  };

  return (
    <div className="px-12 py-9 pb-28">
      <PageHeader trail={['전시관리', '배너 캠페인 관리']} title="배너 캠페인 관리" />
      <div className="mt-8">
        <FilterPanel onReset={() => { setF(def); setErr(''); }} onSearch={search} rows={[[
          ['검색어', <React.Fragment key="q">
            <select aria-label="검색 항목" value={f.field} onChange={(e) => setF({ ...f, field: e.target.value as F['field'] })} className={cn(SELECT_CLS, 'w-[150px]')}><option value="code">배너 캠페인 ID</option><option value="title">배너 캠페인명</option><option value="editor">최종 수정자</option></select>
            <input aria-label="검색어" value={f.q} maxLength={50} onChange={(e) => setF({ ...f, q: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(); }} placeholder="검색 항목을 선택 후 입력하세요" className={cn(INPUT_CLS, 'w-[240px]')} />
          </React.Fragment>],
          ['전시 상태', <MultiSelect key="e" label="전시 상태" options={EXPOSES.map((e) => ({ v: e.v, label: e.v }))} value={f.expose} onChange={(expose) => setF({ ...f, expose })} />],
          ['전시 기간', <div key="d"><DateRange ref={dateRef} from={f.from} to={f.to} onChange={(a, b) => { setErr(''); setF({ ...f, from: a, to: f.to && a > f.to && a !== f.from ? '' : b }); }} />{dateErr && <p role="alert" className="mt-1.5 text-[12px] leading-[18px] text-[var(--bad)]">{dateErr}</p>}</div>],
          ['승인 상태', <MultiSelect key="a" label="승인 상태" options={APPROVALS.map((a) => ({ v: a.v, label: a.label }))} value={f.approval} onChange={(approval) => setF({ ...f, approval })} />],
        ]]} />
      </div>

      <div ref={topRef} className="mb-4 mt-8 flex scroll-mt-20 items-baseline gap-2">
        <h2 className="text-[20px] font-bold leading-[28px] tracking-[-0.6px] text-[var(--ink)]">조회 결과</h2>
        <span className="text-[14px] text-[var(--ink)]">총 <b className="font-medium tabular-nums text-[var(--ac)]">{found.length.toLocaleString()}</b>건</span>
      </div>
      <div className="overflow-x-auto border-t border-[var(--line2)]">
        <table className={cn(TABLE_CLS, 'min-w-[1480px]')}>
          <thead><tr className={THEAD_TR_CLS}>
            <th className="w-[56px] text-center">No.</th><th className="w-[130px] text-center">미리보기</th><th className="text-left">배너 캠페인 ID</th><th className="min-w-[180px] text-left">배너 캠페인명</th><th className="text-left">승인 상태</th><th className="text-left">전시 상태</th>
            <th className="text-center">전시 기간</th><th className="text-left">등록자</th><th className="text-left">등록 일시</th><th className="text-left">최종 수정자</th><th className="text-left">최종 수정 일시</th>
          </tr></thead>
          <tbody>
            {found.length === 0 ? <EmptyRow colSpan={11}>조회 결과가 없습니다.</EmptyRow> : found.slice((cur - 1) * PER, cur * PER).map((r, i) => {
              const a = approvalOf(r.approvalStatus); const ex = exposeOf(r);
              return (
                <tr key={r.id} tabIndex={0} onClick={() => open(r.id)} onKeyDown={(e) => { if (e.key === 'Enter') open(r.id); }} className={cn(TBODY_TR_CLS, 'cursor-pointer')}>
                  <td className="text-center tabular-nums">{found.length - ((cur - 1) * PER + i)}</td>
                  <td><div className="flex justify-center">{r.preview ? <Thumb row={r.preview} /> : '-'}</div></td>
                  <td className="whitespace-nowrap">{r.code}</td><td>{r.title}</td>
                  <td><Chip label={a.label} tone={a.tone} /></td><td>{ex ? <Chip label={ex} tone={EXPOSES.find((e) => e.v === ex)!.tone} /> : '-'}</td>
                  <td className="whitespace-nowrap text-center">{fmtPeriod(r.publishStart, r.publishEnd)}</td>
                  <td className="whitespace-nowrap">{r.createdBy ?? '-'}</td><td className="whitespace-nowrap">{fmtDT(r.createdAt)}</td><td className="whitespace-nowrap">{r.editor ?? '-'}</td><td className="whitespace-nowrap">{fmtDT(r.editedAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-6"><Pager always page={cur} totalPages={pages} onChange={(p) => { setPage(p); topRef.current?.scrollIntoView(); }} /></div>
      <div className="mt-6 flex justify-end"><Link href="/admin/banner-campaigns/new" className={BTN_PRI}>등록</Link></div>
    </div>
  );
}

/** 목록 썸네일 — 배너를 자연 크기로 그린 뒤 통째로 줄여 글자가 깨지지 않게 한다. 높이 56 안에 맞춘다. */
function Thumb({ row }: { row: BannerRowData }) {
  const m = row.detail.match(/(\d+)\s*[×xX*]\s*(\d+)/);
  const w = 330; const h = m ? (w * Number(m[2])) / Number(m[1]) : w * 0.48;
  const k = Math.min(100 / w, 56 / h);
  return <div className="pointer-events-none overflow-hidden" style={{ width: w * k, height: h * k }}><div style={{ width: w, height: h, transform: `scale(${k})`, transformOrigin: 'top left' }}><BannerVisual row={row} width={w} /></div></div>;
}
