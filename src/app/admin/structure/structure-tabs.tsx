'use client';

// 구조도 / IA 탭.
//  구조도 = 전시관리 구조도(원천→기준정보→운영IA→전시/관리→F/O). 폰트 Pretendard.
//  IA = 관리 메뉴와 전시 데이터 계층 정리.
import { useEffect, useRef, useState } from 'react';
import { PageTabs } from '@/components/page-tabs';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// ───────────────────────── 구조도 탭 ─────────────────────────
const DIAGRAM_CSS = `
.sdg{--surface:#ffffff;--ink:#1a1a1a;--muted:#454f59;--line:#dce0e5;--accent:#3617ce;--accent-soft:#f1f2ff;--accent-2:#f1f2ff;--ext:#e8ecef;--bg:#f8f9fb;--f-body:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;--f-mono:"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-family:var(--f-body);color:var(--ink);display:grid;gap:28px;font-size:15px;line-height:1.6}
.sdg .eyebrow{font-size:12px;letter-spacing:.04em;color:var(--muted);font-weight:600;margin:0 0 6px}
.sdg .thesis{font-size:15.5px;line-height:1.7;margin:0;max-width:none;text-wrap:pretty}
.sdg h2{font-size:18px;margin:0 0 12px;text-wrap:balance}
.sdg .card{background:var(--surface);border:1px solid var(--line);border-radius:10px}
.sdg .diagram{overflow-x:auto;padding:12px}
.sdg .diagram svg{display:block;min-width:1080px;width:100%;max-width:1180px;height:auto;margin:0 auto}
.sdg .steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.sdg .steps li{padding:16px;display:grid;gap:6px;align-content:start;min-width:0}
.sdg .steps .n{width:26px;height:26px;border-radius:50%;background:var(--accent);color:#fff;font:600 13px/26px var(--f-mono);text-align:center}
.sdg .steps b{font-size:15px}
.sdg .steps span{font-size:13.5px;color:var(--muted)}
.sdg .checks{list-style:none;margin:0;padding:0}
.sdg .checks li{display:grid;grid-template-columns:28px 1fr;gap:12px;padding:14px 18px;border-bottom:1px solid var(--line)}
.sdg .checks li:last-child{border-bottom:0}
.sdg .checks .mk{width:24px;height:24px;border-radius:50%;background:var(--ink);color:var(--surface);font:600 12px/24px var(--f-mono);text-align:center}
.sdg .checks b{display:block}
.sdg .checks span{color:var(--muted);font-size:13.5px}
.sdg .tx{fill:var(--ink);font-family:var(--f-body)}.sdg .tm{fill:var(--muted);font-family:var(--f-body)}.sdg .ta{fill:var(--accent);font-family:var(--f-body)}
.sdg .t1{font-size:17px;font-weight:700}.sdg .t2{font-size:15px;font-weight:700}.sdg .t3{font-size:12.5px}.sdg .t4{font-size:12px}
.sdg .tier{font-size:15px;font-weight:800}
.sdg .flbl{paint-order:stroke;stroke:var(--surface);stroke-width:3.5px;stroke-linejoin:round}
.sdg .z-ext{fill:var(--ext);stroke:var(--line);stroke-dasharray:6 5}
.sdg .z-adm{fill:none;stroke:var(--accent);stroke-width:1.5}
.sdg .bx-ext{fill:var(--surface);stroke:var(--line);stroke-dasharray:5 4}
.sdg .bx{fill:var(--surface);stroke:var(--line)}
.sdg .bx-main{fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5}
.sdg .bx-build{fill:var(--surface);stroke:var(--accent)}
.sdg .bx-lv{fill:var(--accent-2);stroke:var(--accent)}
.sdg .bx-sub{fill:var(--ext);stroke:var(--line);stroke-dasharray:5 4}
.sdg .ar{fill:none;stroke:var(--muted);stroke-width:2}
.sdg .ar-a{fill:none;stroke:var(--accent);stroke-width:2}
.sdg .ar-opt{fill:none;stroke:var(--muted);stroke-width:2;stroke-dasharray:6 5}
.sdg .chip-opt{fill:var(--surface);stroke:var(--muted);stroke-dasharray:3 3}
.sdg .opt-tag{fill:var(--ext);stroke:var(--muted);stroke-dasharray:3 3}
.sdg .num{fill:var(--accent)}.sdg .numt{fill:#fff;font-family:var(--f-mono);font-size:11px;font-weight:600}
.sdg .sep{fill:var(--accent);font-family:var(--f-body);font-size:22px;font-weight:700}
.sdg .lbl-bg{fill:var(--surface)}
.sdg .tlead{font-size:13.5px;line-height:1.65;color:var(--ink);margin:0 0 14px;max-width:none}
.sdg .trow{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}
.sdg .tcard{flex:1 1 180px;min-width:168px;border:1px solid var(--line);border-radius:10px;padding:13px 15px;background:var(--surface)}
.sdg .tcard.ds{border-style:dashed;background:var(--ext)}
.sdg .tcard.adm{border-color:var(--accent);background:var(--accent-soft)}
.sdg .tcard .own{display:inline-block;font-size:10.5px;font-weight:700;padding:2px 9px;border-radius:999px;margin-bottom:9px}
.sdg .tcard.ds .own{background:var(--surface);border:1px dashed var(--muted);color:var(--muted)}
.sdg .tcard.adm .own{background:var(--surface);border:1px solid var(--accent);color:var(--accent)}
.sdg .tcard h4{margin:0 0 5px;font-size:15px;font-weight:800;color:var(--ink)}
.sdg .tcard p{margin:0;font-size:12.5px;line-height:1.5;color:var(--muted)}
.sdg .tarrow{align-self:center;color:var(--accent);font-weight:800;font-size:18px}
`;

const DIAGRAM_HTML = `
<section class="card diagram" aria-label="전시관리 구조도">
<svg viewBox="0 0 1260 940" role="img" aria-labelledby="dg-t">
<title id="dg-t">DS 포탈의 원천 템플릿을 SB 스튜디오에서 코너 프리셋으로 구성하고, BO FE 개발 후 코너 원장이 등록되며, 코너 유형 관리가 이 원장을 조회하는 전시 어드민 구조.</title>
<defs>
  <marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--muted)"/></marker>
  <marker id="ma" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--accent)"/></marker>
</defs>

<!-- ───── 1단: 외부 시스템 ───── -->
<rect class="z-ext" x="20" y="20" width="1220" height="132" rx="12"/>
<text class="tx tier" x="44" y="60">외부 시스템</text>
<text class="tm t4" x="44" y="86">전시 어드민 밖에서</text>
<text class="tm t4" x="44" y="104">재료와 데이터를 제공</text>

<!-- DS 포탈 — 컴포넌트(원천 템플릿) 소유 -->
<rect class="bx-ext" x="236" y="36" width="188" height="100" rx="8"/>
<text class="tx t2" x="256" y="68">DS 포탈</text>
<text class="tm t3" x="256" y="92">컴포넌트 소유</text>
<text class="tm t4" x="256" y="112">원천 템플릿 · 규격 · 조합</text>

<!-- SB 스튜디오 — DS 포탈 템플릿으로 코너 프리셋 구성 -->
<rect class="bx-ext" x="452" y="36" width="242" height="100" rx="8"/>
<text class="tx t2" x="472" y="68">SB 스튜디오</text>
<text class="tm t3" x="472" y="92">DS 포탈 템플릿으로</text>
<text class="tm t4" x="472" y="112">코너 프리셋 구성 (화면+기획 설계)</text>
<!-- 1 DS 포탈 → SB 스튜디오 -->
<path class="ar-a" d="M424 86H448" marker-end="url(#ma)"/>
<circle class="num" cx="438" cy="86" r="9"/><text class="numt" x="438" y="90" text-anchor="middle">1</text>

<!-- EPC+전시상품 정보 -->
<rect class="bx-ext" x="724" y="36" width="188" height="100" rx="8"/>
<text class="tx t2" x="744" y="68">EPC+전시상품 정보</text>
<text class="tm t3" x="744" y="92">BSS·상품전시 어드민에서</text>
<text class="tm t4" x="744" y="112">정보 끌어와서 노출</text>

<!-- CVM (선택) -->
<rect class="bx-ext" x="1042" y="36" width="178" height="100" rx="8"/>
<text class="tx t2" x="1060" y="68">CVM</text>
<rect class="opt-tag" x="1108" y="54" width="44" height="20" rx="10"/><text class="tm t4" x="1130" y="68" text-anchor="middle">선택</text>
<text class="tm t3" x="1060" y="92">추천 엔진</text>
<text class="tm t4" x="1060" y="112">코너 개인화 · 배치 순서</text>

<!-- ───── 2단: 코너 개발·등록 ───── -->
<rect class="z-ext" x="20" y="168" width="1220" height="120" rx="12"/>
<text class="tx t2" x="44" y="206">코너 개발·등록</text>
<text class="tm t4" x="44" y="232">SB 프리셋 기반</text>
<text class="tm t4" x="44" y="250">BO FE 개발 · 원장 등록</text>

<!-- 디자인 스튜디오 + BO FE 코드 개발 -->
<rect class="bx" x="256" y="186" width="162" height="82" rx="8"/>
<text class="tx t2" x="337" y="218" text-anchor="middle">디자인 스튜디오</text>
<text class="tm t4" x="337" y="244" text-anchor="middle">코너 컴포넌트 라이브러리화</text>
<text class="ta t1" x="438" y="234" text-anchor="middle">+</text>
<rect class="bx" x="458" y="186" width="170" height="82" rx="8"/>
<text class="tx t2" x="478" y="216">BO FE 코드 개발</text>
<text class="tm t4" x="478" y="240">코너 프리셋 기반</text>
<text class="tm t4" x="478" y="258">BO FE 코드 개발</text>

<!-- 코너 원장 -->
<rect class="bx" x="704" y="184" width="150" height="86" rx="8"/>
<text class="tx t2" x="724" y="216">코너 원장</text>
<text class="tm t4" x="724" y="240">개발 완료 후</text>
<text class="tm t4" x="724" y="258">코너 원장 등록</text>

<!-- 2 SB 스튜디오 → 코너 개발 (프리셋으로 개발) -->
<path class="ar-a" d="M572 136V182" marker-end="url(#ma)"/>
<circle class="num" cx="572" cy="159" r="9"/><text class="numt" x="572" y="163" text-anchor="middle">2</text>
<text class="ta t4" x="590" y="163">코너 프리셋으로 개발</text>
<!-- 3 개발 → 코너 원장 (원장 등록) -->
<path class="ar-a" d="M630 227H700" marker-end="url(#ma)"/>
<circle class="num" cx="665" cy="209" r="9"/><text class="numt" x="665" y="213" text-anchor="middle">3</text>

<!-- ───── 전시 어드민 경계 ───── -->
<rect class="z-adm" x="20" y="306" width="1220" height="552" rx="12"/>
<rect class="lbl-bg" x="36" y="296" width="96" height="20"/>
<text class="ta tier" x="42" y="311">전시 어드민</text>

<!-- 4 코너 원장 → 코너 유형 관리 (조회) -->
<path class="ar-a" d="M774 270V320H400V338" marker-end="url(#ma)"/>
<circle class="num" cx="586" cy="320" r="9"/><text class="numt" x="586" y="324" text-anchor="middle">4</text>
<text class="ta t4" x="600" y="316">코너 원장 조회</text>

<!-- 전체페이지 관리 -->
<rect class="bx" x="40" y="340" width="186" height="92" rx="8"/>
<text class="tx t2" x="58" y="372">전체페이지 관리</text>
<text class="tm t3" x="58" y="396">페이지(Container) 원장</text>
<text class="tm t4" x="58" y="416">URL · 메타 · 상태 · IA 트리</text>

<!-- 코너 유형 관리 (조회 전용) -->
<rect class="bx" x="244" y="340" width="232" height="92" rx="8"/>
<text class="tx t2" x="262" y="372">코너 유형 관리</text>
<text class="tm t3" x="262" y="396">코너 원장 조회 · 코너 유형 승인</text>

<!-- 배너 캠페인 관리 -->
<rect class="bx" x="880" y="340" width="180" height="92" rx="8"/>
<text class="tx t2" x="898" y="372">배너 캠페인 관리</text>
<text class="tm t3" x="898" y="396">규격별 배너 소재 Asset</text>
<text class="tm t4" x="898" y="416">기간 · 랜딩 · 승인</text>

<!-- 3단: 전시/관리 -->
<rect class="bx-main" x="40" y="474" width="1180" height="316" rx="12"/>
<text class="ta t1" x="60" y="504">전시/관리</text>

<rect class="bx-build" x="56" y="520" width="1148" height="152" rx="10"/>
<text class="tx t2" x="74" y="544">신규 화면 빌더</text>

<rect class="bx-lv" x="72" y="554" width="204" height="106" rx="8"/>
<text class="tx t2" x="96" y="588">Container</text>
<text class="tm t3" x="96" y="612">전체페이지 관리 · 1:1</text>
<text class="tm t4" x="96" y="634">홈 · 혜택/쇼핑/마이</text>
<path class="ar-a" d="M296 606H280" marker-end="url(#ma)"/>

<rect class="bx-lv" x="298" y="568" width="166" height="78" rx="8"/>
<text class="tx t2" x="316" y="596">Template</text>
<text class="tm t3" x="316" y="618">코너 쌓기 · 배치 순서</text>
<text class="tm t4" x="316" y="636">로그인 · 비로그인</text>
<path class="ar-a" d="M482 606H466" marker-end="url(#ma)"/>

<rect class="bx-lv" x="484" y="554" width="704" height="106" rx="8"/>
<rect class="bx" x="500" y="564" width="116" height="38" rx="8"/><text class="tx t2" x="558" y="588" text-anchor="middle">Corner</text>
<rect class="bx" x="500" y="610" width="116" height="38" rx="8"/><text class="tx t2" x="558" y="634" text-anchor="middle">Corner</text>
<text class="tm t3" x="636" y="584">등록된 코너 유형을 불러온 후 빌더에서 컨텐츠 맵핑 · 개인화 설정 등 적용</text>
<rect class="bx" x="636" y="600" width="100" height="20" rx="10"/><text class="tx t4" x="686" y="614" text-anchor="middle">기본 · 어드민 설정</text>
<rect class="chip-opt" x="742" y="600" width="80" height="20" rx="10"/><text class="tm t4" x="782" y="614" text-anchor="middle">A · 가로형</text>
<rect class="chip-opt" x="828" y="600" width="72" height="20" rx="10"/><text class="tm t4" x="864" y="614" text-anchor="middle">B · 탭형</text>
<text class="tm t4" x="908" y="614">선택 · CVM</text>
<text class="tm t4" x="636" y="638">아톰·컴포넌트는 어드민 관리 대상 아님 · 코너·템플릿·컨테이너만 어드민에서 관리</text>

<!-- 빌더 ↔ 관리 -->
<path class="ar-a" d="M300 660V692" marker-end="url(#ma)"/>
<text class="ta t4" x="310" y="682">저장</text>
<path class="ar-a" d="M420 692V662" marker-end="url(#ma)"/>
<text class="ta t4" x="430" y="682">빌더로 수정</text>
<circle class="num" cx="274" cy="676" r="9"/><text class="numt" x="274" y="680" text-anchor="middle">8</text>

<rect class="bx-build" x="56" y="696" width="1148" height="58" rx="10"/>
<text class="tx t2" x="74" y="730">기존 화면 관리</text>
<text class="tm t3" x="190" y="730">화면 목록 · 전시 상태 · 승인 · 미전시 전환 · 폐기 · 버전</text>

<!-- 별도: 프로모션 -->
<rect class="bx-sub" x="40" y="794" width="1180" height="56" rx="10"/>
<text class="tx t2" x="60" y="827">프로모션 관리</text>
<text class="tm t3" x="170" y="827">프로모션 빌더를 전시/관리와 별개로 제공</text>

<!-- ───── 화살표 ───── -->
<!-- 전체페이지 관리 → Container (페이지 등록 · 「빌더 화면」 1:1) -->
<path class="ar-a" d="M111 432V554" marker-end="url(#ma)"/>
<text class="ta t4" x="40" y="462">페이지 등록</text>
<!-- 5 코너 유형 관리 → Template (승인된 코너 유형을 Template에 쌓음) -->
<path class="ar-a" d="M330 432V568" marker-end="url(#ma)"/>
<circle class="num" cx="330" cy="458" r="9"/><text class="numt" x="330" y="462" text-anchor="middle">5</text>
<text class="ta t4" x="346" y="462">승인된 코너 유형을 Template에 쌓음</text>
<!-- 6 코너 유형 관리 → Corner (유형 가져와 내용 수정) -->
<path class="ar-a" d="M476 386H600V554" marker-end="url(#ma)"/>
<circle class="num" cx="600" cy="500" r="9"/><text class="numt" x="600" y="504" text-anchor="middle">6</text>
<text class="ta t4" x="616" y="504">유형 가져와 내용 수정</text>
<!-- 6 EPC → Corner (상품 불러오기) -->
<path class="ar-a" d="M820 136V554" marker-end="url(#ma)"/>
<circle class="num" cx="820" cy="500" r="9"/><text class="numt" x="820" y="504" text-anchor="middle">6</text>
<text class="ta t4" x="836" y="504">상품 불러오기</text>
<!-- 6 배너 캠페인 → Corner (배너 불러오기) -->
<path class="ar-a" d="M970 432V554" marker-end="url(#ma)"/>
<circle class="num" cx="970" cy="500" r="9"/><text class="numt" x="970" y="504" text-anchor="middle">6</text>
<text class="ta t4" x="986" y="504">배너 불러오기</text>
<!-- 7 CVM → Corner (개인화 요소 적용, 선택 · 점선) -->
<path class="ar-opt" d="M1131 136V462H450V568" marker-end="url(#m)"/>
<circle class="num" cx="1131" cy="250" r="9"/><text class="numt" x="1131" y="254" text-anchor="middle">7</text>
<text class="tm t4" x="1147" y="250" font-weight="700">개인화 요소(선택)</text>
<text class="tm t4" x="1147" y="268">· 코너 내 상품·혜택·업무</text>
<text class="tm t4" x="1147" y="284">· 문구</text>
<text class="tm t4" x="1147" y="300">· 코너 레이아웃</text>
<text class="tm t4" x="1147" y="316">· 코너 배치 순서</text>
</svg>
</section>

<section>
  <h2>순서</h2>
  <ol class="steps">
    <li class="card"><span class="n">1</span><b>프리셋 구성</b><span>DS 포탈의 컴포넌트(원천 템플릿·규격)를 SB 스튜디오에서 가져와 코너 프리셋(화면+기획 설계)을 구성해요.</span></li>
    <li class="card"><span class="n">2·3</span><b>개발 · 원장 등록</b><span>프리셋 기반으로 BO FE 코드를 개발하면 코너 원장(DB)에 등록돼요(디자인 스튜디오는 코너 컴포넌트를 라이브러리화).</span></li>
    <li class="card"><span class="n">4</span><b>코너 원장 조회</b><span>코너 유형 관리는 등록된 코너 원장을 조회만 해요(정의 변경은 SB 스튜디오). 수정 불가 · 리스트 성격.</span></li>
    <li class="card"><span class="n">5·6</span><b>쌓기 · 가져와 수정</b><span>Container는 전체페이지 관리에서 등록. 승인된 코너 유형을 Template에 쌓고, Corner로 가져와 콘텐츠 맵핑·개인화를 적용해요. 상품(EPC)·배너(캠페인)는 Corner로 바로 불러와요.</span></li>
    <li class="card"><span class="n">7</span><b>CVM 설정 (선택)</b><span>개인화 요소(코너 내 상품·혜택·업무·문구·레이아웃·배치 순서)를 빌더의 Corner에서 적용해요.</span></li>
    <li class="card"><span class="n">8</span><b>관리</b><span>저장한 화면은 기존 화면 관리에서 운영하고, 수정할 땐 빌더로 진입해요.</span></li>
  </ol>
</section>

<section>
  <h2>구성 단위 — 누가 관리하나</h2>
  <p class="tlead"><b>Atom·Component는 디자인 시스템이 정의하고 소유해요(어드민에서 관리하지 않음).</b> 어드민은 디자인 시스템에 등록된 것을 불러와 Corner를 구성하고, Template·Container로 화면을 만들어요. 큰 단위(Container)가 작은 단위(Atom)를 감싸요.</p>
  <div class="trow">
    <div class="tcard adm"><span class="own">어드민 관리</span><h4>Container</h4><p>채널에 실제 나가는 화면 단위. 전체페이지 관리에서 등록하고 Template을 담아요(1:N).</p></div>
    <span class="tarrow">›</span>
    <div class="tcard adm"><span class="own">어드민 관리</span><h4>Template</h4><p>여러 Corner를 순서·배치로 구성한 레이아웃. 로그인·세그먼트로 분기해요.</p></div>
    <span class="tarrow">›</span>
    <div class="tcard adm"><span class="own">어드민 관리</span><h4>Corner</h4><p>Component를 올린 화면의 한 영역. 코너 유형 관리에 등록된 것으로 구성해요.</p></div>
    <span class="tarrow">›</span>
    <div class="tcard ds"><span class="own">디자인 시스템 관리</span><h4>Component</h4><p>Atom을 조합한 기능 모듈. 배너·상품 카드·탭. 묶으면 코너 패턴이 돼요.</p></div>
    <span class="tarrow">›</span>
    <div class="tcard ds"><span class="own">디자인 시스템 관리</span><h4>Atom</h4><p>가장 작은 표시 요소. 문구·이미지·CTA·가격·배지. 단독으로는 화면을 이루지 않아요.</p></div>
  </div>
</section>

<div aria-hidden="true" style="height:56px"></div>
`;

// 전체페이지 관리 ↔ 빌더 관계도 — 화면(페이지)은 전체페이지 관리가 만들고, 그 안을 빌더가 채운다(2026-10-13 사용자 요청).
function PageBuilderRelation() {
  return (
    <section className="mt-7 rounded-2xl border border-[#dce0e5] bg-white p-6">
      <div className="mb-1 flex items-center gap-2">
        <span className="rounded bg-[#3617ce] px-2 py-0.5 text-[11px] font-bold text-white">관계도</span>
        <h3 className="text-[18px] font-bold text-slate-900">전체페이지 관리 ↔ 빌더</h3>
      </div>
      <p className="mb-5 text-[13px] leading-relaxed text-slate-500">
        화면(페이지)은 <b className="text-slate-700">전체페이지 관리</b>가 만들고, 그 <b className="text-slate-700">안을 빌더</b>가 채워요. 둘은 <b className="text-[#3617ce]">「빌더 화면」 유형 페이지에서 Container 1:1</b>로 연결돼요.
      </p>

      {/* 흐름: 전체페이지 관리 → (1:1) → 빌더 */}
      <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-stretch">
        <div className="flex-1 rounded-xl border-2 border-[#dce0e5] bg-[#f8f9fb] p-4">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-[#454f59] px-1.5 py-0.5 text-[10px] font-bold text-white">전체페이지 관리</span>
            <span className="text-[12px] font-semibold text-slate-700">페이지 = Container 원장</span>
          </div>
          <ul className="space-y-1 text-[12px] leading-relaxed text-slate-500">
            <li>· 페이지 <b className="text-slate-600">등록 · 상태 · 사용여부 · Front 노출</b></li>
            <li>· <b className="text-slate-600">URL · 메타태그</b> (여기서만 입력)</li>
            <li>· 운영 채널 · <b className="text-slate-600">상위-하위 IA 트리</b></li>
            <li>· 페이지 <b className="text-slate-600">유형</b>: 빌더 화면 / 개발 / 외부</li>
          </ul>
        </div>

        <div className="flex shrink-0 flex-row items-center justify-center gap-2 md:flex-col md:px-1">
          <span className="rounded-full bg-[#EDE9FE] px-2.5 py-1 text-center text-[11px] font-bold text-[#6D4AFF]">「빌더 화면」 유형</span>
          <span className="text-[20px] font-bold text-[#6D4AFF] md:my-0.5">→</span>
          <span className="text-[10px] font-medium text-slate-400">Container 1:1</span>
        </div>

        <div className="flex-1 rounded-xl border-2 border-[#c7bdff] bg-[#EDE9FE]/40 p-4">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-[#3617ce] px-1.5 py-0.5 text-[10px] font-bold text-white">빌더 (전시화면 관리)</span>
            <span className="text-[12px] font-semibold text-slate-700">페이지 안을 구성</span>
          </div>
          <ul className="space-y-1 text-[12px] leading-relaxed text-slate-500">
            <li>· 불러온 Container를 <b className="text-slate-600">Template · Corner</b>로 구성</li>
            <li>· 로그인/세그먼트 <b className="text-slate-600">분기</b> · 전시 <b className="text-slate-600">기간</b></li>
            <li>· 코너 <b className="text-slate-600">배치 · 순서(존)</b> · 표시 · 문구</li>
            <li>· 코너별 <b className="text-slate-600">수급(CVM)</b> 개인화</li>
          </ul>
        </div>
      </div>

      {/* 경계(소유) — 무엇을 어디서 */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#dce0e5] p-3.5">
          <p className="mb-1.5 text-[12px] font-bold text-slate-700">전체페이지 관리가 소유</p>
          <p className="text-[12px] leading-relaxed text-slate-500">URL · 메타태그 · 페이지 상태/사용여부/Front · 운영 채널 · IA 트리(상위-하위) · 페이지 유형</p>
        </div>
        <div className="rounded-xl border border-[#dce0e5] p-3.5">
          <p className="mb-1.5 text-[12px] font-bold text-[#3617ce]">빌더가 소유</p>
          <p className="text-[12px] leading-relaxed text-slate-500">Template · Corner · Component · 분기 · 기간 · 배치 · 순서(존) · 코너 수급(CVM) · 문구 · 표시</p>
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-[#f8f9fb] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
        ※ <b className="text-slate-700">개발 · 외부</b> 유형 페이지는 빌더와 연결하지 않아요(개발 구현 / 외부 URL). <b className="text-slate-700">빌더 화면</b> 유형만 Container를 1:1로 불러와 전시화면 관리에서 구성해요.
      </p>
    </section>
  );
}

// 전체 구조도(전시/관리 · 이벤트/미션 · IA) — 사용자 제작 단일 HTML(public/structure-overview.html)을
//  iframe으로 격리 임베드. 문서 자체 CSS/스크립트가 어드민 전역 스타일을 건드리지 않도록 iframe 사용.
//  same-origin이라 내부 콘텐츠 높이에 맞춰 iframe 높이를 자동 조정(내부 탭 전환 포함).
function OverviewFrame() {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let ro: ResizeObserver | null = null;
    const fit = () => {
      try {
        const doc = el.contentDocument;
        if (!doc?.body) return;
        el.style.height = `${Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight)}px`;
      } catch {
        /* cross-origin 방어 — 무시 */
      }
    };
    const onLoad = () => {
      fit();
      try {
        const doc = el.contentDocument;
        if (doc?.body && 'ResizeObserver' in window) {
          ro = new ResizeObserver(fit);
          ro.observe(doc.body);
        }
      } catch {
        /* 무시 */
      }
    };
    el.addEventListener('load', onLoad);
    if (el.contentDocument?.readyState === 'complete') onLoad();
    return () => {
      el.removeEventListener('load', onLoad);
      ro?.disconnect();
    };
  }, []);
  return (
    <iframe
      ref={ref}
      src="/structure-overview.html"
      title="전시 어드민 전체 구조도 — 전시/관리 · 이벤트/미션 · IA"
      className="w-full rounded-xl border border-[#dce0e5] bg-white"
      style={{ minHeight: 600 }}
    />
  );
}

function StructureView() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: DIAGRAM_CSS }} />
      <div className="sdg" dangerouslySetInnerHTML={{ __html: DIAGRAM_HTML }} />
      <PageBuilderRelation />

      {/* 전체 구조도 — 전시/관리 · 이벤트/미션 · IA (사용자 제작 HTML 임베드). 위 '전시 관리-빌더 구조도' 다음에 배치. */}
      <section className="mt-7">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded bg-[#3617ce] px-2 py-0.5 text-[11px] font-bold text-white">구조도</span>
          <h3 className="text-[18px] font-bold text-slate-900">전시/관리 · 이벤트/미션 · IA — 전체 구조도</h3>
        </div>
        <p className="mb-3 text-[13px] leading-relaxed text-slate-500">
          메뉴 간 연계, 전체페이지 관리 ↔ 빌더/전체메뉴/배너 관계, 이벤트·미션 구조, IA를 한 문서로 정리했어요. 문서 안의 <b className="text-slate-700">탭(전시/관리 · 이벤트/미션 · IA)</b>으로 전환할 수 있어요.
        </p>
        <OverviewFrame />
      </section>
    </>
  );
}

// ───────────────────────── 리뷰 탭 ─────────────────────────
//  리뷰 진행 순서(3세션 × 약 1h)를 한눈에. 각 세션의 아젠다를 번호 순서대로 배치하고,
//  실제 메뉴에 대응하는 항목은 링크로 바로 이동. 근거: 2026-12-06 사용자 리뷰 순서.
type ReviewLink = { label: string; path: string };
type ReviewItem = { no: string; title: string; detail?: string; links?: ReviewLink[]; tags?: string[]; subs?: string[] };
type ReviewSession = { n: number; title: string; audience: string; duration: string; items: ReviewItem[] };

const REVIEW_SESSIONS: ReviewSession[] = [
  {
    n: 1, title: '이벤트 / 미션', audience: '이벤트·미션 실무자 질의응답', duration: '약 1h',
    items: [
      { no: '1', title: '이벤트·미션 메뉴 간 연계 설명', tags: ['장표'] },
      { no: '2', title: '전체 구조도', detail: '설명', tags: ['장표'] },
      { no: '3', title: '피드백 적용안 설명', detail: '장표로 대체, SB는 생략', tags: ['장표'] },
      { no: '4', title: '프로모션 관리 — 미션 설명', links: [{ label: '프로모션 관리', path: '/admin/events' }], tags: ['SB', '프로토타입'] },
      { no: '5', title: '조건 관리 설명', links: [{ label: '프로모션 관리', path: '/admin/events' }], tags: ['SB', '프로토타입'] },
      { no: '6', title: '당첨자 관리', tags: ['SB'] },
    ],
  },
  {
    n: 2, title: '전시 / 관리', audience: '전시·관리 실무자 질의응답', duration: '약 1h',
    items: [
      { no: '1', title: '코너 유형 관리', links: [{ label: '코너 유형 관리', path: '/admin/corner-types' }], subs: ['개요', '코너 유형 15개 유형 설명'] },
      {
        no: '2', title: '전시화면 관리 빌더 설명', links: [{ label: '전시화면 관리', path: '/admin/containers-test' }],
        subs: [
          '개요',
          '서비스 플로우 (등록 후 BO에서 등록된 FO 이미지)',
          '컨테이너 관리 > 전시화면 관리 빌더 진입 간략 설명',
          '빌더 케이스 설명 — 운영자 편성 · 운영자 편성+추천 · 구좌 전체 추천 위주',
          '└ 메인형 (추천형: 타이틀 + 추천형)',
          '└ 혜택형 — 이벤트형 [리스트형]',
          '└ 혜택형 — 혜택프로그램 [캐러셀형]',
          '└ 혜택형 — 이용지원형 [리스트형]',
        ],
      },
    ],
  },
  {
    n: 3, title: '개발 리뷰', audience: '김린아 질의응답', duration: '약 1h',
    items: [
      { no: '1', title: '개발 리뷰 대상 메뉴', detail: '지난 개발 리뷰 반영 현황' },
      { no: '2', title: '전체 페이지 관리 리뷰 반영 상세', detail: '전체 페이지 관리 등록 관계도', links: [{ label: '전체페이지 관리', path: '/admin/page-menu-b' }] },
      { no: '3', title: '전체 메뉴 관리 화면 가이드', links: [{ label: '전체페이지 관리', path: '/admin/page-menu-b' }] },
      { no: '4', title: '팝업 관리', detail: '앱 팝업 순서(AS-IS FO설계 기반) 설정 영역', links: [{ label: 'App 버전 관리', path: '/admin/app-versions' }] },
      { no: '5', title: '배너캠페인 관리 / App 버전 관리 리뷰 반영 상세', links: [{ label: '배너 캠페인 관리', path: '/admin/banner-campaigns' }, { label: 'App 버전 관리', path: '/admin/app-versions' }] },
      {
        no: '6', title: '리뷰장표 미포함 하위 메뉴 — 구두 대체 예정', tags: ['구두'],
        subs: [
          'App 위젯 관리 (배너 직접등록 → 배너캠페인 매핑 변경)',
          'App 스플래시 관리 (1차 리뷰 이후 변동 없음)',
          '로밍국가 관리 (FO설계 전으로 컬럼 AS-IS 기준, 데이터 국가별 통합)',
        ],
      },
    ],
  },
];

function TagChip({ label }: { label: string }) {
  const tone =
    label === '장표' ? 'bg-[#eef0f6] text-slate-500'
    : label === '구두' ? 'bg-amber-50 text-amber-700'
    : 'bg-[#f1f2ff] text-[#3617ce]';
  return <span className={cn('rounded px-1.5 py-0.5 text-[10.5px] font-bold', tone)}>{label}</span>;
}

function ReviewView() {
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-1 flex items-center gap-2 text-[15px] font-extrabold text-slate-900">
          <span className="inline-block h-[14px] w-[4px] rounded-sm bg-[#3617ce]" />리뷰 진행 순서
        </h2>
        <p className="text-[13px] font-medium leading-relaxed text-slate-600">
          3개 세션 · 각 세션 <b className="text-slate-800">실무자 질의응답까지 약 1h</b>. 세션 순서대로 진행하며, 메뉴 칩을 누르면 해당 화면으로 바로 이동합니다.
        </p>
      </section>

      {/* 한눈에 — 3세션 요약 스트립 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {REVIEW_SESSIONS.map((s) => (
          <a key={s.n} href={`#session-${s.n}`} className="group rounded-xl border border-[#dce0e5] bg-white p-4 transition hover:border-[#3617ce] hover:bg-[#f8f9fb]">
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3617ce] text-[13px] font-extrabold text-white">{s.n}</span>
              <span className="text-[11px] font-bold text-[#3617ce]">SESSION</span>
              <span className="ml-auto shrink-0 whitespace-nowrap rounded-md bg-[#f1f2ff] px-1.5 py-0.5 text-[10.5px] font-bold text-[#3617ce]">{s.duration}</span>
            </div>
            <p className="text-[15px] font-extrabold text-slate-900">{s.title}</p>
            <p className="mt-0.5 text-[12px] font-medium text-slate-500">{s.audience}</p>
            <p className="mt-2 text-[11.5px] font-semibold text-slate-400">아젠다 {s.items.length}개</p>
          </a>
        ))}
      </div>

      {/* 세션별 상세 아젠다 */}
      {REVIEW_SESSIONS.map((s) => (
        <section key={s.n} id={`session-${s.n}`} className="scroll-mt-4 overflow-hidden rounded-xl border border-[#dce0e5] bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-[#dce0e5] bg-[#f1f2ff] px-4 py-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3617ce] text-[13px] font-extrabold text-white">{s.n}</span>
            <span className="text-[15px] font-extrabold text-slate-900">{s.title}</span>
            <span className="text-[12px] font-medium text-slate-500">· {s.audience}</span>
            <span className="ml-auto rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#3617ce]">{s.duration}</span>
          </div>
          <ol className="divide-y divide-[#eef0f6]">
            {s.items.map((it) => (
              <li key={it.no} className="flex gap-3 px-4 py-3.5">
                <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[#c7bdff] bg-[#f8f9fb] text-[12px] font-bold text-[#3617ce]">{it.no}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[14px] font-bold text-slate-900">{it.title}</span>
                    {it.detail && <span className="text-[12.5px] font-medium text-slate-500">— {it.detail}</span>}
                    {it.tags?.map((t) => <TagChip key={t} label={t} />)}
                  </div>
                  {it.links && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {it.links.map((l) => (
                        <Link key={l.path + l.label} href={l.path} className="inline-flex items-center gap-1 rounded-md border border-[#c7bdff] bg-white px-2 py-0.5 text-[11.5px] font-bold text-[#3617ce] hover:bg-[#f1f2ff]">
                          {l.label}<span className="text-[10px]">↗</span>
                        </Link>
                      ))}
                    </div>
                  )}
                  {it.subs && (
                    <ul className="mt-1.5 space-y-1">
                      {it.subs.map((sub) => (
                        <li key={sub} className="flex gap-1.5 text-[12.5px] leading-relaxed text-slate-600">
                          <span className="text-slate-300">·</span><span>{sub}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

// ───────────────────────── 전체 메뉴 탭 ─────────────────────────
//  어드민(BO) 전체 메뉴를 도메인별(전시/관리 · 이벤트/미션)로 나열 + 한 줄 설명. 메뉴명 클릭 시 이동.
type MenuItem = { name: string; path?: string; desc: string; tag?: string };
type MenuDomain = { domain: string; en: string; items: MenuItem[] };
const ALL_MENUS: MenuDomain[] = [
  {
    domain: '전시 / 관리', en: 'Display & Manage',
    items: [
      { name: '전시화면 관리', path: '/admin/containers-test', desc: '채널 화면을 만드는 전시 빌더. 코너를 Template에 쌓고 분기·기간·개인화(수급)를 설정.' },
      { name: '코너 유형 관리', path: '/admin/corner-types', desc: '등록된 코너 원장을 조회·승인. 유형·배열·표시 항목 등 규격 확인(정의 변경은 SB 스튜디오).' },
      { name: '배너 캠페인 관리', path: '/admin/banner-campaigns', desc: '배너 원장(SSOT). 규격별 소재·문구·랜딩·전시 기간을 등록하고 승인.' },
      { name: '전체페이지 관리', path: '/admin/page-menu-b', desc: '페이지(Container) 원장·IA 트리. 페이지 유형·상태·URL·운영 채널을 관리.' },
      { name: '메뉴 관리', path: '/admin/menus', desc: '채널 네비게이션(메뉴) 구성과 노출 순서를 관리.' },
      { name: '댓글·리뷰 관리', path: '/admin/comments', desc: '댓글·리뷰 조회·노출 통제·답글, 신고 접수·차단을 한 곳에서(운영 관리로 통합 예정).', tag: '통합 예정' },
      { name: 'App 버전 관리', path: '/admin/app-versions', desc: '앱 버전과 업데이트 정책(권장/강제)·안내 팝업을 관리.' },
      { name: 'App 스플래시 관리', path: '/admin/app-splash', desc: '앱 실행 스플래시(런칭) 화면을 OS·기간별로 등록·승인·배포.' },
      { name: 'App 위젯 관리', path: '/admin/app-widgets', desc: '홈/잠금 등 앱 위젯의 노출·순서·게시 기간을 관리.' },
      { name: '로밍국가 관리', path: '/admin/roaming-countries', desc: '로밍 국가 정보·요금 데이터를 관리(국가별 데이터 통합).' },
      { name: '프리셋 관리', path: '/admin/corner-types/preset', desc: '코너 프리셋 백업·소통용 참고 화면.', tag: '백업' },
    ],
  },
  {
    domain: '이벤트 / 미션', en: 'Event & Mission',
    items: [
      { name: '프로모션 관리', path: '/admin/events', desc: '이벤트 전용 빌더(전시/관리와 별개). 참여·지급 조건을 조합해 이벤트를 구성·전시·승인.' },
      { name: '조건 관리', path: '/admin/events/conditions', desc: '접근·참여·지급 조건(마스터)을 등록·관리해 프로모션에서 불러와 사용.' },
      { name: '당첨자 관리', path: '/admin/events/winners', desc: '이벤트 당첨자 추첨·선정·조회.' },
    ],
  },
];

function AllMenusView() {
  const total = ALL_MENUS.reduce((a, d) => a + d.items.length, 0);
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-1 flex items-center gap-2 text-[15px] font-extrabold text-slate-900">
          <span className="inline-block h-[14px] w-[4px] rounded-sm bg-[#3617ce]" />전체 메뉴
        </h2>
        <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium leading-relaxed text-slate-600">
          어드민(BO) 전체 메뉴를 도메인별로 정리했습니다. 메뉴명을 누르면 해당 화면으로 이동합니다.
          <span className="rounded-md bg-[#f1f2ff] px-2 py-0.5 text-[12px] font-bold text-[#3617ce]">총 {total}개 메뉴</span>
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {ALL_MENUS.map((d) => (
          <section key={d.domain} className="overflow-hidden rounded-xl border border-[#dce0e5] bg-white">
            <div className="flex items-center gap-2 border-b border-[#dce0e5] bg-[#f1f2ff] px-4 py-3">
              <span className="text-[15px] font-extrabold text-slate-900">{d.domain}</span>
              <span className="text-[11px] font-bold text-[#3617ce]">{d.en}</span>
              <span className="ml-auto rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#3617ce]">{d.items.length}개</span>
            </div>
            <ul className="divide-y divide-[#eef0f6]">
              {d.items.map((it) => (
                <li key={it.name} className="px-4 py-3">
                  <div className="mb-0.5 flex flex-wrap items-center gap-1.5">
                    {it.path ? (
                      <Link href={it.path} className="text-[14px] font-bold text-[#3617ce] hover:underline">{it.name}</Link>
                    ) : <span className="text-[14px] font-bold text-slate-900">{it.name}</span>}
                    {it.tag && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">{it.tag}</span>}
                  </div>
                  <p className="text-[12.5px] font-medium leading-relaxed text-slate-600">{it.desc}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────── 리뷰 범위 탭 ─────────────────────────
//  전시/관리 · 이벤트/미션으로 나눈 '금번 리뷰 범위' + 미포함(구두/보조). 근거: 2026-12-06 사용자 리뷰 순서.
//  이벤트/미션 금번 리뷰 범위 = SB v0.4 개발리뷰 Figma 노드(2026-12-06 사용자 제공).
const FIGMA_DEV = 'https://www.figma.com/design/zYURazGD1Hp45Pe9Gh5AY8/-%E2%9C%85Release--SB_%EC%A0%84%EC%8B%9C-%EB%A7%88%EC%BC%80%ED%8C%85--v0.4-%EA%B0%9C%EB%B0%9C%EB%A6%AC%EB%B7%B0-?node-id=';
const fg = (node: string) => `${FIGMA_DEV}${node}`;
type ScopeSub = { label: string; href: string; done?: boolean }; // done = 지난 리뷰에서 완료
type ScopeItem = { no: string; title: string; desc?: string; path?: string; figma?: string; group?: ScopeSub[]; done?: boolean; detail?: boolean; now?: boolean };
type ScopeExtra = { label: string; note?: string };
type ScopeTier = { title: string; hint?: string; items: ScopeItem[] };
type ScopeDomain = {
  domain: string; en: string; sessions: string;
  tiers?: ScopeTier[];        // 전시/관리: 핵심 → 나머지 2단
  items?: ScopeItem[];        // 이벤트/미션: 단일 리스트 + extras
  extraTitle?: string; extras?: ScopeExtra[];
};
const REVIEW_SCOPE: ScopeDomain[] = [
  {
    domain: '전시 / 관리', en: 'Display & Manage', sessions: '세션 2 · 세션 3',
    tiers: [
      {
        title: '핵심 — 집중 설명', hint: '코너 유형 + 전시 화면(컨테이너 · 빌더)',
        items: [
          { no: '1', title: '코너 유형 관리', figma: fg('19009-9084'), desc: '개요 · 코너 유형 15종 설명' },
          {
            no: '2', title: '전시화면 관리 — 컨테이너 · 빌더',
            desc: '서비스 플로우 · 빌더 진입 · 케이스(운영자 편성 / +추천 / 구좌 전체 추천)',
            group: [
              { label: '컨테이너 관리', href: fg('16386-13886') },
              { label: '빌더', href: fg('22113-34278') },
            ],
          },
        ],
      },
      {
        title: '나머지',
        items: [
          { no: '1', title: '팝업 관리', figma: fg('17784-27325'), now: true, desc: '앱 팝업 순서(AS-IS FO설계 기반) 설정 영역' },
          { no: '2', title: '배너 캠페인 관리', figma: fg('10157-1774'), done: true, detail: true },
          { no: '3', title: '전체 페이지 관리', figma: fg('10966-7026'), done: true, detail: true, desc: '등록 관계도' },
          { no: '4', title: '전체 메뉴 관리', figma: fg('4713-1599'), done: true, detail: true, desc: '화면 가이드' },
          { no: '5', title: 'App 버전 관리', figma: fg('6430-208'), done: true },
          { no: '6', title: 'App 스플래시 관리', figma: fg('7600-5675'), done: true },
          { no: '7', title: 'App 위젯 관리', figma: fg('7682-3555'), done: true },
          { no: '8', title: '로밍국가 관리', figma: fg('7877-5859'), done: true },
        ],
      },
    ],
  },
  {
    domain: '이벤트 / 미션', en: 'Event & Mission', sessions: '세션 1',
    items: [
      {
        no: '1', title: '댓글 · 이벤트 · 미션',
        desc: '댓글관리·이벤트는 지난 리뷰에서 완료 — 미션 설명과 함께 여기서 짚어요',
        group: [
          { label: '댓글관리', href: fg('6862-28358'), done: true },
          { label: '프로모션관리: 이벤트', href: fg('4712-1597'), done: true },
          { label: '프로모션관리: 미션', href: fg('22073-7577') },
        ],
      },
      { no: '2', title: '당첨자 관리', figma: fg('16443-1643') },
      { no: '3', title: '조건 관리', figma: fg('19002-84000') },
    ],
    extraTitle: '보조 설명 — 장표로 진행',
    extras: [
      { label: '이벤트·미션 메뉴 간 연계' },
      { label: '전체 구조도' },
      { label: '피드백 적용안', note: '장표로 대체, SB는 생략' },
    ],
  },
];

function ScopeBadges({ it }: { it: ScopeItem }) {
  return (
    <>
      {it.now && <span className="rounded bg-[#f1f2ff] px-1.5 py-0.5 text-[10px] font-bold text-[#3617ce]">금번</span>}
      {it.done && <span className="rounded bg-[#e7f6ec] px-1.5 py-0.5 text-[10px] font-bold text-[#00a058]">1차 리뷰 완료</span>}
      {it.detail && <span className="rounded bg-[#fff4e5] px-1.5 py-0.5 text-[10px] font-bold text-[#b45309]">상세 설명 예정</span>}
    </>
  );
}
function ScopeItemRow({ it }: { it: ScopeItem }) {
  return (
    <li className="flex gap-3 rounded-lg border border-[#e8ecef] bg-[#f8f9fb] px-3 py-2.5">
      <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#3617ce] text-[12px] font-bold text-white">{it.no}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {it.path ? (
            <Link href={it.path} className="text-[13.5px] font-bold text-[#3617ce] hover:underline">{it.title}</Link>
          ) : it.figma ? (
            <a href={it.figma} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[#3617ce] hover:underline">{it.title}<span className="text-[10px]">↗</span></a>
          ) : <span className="text-[13.5px] font-bold text-slate-900">{it.title}</span>}
          <ScopeBadges it={it} />
        </div>
        {it.desc && <p className="mt-0.5 text-[12px] font-medium leading-relaxed text-slate-500">{it.desc}</p>}
        {it.group && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {it.group.map((g) => (
              <li key={g.label} className="flex flex-wrap items-center gap-1.5">
                <a href={g.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-[#c7bdff] bg-white px-2 py-0.5 text-[12px] font-bold text-[#3617ce] hover:bg-[#f1f2ff]">{g.label}<span className="text-[9px]">↗</span></a>
                {g.done
                  ? <span className="rounded bg-[#e7f6ec] px-1.5 py-0.5 text-[10px] font-bold text-[#00a058]">지난 리뷰 완료</span>
                  : <span className="rounded bg-[#f1f2ff] px-1.5 py-0.5 text-[10px] font-bold text-[#3617ce]">금번 설명</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
function ReviewScopeView() {
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-1 flex items-center gap-2 text-[15px] font-extrabold text-slate-900">
          <span className="inline-block h-[14px] w-[4px] rounded-sm bg-[#3617ce]" />리뷰 범위
        </h2>
        <p className="text-[13px] font-medium leading-relaxed text-slate-600">
          금번 리뷰 범위를 <b className="text-slate-800">전시/관리</b>와 <b className="text-slate-800">이벤트/미션</b>으로 나눴습니다. 메뉴명을 누르면 해당 화면으로 이동합니다.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {REVIEW_SCOPE.map((d) => (
          <section key={d.domain} className="flex flex-col overflow-hidden rounded-xl border border-[#c7bdff] bg-white">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#dce0e5] bg-[#f1f2ff] px-4 py-3">
              <span className="text-[15px] font-extrabold text-slate-900">{d.domain}</span>
              <span className="text-[11px] font-bold text-[#3617ce]">{d.en}</span>
              <span className="ml-auto rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#3617ce]">{d.sessions}</span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              {d.tiers ? (
                d.tiers.map((tier, ti) => (
                  <div key={tier.title} className={ti > 0 ? 'mt-4' : ''}>
                    <p className="mb-0.5 text-[12px] font-extrabold tracking-wide text-[#3617ce]">{tier.title}</p>
                    {tier.hint && <p className="mb-2 text-[11.5px] font-medium text-slate-400">{tier.hint}</p>}
                    <ol className="mt-1.5 flex flex-col gap-2">
                      {tier.items.map((it) => <ScopeItemRow key={it.no} it={it} />)}
                    </ol>
                  </div>
                ))
              ) : (
                <>
                  <p className="mb-2.5 text-[12px] font-extrabold tracking-wide text-[#3617ce]">금번 리뷰 범위</p>
                  <ol className="flex flex-col gap-2">
                    {d.items?.map((it) => <ScopeItemRow key={it.no} it={it} />)}
                  </ol>
                  {d.extras && (
                    <div className="mt-4 rounded-lg border border-dashed border-[#c4c9cf] bg-white p-3.5">
                      <p className="mb-2 text-[11.5px] font-bold text-slate-500">{d.extraTitle}</p>
                      <div className="flex flex-col gap-1.5">
                        {d.extras.map((e) => (
                          <div key={e.label} className="flex flex-wrap items-baseline gap-1.5">
                            <span className="rounded-md bg-[#eef0f6] px-2 py-0.5 text-[11.5px] font-bold text-slate-600">{e.label}</span>
                            {e.note && <span className="text-[11.5px] font-medium text-slate-400">{e.note}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ───────────────────────── 거버넌스 탭 ─────────────────────────
//  "누가 무엇을 정하나"를 한눈에. 색은 회색 + 포인트 1색(#3617ce)만. 근거: CLAUDE.md(Container) · 순서 1안.
function GovQ({ no, q, answer, children }: { no: number; q: string; answer: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[#dce0e5] bg-white p-5">
      <p className="mb-1 text-[12px] font-bold text-[#3617ce]">Q{no}</p>
      <h3 className="mb-3 text-[16px] font-extrabold leading-snug text-slate-900">{q}</h3>
      <p className="mb-4 border-l-[3px] border-[#3617ce] pl-3 text-[14px] font-bold leading-relaxed text-slate-800">{answer}</p>
      {children}
    </section>
  );
}
// 담당 → 역할 한 줄 (단색).
//  좌우 패딩이 없어 글자가 테두리에 붙어 읽기 어려웠다 → 셀 패딩을 주고 행간을 넓힘(2026-10-08).
function GovRow({ who, what, strong }: { who: string; what: React.ReactNode; strong?: boolean }) {
  return (
    <div className={cn('grid grid-cols-[128px_1fr] gap-4 border-t border-[var(--line2)] px-4 py-3.5 first:border-t-0', strong && 'bg-[#f1f2ff]/60')}>
      <span className="text-[13px] font-bold leading-relaxed text-[var(--ink)]">{who}</span>
      <span className="text-[13px] leading-[1.7] text-[var(--ink2)]">{what}</span>
    </div>
  );
}
function GovernanceView() {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] leading-relaxed text-slate-500">
        운영에서 <b className="text-slate-800">“누가 무엇을 정하나”</b>를 한눈에. 원칙은 딱 하나 —
        <b className="text-[#3617ce]"> 코너는 껍데기(규격), 콘텐츠는 빌더에서, 고객마다 실제는 CVM.</b>
      </p>

      {/* Q1 — 코너는 껍데기 */}
      <GovQ no={1} q="코너에 콘텐츠를 미리 넣나요? 빌더에서 넣나요?"
        answer={<>코너 유형은 <u>껍데기(규격)만</u>. 콘텐츠(상품·배너·문구·개수·이름)는 <u>빌더(전시화면 관리)에서</u> 매핑해요.</>}>
        <div className="rounded-lg border border-[#dce0e5]">
          <GovRow who="코너 유형" what={<>DS 포털 <b>껍데기</b>를 등록(배열·레이아웃·어떤 API를 쓰는지). <b>콘텐츠는 없음</b>.</>} />
          <GovRow who="빌더(전시화면)" what={<>코너를 쌓고 <b>이름·텍스트·노출 개수·상품/배너·수급 방식</b>(직접 지정 / 조건 / CVM)을 설정. 미리보기 즉시.</>} strong />
          <GovRow who="DS 포털" what={<><b>Atom·Component</b>를 소유. 코너·템플릿·컨테이너는 어드민이 구성.</>} />
        </div>
        <p className="mt-3.5 text-[12.5px] leading-[1.7] text-[var(--ink3)]">
          왜냐면 — 같은 배너 코너라도 <b className="text-slate-700">A페이지=S18, B페이지=iPhone</b>이면, 콘텐츠를 코너에 박아두면 코너를 매번 새로 만들어야 해요. <b className="text-slate-700">껍데기 1개 + 페이지별 콘텐츠</b>가 효율적(T우주 방식). 그래서 <b className="text-[#3617ce]">코너 불러오기는 데이터 없는 가이드</b>로 와요.
        </p>
      </GovQ>

      {/* Q1b — 노출 순서 */}
      <GovQ no={2} q="노출 순서는 누가 정해요?"
        answer={<><u>기본 순서는 빌더(운영자)</u>가, <u>실제 순서는 CVM이 고객마다</u> 정해요.</>}>
        <div className="rounded-lg border border-[#dce0e5]">
          <GovRow who="빌더(전시화면)" what={<>코너 <b>배치 순서·위치 고정</b> + 운영자 편성이면 상품·혜택 <b>순서를 직접</b>.</>} />
          <GovRow who="CVM (자동)" what={<>수급이 CVM이면 <b>실제 순서를 고객마다</b> 정해요(비고정 코너를 세그먼트별 재정렬). 미리보기는 기본만.</>} strong />
        </div>
      </GovQ>

      {/* Q3 — 컨테이너 단위 */}
      <GovQ no={3} q="전체 페이지 관리는 왜 ‘컨테이너’ 단위예요? 템플릿 단위로 하면 안 돼요?"
        answer={<>페이지는 <u>‘컨테이너(화면 1개)’ 단위로만</u> 관리해요. 템플릿 단위로는 <u>관리하면 안 돼요.</u></>}>
        <div className="rounded-lg border border-[#dce0e5] bg-[#f8f9fb] p-4">
          <p className="mb-2 text-[13px] font-bold text-slate-800">쉽게 — 집 주소와 인테리어처럼</p>
          <p className="text-[13px] leading-relaxed text-slate-600">
            <b>컨테이너 = 집 주소</b>(화면 1개, 하나뿐). <b>템플릿 = 그 집의 상황별 인테리어</b>(로그인/세그먼트/기간마다 다른 버전, 여러 개).<br />
            메뉴·URL은 <b>주소(컨테이너)로만</b> 보내요. 그날 어떤 인테리어(템플릿)를 보여줄지는 <b>들어온 뒤 상황 보고(런타임)</b> 정해요.
          </p>
        </div>
        <p className="mb-2 mt-4 text-[13px] font-bold text-slate-800">템플릿 단위로 관리하면 생기는 문제</p>
        <ul className="space-y-2 text-[13px] leading-[1.7] text-[var(--ink2)]">
          <li className="flex gap-2"><span className="text-slate-400">·</span><span>한 페이지가 <b>여러 줄</b>로 쪼개져요(로그인용·비로그인용·기간용…). 목록이 금세 지저분해져요.</span></li>
          <li className="flex gap-2"><span className="text-slate-400">·</span><span>메뉴·URL이 <b>어느 템플릿을 가리켜야 할지</b> 애매해져요. 메뉴는 ‘화면’을 부르지 ‘그날의 버전’을 부르지 않아요.</span></li>
          <li className="flex gap-2"><span className="text-slate-400">·</span><span>“어떤 페이지가 있나(목록·IA)”와 “어떻게 달라지나(분기 로직)”가 <b>뒤섞여요</b>.</span></li>
        </ul>
        <div className="mt-4 rounded-lg border border-[#dce0e5]">
          <GovRow who="전체페이지 관리" what={<><b>컨테이너(페이지)</b>를 등록·상태·IA 트리·전체 메뉴(네비게이션) 연결. 메뉴 관리·페이지 개발 설정을 모두 흡수.</>} />
          <GovRow who="빌더(전시화면)" what={<>그 컨테이너 <b>안의 템플릿·코너</b>(분기·기간·배치)를 다뤄요.</>} />
        </div>
      </GovQ>

      {/* Q4 — 베리에이션 */}
      <GovQ no={4} q="문구·노출 타입 ‘베리에이션’은 누가 등록해요?"
        answer={<><u>빌더에서 후보를 등록</u>하고(콘텐츠니까), <u>그중 하나를 CVM이 고객마다</u> 골라요.</>}>
        <div className="rounded-lg border border-[#dce0e5]">
          <GovRow who="빌더(전시화면)" what={<>각 컴포넌트의 <b>문구 베리에이션</b>(타겟별 대체 문구)과 <b>노출 타입 베리에이션</b>(코너 유형 카탈로그에서 골라 2~3개 조합)을 등록.</>} />
          <GovRow who="CVM (자동)" what={<>고객 세그먼트로 <b>후보 중 하나를 택1</b>(런타임). 미리보기는 기본(첫 후보)만.</>} strong />
        </div>
        <p className="mt-3.5 text-[12.5px] leading-[1.7] text-[var(--ink3)]">
          원리는 <b className="text-slate-700">“재료는 우리가(빌더에서 등록), 조합은 CVM”</b> — 베리에이션도 콘텐츠라 빌더에서. 노출 타입의 <b>후보 목록</b>은 코너 유형(껍데기)에 등록된 배열·레이아웃에서 골라요.
        </p>
      </GovQ>
    </div>
  );
}

// ───────────────────────── CVM 노출 탭 ─────────────────────────
//  "CVM이 빌더 어디에·어떻게 노출되나"를 한눈에. 근거: 2026-10-01 스크럼 CVM · 2026-10-06/07 회의 · POL-REC v0.23 · CLAUDE.md.
function CvmCard({ no, title, children }: { no: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[#dce0e5] bg-white p-5">
      <p className="mb-1 text-[12px] font-bold text-[#3617ce]">{no}</p>
      <h3 className="mb-3 text-[16px] font-extrabold leading-snug text-slate-900">{title}</h3>
      {children}
    </section>
  );
}
function CvmSpotRow({ where, what, ui }: { where: string; what: React.ReactNode; ui: string }) {
  return (
    <div className="grid grid-cols-[120px_1fr_132px] gap-3 border-t border-[var(--line2)] px-4 py-3 first:border-t-0">
      <span className="text-[13px] font-bold leading-relaxed text-[var(--ink)]">{where}</span>
      <span className="text-[13px] leading-[1.7] text-[var(--ink2)]">{what}</span>
      <span className="text-[11.5px] leading-relaxed text-[var(--ink3)]">{ui}</span>
    </div>
  );
}
function CvmView() {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] leading-relaxed text-slate-500">
        CVM이 <b className="text-slate-800">빌더 어디에·어떻게</b> 노출되는지. 한 줄 원칙 —
        <b className="text-[#3617ce]"> 재료(후보)는 운영자가 빌더에서, 조합·택1·순위는 CVM이 고객마다.</b>
      </p>

      {/* ① 개인화 요소 */}
      <CvmCard no="① CVM이 제공하는 것" title="개인화 요소 — 코너 안에서 고객마다 달라지는 것">
        <div className="rounded-lg border border-[#dce0e5]">
          <GovRow who="콘텐츠(핵심)" what={<>상품·혜택·업무. 큰 후보 풀(50·300개)에서 <b>고객별 N개(3~5) 선별·순위</b>. “3개 등록 3개 노출”이 아니라 풀에서 골라줘요.</>} strong />
          <GovRow who="문구" what={<>타겟별 대체 문구 중 <b>고객마다 택1</b> (문구 베리에이션).</>} />
          <GovRow who="레이아웃" what={<>등록된 노출 타입 중 <b>택1</b> (노출 타입 베리에이션 — 스크럼상 ‘부차적’).</>} />
          <GovRow who="배치 순서" what={<>비고정 코너를 <b>런타임 재정렬</b>(고정 코너 제외).</>} />
          <GovRow who="값 바인딩" what={<>이름·등급·바코드 등 고객정보 표시(@me:key) — 수급 방식과 <b>별개</b>.</>} />
        </div>
      </CvmCard>

      {/* ② 거버넌스 */}
      <CvmCard no="② 어디서 정하나" title="CVM 설정은 빌더 Corner에서 (2026-10-07 변경)">
        <p className="mb-3 border-l-[3px] border-[#3617ce] pl-3 text-[13.5px] font-bold leading-relaxed text-slate-800">
          전에는 ‘코너 유형 관리에서 CVM 정의’였지만, 2026-10-07 회의로 <u>개인화(CVM)는 빌더 Corner에서 적용</u>으로 바뀌었어요.
        </p>
        <div className="rounded-lg border border-[#dce0e5]">
          <GovRow who="코너 유형 관리" what={<>껍데기(규격)만 정의·승인. <b>CVM 설정 없음</b>.</>} />
          <GovRow who="빌더(Corner)" what={<>소재 채우기 + <b>개인화(CVM) 적용 전부</b>(수급 방식·요청·폴백·베리에이션).</>} strong />
          <GovRow who="룰(세그먼트)" what={<>어드민이 <b>안 적어요</b>. CVM 블랙박스(AI)가 판정 — 세그는 CVM/C360/세일즈포스 입력, 어드민은 <b>룰값 표시만</b>.</>} />
        </div>
      </CvmCard>

      {/* ③ 빌더 노출 지점 */}
      <CvmCard no="③ 빌더 어디에 뜨나" title="수급 = CVM 켠 코너에서만 노출">
        <div className="rounded-lg border border-[#dce0e5]">
          <div className="grid grid-cols-[120px_1fr_132px] gap-3 bg-[#f3f4f8] px-4 py-2.5 text-[11px] font-bold text-[var(--ink2)]">
            <span>지점</span><span>무엇</span><span>현재 위치</span>
          </div>
          <CvmSpotRow where="수급 방식" what={<>CVM 기반 / 운영자 편성 택1. CVM 켠 코너만 아래가 열림.</>} ui="② 수급" />
          <CvmSpotRow where="요청(풀→택M)" what={<>CVM에 무엇을·몇 개 달라고 할지 + 콘텐츠 묶음 N중M 보충.</>} ui="③ 요청 · 보충 배지" />
          <CvmSpotRow where="폴백" what={<>응답 없을 때(미노출 / 운영자 편성). 미리보기는 항상 폴백 기준.</>} ui="④ 폴백" />
          <CvmSpotRow where="문구 베리에이션" what={<>타겟별 대체 문구(CVM 택1). 등록=아톰 ＋문구 / 요약=‘문구 한눈에 보기’.</>} ui="CVM 흐름(폴백 옆)" />
          <CvmSpotRow where="노출 타입 베리에이션" what={<>레이아웃 후보 2~3개(CVM 택1).</>} ui="CVM 흐름(폴백 옆)" />
          <CvmSpotRow where="배치 순서" what={<>비고정 코너 런타임 재정렬. 위치 고정(Lock)은 제외.</>} ui="템플릿 배치 · 순서 예시" />
          <CvmSpotRow where="값 바인딩" what={<>이름·등급·바코드 = @me:key 고객정보(수급과 별개).</>} ui="아톰 바인딩" />
        </div>
        <div className="mt-3.5 rounded-lg bg-[#f1f2ff]/60 px-4 py-3 text-[12.5px] leading-[1.8] text-slate-700">
          CVM 흐름 묶음(수급=CVM일 때만):{' '}
          <b className="text-[#3617ce]">③ 요청 → ④ 폴백 → [개인화 베리에이션: 노출 타입 + 문구] → ⑤ 출처</b>
        </div>
      </CvmCard>

      {/* ④ 미확정 */}
      <section className="rounded-xl border border-[#f2c6a3] bg-[#fff7f1] p-5">
        <p className="mb-1 text-[12px] font-bold text-[#c2410c]">④ 아직 확정 전</p>
        <h3 className="mb-3 text-[16px] font-extrabold leading-snug text-slate-900">회의에서 열려 있는 쟁점</h3>
        <ul className="space-y-2 text-[13px] leading-[1.7] text-[var(--ink2)]">
          <li className="flex gap-2"><span className="text-[#c2410c]">·</span><span><b>연동 지점·에셋 등록 위치</b> — ‘어드민 등록 + CVM 데이터 수신’(우리 안) vs ‘CVM 등록’.</span></li>
          <li className="flex gap-2"><span className="text-[#c2410c]">·</span><span><b>코너 순서 개인화</b> — 세일즈포스 “불가” vs 우리 “원함”.</span></li>
        </ul>
      </section>

      <p className="text-[11px] leading-relaxed text-slate-400">
        근거 — 2026-10-01 데일리 스크럼(CVM) · 2026-10-06/07 회의 · 추천 정책서 POL-REC v0.23 · CLAUDE.md.
      </p>
    </div>
  );
}

// ───────────────────────── 탭 셸 ─────────────────────────
export function StructureTabs() {
  // 거버넌스·CVM 노출 탭은 제외(2026-12-06 사용자 요청). GovernanceView·CvmView 정의는 추후 복구용으로 남겨둠.
  const [tab, setTab] = useState<'map' | 'menus' | 'scope' | 'review'>('map');
  return (
    <div>
      <PageTabs
        tabs={[{ key: 'map', label: '구조도' }, { key: 'menus', label: '전체 메뉴' }, { key: 'scope', label: '리뷰 범위' }, { key: 'review', label: '리뷰 순서' }]}
        value={tab}
        onChange={(k) => setTab(k as 'map' | 'menus' | 'scope' | 'review')}
      />
      {tab === 'map' ? <StructureView /> : tab === 'menus' ? <AllMenusView /> : tab === 'scope' ? <ReviewScopeView /> : <ReviewView />}
    </div>
  );
}
