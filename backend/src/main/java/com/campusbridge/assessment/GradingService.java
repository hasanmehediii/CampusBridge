package com.campusbridge.assessment;

import com.campusbridge.assessment.AttemptGrade.Outcome;
import com.campusbridge.assessment.AttemptGrade.QuestionGrade;
import com.campusbridge.assessment.AttemptGrade.Status;
import com.campusbridge.judge.SubmissionState;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Deterministic grading rules from docs/ARCHITECTURE.md section 6.
 *
 * <ul>
 *   <li>MCQ: full points when the selected option matches the key, otherwise zero.</li>
 *   <li>Coding: points × passed case weight ÷ total case weight. Compile errors and missing
 *       submissions score zero. Queued, running and infrastructure-error submissions stay
 *       ungraded, so an infrastructure failure never counts as a wrong answer.</li>
 *   <li>Percent: 100 × earned ÷ possible. Pass when percent ≥ the pass threshold.</li>
 * </ul>
 * Scores use two decimal places with half-up rounding.
 */
@Service
public class GradingService {

    public static final String GRADER_VERSION = "grading-v1";

    private static final int SCALE = 2;
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    public AttemptGrade grade(List<GradableAnswer> answers, int passPercent) {
        if (passPercent < 0 || passPercent > 100) {
            throw new IllegalArgumentException("Pass percent must be between 0 and 100");
        }
        if (answers.isEmpty()) {
            throw new IllegalArgumentException("An attempt needs at least one question");
        }

        Set<UUID> seen = new HashSet<>();
        List<QuestionGrade> grades = new ArrayList<>(answers.size());
        BigDecimal earned = BigDecimal.ZERO.setScale(SCALE);
        int possible = 0;
        boolean pending = false;

        for (GradableAnswer answer : answers) {
            if (!seen.add(answer.questionId())) {
                throw new IllegalArgumentException("Question appears twice: " + answer.questionId());
            }
            QuestionGrade grade = gradeQuestion(answer);
            grades.add(grade);
            earned = earned.add(grade.earned());
            possible += grade.possible();
            pending |= grade.status() == Status.PENDING;
        }

        BigDecimal percent = earned.multiply(HUNDRED)
                .divide(BigDecimal.valueOf(possible), SCALE, RoundingMode.HALF_UP);
        Outcome outcome = pending
                ? Outcome.PENDING
                : percent.compareTo(BigDecimal.valueOf(passPercent)) >= 0 ? Outcome.PASSED : Outcome.FAILED;

        return new AttemptGrade(grades, earned, possible, percent, outcome, GRADER_VERSION);
    }

    private QuestionGrade gradeQuestion(GradableAnswer answer) {
        return switch (answer) {
            case GradableAnswer.Mcq mcq -> graded(mcq, mcq.correctOptionKey().equals(mcq.selectedOptionKey())
                    ? BigDecimal.valueOf(mcq.points())
                    : BigDecimal.ZERO);
            case GradableAnswer.Coding coding -> gradeCoding(coding);
        };
    }

    private QuestionGrade gradeCoding(GradableAnswer.Coding coding) {
        SubmissionState state = coding.state();
        if (state == null || state == SubmissionState.COMPILE_ERROR) {
            return graded(coding, BigDecimal.ZERO);
        }
        if (!state.isVerdict()) {
            return new QuestionGrade(coding.questionId(), BigDecimal.ZERO.setScale(SCALE), coding.points(),
                    Status.PENDING);
        }
        BigDecimal earned = BigDecimal.valueOf((long) coding.points() * coding.passedWeight())
                .divide(BigDecimal.valueOf(coding.totalWeight()), SCALE, RoundingMode.HALF_UP);
        return graded(coding, earned);
    }

    private static QuestionGrade graded(GradableAnswer answer, BigDecimal earned) {
        return new QuestionGrade(answer.questionId(), earned.setScale(SCALE, RoundingMode.HALF_UP),
                answer.points(), Status.GRADED);
    }
}
