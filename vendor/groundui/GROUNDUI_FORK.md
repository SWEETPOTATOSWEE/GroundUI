# GroundUI v3.3.0 Vendored Fork (Upstream v3.2.6)

이 문서는 본 저장소에 인라인 vendored fork로 포함된 GroundUI v3.3.0(upstream `v3.2.6` 기반) 패키지의 아키텍처, 빌드 파이프라인 및 유지보수 지침을 설명합니다.

---

## 1. Upstream 및 기준 리비전

- **공식 Upstream 저장소**: [groundui-inc/groundui](https://github.com/groundui-inc/groundui)
- **기준 릴리스 태그**: `v3.2.6`
- **정확한 Commit SHA**: `e385ac202b2cdb94b1bf6fa76d32c31c8259cc5e`
- **동일 리비전 보증**: `@groundui/react@3.2.6` 및 `@groundui/styles@3.2.6`은 npm registry의 SLSA Provenance 검증을 통해 upstream commit `e385ac202b2cdb94b1bf6fa76d32c31c8259cc5e`에서 빌드되었음을 확인했습니다.
- **포크 식별 버전**: `3.3.0` (이전: `3.2.6-groundui.2`)
- **설정 파일**: `vendor/groundui-fork.json`

---

## 2. 포크 디렉터리 및 소스 수정 위치

GroundUI monorepo의 4,000여 개 파일 중 문서 사이트(`apps/docs`) 및 스토리북 등 불필요한 75%의 비런타임 블로트를 제거하고, 재현 가능한 코어 패키지만 선별하여 vendoring했습니다.

```
vendor/
  groundui-fork.json                       # Upstream 리비전 및 루트 정의
  groundui-artifacts/                      # 빌드된 배포 아티팩트 및 해시 manifest
    manifest.json
    react-3.3.0-<hash>.tgz
    styles-3.3.0-<hash>.tgz
  groundui/                                # 편집 가능한 포크 소스 트리
    LICENSE                              # Upstream Apache-2.0 License
    GROUNDUI_FORK.md                      # 본 가이드 문서
    package.json                         # npm workspaces 구성 (빌드 도구)
    packages/
      standard/                          # tsconfig 기본 설정
        tsconfig/base.json
        tsconfig/react.json
      styles/                            # @groundui/styles 소스
        src/
        base/
        components/
        themes/
        utilities/
        variants/
        index.css
      react/                             # @groundui/react 소스
        src/
          components/                    # 86개 컴포넌트 소스 (.tsx/.ts)
          hooks/
          utils/
```

### Upstream 대비 주요 소스 수정 사항
1. **Button 네이티브 title 타입 지원**:
   - 위치: `packages/react/src/components/button/button.tsx`
   - 내용: 앱이 사용하는 네이티브 `title` 속성을 fork의 공개 Button props에 명시합니다.
2. **TypeScript 선언 생성 호환성**:
   - 위치: `packages/react/scripts/generate-types.mjs`
   - 내용: npm/Windows에서도 고정된 로컬 TypeScript 실행 파일을 사용하고 증분 캐시 없이 선언을 생성합니다.
3. **프로젝트 전역 semantic shape system** (`3.2.6-groundui.2`):
   - 위치: `packages/styles/themes/default/variables.css`, `packages/styles/utilities/index.css`, `packages/styles/components/*.css`
   - 내용: `circle`, `continuous-capsule`, `continuous-rounded` utility와 semantic radius, concentric nesting, RTL 논리 방향 edge mask를 제공합니다.
   - 곡선 렌더링: 앱의 `frontend-next/app/lib/shape-system/geometry.ts`가 기본 n=3 초타원 기준과 단조 G2 pill 경로를 만들고, `Providers`가 한 번 설치하는 `runtime.ts`가 GroundUI `data-slot`과 앱 shape root를 측정해 `border-shape`에 연결합니다. 변경된 크기와 반경에서만 기하를 다시 계산합니다.
   - GroundUI 기본값: Avatar/Radio/thumb는 circle, Chip/Tag/track/indicator는 capsule, surfaces와 form controls는 semantic radius를 사용합니다. Button과 ToggleButton은 capsule이며 square/icon-only는 circle입니다.
   - 브라우저 전략: `border-shape` 지원 환경에서는 공통 path를 렌더링합니다. 미지원 환경은 n=3 corner-shape 또는 보정된 표준 border-radius로 폴백하며, 그 환경의 capsule은 G2라고 표시하지 않습니다.
   - 앱과 공통 계약: `docs/UI_SHAPE_SYSTEM.md`를 기준으로 사용하며 공개 React `shape` prop은 추가하지 않습니다. 앱 provider가 runtime을 연결하므로 GroundUI standalone CSS 소비자는 해당 app-specific runtime을 자동으로 얻지 않습니다.
4. **Tabs `noScroll` 옵션 (정해진 범위 내 스크롤 방지 및 반응형 아이콘 축소)** (`3.2.6-groundui.2`):
   - 위치: `packages/react/src/components/tabs/tabs.tsx`, `packages/styles/src/components/tabs/tabs.styles.ts`, `packages/styles/components/tabs.css`
   - 목적: 사이드바 패널, 툴바 등 고정/제한된 너비 공간에서 탭 컴포넌트가 수평 스크롤되지 않고 영역에 맞춰 안정적으로 렌더링되도록 지원합니다.
   - 사양 및 동작 원리:
     1. **스크롤 제거 (`noScroll: true`)**: `ScrollShadow` 래퍼 및 좌우 스크롤 체브론 버튼(`scrollPrev`, `scrollNext`)을 제거하고 `overflow: hidden` 기반의 컨테이너 적응 레이아웃을 제공합니다.
     2. **반응형 비활성 탭 아이콘화**: ResizeObserver를 통해 컨테이너 가용 너비와 전체 탭 표시 필요 너비를 감지합니다. 공간이 부족해지면 현재 선택된 활성 탭(`[data-selected="true"]`)만 아이콘과 텍스트 레이블을 함께 표시(`flex-1`)하고, 나머지 비활성 탭들은 텍스트를 숨기고 아이콘 전용(`w-8 min-w-8 p-0 shrink-0`)으로 자동 축소됩니다. 공간이 충분해지면 모든 탭이 레이블을 표시하는 확장 상태로 자동 복귀합니다.
     3. **아이콘 필수 (Prerequisite)**: 비활성 탭이 아이콘 전용으로 축소되므로, `noScroll` 모드를 사용하는 모든 탭에는 아이콘이 필수적으로 제공되어야 합니다.
     4. **접근성(ARIA)**: 축소된 비활성 탭의 텍스트 레이블은 DOM에서 제거되지 않고 `sr-only`로 보존되어 스크린 리더에서 각 탭의 이름을 온전히 읽을 수 있습니다.
   - 사용 예시:
     ```tsx
     import { Tabs } from "@groundui/react";
     import { CalendarDays, CheckSquare, FilePenLine } from "lucide-react";

     <Tabs noScroll selectedKey={activeKey} onSelectionChange={setActiveKey}>
       <Tabs.ListContainer>
         <Tabs.List aria-label="워크스페이스 모드">
           <Tabs.Tab id="calendar" icon={<CalendarDays className="size-4 shrink-0" />}>
             <span>캘린더</span>
             <Tabs.Indicator />
           </Tabs.Tab>
           <Tabs.Tab id="tasks" icon={<CheckSquare className="size-4 shrink-0" />}>
             <span>할 일</span>
             <Tabs.Indicator />
           </Tabs.Tab>
           <Tabs.Tab id="editor" icon={<FilePenLine className="size-4 shrink-0" />}>
             <span>편집</span>
             <Tabs.Indicator />
           </Tabs.Tab>
         </Tabs.List>
       </Tabs.ListContainer>
     </Tabs>
     ```

GroundUI 3.2.1에 적용하던 Autocomplete bundle patch는 3.2.6의 새로운
Popover 조합 구조에는 적용되지 않습니다. ModalTrigger의 `tabIndex`는 v3.2.6
upstream 자체에 포함되어 있으므로 fork 고유 변경으로 계산하지 않습니다.

---

## 3. 편집 대상과 생성물의 구분

- **직접 편집 대상 (Source of Truth)**:
  - `vendor/groundui/packages/styles/src/**/*`
  - `vendor/groundui/packages/react/src/**/*`
  - `vendor/groundui/package.json` 및 `vendor/groundui/package-lock.json`
  - `vendor/groundui-fork.json`
- **자동 생성물 (DO NOT EDIT MANUALLY)**:
  - `vendor/groundui/packages/*/dist/`
  - `vendor/groundui-artifacts/` 내 모든 `.tgz` 압축 파일
  - `vendor/groundui-artifacts/manifest.json`

---

## 4. 빌드, 적용, 검증 명령

포크 소스를 수정한 뒤 앱에 반영하고 검증하기 위한 자동화 스크립트가 `frontend-next/scripts/groundui-fork.mjs`에 구현되어 있습니다.

```bash
# 1. 단일 명령 동기화 (빌드 -> 적용 -> 무결성 검사)
npm run groundui:sync

# 단계별 개별 명령
npm run groundui:build   # 소스 해시 계산, styles & react 빌드, tarball 생성 및 manifest 기록
npm run groundui:use     # frontend-next/package.json 연결 및 패키지 갱신 (idempotent)
npm run groundui:check   # stale 빌드 감지, 아티팩트 sha256 검사, registry 오염 방지 검사
npm run shape:check    # 앱과 GroundUI 제품 스타일의 legacy/raw radius 차단
```

- **Stale 소스 검출**: `vendor/groundui` 소스를 수정하고 빌드하지 않으면 `predev`, `prebuild`, `groundui:check`에서 즉시 실패합니다.
- **Registry 오염 검출**: `package-lock.json`에 `registry.npmjs.org/@groundui/*`가 혼입되면 검사가 실패합니다.
- **Shape 회귀 검출**: `shape:check`는 승인되지 않은 `rounded*`와 raw radius를 차단합니다.

---

## 5. Upstream 업데이트 절차

새로운 GroundUI 릴리스(예: `v3.x.y`)로 업데이트할 때:

1. `git ls-remote https://github.com/groundui-inc/groundui.git refs/tags/v3.x.y`로 peeled commit SHA 확인.
2. upstream diff 확인:
   ```bash
   git diff e385ac202b2cdb94b1bf6fa76d32c31c8259cc5e <new_commit> -- packages/styles packages/react packages/standard
   ```
3. 검토된 변경 사항을 `vendor/groundui/packages/`에 반영하고, `vendor/groundui-fork.json`의 commit 및 tag 갱신.
4. `npm run groundui:sync` 실행하여 빌드 및 검증.
