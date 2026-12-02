package com.campusbridge.assessment;

import com.campusbridge.assessment.AttemptGrade.Outcome;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EvidencePolicyTest {

    @Test
    void onlyAPassedPlatformAssessmentCreatesEvidence() {
        assertThat(EvidencePolicy.evidenceLevel(AssessmentType.PLATFORM, Outcome.PASSED, 2)).contains(2);
        assertThat(EvidencePolicy.evidenceLevel(AssessmentType.PLATFORM, Outcome.FAILED, 2)).isEmpty();
        assertThat(EvidencePolicy.evidenceLevel(AssessmentType.PLATFORM, Outcome.PENDING, 2)).isEmpty();
        assertThat(EvidencePolicy.evidenceLevel(AssessmentType.COMPANY, Outcome.PASSED, 2)).isEmpty();
    }

    @Test
    void newEvidenceNeverLowersTheVerifiedLevel() {
        assertThat(EvidencePolicy.nextVerifiedLevel(0, 1)).isEqualTo(1);
        assertThat(EvidencePolicy.nextVerifiedLevel(1, 3)).isEqualTo(3);
        assertThat(EvidencePolicy.nextVerifiedLevel(3, 1)).isEqualTo(3);
    }

    @Test
    void rejectsLevelsOutsideZeroToThree() {
        assertThatThrownBy(() -> EvidencePolicy.evidenceLevel(AssessmentType.PLATFORM, Outcome.PASSED, 0))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> EvidencePolicy.nextVerifiedLevel(4, 1)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> EvidencePolicy.nextVerifiedLevel(0, 4)).isInstanceOf(IllegalArgumentException.class);
    }
}
