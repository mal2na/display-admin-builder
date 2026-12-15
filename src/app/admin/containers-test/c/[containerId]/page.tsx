// 컨테이너 상세 — BO-AIM-DSP-PG488 상세 정보(탭) · PG499 변경/승인 이력(탭). 2026-12-15 Figma 컨테이너 SB 정렬.
//  상세 정보: 승인 상태 요약 → 컨테이너 기본정보 → 메타 태그 정보(SEO/GEO) → 연결된 페이지 정보 → 매핑 템플릿 정보 → 하단 액션.
import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { StatusPill, TABLE_CLS, THEAD_TR_CLS, TBODY_TR_CLS } from '@/components/ops-ui';
import { FlashToast } from '@/components/flash-toast';
import { ContainersTestShell, TRAIL_BASE } from '../../tree-shell';
import { CollapseCard } from '../../container-ui';
import { BTN_OUT, BTN_PILL } from '../../ct-ui';
import { IS_STAGING, approvalLabel, ctCode, fmtDT, fmtPeriod, pageCode, tplDisplayState } from '../../ct-format';
import { DetailActions, DetailTabs, HistoryTable, type HistoryRow } from './detail-tabs';

export const dynamic = 'force-dynamic';

const LABEL = 'flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 py-3 text-[14px] font-medium text-[var(--ink2)]';
const VALUE = 'flex min-w-0 flex-1 items-center px-4 py-3 text-[14px] text-[var(--ink)]';
const dash = (v: string | null | undefined) => (v && v.trim() ? v : '-');

function Cell({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex min-h-[48px] border-b border-[var(--line2)] ${full ? 'col-span-2' : ''}`}>
      <div className={LABEL}>{label}</div><div className={VALUE}>{children}</div>
    </div>
  );
}
function SubRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-[48px] border-b border-[var(--line2)] last:border-0">
      <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] bg-[var(--th)] px-4 text-[14px] text-[var(--ink2)]">{label}</div>
      <div className={VALUE}>{children}</div>
    </div>
  );
}
function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex border-b border-[var(--line2)]">
      <div className={`${LABEL} border-r border-[var(--line2)]`}>{label}</div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
function Meta({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-[13px] leading-[20px]">
      <span className="w-[88px] shrink-0 whitespace-nowrap text-[var(--ink3)]">{k}</span><span className="whitespace-nowrap text-[var(--ink)]">{v}</span>
    </div>
  );
}

// 이력 결과값 → 승인 공통 상태(임시저장은 이력에 남기지 않음)
const HIST_STATUS: Record<string, string> = { SAVED: '저장완료', UPDATED: '저장완료', REVIEW_REQUESTED: '승인대기', APPROVED: '승인완료', REJECTED: '승인반려', CANCELED: '요청취소' };
const person = (a: string | null | undefined) => (!a ? '-' : a.includes('@') ? '운영자' : a);

export default async function ContainersTestDetailPage({ params }: { params: { containerId: string } }) {
  const c = await prisma.container.findUnique({
    where: { id: params.containerId },
    include: {
      parent: { select: { name: true } },
      templates: { where: { archivedAt: null }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }], include: { _count: { select: { templateCorners: true } } } },
    },
  });
  if (!c) notFound();
  const audits = await prisma.auditLog.findMany({ where: { targetType: 'Container', targetId: c.id }, orderBy: { changedAt: 'asc' } });

  // ── 변경/승인 이력 회차 — 오래된 순으로 버전(V.n)을 매기고 최신순으로 보여 준다 ──
  let v = 0;
  const hist = audits.filter((a) => HIST_STATUS[a.result]).map((a, i) => {
    const st = HIST_STATUS[a.result];
    if (st === '승인완료') v += 1;
    const saved = st === '저장완료';
    const done = st === '승인완료' || st === '승인반려';
    return {
      no: i + 1, status: st, version: st === '승인완료' ? `V.${v}` : '-',
      reqNo: saved ? '-' : `REQ-${a.id.slice(-4).toUpperCase()} (1건)`,
      requester: saved ? '-' : person(a.actor), reqAt: saved ? '-' : fmtDT(a.changedAt), reqReason: saved ? '-' : dash(a.reason),
      approver: done ? person(a.approver) : '-', doneAt: done ? fmtDT(a.changedAt) : '-', doneReason: done ? dash(a.reason) : '-',
    } satisfies HistoryRow;
  });
  const historyRows = [...hist].reverse();
  const approvedVersion = v; // 현재 승인 완료 버전(없으면 0)
  const historyNew = audits.some((a) => HIST_STATUS[a.result] && Date.now() - a.changedAt.getTime() < 7 * 86400000);

  const approval = c.approvalStatus;
  const hasWorking = approvedVersion > 0 && approval !== 'APPROVED'; // 승인완료본이 있고 작업본이 승인완료가 아님
  const showApproved = hasWorking && ['REVIEW', 'REJECTED', 'CANCELED'].includes(approval);
  const kw = (c.searchTags ?? '').split(/[,\s]+/).map((x) => x.replace(/^#/, '').trim()).filter(Boolean);
  const live = c.status === 'active';

  const detailPanel = (
    <div className="space-y-6">
      {/* 승인 상태 요약(Read only) */}
      <div className="rounded-[12px] bg-[var(--th)] px-6 py-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <StatusPill label={approvalLabel(approval)} />
            <StatusPill label={live ? '전시중' : '미전시'} tone={live ? 'emphasis' : 'neutral'} />
          </div>
          <div className="flex items-center gap-2">
            <button type="button" disabled={!showApproved} className={BTN_PILL} title={showApproved ? undefined : '확인할 승인본이 없습니다.'}>승인본 보기</button>
            <select disabled={!approvedVersion} defaultValue={approvedVersion ? `V.${approvedVersion}` : ''}
              className="h-[32px] w-[160px] rounded-[6px] border border-[var(--line3)] bg-white px-3 text-[13px] text-[var(--ink)] outline-none disabled:text-[var(--ink4)]">
              {approvedVersion ? Array.from({ length: approvedVersion }, (_, i) => `V.${approvedVersion - i}`).map((x) => <option key={x}>{x}</option>) : <option value="">-</option>}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--line2)] pt-4">
          {!IS_STAGING && (
            <>
              <div className="space-y-1.5"><Meta k="승인 요청자" v={c.approvalRequestedAt ? '운영자' : '-'} /><Meta k="요청 일시" v={fmtDT(c.approvalRequestedAt)} /></div>
              <div className="space-y-1.5"><Meta k="승인 담당자" v={person(c.approvedBy)} /><Meta k="처리 일시" v={fmtDT(c.approvedAt)} /></div>
              <div className="space-y-1.5"><Meta k="승인 요청 번호" v={c.approvalRequestedAt ? `REQ-${c.id.slice(-4).toUpperCase()}` : '-'} /></div>
            </>
          )}
          <div className="space-y-1.5"><Meta k="등록자" v="운영자" /><Meta k="등록 일시" v={fmtDT(c.createdAt)} /></div>
          {/* 최종 수정자·일시는 승인완료 버전 기준 — 승인 전이면 등록자·등록 일시 */}
          <div className="space-y-1.5"><Meta k="최종 수정자" v="운영자" /><Meta k="최종 수정 일시" v={fmtDT(approvedVersion ? c.approvedAt ?? c.updatedAt : c.createdAt)} /></div>
        </div>
      </div>

      <CollapseCard title="컨테이너 기본정보">
        <div className="grid grid-cols-2 border-t border-[var(--line2)]">
          <Cell label="컨테이너명">{c.name}</Cell>
          <Cell label="컨테이너 ID">{ctCode(c.id)}</Cell>
          <Cell label="전시 여부" full>{live ? 'Y' : 'N'}</Cell>
          <Cell label="전시 기간" full>{fmtPeriod(c.startAt, c.endAt, c.noEndDate)}</Cell>
        </div>
      </CollapseCard>

      <CollapseCard title="메타 태그 정보 (SEO/GEO)">
        <div className="border-t border-[var(--line2)]">
          <Cell label="검색 엔진 노출 여부">{c.metaUse ? 'Y' : 'N'}</Cell>
          {/* 검색 엔진 노출 N이면 title·description·keyword를 노출하지 않는다. 직접 입력하지 않은 값은 공통 규칙값(페이지명=컨테이너명). */}
          {c.metaUse && (
            <Group label="검색 설정">
              <SubRow label="title">{c.ogSiteName || c.name}</SubRow>
              <SubRow label="description">{dash(c.metaDescription)}</SubRow>
              <SubRow label="keyword">{kw.length ? kw.join(',') : c.name}</SubRow>
            </Group>
          )}
          <Group label="SNS 공유 설정">
            <SubRow label="og:title">{c.ogTitle || c.name}</SubRow>
            <SubRow label="og:description">{dash(c.ogDescription)}</SubRow>
            <SubRow label="og:image">{c.ogImage ? '직접 등록 이미지' : '페이지 대표 이미지'}</SubRow>
          </Group>
        </div>
      </CollapseCard>

      <CollapseCard title="연결된 페이지 정보">
        <div className="grid grid-cols-2 border-t border-[var(--line2)]">
          <Cell label="페이지 ID">{pageCode(c.id)}</Cell>
          <Cell label="페이지 경로">{dash(c.parent?.name)}</Cell>
          <Cell label="페이지 사용 여부">{live ? 'Y' : 'N'}</Cell>
          <Cell label="FO 메뉴노출">노출</Cell>
          <Cell label="URL" full>{dash(c.previewUrl)}</Cell>
        </div>
      </CollapseCard>

      <CollapseCard title={<span>매핑 템플릿 정보 <span className="ml-1 text-[14px] font-normal text-[var(--ink3)]">총 <b className="font-semibold text-[var(--ac)]">{c.templates.length}</b>건</span></span>}>
        <table className={TABLE_CLS}>
          <thead><tr className={THEAD_TR_CLS}>
            <th className="text-left">로그인 구분</th><th className="text-left">템플릿명</th><th className="text-center">기본 템플릿 여부</th>
            <th className="text-center">포함 코너 개수</th><th className="text-center">전시 기간</th><th className="text-center">전시 상태</th><th className="w-[1%]" />
          </tr></thead>
          <tbody>
            {c.templates.map((t) => (
              <tr key={t.id} className={TBODY_TR_CLS}>
                <td>{t.conditionGroup}</td>
                <td className="font-medium">{t.name || '-'}</td>
                <td className="text-center">{t.isDefault ? 'Y' : 'N'}</td>
                <td className="text-center tabular-nums">{t._count.templateCorners}</td>
                <td className="whitespace-nowrap text-center">{fmtPeriod(t.startAt, t.endAt, !!t.startAt && !t.endAt)}</td>
                <td className="text-center">{tplDisplayState(t)}</td>
                <td className="text-right"><Link href={`/admin/containers-test/t/${t.id}`} className={BTN_PILL}>빌더에서 보기</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {c.templates.length >= 2 && (
          <div className="mt-4"><Link href={`/admin/containers-test/c/${c.id}/compare`} className={BTN_OUT}>조건 템플릿 비교</Link></div>
        )}
      </CollapseCard>

      <DetailActions id={c.id} approval={approval} hasWorking={hasWorking} production={!IS_STAGING} />
    </div>
  );

  return (
    <ContainersTestShell trail={[...TRAIL_BASE, { label: '컨테이너 상세' }]} title="컨테이너 상세">
      <Suspense fallback={null}><FlashToast /></Suspense>
      <DetailTabs detail={detailPanel} history={<HistoryTable rows={historyRows} />} historyNew={historyNew} />
    </ContainersTestShell>
  );
}
