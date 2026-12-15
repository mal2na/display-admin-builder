'use client';
// 컨테이너 상세 — 상세 정보 / 변경·승인 이력 탭(PG488·PG499) + 이력 표 + 하단 액션(2026-12-15 Figma 정렬).
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Pager, StatusPill, TABLE_CLS, THEAD_TR_CLS, TBODY_TR_CLS } from '@/components/ops-ui';
import { cn } from '@/lib/utils';
import { BTN_OUT, BTN_PILL, BTN_PRI, CtDialog, EmptyRow, useCtToast } from '../../ct-ui';
import { cancelApproval, requestApproval } from '../../container-sb-actions';

export function DetailTabs({ detail, history, historyNew }: { detail: React.ReactNode; history: React.ReactNode; historyNew?: boolean }) {
  const [tab, setTab] = React.useState<'detail' | 'history'>('detail');
  const Tab = ({ id, children }: { id: 'detail' | 'history'; children: React.ReactNode }) => (
    <button type="button" onClick={() => setTab(id)}
      className={cn('relative -mb-px inline-flex items-center gap-1.5 border-b-2 px-5 pb-[15px] pt-[15px] text-[16px] font-semibold leading-[24px]',
        tab === id ? 'border-[var(--ac)] text-[var(--ac)]' : 'border-transparent text-[var(--ink3)] hover:text-[var(--ink)]')}>
      {children}
    </button>
  );
  return (
    <>
      <div className="flex gap-4 border-b border-[var(--line2)]">
        <Tab id="detail">상세 정보</Tab>
        <Tab id="history">변경/승인 이력{historyNew && <span title="새 이력" className="grid h-[16px] w-[16px] place-items-center rounded-full bg-[#ed3b3e] text-[10px] font-bold leading-none text-white">N</span>}</Tab>
      </div>
      <div className="mt-6">{tab === 'detail' ? detail : history}</div>
    </>
  );
}

export type HistoryRow = {
  no: number; status: string; version: string; reqNo: string; requester: string; reqAt: string; reqReason: string;
  approver: string; doneAt: string; doneReason: string;
};

/** 변경/승인 이력(PG499) — 회차 최신순 · 10개씩. 임시저장은 기록하지 않는다. 셀은 두 줄 후 말줄임. */
export function HistoryTable({ rows }: { rows: HistoryRow[] }) {
  const [page, setPage] = React.useState(1);
  const { show, node } = useCtToast();
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const view = rows.slice((page - 1) * 10, page * 10);
  const clamp = 'line-clamp-2 break-all';
  const pending = (what: string) => show(`${what}은(는) 공통 팝업 확정 후 연결됩니다.`);
  return (
    <div>
      {node}
      <div className="mb-3 flex items-baseline gap-1">
        <h3 className="text-[20px] font-bold leading-[28px] text-[var(--ink)]">변경/승인 이력</h3>
        <span className="text-[14px] text-[var(--ink3)]">총 <b className="font-semibold text-[var(--ac)]">{rows.length.toLocaleString()}</b>건</span>
      </div>
      <div className="overflow-x-auto">
        <table className={cn(TABLE_CLS, 'min-w-[1280px]')}>
          <thead><tr className={THEAD_TR_CLS}>
            {['No.', '상태', '버전', '승인 요청 번호', '승인 요청자', '요청 일시', '요청 사유', '승인 담당자', '처리 일시', '처리 사유', '변경 내용 보기', '미리보기', '상세 내용'].map((h) => <th key={h} className="text-center">{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <EmptyRow colSpan={13}>등록된 내용이 없습니다.</EmptyRow> : view.map((r) => (
              <tr key={r.no} className={TBODY_TR_CLS}>
                <td className="text-center">{r.no}</td>
                <td className="text-center"><StatusPill label={r.status} /></td>
                <td className="text-center">{r.version}</td>
                <td className="text-center">{r.reqNo === '-' ? '-' : <button type="button" onClick={() => pending('승인 요청 상세')} className="text-[var(--ac)] underline">{r.reqNo}</button>}</td>
                <td className="text-center">{r.requester}</td>
                <td className="whitespace-nowrap text-center">{r.reqAt}</td>
                <td className="max-w-[160px]"><span className={clamp}>{r.reqReason}</span></td>
                <td className="text-center">{r.approver}</td>
                <td className="whitespace-nowrap text-center">{r.doneAt}</td>
                <td className="max-w-[160px]"><span className={clamp}>{r.doneReason}</span></td>
                <td className="text-center"><button type="button" className={BTN_PILL} onClick={() => pending('변경 내용 보기')}>변경 내용 보기</button></td>
                <td className="text-center"><button type="button" className={BTN_PILL} onClick={() => pending('미리보기')}>미리보기</button></td>
                <td className="text-center"><button type="button" className={BTN_PILL} onClick={() => pending('상세 내용')}>상세 내용</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-center"><Pager page={page} totalPages={pages} onChange={setPage} /></div>
    </div>
  );
}

/** 상세 하단 액션 — [변경 내용 보기](작업본 있을 때) · [승인 요청]/[요청 취소](상용) · [수정](승인대기 제외) */
export function DetailActions({ id, approval, hasWorking, production }: { id: string; approval: string; hasWorking: boolean; production: boolean }) {
  const router = useRouter();
  const { show, node } = useCtToast();
  const [ask, setAsk] = React.useState<null | 'request' | 'cancel'>(null);
  const canRequest = production && (approval === 'SAVED' || approval === 'CANCELED');
  const canCancel = production && approval === 'REVIEW';
  return (
    <div className="flex items-center justify-between pt-2">
      {node}
      <div>{hasWorking && <button type="button" className={BTN_OUT} onClick={() => show('변경 상세 내용 팝업(BO-COMM-PU02)은 공통 팝업 확정 후 연결됩니다.')}>변경 내용 보기</button>}</div>
      <div className="flex gap-2">
        {canCancel && <button type="button" className={BTN_OUT} onClick={() => setAsk('cancel')}>요청 취소</button>}
        {canRequest && <button type="button" className={BTN_OUT} onClick={() => setAsk('request')}>승인 요청</button>}
        {approval !== 'REVIEW' && <Link href={`/admin/containers-test/c/${id}/edit`} className={BTN_PRI}>수정</Link>}
      </div>
      {ask && (
        <CtDialog message={ask === 'request' ? '승인을 요청하시겠습니까?' : '승인 요청을 취소하시겠습니까?'} cancelLabel="취소" confirmLabel="확인"
          onCancel={() => setAsk(null)}
          onConfirm={async () => { const a = ask; setAsk(null); await (a === 'request' ? requestApproval(id) : cancelApproval(id)); router.refresh(); }} />
      )}
    </div>
  );
}
