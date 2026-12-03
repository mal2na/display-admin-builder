// 코너 유형 관리(프리셋) — 신규 프리셋(2026/11) 기준. 혜택형 top(5중분류) · 상품형=별도 1뎁스 · 구분미정=보류.
//  2026-11-24 SB DSP_03 확정: 제휴사·이벤트(리스트/룰렛)·미션(리스트/출석체크)·혜택프로그램·이용지원(리스트/캐러셀). 바코드형=안씀 보존.
//  2026-12-03 회의: 룰렛=미션이 아니라 이벤트(프로모션 참여방식) → 룰렛을 이벤트형 하위로 이동(key='mission-roulette'는 URL·저장 안정 위해 유지).
//  이미지 = public/assets/preset-images/<CN-DSP-id>.png · 중분류=파일명 · 레이아웃=이미지 실측.
export type PresetShapeGroup = { key: string; label: string; note: string; source: string; presetIds: string[]; unused?: boolean };

export const PRESET_SHAPE_GROUPS: PresetShapeGroup[] = [
  {
    key: 'aff-list',
    label: '혜택형 > 제휴사형 > 리스트형',
    note: '제휴사형 · 리스트형 (9개)',
    source: '[TBD] EPC > 제휴사 카테고리 관리 (기존 혜택 브랜드)',
    presetIds: ['CN-DSP-0008', 'CN-DSP-0009', 'CN-DSP-0018', 'CN-DSP-0021', 'CN-DSP-0030', 'CN-DSP-0039', 'CN-DSP-0053', 'CN-DSP-0061', 'CN-DSP-0073'],
  },
  {
    key: 'event-list',
    label: '혜택형 > 이벤트형 > 리스트형',
    note: '이벤트형 · 리스트형 (5개)',
    source: '[TBD] 어드민 > 프로모션 관리(이벤트 유형)',
    presetIds: ['CN-DSP-0040', 'CN-DSP-0041', 'CN-DSP-0042', 'CN-DSP-0045', 'CN-DSP-0062'],
  },
  {
    key: 'mission-list',
    label: '혜택형 > 미션형 > 리스트형',
    note: '미션형 · 리스트형 (2개)',
    source: '[TBD] 어드민 > 내부 미션유형 (AS-IS 출석체크, 혜택여행 스탬프, 바로적립, 참여적립, 쇼핑적립, 돈 버는 교통, 돈 버는 설문)',
    presetIds: ['CN-DSP-0002', 'CN-DSP-0043'],
  },
  {
    key: 'mission-attendance',
    label: '혜택형 > 미션형 > 출석체크형',
    note: '미션형 · 출석체크형 (2개)',
    source: '[TBD] 어드민 > 내부 미션유형 (출석체크)',
    presetIds: ['CN-DSP-0010', 'CN-DSP-0029'],
  },
  {
    key: 'mission-roulette',
    label: '혜택형 > 이벤트형 > 룰렛형',
    note: '이벤트형 · 룰렛형 (1개)',
    source: '[TBD] 어드민 > 이벤트(프로모션) > 룰렛 참여방식 (룰렛 매핑 이벤트 전체 풀을 CVM에 넘겨 택1, 룰렛 구분자 개발 협의중)',
    presetIds: ['CN-DSP-0026'],
  },
  {
    key: 'program-list',
    label: '혜택형 > 혜택프로그램형 > 리스트형',
    note: '혜택프로그램형 · 리스트형 (14개)',
    source: '[TBD] 어드민 > 혜택 프로그램 (T 멤버십, T day, VIP PICK, 글로벌여행, 클럽 멤버십, T 장기고객, 열린 멤버십, 기프티콘)',
    presetIds: ['CN-DSP-0007', 'CN-DSP-0024', 'CN-DSP-0025', 'CN-DSP-0044', 'CN-DSP-0046', 'CN-DSP-0047', 'CN-DSP-0048', 'CN-DSP-0049', 'CN-DSP-0050', 'CN-DSP-0051', 'CN-DSP-0052', 'CN-DSP-0054', 'CN-DSP-0055', 'CN-DSP-0060'],
  },
  {
    key: 'program-carousel',
    label: '혜택형 > 혜택프로그램형 > 캐러셀형',
    note: '혜택프로그램형 · 캐러셀형 (2개)',
    source: '[TBD] 어드민 > 혜택 프로그램 (T 멤버십, T day, VIP PICK, 글로벌여행, 클럽 멤버십, T 장기고객, 열린 멤버십, 기프티콘)',
    presetIds: ['CN-DSP-0035', 'CN-DSP-0036'],
  },
  {
    // 바코드형 = 독립 중분류로 분리(2026-11-26 사용자 요청·회의 확정): 제휴사/혜택프로그램 어느 쪽에도 완전히 포화되지 않아 '혜택형 > 바코드형 > 리스트형'으로 뺀다.
    //  상시(통합)·매직 바코드는 빌더에서 택1(멤버십 바코드=원타임, 값 런타임 발급). 쿠폰 바코드는 제외(2026-12-02 사용자).
    //  원장 2개: ① 제휴사 혜택 아이템 = EPC > 제휴사 카테고리 관리(기존 혜택 브랜드) ② 멤버십 바코드 값 = 멤버십(회원) 시스템(회원 인증 런타임 발급, 원타임). CVM 아님(표시값은 CVM이 안 줌, [[personal-data-vs-recommendation-axis]]).
    key: 'program-barcode',
    label: '혜택형 > 바코드형 > 리스트형',
    note: '바코드형 · 리스트형 (3개)',
    source: '[TBD] 제휴사 혜택 아이템 = EPC > 제휴사 카테고리 관리 (기존 혜택 브랜드), 멤버십 바코드 값 = 멤버십(회원) 시스템(회원 인증 런타임 발급, 원타임)',
    presetIds: ['CN-DSP-0003', 'CN-DSP-0004', 'CN-DSP-0011'],
  },
  {
    key: 'support-list',
    label: '혜택형 > 이용지원형 > 리스트형',
    note: '이용지원형 · 리스트형 (6개)',
    source: '[TBD] 앱 내 지원 기능 페이지, 메뉴 링크(운영자 등록, 수동 운영)',
    presetIds: ['CN-DSP-0063', 'CN-DSP-0064', 'CN-DSP-0065', 'CN-DSP-0066', 'CN-DSP-0067', 'CN-DSP-0068'],
  },
  {
    key: 'support-carousel',
    label: '혜택형 > 이용지원형 > 캐러셀형',
    note: '이용지원형 · 캐러셀형 (SB 프리셋 대기)',
    source: '[TBD] 앱 내 지원 기능 페이지, 메뉴 링크(운영자 등록, 수동 운영)',
    presetIds: [],
  },
  {
    key: 'tbd-list',
    label: '구분 미정 > 리스트형',
    note: '구분 미정 · 리스트형 (5개)',
    source: '구분 미정 — 재분류 검토',
    presetIds: ['CN-DSP-0012', 'CN-DSP-0017', 'CN-DSP-0022', 'CN-DSP-0023', 'CN-DSP-0037'],
  },
  {
    key: 'tbd-graph',
    label: '구분 미정 > 그래프형',
    note: '구분 미정 · 그래프형 (2개)',
    source: '구분 미정 — 재분류 검토',
    presetIds: ['CN-DSP-0001', 'CN-DSP-0016'],
  },
  {
    key: 'tbd-siderow',
    label: '구분 미정 > 좌우 리스트형',
    note: '구분 미정 · 좌우 리스트형 (1개)',
    source: '구분 미정 — 재분류 검토',
    presetIds: ['CN-DSP-0072'],
  },
  {
    key: 'psub-banner',
    label: '상품형 > 구독상품 > 배너형',
    note: '구독상품 · 배너형 (4개)',
    source: '[TBD] EPC 원장 (구독)',
    presetIds: ['CN-DSP-0005', 'CN-DSP-0006', 'CN-DSP-0014', 'CN-DSP-0015'],
  },
  {
    key: 'psub-list',
    label: '상품형 > 구독상품 > 리스트형',
    note: '구독상품 · 리스트형 (1개)',
    source: '[TBD] EPC 원장 (구독)',
    presetIds: ['CN-DSP-0056'],
  },
  {
    key: 'psub-carousel',
    label: '상품형 > 구독상품 > 캐러셀형',
    note: '구독상품 · 캐러셀형 (6개)',
    source: '[TBD] EPC 원장 (구독)',
    presetIds: ['CN-DSP-0031', 'CN-DSP-0057', 'CN-DSP-0058', 'CN-DSP-0059', 'CN-DSP-0070', 'CN-DSP-0071'],
  },
  {
    key: 'pdev-list',
    label: '상품형 > 디바이스 > 리스트형',
    note: '디바이스 · 리스트형 (3개)',
    source: '[TBD] EPC 원장 (단말 지원금·요금제)',
    presetIds: ['CN-DSP-0013', 'CN-DSP-0027', 'CN-DSP-0033'],
  },
  {
    key: 'pdev-carousel',
    label: '상품형 > 디바이스 > 캐러셀형',
    note: '디바이스 · 캐러셀형 (5개)',
    source: '[TBD] EPC 원장 (단말 지원금·요금제)',
    presetIds: ['CN-DSP-0028', 'CN-DSP-0032', 'CN-DSP-0034', 'CN-DSP-0038', 'CN-DSP-0069'],
  },
];
