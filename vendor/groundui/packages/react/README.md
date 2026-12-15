<p align="center">
  <a href="https://groundui.com">
      <img 
        alt="GroundUI v3 logo" 
        width="100%" 
        src="https://groundui-assets.nyc3.cdn.digitaloceanspaces.com/docs/groundui-og_2x.jpg"
      />
  </a>
</p>
<p align="center">
  <a href="https://github.com/groundui-inc/groundui/blob/main/LICENSE">
    <img src="https://img.shields.io/npm/l/@groundui/react?style=flat" alt="License">
  </a>
  <a href="https://www.npmjs.com/package/@groundui/react">
    <img src="https://img.shields.io/npm/dm/@groundui/react.svg?style=flat-round" alt="npm downloads">
  </a>
</p>

## Why GroundUI?

GroundUI (previously NextUI) is a production-ready React component library that combines the accessibility rigor of [React Aria](https://react-spectrum.adobe.com/react-aria/) with the utility-first styling of [Tailwind CSS v4](https://tailwindcss.com/). It ships a clean compound component API (`Card.Header`, `Card.Content`, `Select.Item`, …), requires no `<Provider>` wrapper, and works out of the box with React 19 and Next.js.

- **Accessible by default** — Built on React Aria for WCAG-compliant keyboard, focus, and screen-reader behavior
- **Tailwind CSS v4** — Modern engine, no CSS-in-JS runtime, smaller output, faster builds
- **Compound components** — Composable API (`Card.Header`, `Card.Content`) instead of deeply nested props
- **Zero boilerplate** — No Provider wrapper needed (unlike Chakra, MUI)
- **AI-native** — MCP server, `llms.txt`, and agent skills so AI assistants understand your components
- **Battle-tested** — Previously known as NextUI, trusted by thousands of production apps

## Packages

| Package | Description |
|---|---|
| [`@groundui/react`](https://www.npmjs.com/package/@groundui/react) | Full component bundle |
| [`@groundui/styles`](https://www.npmjs.com/package/@groundui/styles) | Styles / theme only |
| Individual packages | e.g. `@groundui/button`, `@groundui/modal` — tree-shakeable per-component imports |

## Getting Started

Visit [groundui.com/docs/react/getting-started/quick-start](https://groundui.com/docs/react/getting-started/quick-start) to get started with GroundUI.

```bash
npm install @groundui/react
```

## Who Is This For?

GroundUI is a good fit if you are building:

- **SaaS applications** — forms, tables, overlays, and notifications out of the box
- **Dashboards & admin panels** — data-dense layouts with consistent design tokens
- **E-commerce storefronts** — performant, accessible, SEO-friendly components
- **Marketing sites & landing pages** — polished UI without a heavyweight runtime
- **Any React / Next.js project** that values design quality and accessibility

## AI-Powered Development

GroundUI is built for the AI-assisted development workflow.

| Tool | What it does |
|---|---|
| **MCP Server** (`@groundui/react-mcp`) | Components that understand your theme — install the server in Cursor, Claude Code, Windsurf, or any MCP-compatible editor |
| **llms.txt** | Available at [groundui.com/llms.txt](https://groundui.com/llms.txt) — structured context for LLMs about every component |
| **Agent Skills** | Run `npx groundui-cli agents-md` to install skills for Cursor, Claude Code, and more |

Works with **Cursor**, **Claude Code**, **Windsurf**, **GitHub Copilot**, and any tool that supports MCP or `llms.txt`.

## Compared To

| Library | How GroundUI differs |
|---|---|
| **shadcn/ui** | GroundUI is batteries-included with a consistent design system; shadcn is copy-paste-customize |
| **MUI** | GroundUI is lighter, Tailwind-native, no CSS-in-JS runtime overhead |
| **Chakra UI** | GroundUI uses React Aria (stronger a11y primitives) and Tailwind v4 (better perf) |
| **Mantine** | GroundUI has AI tooling (MCP, llms.txt), Tailwind-first styling |

## Documentation

- **Latest (v3)**: [groundui.com](https://groundui.com)
- **v2**: [v2.groundui.com](https://v2.groundui.com)

## Storybook

Visit [storybook-v3.groundui.com](https://storybook-v3.groundui.com/) to view the storybook for all components.

## Roadmap

Visit [grounduiv3.featurebase.app/roadmap](https://grounduiv3.featurebase.app/roadmap) to view the roadmap for GroundUI v3.

## Figma

Visit the [GroundUI Figma Kit (v3)](https://www.figma.com/community/file/1546526812159103429/groundui-figma-kit-v3) to view the design kit.

## Community

We're excited to see the community adopt GroundUI, raise issues, and provide feedback.
Whether it's a feature request, bug report, or a project to showcase, please get involved!

- [Discord](https://discord.gg/9b6yyZKmH4)
- [X](https://x.com/ground_ui)
- [GitHub Discussions](https://github.com/groundui-inc/groundui/discussions)

## Contributing

Contributions are always welcome!

See [CONTRIBUTING.md](https://github.com/groundui-inc/groundui/blob/main/CONTRIBUTING.md) for ways to get started.

Please adhere to this project's [CODE_OF_CONDUCT](https://github.com/groundui-inc/groundui/blob/main/CODE_OF_CONDUCT.md).

## License

[MIT](https://choosealicense.com/licenses/mit/)
