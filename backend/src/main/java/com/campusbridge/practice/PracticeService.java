package com.campusbridge.practice;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.judge.JudgePort;
import com.campusbridge.practice.PracticeRepository.AnswerRow;
import com.campusbridge.practice.PracticeRepository.QuestionRow;
import com.campusbridge.practice.dto.PracticeDtos.OptionResponse;
import com.campusbridge.practice.dto.PracticeDtos.PracticeAnswerResult;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionDetail;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionSummary;
import com.campusbridge.practice.dto.PracticeDtos.SampleCase;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Platform practice for students. Answers are checked immediately and returned with the explanation. Practice is
 * stateless: nothing is stored and it never creates verified skill evidence. Coding questions show the prompt and
 * sample cases; running code needs the {@link JudgePort}, which is disabled in this build.
 */
@Service
public class PracticeService {

    private static final int PREVIEW_LENGTH = 140;
    private static final Pattern MARKDOWN_MARKS = Pattern.compile("[`*_#>]+");

    private final PracticeRepository repository;
    private final JudgePort judge;

    public PracticeService(PracticeRepository repository, JudgePort judge) {
        this.repository = repository;
        this.judge = judge;
    }

    @Transactional(readOnly = true)
    public PageResponse<PracticeQuestionSummary> list(CurrentUser user, String skill, Integer page, Integer size) {
        requireStudent(user);
        String skillSlug = skill == null || skill.isBlank() ? null : skill.strip();
        int pageNumber = PageResponse.clampPage(page);
        int pageSize = PageResponse.clampSize(size);
        List<PracticeQuestionSummary> items = repository.find(skillSlug, pageSize, (long) pageNumber * pageSize)
                .stream()
                .map(q -> new PracticeQuestionSummary(q.id(), q.kind(), q.label(), q.difficulty(), q.points(),
                        q.skill(), preview(q.prompt())))
                .toList();
        return new PageResponse<>(items, pageNumber, pageSize, repository.count(skillSlug));
    }

    @Transactional(readOnly = true)
    public PracticeQuestionDetail get(CurrentUser user, UUID questionId) {
        requireStudent(user);
        QuestionRow q = repository.findById(questionId).orElseThrow(() -> ApiException.notFound("Question"));
        boolean mcq = "MCQ".equals(q.kind());
        List<OptionResponse> options = mcq ? repository.findOptions(q.id()) : List.of();
        List<SampleCase> samples = mcq ? List.of() : repository.findSampleCases(q.id());
        return new PracticeQuestionDetail(q.id(), q.kind(), q.label(), q.difficulty(), q.points(), q.skill(),
                q.prompt(), options, q.language(), samples, judge.available());
    }

    @Transactional(readOnly = true)
    public PracticeAnswerResult answer(CurrentUser user, UUID questionId, String optionKey) {
        requireStudent(user);
        AnswerRow answer = repository.findAnswer(questionId).orElseThrow(() -> ApiException.notFound("Question"));
        if (!"MCQ".equals(answer.kind())) {
            throw ApiException.badRequest("UNSUPPORTED_QUESTION_KIND",
                    "Coding questions are checked by the code judge, which is not available in this build");
        }
        if (!repository.optionExists(questionId, optionKey)) {
            throw ApiException.badRequest("UNKNOWN_OPTION", "Choose one of the listed options");
        }
        boolean correct = optionKey.equals(answer.correctOptionKey());
        return new PracticeAnswerResult(questionId, correct, answer.correctOptionKey(), answer.explanation());
    }

    /** First line of prose from the prompt, without Markdown marks, for the question list. */
    static String preview(String markdown) {
        boolean inCode = false;
        for (String line : markdown.split("\n")) {
            String trimmed = line.strip();
            if (trimmed.startsWith("```")) {
                inCode = !inCode;
                continue;
            }
            String text = MARKDOWN_MARKS.matcher(line).replaceAll("").strip();
            if (!inCode && !text.isEmpty() && !trimmed.startsWith("|")) {
                return text.length() <= PREVIEW_LENGTH ? text : text.substring(0, PREVIEW_LENGTH - 1).strip() + "…";
            }
        }
        return "";
    }

    private static void requireStudent(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Practice is for student accounts");
        }
    }
}
