# MEGAGEN 콘텐츠 허브 v5 — 멀티 레퍼런스 통합 설계 & 검증 기준

> 작성: 2026-12-30 · 로컬 전용 (`v2/`·`v3/`·`v4/`·루트·시트 원본 무영향, git 미실행)

## 1. 멀티 레퍼런스 장점 통합 설계

| 영역 | 참고 레퍼런스 | v5 적용 포인트 |
| --- | --- | --- |
| **세일즈 인에이블먼트** | Highspot · Showpad · Seismic · Veeva Vault CLM | 상황별 1탭 진입 스트립, 카톡 묶음 발송함(1~5개 일괄 복사), Pass-the-iPad 전체화면 발표 모드(내부 UI 완전 숨김 + 종료 시 카톡 발송 브릿지) |
| **DAM / 미디어 탐색** | Frame.io · Brandfolder · Vimeo | 16:9 영상·9:16 숏폼·세로형 PDF 적응형 카드(잘림 0건), 목록 스크롤 유지 비차단 우측 420px 퀵 인스펙터, 안전한 썸네일 폴백 카드 |
| **엔터프라이즈 UX** | Linear · Stripe · Raycast | `Cmd+K` / `/` 동의어 커맨드 팔레트(`블다`, `물방울`, `상악동`, `전악`, `가이드` 등), 1px 구조선, `tabular-nums`, 고대비 타이포 |
| **모바일 현장 UX** | Toss · Airbnb | 375px 가로 넘침 0px, 독립 행 풀폭 B2B/B2C 세그먼트, 모든 인터랙션 44px+ 터치 타겟, 하단 엄지 독 + 하단 시트 인스펙터 |

## 2. 비주얼 시스템 (Warm Clinical Paper)
- Canvas `#F7F6F2` · Surface `#FFFFFF` · Subtle `#EFECE6` · Border `#E4E1DA`
- Ink `#14171A` / `#4B5563` · B2B Cobalt `#0F4C81` · B2C Teal `#0D7A6F` · Kakao `#FEE500` · Stage `#111315`

## 3. 1회 브라우저 검증 체크리스트 (PC 1440×900 · Mobile 375×812)
1. 실시간 `ShowroomData` 연동(B2B/B2C 노출 건수 일치) 및 콘솔 오류 0건
2. PC 1440px: 우측 420px 인스펙터에서 16:9 영상·9:16 숏폼·세로 PDF 미리보기 넘침/가림 0건
3. Mobile 375px: 가로 오버플로 0px, B2B/B2C 세그먼트 잘림 0건, 핵심 버튼 터치 타겟 ≥44px, 하단 독↔발송함 겹침 0건
4. 워크플로우: `Cmd+K` 동의어 검색, 발송함 1~5개 담기→카톡 묶음 복사, Pass-the-iPad 발표 모드→종료 브릿지, B2C 환자용 문구·파일명 정제 100% 통과
