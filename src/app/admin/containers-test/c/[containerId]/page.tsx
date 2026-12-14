// 전시화면 관리 — 컨테이너 상세. 상세 정보(기본·메타(SEO/GEO)·연결 페이지·매핑 템플릿) + 변경/승인 이력 탭.
//  템플릿 행의 '빌더에서 보기' → order3 빌더(t/[templateId]). 2026-12-07 목업(컨테이너 상세) 기준 재구성.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { CONTAINER_APPROVAL_STATUS_LABEL, DISPLAY_STATUS_LABEL, type DisplayStatusKey } from '@/lib/display-taxonomy';
import { StatusPill, statusTone } from '@/components/ops-ui';
import { ChevronRight } from 'lucide-react';
import { ContainersTestShell } from '../../tree-shell';
import { CollapseCard } from '../../container-ui';
import { DetailTabs } from './detail-tabs';
import { Suspense } from 'react';
import { FlashToast } from '@/components/flash-toast';

export const dynamic = 'force-dynamic';

const BTN = 'inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[var(--line2)] bg-white px-4 text-[13px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]';

// 읽기 전용 1행 (라벨 2 + 값 2 그리드에 들어가는 셀)
function Cell({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`flex border-b border-[var(--line2)] ${full ? 'col-span-2' : ''}`}>
      <div className="flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 py-3 text-[14px] font-medium text-[var(--ink2)]">{label}</div>
      <div className="flex-1 bg-white px-4 py-3 text-[14px] text-[var(--ink)]">{children}</div>
    </div>
  );
}
// 메타 SEO 서브행
function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-stretch border-b border-[var(--line2)] last:border-0">
      <div className="flex w-[130px] shrink-0 items-center px-4 py-3 text-[14px] text-[var(--ink2)]">{label}</div>
      <div className="flex-1 px-4 py-3 text-[14px] text-[var(--ink)]">{children}</div>
    </div>
  );
}

export default async function ContainersTestDetailPage({ params }: { params: { containerId: string } }) {
  const container = await prisma.container.findUnique({
    where: { id: params.containerId },
    include: {
      parent: { select: { name: true } },
      templates: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        include: { _count: { select: { templateCorners: true } } },
      },
    },
  });
  if (!container) notFound();
  const activeTemplates = container.templates.filter((t) => !t.archivedAt);
  const fmt = (d: Date | null) => (d ? d.toISOString().slice(0, 16).replace('T', ' ') : '-');
  const dash = (v: string | null | undefined) => (v && v.trim() ? v : '—');

  const audits = await prisma.auditLog.findMany({
    where: { targetType: 'Container', targetId: container.id },
    orderBy: { changedAt: 'desc' },
    take: 50,
  });

  const approvalLabel = CONTAINER_APPROVAL_STATUS_LABEL[container.approvalStatus] ?? '초안 작성중';
  const period = `${container.startAt ? fmt(container.startAt) : '상시'} - ${container.noEndDate ? '종료일 없음' : container.endAt ? fmt(container.endAt) : '상시'}`;

  // ── 상세 정보 탭 ──
  const detailPanel = (
    <div className="space-y-5">
      {/* 승인/전시 상태 카드 */}
      <div className="rounded-[12px] border border-[var(--line2)] bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <StatusPill label={approvalLabel} tone={statusTone(approvalLabel)} />
            <StatusPill label={container.status === 'active' ? '전시중' : '미전시'} tone={container.status === 'active' ? 'success' : 'neutral'} />
          </div>
          <div className="flex items-center gap-2">
            <span className={BTN}>저장본 보기</span>
            <select className="h-[40px] rounded-[8px] border border-[var(--line2)] bg-white px-3 text-[13px] text-[var(--ink2)] outline-none focus:border-[var(--ac)]">
              <option>V.3</option><option>V.2</option><option>V.1</option>
            </select>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-[auto_1fr_auto_1fr] gap-x-6 gap-y-3 border-t border-[var(--line2)] pt-4 text-[13px]">
          <span className="text-[var(--ink3)]">승인 요청자</span><span className="text-[var(--ink)]">홍길동(P000001)</span>
          <span className="text-[var(--ink3)]">승인 담당자</span><span className="text-[var(--ink)]">{dash(container.approvedBy) === '—' ? '김승인(P200001)' : container.approvedBy}</span>
          <span className="text-[var(--ink3)]">요청 일시</span><span className="text-[var(--ink)]">{fmt(container.approvalRequestedAt)}</span>
          <span className="text-[var(--ink3)]">처리 일시</span><span className="text-[var(--ink)]">{fmt(container.approvedAt)}</span>
          <span className="text-[var(--ink3)]">승인 요청 번호</span><span className="text-[var(--ac)]">REQ-{container.id.slice(-4).toUpperCase()}</span>
          <span />
          <span />
          <span className="text-[var(--ink3)]">등록자</span><span className="text-[var(--ink)]">홍길동(P000001)</span>
          <span className="text-[var(--ink3)]">최종 수정자</span><span className="text-[var(--ink)]">홍길동(P000001)</span>
          <span className="text-[var(--ink3)]">등록 일시</span><span className="text-[var(--ink)]">{fmt(container.createdAt)}</span>
          <span className="text-[var(--ink3)]">최종 수정 일시</span><span className="text-[var(--ink)]">{fmt(container.updatedAt)}</span>
        </div>
      </div>

      {/* 컨테이너 기본정보 */}
      <CollapseCard title="컨테이너 기본정보">
        <div className="grid grid-cols-2 border-t border-[var(--line2)]">
          <Cell label="컨테이너명">{container.name}</Cell>
          <Cell label="컨테이너 ID">{container.id.slice(-10).toUpperCase()}</Cell>
          <Cell label="전시 여부" full>{container.status === 'active' ? 'Y' : 'N'}</Cell>
          <Cell label="전시 기간" full>{period}</Cell>
        </div>
      </CollapseCard>

      {/* 메타 태그 정보 (SEO/GEO) */}
      <CollapseCard title="메타 태그 정보 (SEO/GEO)">
        <div className="rounded-[8px] border border-[var(--line2)]">
          <div className="flex items-stretch border-b border-[var(--line2)]">
            <div className="flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 py-3 text-[14px] font-medium text-[var(--ink2)]">검색 엔진 노출 여부</div>
            <div className="flex-1 px-4 py-3 text-[14px] text-[var(--ink)]">{container.metaUse ? 'Y' : 'N'}</div>
          </div>
          <div className="flex items-stretch border-b border-[var(--line2)]">
            <div className="flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">검색 설정</div>
            <div className="flex-1 divide-y divide-[var(--line2)]">
              <MetaRow label="title">{dash(container.ogSiteName)}</MetaRow>
              <MetaRow label="description">{dash(container.metaDescription)}</MetaRow>
              <MetaRow label="keyword">{dash(container.searchTags)}</MetaRow>
            </div>
          </div>
          <div className="flex items-stretch">
            <div className="flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">SNS 공유 설정</div>
            <div className="flex-1 divide-y divide-[var(--line2)]">
              <MetaRow label="og:title">{dash(container.ogTitle)}</MetaRow>
              <MetaRow label="og:description">{dash(container.ogDescription)}</MetaRow>
              <MetaRow label="og:image">{container.ogImage ? '사이트 대표 이미지.png' : '—'}</MetaRow>
            </div>
          </div>
        </div>
      </CollapseCard>

      {/* 연결된 페이지 정보 */}
      <CollapseCard title="연결된 페이지 정보">
        <div className="grid grid-cols-2 border-t border-[var(--line2)]">
          <Cell label="페이지 ID">MO_{container.id.slice(-6).toUpperCase()}</Cell>
          <Cell label="페이지 경로">{container.parent?.name ?? '카테고리'}</Cell>
          <Cell label="페이지 사용 여부">{container.status === 'active' ? 'Y' : 'N'}</Cell>
          <Cell label="FO 메뉴노출">노출</Cell>
          <Cell label="URL" full>{dash(container.previewUrl) === '—' ? '/category/preview' : container.previewUrl}</Cell>
        </div>
      </CollapseCard>

      {/* 매핑 템플릿 정보 */}
      <CollapseCard
        title={<span>매핑 템플릿 정보 <span className="text-[14px] font-normal text-[var(--ink3)]">총 {activeTemplates.length}건</span></span>}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="border-y border-[var(--line2)] bg-[var(--th)] text-left text-[13px] font-semibold text-[var(--ink2)]">
                <th className="px-3 py-2.5">로그인 구분</th>
                <th className="px-3 py-2.5">템플릿명</th>
                <th className="px-3 py-2.5">기본 템플릿 여부</th>
                <th className="px-3 py-2.5">포함 코너 개수</th>
                <th className="px-3 py-2.5">전시 기간</th>
                <th className="px-3 py-2.5">전시 상태</th>
                <th className="px-3 py-2.5 text-right"> </th>
              </tr>
            </thead>
            <tbody>
              {[...activeTemplates]
                .sort((a, b) => a.conditionGroup.localeCompare(b.conditionGroup) || Number(b.isDefault) - Number(a.isDefault))
                .map((t) => (
                  <tr key={t.id} className="border-b border-[var(--line2)] text-[var(--ink)]">
                    <td className="px-3 py-3">{t.conditionGroup}</td>
                    <td className="px-3 py-3 font-medium">{t.name || <span className="text-[var(--ink4)]">(템플릿명 미입력)</span>}</td>
                    <td className="px-3 py-3">{t.isDefault ? 'Y' : 'N'}</td>
                    <td className="px-3 py-3 tabular-nums">{t._count.templateCorners}</td>
                    <td className="px-3 py-3 text-[var(--ink2)]">{t.startAt ? `${fmt(t.startAt)} - ${container.noEndDate ? '종료일 없음' : '상시'}` : period}</td>
                    <td className="px-3 py-3">{['PUBLISHED', 'SCHEDULED', 'APPROVED'].includes(t.status) ? 'Y' : 'N'}</td>
                    <td className="px-3 py-3 text-right">
                      <Link href={`/admin/containers-test/t/${t.id}`} className="inline-flex h-[32px] items-center rounded-full border border-[var(--line2)] bg-white px-3.5 text-[12px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">빌더에서 보기</Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <Link href={`/admin/containers-test/c/${container.id}/compare`} className={BTN}>조건 템플릿 비교</Link>
        </div>
      </CollapseCard>

      {/* 하단 액션 */}
      <div className="flex items-center justify-between pt-2">
        <Link href={`/admin/containers-test/c/${container.id}/compare`} className={BTN}>변경 내용 보기</Link>
        <Link href={`/admin/containers-test/c/${container.id}/edit`} className="inline-flex h-[42px] items-center justify-center rounded-[8px] bg-[var(--ac)] px-7 text-[14px] font-bold text-white hover:bg-[var(--ac-h)]">수정</Link>
      </div>
    </div>
  );

  // ── 변경/승인 이력 탭 ──
  const historyPanel = (
    <div className="overflow-x-auto rounded-[12px] border border-[var(--line2)] bg-white">
      <table className="w-full border-collapse text-[14px]">
        <thead>
          <tr className="border-b border-[var(--line2)] bg-[var(--th)] text-left text-[13px] font-semibold text-[var(--ink2)]">
            <th className="px-4 py-2.5">일시</th>
            <th className="px-4 py-2.5">변경자</th>
            <th className="px-4 py-2.5">내용</th>
            <th className="px-4 py-2.5">승인자</th>
            <th className="px-4 py-2.5">결과</th>
          </tr>
        </thead>
        <tbody>
          {audits.length === 0 ? (
            <tr><td colSpan={5} className="px-4 py-10 text-center text-[13px] text-[var(--ink4)]">변경/승인 이력이 없습니다.</td></tr>
          ) : audits.map((a) => (
            <tr key={a.id} className="border-b border-[var(--line2)] text-[var(--ink)]">
              <td className="px-4 py-3 text-[var(--ink2)]">{fmt(a.changedAt)}</td>
              <td className="px-4 py-3">{a.actor}</td>
              <td className="px-4 py-3">{a.reason ?? '-'}</td>
              <td className="px-4 py-3 text-[var(--ink3)]">{a.approver ?? '-'}</td>
              <td className="px-4 py-3">{a.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <ContainersTestShell>
      <Suspense fallback={null}><FlashToast /></Suspense>
      <div className="px-10 py-8 pb-24">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-[var(--ink3)]">
          <span>홈</span><ChevronRight className="h-3.5 w-3.5 opacity-50" /><span>전시 관리</span>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" /><Link href="/admin/containers-test" className="hover:underline">전시화면 관리</Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" /><b className="text-[var(--ink)]">컨테이너 상세</b>
        </nav>
        <h1 className="mt-2 text-[24px] font-bold leading-[32px] tracking-[-0.6px] text-[var(--ink)]">컨테이너 상세</h1>

        <DetailTabs detail={detailPanel} history={historyPanel} />
      </div>
    </ContainersTestShell>
  );
}
