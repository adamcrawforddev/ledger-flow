# LedgerFlow — Technology research and decisions
17 December 2026 | Historical public evidence, not verified current London team stack

| Repository | Evidence and decision |
|---|---|
| [Design Systems CLI](https://github.com/intuit/design-systems-cli) | Historical React/TypeScript, Storybook 6, Jest/jest-dom, ESLint/Prettier, accessibility, Proof browser checks, viewport presets, CircleCI. Adopt practices and modern equivalents; exclude old CLI/Webpack/Sketch/Lerna. |
| [QuickFabric](https://github.com/intuit/QuickFabric) | Historical React Router, Material UI 4, React Table 6, Recharts, Redux, Jest/Enzyme; Spring Boot 2.2, Spring Security, Swagger, Docker Compose. Adopt modern MUI, Router, TanStack Table, Recharts, Springdoc; retain Vite/Vitest/RTL/TanStack Query/PostgreSQL/session auth. Dependencies do not prove usage depth. |
| [Arch Skills Kit](https://github.com/intuit/arch-skills-kit) | Claude Code-specific early plugin; reference principles only, no installation. Distinguish implemented evidence, approved direction and gaps. |
| [QuickBooks MCP](https://github.com/intuit/quickbooks-online-mcp-server) | TypeScript/Zod/Jest, financial entities, explicit write controls and destructive confirmation; domain/AI reference only, MCP P2. No live QuickBooks connection. |
| [NightFalcon](https://github.com/intuit/NightFalcon) | Codex-supported agentic security review; approved pre-release tool, not runtime dependency. Inspect hooks and compatibility, use authorised synthetic environment, validate findings manually. |

FE-001–013 recorded in frontend-specification.md. Modern package compatibility unverified. Doc Blocks, Proof standalone, Auto and further repository research deferred. No claim that current Intuit teams use these exact versions or tools.
