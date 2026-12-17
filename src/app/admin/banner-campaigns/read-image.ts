// 배너 이미지 읽기(브라우저 전용) — 5MB까지 받고, 소재가 DB에 함께 저장되므로 큰 JPG·PNG·WEBP는 가로 1440px로 줄여 담는다.
//  파일 저장소가 정해지면 원본 업로드로 교체한다.
const MAX = 5 * 1024 * 1024;
const KEEP = 400 * 1024; // 이보다 작으면 원본 그대로
const WIDTH = 1440;
const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

/** 성공하면 { url }, 실패하면 화면에 보여줄 { error } */
export async function readBannerImage(f: File, direct: boolean): Promise<{ url?: string; error?: string }> {
  if (direct ? !/^image\/(png|svg\+xml)$/.test(f.type) : !/^image\/(jpeg|png|webp)$/.test(f.type)) {
    return { error: direct ? '배너 유형이 ’직접 만들기’면 PNG/SVG만 등록할 수 있습니다.' : 'JPG, PNG, WEBP 파일만 등록할 수 있습니다.' };
  }
  if (f.size > MAX) return { error: '5MB 이하의 파일만 등록할 수 있습니다.' };
  try {
    if (f.type === 'image/svg+xml' || f.size <= KEEP) return { url: await toDataUrl(f) };
    const bmp = await createImageBitmap(f);
    const k = Math.min(1, WIDTH / bmp.width);
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/webp', 0.88));
    return { url: await toDataUrl(out && out.size < f.size ? out : f) };
  } catch { return { error: '이미지를 읽지 못했습니다. 다른 파일로 시도하세요.' }; }
}
