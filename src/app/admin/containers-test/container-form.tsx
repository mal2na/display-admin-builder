'use client';
// 컨테이너 등록(PG486) · 수정(PG490) 공용 폼 — 2026-12-15 Figma 컨테이너 SB 정렬.
//  컨테이너 기본정보 → 메타 태그 정보(SEO/GEO) → 매핑 템플릿 정보 → [취소] [저장].
//  저장: 오류 있으면 입력 오류 Alert → 오류 필드 표시·첫 필드로 이동 / 없으면 저장 확인 Dialog → 저장 → 상세로 이동 + 토스트.
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { TABLE_CLS, THEAD_TR_CLS, TBODY_TR_CLS } from '@/components/ops-ui';
import { cn } from '@/lib/utils';
import { CollapseCard } from './container-ui';
import { BTN_OUT, BTN_PILL, BTN_PRI, CtDialog, INPUT_CLS, LeaveGuardHost, setLeaveDirty, useCtToast, useGuardedPush } from './ct-ui';
import { fmtPeriod, tplDisplayState } from './ct-format';
import { copyTemplate, saveContainerEdit, saveNewContainer, type ContainerPayload } from './container-sb-actions';
import { TemplatePickModal, type PickTemplateRow } from './template-pick-modal';

export type FormTemplate = {
  id: string; name: string; conditionGroup: string; isDefault: boolean; corners: number;
  startAt: string | null; endAt: string | null; status: string; displayOn: boolean; approvedOnce: boolean;
};
type Init = ContainerPayload & { code: string | null; startLocked?: boolean };

const ERR = 'border-[#ea5154] focus:border-[#ea5154] focus:ring-[#ffdcdc]';
const nowLocal = () => { const d = new Date(); d.setSeconds(0, 0); d.setMinutes(Math.ceil(d.getMinutes() / 10) * 10); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function LabelCell({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <div className="flex w-[148px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">
      {children}{required && <span className="ml-0.5 text-[var(--bad)]">*</span>}
    </div>
  );
}
function Help({ children, error }: { children: React.ReactNode; error?: boolean }) {
  return <p className={cn('mt-1.5 text-[12px] leading-[18px]', error ? 'text-[var(--bad)]' : 'text-[var(--ink3)]')}>{children}</p>;
}

export function ContainerForm({ mode, containerId, init, templates = [], pickRows = [] }: {
  mode: 'new' | 'edit'; containerId?: string; init: Init; templates?: FormTemplate[]; pickRows?: PickTemplateRow[];
}) {
  const router = useRouter();
  const push = useGuardedPush();
  const { show, node: toastNode } = useCtToast();
  const [v, setV] = React.useState<ContainerPayload>(init);
  const set = <K extends keyof ContainerPayload>(k: K, val: ContainerPayload[K]) => setV((p) => ({ ...p, [k]: val }));
  // 직접 입력 체크 — 저장값이 있으면 체크된 상태로 시작
  const [direct, setDirect] = React.useState({ title: !!init.title, description: !!init.description, keyword: init.keywords.length > 0, ogTitle: !!init.ogTitle, ogDescription: !!init.ogDescription });
  const [ogDirect, setOgDirect] = React.useState(!!init.ogImage);
  const [ogName, setOgName] = React.useState(init.ogImage ? '등록된 이미지' : '');
  const [kwDraft, setKwDraft] = React.useState('');
  const [dels, setDels] = React.useState<string[]>([]);
  const [errs, setErrs] = React.useState<{ name?: string; period?: string; start?: boolean }>({});
  const [dlg, setDlg] = React.useState<null | { kind: 'save' | 'input' | 'nochange' | 'overwrite' | 'copy' | 'delete'; field?: AiField; tid?: string }>(null);
  const [pickOpen, setPickOpen] = React.useState(false);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const startRef = React.useRef<HTMLInputElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  // 변경 여부 — 이탈 가드·'변경된 내용이 없습니다' 판정
  const initKey = React.useMemo(() => JSON.stringify(init), [init]);
  const dirty = JSON.stringify({ ...init, ...v }) !== initKey || dels.length > 0;
  React.useEffect(() => { setLeaveDirty(dirty); }, [dirty]);

  const periodBad = !!v.startAt && !v.noEndDate && !!v.endAt && v.startAt > v.endAt;
  React.useEffect(() => { setErrs((e) => ({ ...e, period: periodBad ? '기간 설정이 올바르지 않습니다. 종료일이 시작일보다 빠를 수 없습니다.' : undefined })); }, [periodBad]);

  // ── AI 추천(예시 값) — 공통 규칙이 있는 항목(title·description·og:title·og:description)은 직접 입력을 체크해야 활성, keyword는 항상 활성 ──
  type AiField = 'title' | 'description' | 'keyword' | 'ogTitle' | 'ogDescription';
  const AI: Record<AiField, () => void> = {
    title: () => set('title', `${v.name || '혜택'} | SKT 통합 사이트`),
    description: () => set('description', '매일 새로워지는 맞춤 혜택을 한 곳에서 확인하세요.'),
    keyword: () => { setDirect((d) => ({ ...d, keyword: true })); set('keywords', Array.from(new Set([...v.keywords, v.name, '혜택', '추천', '멤버십'].filter(Boolean)))); },
    ogTitle: () => set('ogTitle', v.name || '혜택 홈'),
    ogDescription: () => set('ogDescription', '고객님을 위한 맞춤 혜택 홈'),
  };
  const hasVal = (f: AiField) => (f === 'keyword' ? v.keywords.length > 0 : !!(v[f] as string | null));
  const onAi = (f: AiField) => (hasVal(f) ? setDlg({ kind: 'overwrite', field: f }) : AI[f]());

  const addKw = (raw: string) => {
    const t = raw.replace(/,/g, '').trim();
    if (t && !v.keywords.includes(t)) set('keywords', [...v.keywords, t]);
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\/(png|jpe?g)$/.test(f.type) || f.size > 5 * 1024 * 1024) { show('JPG, PNG 형식의 5MB 이하 이미지만 등록할 수 있습니다.'); return; }
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => { if (img.width !== 1200 || img.height !== 630) show('권장 규격(1200 × 630px)과 다른 이미지입니다.'); };
      img.src = String(r.result);
      set('ogImage', String(r.result)); setOgName(f.name);
    };
    r.readAsDataURL(f);
  };

  // ── 저장 ──
  const validate = () => {
    const e: typeof errs = {};
    if (!v.name.trim()) e.name = '컨테이너명을 입력하세요.';
    else if (v.name.trim().length > 20) e.name = '20자 이내로 입력하세요.';
    if (periodBad) e.period = '기간 설정이 올바르지 않습니다. 종료일이 시작일보다 빠를 수 없습니다.';
    return e;
  };
  const onSave = () => {
    if (mode === 'edit' && !dirty) { setDlg({ kind: 'nochange' }); return; }
    const e = validate();
    if (Object.keys(e).length) { setErrs(e); setDlg({ kind: 'input' }); return; }
    setDlg({ kind: 'save' });
  };
  const focusFirstError = () => {
    const e = validate();
    setErrs(e);
    const el = e.name ? nameRef.current : e.period ? startRef.current : null;
    el?.scrollIntoView({ block: 'center' }); el?.focus();
  };
  const doSave = async () => {
    const payload: ContainerPayload = {
      ...v,
      title: direct.title ? v.title : null, description: direct.description ? v.description : null,
      keywords: direct.keyword ? v.keywords : [], ogTitle: direct.ogTitle ? v.ogTitle : null,
      ogDescription: direct.ogDescription ? v.ogDescription : null, ogImage: ogDirect ? v.ogImage : null,
    };
    const res = mode === 'new' ? await saveNewContainer(payload) : await saveContainerEdit(containerId!, payload, dels);
    if (!res.ok) {
      if (res.error === 'dup') { setErrs((x) => ({ ...x, name: '중복된 컨테이너명입니다.' })); nameRef.current?.focus(); }
      else setDlg({ kind: 'input' });
      return;
    }
    setLeaveDirty(false);
    router.push(`/admin/containers-test/c/${res.id}?saved=container`);
  };
  const backHref = mode === 'new' ? '/admin/containers-test' : `/admin/containers-test/c/${containerId}`;

  // ── 메타 태그 1행(직접 입력 · AI 추천 · 입력란 · 안내) ──
  const MetaField = ({ f, label, placeholder, help }: { f: Exclude<AiField, 'keyword'>; label: string; placeholder: string; help: string }) => (
    <div className="flex border-b border-[var(--line2)] last:border-0">
      <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] px-4 text-[14px] text-[var(--ink2)]">{label}</div>
      <div className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3">
        <label className="mt-2.5 flex shrink-0 cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink2)]">
          <input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={direct[f]} onChange={(e) => setDirect((d) => ({ ...d, [f]: e.target.checked }))} />직접 입력
        </label>
        <button type="button" disabled={!direct[f]} onClick={() => onAi(f)} className={cn(BTN_PILL, 'mt-1 h-[32px]')}>AI 추천</button>
        <div className="min-w-0 flex-1">
          <input value={direct[f] ? (v[f] as string | null) ?? '' : ''} disabled={!direct[f]} onChange={(e) => set(f, e.target.value)} placeholder={placeholder} className={cn(INPUT_CLS, 'w-full')} />
          <Help>{help}</Help>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <LeaveGuardHost />
      {toastNode}

      <CollapseCard title="컨테이너 기본정보">
        <div className="border-t border-[var(--line2)]">
          <div className="flex border-b border-[var(--line2)]">
            <LabelCell required>컨테이너명</LabelCell>
            <div className="min-w-0 flex-1 px-4 py-3">
              <input ref={nameRef} value={v.name} maxLength={20} onChange={(e) => { set('name', e.target.value); if (errs.name) setErrs((x) => ({ ...x, name: undefined })); }}
                placeholder="컨테이너명을 입력하세요(한글/영문/숫자/특수기호 포함 20자 이내)" className={cn(INPUT_CLS, 'w-full', errs.name && ERR)} />
              {errs.name && <Help error>{errs.name}</Help>}
            </div>
            <LabelCell>컨테이너 ID</LabelCell>
            <div className="min-w-0 flex-1 px-4 py-3">
              <input disabled value={init.code ?? ''} placeholder="스테이징환경에서 저장 시 자동 채번" className={cn(INPUT_CLS, 'w-full')} />
            </div>
          </div>
          <div className="flex min-h-[52px] border-b border-[var(--line2)]">
            <LabelCell required>전시 여부</LabelCell>
            <div className="flex items-center gap-5 px-4">
              {/* 등록 시에는 전시 여부 N으로 생성(SB PG486) — 선택 잠금, 상세·수정에서 바꾼다 */}
              {(['Y', 'N'] as const).map((x) => (
                <label key={x} className={cn('flex items-center gap-1.5 text-[14px]', mode === 'new' ? 'cursor-not-allowed text-[var(--ink4)]' : 'cursor-pointer text-[var(--ink)]')}>
                  <input type="radio" name="ct-display" disabled={mode === 'new'} checked={v.display === x} onChange={() => set('display', x)} className="h-4 w-4 accent-[var(--ac)]" />{x}
                </label>
              ))}
              {mode === 'new' && <span className="text-[12px] text-[var(--ink3)]">* 등록 시 N으로 생성되며, 저장 후 수정 화면에서 변경할 수 있습니다.</span>}
            </div>
          </div>
          <div className="flex border-b border-[var(--line2)]">
            <LabelCell required>전시 기간</LabelCell>
            <div className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                {/* 분 선택 간격 10분(step 600). 등록은 현재 이전 선택 불가, 수정은 이미 지난 시작 일시를 바꿀 수 없다. */}
                <input ref={startRef} type="datetime-local" step={600} min={mode === 'new' ? nowLocal() : undefined} disabled={init.startLocked}
                  value={v.startAt ?? ''} onChange={(e) => set('startAt', e.target.value || null)} className={cn(INPUT_CLS, 'w-[210px]', errs.period && ERR)} />
                <span className="text-[var(--ink3)]">-</span>
                <input type="datetime-local" step={600} disabled={v.noEndDate} value={v.noEndDate ? '' : v.endAt ?? ''}
                  onChange={(e) => set('endAt', e.target.value || null)} className={cn(INPUT_CLS, 'w-[210px]', errs.period && ERR)} />
                <label className="ml-1 flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={v.noEndDate} onChange={(e) => setV((p) => ({ ...p, noEndDate: e.target.checked, endAt: null }))} />종료일 없음
                </label>
              </div>
              {errs.period && <Help error>{errs.period}</Help>}
            </div>
          </div>
        </div>
      </CollapseCard>

      <CollapseCard title="메타 태그 정보 (SEO/GEO)">
        <div className="border-t border-[var(--line2)]">
          <div className="flex min-h-[52px] border-b border-[var(--line2)]">
            <LabelCell>검색 엔진 노출 여부</LabelCell>
            <div className="flex items-center gap-5 px-4">
              {(['Y', 'N'] as const).map((x) => (
                <label key={x} className="flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
                  <input type="radio" name="ct-seo" checked={v.seoExpose === (x === 'Y')} onChange={() => set('seoExpose', x === 'Y')} className="h-4 w-4 accent-[var(--ac)]" />{x}
                </label>
              ))}
            </div>
          </div>
          {/* 검색 엔진 노출 N이면 title·description·keyword를 노출하지 않는다 */}
          {v.seoExpose && (
            <div className="flex border-b border-[var(--line2)]">
              <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">검색 설정</div>
              <div className="min-w-0 flex-1">
                {MetaField({ f: 'title', label: 'title', placeholder: 'title을 입력하세요', help: '* 미입력 시 컨테이너명이 자동으로 입력됩니다.' })}
                {MetaField({ f: 'description', label: 'description', placeholder: 'description을 입력하세요', help: '* 미입력 시 설명이 자동으로 입력됩니다.' })}
                <div className="flex">
                  <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] px-4 text-[14px] text-[var(--ink2)]">keyword</div>
                  <div className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3">
                    <label className="mt-2.5 flex shrink-0 cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink2)]">
                      <input type="checkbox" className="h-4 w-4 accent-[var(--ac)]" checked={direct.keyword} onChange={(e) => setDirect((d) => ({ ...d, keyword: e.target.checked }))} />직접 입력
                    </label>
                    <button type="button" onClick={() => onAi('keyword')} className={cn(BTN_PILL, 'mt-1 h-[32px]')}>AI 추천</button>
                    <div className="min-w-0 flex-1">
                      <div className={cn('flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-[6px] border border-[var(--line3)] px-2 py-1', !direct.keyword && 'bg-[#e8ecef]')}>
                        {/* 직접 입력 전에는 공통 규칙값 {페이지명}(=컨테이너명) 칩 하나 */}
                        {(direct.keyword ? v.keywords : [v.name || '{페이지명}']).map((k) => (
                          <span key={k} className="inline-flex h-[24px] items-center gap-1 rounded-[4px] bg-white px-2 text-[12px] font-medium text-[var(--ink2)] ring-1 ring-[var(--line2)]">
                            {k}{direct.keyword && <button type="button" aria-label={`${k} 삭제`} onClick={() => set('keywords', v.keywords.filter((x) => x !== k))}><X className="h-3 w-3" /></button>}
                          </span>
                        ))}
                        <input value={kwDraft} disabled={!direct.keyword} onChange={(e) => { if (e.target.value.endsWith(',')) { addKw(e.target.value); setKwDraft(''); } else setKwDraft(e.target.value); }}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addKw(kwDraft); setKwDraft(''); } }}
                          placeholder={direct.keyword ? 'keyword를 입력하세요' : ''} className="min-w-[140px] flex-1 border-0 bg-transparent px-1 text-[14px] outline-none placeholder:text-[var(--ink5)]" />
                      </div>
                      <Help>* 쉼표(,) 또는 Enter로 키워드가 구분됩니다.</Help>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="flex">
            <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">SNS 공유 설정</div>
            <div className="min-w-0 flex-1">
              {MetaField({ f: 'ogTitle', label: 'og:title', placeholder: 'og:title을 입력하세요', help: '* 미입력 시 컨테이너명이 자동으로 입력됩니다.' })}
              {MetaField({ f: 'ogDescription', label: 'og:description', placeholder: 'og:description을 입력하세요', help: '* 미입력 시 설명이 자동으로 입력됩니다.' })}
              <div className="flex">
                <div className="flex w-[148px] shrink-0 items-center border-r border-[var(--line2)] px-4 text-[14px] text-[var(--ink2)]">og:image</div>
                <div className="flex-1 px-4 py-3">
                  <div className="flex items-center gap-5">
                    {[{ k: false, l: '페이지 대표 이미지' }, { k: true, l: '직접 등록' }].map((o) => (
                      <label key={o.l} className="flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
                        <input type="radio" name="ct-og" checked={ogDirect === o.k} onChange={() => setOgDirect(o.k)} className="h-4 w-4 accent-[var(--ac)]" />{o.l}
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={onFile} />
                    <button type="button" disabled={!ogDirect} onClick={() => fileRef.current?.click()} aria-label="이미지 등록"
                      className="grid h-[72px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-[6px] border border-[var(--line3)] bg-white text-[var(--ink5)] hover:border-[var(--ac)] disabled:cursor-not-allowed disabled:bg-[#e8ecef] disabled:hover:border-[var(--line3)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {ogDirect && v.ogImage ? <img src={v.ogImage} alt="og:image 미리보기" className="h-full w-full object-cover" /> : <Plus className="h-6 w-6" />}
                    </button>
                    <div className="space-y-0.5 text-[12px] leading-[18px] text-[var(--ink3)]">
                      <p>업로드된 파일명 : {ogDirect && ogName ? ogName : '-'}</p>
                      <p>권장 규격 : 1200 × 630px</p>
                      <p>권장 형식 : JPG, PNG · 5MB 이하</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CollapseCard>

      {mode === 'new' ? (
        <CollapseCard title="매핑 템플릿 정보">
          <div className="rounded-[8px] bg-[var(--th)] px-4 py-8 text-center text-[14px] text-[var(--ink3)]">
            컨테이너 정보 저장 후 상세 화면에서 템플릿을 등록하세요. (저장 시 기본 템플릿 1개가 자동 생성됩니다.)
          </div>
        </CollapseCard>
      ) : (() => {
        const rows = templates.filter((t) => !dels.includes(t.id));
        return (
          <CollapseCard title={<span>매핑 템플릿 정보 <span className="ml-1 text-[14px] font-normal text-[var(--ink3)]">총 <b className="font-semibold text-[var(--ac)]">{rows.length}</b>건</span></span>}>
            <table className={TABLE_CLS}>
              <thead><tr className={THEAD_TR_CLS}>
                <th className="text-left">로그인 구분</th><th className="text-left">템플릿명</th><th className="text-center">기본 템플릿 여부</th>
                <th className="text-center">포함 코너</th><th className="text-center">전시 기간</th><th className="text-center">전시 상태</th><th className="w-[1%]" />
              </tr></thead>
              <tbody>
                {rows.map((t) => {
                  const noDel = t.isDefault || t.approvedOnce;
                  return (
                    <tr key={t.id} className={TBODY_TR_CLS}>
                      <td>{t.conditionGroup}</td>
                      <td className="font-medium">{t.name || '-'}</td>
                      <td className="text-center">{t.isDefault ? 'Y' : 'N'}</td>
                      <td className="text-center tabular-nums">{t.corners}</td>
                      <td className="whitespace-nowrap text-center">{fmtPeriod(t.startAt, t.endAt, !!t.startAt && !t.endAt)}</td>
                      <td className="text-center">{tplDisplayState(t)}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className={BTN_PILL} onClick={() => push(`/admin/containers-test/t/${t.id}`)}>빌더에서 보기</button>
                          <button type="button" className={BTN_PILL} onClick={() => setDlg({ kind: 'copy', tid: t.id })}>복사</button>
                          <button type="button" className={BTN_PILL} disabled={noDel} title={noDel ? (t.isDefault ? '기본 템플릿은 삭제할 수 없습니다.' : '승인 이력이 있는 템플릿은 삭제할 수 없습니다.') : undefined}
                            onClick={() => setDlg({ kind: 'delete', tid: t.id })}>삭제</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-4 flex items-center justify-between">
              <div>{rows.length >= 2 && <button type="button" className={BTN_OUT} onClick={() => push(`/admin/containers-test/c/${containerId}/compare`)}>조건 템플릿 비교</button>}</div>
              <div className="flex gap-2">
                <button type="button" className={BTN_OUT} onClick={() => setPickOpen(true)}>템플릿 불러오기</button>
                <button type="button" className={BTN_PRI} onClick={() => push(`/admin/containers-test/c/${containerId}/new-template`)}>템플릿 추가</button>
              </div>
            </div>
          </CollapseCard>
        );
      })()}

      <div className="flex items-center justify-between pt-2">
        <button type="button" className={BTN_OUT} onClick={() => push(backHref)}>취소</button>
        {/* [저장]은 항상 활성 */}
        <button type="button" className={BTN_PRI} onClick={onSave}>저장</button>
      </div>

      {pickOpen && containerId && <TemplatePickModal containerId={containerId} rows={pickRows} onClose={() => setPickOpen(false)} onDone={() => { setPickOpen(false); router.refresh(); show('템플릿을 불러왔습니다.'); }} />}

      {dlg?.kind === 'save' && <CtDialog message="컨테이너를 저장하시겠습니까?" cancelLabel="취소" onCancel={() => setDlg(null)} onConfirm={() => { setDlg(null); void doSave(); }} />}
      {dlg?.kind === 'input' && <CtDialog message="입력하지 않았거나 형식이 맞지 않는 값이 있습니다." onConfirm={() => { setDlg(null); focusFirstError(); }} />}
      {dlg?.kind === 'nochange' && <CtDialog message="변경된 내용이 없습니다." onConfirm={() => setDlg(null)} />}
      {dlg?.kind === 'overwrite' && dlg.field && <CtDialog message={'입력한 값을 AI 추천 값으로 바꾸시겠습니까?'} cancelLabel="취소" onCancel={() => setDlg(null)} onConfirm={() => { const f = dlg.field!; setDlg(null); AI[f](); }} />}
      {dlg?.kind === 'copy' && dlg.tid && <CtDialog message="템플릿을 복사하시겠습니까?" cancelLabel="취소" onCancel={() => setDlg(null)} onConfirm={async () => { const id = dlg.tid!; setDlg(null); await copyTemplate(containerId!, id); router.refresh(); }} />}
      {dlg?.kind === 'delete' && dlg.tid && <CtDialog message="템플릿을 삭제하시겠습니까?" cancelLabel="취소" confirmLabel="삭제" onCancel={() => setDlg(null)} onConfirm={() => { const id = dlg.tid!; setDlg(null); setDels((d) => [...d, id]); }} />}
    </div>
  );
}

