'use client';
// 코너 대표 이미지의 HTML·로띠 렌더 — 빌더 입력칸과 좌측 미리보기가 같이 쓴다(2026-12-17).
import * as React from 'react';
import { cleanHtml, hasHtmlContent, type TopMedia } from '@/lib/top-media';

/** 로띠 재생 — light 빌드라 로띠 안의 스크립트(expression)는 실행되지 않는다. 재생에 실패하면 대체 이미지를 보여준다. */
export function LottieView({ data, loop = true, alt, fallbackUrl, cover, className }: { data: Record<string, unknown>; loop?: boolean; alt?: string | null; fallbackUrl?: string | null; cover?: boolean; className?: string }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => {
    let dead = false;
    let anim: { destroy: () => void } | null = null;
    setFailed(false);
    import('lottie-web/build/player/lottie_light').then((m) => {
      if (dead || !ref.current) return;
      // 플레이어가 넘겨받은 데이터를 직접 바꾸므로 복사본을 준다.
      anim = m.default.loadAnimation({ container: ref.current, renderer: 'svg', loop, autoplay: true, animationData: structuredClone(data), rendererSettings: { preserveAspectRatio: cover ? 'xMidYMid slice' : 'xMidYMid meet' } });
    }).catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; anim?.destroy(); };
  }, [data, loop, cover]);
  // eslint-disable-next-line @next/next/no-img-element
  if (failed && fallbackUrl) return <img src={fallbackUrl} alt={alt ?? ''} className={className} style={{ objectFit: 'cover' }} />;
  return <div ref={ref} role="img" aria-label={alt || '로띠 애니메이션'} className={className} />;
}

export const RICH_CLASS = 'break-words [&_a]:text-[#3617ce] [&_a]:underline [&_img]:h-auto [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5';

function HtmlView({ html, pad = 'px-[24px] pt-[24px]' }: { html: string; pad?: string }) {
  // 정리(DOMParser)는 브라우저에서만 되므로 마운트 뒤에 그린다.
  const [safe, setSafe] = React.useState('');
  React.useEffect(() => { setSafe(cleanHtml(html)); }, [html]);
  return <div className={`${pad} text-[14px] leading-[20px] text-[#060c1f] ${RICH_CLASS}`} dangerouslySetInnerHTML={{ __html: safe }} />;
}

/** HTML·로띠 방식이면 그 내용을, 아니면(이미지 방식·미등록) null — 호출부가 기존 이미지/자리표시자를 그린다. */
export function topMediaNode(m: TopMedia | null | undefined, ratioClass: string, htmlPad?: string): React.ReactNode | null {
  if (m?.mode === 'html' && hasHtmlContent(m.html)) return <HtmlView html={m.html!} pad={htmlPad} />;
  if (m?.mode === 'lottie' && m.lottie) return <LottieView data={m.lottie.data} loop={m.loop !== false} alt={m.lottieAlt} fallbackUrl={m.fallbackUrl} cover className={`block w-full overflow-hidden ${ratioClass}`} />;
  return null;
}
