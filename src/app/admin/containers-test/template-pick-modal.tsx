'use client';
// 템플릿 조회 (팝업) — BO-AIM-DSP-PG490-PU06 (2026-12-15 Figma 컨테이너 SB 정렬).
//  조회 조건 Default: 로그인 구분 전체 · 전시 여부 전체 · 전시기간 최근 1개월 · 전시 상태 전체 · 검색어 기준 템플릿명. 처음엔 빈 목록.
//  승인완료 템플릿만 결과에 노출 · 10개씩 · 등록 일시 내림차순 · 선택 1건 → [적용] = 원본과 분리된 복사본을 현재 컨테이너에 매핑.
import * as React from 'react';
import { FilterPanel, Pager, StatusPill, TABLE_CLS, THEAD_TR_CLS, TBODY_TR_CLS } from '@/components/ops-ui';
import { cn } from '@/lib/utils';
import { BTN_OUT, BTN_PRI, CtPopup, DateRange, EmptyRow, INPUT_CLS, Radios, SELECT_CLS, lastMonth, overOneYear } from './ct-ui';
import { fmtPeriod, tplCode, tplDisplayState } from './ct-format';
import { importTemplateCopy } from './container-sb-actions';

export type PickTemplateRow = {
  id: string; name: string; containerName: string; conditionGroup: string; status: string; displayOn: boolean;
  approved: boolean; startAt: string | null; endAt: string | null; createdAt: string;
};
const PAGE = 10;
const STATES = ['전시중', '전시 예정', '전시 중지', '전시 종료'] as const;

export function TemplatePickModal({ containerId, rows, onClose, onDone }: { containerId: string; rows: PickTemplateRow[]; onClose: () => void; onDone: () => void }) {
  const [d0, d1] = lastMonth();
  const init = { login: 'all' as 'all' | '로그인' | '비로그인', expose: 'all' as 'all' | 'Y' | 'N', from: d0, to: d1, state: 'all' as string, field: 'name' as 'name' | 'container', q: '' };
  const [f, setF] = React.useState(init);
  const [result, setResult] = React.useState<PickTemplateRow[] | null>(null);
  const [page, setPage] = React.useState(1);
  const [sel, setSel] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const dateRef = React.useRef<{ focusEmpty: () => boolean }>(null);

  const search = () => {
    setErr('');
    if (dateRef.current?.focusEmpty()) return;
    if (overOneYear(f.from, f.to)) { setErr('최대 조회 기간은 1년입니다.'); return; }
    const q = f.q.trim().slice(0, 50).toLowerCase();
    const lo = new Date(`${f.from}T00:00:00`).getTime();
    const hi = new Date(`${f.to}T23:59:59`).getTime();
    setResult(rows.filter((r) => {
      if (!r.approved) return false; // 미승인 템플릿은 노출하지 않는다
      if (f.login !== 'all' && r.conditionGroup !== f.login) return false;
      if (f.expose === 'Y' && !r.displayOn) return false;
      if (f.expose === 'N' && r.displayOn) return false;
      if (f.state !== 'all' && tplDisplayState(r) !== f.state) return false;
      const s = new Date(r.startAt ?? r.createdAt).getTime();
      const e = r.endAt ? new Date(r.endAt).getTime() : Infinity;
      if (e < lo || s > hi) return false;
      if (q && !(f.field === 'container' ? r.containerName : r.name).toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    setPage(1);
  };
  const pages = Math.max(1, Math.ceil((result?.length ?? 0) / PAGE));
  const view = (result ?? []).slice((page - 1) * PAGE, page * PAGE);

  const filterRows = [
    [
      ['로그인 구분', <Radios key="l" name="tp-login" value={f.login} onChange={(x) => setF({ ...f, login: x })} options={[{ v: 'all', label: '전체' }, { v: '로그인', label: '로그인' }, { v: '비로그인', label: '비로그인' }]} />],
      ['전시 여부', <Radios key="e" name="tp-expose" value={f.expose} onChange={(x) => setF({ ...f, expose: x })} options={[{ v: 'all', label: '전체' }, { v: 'Y', label: 'Y' }, { v: 'N', label: 'N' }]} />],
    ],
    [['전시기간', <div key="d" className="flex items-center gap-2"><DateRange ref={dateRef} from={f.from} to={f.to} onChange={(a, b) => setF({ ...f, from: a, to: b })} />{err && <span className="text-[12px] text-[var(--bad)]">{err}</span>}</div>]],
    [['전시 상태', <Radios key="s" name="tp-state" value={f.state} onChange={(x) => setF({ ...f, state: x })} options={[{ v: 'all', label: '전체' }, ...STATES.map((s) => ({ v: s, label: s }))]} />]],
    [['검색어', (
      <div key="q" className="flex w-full items-center gap-2">
        <select value={f.field} onChange={(e) => setF({ ...f, field: e.target.value as 'name' | 'container' })} className={cn(SELECT_CLS, 'w-[130px]')}>
          <option value="name">템플릿명</option><option value="container">컨테이너명</option>
        </select>
        <input value={f.q} maxLength={50} onChange={(e) => setF({ ...f, q: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') search(); }}
          placeholder="검색어를 입력하세요" className={cn(INPUT_CLS, 'min-w-0 flex-1')} />
      </div>
    ), true]],
  ];

  const apply = async () => {
    if (!sel) return;
    setBusy(true);
    await importTemplateCopy(containerId, sel);
    setBusy(false);
    onDone();
  };

  return (
    <CtPopup title="템플릿 조회" onClose={onClose}
      footer={<><button type="button" className={BTN_OUT} onClick={onClose}>취소</button><button type="button" className={BTN_PRI} disabled={!sel || busy} onClick={apply}>적용</button></>}>
      <FilterPanel rows={filterRows as never} onReset={() => { setF(init); setErr(''); }} onSearch={search} />
      <div className="mb-3 mt-8 flex items-baseline gap-1">
        <h4 className="text-[20px] font-bold leading-[28px] text-[var(--ink)]">조회결과</h4>
        <span className="text-[14px] text-[var(--ink3)]">총 <b className="font-semibold text-[var(--ac)]">{(result?.length ?? 0).toLocaleString()}</b>건</span>
      </div>
      <table className={TABLE_CLS}>
        <thead><tr className={THEAD_TR_CLS}>
          <th className="w-[56px] text-center">선택</th><th className="text-left">템플릿 ID</th><th className="text-left">컨테이너</th><th className="text-left">템플릿명</th>
          <th className="text-center">로그인 구분</th><th className="text-center">전시 상태</th><th className="text-center">전시 여부</th><th className="text-center">전시 기간</th>
        </tr></thead>
        <tbody>
          {result === null ? <EmptyRow colSpan={8}>조회 조건을 설정하고 조회하세요.</EmptyRow>
            : result.length === 0 ? <EmptyRow colSpan={8}>조회 결과가 없습니다.</EmptyRow>
            : view.map((r) => {
              const st = tplDisplayState(r);
              return (
                <tr key={r.id} className={cn(TBODY_TR_CLS, 'cursor-pointer')} onClick={() => setSel(r.id)}>
                  <td className="text-center"><input type="radio" name="tp-sel" checked={sel === r.id} onChange={() => setSel(r.id)} className="h-4 w-4 accent-[var(--ac)]" /></td>
                  <td>{tplCode(r.id)}</td>
                  <td>{r.containerName}</td>
                  <td className="font-medium">{r.name}</td>
                  <td className="text-center">{r.conditionGroup}</td>
                  <td className="text-center">{st === '-' ? '-' : <StatusPill label={st} tone={st === '전시중' ? 'success' : st === '전시 예정' ? 'info' : 'neutral'} />}</td>
                  <td className="text-center">{r.displayOn ? 'Y' : 'N'}</td>
                  <td className="whitespace-nowrap text-center">{r.startAt || r.endAt ? fmtPeriod(r.startAt, r.endAt, !r.endAt) : '상시'}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
      <div className="mt-4 flex justify-center"><Pager page={page} totalPages={pages} onChange={setPage} /></div>
    </CtPopup>
  );
}
