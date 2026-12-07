import Link from 'next/link';
import { createContainer } from '../container-crud-actions';
import { ChevronRight } from 'lucide-react';
import { ContainersTestShell } from '../tree-shell';
import { CollapseCard } from '../container-ui';
import { SeoGeoFields } from './seo-geo-fields';

export const dynamic = 'force-dynamic';

const INPUT = 'h-[38px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-3.5 text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink4)] focus:border-[var(--ac)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)]';

// 등록 폼 1행 — 좌측 라벨(회색 셀) + 우측 입력
function Row({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-stretch border-b border-[var(--line2)] last:border-0">
      <div className="flex w-[120px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">
        {label}{required && <span className="ml-0.5 text-[var(--bad)]">*</span>}
      </div>
      <div className="flex flex-1 items-center px-4 py-3">{children}</div>
    </div>
  );
}

export default function NewContainerPage() {
  return (
    <ContainersTestShell>
      <div className="px-10 py-8 pb-24">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-[var(--ink3)]">
          <span>홈</span><ChevronRight className="h-3.5 w-3.5 opacity-50" /><span>전시 관리</span>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" /><Link href="/admin/containers-test" className="hover:underline">전시화면 관리</Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" /><b className="text-[var(--ink)]">컨테이너 등록</b>
        </nav>
        <h1 className="mt-2 text-[24px] font-bold leading-[32px] tracking-[-0.6px] text-[var(--ink)]">컨테이너 등록</h1>

        <form action={createContainer} className="mt-6 space-y-5">
          {/* 컨테이너 기본정보 */}
          <CollapseCard title="컨테이너 기본정보">
            <div className="rounded-[8px] border border-[var(--line2)]">
              <div className="flex items-stretch border-b border-[var(--line2)]">
                <div className="flex w-[120px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">컨테이너명<span className="ml-0.5 text-[var(--bad)]">*</span></div>
                <div className="flex flex-1 items-center px-4 py-3">
                  <input name="name" required maxLength={20} placeholder="컨테이너명을 입력하세요" className={INPUT} />
                </div>
                <div className="flex w-[120px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">컨테이너 ID</div>
                <div className="flex flex-1 items-center px-4 py-3">
                  <input disabled value="" placeholder="스테이징환경에서 저장 시 자동 채번" className={INPUT} />
                </div>
              </div>
              <Row label="전시 여부" required>
                <div className="flex gap-5">
                  {(['Y', 'N'] as const).map((v, i) => (
                    <label key={v} className="flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
                      <input type="radio" name="display" value={v === 'Y' ? '전시' : '미전시'} defaultChecked={i === 1} className="h-[15px] w-[15px] accent-[var(--ac)]" /> {v}
                    </label>
                  ))}
                </div>
              </Row>
              <Row label="전시 기간" required>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="datetime-local" name="startAt" className={`${INPUT} w-[200px]`} />
                  <span className="text-[var(--ink3)]">–</span>
                  <input type="datetime-local" name="endAt" className={`${INPUT} w-[200px]`} />
                  <label className="ml-2 flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
                    <input type="checkbox" name="noEndDate" className="h-[15px] w-[15px] accent-[var(--ac)]" /> 종료일 없음
                  </label>
                </div>
              </Row>
            </div>
          </CollapseCard>

          {/* 메타 태그 정보 (SEO/GEO) */}
          <CollapseCard title="메타 태그 정보 (SEO/GEO)">
            <SeoGeoFields />
          </CollapseCard>

          {/* 매핑 템플릿 정보 */}
          <CollapseCard title="매핑 템플릿 정보">
            <div className="rounded-[8px] bg-[var(--th)] px-4 py-8 text-center text-[14px] text-[var(--ink3)]">
              컨테이너 정보 저장 후 상세 화면에서 템플릿을 등록하세요. (저장 시 기본 템플릿 1개가 자동 생성됩니다.)
            </div>
          </CollapseCard>

          {/* 하단 액션 */}
          <div className="flex items-center justify-between pt-2">
            <Link href="/admin/containers-test" className="inline-flex h-[42px] items-center justify-center rounded-[8px] border border-[var(--line2)] bg-white px-6 text-[14px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">취소</Link>
            <div className="flex gap-2">
              <button type="submit" className="inline-flex h-[42px] items-center justify-center rounded-[8px] border border-[var(--line2)] bg-white px-6 text-[14px] font-semibold text-[var(--ink2)] hover:bg-[var(--th)]">임시 저장</button>
              <button type="submit" className="inline-flex h-[42px] items-center justify-center rounded-[8px] bg-[var(--ac)] px-7 text-[14px] font-bold text-white hover:bg-[var(--ac-h)]">저장</button>
            </div>
          </div>
        </form>
      </div>
    </ContainersTestShell>
  );
}
