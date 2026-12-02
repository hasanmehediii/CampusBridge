package com.campusbridge.assessment;

import com.campusbridge.assessment.AttemptGrade.Outcome;
import com.campusbridge.assessment.AttemptGrade.Status;
import com.campusbridge.assessment.GradableAnswer.CaseResult;
import com.campusbridge.assessment.GradableAnswer.Coding;
import com.campusbridge.assessment.GradableAnswer.Mcq;
import com.campusbridge.judge.SubmissionState;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GradingServiceTest {

    private final GradingService grading = new GradingService();

    @Test
    void mcqEarnsFullPointsOnlyForTheCorrectOption() {
        UUID correct = UUID.randomUUID();
        AttemptGrade grade = grading.grade(List.of(
                new Mcq(UUID.randomUUID(), 2, correct, correct),
                new Mcq(UUID.randomUUID(), 3, correct, UUID.randomUUID()),
                new Mcq(UUID.randomUUID(), 5, correct, null)), 50);

        assertThat(grade.questions()).extracting(q -> q.earned())
                .containsExactly(new BigDecimal("2.00"), new BigDecimal("0.00"), new BigDecimal("0.00"));
        assertThat(grade.earned()).isEqualByComparingTo("2");
        assertThat(grade.possible()).isEqualTo(10);
        assertThat(grade.percent()).isEqualByComparingTo("20");
        assertThat(grade.outcome()).isEqualTo(Outcome.FAILED);
        assertThat(grade.graderVersion()).isEqualTo(GradingService.GRADER_VERSION);
    }

    @Test
    void codingScoresByPassedCaseWeight() {
        Coding coding = new Coding(UUID.randomUUID(), 10, SubmissionState.WRONG_ANSWER, List.of(
                new CaseResult(1, true),
                new CaseResult(2, false),
                new CaseResult(1, true)));

        AttemptGrade grade = grading.grade(List.of(coding), 50);

        assertThat(grade.earned()).isEqualByComparingTo("5");
        assertThat(grade.percent()).isEqualByComparingTo("50");
        assertThat(grade.outcome()).isEqualTo(Outcome.PASSED);
    }

    @Test
    void codingPartialScoreRoundsHalfUpToTwoDecimals() {
        Coding coding = new Coding(UUID.randomUUID(), 10, SubmissionState.WRONG_ANSWER, List.of(
                new CaseResult(1, true),
                new CaseResult(1, true),
                new CaseResult(1, false)));

        AttemptGrade grade = grading.grade(List.of(coding), 70);

        assertThat(grade.earned()).isEqualTo(new BigDecimal("6.67"));
        assertThat(grade.percent()).isEqualTo(new BigDecimal("66.70"));
        assertThat(grade.outcome()).isEqualTo(Outcome.FAILED);
    }

    @Test
    void compileErrorAndMissingSubmissionScoreZeroEvenWhenCasesClaimPassed() {
        List<CaseResult> cases = List.of(new CaseResult(1, true));
        AttemptGrade grade = grading.grade(List.of(
                new Coding(UUID.randomUUID(), 4, SubmissionState.COMPILE_ERROR, cases),
                new Coding(UUID.randomUUID(), 4, null, cases)), 0);

        assertThat(grade.earned()).isEqualByComparingTo("0");
        assertThat(grade.questions()).extracting(q -> q.status()).containsOnly(Status.GRADED);
        assertThat(grade.outcome()).isEqualTo(Outcome.PASSED);
    }

    @ParameterizedTest
    @EnumSource(value = SubmissionState.class, names = {"QUEUED", "RUNNING", "INFRA_ERROR"})
    void unfinishedOrInfrastructureFailureLeavesTheAttemptPending(SubmissionState state) {
        UUID correct = UUID.randomUUID();
        AttemptGrade grade = grading.grade(List.of(
                new Mcq(UUID.randomUUID(), 10, correct, correct),
                new Coding(UUID.randomUUID(), 10, state, List.of(new CaseResult(1, false)))), 40);

        assertThat(grade.questions().get(1).status()).isEqualTo(Status.PENDING);
        assertThat(grade.outcome()).isEqualTo(Outcome.PENDING);
        assertThat(grade.percent()).isEqualByComparingTo("50");
    }

    @Test
    void passesExactlyAtTheThreshold() {
        UUID correct = UUID.randomUUID();
        AttemptGrade grade = grading.grade(List.of(
                new Mcq(UUID.randomUUID(), 3, correct, correct),
                new Mcq(UUID.randomUUID(), 1, correct, null)), 75);

        assertThat(grade.percent()).isEqualByComparingTo("75");
        assertThat(grade.outcome()).isEqualTo(Outcome.PASSED);
    }

    @Test
    void sameInputGivesSameGrade() {
        UUID question = UUID.randomUUID();
        UUID correct = UUID.randomUUID();
        List<GradableAnswer> answers = List.of(
                new Mcq(question, 2, correct, correct),
                new Coding(UUID.randomUUID(), 6, SubmissionState.ACCEPTED, List.of(new CaseResult(3, true))));

        assertThat(grading.grade(answers, 60)).isEqualTo(grading.grade(answers, 60));
    }

    @Test
    void rejectsInvalidInput() {
        UUID id = UUID.randomUUID();
        UUID option = UUID.randomUUID();

        assertThatThrownBy(() -> grading.grade(List.of(), 50)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> grading.grade(List.of(new Mcq(id, 1, option, option)), 101))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> grading.grade(List.of(new Mcq(id, 1, option, option),
                new Mcq(id, 1, option, option)), 50)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Mcq(id, 0, option, option)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Coding(id, 1, SubmissionState.ACCEPTED, List.of()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new CaseResult(0, true)).isInstanceOf(IllegalArgumentException.class);
    }
}
