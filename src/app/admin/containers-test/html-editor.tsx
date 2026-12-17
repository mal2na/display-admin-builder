'use client';
// 코너 대표 이미지 'HTML 에디터' — 서식 툴바 + HTML 소스 보기(2026-12-17 사용자 요청, SB 코너 콘텐츠 설정 7).
import * as React from 'react';
import { AlignCenter, AlignLeft, Bold, Code, ImageIcon, Italic, Link2, ListOrdered, Underline } from 'lucide-react';
import { cn } from '@/lib/utils';
import { cleanHtml } from '@/lib/top-media';
import { RICH_CLASS } from '@/components/preview/top-media';

export function HtmlEditor({ value, onChange, readImage, onToast }: { value: string; onChange: (html: string) => void; readImage: (f: File) => Promise<string | null>; onToast: (m: string) => void }) {
  const box = React.useRef<HTMLDivElement | null>(null);
  const file = React.useRef<HTMLInputElement | null>(null);
  const range = React.useRef<Range | null>(null);
  const last = React.useRef<string | null>(null);
  const [src, setSrc] = React.useState<string | null>(null); // null = 편집 화면, 문자열 = HTML 소스
  const [link, setLink] = React.useState<string | null>(null);

  // 밖에서 값이 바뀐 경우(코너 콘텐츠 설정 불러오기 등)만 본문을 다시 그린다 — 입력 중에 그리면 커서가 튄다.
  React.useEffect(() => {
    if (src === null && box.current && value !== last.current) { box.current.innerHTML = cleanHtml(value); last.current = value; }
  }, [value, src]);
  React.useEffect(() => {
    const keep = () => { const s = getSelection(); if (s?.rangeCount && box.current?.contains(s.anchorNode)) range.current = s.getRangeAt(0).cloneRange(); };
    document.addEventListener('selectionchange', keep);
    return () => document.removeEventListener('selectionchange', keep);
  }, []);

  const emit = (html: string) => { const v = cleanHtml(html); last.current = v; onChange(v); };
  const exec = (cmd: string, arg?: string) => {
    if (!box.current) return;
    box.current.focus();
    if (range.current && box.current.contains(range.current.startContainer)) { const s = getSelection(); s?.removeAllRanges(); s?.addRange(range.current); }
    document.execCommand(cmd, false, arg);
    emit(box.current.innerHTML);
  };
  const applyLink = () => {
    const u = (link ?? '').trim();
    if (!/^https?:\/\/\S+$/i.test(u)) { onToast('https://로 시작하는 주소를 입력해 주세요.'); return; }
    if (!range.current || range.current.collapsed) { onToast('링크를 걸 문구를 먼저 선택해 주세요.'); return; }
    exec('createLink', u); setLink(null);
  };
  const btn = (label: string, icon: React.ReactNode, onClick: () => void, on = false) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={on} disabled={src !== null && label !== 'HTML 소스'} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={cn('grid h-8 w-8 place-items-center rounded-[6px] text-[var(--ink2)] hover:bg-white disabled:opacity-30', on && 'bg-white text-[var(--ac)]')}>{icon}</button>
  );
  const ic = 'h-4 w-4';
  const sep = <span className="mx-1 h-4 w-px bg-[var(--line3)]" />;
  return (
    <div className="overflow-hidden rounded-[8px] border border-[var(--line2)] bg-white">
      <div className="flex flex-wrap items-center gap-0.5 bg-[#f1f3f5] p-1">
        {btn('굵게', <Bold className={ic} />, () => exec('bold'))}
        {btn('기울임', <Italic className={ic} />, () => exec('italic'))}
        {btn('밑줄', <Underline className={ic} />, () => exec('underline'))}
        {sep}
        {btn('왼쪽 정렬', <AlignLeft className={ic} />, () => exec('justifyLeft'))}
        {btn('가운데 정렬', <AlignCenter className={ic} />, () => exec('justifyCenter'))}
        {btn('번호 목록', <ListOrdered className={ic} />, () => exec('insertOrderedList'))}
        {sep}
        {btn('링크', <Link2 className={ic} />, () => setLink(link === null ? '' : null), link !== null)}
        {btn('이미지', <ImageIcon className={ic} />, () => file.current?.click())}
        {sep}
        {btn('HTML 소스', <Code className={ic} />, () => { setLink(null); range.current = null; last.current = null; setSrc(src === null ? value : null); }, src !== null)}
      </div>
      {link !== null && (
        <div className="flex gap-1.5 border-b border-[var(--line)] p-2">
          <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } }} placeholder="https://" aria-label="링크 주소" className="h-[32px] min-w-0 flex-1 rounded-[6px] border border-[var(--line2)] px-2 text-[13px] focus:border-[var(--ac)] focus:outline-none" />
          <button type="button" onClick={applyLink} className="h-[32px] shrink-0 rounded-[6px] border border-[var(--line3)] px-3 text-[12px] font-semibold hover:bg-[var(--th)]">적용</button>
        </div>
      )}
      {src !== null
        ? <textarea value={src} onChange={(e) => { setSrc(e.target.value); emit(e.target.value); }} spellCheck={false} aria-label="HTML 소스" className="block h-[240px] w-full resize-y p-3 font-mono text-[12px] leading-[18px] focus:outline-none" />
        : <div ref={box} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="본문" onInput={(e) => emit(e.currentTarget.innerHTML)}
            onPaste={(e) => { const h = e.clipboardData.getData('text/html'); if (h) { e.preventDefault(); document.execCommand('insertHTML', false, cleanHtml(h)); } }}
            className={cn('h-[240px] overflow-auto p-3 text-[14px] leading-[20px] focus:outline-none empty:before:text-[#b3b9c0] empty:before:content-["본문을_입력하세요"]', RICH_CLASS)} />}
      <input ref={file} type="file" accept="image/png,image/jpeg,image/gif,image/bmp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; const url = f && await readImage(f); if (url) exec('insertImage', url); }} />
    </div>
  );
}
