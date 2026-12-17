# LedgerFlow

See the [frontend setup and checks](frontend/README.md) for the FND-02 shell.

## Backend baseline (FND-01, 17 December 2026)

Run from `backend` with JDK 25. On Windows use `.\mvnw.cmd test` for fast
tests and `.\mvnw.cmd clean verify` for the full build. On Linux use
`./mvnw test` and `./mvnw clean verify`.

Full verification requires Docker. Check `docker info` if container startup
fails. Spring Boot connects to a fresh Testcontainers PostgreSQL instance.
No Compose database or local password is required for tests. Surefire runs
unit tests (`*Test`), Failsafe runs integration tests (`*IT`), and both fail
on empty discovery. See `target/surefire-reports`, `target/failsafe-reports`
and `target/site/jacoco` for diagnostics.

For local development use synthetic data only. Set a unique
`POSTGRES_PASSWORD` in the environment for both Compose and the backend.
From the repository root run `docker compose up -d --wait postgres`.
Compose also reads a local ignored `.env` (see `.env.example` for the key).
The Java process needs the variable exported separately. Never commit
credentials. Compose binds PostgreSQL to loopback and retains its volume.

| Component | Verified baseline |
| --- | --- |
| Local runtime | Oracle JDK 25.0.2, Docker Engine 29.10.1, Compose 5.8.1 |
| Build | Maven Wrapper 3.3.4, Maven 3.10.2, Spring Boot 4.2.0 |
| Database | Compose and Testcontainers use `postgres:17` (17.12 observed in tests), JDBC 42.7.14 |
| Schema | Flyway 12.11.0, Hibernate 7.4.15.Final with validation enabled |
| Tests | JUnit Jupiter 6.1.3, Testcontainers 2.0.5, Surefire and Failsafe 3.6.1, JaCoCo 0.8.14 |
| Backend CI | ubuntu-latest, Temurin 25, actions/checkout@v7, actions/setup-java@v6, actions/upload-artifact@v7 (Node.js 24), `./mvnw --batch-mode clean verify` |

The migration smoke test adds a test-only SQL probe alongside the default
Flyway location. No production migrations or mapped entities exist yet.
