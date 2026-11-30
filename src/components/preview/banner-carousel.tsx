'use client';

// 배너 캐러셀 (미리보기) — 한 배너형 코너의 여러 배너(복수형)를 노출.
//  · swipe: 좌우 수동 스와이프(스냅) + 인디케이터
//  · auto : 위 + 자동 슬라이드(intervalSec 간격, loop면 끝에서 처음으로)
//  1장이면 옵션과 무관하게 단일 노출. 실서비스에선 이 옵션대로 FO가 렌더한다.
//  배너 카드는 blocks.tsx에서 렌더해 items로 넘긴다(순환 import 방지).
//  인디케이터(현재/전체 · 재생/정지 · 이전/다음)는 배너 '안' 하단 좌측에 오버레이(복수형 · SB 29897-91572, 2026-11-30 사용자 요청).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BannerOptions } from '@/lib/banner-options';

export function BannerCarousel({ items, options }: { items: ReactNode[]; options: BannerOptions }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(options.mode === 'auto'); // 재생/정지(배너 안 ‖ 버튼)
  const count = items.length;

  // 현재 보이는 배너(스크롤 위치 기준)로 인디케이터를 갱신
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const w = el.clientWidth || 1;
    setActive(Math.round(el.scrollLeft / w));
  };

  const goTo = (i: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  };
  const prev = () => { const i = Math.max(0, active - 1); setActive(i); goTo(i); };
  const next = () => { const i = Math.min(count - 1, active + 1); setActive(i); goTo(i); };

  // 자동 슬라이드 — 재생 중 & 2장 이상일 때만. 간격마다 다음 장(끝이면 loop 여부에 따라 처음/정지).
  useEffect(() => {
    if (!playing || count < 2) return;
    const id = setInterval(() => {
      setActive((cur) => {
        const nx = cur + 1;
        if (nx >= count) {
          if (!options.loop) { setPlaying(false); return cur; } // 루프 아니면 마지막에서 정지
          goTo(0);
          return 0;
        }
        goTo(nx);
        return nx;
      });
    }, Math.max(1, options.intervalSec) * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, options.intervalSec, options.loop, count]);

  if (count === 0) return null;
  if (count === 1) return <>{items[0]}</>;

  return (
    <div className="relative">
      <div
        ref={scroller}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: 'none' }}
      >
        {/* 한 장씩 풀폭으로 — 옆 배너 안 비치고 '그 자리에서' 전환(2026-11-30 사용자 요청). */}
        {items.map((node, i) => (
          <div key={i} className="w-full shrink-0 snap-center">
            {node}
          </div>
        ))}
      </div>
      {/* 배너 안 하단 인디케이터 — 현재/전체 · 재생/정지 · 이전/다음(복수형) */}
      <div className="pointer-events-auto absolute bottom-3 left-4 z-10 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
        <span className="tabular-nums tracking-tight">{active + 1}/{count}</span>
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? '정지' : '재생'} className="grid h-4 w-4 place-items-center rounded-full hover:bg-white/20">
          {playing ? <Pause className="h-3 w-3 fill-white" /> : <Play className="h-3 w-3 fill-white" />}
        </button>
        <span className="h-3 w-px bg-white/30" />
        <button type="button" onClick={prev} aria-label="이전 배너" disabled={active === 0} className="grid h-4 w-4 place-items-center rounded-full hover:bg-white/20 disabled:opacity-40">
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <button type="button" onClick={next} aria-label="다음 배너" disabled={active === count - 1} className="grid h-4 w-4 place-items-center rounded-full hover:bg-white/20 disabled:opacity-40">
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
