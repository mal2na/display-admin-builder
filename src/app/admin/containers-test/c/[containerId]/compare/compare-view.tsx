'use client';
// 템플릿 조건그룹 비교 — BO-AIM-DSP-PG583 (2026-12-15 Figma 컨테이너 SB 정렬).
//  코너 구성 비교 표(코너명 · 코너 유형 · 조건그룹별 템플릿 열, 없으면 '-') + 조건그룹별 실제 화면 미리보기(나란히) + [이 템플릿 빌더 열기] + [목록].
import * as React from 'react';
import { DeviceFrame, CornerBlock } from '@/components/preview/blocks';
import { StatusPill, TABLE_CLS, THEAD_TR_CLS } from '@/components/ops-ui';
import { cn } from '@/lib/utils';
import type { PTemplate } from '../../../process-data';
import { cornerDisp, cornerNameDisp } from '../../../process-builder';
import { CollapseCard } from '../../../container-ui';
import { BTN_OUT, useGuardedPush } from '../../../ct-ui';

type PC = PTemplate['corners'][number];
// CVM 데이터 연동 코너만 'CVM 추천 보충' 점선 박스 노출(빌더 렌더 게이트와 동일).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function gated(c: PC): any {
  return c.recSource === 'CVM 데이터 연동'
    ? { ...c.preview, cvmFillCount: (c.preview?.cvmFillCount ?? 0) || 5, cvmFillMin: (c.preview?.cvmFillMin ?? 0) || 3 }
    : { ...c.preview, cvmFillCount: 0 };
}
const typeText = (c: PC) => { const d = cornerDisp(c); return d ? `${d.type} · ${d.sub}` : c.cornerType; };
const TPL_STATUS: Record<string, string> = { DRAFT: '임시저장', REVIEW: '승인대기', REJECTED: '승인반려', APPROVED: '승인완료', SCHEDULED: '승인완료', PUBLISHED: '승인완료' };

export function CompareView({ containerId, containerName, templates }: { containerId: string; containerName: string; templates: PTemplate[] }) {
  const push = useGuardedPush();
  // 비교 행 = 코너(같은 코너 원장 id 기준). 템플릿 순서대로 처음 나온 순서를 유지.
  const keys: { key: string; corner: PC }[] = [];
  for (const t of templates) for (const c of t.corners) if (!keys.some((k) => k.key === c.id)) keys.push({ key: c.id, corner: c });
  const has = (t: PTemplate, k: string) => t.corners.some((c) => c.id === k);

  return (
    <div className="space-y-6">
      <CollapseCard title="템플릿 조건그룹 비교">
        <table className={TABLE_CLS}>
          <thead><tr className={THEAD_TR_CLS}>
            <th className="text-left">코너명</th><th className="text-left">코너 유형</th>
            {templates.map((t) => <th key={t.id} className="text-center">{t.name || t.conditionGroup}</th>)}
          </tr></thead>
          <tbody>
            {keys.length === 0 ? (
              <tr><td colSpan={2 + templates.length} className="py-14 text-center text-[14px] text-[var(--ink4)]">배치된 코너가 없습니다.</td></tr>
            ) : keys.map(({ key, corner }) => {
              const diff = templates.some((t) => !has(t, key));
              return (
                <tr key={key} className={cn('border-b border-[var(--line2)] text-[var(--ink)] [&>td]:h-12 [&>td]:px-3', diff && 'bg-[#fffbec]')}>
                  <td>{cornerNameDisp(corner)}</td>
                  <td className="text-[var(--ink2)]">{typeText(corner)}</td>
                  {templates.map((t) => <td key={t.id} className="text-center">{has(t, key) ? <span className="text-[var(--ac)]">●</span> : <span className="text-[var(--ink4)]">-</span>}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </CollapseCard>

      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(templates.length, 3))}, minmax(0, 1fr))` }}>
        {templates.map((t) => (
          <div key={t.id} className="flex flex-col rounded-[12px] border border-[var(--line2)] bg-white p-4">
            <div className="mb-3 flex items-center gap-1.5">
              <StatusPill label={t.conditionGroup || '기본'} tone="emphasis" />
              <b className="min-w-0 truncate text-[15px] text-[var(--ink)]">{t.name || '(템플릿명 미입력)'}</b>
              {t.isDefault && <span className="shrink-0 text-[12px] text-[var(--ink3)]">· 기본</span>}
              <span className="ml-auto shrink-0"><StatusPill label={TPL_STATUS[t.status ?? 'DRAFT'] ?? '임시저장'} /></span>
            </div>
            <div className="flex justify-center rounded-[8px] bg-[var(--th)] py-4">
              <DeviceFrame width={300} bodyHeight={620} headerLabel={containerName} slim>
                {t.corners.length > 0
                  ? t.corners.map((c) => <CornerBlock key={c.id} corner={gated(c)} />)
                  : <div className="flex h-full items-center justify-center text-[12px] text-[var(--ink4)]">코너 없음</div>}
              </DeviceFrame>
            </div>
            <button type="button" className={cn(BTN_OUT, 'mt-3 w-full')} onClick={() => push(`/admin/containers-test/t/${t.id}`)}>이 템플릿 빌더 열기</button>
          </div>
        ))}
      </div>

      <div><button type="button" className={BTN_OUT} onClick={() => push(`/admin/containers-test/c/${containerId}`)}>목록</button></div>
    </div>
  );
}
