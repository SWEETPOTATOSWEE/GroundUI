# Custom GroundUI & Unified G2 Shape System Workspace

이 저장소는 **GroundUI v3.3.0 (upstream `v3.2.6` 기반) 커스텀 포크**, **Unified Conformal Intrinsic Cesàro G2 Shape System**, **Adaptive Glassmorphism (`glass` / `liquid-glass`)**, 그리고 **물리 스프링 모션(Droplet / Trigger-to-Popup Morph)**을 독립적으로 개발·검증하고 **다른 프로젝트에서 손쉽게 재사용**할 수 있도록 분리한 UI 전용 워크스페이스입니다.

---

## 1. 디렉터리 구조

```text
web_ui/
├── vendor/
│   ├── groundui-fork.json                 # Upstream 버전/커밋 및 포크 버전 정의
│   ├── groundui/                          # 커스텀 GroundUI 소스 트리 (편집 대상)
│   │   ├── GROUNDUI_FORK.md              # 포크 아키텍처 상세 문서
│   │   └── packages/
│   │       ├── standard/                # 공통 TypeScript 설정
│   │       ├── styles/                  # @groundui/styles 원본 소스 및 CSS
│   │       └── react/                   # @groundui/react 86개 컴포넌트 및 스프링/물방울 유틸리티
│   └── groundui-artifacts/                # 빌드된 재배포용 .tgz 아티팩트 및 해시 매니페스트
│       ├── manifest.json
│       ├── react-3.3.0-<hash>.tgz
│       └── styles-3.3.0-<hash>.tgz
├── frontend-next/                       # 실시간 쇼케이스/플레이그라운드 및 검증 앱
│   ├── app/
│   │   ├── colors/                      # GroundUI 컴포넌트 쇼케이스, G2 Morph 샌드박스, 컬러 토큰 비주얼라이저
│   │   ├── lib/
│   │   │   ├── shape-system/            # Unified G2 기하 엔진 (geometry.ts) 및 DOM 런타임 (runtime.ts)
│   │   │   └── brandTokens.ts           # OKLCH 라이트/다크 브랜드 및 시맨틱 컬러 토큰
│   │   └── theme/                       # 테마 모드 및 토큰 유틸리티
│   ├── styles/global/                   # Tailwind v4 + @groundui/styles 엔트리 및 디자인 토큰 CSS
│   └── scripts/                         # 포크 빌드/동기화/무결성 검사 및 Shape 린터
├── scripts/
│   └── export-custom-ui.mjs             # 다른 프로젝트로 커스텀 UI를 내보내는 자동화 스크립트
└── docs/                                # 상세 설계 및 사용 가이드 문서
    ├── GROUNDUI_USAGE_GUIDE.md
    ├── GROUNDUI_MOTION_PHILOSOPHY.md
    ├── UI_SHAPE_SYSTEM.md
    └── UI_SHAPE_COMPONENT_PRESETS.md
```

---

## 2. 커스텀 UI 수정 및 개발 워크플로

### 실시간 개발 및 쇼케이스 확인 (`npm run dev`)
```bash
npm run dev
```
- `http://localhost:3000` (또는 `/colors`)에서 **Color Showcase**, **GroundUI Showcase**, **Unified G2 Morph Showcase**를 바로 확인하고 조작할 수 있습니다.
- 개발 서버(Turbopack)는 `frontend-next/scripts/groundui-dev.mjs`와 `postcss-groundui-source.cjs`를 통해 `vendor/groundui/packages/{react,styles}` 원본 소스를 직접 참조하므로, **`vendor/groundui` 내부 코드를 수정하고 저장하면 별도 빌드 없이 즉시 핫 리로드**됩니다.

### 아티팩트 빌드 및 동기화 (`npm run groundui:sync`)
소스를 수정한 뒤 배포용 `.tgz` 아티팩트를 갱신하고 무결성을 검증하려면 루트에서 다음 명령을 실행합니다:
```bash
# 단일 명령으로 빌드 -> 패키지 적용 -> 무결성/타입/락파일 검증 -> 구버전 아티팩트 정리
npm run groundui:sync

# 개별 명령
npm run groundui:build   # vendor/groundui 빌드 후 vendor/groundui-artifacts/*.tgz 및 manifest.json 생성
npm run groundui:use     # 생성된 아티팩트를 frontend-next/package.json에 연결 및 설치
npm run groundui:check   # 소스 해시 일치 여부, 체크섬, npm registry 오염 여부 검증
npm run shape:check    # 비시맨틱 border-radius / rounded-* 유틸리티 사용 여부 정적 검사
npm test               # 전체 단위/통합 테스트(Vitest) 실행
```

---

## 3. 다른 프로젝트에서 재사용하는 방법

이 커스텀 UI는 **`@groundui/styles` + `@groundui/react` 아티팩트(`.tgz`)**와 **G2 Shape Runtime (`shape-system`)**으로 구성됩니다.

### 방법 A: 자동 내보내기 스크립트 사용 (권장)

루트에서 대상 프로젝트 경로를 지정하여 한 번에 내보낼 수 있습니다:

```bash
# 1) 특정 프로젝트 폴더로 아티팩트 + G2 Shape/Theme 런타임 복사 및 package.json 자동 연결
npm run export:ui -- "C:/path/to/your-project"

# (선택) vendor/groundui 원본 소스까지 대상 프로젝트에 함께 복사하려면:
npm run export:ui -- "C:/path/to/your-project" --with-source

# 2) 또는 독립 배포 키트 폴더(dist-ui-kit/)로 패키징
npm run export:ui
```

위 명령을 실행하면 대상 프로젝트에 다음 파일들이 준비됩니다:
1. `vendor/groundui-artifacts/` (`styles-*.tgz`, `react-*.tgz`, `manifest.json`)
2. `ui-system/shape-system/` (`geometry.ts`, `runtime.ts`, `index.ts`)
3. `ui-system/theme/` (`brandTokens.ts`, `theme-mode.ts`, `tokens.ts`, `ThemeTokenProvider.tsx`)
4. `ui-system/styles/` (`entry.css`, `tokens.css`, `base.css`, `ui.css`, `utilities.css`, `animations.css`, `scrollbar.css`)
5. 대상 프로젝트의 `package.json`에 `@groundui/react`, `@groundui/styles` 로컬 타르볼 경로, 필수 Peer Dependencies, 그리고 `overrides`가 자동 등록됩니다.

이후 대상 프로젝트에서 `npm install`을 실행하면 즉시 사용할 수 있습니다.

---

### 방법 B: 대상 프로젝트에 연결하기 (App Setup)

대상 프로젝트(Next.js / Vite / React 등)의 루트 레이아웃 또는 엔트리에서 다음 3가지를 연결합니다:

#### 1) 전역 CSS 임포트 (`entry.css` 또는 `globals.css`)
반드시 `@import "tailwindcss";` 바로 다음에 `@import "@groundui/styles";`가 위치해야 합니다.
```css
@import "tailwindcss";
@import "@groundui/styles";
```

#### 2) G2 Shape Runtime 및 `ToastProvider` 장착 (`providers.tsx`)
GroundUI의 `shape-pill`, `shape-squircle`, `shape-concentric`, `shape-circle` 및 물방울(droplet) 모션이 동작하도록 마운트 시 `installShapeRuntime(document)`를 호출합니다:
```tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { ToastProvider } from "@groundui/react";
import { installShapeRuntime } from "@/ui-system/shape-system";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    return installShapeRuntime(document);
  }, []);

  return (
    <>
      <ToastProvider placement="bottom" />
      {children}
    </>
  );
}
```

#### 3) 컴포넌트 사용 예시
```tsx
import { Button, Select, ListBox, Modal, Tabs } from "@groundui/react";
```
상세한 컴포넌트별 커스텀 prop(`variant="glass" | "liquid-glass"`, `dynamicPress="mild" | "no-hover"`, `Modal`의 `animation="trigger" | "scale"`, `Tabs`의 `noScroll` 등)은 [`docs/GROUNDUI_USAGE_GUIDE.md`](./docs/GROUNDUI_USAGE_GUIDE.md)를 참고하세요.
