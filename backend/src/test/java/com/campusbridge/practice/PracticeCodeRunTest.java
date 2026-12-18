package com.campusbridge.practice;

import com.campusbridge.common.ApiException;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.judge.JudgePort;
import com.campusbridge.judge.JudgePort.Language;
import com.campusbridge.judge.SubmissionState;
import com.campusbridge.practice.PracticeRepository.CodingCase;
import com.campusbridge.practice.PracticeRepository.QuestionRow;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunMode;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunRequest;
import com.campusbridge.practice.dto.PracticeDtos.CustomCase;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class PracticeCodeRunTest {

    private final UUID questionId = UUID.randomUUID();
    private final CurrentUser student = new CurrentUser(UUID.randomUUID(), Role.STUDENT);
    private final PracticeRepository repository = mock(PracticeRepository.class);
    private final JudgePort judge = mock(JudgePort.class);
    private final PracticeService service = new PracticeService(repository, judge);
    private static final String SOURCE = "print(input())";

    @BeforeEach
    void pythonQuestion() {
        when(repository.findById(questionId)).thenReturn(Optional.of(new QuestionRow(
                questionId, "CODING", null, "EASY", 1, null, "Read a line", "python3")));
    }

    @Test
    void sampleRunComparesNormalizedOutput() {
        when(repository.findCodingCases(questionId, false)).thenReturn(List.of(new CodingCase("abc", "hello\n", false)));
        when(judge.run(Language.PYTHON3, SOURCE, List.of("abc"))).thenReturn(List.of(output("hello  \r\n\r\n")));

        var result = service.runCode(student, questionId, new CodeRunRequest(SOURCE, CodeRunMode.SAMPLES, null, null));
        assertThat(result.passed()).isNull();
        assertThat(result.cases()).singleElement().satisfies(test -> {
            assertThat(test.status()).isEqualTo(SubmissionState.ACCEPTED);
            assertThat(test.stdout()).isEqualTo("hello  \r\n\r\n");
        });
    }

    @Test
    void gradeUsesHiddenCasesAndOnlyReturnsPublicCaseDetails() {
        when(repository.findCodingCases(questionId, true)).thenReturn(List.of(
                new CodingCase("secret input", "secret expected", true), new CodingCase("public input", "public output", false)));
        when(judge.run(Language.JAVA, SOURCE, List.of("secret input", "public input")))
                .thenReturn(List.of(output("secret input"), output("public output")));

        var result = service.runCode(student, questionId, new CodeRunRequest(SOURCE, CodeRunMode.GRADE, null, "java"));
        assertThat(result.passed()).isFalse();
        assertThat(result.cases()).singleElement().satisfies(test -> {
            assertThat(test.input()).isEqualTo("public input");
            assertThat(test.expected()).isEqualTo("public output");
            assertThat(test.stdout()).isEqualTo("public output");
        });
    }

    @Test
    void customCasesCanSkipComparisonOrRequireEmptyOutput() {
        when(judge.run(Language.JAVASCRIPT, SOURCE, List.of("abc", "def"))).thenReturn(List.of(output("abc"), output("def")));
        var request = new CodeRunRequest(SOURCE, CodeRunMode.CUSTOM,
                List.of(new CustomCase("abc", null), new CustomCase("def", "")), "javascript");

        assertThat(service.runCode(student, questionId, request).cases()).extracting(test -> test.status())
                .containsExactly(SubmissionState.ACCEPTED, SubmissionState.WRONG_ANSWER);
    }

    @Test
    void infrastructureFailureCannotBecomeAFailedGrade() {
        when(repository.findCodingCases(questionId, true)).thenReturn(List.of(new CodingCase("abc", "abc", true)));
        when(judge.run(Language.PYTHON3, SOURCE, List.of("abc")))
                .thenReturn(List.of(new JudgePort.Result(SubmissionState.INFRA_ERROR, "", "", "")));

        assertThatThrownBy(() -> service.runCode(student, questionId, new CodeRunRequest(SOURCE, CodeRunMode.GRADE, null, null)))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.code()).isEqualTo("JUDGE_UNAVAILABLE"));
    }

    @Test
    void rejectsOversizedUnicodeInputBeforeCallingJudge() {
        var request = new CodeRunRequest(SOURCE, CodeRunMode.CUSTOM, List.of(new CustomCase("ক".repeat(2000), null)), null);
        assertThatThrownBy(() -> service.runCode(student, questionId, request)).isInstanceOfSatisfying(ApiException.class,
                error -> assertThat(error.code()).isEqualTo("CASE_TEXT_TOO_LARGE"));
        verifyNoInteractions(judge);
    }

    @Test
    void unsupportedLanguageCannotReachJudge() {
        var request = new CodeRunRequest(SOURCE, CodeRunMode.SAMPLES, null, "bash");
        assertThatThrownBy(() -> service.runCode(student, questionId, request)).isInstanceOfSatisfying(ApiException.class,
                error -> assertThat(error.code()).isEqualTo("UNSUPPORTED_LANGUAGE"));
        verifyNoInteractions(judge);
    }

    private static JudgePort.Result output(String value) {
        return new JudgePort.Result(SubmissionState.ACCEPTED, value, "", "");
    }
}
