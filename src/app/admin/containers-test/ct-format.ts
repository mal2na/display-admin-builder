// 컨테이너 화면 공통 표기(2026-12-15 Figma 컨테이너 SB 정렬) — 서버·클라이언트 공용 순수 함수.
import { CONTAINER_APPROVAL_STATUS_LABEL } from '@/lib/display-taxonomy';

/** 스테이징/상용 — 승인 단계·[등록]·승인 상태 조회 조건이 갈린다(SB 공통 정책). 기본 스테이징, NEXT_PUBLIC_CONTAINER_ENV=production 이면 상용. */
export const CONTAINER_ENV: 'staging' | 'production' = process.env.NEXT_PUBLIC_CONTAINER_ENV === 'production' ? 'production' : 'staging';
export const IS_STAGING = CONTAINER_ENV === 'staging';

const pad = (n: number) => String(n).padStart(2, '0');
/** YYYY.MM.DD HH:mm (값 없으면 '-') */
export function fmtDT(d: Date | string | null | undefined): string {
  if (!d) return '-';
  const x = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(x.getTime())) return '-';
  return `${x.getFullYear()}.${pad(x.getMonth() + 1)}.${pad(x.getDate())} ${pad(x.getHours())}:${pad(x.getMinutes())}`;
}
/** YYYY.MM.DD */
export function fmtD(d: Date | string | null | undefined): string {
  return fmtDT(d).slice(0, 10);
}
/** 전시 기간 — 'YYYY.MM.DD HH:mm ~ YYYY.MM.DD HH:mm', 종료일이 없으면 '~ 종료일 없음'. 둘 다 없으면 '-'. */
export function fmtPeriod(start: Date | string | null | undefined, end: Date | string | null | undefined, noEnd?: boolean): string {
  if (!start && !end && !noEnd) return '-';
  return `${fmtDT(start)} ~ ${noEnd || !end ? '종료일 없음' : fmtDT(end)}`;
}
/** 화면 표기 ID — 컨테이너 CT_xxxxxx · 연결 페이지 MO_xxxxxx · 템플릿 TMP-xxxxxx (내부 키는 cuid) */
export const ctCode = (id: string) => `CT_${id.slice(-6).toUpperCase()}`;
export const pageCode = (id: string) => `MO_${id.slice(-6).toUpperCase()}`;
export const tplCode = (id: string) => `TMP-${id.slice(-6).toUpperCase()}`;

export const approvalLabel = (key: string | null | undefined) => CONTAINER_APPROVAL_STATUS_LABEL[key ?? 'DRAFT'] ?? '임시저장';

/** 템플릿 전시 상태 — 전시중 / 전시 예정 / 전시 중지 / 전시 종료 (해당 없으면 '-'). 10단계 status 기준. */
export function tplDisplayState(t: { status: string; displayOn?: boolean; startAt?: Date | string | null; endAt?: Date | string | null }): string {
  if (t.displayOn === false) return '-';
  const now = Date.now();
  if (t.status === 'PUBLISHED') return '전시중';
  if (t.status === 'SUSPENDED') return '전시 중지';
  if (t.status === 'ENDED') return '전시 종료';
  if (t.status === 'SCHEDULED' || t.status === 'APPROVED') {
    const s = t.startAt ? new Date(t.startAt).getTime() : 0;
    return s > now ? '전시 예정' : '전시중';
  }
  return '-';
}
/** 'N' 배지 — 컨테이너 생성 후 30일까지 */
export const isNewContainer = (createdAt: Date | string) => Date.now() - new Date(createdAt).getTime() < 30 * 86400000;
