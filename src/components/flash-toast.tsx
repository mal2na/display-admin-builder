'use client';
// 화면 이동 뒤 한 번 띄우는 토스트 — ?saved=template 같은 쿼리를 보고 띄운 뒤 주소에서 지운다(SB v0.41 PG558 10-3 '저장 완료 토스트', 2026-12-14).
import * as React from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

const MESSAGES: Record<string, string> = { template: '템플릿이 저장되었습니다.', container: '컨테이너가 저장되었습니다.', banner: '배너 캠페인이 저장되었습니다.' };

export function FlashToast() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const key = sp.get('saved');
  const [msg, setMsg] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!key || !MESSAGES[key]) return;
    setMsg(MESSAGES[key]);
    router.replace(pathname, { scroll: false });
    const t = setTimeout(() => setMsg(null), 2400);
    return () => clearTimeout(t);
  }, [key, pathname, router]);
  if (!msg) return null;
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[90] -translate-x-1/2">
      <div className="rounded-[8px] bg-[var(--toast-bg)] px-4 py-2.5 text-[13px] text-white shadow-[var(--dlg-shadow)]">{msg}</div>
    </div>
  );
}
