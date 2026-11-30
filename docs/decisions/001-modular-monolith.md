# 001 Modular monolith

CampusBridge uses one Java 21 Spring Boot application with feature packages and one PostgreSQL database managed through Flyway. Feature services own their workflows and expose explicit service boundaries. This keeps transaction management and local startup straightforward for the hackathon.

The React frontend and Spring API share one browser origin through Nginx. The judge is a separate trust boundary and requires separately provisioned isolation before arbitrary execution can be enabled.

See the [system design](../../SYSTEM_DESIGN.md#3-architecture-decision) for the stack and domain boundaries.
