# GroundUI 모션 철학과 교체 계약

## 범위와 작업 순서

Colors 페이지의 GroundUI Showcase를 기준으로 `vendor/groundui`의 React·CSS 원본을 교체한다. 앱 전역 CSS나 `!important`로 기존 애니메이션을 덮어쓰지 않는다. 같은 GroundUI 컴포넌트를 사용하는 다른 화면에도 원본 변경이 적용된다. 앱 자체의 캘린더·패널 모션은 이번 교체 범위 밖이다.

초기 작업은 **문서 생성 → 기존 애니메이션 제거 → 검증 → 새 애니메이션을 위한 사전 준비 → 다음 명령 대기** 순서로 완료했다. 초기 단계에서는 새 팝업·확장·드래그 모션이나 reduced-motion fade를 실행하지 않았다. 제거 단계의 상태 변경은 즉시 반영하며 dynamic press와 mild dynamic press는 유지한다. Spinner·Skeleton·OTP caret 등 반복 애니메이션도 제거 대상이며, 의미·접근성·로딩 상태는 유지한다. 후속 적용 현황은 이 문서의 마지막 절을 따른다.

## 원칙

1. 불투명도만 바꾸는 fade를 제외한 실제 이동·회전·확대·축소·확장은 `motion`의 물리 spring으로 구현한다. CSS easing으로 spring을 흉내 내거나 이동 keyframe을 쓰지 않는다.
2. 자연에 가까운 관성과 감쇠를 사용한다. 과장된 바운스보다 현재 상태에서 이어지는 연속성과 안정된 정착을 우선한다.
3. 팝업은 자신의 트리거에서 나왔다는 관계가 드러나야 한다. 실제 배치와 앵커의 좌표를 기준으로 출발점·방향·transform origin을 정하고, flip·스크롤·resize 후에도 관계를 보존한다. 트리거가 없는 오버레이는 진입 원점을 명시한다.
4. 확장·추가의 기본 표현은 물방울이 이어졌다가 분리되는 느낌이다. 작은 이동과 표면의 확장을 조합한다. 무거운 blur·SVG filter·매 프레임 path 생성은 기본 구현으로 사용하지 않는다. 구체적인 형태와 구현은 후속 명령에서 결정한다.
5. 모든 애니메이션은 interrupt 가능해야 한다. 재입력·닫기·재열기·방향 변경 시 현재 값과 속도에서 새 목표로 이어 간다. 오래된 완료 콜백은 새 상태를 변경하지 않으며, 취소·언마운트 시 animation·listener·frame을 정리한다. 퇴장 중 재열기가 가능하도록 presence 수명과 focus 수명을 구분한다.
6. 드래그는 위치와 위치 변화율 모두를 사용한다. 이동량뿐 아니라 방향을 가진 속도(px/s)로 dismiss·복귀를 결정한다. release spring에 현재 속도를 전달한다. pointer cancel·capture loss는 dismiss가 아닌 안전한 복귀다.
7. 부드러움과 비용의 균형을 지킨다. transform·opacity와 MotionValue를 우선하고 매 프레임 React 렌더·DOM 측정·layout read/write 교차를 피한다. 크기와 G2 geometry가 필요한 경우 측정·캐시·동시 동작 수를 제한한다. 실제 브라우저 trace 없이 성능을 보장하지 않는다.
8. `prefers-reduced-motion: reduce`에서는 이동·scale·회전·반경 변화·관성·물방울 변형을 모두 제거하고 일관된 opacity fade로 대체한다. 공통 fade는 200ms, `cubic-bezier(0.22, 0.61, 0.36, 1)`이며 같은 요소에 중복 적용하지 않는다. 설정이 실행 중 바뀌어도 이동을 중단하고 정착한다. 보존 대상 press는 현재처럼 reduced motion에서 scale을 비활성화하며, 공통 fade 연결은 후속 구현에서 수행한다.
9. G2 Squircle의 반경 변화는 허용하되 모든 프레임에서 `r ≤ min(width, height)/2`를 지킨다. **G2 Pill의 반경 애니메이션은 금지**한다. Pill의 고정 곡선은 유지하며 transform scale은 반경 morph로 취급하지 않는다. Concentric과 미지원 브라우저 fallback도 shape 계약을 유지한다.
10. 기존 `dynamicPress`와 `dynamicPress="mild"`의 scale·spring 값·interrupt 동작을 보존한다.
11. GroundUI spring 수치는 `vendor/groundui/packages/react/src/utils/motion-tokens.ts` 한 곳에서 관리한다. 역할 이름으로 묶고 stiffness·damping·mass를 같은 순서로 배치하며 사용 애니메이션을 짧은 주석으로 표시한다. fade 시간은 spring과 분리한다. 새 spring 값은 후속 구현과 검증에서 결정한다.

## 후속 구현과 검증 기준

| 대상 | 준비/보존할 계약 | 후속 검증 |
| --- | --- | --- |
| Popover·Select·Tooltip·날짜/색상 팝업 | React Aria 앵커 배치·dismiss·키보드 focus | 각 placement·flip·스크롤·빠른 재열기 |
| Modal·AlertDialog·Drawer | focus trap·scroll lock·dismiss·드래그 조작 | 연속 열기/닫기·Escape·cancel·속도 방향 |
| Accordion·Disclosure·Tabs·선택 표시 | 최종 크기·선택 상태·측정 ref | 연속 반전·긴 콘텐츠·세로/RTL |
| Toast | queue·timeout·최종 stack 배치·즉시 제거 | 연속 추가/닫기·hover·focus·중복 close |
| 로딩·상태 표시 | loading 의미·ARIA·정적 표시 | reduced motion·다크/라이트 |
| Dynamic/mild press | 기존 Motion spring 및 scale | 연속 press·hover·cancel·disabled |

새 모션을 추가할 때 이 문서와 사용 가이드에 목적·사용 예를 기록하고 Colors의 해당 interactive 예제로 검증한다. reduced motion과 G2 미지원 fallback, keyboard focus, 빠른 interrupt, listener/presence 정리, 브라우저 성능 trace를 함께 확인한다.

## 사용 예와 현재 단계

```tsx
// 제거 단계에서 유지되는 spring press 모션. 다른 Showcase 상태 전환은 즉시 반영한다.
<Button dynamicPress variant="glass">Dynamic press</Button>
<Button dynamicPress="mild" variant="glass">Mild dynamic press</Button>
<Button dynamicPress="no-hover" variant="glass">Dynamic press no hover</Button>
```

이 계약은 GroundUI에 우선 적용하며, 기존 프론트엔드 가이드의 reduced motion 즉시 전환 규칙보다 위의 공통 fade 계약이 우선한다. 새 모션은 승인된 후속 요청 범위에서만 활성화한다.

## 준비 단계 완료 기록

- 기존 GroundUI CSS playback·keyframe·transition을 제거했다. 상태 표현·앵커·측정·포커스 계약은 유지한다. ScrollShadow는 기존 scroll 속성 기반 마스크를 사용한다.
- Toast의 진입 오프셋·두 프레임 진입 지연·기본 퇴장 대기를 제거했다. 최종 stack 배치는 즉시 반영한다. 별도 `exitDuration`을 명시한 외부 queue API는 호환성을 유지한다.
- Dynamic/mild press의 기존 spring 수치를 공통 `motion-tokens.ts`로 이동했다. 공통 fade 토큰은 준비만 했으며 아직 컴포넌트에 연결하지 않았다.
- 검증: Colors 11개, 모션 제거/queue 회귀 3개, ToastProvider 생성·표시·닫기 통합 1개 테스트 통과. Shape 검사·개발 원본 연결 검사·React/Styles 빌드·설치 artifact 및 lockfile 검사·변경 TS/TSX ESLint 통과.
- 실제 브라우저 확인은 사용자가 수행한다. 새로고침 후 title-only/description Toast 표시·stack·닫기, 팝업·Modal·Drawer·Accordion 상태 전환, 두 press 모드, reduced motion을 확인한다. 브라우저 표시 문제 해결 여부와 시각적 결과는 아직 사용자 확인 전이다.

## 첫 적용: 공통 물방울 모션과 Select

후속 지시에 따라 공통 유틸리티 `droplet-motion.tsx`와 `droplet-geometry.ts`를 추가하고 **Select.Popover에만** 연결한다. 다른 팝업·Toast·확장 컴포넌트의 상태 전환은 기존 준비 단계대로 유지한다.

### 외곽 마스크 확장과 고정 크기 콘텐츠

Select 외곽은 한 변이 최종 팝업의 짧은 변의 **28%인 작은 정사각형**에서 시작한다. 너비·높이는 같은 spring 진행 값으로 각각 최종 크기에 도달한다. 외곽 wrapper의 기존 G2 shape와 overflow clipping을 마스크로 사용하고, 내부 전용 `droplet-content` wrapper에는 같은 원점의 축별 역스케일을 적용한다. 각 축의 두 scale의 곱은 항상 1이므로 글자·아이콘·항목 간격은 최종 크기를 유지한 채 마스크가 열리며 드러난다. 콘텐츠는 전체 팝업 이동만 따른다. 프레임마다 layout 크기나 G2 path를 다시 계산하지 않으며, 역스케일 원점의 inset은 배치·크기 변경 시에만 측정한다. reduced motion은 양쪽 transform을 제거하고 fade만 사용한다. glass Select도 외곽 clipping을 유지하고 내부 scroll layer에 기존 padding·스크롤 스타일을 적용한다.

확장 마스크의 clipping은 일반 spring 진입·퇴장 중에만 사용하고, 정착·reduced motion·정리 시 원래 overflow로 복원한다. 이 수명 규칙은 공통 유틸리티에서 관리한다. Select·Autocomplete는 외곽 표면과 내부 스크롤 viewport를 분리한다. 배경이 없는 viewport에는 곡선 마스크를 중복 적용하지 않고 `shape-none`을 사용하며, 실제 팝업과 항목의 G2 shape는 유지한다. 항목 focus ring은 내부에 그린다. 이 수정에서 padding·margin·gap·기존 inset 값은 바꾸지 않는다.

공통 진입의 **처음 100ms만** surface의 포인터 hit target과 capture release·click을 차단한다. 이후에는 spring이 진행 중이어도 원래 pointer-events를 복원한다. 같은 진입 중 effect 재실행·reduced motion 변경은 차단 시간을 연장하지 않으며, 닫기 후 재열기는 새 100ms 구간을 시작한다. 타이머는 닫기·언마운트에서 취소하고 퇴장 inert를 해제하지 않는다. 키보드·Escape·접근성 가상 click은 유지한다. glass 외곽 장식은 surface border box 안에 그리므로 움직이는 마스크가 장식을 숨겼다가 종료 후 갑자기 보여주지 않는다. 이는 장식 paint 경계 수정이며 콘텐츠 padding·margin·gap에는 영향이 없다.

작은 시작 정사각형의 중심은 **트리거 요소의 가운데 아래끝**에 정확히 일치한다. 최종 팝업의 중심을 scale 원점으로 사용하고, 두 중심 사이의 x/y 차이를 spring 진행 값으로 줄여 실제 배치 위치까지 이동·확대한다. top/bottom/left/right·flip·비대칭 정렬에서도 같은 규칙을 사용한다. 후속 요청에 따라 연결부 SVG·Bézier 기하·목 늘어남/분리 효과·전용 수치는 모두 제거했다. 외곽 마스크 확장과 고정 크기 콘텐츠만 유지하며 기존 G2 surface와 Pill 곡선은 변경하지 않는다.

MotionValue는 현재 값·속도에서 목표를 바꾼다. 퇴장 surface는 완료까지 보존하되 inert로 입력을 막고 focus를 트리거로 돌려준다. 재열기는 완료 콜백을 무효화하고 같은 surface를 재사용한다. reduced motion은 변형 없이 200ms fade만 적용한다. `shouldSkipAnimation`은 즉시 전환한다. 모달 팝업 옵션도 React Aria의 scroll lock·focus isolation을 유지한다.

앵커·surface 크기는 배치/스크롤/resize 시에만 측정한다. 프레임별 작업은 transform·opacity 갱신으로 제한한다. 스프링과 시각적 수치는 공통 토큰에 모은다. 앵커가 없으면 공통 fade를 사용한다. 실제 비용과 시각적 결과는 사용자의 브라우저 검증으로 확인한다.

초기 검증: 관련 32개 테스트(기하 6·Select 수명/입력/접근성 8·기존 제거/queue 3·Switch 4·Colors 11), Shape 검사, 개발 원본 연결, React/Styles 빌드와 타입 선언, 변경 소스 ESLint를 통과했다. 사용자 브라우저 검증에서는 연결부가 보이지 않고 scale·이동·fade만 느껴졌다.

### 연결부 제거와 공통 fade 복원

초기 연결부 가시성을 보완했으나, 최신 사용자 요청은 연결부 자체와 모든 연결부 효과 제거다. 현재 구현에는 SVG portal·path 생성·연결부 치수·pinch·연결부 opacity가 없다.

일반 진입·퇴장에는 공통 200ms opacity fade를 spring 기반 이동·마스크 확장과 함께 재생한다. interrupt 시 현재 opacity에서 새 목표로 이어진다. reduced motion과 앵커가 없는 fallback은 같은 fade만 사용한다. 진입 지연·진행도에 따른 opacity 매핑·퇴장 전용 fade 시간은 사용하지 않는다.

검증 대상은 트리거 가운데 아래끝의 정사각형 시작, 두 축의 콘텐츠 크기 상쇄, 연결부 DOM 부재, 진입·퇴장 fade, interrupt·키보드·reduced motion·glass·모달 수명이다. 실제 브라우저 시각 검증은 사용자가 수행한다.

이전 검증: 관련 55개 테스트(기하 18·Select 14·모션/viewport/outline/queue 8·Switch 4·Colors 11), React/Styles 원본 빌드·타입 선언·설치 패키지/lockfile 일치·개발 원본 연결·변경 유틸리티/프론트엔드 ESLint·Shape 검사를 통과했다. 기하 테스트는 네 방향의 트리거 가운데 아래끝 출발·중심 이동과 긴/짧은 팝업의 정사각형 시작 및 각 축의 콘텐츠 크기 상쇄를 확인한다.

100ms 차단 변경 검증: 관련 37개 테스트(Select 18·모션/viewport/outline/queue 8·Colors 11)와 원본 빌드·타입 선언·설치 패키지/lockfile 일치·개발 원본 연결·변경 ESLint·Shape 검사를 통과했다. 정상/reduced motion 모두 99ms에는 차단되고 100ms에 입력이 복원되는 경계를 검증한다. 초기 release 차단과 100ms 후 모션 도중 실제 항목 선택, 닫기 시 이전 타이머 취소, 재열기의 새 100ms 구간, reduced motion 변경 시 구간 비연장을 확인한다. 브라우저 시각 검증은 사용자 확인 전이다.

### 현재 droplet 모션: 고정 크기 이동

최신 요청에 따라 외곽 scale·콘텐츠 역스케일을 제거했다. 팝업 상단 중앙은 트리거 하단 중앙보다 `droplet.triggerOffset`(4px) 아래에서 시작하고 최종 배치까지 spring으로 이동한다. 크기는 진입·퇴장 내내 일정하며 공통 fade와 입력·접근성 수명은 유지한다. Colors Select 예제에서 top/bottom 배치와 variant를 비교한다. 이전 정사각형 마스크 설명은 과거 구현 기록이다.

현재 높이 모션은 기존 `spring.dropletHeight` 진행 값을 재사용한다. 시작 높이는 `min(최종 높이, 2 × 계산된 최대 모서리 반경)`이며 최종 높이까지 펼친다. 높이는 이 범위로 제한해 spring overshoot에도 반경이 작아지지 않는다. scale·역스케일 없이 콘텐츠 크기를 유지한다. bottom은 상단이 트리거 하단 +4px에서, top/viewport flip은 하단이 트리거 상단 −4px에서 시작한다. Colors Select의 top/bottom·variant·옵션 개수 예제로 사용한다. reduced motion은 높이 변경 없이 fade만 사용한다.

### 현재 계약: 콘텐츠 고정·외곽 높이만 변경·opacity 제거

진입과 퇴장 모두 내부 콘텐츠의 최종 너비·높이를 측정해 min/max-height와 `flex: 0 0 auto`로 고정한다. 외곽 wrapper만 기존 spring으로 이동·높이 변경한다. 외곽과 내부 스크롤 viewport는 모션 구간에 `overflow: clip`을 적용해 스크롤 컨테이너와 스크롤바가 생기지 않게 한다. 완료/cleanup 시 원래 크기·overflow를 복원한다. opacity MotionValue·fade는 제거했고 소비자가 지정한 opacity는 유지한다. reduced motion과 앵커 없는 fallback은 즉시 전환한다. 이 계약은 위의 이전 fade 설명보다 우선한다. Colors의 Select top/bottom·variant·1/2개 옵션 예제에서 확인한다.

### 현재 계약: 위치 고정·픽셀 높이 spring·닫힘 즉시 완료

이동용 translate와 오프셋 보간은 제거했다. React Aria의 최종 배치에서 bottom은 상단, top은 하단을 고정한다. 기본 트리거 간격은 4px이며 `offset` prop을 따른다. 높이 MotionValue를 픽셀 단위로 기존 dropletHeight의 stiffness/damping/mass에 직접 연결한다. duration·delay·퇴장 타이머는 없으며 닫힘 하한에 처음 도달하면 제거해 spring 정착 대기 중 작은 팝업이 멈춰 보이는 구간을 없앤다. 100ms 타이머는 초기 포인터 입력 보호만 담당한다. 콘텐츠 고정·overflow clip·opacity 제거 계약은 유지한다. 이전의 이동·진행도·fade 설명은 과거 구현 기록이다.

### 닫힘 마지막 프레임과 G2 외곽 갱신 동기화

끝 높이 CSS를 쓴 같은 프레임에서 제거하면 마지막 축소 프레임과 ResizeObserver의 G2 외곽 경로 갱신이 표시되지 않는다. 하한에 도달하면 spring을 멈추고 정확한 끝 높이를 표시한다. 다음 requestAnimationFrame에서 G2 갱신 사이클을 확보한 뒤 이어지는 프레임에서 제거한다. 별도 duration/ms 타이머는 없으며 재열기·cleanup 시 예약 프레임을 취소한다. 실제 브라우저에서 top/bottom 모두 외곽 높이 168→72px, G2 경로 높이 72px 표시 후 제거 순서를 확인했다. top 하단 좌표와 내부 콘텐츠 높이는 닫힘 내내 유지됐다.

### 현재 계약: 트리거 제자리 확장(Trigger-to-Popup In-Place Spring Morph)

기존 높이 전용 팝오버 모션을 제거하고, **팝업의 전신이 팝업 트리거가 되어 트리거 자체가 그대로 커져서 팝업이 되는 제자리(in-place) 스프링 모프 애니메이션**으로 교체한다.

1. **트리거 전신 제자리 확장/수축**: 팝업은 트리거의 정확한 시작 크기(`initialWidth`, `initialHeight`)와 위치(bottom 배치는 트리거 상단 모서리, top 배치는 트리거 하단 모서리 기준 제자리 중첩)에서 출발하여 팝업 최종 크기로 확장되고, 닫힐 때는 다시 트리거 크기와 위치로 수축한 뒤 제거된다. Unified G2(`createUnifiedG2Shape`)가 `2 * r >= min(width, height)` 구간에서 자동으로 정확한 G2 Pill을 형성하고 크기가 커지면서 G2 Squircle로 연속 전환하므로 `border-radius`를 매 프레임 변경하지 않는다.
2. **전 구간 물리 스프링 구동 및 너비·높이 타이밍 차등**: 높이는 `spring.dropletHeight`(`stiffness: 300`, `damping: 20`, `mass: 0.8`)가 선행하고, 너비는 `spring.dropletWidth`(`stiffness: 190`, `damping: 20`, `mass: 0.95`)로 살짝 늦게 따라오도록 구성한다.
3. **트리거 내부 콘텐츠 20% 구간 빠른 fade-out**: 애니메이션 시작 후 높이 진행도 `0% → 20%`(`droplet.triggerContentFadeOutEnd = 0.2`) 구간에서 트리거 버튼 내부 콘텐츠(`Select.Value`, `Select.Indicator` 등)가 빠르게 `opacity: 0`으로 사라지며, 팝업 내부 콘텐츠(`[data-slot="droplet-content"]`)가 이어서 부드럽게 드러난다. 닫힐 때는 마지막 20% 구간에서 트리거 내부 콘텐츠가 다시 복원된다.
4. **보더와 그림자 동기화**: 트리거와 팝업의 `border` 및 `box-shadow`를 측정 단계에서 동기화(`data-border-shadow-synced="true"`)하여 애니메이션 중에도 끊김 없이 유지한다.
5. **프레임당 레이아웃 재계산 제로**: 모든 `getBoundingClientRect`·`getComputedStyle` 호출은 시작 시 `measure()`에서 단 1회 수행하고, 시작 이후에는 pre-start observer를 해제한다. 매 스프링 프레임(`paint()`)에서는 순수 수치 연산과 인라인 스타일 갱신만 수행하며, `runtime.ts`는 `entering`/`exiting` 상태에서 `ResizeObserver`와 동일 프레임에 G2 `border-shape`를 즉시 반영한다.

### 확장: Accordion · Toast · Tabs · NumberField · Modal · Drawer 물리 스프링 모션

1. **Accordion / Disclosure**:
   - 패널이 열리고 닫힐 때 높이(`height`)와 불투명도(`opacity`), 그리고 화살표 인디케이터 회전(`rotate`)을 `GROUNDUI_MOTION_TOKENS.spring.accordion`(`open`, `close`, `indicator`) 물리 스프링으로 구동한다.
   - 닫힘 스프링이 진행되는 동안 React Aria의 `hidden="until-found"` 즉시 숨김을 지연해 닫힘 스프링이 끝까지 재생되도록 보장하며, 진행 중 재열기/재닫기(interrupt)를 지원한다.
2. **Toast**:
   - 올라올 때(진입) 수직 이동(`--toast-y`), 고정 픽셀 높이 변화(`enterHeightDeltaPx = 20px`), 그리고 **한 박자(`enterWidthDelayMs = 55ms`) 늦게 시작하는 고정 픽셀 너비 변화(`enterWidthDeltaPx = 72px`)**를 모두 비율이 아닌 고정 `px` 물리 스프링(`spring.toast.enterY`, `enterHeight`, `enterWidth`)으로 구동한다.
   - 사라질 때(퇴장) 아래로 내려가면서(`exitOffsetPx = 32px`) `scale`이 감소(`exitScale = 0.9`)하고 투명해지는 물리 스프링(`spring.toast.exit`)을 재생한다(`DEFAULT_EXIT_DURATION = 320ms`).
3. **Tabs**:
   - `Tabs`에는 버튼 press 애니메이션(`dynamicPress`)을 적용하지 않고, 탭 선택이 바뀔 때 내부 `Tabs.Indicator`가 이전 탭 좌표에서 새 탭 좌표로 이동·크기 변화하는 FLIP 물리 스프링(`spring.tabsIndicator`)을 적용한다.
4. **NumberField**:
   - 좌우 `-` / `+` 버튼을 누를 때 버튼 press 애니메이션(`dynamicPress`)이 `NumberField.Group` 전체가 아닌 개별 `NumberField.DecrementButton`·`NumberField.IncrementButton`에만 적용된다.
5. **Modal · AlertDialog**:
   - `Modal.Dialog`와 `AlertDialog.Dialog`는 기본적으로 `glass-surface` (Adaptive Glassmorphism) 스타일을 사용한다.
   - 모달이 열릴 때 네이티브 스크롤바를 숨기지 않고 배경 스크롤 입력만 차단해 스크롤바 소실로 인한 레이아웃 점프를 원천 방지한다.
   - `animation` prop으로 두 가지 모션을 선택할 수 있다:
     - `animation="scale"` (기본값): 모달이 살짝 커진 상태(`initialScale = 1.08`)에서 출발해 원래 크기(`1`)로 돌아오는 스프링(`spring.modal.scaleEnter` / `scaleExit`)과 opacity fade.
     - `animation="trigger"` (또는 `"droplet"`): 트리거 버튼의 정확한 위치·크기에서 시작하되 좌상단 고정이 아닌 중심 대칭(`expandFromCenter = true`) 보간을 적용하여 상·하·좌·우 4방향으로 균등하게 확장되고 닫힐 때 트리거로 수축한다. 내부 `[data-slot="droplet-content"]` 역시 확장 중인 외곽 중앙에 정렬되어 4방향으로 대칭 클리핑 해제된다.
   - `Modal.Backdrop`과 `AlertDialog.Backdrop`의 `variant="opaque"`는 배경 opacity fade를, `variant="blur"`는 고정 `backdrop-filter: blur(12px)` 레이어의 opacity fade를 기본 제공한다. 배경은 이동 스프링과 분리한 공통 200ms fade를 사용하며, 합성 레이어는 열려 있는 동안 유지한다. 블러 반경·필터는 고정한다. scale 모드의 작은 다이얼로그 그림자와 테두리는 표면과 같은 WAAPI 진행도로 fade한다.
6. **Drawer**:
   - `Drawer.Dialog`가 올라올 때(또는 placement 방향에서 진입/퇴장 및 드래그 놓기 시) 물리 스프링(`spring.drawer.open` / `close`)으로 슬라이드하며, `Drawer.Backdrop`의 `opaque` 및 `blur` 상태에서 배경·블러 페이드가 함께 동작한다.
