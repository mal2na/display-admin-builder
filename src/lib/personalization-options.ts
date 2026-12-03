// 개인화 옵션 분류 — SKT NC_정보 분류 시트 '템플릿 유형별 - 개인맞춤 옵션'(2026-11-26, 2026-12-03 재검증) 기반.
//  코너 유형(중분류)마다 '개인화 옵션(대분류)'이 다르다(회의: 추천 로직은 코너에 붙는다). 빌더에서 운영자가 '복수 선택'해 CVM에 제안한다.
//  대분류만 복수 선택(2026-11-26 사용자 확정). 세부 개인화 항목·구체적인 데이터 예시는 시트 열 그대로 참고용 표시(2026-12-03 사용자 요청).
export type PersoItem = { label: string; ex: string }; // 세부 개인화 항목 + 구체적인 데이터 예시
export type PersoCategory = { category: string; items: PersoItem[] };

// 중분류(혜택형 mid) → 개인화 옵션(대분류) + 세부 항목 + 데이터 예시. 시트 블록 순서대로.
export const PERSO_OPTIONS_BY_MID: Record<string, PersoCategory[]> = {
  제휴사형: [
    { category: '실시간 상황 기반', items: [
      { label: '현재 위치', ex: 'GPS, 현재 위치, 매장 반경' },
      { label: '위치·거리', ex: '제휴 매장과의 거리, 방문 가능 범위' },
      { label: '시간·상황', ex: '시간대, 요일, 방문 가능 시간' },
    ] },
    { category: '구매 이력 기반', items: [
      { label: '브랜드 구매', ex: '제휴 브랜드별 구매 이력' },
      { label: '구매 빈도', ex: '브랜드별 구매 횟수, 반복 구매 주기' },
      { label: '구매 금액', ex: '평균 구매 금액, 누적 구매 금액' },
    ] },
    { category: '이용 이력 기반', items: [
      { label: '브랜드 방문', ex: '브랜드 매장 방문 이력' },
      { label: '혜택 이용', ex: '쿠폰 다운로드, 할인·적립 사용 이력' },
      { label: '브랜드 조회', ex: '브랜드 상세 조회, 클릭 이력' },
    ] },
    { category: '관심사 기반', items: [
      { label: '브랜드 선호', ex: '선호 브랜드, 브랜드 검색 키워드' },
      { label: '카테고리 관심', ex: '카페, 외식, 쇼핑, 편의점 등' },
    ] },
    { category: '가입·보유 정보 기반', items: [
      { label: '멤버십 자격', ex: 'T멤버십 가입 여부, 멤버십 등급' },
      { label: '혜택 이용 자격', ex: '할인율·적립률, 제휴 혜택 대상 여부' },
    ] },
    { category: '고객 프로필 기반', items: [
      { label: '고객 특성', ex: '연령대, 성별, 지역, 고객 세그먼트' },
    ] },
  ],
  이벤트형: [
    { category: '실시간 상황 기반', items: [
      { label: '이벤트 시점', ex: '이벤트 진행 기간, 참여 가능 시간' },
    ] },
    { category: '구매 이력 기반', items: [
      { label: '이벤트 연계 구매', ex: '이벤트 대상 상품 구매 이력' },
      { label: '구매 브랜드', ex: '제휴 브랜드 구매 이력' },
    ] },
    { category: '이용 이력 기반', items: [
      { label: '이벤트 참여', ex: '과거 참여, 응모, 참여 이력' },
      { label: '당첨·미당첨 이력', ex: '당첨 여부, 당첨 횟수' },
      { label: '이벤트 조회', ex: '이벤트 상세 페이지 조회, 클릭' },
    ] },
    { category: '관심사 기반', items: [
      { label: '이벤트 카테고리', ex: '여행, 쇼핑, 외식, 문화 등' },
      { label: '검색 키워드', ex: '이벤트 관련 검색어' },
    ] },
    { category: '가입·보유 정보 기반', items: [
      { label: '참여 자격', ex: '특정 서비스 가입 여부, 멤버십 자격' },
    ] },
    { category: '고객 프로필 기반', items: [
      { label: '고객 특성', ex: '연령, 성별, 지역, 고객 세그먼트' },
    ] },
  ],
  // 미션형 = 시트 5 대분류(구매 이력 없음 — 2026-12-03 시트 재확인).
  미션형: [
    { category: '이용 패턴 기반', items: [
      { label: '서비스 이용 빈도', ex: '월별 서비스 이용 횟수, 반복 이용 주기' },
      { label: '기능 이용 패턴', ex: '특정 기능 사용 여부, 기능별 사용 빈도' },
    ] },
    { category: '이용 이력 기반', items: [
      { label: '과거 미션 수행', ex: '미션 참여, 완료, 중도 이탈 이력' },
      { label: '서비스 이용', ex: '앱 방문, 기능 실행, 콘텐츠 조회' },
    ] },
    { category: '관심사 기반', items: [
      { label: '미션 관련 분야', ex: '미션 관련 카테고리, 브랜드 관심도' },
    ] },
    { category: '가입·보유 정보 기반', items: [
      { label: '서비스 가입 상태', ex: '특정 서비스, 구독, 요금제 가입 여부' },
    ] },
    { category: '고객 프로필 기반', items: [
      { label: '고객 세그먼트', ex: '연령, 고객 유형, 이용 고객군' },
    ] },
  ],
  혜택프로그램형: [
    { category: '실시간 상황 기반', items: [
      { label: '위치 정보', ex: '공항, 제휴 매장, 해외 체류 위치' },
      { label: '시간·상황', ex: '출국 당일, 귀국 직후, 혜택 이용 가능 시간' },
    ] },
    { category: '구매 이력 기반', items: [
      { label: '제휴 브랜드 구매', ex: '브랜드별 구매 이력, 구매 빈도' },
      { label: '프로그램 연계 구매', ex: '여행 상품, 구독 상품, 제휴 상품 구매' },
    ] },
    { category: '이용 이력 기반', items: [
      { label: '프로그램 참여', ex: '과거 T day, VIP PICK 참여 이력' },
      { label: '혜택 선택', ex: '혜택 조회, 선택, 다운로드 이력' },
      { label: '혜택 사용', ex: '쿠폰 사용, 할인·적립 이력' },
    ] },
    { category: '관심사 기반', items: [
      { label: '브랜드 선호', ex: '선호 브랜드, 브랜드 관심도' },
      { label: '혜택 카테고리', ex: '외식, 쇼핑, 영화, 여행 등' },
    ] },
    { category: '가입·보유 정보 기반', items: [
      { label: '멤버십 등급', ex: 'VIP, GOLD, SILVER 등급' },
      { label: '서비스 가입 상태', ex: '클럽 T 로밍, T 우주 등 가입 여부' },
      { label: '이용 자격', ex: '프로그램별 대상 여부, 잔여 이용 횟수' },
    ] },
    { category: '고객 프로필 기반', items: [
      { label: '고객 특성', ex: '연령, 성별, 지역, 고객 세그먼트' },
    ] },
  ],
  바코드형: [
    { category: '실시간 상황 기반', items: [
      { label: '현재 위치', ex: '제휴 매장 위치, 매장 방문 여부' },
      { label: '사용 가능 시간', ex: '혜택 사용 가능 시간, 유효기간' },
    ] },
    { category: '이용 이력 기반', items: [
      { label: '바코드 사용', ex: '과거 바코드 스캔 및 사용 이력' },
      { label: '혜택 사용', ex: '쿠폰 사용, 할인 적용 이력' },
    ] },
    { category: '가입·보유 정보 기반', items: [
      { label: '멤버십 가입', ex: 'T멤버십 가입 여부' },
      { label: '멤버십 등급', ex: 'VIP, GOLD, SILVER 등급' },
      { label: '혜택 자격', ex: '혜택 대상 여부, 잔여 이용 횟수' },
    ] },
    { category: '고객 프로필 기반', items: [
      { label: '고객 식별 정보', ex: '고객별 멤버십 식별 및 발급 대상' },
    ] },
  ],
};

// 시트 미정의 유형(종합형·이용지원형 등) 기본값 = 공통 6 대분류.
export const PERSO_OPTIONS_DEFAULT: PersoCategory[] = [
  { category: '실시간 상황 기반', items: [{ label: '현재 위치', ex: 'GPS, 현재 위치, 매장 반경' }, { label: '시간·상황', ex: '시간대, 요일, 방문 가능 시간' }] },
  { category: '구매 이력 기반', items: [{ label: '구매 브랜드', ex: '제휴 브랜드별 구매 이력' }, { label: '구매 빈도', ex: '구매 횟수, 반복 구매 주기' }] },
  { category: '이용 이력 기반', items: [{ label: '조회·방문', ex: '매장 방문, 상세 조회 이력' }, { label: '혜택 이용', ex: '쿠폰 다운로드, 할인·적립 이력' }] },
  { category: '관심사 기반', items: [{ label: '브랜드·카테고리 관심', ex: '선호 브랜드, 관심 카테고리' }] },
  { category: '가입·보유 정보 기반', items: [{ label: '멤버십 자격', ex: '가입 여부, 멤버십 등급' }] },
  { category: '고객 프로필 기반', items: [{ label: '고객 특성', ex: '연령, 성별, 지역, 고객 세그먼트' }] },
];

export function persoOptionsFor(mid?: string | null): PersoCategory[] {
  return (mid && PERSO_OPTIONS_BY_MID[mid]) || PERSO_OPTIONS_DEFAULT;
}
