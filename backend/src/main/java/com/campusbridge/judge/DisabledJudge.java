package com.campusbridge.judge;

import org.springframework.stereotype.Component;

/**
 * The judge adapter in every build today. No isolated judge has been verified safe, so code never runs: coding
 * questions keep a non-executing editor, and tests with coding questions cannot be started.
 */
@Component
public class DisabledJudge implements JudgePort {

    static final String REASON = "The code judge is turned off in this build, so code cannot be run or graded";

    @Override
    public boolean available() {
        return false;
    }

    @Override
    public String unavailableReason() {
        return REASON;
    }
}
