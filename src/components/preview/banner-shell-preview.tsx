import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// 배너형 코너 유형(껍데기) 미리보기 — 테이블 썸네일 · 코너 유형 상세 · 코너 추가 모달에서 '동일한' UI로 쓴다(2026-11-30 사용자 요청).
//  복수형(스와이프) = 인디케이터(1/N · 재생 · ‹ ›)를 배너 '안' 하단 좌측에 오버레이(빌더 BannerCarousel과 동일). 단수형 = 인디케이터 없음.
//  배너는 흰색이 아니라 컬러(그라데이션) 껍데기로 — 실제 소재·문구·랜딩은 배너 캠페인 관리에서 채운다.
export function BannerShellPreview({ multi = false, size = 'md' }: { multi?: boolean; size?: 'sm' | 'md' }) {
  const sm = size === 'sm';
  return (
    <div className={sm ? 'w-[190px]' : 'mx-auto w-full max-w-[320px]'}>
      <div
        className="relative flex w-full items-center gap-2 overflow-hidden rounded-[12px] bg-gradient-to-br from-[#eef0f6] to-[#e3e9f5] shadow-[0_2px_10px_rgba(20,22,40,0.08)]"
        style={{ aspectRatio: '353 / 132', paddingLeft: sm ? 10 : 16, paddingRight: sm ? 10 : 16 }}
      >
        <p className={cn('min-w-0 flex-1 font-bold leading-snug text-[#1a1a1a] [word-break:keep-all]', sm ? 'text-[10px]' : 'text-[14px]')}>배너 타이틀</p>
        <div className={cn('shrink-0 rounded-[8px] bg-gradient-to-br from-[#dfe3ea] to-[#cbd2e0]', sm ? 'h-9 w-9' : 'h-14 w-14')} />
        {/* 인디케이터 — 배너 '안' 하단 좌측(복수형만). 빌더 BannerCarousel과 동일 스타일(검정 반투명 알약). */}
        {multi && (
          <div className={cn(
            'pointer-events-none absolute z-10 flex items-center rounded-full bg-black/45 font-semibold text-white backdrop-blur-sm',
            sm ? 'bottom-1.5 left-2 gap-1 px-1.5 py-0.5 text-[8px]' : 'bottom-2.5 left-3 gap-1.5 px-2.5 py-1 text-[11px]',
          )}>
            <span className="tabular-nums tracking-tight">1/10</span>
            <Play className={sm ? 'h-2 w-2 fill-white' : 'h-3 w-3 fill-white'} />
            <span className={cn('bg-white/30', sm ? 'h-2 w-px' : 'h-3 w-px')} />
            <ChevronLeft className={sm ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
            <ChevronRight className={sm ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
          </div>
        )}
      </div>
    </div>
  );
}
