'use client';
// 배너 캠페인 상세(PG504) · 변경/승인 이력(PG463) — 2026-12-17 Figma SB 기준 재작성.
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { FlashToast } from '@/components/flash-toast';
import { Pager, TABLE_CLS, TBODY_TR_CLS, THEAD_TR_CLS } from '@/components/ops-ui';
import { bannerMedia, TOP_MEDIA_LABEL } from '@/lib/top-media';
import { BTN_OUT, BTN_PRI, CtDialog, CtPopup, EmptyRow } from '../containers-test/ct-ui';
import { approveBannerCampaign, cancelBannerApproval, rejectBannerCampaign, requestBannerApproval } from './actions';
import { BannerVisual, BTN_PILL, Cell, Chip, hasVisual, Line, Rows, Sect } from './ui';
import { approvalOf, EXPOSES, exposeOf, fmtDT, fmtPeriod, isDirect, landingLabel, landingText, moveLabel, parseChanges, sizeOf, typeLabel, type BannerRowData } from './banner-model';

export type Placement = { text: string; href: string };
export type BannerDetailData = {
  id: string; code: string; title: string; memo: string | null; exposeYn: boolean; publishStart: string | null; publishEnd: string | null;
  landingType: string | null; landingUrl: string | null; landingOff: boolean; pageType: string | null; statCode: string | null;
  approvalStatus: string; rows: BannerRowData[]; places: Placement[][];
  createdBy: string | null; createdAt: string; editor: string | null; editedAt: string;
};
export type HistoryRow = {
  id: string; status: string; approvalId: string | null; version: string; requester: string | null; requestedAt: string | null; requestReason: string | null;
  manager: string | null; processedAt: string | null; processReason: string | null; changeNote: string | null;
};
const dash = (v?: string | null) => v?.trim() || '-';

/** 변경 내용 — 항목 / 변경 전 / 변경 후 */
function ChangePopup({ note, onClose }: { note: string | null; onClose: () => void }) {
  const diffs = parseChanges(note);
  return (
    <CtPopup title="변경 내용" width={860} onClose={onClose} footer={<button type="button" className={BTN_PRI} onClick={onClose}>확인</button>}>
      <p className="mb-3 text-[14px] text-[var(--ink2)]">총 <b className="text-[var(--ac)]">{diffs.length}</b>건</p>
      <table className={cn(TABLE_CLS, 'table-fixed')}>
        <thead><tr className={THEAD_TR_CLS}><th className="w-[200px] text-left">항목</th><th className="text-left">변경 전</th><th className="text-left">변경 후</th></tr></thead>
        <tbody>{diffs.map((c) => <tr key={c.item} className={TBODY_TR_CLS}><td>{c.item}</td><td className="break-all text-[var(--ink3)]">{c.before}</td><td className="break-all font-semibold">{c.after}</td></tr>)}</tbody>
      </table>
    </CtPopup>
  );
}
/** 사유 입력 — 승인 요청 · 반려 공용. 승인 공통 팝업(BO-COMM-PU06·08) 연동 전까지의 자체 팝업. */
function ReasonPopup({ title, label, confirm, onClose, onDone }: { title: string; label: string; confirm: string; onClose: () => void; onDone: (v: string) => void }) {
  const [v, setV] = React.useState('');
  return (
    <CtPopup title={title} width={520} onClose={onClose} footer={<><button type="button" className={BTN_OUT} onClick={onClose}>취소</button><button type="button" className={BTN_PRI} disabled={!v.trim()} onClick={() => onDone(v)}>{confirm}</button></>}>
      <label className="text-[14px] font-medium text-[var(--ink2)]">{label}<span className="ml-0.5 text-[var(--bad)]">*</span>
        <textarea autoFocus rows={4} maxLength={200} value={v} onChange={(e) => setV(e.target.value)} placeholder={`${label}를 입력하세요`} className="mt-2 block w-full resize-none rounded-[6px] border border-[var(--line3)] px-[14px] py-2.5 text-[14px] font-normal text-[var(--ink)] outline-none placeholder:text-[var(--ink5)] focus:border-[var(--ink5)]" />
      </label>
    </CtPopup>
  );
}
const Meta = ({ items }: { items: [string, React.ReactNode][] }) => (
  <dl className="space-y-1.5">{items.map(([k, v]) => <div key={k} className="flex gap-4 text-[14px] leading-[20px]"><dt className="w-[96px] shrink-0 text-[var(--ink4)]">{k}</dt><dd className="font-medium text-[var(--ink)]">{v}</dd></div>)}</dl>
);

/** 승인 정보 요약 — 상태별 CASE */
function StatusBanner({ d, last, version, onReason, onApprove, onReject }: { d: BannerDetailData; last?: HistoryRow; version: string; onReason: (h: HistoryRow) => void; onApprove: () => void; onReject: () => void }) {
  const a = approvalOf(d.approvalStatus); const s = d.approvalStatus;
  const ex = exposeOf(d);
  const msg = { draft: '승인 요청 전입니다.', requested: '승인 담당자가 확인하고 있습니다.', approved: '', rejected: '승인이 반려되었습니다.', cancelled: '승인 요청을 취소했습니다.' }[a.v];
  const lastOut = s === 'draft' && last && (last.status === 'rejected' || last.status === 'cancelled') ? last : null; // 반려·취소 뒤 다시 저장한 작업본
  return (
    <div className="rounded-[12px] bg-[var(--th)] px-8 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1.5"><Chip label={a.label} tone={a.tone} />{ex && <Chip label={ex} tone={EXPOSES.find((e) => e.v === ex)!.tone} />}</span>
        {msg && <span className="text-[15px] text-[var(--ink2)]">{msg}</span>}
        {s === 'rejected' && last && <button type="button" className={cn(BTN_PILL, 'ml-auto')} onClick={() => onReason(last)}>반려사유 보기</button>}
        {lastOut && <button type="button" className={cn(BTN_PILL, 'ml-auto')} onClick={() => onReason(lastOut)}>{lastOut.status === 'rejected' ? '반려된' : '취소된'} 요청 내용 보기</button>}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-10 gap-y-3 border-t border-[var(--line2)] pt-4">
        {s !== 'draft' && last && <Meta items={[['승인 요청자', dash(last.requester)], ['요청 일시', fmtDT(last.requestedAt)]]} />}
        {s !== 'draft' && s !== 'requested' && last && <Meta items={[['승인 담당자', dash(last.manager)], ['처리 일시', fmtDT(last.processedAt)]]} />}
        {s === 'requested' && last && <Meta items={[['요청 번호', last.approvalId ? `REQ-${last.approvalId}` : '-'], ['요청 사유', dash(last.requestReason)]]} />}
        {s === 'approved' && <Meta items={[['버전', version]]} />}
        <Meta items={[['등록자', dash(d.createdBy)], ['등록 일시', fmtDT(d.createdAt)]]} />
        <Meta items={[['최종 수정자', dash(d.editor)], ['최종 수정 일시', fmtDT(d.editedAt)]]} />
      </div>
      {s === 'requested' && (
        // 승인함이 아직 없어 승인 이후 상태를 확인할 수 있게 둔 임시 버튼 — 승인 공통(BO-MNG-COMM-PG001) 연동 시 삭제.
        <div className="mt-4 flex items-center gap-2 border-t border-dashed border-[var(--line2)] pt-4 text-[13px] text-[var(--ink3)]">
          <span className="mr-1">시연용 승인 처리</span>
          <button type="button" className={BTN_PILL} onClick={onReject}>반려</button><button type="button" className={BTN_PILL} onClick={onApprove}>승인</button>
        </div>
      )}
    </div>
  );
}

function HistoryTable({ rows, onChangeView }: { rows: HistoryRow[]; onChangeView: (note: string) => void }) {
  const [page, setPage] = React.useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  return (
    <>
      <div className="overflow-x-auto border-t border-[var(--line2)]">
        <table className={cn(TABLE_CLS, 'min-w-[1040px]')}>
          <thead><tr className={THEAD_TR_CLS}>
            <th className="w-[56px] text-center">No.</th><th className="w-[90px] text-center">승인 상태</th><th className="w-[64px] text-left">버전</th><th className="text-left">승인 요청자</th><th className="text-center">요청 일시</th><th className="text-left">요청 사유</th>
            <th className="text-left">승인 담당자</th><th className="text-center">처리 일시</th><th className="text-left">처리 사유</th><th className="w-[100px] text-center">변경 내용</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 ? <EmptyRow colSpan={10}>등록된 내용이 없습니다.</EmptyRow> : rows.slice((page - 1) * 10, page * 10).map((h, i) => {
              const saved = h.status === 'draft'; const a = approvalOf(h.status);
              return (
                <tr key={h.id} className={TBODY_TR_CLS}>
                  <td className="text-center">{rows.length - ((page - 1) * 10 + i)}</td>
                  <td className="text-center"><Chip label={a.label} tone={a.tone} /></td>
                  <td>{h.version}</td>
                  <td className="whitespace-nowrap">{saved ? '-' : dash(h.requester)}</td>
                  <td className="whitespace-nowrap text-center">{saved ? '-' : fmtDT(h.requestedAt)}</td>
                  <td className="min-w-[110px] break-words">{saved ? '-' : dash(h.requestReason)}</td>
                  <td className="whitespace-nowrap">{saved ? '-' : dash(h.manager)}</td>
                  <td className="whitespace-nowrap text-center">{saved ? '-' : fmtDT(h.processedAt)}</td>
                  <td className="min-w-[100px] break-words">{h.status === 'rejected' ? dash(h.processReason) : '-'}</td>
                  <td className="text-center"><button type="button" className={BTN_PILL} disabled={!parseChanges(h.changeNote).length} onClick={() => onChangeView(h.changeNote!)}>변경 내용</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-6"><Pager always page={page} totalPages={pages} onChange={setPage} /></div>
    </>
  );
}

export function BannerDetail({ d, history }: { d: BannerDetailData; history: HistoryRow[] }) {
  const router = useRouter();
  const [tab, setTab] = React.useState<'detail' | 'history'>('detail');
  const [note, setNote] = React.useState<string | null>(null);
  const [image, setImage] = React.useState<BannerRowData | null>(null);
  const [reason, setReason] = React.useState<HistoryRow | null>(null);
  const [act, setAct] = React.useState<null | 'request' | 'cancel' | 'reject'>(null);
  const run = async (p: Promise<void>) => { setAct(null); await p; router.refresh(); };
  const s = d.approvalStatus;
  const last = history.find((h) => h.status !== 'draft');
  const version = history.find((h) => h.version !== '-')?.version ?? '-';
  const latest = history.find((h) => parseChanges(h.changeNote).length)?.changeNote ?? null;
  const none = d.landingType === 'none';
  const Tab = ({ id, children }: { id: typeof tab; children: React.ReactNode }) => (
    <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('-mb-px border-b-2 px-5 py-[15px] text-[16px] font-semibold leading-[24px]', tab === id ? 'border-[var(--ac)] text-[var(--ac)]' : 'border-transparent text-[var(--ink3)] hover:text-[var(--ink)]')}>{children}</button>
  );
  return (
    <div>
      <React.Suspense fallback={null}><FlashToast /></React.Suspense>
      <PageHeader trail={['전시관리', '배너 캠페인 관리', '배너 캠페인 상세']} title="배너 캠페인 상세" divider={false} />
      <div role="tablist" className="mb-8 flex gap-4 border-b border-[var(--line2)]"><Tab id="detail">상세 정보</Tab><Tab id="history">변경/승인 이력</Tab></div>

      {tab === 'history' ? <HistoryTable rows={history} onChangeView={setNote} /> : (<>
        <StatusBanner d={d} last={last} version={version} onReason={setReason} onApprove={() => void run(approveBannerCampaign(d.id))} onReject={() => setAct('reject')} />
        <div className="mt-10">
          <Sect title="기본 정보"><Rows>
            <Line><Cell label="배너 캠페인 ID">{d.code}</Cell></Line><Line><Cell label="배너 캠페인명">{d.title}</Cell></Line><Line><Cell label="비고">{dash(d.memo)}</Cell></Line>
          </Rows></Sect>
          <Sect title="전시 정보"><Rows><Line><Cell label="전시 여부" basis={400}>{d.exposeYn ? 'Y' : 'N'}</Cell><Cell label="전시 기간" basis={400}>{fmtPeriod(d.publishStart, d.publishEnd)}</Cell></Line></Rows></Sect>
          <Sect title="랜딩 정보"><Rows>
            <Line><Cell label="이동 경로" basis={400}>{landingLabel(d.landingType)}</Cell>
              <Cell label="경로 상세" basis={400}>{none ? '-' : <span className="break-all"><span className={d.landingOff ? 'text-[var(--ink5)]' : undefined}>{dash(landingText(d.landingUrl))}</span>{d.landingOff && <span className="ml-2 text-[12px] text-[var(--bad)]">접근 불가</span>}</span>}</Cell></Line>
            <Line><Cell label="이동 방식" basis={400}>{none ? '-' : moveLabel(d.pageType)}</Cell><Cell label="통계코드" basis={400}>{dash(d.statCode)}</Cell></Line>
          </Rows></Sect>
          <Sect title="유형 상세">
            <div className={cn('overflow-x-auto border-t border-[var(--line2)]', d.rows.length > 5 && 'max-h-[900px] overflow-y-auto')}>
              <table className={cn(TABLE_CLS, 'min-w-[1080px]')}>
                <thead className="sticky top-0 z-[1]"><tr className={THEAD_TR_CLS}>
                  <th className="w-[130px] text-left">배너 유형</th><th className="w-[180px] text-left">배너 규격</th><th className="w-[90px] text-center">사용 여부</th><th className="text-left">노출 위치</th><th className="w-[290px] text-center">미리보기</th><th className="w-[260px] text-left">대체 텍스트(alt)</th>
                </tr></thead>
                <tbody>
                  {d.rows.length === 0 ? <EmptyRow colSpan={6}>등록된 내용이 없습니다.</EmptyRow> : d.rows.map((r, i) => {
                    const m = bannerMedia(r);
                    return (
                      <tr key={i} className={cn(TBODY_TR_CLS, '[&>td]:!py-4 [&>td]:!align-top')}>
                        <td>{typeLabel(r.type)}{m && <p className="mt-1 text-[12px] text-[var(--ink4)]">{TOP_MEDIA_LABEL[m.mode!]}</p>}</td>
                        <td>{r.detail || '-'}</td><td className="text-center">{r.useYn === false ? 'N' : 'Y'}</td>
                        <td>{d.places[i]?.length ? d.places[i].map((p) => <p key={p.href + p.text} className="leading-[22px]"><Link href={p.href} className="text-[var(--ac)] underline underline-offset-2">{p.text}</Link></p>) : '-'}</td>
                        <td><div className="flex justify-center">{hasVisual(r) ? <button type="button" aria-label="이미지 미리보기" onClick={() => setImage(r)} className="text-left"><BannerVisual row={r} width={260} alt={r.altText} /></button> : '-'}</div></td>
                        <td className="break-words">{m?.mode === 'html' ? '-' : dash(r.altText)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Sect>
        </div>
        <div className="mt-10 flex justify-between">
          <div className="flex gap-2"><Link href="/admin/banner-campaigns?back=1" className={BTN_OUT}>목록</Link><button type="button" className={BTN_OUT} disabled={!latest} onClick={() => setNote(latest)}>변경 내용 보기</button></div>
          <div className="flex gap-2">
            {s !== 'requested' && <Link href={`/admin/banner-campaigns/${d.id}/edit`} className={s === 'draft' ? BTN_OUT : BTN_PRI}>수정</Link>}
            {s === 'draft' && <button type="button" className={BTN_PRI} onClick={() => setAct('request')}>승인요청</button>}
            {s === 'requested' && <button type="button" className={BTN_PRI} onClick={() => setAct('cancel')}>요청취소</button>}
          </div>
        </div>
      </>)}

      {note && <ChangePopup note={note} onClose={() => setNote(null)} />}
      {image && (() => {
        const sz = sizeOf(image.detail); const w = sz ? Math.min(624, Math.round((520 * sz.w) / sz.h)) : 624;
        return (
          <CtPopup title="이미지 미리보기" width={720} onClose={() => setImage(null)} footer={<button type="button" className={BTN_PRI} onClick={() => setImage(null)}>확인</button>}>
            <div className="grid place-items-center rounded-[12px] bg-[#f1f2ff] p-6">
              <BannerVisual row={isDirect(image.type) ? { ...image, titleSize: 'xl' } : image} width={w} alt={image.altText} />
            </div>
          </CtPopup>
        );
      })()}
      {reason && (
        <CtPopup title={reason.status === 'rejected' ? '승인 반려 사유' : '취소된 요청 내용'} width={520} onClose={() => setReason(null)} footer={<button type="button" className={BTN_PRI} onClick={() => setReason(null)}>확인</button>}>
          <Meta items={[['승인 요청자', dash(reason.requester)], ['요청 일시', fmtDT(reason.requestedAt)], ['요청 사유', dash(reason.requestReason)], ['승인 담당자', dash(reason.manager)], ['처리 일시', fmtDT(reason.processedAt)], ...(reason.status === 'rejected' ? [['반려 사유', dash(reason.processReason)] as [string, string]] : [])]} />
        </CtPopup>
      )}
      {act === 'request' && <ReasonPopup title="승인 요청" label="요청 사유" confirm="승인요청" onClose={() => setAct(null)} onDone={(v) => void run(requestBannerApproval(d.id, v))} />}
      {act === 'reject' && <ReasonPopup title="승인 반려" label="반려 사유" confirm="반려" onClose={() => setAct(null)} onDone={(v) => void run(rejectBannerCampaign(d.id, v))} />}
      {act === 'cancel' && <CtDialog message="승인 요청을 취소하시겠습니까?" cancelLabel="취소" onCancel={() => setAct(null)} onConfirm={() => void run(cancelBannerApproval(d.id))} />}
    </div>
  );
}
