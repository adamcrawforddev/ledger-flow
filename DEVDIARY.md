# Development Diary

## 17/12/2026

### Development environment
- Installed and configured WSL2.
- Installed Docker Desktop and verified container execution.
- Verified Java 25, Node.js, npm and Git installations.

### Repository
- Initialised Git repository and configured GitHub remote.
- Created development diary to track changes and technical decisions.
- Adopted a monorepo structure for the backend, frontend and infrastructure.

### 11:25 — Spring Boot initialisation

Selected Spring Boot 4.2.0, Java 25 LTS and Maven. Maven was chosen due to previous experience and its established use in enterprise Java development.

#### Dependencies

- **Spring Web** — REST APIs, HTTP request handling and JSON responses.
- **Spring Data JPA** — Database persistence, entity relationships and repository abstractions through Hibernate.
- **PostgreSQL Driver** — JDBC connectivity between Spring Boot and PostgreSQL.
- **Validation** — Annotation-based validation of incoming requests.
- **Flyway Migration** — Version-controlled database schema migrations.
- **Spring Boot Actuator** — Application health checks, metrics and monitoring.
- **Spring Security** — Authentication, authorisation and endpoint protection.
- **Testcontainers** — Integration testing against real PostgreSQL instances using Docker.

### 11:35 — Testing and Maven configuration

Established testing and security as foundational requirements rather than introducing them later in development.

- **JUnit Jupiter** — Writing and executing automated tests.
- **Mockito** — Mocking dependencies to test business logic in isolation.
- **AssertJ** — Readable, fluent test assertions.
- **MockMvc** — Testing REST endpoints without starting an HTTP server.
- **Spring Security Test** — Testing authentication, authorisation and access restrictions.
- **ArchUnit** — Enforcing architectural boundaries through automated tests.
- **JaCoCo** — Measuring test coverage during the Maven verify phase.

Retained Spring Boot's generated testing starters to avoid duplicating transitive dependencies.

Verified dependency resolution using `mvnw.cmd dependency:tree`, which completed successfully.

### Docker and database configuration

Decided to run PostgreSQL in Docker while running Spring Boot and React natively during development. This simplifies debugging and avoids rebuilding application containers after every code change.

- **Docker Compose** — Defines reproducible development infrastructure in `compose.yaml`.
- **PostgreSQL 17** — Selected a specific major version rather than using the latest image tag.
- **Named volume** — Preserves database contents independently of the container lifecycle.
- **Port mapping** — Exposes PostgreSQL on localhost:5432 without exposing it to the wider network.
- **Health check** — Verifies that PostgreSQL is accepting connections.
- **Environment variables** — Separates database credentials from committed configuration.

### Source control configuration

- **Root .gitignore** — Excludes generated build artefacts, dependencies, test reports, IDE configurations and local secrets across the monorepo.
- **Nested .gitignore files** — Retained for module-specific exclusions.
- **.env** — Stores local environment variables and database credentials outside source control.
- **.env.example** — Permitted in source control to document required environment variables.

### 11:45 — Automated testing verification

- Successfully executed the initial integration test using JUnit.
- Verified Testcontainers can create isolated PostgreSQL instances.
- Confirmed automatic test container lifecycle management through Ryuk.
- Verified Maven packaging and JaCoCo report generation.
- Identified inconsistent PostgreSQL versions between development
  and testing environments.
- Maven verify completed successfully with no test failures.

### 11:51 — Testing infrastructure refinement

- Standardised development and testing on PostgreSQL 17,
  resolving Flyway version compatibility warnings.
- Configured Maven Dependency Plugin to resolve dependency paths.
- Configured Mockito as an explicit Java agent through Surefire.
- Preserved JaCoCo instrumentation through late argLine evaluation.
- Inspected Maven debug logs to verify both agents were attached.
- Confirmed removal of dynamic agent attachment warnings.
- Successfully completed a clean Maven build with all tests passing.

### 11:56 - Backend continuous integration configuration

- Created a dedicated GitHub Actions workflow for the backend.
- Configured automatic builds on relevant pushes and pull requests.
- Configured Java 25 (Temurin) and Maven dependency caching.
- Configured automated compilation, testing and packaging.
- Utilised Testcontainers for isolated PostgreSQL integration tests.
- Configured test and JaCoCo coverage report uploads.
- Applied least-privilege workflow permissions.
- Verified sensitive files and generated artifacts are excluded from Git.

### 12:00 - Backend CI configuration

- Configured **GitHub Actions** for automated backend builds and testing.
- Configured Java 25 (Temurin) and Maven dependency caching.
- Restricted workflow triggers to relevant backend changes.
- Configured automated test and JaCoCo coverage report uploads.
- Applied least-privilege workflow permissions.
- Verified credentials, debug logs and build artifacts are excluded from Git.

### 12:02 — Continuous integration verification

- Committed and pushed initial backend infrastructure.
- Verified automatic CI execution on push to main (57s).
- Verified manual workflow execution (47s).
- Confirmed successful builds and tests on a remote Linux runner.
- Established reproducible backend builds independent of the local
  development environment.
  
### 14:20 — FND-01: Backend infrastructure verification

- Separated unit and integration testing using Maven Surefire and Failsafe, with mandatory test discovery.
- Implemented a Flyway migration smoke test against real PostgreSQL 17, verifying migration execution, validation and repeatability.
- Added regression tests for database configuration and external credential management.
- Extended GitHub Actions to collect both unit and integration test reports.
- Prevented generated security passwords from appearing in logs and test reports.
- Documented verified dependency versions and development instructions in README.md.
- Reviewed AI-generated implementation against the approved architecture and acceptance criteria.
- Successfully completed local Maven verification with all tests passing and no skipped tests.
- Approved implementation for commit, pending remote CI verification and issue closure.

### FND-01 — Backend CI action upgrades

- Backend CI run [50074399073](https://github.com/adamcrawforddev/ledger-flow/actions/runs/50074399073) passed with deprecation warnings for three v4 actions.
- Verified the latest stable GitHub releases and their Node.js 24 runtime declarations in action.yml for [checkout v7.0.1](https://github.com/actions/checkout/releases/tag/v7.0.1), [setup-java v6.3.0](https://github.com/actions/setup-java/releases/tag/v6.3.0) and [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2).
- Updated the workflow to the corresponding major tags and refreshed README.md. Compared the workflow with HEAD after normalizing the four action references. Permissions, triggers, Maven cache configuration, verification command and both artifact uploads remain unchanged.
- Remote verification of the upgraded actions is pending review and push.

### FND-02 — Frontend application foundation (#2) — 2026-12-17 14:31 +00:00

- Reviewed issue #2, FND-01 baseline, approved specifications and installed packages. Node 24.18.0, React 19.3.1, Vite 8.4.4, TypeScript 6.0.3, MUI 9.6.0 and Storybook 11.0.7 were already installed. No installation, package upgrade, skill or lockfile change.
- Replaced the Vite demo with a light MUI shell, shared providers, a per-mount QueryClient and en-GB, en-US and de-DE dictionaries. App composition owns navigation. Shared code is independent of future feature folders. Documented boundaries and scripts in frontend/README.md.
- Added explicit /b/:businessId section paths, a 240px desktop sidebar from 1024px, a mobile drawer, semantic active links and heading focus. Routes expose only unavailable states. Locale is in memory until profile support. No authentication, access claims, business operations, financial examples or API changes.
- NFR-004/006, ARC-001/012/014, FE-001/006/007/008/009/012/013 reviewed. FE-009 forms and commands remain with their respective slices. T-SB-01 and T-SB-07 checked for the shell only.
- From frontend, npm.cmd ls --depth=0, npm.cmd run format, npm.cmd run format:check, npm.cmd run lint, npm.cmd run typecheck and npm.cmd run build passed. npm.cmd run test -- --run initially caught two incorrect nested URLs. Building links from the matched business prefix fixed them. All 5 tests passed on rerun.
- npx.cmd storybook tools test run --changed and npx.cmd storybook tools test run passed 10 stories (2 shell and 8 scaffold), zero reported accessibility violations. npx.cmd vitest --project storybook run passed 10 tests across 4 files. Initial browser setup imports failed on the changed and direct Vitest runs. Changed passed on retry. Direct Vitest and npm.cmd run build-storybook passed outside the sandbox after setup and directory access failures. Static Storybook reported large chunks.
- Local Node/Playwright smoke against static Storybook verified German navigation, heading focus and no horizontal overflow at 320x900, 768x900, 1024x768 and 1440x800. Escape restored the menu button at both mobile sizes. Reviewed 320 and 1024 screenshots. Local Vite proxy smoke with an HTTP echo listener on localhost port 8080 returned 200 with /api/v1/proxy-check?test=1 unchanged. git diff --check passed with Windows line-ending warnings.
- Manual assistive technology review and full journeys remain outstanding. FND-03 owns wider Storybook infrastructure and CI. Pending maintainer review.

### FND-02 — Maintainer review refinements (#2) — 2026-12-17 14:39 +00:00

- Compared docs/frontend-specification.md (Shell and routing, Pages and traceability) with AppRoutes.tsx. Covered all 21 specified P0 paths plus home and fallback. Included sign-in, registration, onboarding, profile, resource details, invoice creation/editing and expense creation. Kept dialog-only operations and payments within the scope of future parent features. No session, tenant data, financial behaviour or P1 routes.
- AppShell composes Header, Sidebar and AppRoutes. Sidebar owns its own link groups and MUI icons. PlaceholderPage owns translated unavailable states, recovery and heading focus. Added a labelled MUI Select, active section styling for nested paths, improved branding and spacing. No dependencies or approved contracts changed.
- NFR-004/006, ARC-001/012/014, FE-001/006/007/008/009/012/013. T-SB-01 and T-SB-07 shell coverage expanded. Corrected an unavailable MUI icon import after the initial typecheck.
- From frontend, npm.cmd run format, npm.cmd run format:check, npm.cmd run lint, npm.cmd run typecheck, npm.cmd run test -- --run (26 passed) and npm.cmd run build passed. npx.cmd storybook tools test run --changed, npx.cmd storybook tools test run and npx.cmd vitest --project storybook run passed (14 stories including six AppShell states, no reported accessibility violations). npm.cmd run build-storybook passed outside the sandbox.
- Inspected actual static Storybook Chromium screenshots at 320x900, 768x900, 1024x768 and 1440x800 with German navigation. Reviewed drawer and open language list at 320px. No clipping or page overflow observed. Playwright confirmed Escape returned focus at both mobile widths, Enter moved focus to the page heading at all widths and keyboard language selection restored focus at 320px.
- Warnings remain for chunk size in both builds (app 580.26 kB minified, 184 kB gzip) and sandbox denial of Devframe registry writes during direct Vitest. No thresholds changed. Manual screen reader review and full-stack journeys remain outstanding. Pending maintainer review.
