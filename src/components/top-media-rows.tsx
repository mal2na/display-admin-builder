'use client';
// 이미지 업로드 · HTML 에디터 · 로띠 업로드 입력 행 — 빌더와 배너 캠페인 관리 공용(2026-12-17).
import * as React from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LottieView } from '@/components/preview/top-media';
import { HtmlEditor } from '@/components/html-editor';
import { parseLottie, TOP_MEDIA_LABEL, TOP_MEDIA_MAX_BYTES, type TopMedia, type TopMediaMode } from '@/lib/top-media';

// 인터랙티브 라디오 그룹(가로). SB의 ◉Y ○N, ○네이티브 ○상품… 등.
export function RadioRow<T extends string>({ options, value, onChange, lg }: { options: readonly T[]; value: T; onChange: (v: T) => void; lg?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
      {options.map((o) => {
        const on = o === value;
        return (
          <button key={o} type="button" onClick={() => onChange(o)} role="radio" aria-checked={on} className={cn('inline-flex items-center whitespace-nowrap text-[var(--ink2)]', lg ? 'gap-1.5 text-[14px]' : 'gap-1 text-[12px]')}>
            <span className={cn('grid h-3.5 w-3.5 place-items-center rounded-full border', on ? 'border-[var(--ac)] bg-[var(--ac)]' : 'border-[var(--line3)] bg-white')}>{on && <span className="h-1.5 w-1.5 rounded-full bg-white" />}</span>
            {o}
          </button>
        );
      })}
    </div>
  );
}

// 상단 이미지 드롭존 — 점선 테두리 + 가운데 '+'(클릭=로컬에서 불러오기). 이미지가 있으면 채워서 노출(SB Figma 30027-55149, 2026-11-30).
// square=정사각 업로드 칸(SB 메인형 카드 560×560 등 1:1 이미지 — 148px 고정, BO-AX Image Upload Narrow). 미지정은 와이드(배너·상단 이미지형 750×560).
export function ImageDropzone({ img, onPick, onClear, square, sm }: { img?: string; onPick: () => void; onClear?: () => void; square?: boolean; sm?: boolean }) {
  return (
    <div className={cn('relative', sm ? 'h-[80px] w-[80px]' : square ? 'h-[148px] w-[148px]' : 'h-[172px] w-full max-w-[340px]')}>
      <button type="button" onClick={onPick} title="클릭해 로컬에서 이미지 불러오기"
        className="group grid h-full w-full place-items-center overflow-hidden rounded-[6px] border border-dashed border-[var(--line3)] bg-white text-[var(--ink4)] transition hover:border-[var(--ac)] hover:bg-[var(--th)]">
        {img
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="코너 대표 이미지 미리보기" className="h-full w-full object-cover" />
          : <Plus className="h-7 w-7 text-[var(--ink4)] transition group-hover:text-[var(--ac)]" />}
      </button>
      {img && onClear && (
        <button type="button" onClick={onClear} title="이미지 제거"
          className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><X className="h-3.5 w-3.5" /></button>
      )}
    </div>
  );
}

// 코너 대표 이미지 작동 방식 — 이미지 업로드 / HTML 에디터 / 로띠 업로드(2026-12-17 사용자 요청). children = 기존 '이미지' 행(이미지 업로드일 때만 노출).
//  빌더(③ 코너 카드·바코드형·⑤ 대체 데이터)와 배너 캠페인 관리(이미지형)가 같이 쓴다. 행 모양은 화면마다 달라 Row로 받는다.
//  common = 작동 방식 바로 아래 항상 보이는 행 · altInRow = 대체 텍스트를 화면 쪽 행에서 받는 경우(안쪽 입력칸 숨김).
//  onToast가 없으면 안내 문구를 작동 방식 아래에 표시한다.
//  방식을 바꿔도 다른 방식에 입력한 값은 남는다.
export function TopMediaRows({ Row, media, onChange, onToast, common, altInRow, spec = '750 × 560 px', lg, children }: {
  Row: React.ComponentType<{ label: string; req?: boolean; children: React.ReactNode }>; media?: TopMedia | null; onChange: (m: TopMedia) => void; onToast?: (m: string) => void;
  common?: React.ReactNode; altInRow?: boolean; spec?: string; lg?: boolean; children: React.ReactNode;
}) {
  const m = media ?? {};
  const mode: TopMediaMode = m.mode ?? 'image';
  const set = (p: Partial<TopMedia>) => onChange({ ...m, ...p });
  const lottieRef = React.useRef<HTMLInputElement | null>(null);
  const fbRef = React.useRef<HTMLInputElement | null>(null);
  const [err, setErr] = React.useState('');
  const [note, setNote] = React.useState('');
  const warn = (t: string) => (onToast ? onToast(t) : setNote(t));
  const modes: TopMediaMode[] = ['image', 'html', 'lottie'];
  const readImage = (f: File) => new Promise<string | null>((res) => {
    setNote('');
    if (!/^image\/(png|jpeg|gif|bmp)$/.test(f.type)) { warn('JPG, JPEG, PNG, GIF, BMP 파일만 등록할 수 있습니다.'); return res(null); }
    if (f.size > TOP_MEDIA_MAX_BYTES) { warn('1MB 이하 이미지만 등록할 수 있습니다.'); return res(null); }
    const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsDataURL(f);
  });
  const onLottie = async (f?: File) => {
    if (!f) return;
    setErr('');
    try {
      if (!/\.json$/i.test(f.name)) throw new Error('JSON 파일만 등록할 수 있습니다.');
      if (f.size > TOP_MEDIA_MAX_BYTES) throw new Error('1MB 이하 파일만 등록할 수 있습니다.');
      set({ lottie: { name: f.name, size: f.size, data: parseLottie(await f.text()) } });
      onToast?.(`로띠 ‘${f.name}’ 적용`);
    } catch (e) { setErr(e instanceof Error ? e.message : '파일을 읽지 못했습니다.'); }
  };
  return (
    <>
      <Row label="작동 방식" req>
        <RadioRow lg={lg} options={modes.map((k) => TOP_MEDIA_LABEL[k])} value={TOP_MEDIA_LABEL[mode]} onChange={(v) => { setErr(''); setNote(''); set({ mode: modes.find((k) => TOP_MEDIA_LABEL[k] === v) }); }} />
        {note && <p role="alert" className="mt-1 text-[12px] leading-[18px] text-[var(--bad)]">{note}</p>}
      </Row>
      {common}
      {mode === 'image' && children}
      {mode === 'html' && (
        <Row label="본문" req>
          <HtmlEditor value={m.html ?? ''} onChange={(html) => set({ html })} readImage={readImage} onToast={warn} />
          <p className="mt-2 text-[12px] leading-[18px] text-[var(--ink4)]">스크립트와 외부 삽입 코드는 자동으로 제거됩니다.</p>
        </Row>
      )}
      {mode === 'lottie' && (<>
        <Row label="로띠 파일" req>
          <div className="flex flex-col gap-2">
            <div className="relative h-[172px] w-full max-w-[340px]">
              <button type="button" onClick={() => lottieRef.current?.click()} title="클릭해 로컬에서 로띠 파일 불러오기" className="group grid h-full w-full place-items-center overflow-hidden rounded-[6px] border border-dashed border-[var(--line3)] bg-white transition hover:border-[var(--ac)] hover:bg-[var(--th)]">
                {m.lottie ? <LottieView data={m.lottie.data} loop={m.loop !== false} alt={m.lottieAlt} className="h-[170px] w-full" /> : <Plus className="h-7 w-7 text-[var(--ink4)] transition group-hover:text-[var(--ac)]" />}
              </button>
              {m.lottie && <button type="button" onClick={() => set({ lottie: null })} title="로띠 파일 제거" className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white hover:bg-black/70"><X className="h-3.5 w-3.5" /></button>}
            </div>
            <input ref={lottieRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void onLottie(f); }} />
            {m.lottie && <p className="break-all text-[12px] leading-[18px] text-[var(--ink3)]">{m.lottie.name} ({Math.max(1, Math.round(m.lottie.size / 1024))}KB)</p>}
            {err && <p role="alert" className="text-[12px] leading-[18px] text-[var(--bad)]">{err}</p>}
            {!altInRow && <input value={m.lottieAlt ?? ''} maxLength={100} onChange={(e) => set({ lottieAlt: e.target.value || null })} placeholder="대체 텍스트를 입력하세요" className="h-[38px] w-full max-w-[340px] rounded-[6px] border border-[var(--line2)] bg-white px-3 text-[13px] focus:border-[var(--ac)] focus:outline-none" />}
            <div className="text-[12px] leading-[18px] text-[var(--ink4)]">
              <p>권장 규격 : {spec}</p>
              <p>업로드 형식 : JSON, 1MB 이하</p>
            </div>
          </div>
        </Row>
        <Row label="반복 재생" req>
          <RadioRow lg={lg} options={['Y', 'N'] as const} value={m.loop === false ? 'N' : 'Y'} onChange={(v) => set({ loop: v === 'Y' })} />
        </Row>
        <Row label="대체 이미지" req>
          <ImageDropzone square img={m.fallbackUrl ?? undefined} onPick={() => fbRef.current?.click()} onClear={m.fallbackUrl ? () => set({ fallbackUrl: null }) : undefined} />
          <input ref={fbRef} type="file" accept="image/png,image/jpeg,image/gif,image/bmp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; const url = f && await readImage(f); if (url) set({ fallbackUrl: url }); }} />
          <p className="mt-2 text-[12px] leading-[18px] text-[var(--ink4)]">로띠가 재생되지 않을 때 노출됩니다.</p>
        </Row>
      </>)}
    </>
  );
}
