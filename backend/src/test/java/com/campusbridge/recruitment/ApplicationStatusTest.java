package com.campusbridge.recruitment;

import org.junit.jupiter.api.Test;

import static com.campusbridge.recruitment.ApplicationStatus.APPLIED;
import static com.campusbridge.recruitment.ApplicationStatus.ASSESSED;
import static com.campusbridge.recruitment.ApplicationStatus.INVITED;
import static com.campusbridge.recruitment.ApplicationStatus.OFFERED;
import static com.campusbridge.recruitment.ApplicationStatus.REJECTED;
import static com.campusbridge.recruitment.ApplicationStatus.SHORTLISTED;
import static com.campusbridge.recruitment.ApplicationStatus.WITHDRAWN;
import static org.assertj.core.api.Assertions.assertThat;

class ApplicationStatusTest {

    @Test
    void followsTheDesignedPipeline() {
        assertThat(APPLIED.canMoveTo(INVITED)).isTrue();
        assertThat(INVITED.canMoveTo(ASSESSED)).isTrue();
        assertThat(ASSESSED.canMoveTo(SHORTLISTED)).isTrue();
        assertThat(SHORTLISTED.canMoveTo(OFFERED)).isTrue();
    }

    @Test
    void allowsDirectShortlistAndRejection() {
        assertThat(APPLIED.canMoveTo(SHORTLISTED)).isTrue();
        assertThat(APPLIED.canMoveTo(REJECTED)).isTrue();
        assertThat(INVITED.canMoveTo(REJECTED)).isTrue();
        assertThat(SHORTLISTED.canMoveTo(INVITED)).isTrue();
    }

    @Test
    void withdrawalIsAllowedFromEveryNonterminalStatus() {
        for (ApplicationStatus s : ApplicationStatus.values()) {
            assertThat(s.canMoveTo(WITHDRAWN)).as(s.name()).isEqualTo(!s.isTerminal());
        }
    }

    @Test
    void terminalStatusesNeverChange() {
        for (ApplicationStatus terminal : new ApplicationStatus[]{OFFERED, REJECTED, WITHDRAWN}) {
            for (ApplicationStatus target : ApplicationStatus.values()) {
                assertThat(terminal.canMoveTo(target)).as(terminal + "->" + target).isFalse();
            }
        }
    }

    @Test
    void rejectsSkipsAndReversals() {
        assertThat(APPLIED.canMoveTo(OFFERED)).isFalse();
        assertThat(APPLIED.canMoveTo(ASSESSED)).isFalse();
        assertThat(ASSESSED.canMoveTo(INVITED)).isFalse();
        assertThat(SHORTLISTED.canMoveTo(APPLIED)).isFalse();
        assertThat(INVITED.canMoveTo(INVITED)).isFalse();
    }

    @Test
    void recruitersDecideOnlyShortlistOfferAndReject() {
        assertThat(ApplicationStatus.RECRUITER_DECISIONS).containsExactlyInAnyOrder(SHORTLISTED, OFFERED, REJECTED);
    }
}
