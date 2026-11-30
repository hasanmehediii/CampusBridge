# CampusBridge judge infrastructure

Arbitrary code execution is disabled. The app Compose stack contains PostgreSQL, the Spring Boot API, and the gateway.

The planned adapter must call a patched Judge0 CE service on separate isolated infrastructure, with resource limits, denied outbound network access for submissions, and no access to the application database or secrets. See the [execution contract](../../SYSTEM_DESIGN.md#code-execution) before enabling judging.
