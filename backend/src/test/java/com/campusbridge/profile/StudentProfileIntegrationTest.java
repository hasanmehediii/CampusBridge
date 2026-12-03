package com.campusbridge.profile;

import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class StudentProfileIntegrationTest extends IntegrationTest {

    @Test
    void studentUpdatesOwnProfileAndItPersists() throws Exception {
        ApiClient student = client();
        student.registerStudent("nadia@example.com", "Nadia").andExpect(status().isCreated());

        student.patch("/api/v1/students/me", """
                        {"fullName":"Nadia Islam","university":"Demo University of Technology","degree":"BSc",
                         "department":"CSE","semester":6,"graduationYear":2027,"cgpa":3.45,
                         "githubUrl":"https://github.com/example","portfolioUrl":null,"bio":"ঢাকা থেকে"}
                        """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Nadia Islam"));

        student.get("/api/v1/students/me").andExpect(status().isOk())
                .andExpect(jsonPath("$.university").value("Demo University of Technology"))
                .andExpect(jsonPath("$.semester").value(6))
                .andExpect(jsonPath("$.cgpa").value(3.45))
                .andExpect(jsonPath("$.bio").value("ঢাকা থেকে"))
                .andExpect(jsonPath("$.portfolioUrl").doesNotExist());
        student.get("/api/v1/auth/me").andExpect(jsonPath("$.displayName").value("Nadia Islam"));
    }

    @Test
    void invalidProfileValuesAreRejected() throws Exception {
        ApiClient student = client();
        student.registerStudent("bad@example.com", "Bad").andExpect(status().isCreated());
        student.patch("/api/v1/students/me", """
                        {"fullName":"Bad","semester":20,"cgpa":4.5,"githubUrl":"javascript:alert(1)"}
                        """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("semester")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("cgpa")))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItem("githubUrl")));
    }
}
