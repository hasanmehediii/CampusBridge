package com.campusbridge.security;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.autoconfigure.exclude=org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration",
        "spring.flyway.enabled=false"
})
@AutoConfigureMockMvc
class FoundationSecurityTest {

    private final MockMvc mvc;

    @Autowired
    FoundationSecurityTest(MockMvc mvc) {
        this.mvc = mvc;
    }

    @Test
    void exposesOnlyMinimalHealthStatus() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"status":"UP"}
                        """, JsonCompareMode.STRICT));
        mvc.perform(get("/actuator/env")).andExpect(status().isForbidden());
    }

    @Test
    void rejectsUnimplementedApiRoutesAndHealthMutations() throws Exception {
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isForbidden());
        mvc.perform(post("/actuator/health")).andExpect(status().isForbidden());
    }
}
