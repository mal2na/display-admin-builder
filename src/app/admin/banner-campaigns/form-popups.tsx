'use client';
// 배너 캠페인 등록·수정에서 여는 팝업 — DS 배너 유형 가져오기(PG502-PU01) · 경로 상세 조회(페이지/상품/프로모션).
import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TABLE_CLS, TBODY_TR_CLS, THEAD_TR_CLS } from '@/components/ops-ui';
import { BTN_OUT, BTN_PRI, CtPopup, EmptyRow, INPUT_CLS } from '../containers-test/ct-ui';
import { ComposedBanner } from './composed-banner';
import { REGISTERED_DS_BANNER_TYPES } from './ds-banner-types';
import { DIRECT_SIZE, landingId, type PickItem } from './banner-model';

/** DS 포털에 등록된 유형을 한 건씩 넘겨 보고 적용한다. 이미 적용된 유형이면 [적용] 비활성. */
export function DsTypePopup({ current, onClose, onApply }: { current?: string; onClose: () => void; onApply: (id: string) => void }) {
  const types = REGISTERED_DS_BANNER_TYPES;
  const [i, setI] = React.useState(() => Math.max(0, types.findIndex((t) => t.id === current)));
  const t = types[i];
  const arrow = 'grid h-9 w-9 shrink-0 place-items-center rounded-[6px] text-[var(--ink)] hover:bg-white disabled:cursor-not-allowed disabled:text-[var(--ink5)] disabled:hover:bg-transparent';
  return (
    <CtPopup title="DS 배너 유형 가져오기" width={720} onClose={onClose}
      footer={<><button type="button" className={BTN_OUT} onClick={onClose}>취소</button><button type="button" className={BTN_PRI} disabled={!t || t.id === current} onClick={() => t && onApply(t.id)}>적용</button></>}>
      <div className="relative flex h-[360px] items-center justify-center gap-2 rounded-[8px] border border-[var(--line2)] bg-[var(--th)] px-2">
        {t ? (<>
          <button type="button" aria-label="이전 배너 유형" className={arrow} disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft className="h-5 w-5" /></button>
          <div className="grid flex-1 place-items-center">
            <div className="rounded-[12px] border border-dashed border-[var(--ac)] bg-white p-3">
              <ComposedBanner f={{ ...t.locked, bgColor: '#FFFFFF', titleColor: '#000000', subColor: '#697582', title: '입력한 메인 타이틀이 표시됩니다.', subtitle: '입력한 서브 타이틀이 표시됩니다.' }} width={520} height={Math.round((520 * 124) / 672)} />
            </div>
          </div>
          <button type="button" aria-label="다음 배너 유형" className={arrow} disabled={i >= types.length - 1} onClick={() => setI(i + 1)}><ChevronRight className="h-5 w-5" /></button>
          <p className="absolute bottom-4 right-5 text-[13px] text-[var(--ink2)]"><span className="text-[var(--ac)]">{i + 1}</span> / {types.length}</p>
        </>) : <p className="text-[14px] text-[var(--ink4)]">가져올 수 있는 배너 유형이 없습니다.</p>}
      </div>
      {t && (
        <div className="mt-4 text-[13px] leading-[20px] text-[var(--ink4)]">
          <p className="text-[16px] font-semibold leading-[24px] text-[var(--ink)]">{t.name}</p>
          <p className="mb-1 text-[var(--ink)]">{t.desc}</p>
          <p>배너 규격 : {DIRECT_SIZE}</p>
          <p>폰트 : {t.font}</p>
          <p>권장 이미지 : {t.image}</p>
        </div>
      )}
    </CtPopup>
  );
}

/** 이동할 항목 1건 선택 — 종료·미전시 항목은 보여주되 선택할 수 없다. 공통 조회 팝업 연동 전까지의 자체 팝업. */
export function LandingPickPopup({ what, items, value, onClose, onApply }: { what: string; items: PickItem[]; value: string; onClose: () => void; onApply: (v: string) => void }) {
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState(landingId(value));
  const k = q.trim().toLowerCase();
  const list = items.filter((x) => !k || x.name.toLowerCase().includes(k) || x.id.toLowerCase().includes(k));
  const picked = items.find((x) => x.id === sel);
  return (
    <CtPopup title={`${what} 조회`} width={720} onClose={onClose}
      footer={<><button type="button" className={BTN_OUT} onClick={onClose}>취소</button><button type="button" className={BTN_PRI} disabled={!picked} onClick={() => picked && onApply(`${picked.name} (${picked.id})`)}>적용</button></>}>
      <input autoFocus value={q} maxLength={50} onChange={(e) => setQ(e.target.value)} placeholder={`${what} ID 또는 ${what}명을 입력하세요`} className={cn(INPUT_CLS, 'mb-4 w-full')} />
      <div className="max-h-[380px] overflow-y-auto">
        <table className={TABLE_CLS}>
          <thead className="sticky top-0 z-[1]"><tr className={THEAD_TR_CLS}><th className="w-[56px] text-center">선택</th><th className="text-left">{what} ID</th><th className="text-left">{what}명</th><th className="text-left">구분</th><th className="text-left">비고</th></tr></thead>
          <tbody>
            {list.length === 0 ? <EmptyRow colSpan={5}>조회 결과가 없습니다.</EmptyRow> : list.map((x) => (
              <tr key={x.id} onClick={() => !x.off && setSel(x.id)} className={cn(TBODY_TR_CLS, x.off ? '!text-[var(--ink5)]' : 'cursor-pointer')}>
                <td className="text-center"><input type="radio" name="landing-pick" disabled={!!x.off} checked={sel === x.id} onChange={() => setSel(x.id)} className="h-4 w-4 accent-[var(--ac)]" /></td>
                <td className="break-all">{x.id}</td><td>{x.name}</td><td>{x.kind}</td><td>{x.off ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CtPopup>
  );
}
