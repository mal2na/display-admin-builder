import { Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// 배너형 코너 유형(껍데기) 미리보기 — 테이블 썸네일 · 코너 유형 상세 · 코너 추가 모달에서 '동일한' UI로 쓴다(2026-11-30 사용자 요청).
//  SB ✅Release 29527-68931(단수형)·69161(복수형) 정합(2026-12-02 사용자): 좌측 Title(볼드)+SubTitle(회색) 영문 코드, 우측 Image 박스.
//  복수형(스와이프) = 인디케이터(‹ 1/N ❚❚ ›)를 타이틀 아래 인라인(라이트)으로. 단수형 = 인디케이터 없음.
//  배너는 흰색이 아니라 컬러(그라데이션) 껍데기로 — 실제 소재·문구·랜딩은 배너 캠페인 관리에서 채운다.
export function BannerShellPreview({ multi = false, size = 'md' }: { multi?: boolean; size?: 'sm' | 'md' }) {
  const sm = size === 'sm';
  return (
    <div className={sm ? 'w-[190px]' : 'mx-auto w-full max-w-[320px]'}>
      <div
        className="flex w-full items-center gap-2 overflow-hidden rounded-[12px] bg-gradient-to-br from-[#eef0f6] to-[#e3e9f5] shadow-[0_2px_10px_rgba(20,22,40,0.08)]"
        style={{ aspectRatio: '353 / 132', paddingLeft: sm ? 10 : 16, paddingRight: sm ? 10 : 16 }}
      >
        <div className="min-w-0 flex-1">
          <p className={cn('font-bold leading-snug text-[#1a1a1a] [word-break:keep-all]', sm ? 'text-[10px]' : 'text-[14px]')}>Title</p>
          <p className={cn('leading-snug text-[#8b949e] [word-break:keep-all]', sm ? 'text-[9px]' : 'text-[12px]')}>SubTitle</p>
          {/* 복수형 인디케이터 — SB: 타이틀 아래 인라인(라이트) ‹ 1/N ❚❚ ›. */}
          {multi && (
            <div className={cn('flex items-center font-semibold text-[#697582]', sm ? 'mt-1 gap-0.5 text-[8px]' : 'mt-2 gap-1 text-[11px]')}>
              <ChevronLeft className={sm ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
              <span className="tabular-nums tracking-tight">1/3</span>
              <Pause className={cn('fill-current', sm ? 'h-2 w-2' : 'h-2.5 w-2.5')} />
              <ChevronRight className={sm ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} />
            </div>
          )}
        </div>
        <div className={cn('grid shrink-0 place-items-center rounded-[8px] bg-gradient-to-br from-[#dfe3ea] to-[#cbd2e0] font-medium text-[#9aa3b2]', sm ? 'h-9 w-9 text-[6px]' : 'h-14 w-14 text-[9px]')}>Image</div>
      </div>
    </div>
  );
}
