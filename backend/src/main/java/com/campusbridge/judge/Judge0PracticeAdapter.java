package com.campusbridge.judge;

import com.campusbridge.common.ApiException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Semaphore;
import java.util.regex.Pattern;

/** Sends practice runs to a separately operated, isolated Judge0 CE host. */
@Component
@ConditionalOnProperty(name = "campusbridge.judge.enabled", havingValue = "true")
public class Judge0PracticeAdapter implements JudgePort {

    private static final Map<Language, ExecutionProfile> PROFILES = Map.of(
            Language.PYTHON3, new ExecutionProfile(71, "Python (3.", 128000, 1),
            Language.JAVA, new ExecutionProfile(62, "Java (", 256000, 64),
            Language.JAVASCRIPT, new ExecutionProfile(63, "JavaScript (", 256000, 16));
    private static final int OUTPUT_BYTES = 16 * 1024;
    private static final int RESPONSE_BYTES = 96 * 1024;
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(2);
    private static final Duration RUN_TIMEOUT = Duration.ofSeconds(48);
    private static final Duration CASE_TIMEOUT = Duration.ofSeconds(9);
    private static final Duration READINESS_TTL = Duration.ofSeconds(15);
    private static final Pattern VERSION = Pattern.compile("([1-9][0-9]{0,3})\\.([0-9]{1,4})\\.([0-9]{1,4})");

    private final RestClient client;
    private final ObjectMapper mapper;
    private final Semaphore slots = new Semaphore(2);
    private Set<Language> ready = Set.of();
    private long checkedAt;
    private boolean checked;

    @Autowired
    public Judge0PracticeAdapter(RestClient.Builder builder, ObjectMapper mapper,
                                 @Value("${campusbridge.judge.base-url}") String baseUrl,
                                 @Value("${campusbridge.judge.api-token}") String token) {
        this(createClient(builder, baseUrl, token), mapper);
    }

    Judge0PracticeAdapter(RestClient client, ObjectMapper mapper) {
        this.client = client;
        this.mapper = mapper;
    }

    private static RestClient createClient(RestClient.Builder builder, String baseUrl, String token) {
        if (token.isBlank() || !isHttpsEndpoint(baseUrl)) {
            return null;
        }
        HttpClient http = HttpClient.newBuilder().connectTimeout(REQUEST_TIMEOUT)
                .followRedirects(HttpClient.Redirect.NEVER).build();
        JdkClientHttpRequestFactory requests = new JdkClientHttpRequestFactory(http);
        requests.setReadTimeout(REQUEST_TIMEOUT);
        return builder.baseUrl(baseUrl).requestFactory(requests).defaultHeader("X-Auth-Token", token).build();
    }

    private static boolean isHttpsEndpoint(String baseUrl) {
        try {
            URI uri = URI.create(baseUrl);
            return "https".equals(uri.getScheme()) && uri.getHost() != null && uri.getRawUserInfo() == null
                    && uri.getRawQuery() == null && uri.getRawFragment() == null;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    @Override
    public synchronized Set<Language> availableLanguages() {
        if (!checked || System.nanoTime() - checkedAt >= READINESS_TTL.toNanos()) {
            ready = checkHost();
            checkedAt = System.nanoTime();
            checked = true;
        }
        return ready;
    }

    @Override
    public List<Result> run(Language language, String source, List<String> inputs) {
        if (!slots.tryAcquire()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "JUDGE_BUSY", "The code judge is busy. Try again shortly");
        }
        try {
            Set<Language> languages = availableLanguages();
            if (languages.isEmpty()) {
                throw unavailable();
            }
            if (!languages.contains(language)) {
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_LANGUAGE_UNAVAILABLE",
                        "The code judge does not offer the selected language");
            }
            ExecutionProfile profile = PROFILES.get(language);
            long deadline = System.nanoTime() + RUN_TIMEOUT.toNanos();
            String encodedSource = encode(source);
            List<Result> results = new ArrayList<>(inputs.size());
            for (String input : inputs) {
                results.add(runCase(profile, encodedSource, input, deadline));
            }
            return results;
        } catch (RestClientException | IllegalArgumentException e) {
            throw unavailable();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        } finally {
            slots.release();
        }
    }

    private Set<Language> checkHost() {
        if (client == null) {
            return Set.of();
        }
        try {
            String version = json(client.get().uri("/about")).path("version").asText();
            if (!patchedVersion(version)) {
                return Set.of();
            }
            JsonNode config = json(client.get().uri("/config_info"));
            boolean safe = List.of("maintenance_mode", "allow_enable_network", "enable_network", "enable_callbacks",
                            "enable_additional_files", "enable_compiler_options", "enable_command_line_arguments")
                    .stream().allMatch(key -> config.path(key).isBoolean() && !config.path(key).booleanValue());
            if (!safe) {
                return Set.of();
            }

            JsonNode catalog = json(client.get().uri("/languages"));
            if (!catalog.isArray()) {
                return Set.of();
            }
            int maxMemory = config.path("max_memory_limit").asInt();
            int maxProcesses = config.path("max_max_processes_and_or_threads").asInt();
            Set<Language> languages = EnumSet.noneOf(Language.class);
            for (JsonNode entry : catalog) {
                PROFILES.forEach((language, profile) -> {
                    if (entry.path("id").asInt() == profile.id() && entry.path("name").asText().startsWith(profile.namePrefix())
                            && maxMemory >= profile.memoryKb() && maxProcesses >= profile.processes()) {
                        languages.add(language);
                    }
                });
            }
            return Set.copyOf(languages);
        } catch (RestClientException | ApiException e) {
            return Set.of();
        }
    }

    private Result runCase(ExecutionProfile profile, String source, String input, long runDeadline) throws InterruptedException {
        long caseDeadline = System.nanoTime() + CASE_TIMEOUT.toNanos();
        checkDeadline(runDeadline, caseDeadline);
        JsonNode submission = json(client.post().uri("/submissions?base64_encoded=true&wait=false")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.ofEntries(
                        Map.entry("language_id", profile.id()), Map.entry("source_code", source),
                        Map.entry("stdin", encode(input)), Map.entry("number_of_runs", 1),
                        Map.entry("cpu_time_limit", 2), Map.entry("cpu_extra_time", 0),
                        Map.entry("wall_time_limit", 5), Map.entry("memory_limit", profile.memoryKb()),
                        Map.entry("max_processes_and_or_threads", profile.processes()), Map.entry("max_file_size", 16),
                        Map.entry("enable_per_process_and_thread_time_limit", false),
                        Map.entry("enable_per_process_and_thread_memory_limit", false),
                        Map.entry("redirect_stderr_to_stdout", false), Map.entry("enable_network", false))));
        UUID token = UUID.fromString(submission.path("token").asText());
        while (true) {
            checkDeadline(runDeadline, caseDeadline);
            JsonNode result = json(client.get().uri("/submissions/{token}?base64_encoded=true"
                    + "&fields=status_id,stdout,stderr,compile_output", token));
            int status = result.path("status_id").asInt();
            if (status != 1 && status != 2) {
                return new Result(state(status), decode(result.path("stdout")), decode(result.path("stderr")),
                        decode(result.path("compile_output")));
            }
            Thread.sleep(250);
        }
    }

    private JsonNode json(RestClient.RequestHeadersSpec<?> request) {
        return request.accept(MediaType.APPLICATION_JSON).exchange((sent, response) -> {
            if (!response.getStatusCode().is2xxSuccessful()) {
                throw unavailable();
            }
            byte[] body = response.getBody().readNBytes(RESPONSE_BYTES + 1);
            if (body.length > RESPONSE_BYTES) {
                throw unavailable();
            }
            JsonNode json = mapper.readTree(body);
            if (json == null || !json.isContainerNode()) {
                throw unavailable();
            }
            return json;
        });
    }

    private record ExecutionProfile(int id, String namePrefix, int memoryKb, int processes) {
    }

    private static boolean patchedVersion(String version) {
        var match = VERSION.matcher(version);
        if (!match.matches()) {
            return false;
        }
        int major = Integer.parseInt(match.group(1));
        int minor = Integer.parseInt(match.group(2));
        return major > 1 || minor > 13 || minor == 13 && Integer.parseInt(match.group(3)) >= 1;
    }

    private static void checkDeadline(long runDeadline, long caseDeadline) {
        long now = System.nanoTime();
        if (runDeadline - now <= 0 || caseDeadline - now <= 0) {
            throw unavailable();
        }
    }

    private static SubmissionState state(int status) {
        return switch (status) {
            case 3 -> SubmissionState.ACCEPTED;
            case 4 -> SubmissionState.WRONG_ANSWER;
            case 5 -> SubmissionState.TIME_LIMIT;
            case 6 -> SubmissionState.COMPILE_ERROR;
            case 7, 8, 9, 10, 11, 12 -> SubmissionState.RUNTIME_ERROR;
            default -> throw unavailable();
        };
    }

    private static String encode(String text) {
        return Base64.getEncoder().encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String decode(JsonNode field) {
        if (field.isNull() || field.isMissingNode()) {
            return "";
        }
        if (!field.isTextual()) {
            throw unavailable();
        }
        // Judge0 wraps Base64 lines. Whitespace is the only non-Base64 content allowed here.
        byte[] bytes = Base64.getDecoder().decode(field.textValue().replace("\n", "").replace("\r", ""));
        if (bytes.length > OUTPUT_BYTES) {
            throw unavailable();
        }
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static ApiException unavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_UNAVAILABLE",
                "The isolated code judge is unavailable. Try again shortly");
    }
}
