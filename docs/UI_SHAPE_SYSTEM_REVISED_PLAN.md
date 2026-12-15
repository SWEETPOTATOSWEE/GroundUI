# UI Shape System — Re-baselined Plan

상태: 구현 완료. 이 계약은 가변 Squircle→Pill 모핑 설계를 대체했다. Chrome G2 경로와 fallback renderer의 자동 검증이 통과했으며, fallback 계수의 실제 비지원 브라우저 시각 검증만 남아 있다.

## 결정

Pill과 n=3 squircle 사이를 연속 보간하는 형태는 제품 옵션으로 제공하지 않는다. 중간 모양은 독립된 디자인 역할이 아니며, 곡률 파라미터·aspect ratio·크기 변화에 따라 모양과 계산량이 달라지는 문제를 만든다. 각 요소는 명시적으로 하나를 선택한다.

| `border-shape` G2 지원 | G2 미지원 |
| --- | --- |
| G2 Pill | 일반 Pill (`border-radius: 9999px`) |
| n=3 Squircle | 보정된 일반 원형 모서리 |
| Concentric 평행 자식 경로 | 일반 모서리 반경을 이용한 Concentric 근사 |

브라우저 판정은 UA 이름이 아니라 `CSS.supports("border-shape", ...)`로 한다. `corner-shape`만 지원하고 G2 `border-shape`를 지원하지 않는 브라우저도 미지원 경로를 따른다. 정확한 Circle은 이 세 렌더 선택과 독립된 기본 도형으로 항상 보존한다.

## Circle 기본 도형

`shape-circle`은 G2 지원 여부와 무관하게 항상 `border-radius: 50%`로 그리는 정확한 원형 역할이다. G2 Pill 곡률 프로필이나 fallback 반경 보정을 거치지 않고 runtime path도 생성하지 않는다. 이 역할은 원형이 필요한 아바타, 라디오, thumb, 상태 점, 정사각형 아이콘 컨트롤에 쓴다. 원형 의미가 필요한 컴포넌트는 Pill로 치환하지 않는다.

## 형상 계약

- **Pill**은 `shape-pill`처럼 사용처가 명시적으로 선택한다. radius 값, 화면 크기, aspect ratio 임계치에 따라 다른 역할로 자동 전환하지 않는다. G2 경로는 기존 단조 곡률 pill 프로필을 고정 형상으로 보존하고, 요소의 실제 border box에 맞춰 좌표만 스케일한다. 미지원 경로는 표준 CSS pill을 쓴다.
- **Squircle**은 `shape-squircle`이 선택하는 고정 n=3 Lamé 곡선 `|x/a|³ + |y/b|³ = 1`이다. G2 지원 경로는 같은 기준 형상을 G2 path로 렌더한다. 반경 또는 크기에 따른 Pill 모핑은 없다.
- **Concentric**은 부모 형상과 실제 측정 크기를 기준으로 안쪽 평행 경로를 만든다. G2 지원에서는 부모 경로의 유클리드 normal offset을 쓴다. 미지원에서는 부모의 보정된 원형 radius와 균일 inset으로 자식 `border-radius`를 계산한다. 이는 원형 코너에서만 정확한 평행이며 squircle의 픽셀 단위 정확한 대체라고 주장하지 않는다.
- 정사각형 Pill은 Pill 역할에 포함한다. 구현 전제는 G2 경로가 정사각형에서 자기 교차나 네 모서리 이음 불연속 없이 닫히는 것이다. 이를 충족하지 못하면 정사각형 control은 명시적인 표준 원형 표시를 쓴다. 이 예외는 구현 검증에서 결정하고 자동 모핑으로 숨기지 않는다.

## 미지원 브라우저 반경 보정

일반 원형 `border-radius`는 n=3 squircle보다 코너 전체에서 더 많이 둥글어 보인다. 단일 CSS 원호로 곡률 분포를 재현할 수는 없으므로, 코너가 차지하는 잘림 면적을 같게 하는 보정값 **0.7374**를 사용한다.

`r_fallback = 0.7374 × r_design`

단위 n=3 코너의 잘리는 면적은 `A₃ = ∫₀¹ (1 − (1 − x³)^(1/3)) dx ≈ 0.1167`이고, 반경 1인 원형 코너 면적은 `A○ = 1 − π/4 ≈ 0.2146`이다. `sqrt(A₃/A○) ≈ 0.7374`로 원형 코너 반경을 줄이면 두 방식이 잘라내는 면적이 같다. Playground의 임시 N 변경은 이 식으로 보정값도 함께 계산한다. 이는 하나의 투명한 기하 기준이지 전 구간 곡선 일치나 사용자 평가를 입증하는 숫자는 아니다. 구현 전후에 8/12/16/24px 의도 반경, 작은 control·넓은 surface·다크/라이트 배경을 동일 크기 브라우저 캡처로 비교하고, 시각 검토에서 채택 여부를 확정한다. 한 값이 작은 코너와 큰 코너에서 모두 부적절하면 두 개의 명시적인 보정 token을 검증하며 임의로 요소별 값을 늘리지 않는다.

보정은 Squircle 대체인 일반 원형 코너에만 적용한다. 표준 Pill은 언제나 `9999px`이고, Concentric은 보정된 부모 원호에서 inset만큼 radius를 줄여 둥근 경로의 평행 offset을 유지한다.

## GroundUI radius lint

`shape:check`를 GroundUI 전체 component CSS와 사용처별 variant를 검사하는 차단 lint로 확장한다.

- 일반 코너의 의도 반경 `r`은 해당 component/variant의 지원 크기 중 짧은 변 `L`에 대해 `r ≤ L/2`여야 한다. 초과하면 자동 브라우저 클램프에 기대지 않고 lint 오류로 실패시킨다.
- `shape-pill`은 숫자 corner radius 역할이 아니므로 9999px 의도값만 허용하고 해당 상한 검사를 면제한다. radius token을 Pill에 혼용하면 오류다.
- `shape-circle`은 숫자 반경과 G2 지원 여부를 사용하지 않으며 `border-radius: 50%`로 렌더한다. 크기가 정적으로 알려진 경우 lint는 width와 height가 같은지 검사하고, 동적 크기는 개발 runtime 진단으로 비정사각형 box를 경고한다.
- Concentric 자식은 radius를 독립 지정하지 않고 부모/inset 계약을 사용한다. 자식 경로가 자식 box를 벗어나거나 inset이 불가능하면 실패한다.
- CSS 변수, Tailwind utility, variant 및 vendor GroundUI CSS까지 토큰을 해석해 검사한다. 폭·높이가 정적으로 지정된 경우 `shape:check`가 한계를 계산해 실패시킨다. 콘텐츠/반응형 크기는 개발 runtime이 실제 border box를 재어 `data-shape-radius-lint`와 console warning을 남기고, component size variant fixture에서 경계와 초과값을 검증한다.
- 오류 메시지는 component, slot, variant, radius, 최소 짧은 변, 허용 상한을 출력한다. 기존 예외는 이름과 근거가 있어야 하며 광범위한 allowlist는 금지한다.

## 정리 및 마이그레이션 순서

1. 이 문서와 `UI_SHAPE_SYSTEM.md`, `UI_SHAPE_COMPONENT_PRESETS.md`, 프론트엔드 디자인 가이드를 유일한 새 계약으로 맞춘다.
2. 우선 컴포넌트 size 계약과 radius lint를 구현해 현재 GroundUI CSS의 위반 목록을 만든다. preset을 낮추거나 pill 역할을 명시하여 위반을 없앤다.
3. API를 `shape-pill`, `shape-squircle`, `shape-circle`, `shape-concentric`으로 교체한다. legacy 호환 layer는 만들지 않는다.
4. 반경 자동 모핑, radius/aspect 기반 pill 선택을 제거한다. 고정 G2 Pill 경로, 기본 n=3 squircle과 Playground 전용 N 비교, 평행 offset에 실제로 필요한 geometry와 공통 runtime만 남긴다.
5. 지원/미지원 두 renderer를 브라우저에서 비교한다. radius 초과 lint fixture, 크기/aspect 극단치, nested inset, resize, transform press animation, reduced motion을 검증한다.
6. 실제 사용 화면과 100/500 shape stress scene을 production build에서 재어 geometry, style, paint/raster 시간을 따로 보고한다. 성능 개선이나 영향 없음은 측정 전 주장하지 않는다.
7. 구현 완료 뒤 이 계약과 모순되거나 새 geometry에서 사용하지 않는 테스트·문서만 삭제한다. `docs/shape-feasibility/verify-geometry.mjs`의 이전 circle 별도 역할 전제도 새 Pill 정사각형 검증으로 대체한 뒤 제거하거나 테스트에 흡수한다. 히스토리 보존이 필요한 기존 계획은 새 규칙을 설명하는 자리에 두지 않는다.

## 완료 조건

- 반경 변화로 Pill/Squircle 모양이 바뀌지 않고 모든 Pill은 명시적인 Pill 선택에서만 나온다.
- GroundUI component/variant의 모든 일반 radius가 lint와 최소 크기 fixture를 통과한다.
- G2 지원 브라우저는 고정 G2 Pill, 기본 n=3 Squircle, G2 concentric을 렌더한다.
- 미지원 브라우저는 표준 Pill, 0.7374 보정 radius 코너, 일반 radius 기반 Concentric을 렌더한다.
- Circle은 어느 브라우저에서도 항상 정확한 `50%` 모서리로 렌더되며 Squircle 보정이나 G2 path 생성 대상이 아니다.
- 정사각형 Pill, 대각선 seam의 G2 continuity, clipping, resize/press 동작이 브라우저 fixture에서 확인된다.
- 성능 보고서가 실제 production trace를 포함한다. JS 계산량만으로 렌더 성능을 대신 판단하지 않는다.

