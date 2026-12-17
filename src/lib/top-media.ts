// 코너 대표 이미지 작동 방식 — 이미지 업로드 · HTML 에디터 · 로띠 업로드(2026-12-17 사용자 요청).
//  저장 = preview.topMedia. '이미지 업로드'의 이미지는 기존대로 preview.bannerImageUrl이 갖는다. 방식을 바꿔도 다른 방식의 값은 지우지 않는다.
export type TopMediaMode = 'image' | 'html' | 'lottie';
export type LottieFile = { name: string; size: number; data: Record<string, unknown> };
export type TopMedia = {
  mode?: TopMediaMode;
  html?: string | null;
  lottie?: LottieFile | null;
  lottieAlt?: string | null;
  loop?: boolean;              // 미설정 = 반복(Y)
  fallbackUrl?: string | null; // 로띠가 재생되지 않을 때의 대체 이미지
};
export const TOP_MEDIA_LABEL: Record<TopMediaMode, string> = { image: '이미지 업로드', html: 'HTML 에디터', lottie: '로띠 업로드' };
// 코너 콘텐츠가 DB에 함께 저장돼 파일을 크게 받을 수 없다 — 임시 기준. 파일 저장소·용량 정책 확정 시 교체.
export const TOP_MEDIA_MAX_BYTES = 1024 * 1024;

/** 운영자가 입력한 HTML에서 스크립트·외부 삽입 코드를 뺀다. 브라우저 전용(DOMParser). */
export function cleanHtml(html: string): string {
  const d = new DOMParser().parseFromString(html, 'text/html');
  d.querySelectorAll('script,iframe,object,embed,style,link,meta,base,form,svg,math,template').forEach((n) => n.remove());
  d.querySelectorAll('*').forEach((n) => Array.from(n.attributes).forEach((a) => {
    const isUrl = /^(href|src|action|formaction|xlink:href|srcset)$/i.test(a.name);
    if (/^on/i.test(a.name) || (isUrl && !/^(https?:|\/|#|mailto:|tel:|data:image\/(png|jpe?g|gif|bmp);)/i.test(a.value.trim()))) n.removeAttribute(a.name);
  }));
  return d.body.innerHTML;
}
/** 글자나 이미지가 하나라도 있는지 — 빈 태그(<p><br></p>)만 남은 본문은 미입력으로 본다. */
export function hasHtmlContent(html?: string | null): boolean {
  return !!html && (/<img\b/i.test(html) || html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() !== '');
}

// 로띠 속성의 x가 문자열이면 스크립트(expression)다.
function hasExpression(o: unknown): boolean {
  if (!o || typeof o !== 'object') return false;
  const r = o as Record<string, unknown>;
  return (typeof r.x === 'string' && 'k' in r) || Object.values(r).some(hasExpression);
}
/** 로띠 JSON 검사 — 문제가 있으면 운영자에게 보여줄 문구로 throw 한다. */
export function parseLottie(text: string): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let d: any;
  try { d = JSON.parse(text); } catch { throw new Error('JSON 형식이 올바르지 않습니다.'); }
  if (!d || !Array.isArray(d.layers) || !d.w || !d.h || !d.fr || d.op == null) throw new Error('로띠 파일이 아닙니다. 로띠로 내보낸 JSON 파일을 등록해 주세요.');
  if (hasExpression(d)) throw new Error('스크립트가 포함된 로띠는 등록할 수 없습니다.');
  if (Array.isArray(d.assets) && d.assets.some((a: { p?: string }) => a?.p && !/^data:image\//.test(a.p))) throw new Error('이미지가 파일 밖에 있는 로띠입니다. 이미지를 포함해 다시 내보내 주세요.');
  return d;
}

/** 저장 검증 — 선택한 방식의 필수값만 본다. 이미지 방식은 호출부가 bannerImageUrl로 판정한다. */
export function topMediaIssues(m: TopMedia, what = '코너 대표 이미지'): string[] {
  if (m.mode === 'html') return hasHtmlContent(m.html) ? [] : [`${what} 본문을 입력하세요`];
  if (m.mode !== 'lottie') return [];
  const out: string[] = [];
  if (!m.lottie) out.push(`${what} 로띠 파일을 등록하세요`);
  if (!m.lottieAlt?.trim()) out.push(`${what} 로띠 대체 텍스트를 입력하세요`);
  if (!m.fallbackUrl) out.push(`${what} 로띠 대체 이미지를 등록하세요`);
  return out;
}

// ── 배너 캠페인 유형상세 행(typeDetails[]) — 이미지형(업로드형)만 작동 방식을 갖는다. 직접 만들기(리스트형)로 바꾸면 값은 남고 쓰이지 않는다.
type BannerMediaRow = { type?: string; imageUrl?: string; rightImageUrl?: string; altText?: string; topMedia?: TopMedia | null };
/** 이 행이 실제로 쓰는 HTML·로띠 소재. 이미지 방식이거나 직접 만들기면 null. 대체 텍스트는 행의 altText를 쓴다. */
export function bannerMedia(r?: BannerMediaRow | null): TopMedia | null {
  if (!r?.topMedia || r.type === '리스트형' || r.type === '텍스트형') return null;
  return r.topMedia.mode === 'html' || r.topMedia.mode === 'lottie' ? { ...r.topMedia, lottieAlt: r.altText ?? null } : null;
}
/** 정지 이미지만 그릴 수 있는 곳(목록 썸네일·빌더 배너)용 — 로띠는 대체 이미지, HTML은 이미지 없음. */
export function bannerStillUrl(r?: BannerMediaRow | null): string {
  const m = bannerMedia(r);
  if (m) return m.mode === 'lottie' ? m.fallbackUrl ?? '' : '';
  return r?.imageUrl || r?.rightImageUrl || '';
}
