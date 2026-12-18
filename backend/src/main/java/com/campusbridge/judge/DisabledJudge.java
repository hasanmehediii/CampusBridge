package com.campusbridge.judge;

import com.campusbridge.common.ApiException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;

/** Default adapter for installations without a verified isolated judge. */
@Component
@ConditionalOnProperty(name = "campusbridge.judge.enabled", havingValue = "false", matchIfMissing = true)
public class DisabledJudge implements JudgePort {

    @Override
    public Set<Language> availableLanguages() {
        return Set.of();
    }

    @Override
    public List<Result> run(Language language, String source, List<String> inputs) {
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_DISABLED", "Code execution is turned off");
    }
}
