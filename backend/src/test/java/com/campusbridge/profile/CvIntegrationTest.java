package com.campusbridge.profile;

import com.campusbridge.common.storage.StoragePort;
import com.campusbridge.integration.ApiClient;
import com.campusbridge.integration.IntegrationTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CvIntegrationTest extends IntegrationTest {

    private static final byte[] PDF = "%PDF-1.4\n% synthetic demo CV\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);
    private static final String CVS = "/api/v1/students/me/cvs";

    @MockitoSpyBean
    StoragePort storage;
    @Autowired
    CvStorageCleanup cleanup;

    @Test
    void studentUploadsListsDownloadsAndDeletesOwnCv() throws Exception {
        ApiClient student = student("cv-owner@example.com");

        String body = student.upload(CVS, "../../etc/নাদিয়া CV.pdf", "application/pdf", PDF)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileName").value("নাদিয়া CV.pdf"))
                .andExpect(jsonPath("$.sizeBytes").value(PDF.length))
                .andExpect(jsonPath("$.contentType").value("application/pdf"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");

        String key = jdbc.queryForObject("SELECT storage_key FROM cv_files WHERE id = ?::uuid", String.class, id);
        assertThat(key).isEqualTo(id + ".pdf");
        assertThat(Files.readAllBytes(CV_DIR.resolve(key))).isEqualTo(PDF);

        student.get(CVS).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));

        student.get("/api/v1/cvs/" + id)
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(content().bytes(PDF))
                .andExpect(header().string("Content-Disposition",
                        "attachment; filename=\"_______ CV.pdf\"; filename*=UTF-8''%E0%A6%A8%E0%A6%BE%E0%A6%A6%E0%A6%BF%E0%A6%AF%E0%A6%BC%E0%A6%BE%20CV.pdf"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", containsString("no-store")));

        student.delete(CVS + "/" + id).andExpect(status().isNoContent());
        assertThat(Files.exists(CV_DIR.resolve(key))).isFalse();
        student.get("/api/v1/cvs/" + id).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM audit_events WHERE resource_id = ?::uuid",
                Integer.class, id)).isEqualTo(2);
    }

    @Test
    void otherUsersCannotReadOrDeleteACv() throws Exception {
        ApiClient owner = student("owner@example.com");
        String id = JsonPath.read(owner.upload(CVS, "cv.pdf", "application/pdf", PDF)
                .andReturn().getResponse().getContentAsString(), "$.id");

        ApiClient other = student("other@example.com");
        other.get("/api/v1/cvs/" + id).andExpect(status().isNotFound());
        other.delete(CVS + "/" + id).andExpect(status().isNotFound());

        ApiClient recruiter = client();
        recruiter.registerRecruiter("hr@example.com", "Acme Demo").andExpect(status().isCreated());
        recruiter.get("/api/v1/cvs/" + id).andExpect(status().isNotFound());
        recruiter.upload(CVS, "cv.pdf", "application/pdf", PDF).andExpect(status().isForbidden());

        client().get("/api/v1/cvs/" + id).andExpect(status().isUnauthorized());
        owner.get("/api/v1/cvs/" + id).andExpect(status().isOk());
    }

    @Test
    void deletionSurvivesAnUnavailableStorageBackend() throws Exception {
        ApiClient student = student("cv-retry@example.com");
        String id = JsonPath.read(student.upload(CVS, "cv.pdf", "application/pdf", PDF)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        String key = id + ".pdf";
        doThrow(new StoragePort.StorageUnavailableException()).doCallRealMethod().when(storage).delete(key);

        student.delete(CVS + "/" + id).andExpect(status().isNoContent());
        student.get("/api/v1/cvs/" + id).andExpect(status().isNotFound());
        assertThat(Files.exists(CV_DIR.resolve(key))).isTrue();

        cleanup.retryPending();
        assertThat(Files.exists(CV_DIR.resolve(key))).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pending_cv_storage_deletions WHERE storage_key = ?",
                Integer.class, key)).isZero();
    }

    @Test
    void rejectsNonPdfEmptyTooLargeAndMissingCsrf() throws Exception {
        ApiClient student = student("checks@example.com");

        student.upload(CVS, "cv.pdf", "application/pdf", "<html>not a pdf</html>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_FILE"));
        student.upload(CVS, "cv.pdf", "application/pdf", new byte[0])
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_FILE"));

        byte[] big = Arrays.copyOf(PDF, 5 * 1024 * 1024 + 1);
        student.upload(CVS, "big.pdf", "application/pdf", big)
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));

        student.uploadWithoutCsrf(CVS, "cv.pdf", PDF).andExpect(status().isForbidden());

        assertThat(jdbc.queryForObject("SELECT count(*) FROM cv_files", Integer.class)).isZero();
    }

    @Test
    void limitsCvsPerStudent() throws Exception {
        ApiClient student = student("many@example.com");
        for (int i = 0; i < CvService.MAX_CVS_PER_STUDENT; i++) {
            student.upload(CVS, "cv" + i + ".pdf", "application/pdf", PDF).andExpect(status().isCreated());
        }
        student.upload(CVS, "extra.pdf", "application/pdf", PDF)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CV_LIMIT_REACHED"));
    }

    @Test
    void safeNameStripsPathsAndForcesPdfExtension() {
        assertThat(CvService.safeName("C:\\Users\\x\\resume.PDF")).isEqualTo("resume.PDF");
        assertThat(CvService.safeName("evil\u0000\".exe")).isEqualTo("evil.exe.pdf");
        assertThat(CvService.safeName(null)).isEqualTo("cv.pdf");
        assertThat(CvService.safeName("a".repeat(400) + ".pdf")).hasSize(255).endsWith(".pdf");
        assertThat(Path.of(CvService.safeName("../../x.pdf")).getNameCount()).isEqualTo(1);
    }

    private ApiClient student(String email) throws Exception {
        ApiClient student = client();
        student.registerStudent(email, "Student").andExpect(status().isCreated());
        return student;
    }
}
