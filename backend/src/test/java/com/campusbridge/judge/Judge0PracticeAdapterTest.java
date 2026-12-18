package com.campusbridge.judge;

import com.campusbridge.common.ApiException;
import com.campusbridge.judge.JudgePort.Language;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/** HTTP protocol fixtures for the private judge adapter. */
class Judge0PracticeAdapterTest {

    private static final String HOST = "https://judge.example.test";
    private static final String TOKEN = "f3fe0215-72f3-4fe6-97f5-353df6682db4";
    private static final String SAFE_CONFIG = """
            {"maintenance_mode":false,"allow_enable_network":false,"enable_network":false,
             "enable_callbacks":false,"enable_additional_files":false,"enable_compiler_options":false,
             "enable_command_line_arguments":false,"max_memory_limit":512000,"max_max_processes_and_or_threads":120}
            """;
    private static final String LANGUAGES = """
            [{"id":71,"name":"Python (3.8.1)"},{"id":62,"name":"Java (OpenJDK 13.0.1)"},
             {"id":63,"name":"JavaScript (Node.js 12.14.0)"}]
            """;

    private final RestClient.Builder builder = RestClient.builder().baseUrl(HOST);
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final Judge0PracticeAdapter judge = new Judge0PracticeAdapter(builder.build(), new ObjectMapper());

    @Test
    void submitsRestrictedPythonAndWaitsForTheDecodedResult() {
        readyHost();
        submitCase(71, 128000, 1);
        result("""
                {"status_id":2}
                """);
        String stdout = Base64.getEncoder().encodeToString("বাংলা\n".getBytes(StandardCharsets.UTF_8));
        result("""
                {"status_id":3,"stdout":"%s\\n","stderr":null,"compile_output":null}
                """.formatted(stdout));

        assertThat(judge.run(Language.PYTHON3, "print(input())", List.of("4\n")))
                .containsExactly(new JudgePort.Result(SubmissionState.ACCEPTED, "বাংলা\n", "", ""));
        server.verify();
    }

    @Test
    void returnsInfrastructureErrorWithoutUpstreamDiagnostics() {
        readyHost();
        submitCase(71, 128000, 1);
        result("""
                {"status_id":13,"message":"private judge details"}
                """);
        assertThatThrownBy(() -> judge.run(Language.PYTHON3, "print(input())", List.of("4\n")))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_UNAVAILABLE"))
                .hasMessageNotContaining("private judge details");
        server.verify();
    }

    @Test
    void refusesUnpatchedHostsBeforeSendingSource() {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.0\"}", APPLICATION_JSON));

        assertThat(judge.availableLanguages()).isEmpty();
        assertThatThrownBy(() -> judge.run(Language.PYTHON3, "print(input())", List.of("4\n")))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_UNAVAILABLE"));
        server.verify();
    }

    @Test
    void refusesHostsThatAllowSubmissionNetworking() {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.1\"}", APPLICATION_JSON));
        server.expect(requestTo(HOST + "/config_info")).andRespond(withSuccess(
                SAFE_CONFIG.replace("\"allow_enable_network\":false", "\"allow_enable_network\":true"), APPLICATION_JSON));

        assertThat(judge.availableLanguages()).isEmpty();
        server.verify();
    }

    private void readyHost() {
        readyHost(SAFE_CONFIG, LANGUAGES);
    }

    private void readyHost(String config, String catalog) {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.1\"}", APPLICATION_JSON));
        server.expect(requestTo(HOST + "/config_info")).andRespond(withSuccess(config, APPLICATION_JSON));
        server.expect(requestTo(HOST + "/languages")).andRespond(withSuccess(catalog, APPLICATION_JSON));
    }

    @ParameterizedTest
    @CsvSource({"JAVA, 62, 64", "JAVASCRIPT, 63, 16"})
    void submitsSelectedRuntimeWithBoundedLimits(Language language, int id, int processes) {
        readyHost();
        submitCase(id, 256000, processes);
        result("{\"status_id\":6}");
        assertThat(judge.availableLanguages()).containsExactlyInAnyOrder(Language.PYTHON3, Language.JAVA, Language.JAVASCRIPT);
        assertThat(judge.run(language, "print(input())", List.of("4\n")))
                .containsExactly(new JudgePort.Result(SubmissionState.COMPILE_ERROR, "", "", ""));
        server.verify();
    }

    @Test
    void onlyOffersMatchingCatalogRuntimesWithEnoughResources() {
        readyHost(SAFE_CONFIG.replace("512000", "128000"), LANGUAGES.replace("Python (3.8.1)", "Python (2.7.17)"));
        assertThat(judge.availableLanguages()).isEmpty();
        server.verify();
    }

    @Test
    void refusesUnlistedRuntimeBeforeSendingSource() {
        readyHost(SAFE_CONFIG, "[{\"id\":71,\"name\":\"Python (3.8.1)\"}]");
        assertThatThrownBy(() -> judge.run(Language.JAVA, "public class Main {}", List.of("")))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_LANGUAGE_UNAVAILABLE"));
        server.verify();
    }

    private void submitCase(int id, int memory, int processes) {
        server.expect(requestTo(HOST + "/submissions?base64_encoded=true&wait=false")).andExpect(method(POST))
                .andExpect(content().json("""
                        {"language_id":%d,"source_code":"cHJpbnQoaW5wdXQoKSk=","stdin":"NAo=","number_of_runs":1,
                         "cpu_time_limit":2,"cpu_extra_time":0,"wall_time_limit":5,"memory_limit":%d,
                         "max_processes_and_or_threads":%d,"max_file_size":16,"enable_network":false,
                         "enable_per_process_and_thread_time_limit":false,
                         "enable_per_process_and_thread_memory_limit":false,"redirect_stderr_to_stdout":false}
                        """.formatted(id, memory, processes), org.springframework.test.json.JsonCompareMode.STRICT))
                .andRespond(withSuccess("{\"token\":\"" + TOKEN + "\"}", APPLICATION_JSON));
    }

    private void result(String json) {
        server.expect(requestTo(HOST + "/submissions/" + TOKEN + "?base64_encoded=true&fields=status_id,stdout,stderr,compile_output"))
                .andExpect(method(GET)).andRespond(withSuccess(json, APPLICATION_JSON));
    }
}
