'use client';
// 컨테이너 화면 공통 UI(2026-12-15 Figma 컨테이너 SB 정렬) — Dialog/Alert · 이탈 가드 · 버튼 규격.
//  치수는 BO 공통 토큰(CLAUDE.md 4.1): 다이얼로그 r16·p24·제목 20/700·버튼 gap 8, 버튼 default h38·r6.
import * as React from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export const BTN_OUT = 'inline-flex h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] border border-[var(--line3)] bg-white px-4 text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--th)] disabled:cursor-not-allowed disabled:text-[var(--ink5)] disabled:hover:bg-white';
export const BTN_PRI = 'inline-flex h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] bg-[var(--ac)] px-4 text-[14px] font-semibold text-white hover:bg-[var(--ac-h)] disabled:cursor-not-allowed disabled:bg-[#d0d2ff]';
export const BTN_SM_OUT = 'inline-flex h-[32px] shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] border border-[var(--line3)] bg-white px-3 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--th)] disabled:cursor-not-allowed disabled:text-[var(--ink5)] disabled:hover:bg-white';
export const BTN_SM_PRI = 'inline-flex h-[32px] shrink-0 items-center justify-center whitespace-nowrap rounded-[6px] bg-[var(--ac)] px-3 text-[13px] font-semibold text-white hover:bg-[var(--ac-h)] disabled:cursor-not-allowed disabled:bg-[#d0d2ff]';
/** 표 안의 알약 버튼(빌더에서 보기 · 복사 · 삭제) */
export const BTN_PILL = 'inline-flex h-[30px] shrink-0 items-center whitespace-nowrap rounded-full border border-[var(--line3)] bg-white px-3 text-[12px] font-semibold text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:text-[var(--ink5)] disabled:hover:border-[var(--line2)]';

/** 확인 Dialog · Alert — 바깥 딤 클릭으로 닫지 않는다(SB 팝업 공통). ESC = 취소. cancelLabel 없으면 Alert(버튼 1개). */
export function CtDialog({ message, confirmLabel = '확인', cancelLabel, danger, onConfirm, onCancel }: {
  message: React.ReactNode; confirmLabel?: string; cancelLabel?: string; danger?: boolean; onConfirm: () => void; onCancel?: () => void;
}) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') (onCancel ?? onConfirm)(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onCancel, onConfirm]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4">
      <div role="alertdialog" className="w-full max-w-[400px] rounded-[16px] bg-white p-6 shadow-[var(--dlg-shadow)]">
        <p className="whitespace-pre-line text-[16px] font-semibold leading-[24px] text-[var(--ink)]">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          {cancelLabel && <button type="button" className={BTN_OUT} onClick={onCancel}>{cancelLabel}</button>}
          <button type="button" autoFocus onClick={onConfirm}
            className={cn(BTN_PRI, danger && 'bg-[#ed3b3e] hover:bg-[#d92f32]')}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* ── 이탈 가드 — 등록·수정 화면에 입력한 내용이 있으면 다른 화면으로 갈 때 '입력한 내용을 삭제하시겠습니까?' ──
   좌측 컨테이너 목록·브레드크럼·[취소]가 같은 가드를 쓴다. 브라우저 닫기/새로고침은 beforeunload(브라우저 기본 확인창). */
let dirtyNow = false;
let askLeave: ((href: string) => void) | null = null;
export function setLeaveDirty(v: boolean) { dirtyNow = v; }

/** 등록·수정 화면에 한 번 둔다 — 가드 Dialog를 띄우고, beforeunload를 건다. */
export function LeaveGuardHost() {
  const router = useRouter();
  const [pending, setPending] = React.useState<string | null>(null);
  React.useEffect(() => {
    askLeave = (href) => setPending(href);
    const bu = (e: BeforeUnloadEvent) => { if (dirtyNow) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', bu);
    return () => { askLeave = null; dirtyNow = false; window.removeEventListener('beforeunload', bu); };
  }, []);
  if (!pending) return null;
  return (
    <CtDialog message="입력한 내용을 삭제하시겠습니까?" cancelLabel="취소" confirmLabel="삭제"
      onCancel={() => setPending(null)}
      onConfirm={() => { const h = pending; setPending(null); dirtyNow = false; router.push(h); }} />
  );
}

/** 가드를 거쳐 이동 — 입력한 내용이 있으면 Dialog, 없으면 바로 이동. */
export function useGuardedPush() {
  const router = useRouter();
  return React.useCallback((href: string) => {
    if (dirtyNow && askLeave) askLeave(href);
    else router.push(href);
  }, [router]);
}

/** 가드가 걸린 링크(브레드크럼 등) */
export function GuardLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const push = useGuardedPush();
  return <a href={href} className={className} onClick={(e) => { e.preventDefault(); push(href); }}>{children}</a>;
}

/** 화면 하단 토스트(한 번) */
export function useCtToast() {
  const [msg, setMsg] = React.useState<string | null>(null);
  const show = React.useCallback((m: string) => { setMsg(m); window.setTimeout(() => setMsg(null), 2400); }, []);
  const node = msg ? (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[130] -translate-x-1/2">
      <div className="rounded-[10px] bg-[var(--toast-bg)] px-5 py-4 text-[14px] text-[#fcfcfd] shadow-[var(--dlg-shadow)]">{msg}</div>
    </div>
  ) : null;
  return { show, node };
}

/** 조회 팝업 틀(720 Popup) — 제목 + X · 본문 · 하단 [취소][적용]. X·ESC = 취소, 바깥 딤 클릭으로는 닫지 않는다. */
export function CtPopup({ title, width = 1040, onClose, footer, children }: { title: string; width?: number; onClose: () => void; footer: React.ReactNode; children: React.ReactNode }) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 p-6">
      <div className="flex max-h-[90vh] w-full flex-col rounded-[16px] bg-white shadow-[var(--dlg-shadow)]" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between px-6 pb-4 pt-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-[var(--ink)]">{title}</h3>
          <button type="button" onClick={onClose} aria-label="닫기" className="grid h-8 w-8 place-items-center rounded-[6px] text-[22px] leading-none text-[var(--ink3)] hover:bg-[var(--th)]">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6">{children}</div>
        <div className="flex justify-end gap-2 px-6 pb-6 pt-5">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}

/** 조회 결과 비어 있을 때 · 조회 전 안내 */
export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return <tr><td colSpan={colSpan} className="py-14 text-center text-[14px] text-[var(--ink4)]">{children}</td></tr>;
}

/** 날짜 범위(YYYY.MM.DD) — 시작/종료 input[type=date] 2개. 비어 있으면 조회 시 시작일 우선 포커스(호출부). */
export const DateRange = React.forwardRef<{ focusEmpty: () => boolean }, { from: string; to: string; onChange: (from: string, to: string) => void }>(
  function DateRange({ from, to, onChange }, ref) {
    const a = React.useRef<HTMLInputElement>(null);
    const b = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => ({
      focusEmpty: () => { if (!from) { a.current?.focus(); return true; } if (!to) { b.current?.focus(); return true; } return false; },
    }), [from, to]);
    const cls = 'h-[38px] w-[150px] rounded-[6px] border border-[var(--line3)] bg-white px-3 text-[14px] text-[var(--ink)] outline-none focus:border-[var(--ink5)] focus:ring-2 focus:ring-[var(--line2)]';
    return (
      <div className="flex items-center gap-1">
        <input ref={a} type="date" value={from} onChange={(e) => onChange(e.target.value, to)} className={cls} aria-label="시작일" />
        <span className="px-0.5 text-[var(--ink3)]">-</span>
        <input ref={b} type="date" value={to} onChange={(e) => onChange(from, e.target.value)} className={cls} aria-label="종료일" />
      </div>
    );
  },
);

/** 오늘 기준 최근 1개월 [from, to] (YYYY-MM-DD) */
export function lastMonth(): [string, string] {
  const to = new Date();
  const from = new Date(); from.setMonth(from.getMonth() - 1);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return [iso(from), iso(to)];
}
/** 조회 기간이 1년을 넘는지 */
export const overOneYear = (from: string, to: string) => new Date(`${to}T23:59:59`).getTime() - new Date(`${from}T00:00:00`).getTime() > 366 * 86400000;

export const INPUT_CLS = 'h-[38px] rounded-[6px] border border-[var(--line3)] bg-white px-[14px] text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink5)] focus:border-[var(--ink5)] focus:ring-2 focus:ring-[var(--line2)] disabled:bg-[var(--surface-sunken,#e8ecef)] disabled:text-[var(--ink4)]';
export const SELECT_CLS = 'h-[38px] rounded-[6px] border border-[var(--line3)] bg-white px-3 text-[14px] text-[var(--ink)] outline-none focus:border-[var(--ink5)]';

/** 라디오 그룹 */
export function Radios<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-4">
      {options.map((o) => (
        <label key={o.v} className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[14px] text-[var(--ink)]">
          <input type="radio" name={name} checked={value === o.v} onChange={() => onChange(o.v)} className="h-4 w-4 accent-[var(--ac)]" />
          <span className={cn(value === o.v && 'font-semibold')}>{o.label}</span>
        </label>
      ))}
    </div>
  );
}
