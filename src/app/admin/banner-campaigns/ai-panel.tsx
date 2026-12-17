'use client';
// AI 배너 생성 — 우측 AI 레일의 대화형 어시스턴트. 직접 만들기 배너의 문구·색·이미지를 초안으로 채운다.
import { useEffect, useId, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { useAiRail } from '@/components/ai-rail-context';
import type { ImageAsset } from '@/components/asset-picker-modal';
import { generateComposeDraft, refineComposeDraft, AI_EXAMPLES, AI_REFINE_SUGGESTIONS } from './ai-compose';
import { ComposedBanner } from './composed-banner';
import { sizeOf, type BannerRowData } from './banner-model';

type AiMsg = { role: 'user' | 'ai'; text: string };

// 우측 플로팅 AI 어시스턴트 — 대화하며 초안을 이어서 다듬는다(히스토리 누적).
// 각 요청은 현재 배너(row)에 델타로 반영되고, 좌측 상단에 라이브 미리보기.
function AiAssistantPanel({ open, onClose, row, messages, onSend, busy = false, engine = null }: {
  open: boolean; onClose: () => void; row: BannerRowData; messages: AiMsg[]; onSend: (text: string) => void; busy?: boolean; engine?: 'ai' | 'rules' | null;
}) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, busy, open]);
  if (!open) return null;
  const send = (t: string) => { const v = t.trim(); if (!v || busy) return; onSend(v); setInput(''); };
  const sz = sizeOf(row.detail) ?? { w: 672, h: 124 };
  const pv = { w: 300, h: Math.round((300 * sz.h) / sz.w), label: `${sz.w}×${sz.h}` };
  const started = messages.length > 0;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white">
      {/* 헤더 */}
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50"><Sparkles className="h-3.5 w-3.5 text-indigo-600" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800">
            AI 배너 어시스턴트
            {engine === 'ai' && <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600">실제 AI</span>}
            {engine === 'rules' && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-500">데모</span>}
          </p>
          <p className="text-[10px] text-slate-400">대화하며 이어서 다듬어요 · 텍스트는 아래 탭에서 직접 수정</p>
        </div>
        <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="닫기"><X className="h-4 w-4" /></button>
      </div>

      {/* 라이브 미리보기 */}
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="mx-auto w-fit rounded-xl bg-white p-2 ring-1 ring-slate-100">
          <ComposedBanner f={row} width={pv.w} height={pv.h} preview />
        </div>
        <p className="mt-1 text-center text-[10px] text-slate-400">현재 초안 · {pv.label}</p>
      </div>

      {/* 대화 히스토리 */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
        {!started ? (
          <div className="space-y-3 py-2">
            <p className="text-[12px] leading-relaxed text-slate-500">만들고 싶은 배너를 설명해 주세요. 만든 뒤엔 <b className="text-slate-600">“배경 더 밝게”, “CTA를 예약으로”</b>처럼 이어서 다듬을 수 있어요.</p>
            <div className="flex flex-wrap gap-1.5">
              {AI_EXAMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => send(ex)}
                  className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600">{ex}</button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            m.role === 'user' ? (
              <div key={i} className="flex justify-end">
                <span className="max-w-[80%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-1.5 text-[12px] text-white">{m.text}</span>
              </div>
            ) : (
              <div key={i} className="flex items-start gap-1.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50"><Sparkles className="h-3 w-3 text-indigo-500" /></span>
                <span className="max-w-[80%] rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-1.5 text-[12px] text-slate-700">{m.text}</span>
              </div>
            )
          ))
        )}
        {busy && (
          <div className="flex items-center gap-1.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50"><Sparkles className="h-3 w-3 animate-pulse text-indigo-500" /></span>
            <span className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm bg-slate-100 px-3 py-2 text-[12px] text-slate-400">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
            </span>
          </div>
        )}
      </div>

      {/* 후속 다듬기 제안 + 입력 */}
      <div className="border-t border-slate-100 px-3 py-2.5">
        {started && (
          <div className="mb-2 flex flex-wrap gap-1">
            {AI_REFINE_SUGGESTIONS.map((sug) => (
              <button key={sug} type="button" onClick={() => send(sug)}
                className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600">{sug}</button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 focus-within:border-indigo-400">
          <input value={input} disabled={busy} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(input); } }}
            placeholder={busy ? '생성 중…' : started ? '이어서 다듬기 — 예: 배경 더 밝게' : '어떤 배너를 만들까요?'} className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400 disabled:opacity-60" />
          <button type="button" onClick={() => send(input)} disabled={!input.trim() || busy}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400" aria-label="보내기"><Send className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

export function AiBannerButton({ row, onPatch, images, disabled, className }: { row: BannerRowData; onPatch: (p: Partial<BannerRowData>) => void; images: ImageAsset[]; disabled?: boolean; className: string }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMsgs, setAiMsgs] = useState<AiMsg[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiEngine, setAiEngine] = useState<'ai' | 'rules' | null>(null);
  const rail = useAiRail();
  const railId = useId();

  // AI 배너 생성(스펙 4-6)이 반영하는 '이미지' — 라이브러리에서 프롬프트 키워드와 가장 많이 겹치는 소재를 고른다.
  //  매칭이 없으면 건드리지 않는다(무작위 이미지 강제 X). 첫 생성 때만, 아직 이미지가 없을 때만.
  const pickAiImage = (text: string): string | undefined => {
    if (!images.length) return undefined;
    const toks = text.toLowerCase().split(/[^0-9a-z가-힣]+/).filter((t) => t.length >= 2);
    if (!toks.length) return undefined;
    let best: { url: string; score: number } | null = null;
    for (const im of images) {
      const hay = `${im.name} ${im.alt ?? ''}`.toLowerCase();
      const score = toks.reduce((n, t) => n + (hay.includes(t) ? 1 : 0), 0);
      if (score > 0 && (!best || score > best.score)) best = { url: im.url, score };
    }
    return best?.url;
  };

  // AI 어시스턴트 — 서버(/api/ai-banner)에 요청. 키가 있으면 실제 Claude, 없으면 규칙기반 폴백.
  // 첫 요청 = 생성(generate), 이후 = 현재 초안 기준 수정(refine). 히스토리 누적.
  const aiSend = async (text: string) => {
    if (aiBusy) return;
    const first = aiMsgs.length === 0;
    setAiMsgs((m) => [...m, { role: 'user', text }]);
    setAiBusy(true);
    // 스펙 4-6: AI는 문구·BG 컬러뿐 아니라 '이미지'도 반영 → 첫 생성 때 이미지가 비어있으면 라이브러리에서 제안.
    const addImage = (patch: Partial<BannerRowData>): Partial<BannerRowData> => {
      if (first && !row.rightImageUrl && !patch.rightImageUrl) {
        const url = pickAiImage(text);
        if (url) return { ...patch, rightImageUrl: url, imageName: url.split('/').pop() };
      }
      return patch;
    };
    const apply = (p: Partial<BannerRowData>) => {
      const q = { ...addImage(p) };
      if (q.title) q.title = q.title.slice(0, 30);
      if (q.subtitle) q.subtitle = q.subtitle.slice(0, 30);
      if (q.bgColor) q.bgType = 'solid'; // BG 컬러는 단색 하나만 쓴다
      for (const k of ['badgeText', 'badgeColor', 'ctaText', 'ctaColor', 'bgColor2'] as const) delete q[k]; // 시안에 없는 요소
      onPatch({ ...q, ...(q.titleColor ? { titleBasic: false } : {}), ...(q.subColor ? { subBasic: false } : {}), ...(q.bgColor ? { bgBasic: false } : {}) });
    };
    const current = {
      title: row.title, subtitle: row.subtitle, bgColor: row.bgColor, bgColor2: row.bgColor2, bgType: row.bgType,
      titleColor: row.titleColor, subColor: row.subColor, titleSize: row.titleSize, align: row.align,
      imagePos: row.imagePos, imgSize: row.imgSize, badgeText: row.badgeText, badgeColor: row.badgeColor, ctaText: row.ctaText, ctaColor: row.ctaColor,
    };
    try {
      const res = await fetch('/api/ai-banner', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: text, mode: first ? 'generate' : 'refine', current }),
      });
      if (!res.ok) throw new Error('api');
      const data = await res.json();
      if (data?.patch && typeof data.patch === 'object') apply(data.patch as Partial<BannerRowData>);
      setAiEngine(data?.engine === 'ai' ? 'ai' : 'rules');
      setAiMsgs((m) => [...m, { role: 'ai', text: data?.summary || '반영했어요.' }]);
    } catch {
      // 네트워크 실패 → 클라이언트 규칙기반으로라도 동작
      const fb = first ? { patch: generateComposeDraft(text), summary: `“${text}” 컨셉으로 초안을 만들었어요.` } : refineComposeDraft(text, row);
      apply(fb.patch);
      setAiEngine('rules');
      setAiMsgs((m) => [...m, { role: 'ai', text: fb.summary }]);
    } finally {
      setAiBusy(false);
    }
  };

  // 어시스턴트는 페이지 안이 아니라 우측 AI Communicator 레일에 렌더한다(열려 있는 동안 콘텐츠를 꽂음).
  useEffect(() => {
    if (!rail) return;
    if (aiOpen) {
      rail.setRail(railId, <AiAssistantPanel open row={row} messages={aiMsgs} onSend={aiSend} onClose={() => setAiOpen(false)} busy={aiBusy} engine={aiEngine} />);
    } else {
      rail.setRail(railId, null);
    }
    return () => rail.setRail(railId, null);
    // row·aiMsgs·busy·engine이 바뀌면 레일 콘텐츠를 갱신해 최신으로 유지
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiOpen, row, aiMsgs, aiBusy, aiEngine]);

  return <button type="button" disabled={disabled} onClick={() => setAiOpen(true)} className={className}>AI 추천</button>;
}
