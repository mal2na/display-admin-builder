'use client';

import { useRef, useState } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';

// 메타 태그 정보 (SEO/GEO) — 컨테이너 등록 폼의 검색/SNS 설정 섹션.
//  저장 매핑: 검색 엔진 노출 여부→metaUse, title→ogSiteName, description→metaDescription,
//  keyword→searchTags, og:title→ogTitle, og:description→ogDescription, og:image→ogImage.
const INPUT = 'h-[38px] w-full rounded-[6px] border border-[var(--line2)] bg-white px-3.5 text-[14px] text-[var(--ink)] outline-none placeholder:text-[var(--ink4)] focus:border-[var(--ac)] disabled:bg-[var(--th)] disabled:text-[var(--ink4)]';
const AUTO_TITLE = '{페이지명} | {사이트명}';

function AiButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full border border-[var(--ac)] px-3 text-[12px] font-semibold text-[var(--ac)] hover:bg-[var(--ac2)] disabled:border-[var(--line2)] disabled:text-[var(--ink4)] disabled:hover:bg-transparent">
      <Sparkles className="h-3 w-3" /> AI 추천
    </button>
  );
}
function DirectCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[13px] text-[var(--ink2)]">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-[15px] w-[15px] accent-[var(--ac)]" /> 직접 입력
    </label>
  );
}

export function SeoGeoFields() {
  const [expose, setExpose] = useState(true);
  const [titleDirect, setTitleDirect] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [ogTitleDirect, setOgTitleDirect] = useState(false);
  const [ogTitle, setOgTitle] = useState('');
  const [ogDesc, setOgDesc] = useState('');
  const [keywords, setKeywords] = useState<string[]>(['혜택', '이벤트']);
  const [draft, setDraft] = useState('');
  const [ogImageSource, setOgImageSource] = useState<'site' | 'direct'>('site');
  const [ogImage, setOgImage] = useState('');
  const [ogImageName, setOgImageName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const addKw = (raw: string) => {
    const t = raw.trim().replace(/,$/, '').trim();
    if (!t) return;
    setKeywords((p) => (p.includes(t) ? p : [...p, t]));
  };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setOgImageName(f.name);
    const reader = new FileReader();
    reader.onload = () => setOgImage(String(reader.result));
    reader.readAsDataURL(f);
  };

  // 라벨 셀 / 서브행 셀 공통
  const LabelCell = ({ children }: { children: React.ReactNode }) => (
    <div className="flex w-[120px] shrink-0 items-center bg-[var(--th)] px-4 text-[14px] font-medium text-[var(--ink2)]">{children}</div>
  );
  const FieldLabel = ({ children }: { children: React.ReactNode }) => (
    <div className="flex w-[130px] shrink-0 items-center px-4 text-[14px] text-[var(--ink2)]">{children}</div>
  );

  return (
    <div className="divide-y divide-[var(--line2)] rounded-[8px] border border-[var(--line2)]">
      {/* 저장용 hidden */}
      <input type="hidden" name="metaUse" value={expose ? '사용' : '미사용'} />
      <input type="hidden" name="ogSiteName" value={titleDirect ? title : ''} />
      <input type="hidden" name="metaDescription" value={desc} />
      <input type="hidden" name="searchTags" value={keywords.join(' ')} />
      <input type="hidden" name="ogTitle" value={ogTitleDirect ? ogTitle : ''} />
      <input type="hidden" name="ogDescription" value={ogDesc} />
      <input type="hidden" name="ogImage" value={ogImage} />

      {/* 검색 엔진 노출 여부 */}
      <div className="flex min-h-[52px] items-stretch">
        <LabelCell>검색 엔진 노출 여부</LabelCell>
        <div className="flex items-center gap-5 px-4 py-3">
          {(['Y', 'N'] as const).map((v) => (
            <label key={v} className="flex cursor-pointer items-center gap-1.5 text-[14px] text-[var(--ink)]">
              <input type="radio" name="__seoExpose" checked={expose === (v === 'Y')} onChange={() => setExpose(v === 'Y')} className="h-[15px] w-[15px] accent-[var(--ac)]" /> {v}
            </label>
          ))}
        </div>
      </div>

      {/* 검색 설정 */}
      <div className="flex items-stretch">
        <LabelCell>검색 설정</LabelCell>
        <div className="flex-1 divide-y divide-[var(--line2)]">
          {/* title */}
          <div className="flex items-center">
            <FieldLabel>title</FieldLabel>
            <div className="flex flex-1 items-center gap-2 py-2.5 pr-4">
              <input className={INPUT} value={titleDirect ? title : ''} onChange={(e) => setTitle(e.target.value)}
                placeholder={AUTO_TITLE} disabled={!titleDirect} />
              <DirectCheck checked={titleDirect} onChange={(v) => { setTitleDirect(v); if (!v) setTitle(''); }} />
              <AiButton disabled={!titleDirect} onClick={() => setTitle('SKT 혜택 | SKT 통합 사이트')} />
            </div>
          </div>
          {/* description */}
          <div className="flex items-center">
            <FieldLabel>description</FieldLabel>
            <div className="flex flex-1 items-center gap-2 py-2.5 pr-4">
              <input className={INPUT} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="검색 결과에 노출할 설명을 입력하세요" />
              <AiButton onClick={() => setDesc('매일 새로워지는 맞춤 혜택을 한 곳에서 확인하세요.')} />
            </div>
          </div>
          {/* keyword */}
          <div className="flex items-center">
            <FieldLabel>keyword</FieldLabel>
            <div className="flex flex-1 items-center gap-2 py-2.5 pr-4">
              <div className="flex min-h-[38px] flex-1 flex-wrap items-center gap-1.5 rounded-[6px] border border-[var(--line2)] bg-white px-2 py-1">
                {keywords.map((k) => (
                  <span key={k} className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--th)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink2)]">
                    {k}
                    <button type="button" onClick={() => setKeywords((p) => p.filter((x) => x !== k))} aria-label={`${k} 삭제`} className="text-[var(--ink3)] hover:text-[var(--ink)]"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                <input value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addKw(draft); setDraft(''); } }}
                  onBlur={() => { if (draft.trim()) { addKw(draft); setDraft(''); } }}
                  placeholder={keywords.length ? '' : '키워드를 쉼표(,) 또는 Enter로 구분하여 입력하세요'}
                  className="min-w-[160px] flex-1 border-0 bg-transparent px-1 text-[13px] outline-none placeholder:text-[var(--ink4)]" />
              </div>
              <AiButton onClick={() => setKeywords((p) => Array.from(new Set([...p, '혜택', '홈', '추천', '멤버십'])))} />
            </div>
          </div>
        </div>
      </div>

      {/* SNS 공유 설정 */}
      <div className="flex items-stretch">
        <LabelCell>SNS 공유 설정</LabelCell>
        <div className="flex-1 divide-y divide-[var(--line2)]">
          {/* og:title */}
          <div className="flex items-center">
            <FieldLabel>og:title</FieldLabel>
            <div className="flex flex-1 items-center gap-2 py-2.5 pr-4">
              <input className={INPUT} value={ogTitleDirect ? ogTitle : ''} onChange={(e) => setOgTitle(e.target.value)}
                placeholder={AUTO_TITLE} disabled={!ogTitleDirect} />
              <DirectCheck checked={ogTitleDirect} onChange={(v) => { setOgTitleDirect(v); if (!v) setOgTitle(''); }} />
              <AiButton disabled={!ogTitleDirect} onClick={() => setOgTitle('혜택 홈 | SKT')} />
            </div>
          </div>
          {/* og:description */}
          <div className="flex items-center">
            <FieldLabel>og:description</FieldLabel>
            <div className="flex flex-1 items-center gap-2 py-2.5 pr-4">
              <input className={INPUT} value={ogDesc} onChange={(e) => setOgDesc(e.target.value)} placeholder="SNS 공유 시 노출할 설명을 입력하세요" />
              <AiButton onClick={() => setOgDesc('고객님을 위한 맞춤 혜택 홈')} />
            </div>
          </div>
          {/* og:image */}
          <div className="flex items-start">
            <FieldLabel>og:image</FieldLabel>
            <div className="flex flex-1 items-start gap-4 py-3 pr-4">
              <div className="flex flex-col gap-2 pt-1">
                {(['site', 'direct'] as const).map((s) => (
                  <label key={s} className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[14px] text-[var(--ink)]">
                    <input type="radio" name="__ogImageSource" checked={ogImageSource === s} onChange={() => setOgImageSource(s)} className="h-[15px] w-[15px] accent-[var(--ac)]" />
                    {s === 'site' ? '사이트 대표 이미지' : '직접 등록'}
                  </label>
                ))}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
              <button type="button" disabled={ogImageSource !== 'direct'} onClick={() => fileRef.current?.click()}
                className={cn('flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[8px] border border-dashed border-[var(--line2)] text-[var(--ink4)] hover:border-[var(--ac)]',
                  ogImageSource !== 'direct' && 'cursor-not-allowed opacity-50 hover:border-[var(--line2)]')}>
                {ogImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ogImage} alt="og:image" className="h-full w-full rounded-[8px] object-cover" />
                ) : <Plus className="h-5 w-5" />}
              </button>
              <div className="space-y-0.5 pt-1 text-[12px] text-[var(--ink3)]">
                <p>업로드된 파일명 : {ogImageName || '-'}</p>
                <p>권장 규격 : 1200 × 630px</p>
                <p>권장 형식 : JPG, JPEG, PNG</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
