# CampusBridge security

The local Compose gateway binds to loopback. PostgreSQL is reachable only on the internal data network. The API has no published port. Files for future CV uploads have a separate private volume.

Spring Security denies requests by default and permits only `GET /actuator/health` during scaffolding. The health response omits component details. Session authentication and CV access controls are tracked in the [build plan](../PROJECT_STRUCTURE_AND_BUILD_PLAN.md).

Run future coding submissions only through a verified isolated judge. The current scaffold has no execution endpoint. See the [judge guide](../infra/judge/README.md).
