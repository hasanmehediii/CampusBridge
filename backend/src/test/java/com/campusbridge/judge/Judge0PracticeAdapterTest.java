package com.campusbridge.judge;

import com.campusbridge.common.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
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

/** HTTP protocol fixtures only. These tests never run Python. */
class Judge0PracticeAdapterTest {

    private static final String HOST = "https://judge.example.test";
    private static final String TOKEN = "f3fe0215-72f3-4fe6-97f5-353df6682db4";
    private static final String SAFE_CONFIG = """
            {"maintenance_mode":false,"allow_enable_network":false,"enable_network":false,
             "enable_callbacks":false,"enable_additional_files":false,"enable_compiler_options":false,
             "enable_command_line_arguments":false}
            """;

    private final RestClient.Builder builder = RestClient.builder().baseUrl(HOST);
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final Judge0PracticeAdapter judge = new Judge0PracticeAdapter(builder.build(), new ObjectMapper());

    @Test
    void submitsRestrictedPythonAndWaitsForTheDecodedResult() {
        readyHost();
        submitCase();
        result("""
                {"status_id":2}
                """);
        String stdout = Base64.getEncoder().encodeToString("বাংলা\n".getBytes(StandardCharsets.UTF_8));
        result("""
                {"status_id":3,"stdout":"%s\\n","stderr":null,"compile_output":null}
                """.formatted(stdout));

        assertThat(judge.runPython("print(input())", List.of("4\n")))
                .containsExactly(new JudgePort.Result(SubmissionState.ACCEPTED, "বাংলা\n", "", ""));
        server.verify();
    }

    @Test
    void returnsInfrastructureErrorWithoutUpstreamDiagnostics() {
        readyHost();
        submitCase();
        result("""
                {"status_id":13,"message":"private judge details"}
                """);
        assertThatThrownBy(() -> judge.runPython("print(input())", List.of("4\n")))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_UNAVAILABLE"))
                .hasMessageNotContaining("private judge details");
        server.verify();
    }

    @Test
    void refusesUnpatchedHostsBeforeSendingSource() {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.0\"}", APPLICATION_JSON));

        assertThat(judge.available()).isFalse();
        assertThatThrownBy(() -> judge.runPython("print(input())", List.of("4\n")))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_UNAVAILABLE"));
        server.verify();
    }

    @Test
    void refusesHostsThatAllowSubmissionNetworking() {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.1\"}", APPLICATION_JSON));
        server.expect(requestTo(HOST + "/config_info")).andRespond(withSuccess(
                SAFE_CONFIG.replace("\"allow_enable_network\":false", "\"allow_enable_network\":true"), APPLICATION_JSON));

        assertThat(judge.available()).isFalse();
        server.verify();
    }

    private void readyHost() {
        server.expect(requestTo(HOST + "/about")).andRespond(withSuccess("{\"version\":\"1.13.1\"}", APPLICATION_JSON));
        server.expect(requestTo(HOST + "/config_info")).andRespond(withSuccess(SAFE_CONFIG, APPLICATION_JSON));
    }

    private void submitCase() {
        server.expect(requestTo(HOST + "/submissions?base64_encoded=true&wait=false")).andExpect(method(POST))
                .andExpect(content().json("""
                        {"language_id":71,"source_code":"cHJpbnQoaW5wdXQoKSk=","stdin":"NAo=","number_of_runs":1,
                         "cpu_time_limit":2,"cpu_extra_time":0,"wall_time_limit":5,"memory_limit":128000,
                         "max_processes_and_or_threads":1,"max_file_size":16,"enable_network":false,
                         "enable_per_process_and_thread_time_limit":false,
                         "enable_per_process_and_thread_memory_limit":false,"redirect_stderr_to_stdout":false}
                        """, org.springframework.test.json.JsonCompareMode.STRICT))
                .andRespond(withSuccess("{\"token\":\"" + TOKEN + "\"}", APPLICATION_JSON));
    }

    private void result(String json) {
        server.expect(requestTo(HOST + "/submissions/" + TOKEN + "?base64_encoded=true&fields=status_id,stdout,stderr,compile_output"))
                .andExpect(method(GET)).andRespond(withSuccess(json, APPLICATION_JSON));
    }
}
