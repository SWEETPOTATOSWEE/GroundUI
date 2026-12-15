# UI Component Radius Preset Audit

기준일: 2026-09-23. 아래 mapping은 GroundUI v3의 86개 React component directory와 authored component CSS에 적용한 **현재 역할표**다. 일반 radius는 새 `shape:check`로 statically known variant를 검사하고, 동적 border box는 개발 runtime 진단으로 보완한다. Form과 RAC는 별도 component CSS가 없다. `직접 지정 없음`은 CSS component root가 shape를 정하지 않고 자식이나 호출자 `className`에 맡긴다는 뜻이다.

## Preset 값

| Preset | 값 | 시스템 곡선 |
| --- | ---: | --- |
| `shape-radius-compact` | 4px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-control-sm` | 6px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-control-md` | 8px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-surface-sm` | 12px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-surface` | 28px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-control-lg` | 16px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-overlay` | 16px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| `shape-radius-modal` | 36px | 고정 n=3 Squircle; unsupported G2 fallback radius × 0.7374 |
| Pill | 9999px | 명시 선택; 지원 시 고정 G2 Pill, 미지원 시 일반 Pill |
| Circle | 50% | G2 지원 여부와 무관한 정확한 원형; 보정 계수 미적용 |
| Select popup | 32px radius; 6px inset | Shared by Select and Autocomplete |

Pill은 명시 역할이다. 반경이나 종횡비에 따른 Squircle→Pill 자동 전환은 없다. Circle은 별도의 `border-radius: 50%` 역할이다. 일반 corner radius는 component/variant의 짧은 변 절반 이하인지 lint한다. 0.7374는 미지원 브라우저의 일반 원형 코너 대체값이며, Playground에서 실험 N에 따라 계수가 조정된다.

Select and Autocomplete share popup radius and inset tokens.

## GroundUI v3 component preset map

`surface`, `overlay`, `modal`은 각각 16px, 16px, 36px다. 선택 상태나 슬롯 크기에 따라 둘 이상의 radius가 나오는 컴포넌트는 모두 적었다.

| Component | Shape / radius preset | Component | Shape / radius preset |
| --- | --- | --- | --- |
| Accordion | surface 28px; compact 4px separators | AlertDialog | modal 36px |
| Alert | surface 28px | Autocomplete | pill trigger/options; select popup 32px; 6px inset; Circle clear control |
| AvatarGroup | 직접 지정 없음; Avatar children 소유 | Avatar | Circle |
| Badge | Circle (size-specific square) | Breadcrumbs | 직접 지정 없음 |
| ButtonGroup | pill outer edges; Circle single icon button; compact 4px separator | Button | pill; square/icon-only Circle |
| CalendarYearPicker | pill trigger and year cells | Calendar | Circle day controls; compact 4px day marker |
| Card | surface 28px | CheckboxGroup | 직접 지정 없음; Checkbox children 소유 |
| Checkbox | control-sm 6px | Chip | pill |
| CloseButton | Circle | ColorArea | surface 28px surface; Circle thumb |
| ColorField | 직접 지정 없음; pill field child 소유 | ColorInputGroup | pill group |
| ColorPicker | pill trigger; overlay 16px popup | ColorSlider | pill track/range; Circle thumb |
| ColorSwatchPicker | Circle | ColorSwatch | Circle |
| DateField | pill DateInputGroup; control-sm 6px segments | | |
| DateInputGroup | pill group; control-sm 6px segments | DatePicker | pill trigger/group; modal 36px popup |
| DateRangePicker | pill trigger/group; overlay 16px popup | Description | 직접 지정 없음 |
| DisclosureGroup | 직접 지정 없음 | Disclosure | 직접 지정 없음 |
| Drawer | surface 28px sheet; compact 4px handle | Dropdown | overlay 16px popup |
| EmptyState | 직접 지정 없음 | ErrorMessage | 직접 지정 없음 |
| FieldError | 직접 지정 없음 | Fieldset | 직접 지정 없음 |
| Form | 직접 지정 없음 | Header | 직접 지정 없음 |
| InputGroup | pill single-line group and logical-edge prefix/suffix; multiline group 28px | InputOTP | control-lg 16px cells; compact 4px caret/separator |
| Input | pill | Kbd | control-md 8px |
| Label | 직접 지정 없음 | Link | control-lg 16px focus shape |
| ListBoxItem | surface 28px | ListBoxSection | 직접 지정 없음 |
| ListBox | 직접 지정 없음; item/owner surface 소유 | MenuItem | surface 28px |
| MenuSection | 직접 지정 없음 | Menu | 직접 지정 없음; item/owner surface 소유 |
| Meter | compact 4px track; control-sm 6px bar | Modal | modal 36px |
| NumberField | pill group and logical-edge step controls | Pagination | Circle |
| Popover | overlay 16px | ProgressBar | compact 4px track; control-sm 6px bar |
| ProgressCircle | 직접 radius 없음; SVG circle geometry | RAC | 직접 지정 없음 |
| RadioGroup | 직접 지정 없음; Radio children 소유 | Radio | Circle |
| RangeCalendar | control-lg 16px selected day; Circle day; pill range; compact 4px marker | ScrollShadow | 직접 지정 없음 |
| SearchField | pill group | Select | pill trigger/options; select popup 32px; 6px inset |
| Separator | compact 4px | Skeleton | compact 4px |
| Slider | pill track; Circle thumb | Spinner | 직접 radius 없음; SVG geometry |
| Surface | 직접 지정 없음; consumer `className` 소유 | SwitchGroup | 직접 지정 없음 |
| Switch | pill track; Circle thumb | Table | surface 28px container/header; control-md 8px focused cells; compact 4px separators |
| Tabs | pill list/indicator; surface-sm 12px secondary tabs; Circle scroll controls; compact 4px separator | TagGroup | 직접 지정 없음; Tag children 소유 |
| Tag | pill | Textarea | n=3 Squircle 28px, hard-coded |
| TextField | pill Input slot | TimeField | pill DateInputGroup; control-sm 6px segments |
| Toast | overlay 16px | ToggleButtonGroup | pill outer edges; control-lg 16px single/detached buttons; compact 4px separator |
| ToggleButton | pill; square/icon-only Circle | Toolbar | pill |
| Tooltip | surface-sm 12px | Typography | control-sm 6px inline code; control-lg 16px block/code surfaces |

## 앱 전용 preset과 동적 radius

앱 JSX의 semantic utilities는 위 같은 preset을 쓴다. 앱의 주요 직접 CSS 규칙은 다음과 같다.

| 앱 요소 | Preset |
| --- | --- |
| Calendar icon buttons, popup trigger, pill toggles, mini-week selection | pill |
| `.calendar-panel-square-icon-btn` | control-md 8px |
| `.calendar-panel-square-icon-btn-sm` | control-md 8px |
| Calendar task daily row | control-md 8px |
| Calendar task checkbox | compact 4px |
| Calendar modal cards | control-lg 16px |
| Calendar popup surface | surface 28px |
| Calendar modal surface cards | control-lg 16px |
| Showcase concentric parent | surface 28px; child uses an 8px inward normal offset |
| Calendar event card | `--calendar-card-radius: 6px` (control-sm과 같은 값), 고정 Squircle |
| Calendar event accent | `--calendar-event-card-accent-radius: 999px` (pill 역할) |
| Calendar today marker | `--calendar-month-today-radius: 6px` (control-sm과 같은 값) |
| Mini calendar week pill | `--calendar-mini-week-pill-radius: 9999px` (pill) |

새 `shape:check`는 legacy morph API를 거부하고, 정적으로 확인 가능한 GroundUI 일반 radius를 짧은 변 절반과 대조한다. 콘텐츠/반응형 크기는 개발 runtime이 실제 box를 검사한다. CSS pseudo-element와 native scrollbar는 독립 geometry runtime의 측정 대상이 아니다. 이 표는 target role map이며 lint 통과 전에는 radius 값이 승인됐다고 간주하지 않는다.




