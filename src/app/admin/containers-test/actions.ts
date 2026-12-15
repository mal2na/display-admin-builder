'use server';

// 전시화면 관리 (테스트) — 템플릿 추가. 실제 Template 을 생성하고 테스트 빌더로 이동한다(2026-10-21).
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createCornerInstanceFromTypeId, createBenefitCornerInstance, createHomeCornerInstance } from '../templates/actions';
import { effectiveZone } from '@/lib/display-taxonomy';
import { benefitTypes } from '@/lib/benefit-corner-types';

export async function addTestTemplate(containerId: string, formData: FormData) {
  // 템플릿명·조건그룹은 더 이상 모달에서 받지 않는다 — 빌더(템플릿 기본 정보)에서 설정한다(2026-11-06).
  //  바로 생성하고 빌더로 진입하므로 기본값으로 채운다.
  //  SB v0.41 PG558: 진입 시 모든 입력값 Default — 템플릿명은 빈 값, 전시 여부 N(2026-12-14). DB 컬럼이 필수라 빈 문자열로 둔다.
  const name = String(formData.get('name') ?? '').trim();
  const conditionGroup = String(formData.get('conditionGroup') ?? '').trim() || '로그인';

  const template = await prisma.template.create({
    data: {
      containerId,
      name,
      conditionGroup,
      isDefault: false,
      displayOn: false,
      status: 'DRAFT',
      version: 1,
    },
  });
  revalidatePath(`/admin/containers-test/c/${containerId}`);
  redirect(`/admin/containers-test/t/${template.id}?new=1`);
}

// 코너 추가 — 코너 유형 관리의 코너(들)를 TemplateCorner 로 템플릿에 배치(실제 DB).
export async function addCornersToTemplate(templateId: string, cornerIds: string[]) {
  if (!cornerIds.length) return;
  const agg = await prisma.templateCorner.aggregate({ where: { templateId }, _max: { order: true } });
  let order = (agg._max.order ?? -1) + 1;
  for (const cornerId of cornerIds) {
    const exists = await prisma.templateCorner.findUnique({ where: { templateId_cornerId: { templateId, cornerId } } });
    if (exists) continue;
    await prisma.templateCorner.create({ data: { templateId, cornerId, order } });
    order += 1;
  }
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}

// 코너 추가(코너 유형 연동) — 등록된 코너 유형(카탈로그) 각각에서 새 Corner 껍데기를 생성해 템플릿에 배치(2026-10-28 사용자 요청).
//  '전시화면 관리'와 '코너 유형 관리'를 연동: 불러오기 목록이 카탈로그와 1:1. 내용은 빌더에서 채운다.
export async function addCornersFromTypes(templateId: string, cornerTypeIds: string[], zone?: 'personal' | 'dynamic' | 'semi' | 'fixed') {
  if (!cornerTypeIds.length) return;
  // 신규 코너는 '무조건 맨 아래'에 이어 붙이고, Fixed/Dynamic으로 새 밴드를 만들지 않는다 —
  //  마지막 코너의 '효과적 존'(저장값 없으면 유형에서 파생)을 그대로 물려받아 같은 밴드로 이어지게 한다(2026-11-05 사용자 요청).
  //  기존 코너는 zone이 NULL이라 런타임에 파생되므로, 신규 코너에는 그 파생 결과를 명시적으로 저장해 밴드가 끊기지 않게 한다.
  const last = await prisma.templateCorner.findFirst({
    where: { templateId }, orderBy: { order: 'desc' },
    select: { order: true, zone: true, corner: { select: { cornerType: true, recSource: true } } },
  });
  const inheritedZone = last ? effectiveZone(last.zone, last.corner?.cornerType, last.corner?.recSource) : 'dynamic';
  let order = (last?.order ?? -1) + 1;
  // 생성한 코너 id를 반환해 빌더가 '새로 추가한 코너로 포커스'할 수 있게 한다(2026-11-05 사용자 요청).
  const createdCornerIds: string[] = [];
  const benefitByLibId = new Map(benefitTypes().map((t) => [`benefit-${t.typeId}`, t]));
  for (const typeId of cornerTypeIds) {
    // 혜택형(파생 카탈로그, id='benefit-CYH…')은 DB CornerType가 없으므로 benefitMap에서 직접 생성.
    const bt = benefitByLibId.get(typeId);
    // 홈형 추천카드(id='home-title-card'·'home-card')도 DB CornerType가 없는 파생 유형 → 전용 생성(2026-11-30 사용자 스펙).
    const homeLayout = typeId === 'home-title-card' ? '타이틀 + 추천 카드' : typeId === 'home-card' ? '추천 카드' : null;
    const corner = bt ? await createBenefitCornerInstance(bt.mid, bt.layout)
      : homeLayout ? await createHomeCornerInstance(homeLayout)
      : await createCornerInstanceFromTypeId(typeId);
    // zone 지정 시(픽스/개인화/운영 영역에서 등록) 그 영역으로, 없으면 마지막 코너의 존 상속.
    await prisma.templateCorner.create({ data: { templateId, cornerId: corner.id, order, zone: zone ?? inheritedZone } });
    createdCornerIds.push(corner.id);
    order += 1;
  }
  revalidatePath(`/admin/containers-test/t/${templateId}`);
  return createdCornerIds;
}

// 코너명 수정 — 빌더 '① 코너 정보'의 코너명 편집을 실제 저장(Corner.name). 2026-11-05 사용자 요청(데모 → 실제).
export async function renameCorner(templateId: string, cornerId: string, name: string) {
  const n = name.trim();
  if (!n) throw new Error('코너명을 입력하세요.');
  await prisma.corner.update({ where: { id: cornerId }, data: { name: n } });
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}

// 코너 순서 변경 — 밴드 간 드래그앤드롭의 순서 저장(TemplateCorner.order, 테스트 경로 revalidate).
export async function reorderTestCorners(templateId: string, orderedTemplateCornerIds: string[]) {
  if (!orderedTemplateCornerIds.length) return;
  await prisma.$transaction(
    orderedTemplateCornerIds.map((id, i) => prisma.templateCorner.update({ where: { id }, data: { order: i } })),
  );
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}

// 전시 존(밴드) 지정 — Fixed/Dynamic/Semi-fixed 밴드 사이로 드래그했을 때 이동한 밴드의 존으로 저장.
export async function setTestCornerZone(templateId: string, templateCornerId: string, zone: 'personal' | 'dynamic' | 'semi' | 'fixed') {
  await prisma.templateCorner.update({ where: { id: templateCornerId }, data: { zone } });
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}

// 개인화 영역(1-1~1-3) 슬롯 등록 저장 — Template.personalSlots(JSON 문자열). 2026-11-23.
export async function savePersonalSlots(templateId: string, json: string) {
  await prisma.template.update({ where: { id: templateId }, data: { personalSlots: json } });
  // revalidate 하지 않음 — 저장 중 리렌더로 입력 끊김 방지(초안처럼 조용히 저장). 다음 로드시 반영.
}

// 빌더 코너 콘텐츠 저장 — 운영자가 채운 preview(불러온 컴포넌트·코너 타이틀·상단 이미지·옵션 등)를
//  TemplateCorner.contentJson(JSON 문자열)에 저장한다. 페이지를 이동했다 돌아와도 유지(2026-12-04 사용자).
//  revalidate 하지 않음 — 저장 중 리렌더로 입력/불러오기 흐름이 끊기지 않게 조용히 저장(savePersonalSlots와 동일). 다음 로드 시 반영.
export async function saveTestCornerContent(templateCornerId: string, json: string) {
  await prisma.templateCorner.update({ where: { id: templateCornerId }, data: { contentJson: json } });
}

// 빌더 코너 콘텐츠 '부분' 저장 — contentJson의 최상위 키만 병합한다(preview · recSource · fallback).
//  수급 방식·폴백만 바꿨을 때 preview를 통째로 덮어쓰지 않고 그 키만 저장하기 위함(2026-12-09 사용자: 설정 전부 자동 저장).
export async function patchTestCornerContent(templateCornerId: string, patch: Record<string, unknown>) {
  const row = await prisma.templateCorner.findUnique({ where: { id: templateCornerId }, select: { contentJson: true } });
  let cur: Record<string, unknown> = {};
  try { const v = row?.contentJson ? JSON.parse(row.contentJson) : null; if (v && typeof v === 'object' && !Array.isArray(v)) cur = v; } catch { /* 깨진 JSON이면 새로 쓴다 */ }
  await prisma.templateCorner.update({ where: { id: templateCornerId }, data: { contentJson: JSON.stringify({ ...cur, ...patch }) } });
}

// 코너 노출 토글 저장 — TemplateCorner.visible. 새로고침해도 숨김 상태 유지(2026-12-09).
export async function setTestCornerVisible(templateCornerId: string, visible: boolean) {
  await prisma.templateCorner.update({ where: { id: templateCornerId }, data: { visible } });
}

// 초기화 — 빌더에서 담거나 바꾼 내용(contentJson: 미리보기·수급 방식·폴백·개인화 기준)과 숨김을 지워 코너를 처음 불러온 상태로 되돌린다.
//  코너 배치·순서·이름·고정은 건드리지 않는다. 하단 '초기화' 확인창에서만 호출(2026-12-09 사용자).
export async function resetTestCornerContent(templateCornerIds: string[]) {
  if (templateCornerIds.length === 0) return;
  await prisma.templateCorner.updateMany({ where: { id: { in: templateCornerIds } }, data: { contentJson: null, visible: true } });
}

// 코너 삭제 — 템플릿에서 코너 배치(TemplateCorner)만 제거. 코너 유형 관리의 원본 코너는 남는다.
export async function removeCornerFromTemplate(templateId: string, templateCornerId: string) {
  await prisma.templateCorner.delete({ where: { id: templateCornerId } });
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}

// 템플릿 복사 — 코너 배치까지 통째로 복사해 같은 Container 에 생성(테스트 경로 revalidate).
export async function duplicateTestTemplate(containerId: string, templateId: string) {
  const src = await prisma.template.findUnique({
    where: { id: templateId },
    include: { templateCorners: { orderBy: { order: 'asc' } } },
  });
  if (!src) throw new Error('복사할 템플릿을 찾을 수 없습니다.');
  await prisma.template.create({
    data: {
      containerId,
      name: `${src.name} (복사본)`,
      conditionGroup: src.conditionGroup,
      isDefault: false,
      memo: src.memo,
      displayOn: src.displayOn,
      startAtOnApproval: src.startAtOnApproval,
      startAt: src.startAt,
      endAt: src.endAt,
      status: 'DRAFT',
      version: 1,
      templateCorners: { create: src.templateCorners.map((tc) => ({ cornerId: tc.cornerId, order: tc.order, visible: tc.visible })) },
    },
  });
  revalidatePath(`/admin/containers-test/c/${containerId}`);
}

// 템플릿 기본 정보 저장 — 빌더 '임시 저장'·'저장'(SB v0.41 PG558 4-1~4-7, 10-2·10-3). 2026-12-14.
//  기본 템플릿 Y면 같은 컨테이너의 다른 템플릿 기본 지정을 해제하고 컨테이너 기본 템플릿으로 지정한다.
//  (SB: 교체는 컨테이너 승인 완료 시 반영 — 컨테이너 승인 흐름이 아직 없어 저장 시점에 반영한다.)
export async function saveBuilderTemplateMeta(templateId: string, meta: {
  name: string; conditionGroup: string; isDefault: boolean; startAt: string | null; endAt: string | null;
  startAtOnApproval: boolean; displayOn: boolean; memo: string | null;
}) {
  const current = await prisma.template.findUnique({ where: { id: templateId }, select: { containerId: true } });
  if (!current) throw new Error('Template을 찾을 수 없습니다.');
  const toDate = (v: string | null) => { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
  await prisma.template.update({
    where: { id: templateId },
    data: {
      name: meta.name.trim().slice(0, 30),
      conditionGroup: meta.conditionGroup || '로그인',
      memo: meta.memo?.trim() ? meta.memo.trim().slice(0, 100) : null,
      displayOn: meta.displayOn,
      startAtOnApproval: meta.startAtOnApproval,
      startAt: meta.startAtOnApproval ? null : toDate(meta.startAt),
      endAt: toDate(meta.endAt),
      isDefault: meta.isDefault,
    },
  });
  if (meta.isDefault) {
    await prisma.$transaction([
      prisma.template.updateMany({ where: { containerId: current.containerId, id: { not: templateId } }, data: { isDefault: false } }),
      prisma.container.update({ where: { id: current.containerId }, data: { defaultTemplateId: templateId } }),
    ]);
  }
  revalidatePath(`/admin/containers-test/c/${current.containerId}`);
  revalidatePath(`/admin/containers-test/t/${templateId}`);
}
