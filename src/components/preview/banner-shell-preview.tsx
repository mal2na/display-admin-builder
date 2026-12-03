import { Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// 배너형 코너 유형(껍데기) 미리보기 — 코너 유형 관리 목록 썸네일·코너 유형 상세·코너 추가(불러오기)·빌더(불러오기 전) 공통.
//  SB ✅Release 30439-18405(단수형)·30367-9752(복수형) 정합(2026-12-03 사용자 요청):
//   컨테이너 = 단색 bg #e2eaf4 + border-2 #eef2f8 · rounded 28 · items-center justify-between · 비율 353×111 고정(aspect-ratio).
//   여백·이미지는 폭 기준 상대값(%)이라 어느 폭에서 렌더되든 353:111 비율·레이아웃이 유지된다(2026-12-03 사용자: 둘 다 이 비율).
//    패딩 pt14/pb15/pl27/pr28(=350 기준 4%/4.3%/7.7%/8%) · 이미지 78(=22%) 정사각 bg #d4deed rounded 2.
//   좌 텍스트 = Title(Bold #1a1a1a 13) + SubTitle(Regular #8a93a6 12), gap 4.
//   복수형 = 텍스트 묶음 아래 gap 12로 Pagination(‹ 1/3 ❚❚ ›) — 1=#060c1f(solid), /·3=#6c7691(subtle), 12 SemiBold tracking -0.48.
//   sm(목록 썸네일)은 폰트·라운드만 축소(비율·구조 동일). 실제 소재·문구·랜딩은 배너 캠페인 관리에서 채운다.
export function BannerShellPreview({ multi = false, size = 'md' }: { multi?: boolean; size?: 'sm' | 'md' }) {
  const sm = size === 'sm';
  return (
    <div className={sm ? 'w-[190px]' : 'mx-auto w-full max-w-[358px]'}>
      <div
        className={cn('flex w-full items-center justify-between overflow-hidden border-2 border-[#eef2f8] bg-[#e2eaf4] pb-[4.3%] pl-[7.7%] pr-[8%] pt-[4%]', sm ? 'rounded-[16px]' : 'rounded-[28px]')}
        style={{ aspectRatio: '353 / 111' }}
      >
        {/* 좌 — 텍스트 묶음(+ 복수형 페이지네이션) */}
        <div className={cn('flex min-w-0 flex-col items-start', sm ? 'gap-[5px]' : 'gap-[12px]')}>
          <div className={cn('flex min-w-0 flex-col items-start', sm ? 'gap-[2px]' : 'gap-[4px]')}>
            <p className={cn('font-bold leading-snug text-[#1a1a1a] [word-break:keep-all]', sm ? 'text-[10px]' : 'text-[13px]')}>Title</p>
            <p className={cn('leading-snug text-[#8a93a6] [word-break:keep-all]', sm ? 'text-[9px]' : 'text-[12px]')}>SubTitle</p>
          </div>
          {/* 복수형 인디케이터 — SB 30367-9752: ‹ 1/3 ❚❚ ›. 1=solid, /·3=subtle. */}
          {multi && (
            <div className={cn('flex items-center', sm ? 'h-3 gap-0.5' : 'h-4 gap-1')}>
              <ChevronLeft className={cn('shrink-0 text-[#6c7691]', sm ? 'h-3 w-3' : 'h-4 w-4')} />
              <span className={cn('flex items-center font-semibold tabular-nums tracking-[-0.48px]', sm ? 'gap-[1px] text-[9px]' : 'gap-[2px] text-[12px]')}>
                <span className="text-[#060c1f]">1</span>
                <span className="text-[#6c7691]">/</span>
                <span className="text-[#6c7691]">3</span>
              </span>
              <Pause className={cn('shrink-0 fill-current text-[#6c7691]', sm ? 'h-2 w-2' : 'h-2.5 w-2.5')} />
              <ChevronRight className={cn('shrink-0 text-[#6c7691]', sm ? 'h-3 w-3' : 'h-4 w-4')} />
            </div>
          )}
        </div>
        {/* 우 — 이미지 박스(폭의 22% 정사각 = 350 기준 78) */}
        <div className={cn('grid aspect-square w-[22%] shrink-0 place-items-center rounded-[2px] bg-[#d4deed] font-normal text-[#9fa9c0]', sm ? 'text-[6px]' : 'text-[8px]')}>Image</div>
      </div>
    </div>
  );
}
