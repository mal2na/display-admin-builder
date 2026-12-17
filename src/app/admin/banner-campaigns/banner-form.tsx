'use client';
// 배너 캠페인 등록(PG502) · 수정(PG503) — 2026-12-17 Figma SB 기준 재작성.
//  기본 정보 → 전시 설정 → 랜딩 설정 → 유형 상세(배너 소재 1~10개) → [취소] [저장].
//  시안에 없는 것 하나: 이미지형·팝업배너형·위젯배너형의 '작동 방식'(이미지 업로드 · HTML 에디터 · 로띠 업로드, 2026-12-17 사용자 요청).
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TopMediaRows } from '@/components/top-media-rows';
import { topMediaNode } from '@/components/preview/top-media';
import { bannerMedia, topMediaIssues } from '@/lib/top-media';
import { toLocalInput } from '@/lib/widget-taxonomy';
import type { ImageAsset } from '@/components/asset-picker-modal';
import { BTN_OUT, BTN_PRI, CtDialog, INPUT_CLS, SELECT_CLS } from '../containers-test/ct-ui';
import { AiBannerButton } from './ai-panel';
import { saveBannerCampaign } from './actions';
import { ComposedBanner } from './composed-banner';
import { dsBannerType } from './ds-banner-types';
import { DsTypePopup, LandingPickPopup } from './form-popups';
import { readBannerImage } from './read-image';
import { BTN_PILL, Cell, Check, GRAY_CHIP, Line, Radio, Rows, Sect } from './ui';
import { BANNER_TYPES, DIRECT, LANDINGS, MAX_ROWS, MOVES, PAGES, PRODUCTS, SAVE_MAX_BYTES, SIZES, emptyRow, isDirect, landingText, sizeOf, type BannerPayload, type BannerRowData, type PickItem } from './banner-model';

/** 화면용 소재 — loc = 노출 위치(전시화면 관리에 편성된 곳). 있으면 사용 여부·이미지·대체 텍스트만 고칠 수 있다. */
export type FormRow = { data: BannerRowData; loc: string[] };
type Row = FormRow & { key: number };
const ERR_INPUT = 'border-[#ea5154] focus:border-[#ea5154] focus:ring-[#ffdcdc]';
const HEX = /^#[0-9a-fA-F]{6}$/;
const HEX_MSG = '#을 포함한 6자리 HEX 코드로 입력하세요. (예: #3A2EE6)';
const ALT_MSG = '접근성을 위해 이미지의 주요 내용을 입력하세요.';
const toIso = (local: string) => (local ? new Date(local).toISOString() : null);
const now10 = () => toLocalInput(new Date(Math.ceil(Date.now() / 600000) * 600000));

/** 글자 수 제한 입력 — 넘치면 더 입력되지 않고 아래에 안내가 뜬다. */
function LimitInput({ value, max, msg, onChange, placeholder, disabled, bad, className }: { value: string; max: number; msg: string; onChange: (v: string) => void; placeholder: string; disabled?: boolean; bad?: boolean; className?: string }) {
  const [over, setOver] = React.useState(false);
  return (
    <div className={className}>
      <input value={value} disabled={disabled} placeholder={placeholder} onBlur={() => setOver(false)}
        onChange={(e) => { const v = e.target.value; setOver(v.length > max); onChange(v.slice(0, max)); }}
        className={cn(INPUT_CLS, 'w-full', (bad || over) && ERR_INPUT)} />
      {over && <p role="alert" className="mt-1.5 text-[12px] leading-[18px] text-[var(--bad)]">{msg}</p>}
    </div>
  );
}
/** HEX 입력 + 색 견본 + '기본 색상' 체크(체크하면 기본값 고정·입력 비활성) */
function ColorInput({ label, value, basic, base, baseName, disabled, onChange }: { label: string; value: string; basic?: boolean; base: string; baseName: string; disabled?: boolean; onChange: (v: string, basic: boolean) => void }) {
  const [left, setLeft] = React.useState(true); // 입력 종료(포커스 아웃) 뒤에 형식을 검사한다
  const bad = left && !HEX.test(value);
  return (
    <div>
      <div className="flex items-center gap-3">
        <input aria-label={label} value={value} maxLength={7} disabled={disabled || basic} onFocus={() => setLeft(false)} onBlur={() => setLeft(true)} onChange={(e) => onChange(e.target.value.toUpperCase(), false)} className={cn(INPUT_CLS, 'w-[140px]', bad && ERR_INPUT)} />
        <span className="h-5 w-5 shrink-0 rounded-[3px] border border-[var(--line2)]" style={{ backgroundColor: HEX.test(value) ? value : '#ffffff' }} />
        <Check checked={!!basic} disabled={disabled} onChange={(v) => onChange(v ? base : value, v)}>기본 색상: {baseName}</Check>
      </div>
      {bad && <p role="alert" className="mt-1.5 text-[12px] leading-[18px] text-[var(--bad)]">{HEX_MSG}</p>}
    </div>
  );
}

/** 소재 한 건의 미입력·형식 오류. 키 = 칸 */
function rowErrors(r: BannerRowData): Record<string, string> {
  const e: Record<string, string> = {};
  if (isDirect(r.type)) {
    if (!r.bannerType) return { ds: 'DS 배너 유형을 가져오세요.' };
    if (!r.title?.trim()) e.title = '메인 타이틀을 입력하세요.';
    if (!HEX.test(r.titleColor ?? '')) e.titleColor = HEX_MSG;
    if (!HEX.test(r.subColor ?? '')) e.subColor = HEX_MSG;
    if (!HEX.test(r.bgColor ?? '')) e.bgColor = HEX_MSG;
    if (!r.rightImageUrl) e.image = '이미지를 등록하세요.';
    if (!r.altText?.trim()) e.alt = ALT_MSG;
    return e;
  }
  if (!r.detail && SIZES[r.type]?.length) e.size = '배너 규격을 선택하세요.';
  const m = bannerMedia(r);
  if (m) { const issue = topMediaIssues({ ...m, lottieAlt: 'ok' }, '배너')[0]; if (issue) e.media = issue; } else if (!r.imageUrl) e.image = '이미지를 등록하세요.';
  if (m?.mode !== 'html' && !r.altText?.trim()) e.alt = ALT_MSG;
  return e;
}
/** 유형·규격·사용 여부 말고 입력한 값이 있는지 — 유형을 바꿀 때 초기화 확인을 띄운다. */
const entered = (r: BannerRowData) => {
  const strip = (x: BannerRowData) => JSON.stringify({ ...x, detail: '', useYn: true });
  return (!isDirect(r.type) && !!r.detail) || strip(r) !== strip({ ...emptyRow(r.type) });
};
const MediaRow = ({ label, req, children }: { label: string; req?: boolean; children: React.ReactNode }) => <Line><Cell label={label} req={req}>{children}</Cell></Line>;

function BannerRowEditor({ row, showErr, siblings, campaignTitle, images, editing, onChange }: {
  row: Row; showErr: boolean; siblings: Row[]; campaignTitle: string; images: ImageAsset[]; editing: boolean; onChange: (d: BannerRowData) => void;
}) {
  const r = row.data;
  const set = (p: Partial<BannerRowData>) => onChange({ ...r, ...p });
  const direct = isDirect(r.type);
  const locked = row.loc.length > 0;
  const err = showErr ? rowErrors(r) : {};
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [fileErr, setFileErr] = React.useState('');
  const [ds, setDs] = React.useState(false);
  const [ask, setAsk] = React.useState<null | (() => void)>(null); // 유형 변경 확인 — 확인하면 실행
  const reset = (type: string, bannerType = '') => {
    const base = emptyRow(type);
    const look = bannerType ? dsBannerType(bannerType).locked : {};
    setFileErr('');
    onChange({ ...base, bannerType, align: look.align ?? base.align, imagePos: look.imagePos ?? base.imagePos, imgSize: look.imgSize ?? base.imgSize, imgShape: look.imgShape ?? base.imgShape, titleSize: look.titleSize ?? base.titleSize, useYn: r.useYn, approved: r.approved });
  };
  const change = (run: () => void) => (entered(r) ? setAsk(() => run) : run());

  // 규격 — 유형별 목록. 예전 규격으로 저장된 소재는 그 값을 목록에 함께 둔다. 다른 소재가 같은 유형으로 쓰는 규격은 선택 불가.
  const sizes = direct ? [r.detail] : [...(SIZES[r.type] ?? []), ...(r.detail && !(SIZES[r.type] ?? []).includes(r.detail) ? [r.detail] : [])];
  const taken = (s: string) => siblings.some((x) => x.key !== row.key && x.data.type === r.type && x.data.detail === s);
  const img = direct ? r.rightImageUrl : r.imageUrl;
  const onFile = async (f?: File) => {
    if (!f) return;
    const res = await readBannerImage(f, direct);
    setFileErr(res.error ?? '');
    if (res.url) set({ [direct ? 'rightImageUrl' : 'imageUrl']: res.url, imageName: f.name, altText: '' }); // 이미지를 바꾸면 대체 텍스트를 다시 받는다
  };
  const fileInput = <input ref={fileRef} type="file" accept={direct ? 'image/png,image/svg+xml' : 'image/jpeg,image/png,image/webp'} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void onFile(f); }} />;
  const fileName = r.imageName || (img ? (img.startsWith('data:') ? '등록된 이미지' : img.split('/').pop()) : '-');
  const sz = sizeOf(r.detail);
  const pw = 322; const ph = sz ? Math.round((pw * sz.h) / sz.w) : 148;
  const media = direct ? null : bannerMedia(r);
  const suggestAlt = () => {
    const base = direct ? [r.title, r.subtitle].filter((x) => x?.trim()).join(' ') : campaignTitle.trim();
    set({ altText: (base ? base.replace(/\s+/g, ' ') : fileName!.replace(/\.[^.]+$/, '')).slice(0, 50) });
  };
  const hasImg = media?.mode === 'lottie' ? !!media.lottie : !!img;
  const altRow = media?.mode !== 'html' && (
    <Line><Cell label="대체 텍스트(alt)" req err={err.alt}>
      <div className="flex items-start gap-2">
        <button type="button" className={cn(BTN_PILL, 'mt-[3px]')} disabled={!hasImg} onClick={suggestAlt}>AI 추천</button>
        <LimitInput value={r.altText ?? ''} max={50} msg="대체텍스트(alt)는 50자 이내로 입력하세요." bad={!!err.alt} onChange={(altText) => set({ altText })} placeholder="접근성을 위해 이미지의 주요 내용을 입력하세요" className="w-full max-w-[480px]" />
      </div>
    </Cell></Line>
  );
  const uploadRow = (
    <Line><Cell label="이미지 불러오기" req err={fileErr || err.image}>
      <div><button type="button" className={BTN_PILL} onClick={() => fileRef.current?.click()}>이미지 파일 업로드</button>{fileInput}</div>
    </Cell></Line>
  );

  return (
    <>
      <Rows>
        <Line>
          <Cell label="배너 유형" req grow={2} basis={540}>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {BANNER_TYPES.map((t) => <Radio key={t.v} disabled={locked} checked={direct ? t.v === DIRECT : r.type === t.v} onChange={() => change(() => reset(t.v))}>{t.label}</Radio>)}
            </div>
          </Cell>
          <Cell label="배너 규격" req={r.type !== '위젯배너형'} err={err.size} narrow basis={314}>
            {r.type === '위젯배너형' && !r.detail ? <span className="text-[var(--ink4)]">TBD</span> : (
              <select aria-label="배너 규격" value={r.detail} disabled={locked || direct} onChange={(e) => set({ detail: e.target.value })}
                className={cn(SELECT_CLS, 'w-full max-w-[200px] disabled:bg-[var(--surface-sunken,#e8ecef)] disabled:text-[var(--ink4)]', err.size && ERR_INPUT)}>
                {!direct && <option value="" disabled>선택</option>}
                {sizes.map((s) => <option key={s} value={s} disabled={!direct && taken(s)}>{s}</option>)}
              </select>
            )}
          </Cell>
          <Cell label="사용 여부" req narrow basis={206}>
            <div className="flex gap-4"><Radio checked={r.useYn} onChange={() => set({ useYn: true })}>Y</Radio><Radio checked={!r.useYn} onChange={() => set({ useYn: false })}>N</Radio></div>
          </Cell>
        </Line>

        {direct && (
          <Line><Cell label="DS 배너 유형" req err={err.ds}>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={BTN_PILL} disabled={locked} onClick={() => setDs(true)}>{r.bannerType ? 'DS 배너 유형 변경' : 'DS 배너 유형 가져오기'}</button>
              {r.bannerType && <span>{dsBannerType(r.bannerType).name} ({dsBannerType(r.bannerType).desc})</span>}
            </div>
          </Cell></Line>
        )}
        {editing && <Line><Cell label="노출 위치">{row.loc.length ? row.loc.map((l) => <p key={l} className="leading-[22px]">{l}</p>) : '-'}</Cell></Line>}

        {direct && r.bannerType && (<>
          {([['title', '메인 타이틀', 'titleColor', 'titleBasic'], ['subtitle', '서브 타이틀', 'subColor', 'subBasic']] as const).map(([k, label, ck, bk]) => (
            <Line key={k}><Cell label={label} req={k === 'title'} err={k === 'title' ? err.title : null}>
              <div className="flex flex-wrap items-start gap-3">
                <LimitInput value={(r[k] ?? '').replace(/\n/g, ' ')} max={30} disabled={locked} bad={k === 'title' && !!err.title} msg={`${label}은 30자 이내로 입력하세요.`} onChange={(v) => set({ [k]: v })} placeholder={`${label}을 입력하세요`} className="w-full max-w-[480px]" />
                <ColorInput label={`${label} 색상`} value={r[ck] ?? ''} basic={r[bk]} base="#000000" baseName="black" disabled={locked} onChange={(v, b) => set({ [ck]: v, [bk]: b })} />
              </div>
            </Cell></Line>
          ))}
          <Line><Cell label="BG 컬러">
            <ColorInput label="BG 컬러" value={r.bgColor ?? ''} basic={r.bgBasic} base="#FFFFFF" baseName="white" disabled={locked} onChange={(v, b) => set({ bgColor: v, bgBasic: b, bgType: 'solid' })} />
          </Cell></Line>
          {uploadRow}
          <Line><Cell label="미리보기">
            <div className="space-y-3 py-2">
              <div className="inline-block rounded-[12px] border border-dashed border-[var(--ac)] bg-[#f1f2ff] p-3">
                <ComposedBanner width={336} height={sz ? Math.round((336 * sz.h) / sz.w) : 62} f={{ ...r, title: r.title || '입력한 메인 타이틀이 표시됩니다.', subtitle: r.subtitle || (r.title ? '' : '입력한 서브 타이틀이 표시됩니다.') }} />
              </div>
              <div className="text-[12px] leading-[20px] text-[var(--ink4)]">
                {img ? <p>파일명 : {fileName}</p> : <p>선택한 배너 이미지가 표시됩니다.</p>}
                <p>배너 규격 : {r.detail}</p>
                <p>폰트 : {dsBannerType(r.bannerType).font}</p>
                <p>권장 이미지 : {dsBannerType(r.bannerType).image}</p>
              </div>
            </div>
          </Cell></Line>
          {altRow}
          <Line><Cell label="AI 배너 생성">
            <div className="flex items-center gap-3">
              <AiBannerButton row={r} onPatch={set} images={images} disabled={locked} className="inline-flex h-[38px] items-center rounded-[6px] border border-[var(--ac)] bg-white px-4 text-[14px] font-semibold text-[var(--ac)] hover:bg-[#f1f2ff] disabled:cursor-not-allowed disabled:border-[var(--line2)] disabled:text-[var(--ink5)]" />
              <span className="text-[var(--ink4)]">AI 추천을 통해 배너를 생성하세요</span>
            </div>
          </Cell></Line>
        </>)}

        {!direct && (<>
          <TopMediaRows Row={MediaRow} lg altInRow media={r.topMedia} spec={sz ? `${sz.w} × ${sz.h} px` : 'TBD'} onChange={(topMedia) => set({ topMedia })}>
            {uploadRow}
            <Line><Cell label="미리보기" req>
              <div className="py-1">
                <button type="button" aria-label="이미지 파일 업로드" onClick={() => fileRef.current?.click()} style={{ width: pw, height: ph }}
                  className="grid place-items-center overflow-hidden rounded-[6px] border border-dashed border-[var(--line3)] bg-white text-[var(--ink5)] hover:border-[var(--ac)] hover:text-[var(--ac)]">
                  {img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt={r.altText ?? ''} className="h-full w-full object-contain" />
                    : <span className="flex flex-col items-center gap-2"><Plus className="h-7 w-7" /><span className="text-[12px] text-[var(--ink4)]">선택한 이미지가 표시됩니다.</span></span>}
                </button>
                <div className="mt-3 text-[12px] leading-[20px] text-[var(--ink4)]">
                  <p>업로드 된 파일명 : {fileName}</p>
                  <p>권장 규격 : {sz ? `${sz.w} × ${sz.h} px` : 'TBD'}</p>
                  <p>권장 형식 : JPG, PNG, WEBP</p>
                </div>
              </div>
            </Cell></Line>
          </TopMediaRows>
          {media && (
            <Line><Cell label="미리보기" err={err.media}>
              <div className="my-1 overflow-hidden rounded-[6px] border border-[var(--line3)] bg-white" style={{ width: pw, height: ph }}>{topMediaNode(media, 'h-full', 'p-4') ?? <div className="grid h-full place-items-center text-[12px] text-[var(--ink4)]">등록한 내용이 표시됩니다.</div>}</div>
            </Cell></Line>
          )}
          {altRow}
        </>)}
      </Rows>

      {ds && <DsTypePopup current={r.bannerType} onClose={() => setDs(false)} onApply={(id) => { setDs(false); if (r.bannerType) change(() => reset(DIRECT, id)); else reset(DIRECT, id); }} />}
      {ask && <CtDialog cancelLabel="취소" onCancel={() => setAsk(null)} onConfirm={() => { ask(); setAsk(null); }}
        message={<>배너 유형을 변경하시겠습니까?<span className="mt-2 block text-[14px] font-normal leading-[20px] text-[var(--ink2)]">변경 시 등록된 내용은 초기화됩니다.</span></>} />}
    </>
  );
}

export function BannerForm({ id = null, code, init, rows: initRows, images = [], promotions }: {
  id?: string | null; code?: string; init: Omit<BannerPayload, 'rows'>; rows: FormRow[]; images?: ImageAsset[]; promotions: PickItem[];
}) {
  const router = useRouter();
  const editing = !!id;
  const [v, setV] = React.useState(() => ({ ...init, start: toLocalInput(init.publishStart), end: toLocalInput(init.publishEnd), noEnd: editing && !!init.publishStart && !init.publishEnd }));
  const set = (p: Partial<typeof v>) => setV((c) => ({ ...c, ...p }));
  const keyRef = React.useRef(initRows.length);
  const [rows, setRows] = React.useState<Row[]>(() => initRows.map((r, key) => ({ ...r, key })));
  const [showErr, setShowErr] = React.useState(false);
  const [urlLeft, setUrlLeft] = React.useState(false); // URL 입력 종료 후 형식 검사
  const [pick, setPick] = React.useState(false);
  const [dlg, setDlg] = React.useState<null | 'save' | 'input' | 'leave' | 'same' | 'server' | 'big'>(null);
  const [busy, setBusy] = React.useState(false);
  const startLocked = editing && !!init.publishStart && new Date(init.publishStart).getTime() <= Date.now();

  // 변경 여부
  const snap = JSON.stringify([v, rows.map((r) => r.data)]);
  const snap0 = React.useRef(snap);
  const dirty = snap !== snap0.current;
  React.useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [dirty]);

  // 오류 — 기간 역전·URL 형식은 바로, 미입력은 저장을 누른 뒤
  const periodBad = !!v.start && !v.noEnd && !!v.end && v.end < v.start;
  const periodErr = periodBad ? '기간 설정이 올바르지 않습니다. 종료일이 시작일보다 빠를 수 없습니다.' : !v.start || (!v.noEnd && !v.end) ? '전시 기간을 설정하세요.' : null;
  const url = v.landingUrl.trim();
  const urlBad = v.landingType === 'direct' && !!url && !/^https?:\/\/\S/i.test(url);
  const landErr = v.landingType === 'none' ? null : v.landingType === 'direct' ? (!url ? '경로 상세를 입력하세요.' : urlBad ? 'http:// 또는 https://로 시작하는 URL을 입력하세요.' : null) : url ? null : '이동할 항목을 선택하세요.';
  const invalid = !v.title.trim() || !!periodErr || !!landErr || rows.some((r) => Object.keys(rowErrors(r.data)).length > 0);

  const payload = (): BannerPayload => ({ title: v.title, memo: v.memo, exposeYn: v.exposeYn, publishStart: startLocked ? init.publishStart : toIso(v.start), publishEnd: v.noEnd ? null : toIso(v.end), landingType: v.landingType, landingUrl: v.landingUrl, pageType: v.pageType, rows: rows.map((r) => r.data) });
  const onSave = () => {
    if (invalid) return setDlg('input');
    if (editing && !dirty) return setDlg('same');
    if (new Blob([JSON.stringify(payload())]).size > SAVE_MAX_BYTES) return setDlg('big');
    setDlg('save');
  };
  const save = async () => {
    setDlg(null); setBusy(true);
    try {
      const res = await saveBannerCampaign(id, payload());
      if (!res.ok) throw new Error();
      snap0.current = snap;
      router.push(`/admin/banner-campaigns/${res.id}?saved=banner`);
      router.refresh();
    } catch { setDlg('server'); setBusy(false); }
  };
  const leave = () => router.push(editing ? `/admin/banner-campaigns/${id}` : '/admin/banner-campaigns?back=1');
  const toFirstError = () => { setDlg(null); setShowErr(true); window.setTimeout(() => { const el = document.querySelector<HTMLElement>('[data-error]'); el?.scrollIntoView({ block: 'center' }); el?.querySelector<HTMLElement>('input:not([type=file]):not(:disabled),button:not(:disabled),select:not(:disabled)')?.focus({ preventScroll: true }); }, 60); };
  const what = LANDINGS.find((l) => l.v === v.landingType)?.label ?? '';
  const items = v.landingType === 'page' ? PAGES : v.landingType === 'product' ? PRODUCTS : promotions;
  const dtCls = cn(INPUT_CLS, 'w-[200px] px-3', ((showErr && periodErr) || periodBad) && ERR_INPUT);

  return (
    <div className="mt-8">
      <Sect title="기본 정보"><Rows>
        <Line><Cell label="배너 캠페인 ID">{editing ? <input value={code} disabled readOnly className={cn(INPUT_CLS, 'w-full')} /> : '저장 완료 후 시스템 자동 발급'}</Cell></Line>
        <Line><Cell label="배너 캠페인명" req err={showErr && !v.title.trim() ? '배너 캠페인명을 입력하세요.' : null}><LimitInput value={v.title} max={30} msg="배너 캠페인명을 최대 30자 이하로 입력하세요" bad={showErr && !v.title.trim()} onChange={(title) => set({ title })} placeholder="배너 캠페인명을 입력하세요" /></Cell></Line>
        <Line><Cell label="비고"><LimitInput value={v.memo} max={30} msg="비고를 30자 이하로 입력하세요" onChange={(memo) => set({ memo })} placeholder="비고를 입력하세요" /></Cell></Line>
      </Rows></Sect>

      <Sect title="전시 설정"><Rows><Line>
        <Cell label="전시 여부" req basis={300}><div className="flex gap-4"><Radio checked={v.exposeYn} onChange={() => set({ exposeYn: true })}>Y</Radio><Radio checked={!v.exposeYn} onChange={() => set({ exposeYn: false })}>N</Radio></div></Cell>
        <Cell label="전시 기간" req basis={680} err={periodBad || showErr ? periodErr : null}>
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="전시 시작 일시" type="datetime-local" step={600} value={v.start} disabled={startLocked} min={editing ? undefined : now10()} onChange={(e) => set({ start: e.target.value })}
              onBlur={() => { if (!editing && v.start && v.start < now10()) set({ start: now10() }); }} className={dtCls} />
            <span>-</span>
            <input aria-label="전시 종료 일시" type="datetime-local" step={600} value={v.end} disabled={v.noEnd} min={v.start || undefined} onChange={(e) => set({ end: e.target.value })} className={dtCls} />
            <Check checked={v.noEnd} onChange={(noEnd) => set({ noEnd, end: '' })}>종료일 없음</Check>
          </div>
        </Cell>
      </Line></Rows></Sect>

      <Sect title="랜딩 설정"><Rows>
        <Line>
          <Cell label="이동 경로" req basis={540}><div className="flex flex-wrap gap-x-4 gap-y-1">{LANDINGS.map((l) => <Radio key={l.v} checked={v.landingType === l.v} onChange={() => { setUrlLeft(false); set({ landingType: l.v, landingUrl: '', pageType: 'current' }); }}>{l.label}</Radio>)}</div></Cell>
          {v.landingType !== 'none' && (
            <Cell label="경로 상세" req basis={440} err={showErr || (urlLeft && urlBad) ? landErr : null}>
              {v.landingType === 'direct'
                ? <input aria-label="경로 상세 URL" value={v.landingUrl} maxLength={2000} placeholder="URL을 입력하세요" onFocus={() => setUrlLeft(false)} onBlur={() => setUrlLeft(true)} onChange={(e) => set({ landingUrl: e.target.value })} className={cn(INPUT_CLS, 'w-full', (showErr || (urlLeft && urlBad)) && landErr && ERR_INPUT)} />
                : <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={BTN_PILL} onClick={() => setPick(true)}>{what} 조회</button>
                    {v.landingUrl && <span className={GRAY_CHIP}><span className="break-all">{landingText(v.landingUrl)}</span><button type="button" aria-label="선택 해제" onClick={() => set({ landingUrl: '' })} className="text-[var(--ink3)] hover:text-[var(--ink)]"><X className="h-3.5 w-3.5" /></button></span>}
                  </div>}
            </Cell>
          )}
        </Line>
        <Line>
          {v.landingType !== 'none' && <Cell label="이동 방식" req basis={540}><div className="flex flex-wrap gap-x-4 gap-y-1">{MOVES.map((m) => <Radio key={m.v} disabled={v.landingType !== 'direct'} checked={v.pageType === m.v} onChange={() => set({ pageType: m.v })}>{m.label}</Radio>)}</div></Cell>}
          <Cell label="통계코드" req basis={440}><div className="flex items-center gap-3"><button type="button" className={BTN_PILL} disabled>통계코드 조회</button><span className="text-[var(--ink4)]">TBD</span></div></Cell>
        </Line>
      </Rows></Sect>

      <Sect title="유형 상세">
        <div className="space-y-8">
          {rows.map((r, i) => (
            <div key={r.key}>
              {(editing || rows.length > 1) && <h3 className="mb-3 text-[16px] font-bold leading-[24px] text-[var(--ink)]">배너 소재 {i + 1}</h3>}
              <BannerRowEditor row={r} showErr={showErr} siblings={rows} campaignTitle={v.title} images={images} editing={editing} onChange={(data) => setRows((c) => c.map((x) => (x.key === r.key ? { ...x, data } : x)))} />
              <div className="mt-3 flex justify-end gap-2">
                {i === rows.length - 1 && <button type="button" className={BTN_OUT} disabled={rows.length >= MAX_ROWS} onClick={() => setRows((c) => [...c, { key: keyRef.current++, data: emptyRow(), loc: [] }])}>배너유형 추가</button>}
                {i > 0 && !r.data.approved && <button type="button" className={cn(BTN_OUT, '!border-[#ed3b3e] !text-[#ed3b3e]')} onClick={() => setRows((c) => c.filter((x) => x.key !== r.key))}>배너 삭제</button>}
              </div>
            </div>
          ))}
        </div>
      </Sect>

      <div className="mt-10 flex justify-between">
        <button type="button" className={BTN_OUT} onClick={() => (dirty ? setDlg('leave') : leave())}>취소</button>
        <button type="button" className={BTN_PRI} disabled={busy} onClick={onSave}>저장</button>
      </div>

      {pick && <LandingPickPopup what={what} items={items} value={v.landingUrl} onClose={() => setPick(false)} onApply={(landingUrl) => { set({ landingUrl }); setPick(false); }} />}
      {dlg === 'input' && <CtDialog message="입력하지 않았거나 잘못 입력한 항목이 있습니다. 확인하세요." onConfirm={toFirstError} />}
      {dlg === 'same' && <CtDialog message="변경된 내용이 없습니다." onConfirm={() => setDlg(null)} />}
      {dlg === 'server' && <CtDialog message="일시적인 오류가 발생했습니다." onConfirm={() => setDlg(null)} />}
      {dlg === 'big' && <CtDialog message="등록한 파일 용량의 합이 너무 큽니다. 파일 용량이나 배너 소재 수를 줄이세요." onConfirm={() => setDlg(null)} />}
      {dlg === 'leave' && <CtDialog message="입력한 내용을 삭제하시겠습니까?" cancelLabel="취소" onCancel={() => setDlg(null)} onConfirm={() => { setDlg(null); leave(); }} />}
      {dlg === 'save' && <CtDialog message="배너 캠페인을 저장하시겠습니까?" cancelLabel="취소" onCancel={() => setDlg(null)} onConfirm={() => void save()} />}
    </div>
  );
}
