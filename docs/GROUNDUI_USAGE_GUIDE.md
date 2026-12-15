# GroundUI 사용 가이드

새 GroundUI 기능은 사용법을 이 문서와 Colors 페이지 Showcase에 추가한다.

입력·선택 필드와 Tabs의 `variant="ghost"`는 기본 배경, 테두리와 그림자 없이 표시한다. 키보드 포커스는 outline으로 표시한다. ghost 트리거에서 열린 팝업은 별도의 1px 테두리를 사용하고 그림자는 표시하지 않는다.

포커스 링은 요소 바깥에 표시하며, 포커스를 얻을 때 7px·투명에서 2px·불투명으로 380ms 동안 변한다. 동작 줄이기 설정에서는 최종 상태를 즉시 표시한다. 팝업이 열린 트리거와 연결된 필드에는 링을 표시하지 않는다. InputOTP의 ghost 슬롯은 배경과 그림자 없이 1px 윤곽선을 표시한다.
입력 필드에 포커스가 유지되는 동안 텍스트나 날짜 세그먼트를 다시 클릭하면 포커스 링과 필드의 누름 모션을 다시 시작하지 않는다.

Colors 페이지의 **Color Showcase**는 활성 색상 토큰을 역할별로 묶으며, 검색·범주 필터·변수 복사를 지원한다. **GroundUI Showcase**에서는 컴포넌트별 단일 카드로 variant를 비교하고 각 필드·선택기·오버레이를 조작할 수 있다.

Select, Autocomplete, Popover, Dropdown, DatePicker, DateRangePicker, ColorPicker 팝업은 기본적으로 비모달이다. 바깥 클릭·Escape로 닫히며 스크롤 시 트리거 위치를 따라간다. 모달 포커스와 배경 잠금이 필요한 팝업은 `isNonModal={false}`를 지정한다. Modal, Drawer, AlertDialog는 모달 동작을 유지한다.

## 모션 교체 준비 단계

[GroundUI 모션 철학](GROUNDUI_MOTION_PHILOSOPHY.md)을 따른다. 기존 CSS 애니메이션·transition과 Drawer easing 복귀는 GroundUI 원본에서 제거했다. 앵커 팝업(Select·Autocomplete·DatePicker·DateRangePicker·Dropdown·Popover·ColorPicker) 외 확장·선택·Toast stack은 즉시 전환하며, Spinner·Skeleton·OTP caret은 정적으로 표시한다. Toast는 진입 오프셋 없이 최종 위치에 표시되고 닫을 때 즉시 제거된다. `dynamicPress`와 `dynamicPress="mild"`의 기존 spring 동작은 유지한다. Colors GroundUI Showcase에서 두 press 버튼과 기존 interactive 예제를 조작해 비교한다.

공통 물방울 모션(`spring.dropletHeight`)은 모든 앵커 팝업의 기본값이다. Select·Autocomplete·DatePicker·DateRangePicker·Dropdown(하위 메뉴 포함)·Popover·ColorPicker의 Popover가 `select-popover-anchor.ts`의 `SELECT_POPOVER_SURFACE_MOTION`을 함께 읽으므로 한 곳에서 일괄 관리되며, 사용처에서 별도 prop을 지정하지 않는다. 각 팝업은 React Aria가 지정한 트리거(DatePicker 계열은 날짜 필드 그룹, 하위 메뉴는 부모 항목)를 앵커로 확장한다. Tooltip·Modal·Drawer·AlertDialog는 즉시 전환을 유지한다. G2 Pill 반경 모션은 금지한다.

## Select 계열 트리거-팝업 제자리 스프링 모프 모션

팝업의 전신은 팝업 트리거다. 팝업은 기본적으로 트리거와 같은 자리(vertical 배치는 `-targetRect.height`, horizontal 배치는 `-targetRect.width` 오프셋)에서 트리거의 정확한 시작 너비·높이(`initialWidth`, `initialHeight`)로 출발해 그대로 커져서 팝업이 된다. `offset` prop을 명시한 경우 해당 간격을 우선한다.

높이와 너비는 모두 물리 스프링(`GROUNDUI_MOTION_TOKENS.spring`)을 사용하며 타이밍을 살짝 다르게 두어 너비가 높이보다 조금 늦게 따라온다:
- 높이 선행 스프링: `spring.dropletHeight` (`stiffness: 300`, `damping: 20`, `mass: 0.8`)
- 너비 후행 스프링: `spring.dropletWidth` (`stiffness: 190`, `damping: 20`, `mass: 0.95`)

애니메이션 시작 후 첫 20% 구간(`droplet.triggerContentFadeOutEnd: 0.2`)에서 트리거 버튼 내부 콘텐츠가 빠르게 fade out(`opacity: 1 → 0`)되고, 팝업 내부 콘텐츠(`[data-slot="droplet-content"]`)가 확장되는 G2 외곽 마스크 안에서 부드럽게 나타난다. 닫힐 때는 트리거 크기로 수축하며 마지막 20% 구간에서 트리거 내부 콘텐츠가 다시 나타난다. 트리거 크기에 처음 도달하면 spring을 멈추고 끝 크기를 표시한 뒤 다음 프레임 사이클에서 G2 외곽 경로를 갱신하고 제거한다.

트리거와 팝업의 그림자(`box-shadow`)와 보더(`border`)는 동기화(`data-border-shadow-synced="true"`)되어 애니메이션 중에도 끊김 없이 유지된다. 모든 DOM 측정(`getBoundingClientRect`, `getComputedStyle`)은 모션 시작 시 1회만 실행되며, 스프링 진행 프레임에서는 스타일 읽기 없이 순수 수치 계산만 수행해 성능 저하가 거의 없다.

내부 콘텐츠 너비·높이는 진입·퇴장 동안 최종 크기로 고정하며 flex 크기 계산에서 제외한다.

공통 외부 wrapper는 spring이 움직일 때 `overflow: clip`으로 콘텐츠를 가리며 스크롤 컨테이너를 만들지 않는다. 내부 scroll layer도 이 구간에는 `overflow: clip`으로 바꿔 모션으로 인한 스크롤과 스크롤바가 생기지 않게 하고, 정착·언마운트 시 원래 overflow를 복원한다. Select·Autocomplete의 배경 없는 스크롤 viewport는 `shape-none`으로 곡선 클리핑을 중복하지 않는다. 실제 외곽·항목 shape와 기존 padding·margin·gap·6px inset은 유지한다. ListBox.Item과 Menu.Item의 focus ring은 항목 안쪽에 그려 스크롤 가장자리에서 잘리지 않도록 한다. Colors의 각 선택기에서 첫·마지막 항목 hover와 키보드 focus를 비교한다.

공통 마스크 모션 진입의 처음 100ms만 팝업 내부 포인터 입력을 막고, 이후에는 애니메이션이 진행 중이어도 클릭할 수 있다. 트리거에서 시작한 press의 초기 release가 확장되는 옵션에 닿아 즉시 선택·닫히는 것을 방지한다. 차단 시간은 `droplet.entryPointerBlockMs`에서 관리한다. 키보드·Escape·접근성 가상 click과 빠른 닫기/재열기는 유지한다. 재열기는 새 100ms 구간을 시작하고 퇴장은 계속 inert로 입력을 막는다. glass의 장식 외곽선은 공통 border box 안에 그려 마스크 해제 후 좌우 선이 갑자기 추가되지 않도록 한다. 콘텐츠 여백은 변경하지 않는다.

```tsx
<Select aria-label="Color">
  <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
  <Select.Popover placement="bottom">
    <ListBox><ListBox.Item id="coral" textValue="Coral">Coral</ListBox.Item></ListBox>
  </Select.Popover>
</Select>

```

공통 구현은 `vendor/groundui/packages/react/src/utils/droplet-motion.tsx`, 기하는 `droplet-geometry.ts`, spring은 `motion-tokens.ts`에서 관리한다. Select 계열 기본 모션은 `select-popover-anchor.ts`의 `SELECT_POPOVER_SURFACE_MOTION` 한 곳에서 정하며 Select·Autocomplete가 공유한다. Colors GroundUI Showcase의 Select 카드에서 top/bottom을 선택한 뒤 primary/secondary/glass와 1·2개 옵션 예제를 조작하고, Autocomplete 카드에서도 각 variant를 열어 비교한다. 빠른 열기/닫기, 스크롤, viewport flip, reduced motion은 실제 브라우저에서 확인한다.

## Tabs `glass` · `liquid-glass` 및 Indicator 스프링

`variant="glass"`와 `variant="liquid-glass"`는 탭 목록 캡슐에 각각 Adaptive Glassmorphism(`glass`) 또는 기존 G2 하이라이트(`liquid-glass`) 스타일을 적용한다. `Tabs` 자체에는 버튼 press 애니메이션(`dynamicPress`)을 적용하지 않으며, 선택된 탭이 바뀔 때 내부 `Tabs.Indicator`가 물리 스프링(`spring.tabsIndicator`)으로 부드럽게 이동한다.

```tsx
<Tabs variant="glass" selectedKey={selected} onSelectionChange={setSelected}>
  {/* Tabs.ListContainer, Tabs.List, Tabs.Tab, Tabs.Indicator */}
</Tabs>
<Tabs variant="liquid-glass" selectedKey={selected} onSelectionChange={setSelected}>
  {/* Tabs.ListContainer, Tabs.List, Tabs.Tab, Tabs.Indicator */}
</Tabs>
```

## Accordion · Toast · NumberField · Modal · Drawer 스프링 모션

- **Accordion / Disclosure**: 열리고 닫힐 때 패널 높이와 화살표 회전이 물리 스프링(`spring.accordion`)으로 동작한다.
- **Toast**: 올라올 때 수직 이동과 고정 픽셀(`px`) 높이 스프링이 먼저 시작되고, 한 박자(`55ms`) 뒤에 고정 픽셀 너비 스프링이 실행된다. 사라질 때는 아래로 내려가면서 `scale`이 줄어든다.
- **NumberField**: 좌우 `-` / `+` 버튼을 누를 때 전체 그룹이 아닌 각 버튼(`NumberField.DecrementButton`, `NumberField.IncrementButton`)에만 `dynamicPress` 애니메이션이 적용된다.
- **Modal / AlertDialog (`animation="none" | "scale" | "trigger"`)**:
  - `Modal.Dialog`와 `AlertDialog.Dialog`는 기본적으로 `glass` (Adaptive Glassmorphism, `glass-surface`) 스타일과 `<GlassOutline />`이 적용된다.
  - 모달이 열릴 때 `document.documentElement`의 `overflow: hidden`이나 `padding-right`를 변경하지 않고 네이티브 스크롤바를 그대로 유지하면서 배경 스크롤 이벤트(`wheel`, `touchmove`, 스크롤 키)만 차단하므로, 스크롤바가 사라져 레이아웃이 점프하는 현상이 발생하지 않는다.
  - `animation="scale"` (기본값): 모달이 커진 상태(`1.08`)에서 원래 크기로 정착하는 스프링 애니메이션.
  - `animation="trigger"`: 트리거 버튼의 정확한 위치와 크기에서 출발해 중심 기준으로 상·하·좌·우 4방향 대칭 확장(`expandFromCenter`)되며 모달 크기로 커지고, 닫힐 때 다시 트리거로 수축하는 애니메이션.
  - `Modal.Backdrop`과 `AlertDialog.Backdrop`의 `variant="opaque"`는 배경 fade, `variant="blur"`는 고정 반경 블러 레이어를 opacity로 fade한다. 배경은 이동 스프링 대신 공통 200ms fade(`cubic-bezier(0.22, 0.61, 0.36, 1)`)를 사용하고, 열려 있는 동안 합성 레이어를 유지해 닫을 때 재생성하지 않는다. 블러 반경은 프레임마다 변경하지 않는다. `opaque`·`blur` 암막(`--backdrop`, 라이트 50% / 다크 60% 검정) 위에서도 `glass-surface` 다이얼로그가 어두워지지 않고 `transparent`와 동일한 표면 밝기·틴트를 유지하도록 다이얼로그의 `--glass-backdrop`에서 광학 보정(`brightness(200%)` 라이트 / `brightness(250%)` 다크)을 수행한다.
- **Drawer**: 올라올 때와 닫힐 때, 그리고 드래그 후 놓을 때 물리 스프링(`spring.drawer`)이 적용되며 `opaque` 및 `blur` 배경은 Modal과 같은 200ms opacity fade로 전환된다. `blur`의 반경은 고정되며, reduced motion에서도 이동 없이 배경 fade는 유지한다.


유리 Modal/AlertDialog의 scale 모션은 고정된 `--glass-backdrop` 필터를 유지한 채 `::before`와 콘텐츠의 opacity를 같은 WAAPI 샘플로 전환한다. 매 프레임 JS/CSS 변수로 blur·표면 색상을 재계산하지 않는다. 호스트의 테두리 역할을 하는 box-shadow와 `glass-outline`도 같은 진행도로 fade해 테두리가 먼저 보이거나 늦게 남지 않게 한다. 그림자는 시작 시 한 번 읽어 작은 다이얼로그 영역의 WAAPI 키프레임으로 전환한다. 다이얼로그 호스트의 opacity는 fade하지 않아 유리 표면의 배경 샘플링을 유지한다. Colors GroundUI Showcase의 Modal에서 scale/trigger를 선택하고 opaque·blur·transparent를 비교하며, Drawer에서도 세 배경을 Close/Escape로 열고 닫아 확인한다. 빠른 반전 시 현재 배경 opacity에서 이어지고 취소된 완료 콜백은 실행되지 않는다.

```tsx
<Modal.Backdrop variant="blur">
  <Modal.Container>
    <Modal.Dialog animation="trigger">
      {/* 또는 animation="scale" (기본값) */}
    </Modal.Dialog>
  </Modal.Container>
</Modal.Backdrop>
```

Popover, Dropdown, ColorPicker, Select 계열, DatePicker와 DateRangePicker 팝업은 `shape-radius-modal`을 사용한다. 기본 반경은 36px이다. Dropdown 메뉴와 Select 계열 팝업은 6px inset, pill hover 항목을 공유한다. DatePicker 계열 inset은 12px이다.

## Secondary · Glass · Liquid Glass popup surfaces

Select, Autocomplete, DatePicker, DateRangePicker의 `variant="secondary"`, `variant="glass"`, `variant="liquid-glass"`는 trigger와 popup 모두에 적용된다.
- **Secondary 팝업 배경 일관성**: `variant="secondary"`인 Select·Autocomplete·DatePicker·DateRangePicker뿐 아니라 `<Button variant="secondary">` 또는 secondary 계열 필드 그룹에서 열리는 Dropdown·Popover·ColorPicker 팝업도 별도의 `glass-surface` / `liquid-glass-surface`를 지정하지 않으면 자동으로 `secondary` 배경(`var(--default)`)과 화살표 색상(`fill: var(--default)`)을 사용한다.
- **Modal · AlertDialog 기본 `glass` 스타일**: `Modal.Dialog`와 `AlertDialog.Dialog`는 별도 `className` 없이도 `glass-surface` (Adaptive Glassmorphism)가 기본값으로 적용된다.
- **불투명 Modal 표면**: `<Modal.Dialog surface="opaque">`를 사용하면 배경이 비치지 않는 `--overlay` 표면을 사용한다. 기본값은 `surface="glass"`이며, `Modal.Backdrop`의 `variant`와 독립적으로 선택한다.
- Dropdown, Popover, ColorPicker, Tooltip, Drawer 팝업에는 필요 시 `className="glass-surface"` 또는 `className="liquid-glass-surface"`를 지정한다.
- `ColorPicker`의 `format` 옵션으로 `"hex"`(기본값), `"rgb"`, `"hsl"`, `"hsb"`, `"oklch"`를 지정하고 팝업에 `<ColorPicker.ValueField />`를 배치한다. 채널별 슬라이더는 즉시 적용되며, 숫자 입력은 Enter 또는 포커스 이동 시 적용된다. 현재 picker는 sRGB를 사용하므로 범위 밖 OKLCH 색상은 sRGB로 제한되고, 기존 알파 값은 유지된다.
팝업 옵션 hover 색은 `--popup-item-hover`, `--glass-popup-item-hover`, `--liquid-glass-popup-item-hover` 토큰을 사용한다.
- `glass-surface`는 반투명 `--glass-background` / `--glass-bg` (낮춘 틴트 강도 `26%` 기본 / `24% → 10%` 그라디언트)와 뒷배경 블러(`-webkit-backdrop-filter` + `backdrop-filter: var(--glass-backdrop)`, `blur(14px) saturate(150%)`), 이중 인셋/외곽 `box-shadow`인 `--glass-shadow`를 결합한 Adaptive Glassmorphism을 사용한다. 정착 상태와 애니메이션 중 모두 Unified G2 곡선(`border-shape: path("...") border-box` 및 모션 중 동기화된 G2 `clip-path: path("...")`)을 사용해 배경과 `backdrop-filter`가 정확한 G2 모서리 곡률로 처리되며, `animation="trigger"`와 `animation="scale"`에서 동일한 팝업 표면 스타일을 유지한다.
- `liquid-glass-surface`는 기존 G2 테두리와 고정 픽셀 상하단 하이라이트를 사용한다. 두 glass variant의 바깥 그림자는 `--liquid-glass-shadow-short`, `--liquid-glass-shadow-wide`를 공유하며 값은 `surface.css`에서 조정한다.

```tsx
<Dropdown.Popover className="glass-surface">
  <Dropdown.Menu aria-label="Actions">...</Dropdown.Menu>
</Dropdown.Popover>

<Dropdown.Popover className="liquid-glass-surface">
  <Dropdown.Menu aria-label="Actions">...</Dropdown.Menu>
</Dropdown.Popover>
```

Toast는 title-only일 때 pill 라운드, description이 있으면 surface 라운드를 사용한다. 설명은 선택 항목이며 내용에 따라 높이가 결정된다.

## Switch 조합

`Switch.Content`는 트랙과 라벨을 함께 감싸는 클릭 영역이다. `Switch.Control`과 `Switch.Thumb`를 그 안에 배치한다. Control을 Content의 형제로 두면 트랙 클릭으로 값이 바뀌지 않는다. Description과 FieldError는 Content 바깥에 둔다. Colors GroundUI Showcase의 sm/md/lg 예제에서 트랙·thumb·라벨 클릭 및 Tab/Space 입력을 확인할 수 있다.

```tsx
<Switch defaultSelected>
  <Switch.Content>
    <Switch.Control><Switch.Thumb /></Switch.Control>
    <Label>Notifications</Label>
  </Switch.Content>
</Switch>
```

## Slider

Track과 Fill은 같은 G2 pill 곡선을 사용하고, Thumb는 원형이다. Colors 페이지 GroundUI Showcase에서 값을 드래그해 확인할 수 있다.
Thumb에는 짧은 그림자와 중심에서 퍼지는 긴 그림자가 적용된다.

```tsx
<Slider defaultValue={50}>
  <Label>Volume</Label>
  <Slider.Output />
  <Slider.Track><Slider.Fill /><Slider.Thumb /></Slider.Track>
</Slider>
```

## 개발 반영

`npm run dev`는 Turbopack으로 GroundUI 컴포넌트·variant·CSS·테마 원본을 직접 불러온다. 저장하면 자동 반영되며 `build`·`use`는 필요 없다. 배포 전에는 `npm run groundui:sync`를 실행한다.

## Button `hoverFill`

`secondary`, `tertiary`, `outline` 버튼을 accent 색으로 채운다. 기본값은 `false`다.

```tsx
<Button variant="secondary" hoverFill>Save</Button>
```

모션 교체 준비 단계에서는 색상이 즉시 전환된다.

## `dynamicPress`

기본 동작은 hover 시 커지고, 누르면 작아진 뒤 튕기며 원래 크기로 돌아온다. `dynamicPress="mild"`는 hover에서 커진 상태를 클릭 시 원래 크기로 되돌린다. 포인터가 벗어나기 전까지 다시 커지지 않아 이후 클릭에는 크기 변화가 없다. `dynamicPress="no-hover"`는 기존 `dynamicPress`에서 hover 시 커지는 효과만 제거하고 대신 hover 시 배경을 훨씬 밝게 강조하며, 누를 때 작아졌다가 튕기며 원래 크기로 돌아오는 press/release 동작은 그대로 유지한다. Button, Select, Input 계열에서 variant와 독립적으로 쓸 수 있다.

```tsx
<Button variant="secondary" dynamicPress>Save</Button>
<Button variant="glass" dynamicPress="mild">Save</Button>
<Button variant="liquid-glass" dynamicPress="no-hover">Save</Button>
<Select variant="glass" dynamicPress="mild">
  <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
  <Select.Popover>{/* options */}</Select.Popover>
</Select>
<TextField variant="glass" dynamicPress="mild"><Input /></TextField>
<SearchField variant="liquid-glass" dynamicPress="mild">{/* Group and Input */}</SearchField>
<DateField.Group variant="glass" dynamicPress="mild">{/* Input and segments */}</DateField.Group>
```

스프링 값은 `vendor/groundui/packages/react/src/utils/motion-tokens.ts`의 `GROUNDUI_MOTION_TOKENS.spring.dynamicPress`에서 한 곳으로 관리한다. 배율은 `dynamic-press.ts`의 `DYNAMIC_PRESS_TOKENS.scale`에서 조정한다. Reduced motion 설정 시 scale은 비활성화된다. 새 fade 연결은 후속 단계에서 수행한다.

Select, SearchField, Autocomplete, NumberField, InputOTP, DatePicker, DateRangePicker에서는 루트에 지정한다. Input, TextArea, InputGroup과 DateField/TimeField/ColorField의 Group에도 직접 지정할 수 있다.

## Button & Surface `glass` (Adaptive Glassmorphism) vs `liquid-glass`

- **`glass` (`glass-surface`, `glass-field`, `--glass-*`)**: Adaptive Glassmorphism 스타일. 대각선 그라데이션 보더 마스크를 사용하지 않고, 이중 인셋 하이라이트 + 외곽 1px 링 + 앰비언트 그림자(`--glass-shadow`)와 가독성 보정 `backdrop-filter`(`blur(24px) saturate(180%)`, 라이트 모드 `brightness(108%) contrast(96%)`, 다크 모드 `brightness(68%) contrast(95%)`), 우윳빛/다크 스모크 대각선 반투명 그라데이션(`--glass-bg`), 텍스트 보호 그림자(`--glass-text-shadow`)를 조합한다.
- **`liquid-glass` (`liquid-glass-surface`, `liquid-glass-field`, `--liquid-glass-*`)**: 기존 glass 스타일에 `liquid-glass` 접두사를 부여한 스타일. 중립 surface에 G2 테두리, 요소 높이와 무관한 고정 픽셀(`px`) 상하단 흰색 하이라이트, 이중 그림자(`--liquid-glass-shadow-short`, `--liquid-glass-shadow-wide`)를 적용한다.

```tsx
<Button variant="glass">Adaptive Glass</Button>
<Button variant="liquid-glass">Liquid Glass</Button>

<Surface variant="glass" className="shape-squircle h-24 w-40 p-4">
  Adaptive Glass
</Surface>
<Surface variant="liquid-glass" className="shape-squircle h-24 w-40 p-4">
  Liquid Glass
</Surface>
```

공통 스타일 값은 `vendor/groundui/packages/styles/components/surface.css`의 `.glass-surface` / `.glass-field` 및 `.liquid-glass-surface` / `.liquid-glass-field`에서 조정한다.

## Input family `glass` & `liquid-glass` variants

Input, TextArea, TextField, InputGroup, SearchField, Autocomplete, Select, NumberField, InputOTP, DatePicker, DateRangePicker와 DateField/TimeField/ColorField의 Group에서 `variant="glass"`와 `variant="liquid-glass"`를 모두 지원한다.

모든 `glass` 및 `liquid-glass` 필드는 파란 포커스 하이라이트 없이 중립 배경과 자체 외곽선/그림자로 포커스를 표시한다.

Select, Autocomplete 팝업 안의 `SearchField`는 variant와 `dynamicPress`를 지정하지 않으면 바깥 필드 값을 따른다.

```tsx
<TextField variant="glass">
  <Label>Name</Label>
  <Input placeholder="Enter a name" />
</TextField>

<TextField variant="liquid-glass">
  <Label>Name</Label>
  <Input placeholder="Enter a name" />
</TextField>

<DateField>
  <DateField.Group variant="glass">
    <DateField.Input>{(segment) => <DateField.Segment segment={segment} />}</DateField.Input>
  </DateField.Group>
</DateField>

<Autocomplete variant="liquid-glass" dynamicPress="mild">
  <Autocomplete.Trigger><Autocomplete.Value /></Autocomplete.Trigger>
  <Autocomplete.Popover>
    <Autocomplete.Filter>
      <SearchField><SearchField.Group><SearchField.Input /></SearchField.Group></SearchField>
    </Autocomplete.Filter>
  </Autocomplete.Popover>
</Autocomplete>
```

공통 배경, 하이라이트, 테두리, 그림자 값은 `vendor/groundui/packages/styles/components/surface.css`의 `.glass-field` / `.glass-surface` 및 `.liquid-glass-field` / `.liquid-glass-surface`에서 조정한다.

## Pill field triggers

Input/TextField, InputGroup, SearchField, Autocomplete, Select, CalendarYearPicker triggers and year cells, ColorPicker, DateField/TimeField, DatePicker/DateRangePicker, NumberField, and ColorInputGroup use pill shapes by default. Use the standard component composition:

```tsx
<Select>
  <Select.Trigger><Select.Value /><Select.Indicator /></Select.Trigger>
</Select>
```

Select, Autocomplete 옵션과 Dropdown 메뉴 항목의 hover 영역은 pill이다. 팝업은 modal 반경 36px과 6px inset을 공유한다. Autocomplete 내부 필터 필드는 좌우 px-1만큼 안쪽에 둔다. 한 옵션 팝업은 pill로 바꾸지 않으며, 짧은 변 절반을 넘는 반경은 shape lint가 보고한다.

## Multiline Textarea

Textarea and `InputGroup.TextArea` use a hard-coded 28px n=3 Squircle radius. The rendered radius is clamped to half the field's shortest side.

```tsx
<InputGroup className="w-full">
  <InputGroup.TextArea placeholder="Add a description" />
</InputGroup>
```

## Accordion surface

Hover 배경은 그룹의 surface 곡선을 따르며 키보드 포커스는 그룹 테두리와 해당 행 배경으로 표시한다.

```tsx
<Accordion variant="surface">
  <Accordion.Item>
    <Accordion.Heading><Accordion.Trigger>Title</Accordion.Trigger></Accordion.Heading>
    <Accordion.Panel><Accordion.Body>Content</Accordion.Body></Accordion.Panel>
  </Accordion.Item>
</Accordion>
```

## 저사양 모드

`NEXT_PUBLIC_LOW_SPEC_MODE=true`로 켠다. `Global Fade` 시간은 기본 200ms, 저사양 모드에서 0ms다.


## Task · Event 편집기와 droplet 갱신

Task/Event 편집기는 `<Modal.Backdrop animation="none" isOpen={open}>`와 `<Modal.Dialog animation="none">`를 명시해 열기·닫기와 배경 전환을 즉시 처리한다. 포커스 관리, Escape, 바깥 클릭, 앵커 배치는 유지된다. 일반 Modal의 기본값은 `scale`이다. Colors Showcase의 Modal 카드에서 `animation: none`을 선택해 세 backdrop을 열고 닫아 비교한다.

```tsx
<Modal animation="none" placement="right" anchor={anchor}>
  <Modal.Backdrop isOpen={open} variant="transparent" onOpenChange={setOpen}>
    <Modal.Container><Modal.Dialog animation="none" aria-label="Event editor">...</Modal.Dialog></Modal.Container>
  </Modal.Backdrop>
</Modal>
```

droplet의 높이·너비·이동 스프링은 Motion의 render 단계에서 한 프레임에 한 번 함께 반영한다. Shape runtime도 한 묶음의 inline style 변경은 요소별 한 번 처리한다. 전환 중 트리거 내용은 popup 내부의 비대화형·접근성 트리 제외 미리보기로 표시하며, 퇴장 시작 시 갱신된 선택값을 복사한다. 이로써 유리 모달의 stacking context 아래에 트리거 글자가 가려져 닫힘 끝에서 비어 보이던 문제를 방지한다. 미리보기는 정착·취소·언마운트 시 제거되며 실제 트리거 스타일도 복원된다. Colors Select 예제 및 Task/Event 내부 Select에서 선택·Escape·빠른 재열기를 확인한다.


스크롤 가능한 모달 본문은 스크롤 영역 바로 안의 `relative` 콘텐츠에 `data-overlay-scroll-content`를 지정한다. 그 안의 Select/날짜/Popover 팝업은 body 대신 해당 콘텐츠로 포털되어 브라우저 스크롤과 같은 프레임에 이동하고 부모의 overflow 경계에서 잘린다. 스크롤마다 JS로 viewport 좌표를 따라잡지 않으며, 열기·닫기 중에도 동일하다. 팝업 옵션 목록 자체의 스크롤은 유지한다. 명시적인 `UNSTABLE_portalContainer`는 자동 포털보다 우선한다. Task/Event의 `ModalEditorBody`는 이 구조를 기본 적용하며 Colors의 Modal 카드에서 `Scroll-linked select`를 열고 본문을 스크롤해 확인한다.

```tsx
<div className="h-52 overflow-auto">
  <div className="relative" data-overlay-scroll-content="">
    <Select>{/* Trigger / Value / Popover / ListBox */}</Select>
    {/* Other scrollable content */}
  </div>
</div>
```

Task/Event처럼 캘린더 셀에서 제어하는 트리거 없는 편집기는 `Modal.Backdrop`의 `isOpen`으로 직접 제어한다. `Modal` 루트의 DialogTrigger/PressResponder는 버튼 트리거와 결합할 때 사용한다. 앵커와 placement는 `Modal.Container`에 지정한다.
