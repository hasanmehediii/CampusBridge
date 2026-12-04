package com.campusbridge.judge;

import com.campusbridge.common.ApiException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;

/** Default adapter for installations without a verified isolated judge. */
@Component
@ConditionalOnProperty(name = "campusbridge.judge.enabled", havingValue = "false", matchIfMissing = true)
public class DisabledJudge implements JudgePort {

    @Override
    public boolean available() {
        return false;
    }

    @Override
    public List<Result> runPython(String source, List<String> inputs) {
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_DISABLED", "Code execution is turned off");
    }
}
