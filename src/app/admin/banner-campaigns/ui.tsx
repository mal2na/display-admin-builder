'use client';
// 배너 캠페인 관리 화면 공용 UI — 시안의 섹션 제목(20/700) · 라벨/값 행 · 상태 칩 · 미리보기(2026-12-17).
import * as React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CHIP_BASE } from '@/lib/display-taxonomy';
import { TONES, type Tone } from '@/components/ops-ui';
import { topMediaNode } from '@/components/preview/top-media';
import { bannerMedia } from '@/lib/top-media';
import { ComposedBanner } from './composed-banner';
import { isDirect, sizeOf, type BannerRowData } from './banner-model';

export const BTN_PILL = 'inline-flex h-[32px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border border-[var(--line3)] bg-white px-3 text-[13px] font-medium text-[var(--ink2)] hover:border-[var(--ac)] hover:text-[var(--ac)] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:text-[var(--ink5)] disabled:hover:border-[var(--line2)]';
export const GRAY_CHIP = 'inline-flex min-h-[24px] items-center gap-1.5 rounded-[4px] bg-[var(--surface-hover,#f1f3f5)] px-2 py-0.5 text-[13px] text-[var(--ink)]';

/** 상태 칩 — 화면마다 톤이 달라 라벨 자동 판정 대신 톤을 직접 받는다(전시중=emphasis 포함). */
export const Chip = ({ label, tone }: { label: string; tone: string }) => <span className={cn(CHIP_BASE, TONES[tone as Tone] ?? TONES.neutral)}>{label}</span>;

export function Sect({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h2 className="mb-4 text-[20px] font-bold leading-[28px] tracking-[-0.6px] text-[var(--ink)]">{title}</h2>
      {children}
    </section>
  );
}
/** 행 묶음 — 위 가로선은 여기, 아래 가로선은 각 칸이 그린다(칸이 줄바꿈돼도 선이 맞는다). */
export const Rows = ({ children }: { children: React.ReactNode }) => <div className="border-t border-[var(--line2)]">{children}</div>;
export const Line = ({ children }: { children: React.ReactNode }) => <div className="flex flex-wrap">{children}</div>;

/** 라벨(150px) + 값. err 가 있으면 값 아래 인라인 에러. */
export function Cell({ label, req, err, grow = 1, basis = 0, narrow, children }: { label: string; narrow?: boolean; req?: boolean; err?: string | null; grow?: number; basis?: number; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-stretch border-b border-[var(--line2)]" style={{ flexGrow: grow, flexShrink: 1, flexBasis: basis }} data-error={err ? '' : undefined}>
      <div className={cn(narrow ? 'w-[98px]' : 'w-[130px]', 'flex shrink-0 items-center bg-[var(--th)] px-3 py-3 text-[14px] font-medium text-[var(--ink2)]')}>
        <span>{label}{req && <span className="ml-0.5 text-[var(--bad)]">*</span>}</span>
      </div>
      <div className="flex min-h-[56px] min-w-0 flex-1 flex-col justify-center px-3 py-[9px] text-[14px] text-[var(--ink)]">
        {children}
        {err && <p role="alert" className="mt-1.5 text-[12px] leading-[18px] text-[var(--bad)]">{err}</p>}
      </div>
    </div>
  );
}

export function Radio({ checked, disabled, onChange, children }: { checked: boolean; disabled?: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className={cn('flex items-center gap-1.5 whitespace-nowrap text-[14px]', disabled ? 'cursor-not-allowed text-[var(--ink5)]' : 'cursor-pointer', !disabled && (checked ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink3)]'))}>
      <input type="radio" checked={checked} disabled={disabled} onChange={onChange} className="h-4 w-4 accent-[var(--ac)]" />{children}
    </label>
  );
}
export function Check({ checked, disabled, onChange, children }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <label className={cn('flex items-center gap-1.5 whitespace-nowrap text-[14px]', disabled ? 'cursor-not-allowed text-[var(--ink5)]' : 'cursor-pointer text-[var(--ink3)]')}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--ac)]" />{children}
    </label>
  );
}

/** 등록된 소재가 하나라도 있는지 — 없으면 목록·상세에서 '-' */
export const hasVisual = (r?: BannerRowData | null) => !!r && (!!bannerMedia(r) || (isDirect(r.type) ? !!(r.title || r.rightImageUrl) : !!r.imageUrl));
/** 배너 소재 그대로 그리기 — 상세 표 · 이미지 미리보기 팝업 공용 */
export function BannerVisual({ row, width, alt }: { row: BannerRowData; width: number; alt?: string }) {
  const sz = sizeOf(row.detail) ?? { w: 672, h: 324 };
  const height = Math.round((width * sz.h) / sz.w);
  const media = bannerMedia(row);
  if (media) return <div className="overflow-hidden rounded-[6px] border border-[var(--line3)] bg-white" style={{ width, height }}>{topMediaNode(media, 'h-full', 'p-4')}</div>;
  if (isDirect(row.type)) return <div className="overflow-hidden rounded-[6px] outline outline-1 outline-[var(--line3)]" style={{ width, height }}><ComposedBanner f={row} width={width} height={height} /></div>;
  return (
    <div className="grid place-items-center overflow-hidden rounded-[6px] border border-[var(--line3)]" style={{ width, height, backgroundColor: row.bgColor || '#ffffff' }}>
      {row.imageUrl
        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={row.imageUrl} alt={alt ?? ''} className="h-full w-full object-contain" />
        : <ImageIcon className="h-6 w-6 text-[var(--ink5)]" />}
    </div>
  );
}
