// 코너 유형 공용 타입·미리보기 — 레거시 코너 유형 관리(corner-type-manager) 삭제 후 지금 화면이 쓰는 부분만 남김(2026-12-14).
//  CornerTypeRow·EMPTY_CORNER_TYPE·cornerRowPreview = 혜택형 코너 미리보기(benefit-corner-preview), ProductOption 등 = 빌더·카탈로그.
import { type PreviewCorner } from '@/components/preview/blocks';
import { compositionToPreviewCorner } from '@/components/preview/composition-preview';
import { defaultComposition } from '@/lib/display-taxonomy';

// 등록된 코너 유형(코너 유형 관리 = 마스터)의 (코너유형·컴포넌트·배열) 조합. 등록 폼 ②③을 이걸로 좁힌다.
export type RegisteredCombo = { baseCategory: string; componentType: string | null; typeDetail: string | null; bigBanner?: boolean };
// 배너 캠페인 후보 — 스와이프형 코너 유형에서 '배너 묶기'로 선택(랜딩 URL은 캠페인에서 끌어옴).
export type BannerCampaignOption = { id: string; title: string; linkUrl: string | null; imageUrl: string | null; size: string | null };
// 상품/혜택 후보 — 상품형·혜택형 코너 유형에서 '상품 담기'로 선택(BSS 혜택 브랜드 + 디바이스·단말). 랜딩 URL은 담은 뒤 수동 편집.
export type ProductOption = { key: string; title: string; brand: string; imageUrl: string | null; price: string | null; badge: string | null; category?: string; landing?: string; size?: string; cta?: string };

// 전시화면관리(빌더)에서 실제로 만들어진 코너 유형 조합. 등록 폼의 선택지를 이걸로 제한한다.
export type BuiltCornerOption = {
  cornerType: string; // 빌더에서 만들어진 cornerType (CORNER_TYPES 중 하나)
  details: string[]; // 그 유형으로 실제 만들어진 유형 상세(layoutDetail) 목록
  allowEmpty: boolean; // 유형 상세 없이(null) 만들어진 코너가 있으면 true → "선택 안 함" 허용
};

export type CornerTypeRow = {
  id: string;
  typeId: string;
  name: string;
  used?: boolean; // 적용 화면(이 유형으로 만든 코너) 유무 — 미사용은 메인 목록에서 숨김(2026-11-18). 백업(?edit=1)은 전부 노출.
  baseCategory: string;
  componentType: string | null;
  typeDetail: string | null;
  bigBanner: boolean;
  componentLayoutMode: string; // 지정형 | 고정형
  markupId: string | null;
  layout: string | null;
  description: string | null;
  channels: string;
  platforms: string;
  active: boolean;
  useMainTitle: boolean;
  useSubTitle: boolean;
  useMinItems: boolean;
  useMaxItems: boolean;
  useNoDisplay: boolean;
  useMoreButton: boolean;
  useBadge: boolean;
  useBarcode: boolean; // 멤버십 바코드 옵션 — 혜택형 세로형(상단 이미지형)에서 On/Off(2026-11-19)
  presetDesignId?: string | null; // SB 프리셋 설계 ID — 미리보기를 설계도 그대로 렌더(2026-11-19)
  useImage: boolean;
  usePrice: boolean;
  useDesc: boolean;
  priceSpec?: string | null; // 상품형 — 상품 카테고리별 가격 노출 규격 JSON({카테고리:[가격필드]})
  // 타입-레벨 기본값(빌더 상속)
  defaultMinItems: number | null;
  defaultMaxItems: number | null;
  defaultSortStrategy: string | null;
  defaultRecSource: string | null; // 기본 추천 수급 방식 (상품형·개인화 추천형)
  defaultMoreButton: boolean;
  defaultMoreButtonLabel: string | null;
  // 정의(거버넌스) 기본값 — 코너 유형이 '코너가 무엇인가'를 정의(2026-09-29)
  defaultMainTitle: string | null;
  defaultSubTitle: string | null;
  defaultSubTitleIcon: string | null;
  defaultCardShape: string | null;
  defaultBannerOptions: string | null;
  cvmFields: string; // 고객정보 연동 필드 keys csv
  composition: string | null; // 컴포넌트 조합(JSON: CompositionBlock[]). null이면 절차적 scaffold 폴백.
  userCustomizable?: boolean;
  userMinItems?: number | null;
  userMaxItems?: number | null;
  sampleImageUrl: string | null;
  status: string;
  rejectReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  workingVersion?: number;
  liveVersion?: number | null;
  liveAt?: string | null;
  createdBy: string | null;
  updatedBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
  // 실제 배치된 대표 코너 미리보기(있으면 카드 썸네일을 이걸로 렌더 → 상세 첫 타일과 일치). 미배치면 null → 조합 샘플.
  previewCorner?: PreviewCorner | null;
};

export const EMPTY_CORNER_TYPE: CornerTypeRow = {
  id: '',
  typeId: '(자동 생성)',
  name: '',
  baseCategory: '상품형',
  componentType: '상품형',
  typeDetail: null,
  bigBanner: false,
  componentLayoutMode: '고정형',
  markupId: null,
  layout: null,
  description: null,
  channels: 'FO',
  platforms: '모바일',
  active: true,
  useMainTitle: true,
  useSubTitle: true,
  useMinItems: true,
  useMaxItems: true,
  useNoDisplay: true,
  useMoreButton: true,
  useBadge: false,
  useBarcode: false,
  useImage: true,
  usePrice: true,
  useDesc: true,
  priceSpec: null,
  defaultMinItems: null,
  defaultMaxItems: null,
  defaultSortStrategy: null,
  defaultRecSource: null,
  defaultMoreButton: false,
  defaultMoreButtonLabel: null,
  defaultMainTitle: null,
  defaultSubTitle: null,
  defaultSubTitleIcon: null,
  defaultCardShape: null,
  defaultBannerOptions: null,
  cvmFields: '',
  composition: null,
  userCustomizable: false,
  userMinItems: null,
  userMaxItems: null,
  sampleImageUrl: null,
  status: 'DRAFT',
  workingVersion: 1,
  liveVersion: null,
  liveAt: null,
  createdBy: null,
};

export function cornerRowPreview(row: CornerTypeRow): PreviewCorner {
  // SB 프리셋 설계도(presetDesignId)가 지정돼 있으면 설계도를 '그대로' 렌더(2026-11-19 사용자 요청) — JSON 익스포트 기반.
  if (row.presetDesignId) {
    return {
      id: row.id, name: row.name, cornerType: row.baseCategory, title: null,
      maxItems: row.defaultMaxItems ?? null, components: [],
      presetDesignId: row.presetDesignId, layoutDetail: row.typeDetail,
    };
  }
  // 실제 SB 프리셋 디자인 이미지(sampleImageUrl)가 있으면 스캐폴드 대신 '이미지 그대로' 노출(2026-11-19 사용자 요청).
  if (row.sampleImageUrl && row.sampleImageUrl.trim()) {
    return {
      id: row.id, name: row.name, cornerType: row.baseCategory, title: null,
      maxItems: row.defaultMaxItems ?? null, components: [],
      sampleImageUrl: row.sampleImageUrl, layoutDetail: row.typeDetail,
    };
  }
  // 카드 자체가 완결형인 유형은 코너 타이틀·디스크립션이 없다 → 미리보기에서 완전 제외.
  //  배너형·바코드형, 칩/탭형(업무 진입형 칩 등), 아이콘/이미지/팝업/띠/텍스트배너/프로필/바코드/상태 레이아웃.
  const dStr = row.typeDetail ?? '';
  const noTitle =
    row.baseCategory === '배너형' ||
    row.baseCategory === '바코드형' ||
    /탭|칩/.test(dStr) ||
    ['아이콘', '이미지형', '팝업', '띠', '텍스트배너', '프로필', '바코드', '상태'].some((k) => dStr.includes(k));
  const c = compositionToPreviewCorner({
    base: row.baseCategory,
    detail: row.typeDetail,
    mainTitle: noTitle || !row.useMainTitle ? null : 'CornerTitle',
    subTitle: noTitle || !row.useSubTitle ? null : 'ButtonText',
    // 가이드는 저장된 조합(실데이터 포함)이 아니라 유형 기본 조합(generic)으로 — 상품명·가격·설명 '슬롯 라벨'만 보이게.
    //  배지는 어느 코너 유형에도 컬럼으로 없다(레거시 useBadge 무시) → 미리보기에서 제외(2026-11-05 사용자 요청). 상태안내형 배지는 별도(b.badge 비의존).
    composition: defaultComposition(row.componentType, row.typeDetail, { image: row.useImage, price: row.usePrice, badge: false, desc: row.useDesc }),
    placeholder: true, // 코너 유형 관리 미리보기는 '껍데기'(필드코드·빈 이미지 슬롯)만 — 유형 정의이므로 구조만 보여준다(2026-11-10 사용자 요청: 실데이터 금지).
    emptyImages: true,
  });
  // 코너 헤더(타이틀)가 없는 완결형·탭/칩·배너 유형은 '더보기(CTA)'도 없다(탭형 등).
  const noMore = noTitle;
  // 상단 이미지(배너)는 '상단 이미지형' 배열(저장값 '+배너')에서만 노출한다(2026-11-17 사용자 요청: 그냥 세로형·세로형(카테고리형) 등엔 상단 이미지 제거). 유형 전체 강제 노출 폐기.
  const topImageLayout = (row.typeDetail ?? '').includes('배너');
  return {
    ...c,
    bigBanner: row.bigBanner || topImageLayout,
    // 혜택형 세로형(상단 이미지형) 바코드 옵션(useBarcode) — 켜면 본문 하단에 멤버십 바코드 블록(2026-11-19).
    withBarcode: row.baseCategory === '혜택형' && row.useBarcode === true && topImageLayout,
    showImage: row.useImage, showPrice: row.usePrice, showBadge: false, showDesc: row.useDesc,
    // 코너 유형 미리보기 CTA(더보기)는 기본 숨김(2026-11-17). 단 혜택·오퍼형 세로형(카테고리형)은 CTA까지 노출(2026-11-17 사용자 요청). 그 외는 빌더에서 운영자가 켠다.
    moreButtonUse: row.baseCategory === '혜택·오퍼형' && /세로/.test(row.typeDetail ?? '') && /카테고리/.test(row.typeDetail ?? ''), moreButtonLabel: 'CTA',
  };
}
