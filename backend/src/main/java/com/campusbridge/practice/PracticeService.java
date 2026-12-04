package com.campusbridge.practice;

import com.campusbridge.common.ApiException;
import com.campusbridge.common.PageResponse;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.judge.JudgePort;
import com.campusbridge.judge.JudgePort.Language;
import com.campusbridge.judge.OutputNormalizer;
import com.campusbridge.judge.SubmissionState;
import com.campusbridge.practice.PracticeRepository.AnswerRow;
import com.campusbridge.practice.PracticeRepository.CodingCase;
import com.campusbridge.practice.PracticeRepository.QuestionRow;
import com.campusbridge.practice.dto.PracticeDtos.CodeCaseResult;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunMode;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunRequest;
import com.campusbridge.practice.dto.PracticeDtos.CodeRunResult;
import com.campusbridge.practice.dto.PracticeDtos.OptionResponse;
import com.campusbridge.practice.dto.PracticeDtos.PracticeAnswerResult;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionDetail;
import com.campusbridge.practice.dto.PracticeDtos.PracticeQuestionSummary;
import com.campusbridge.practice.dto.PracticeDtos.SampleCase;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import static com.campusbridge.practice.dto.PracticeDtos.MAX_CASES;
import static com.campusbridge.practice.dto.PracticeDtos.MAX_CASE_TEXT_BYTES;
import static com.campusbridge.practice.dto.PracticeDtos.MAX_SOURCE_BYTES;

/**
 * Platform practice for students. Answers are checked immediately and returned with the explanation. Practice is
 * stateless in CampusBridge and never creates verified skill evidence.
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

    public PracticeQuestionDetail get(CurrentUser user, UUID questionId) {
        requireStudent(user);
        QuestionRow q = repository.findById(questionId).orElseThrow(() -> ApiException.notFound("Question"));
        boolean mcq = "MCQ".equals(q.kind());
        List<OptionResponse> options = mcq ? repository.findOptions(q.id()) : List.of();
        List<SampleCase> samples = mcq ? List.of() : repository.findSampleCases(q.id());
        var defaultLanguage = Language.fromSlug(q.language());
        Set<Language> available = mcq || defaultLanguage.isEmpty() ? Set.of() : judge.availableLanguages();
        List<String> availableLanguages = Arrays.stream(Language.values()).filter(available::contains)
                .map(Language::slug).toList();
        return new PracticeQuestionDetail(q.id(), q.kind(), q.label(), q.difficulty(), q.points(), q.skill(),
                q.prompt(), options, q.language(), samples, defaultLanguage.filter(available::contains).isPresent(),
                availableLanguages);
    }

    @Transactional(readOnly = true)
    public PracticeAnswerResult answer(CurrentUser user, UUID questionId, String optionKey) {
        requireStudent(user);
        AnswerRow answer = repository.findAnswer(questionId).orElseThrow(() -> ApiException.notFound("Question"));
        if (!"MCQ".equals(answer.kind())) {
            throw ApiException.badRequest("UNSUPPORTED_QUESTION_KIND",
                    "Use the coding workspace to check a coding question");
        }
        if (!repository.optionExists(questionId, optionKey)) {
            throw ApiException.badRequest("UNKNOWN_OPTION", "Choose one of the listed options");
        }
        boolean correct = optionKey.equals(answer.correctOptionKey());
        return new PracticeAnswerResult(questionId, correct, answer.correctOptionKey(), answer.explanation());
    }

    public CodeRunResult runCode(CurrentUser user, UUID questionId, CodeRunRequest request) {
        requireStudent(user);
        QuestionRow question = repository.findById(questionId).orElseThrow(() -> ApiException.notFound("Question"));
        var defaultLanguage = Language.fromSlug(question.language());
        if (!"CODING".equals(question.kind()) || defaultLanguage.isEmpty()) {
            throw ApiException.badRequest("UNSUPPORTED_QUESTION_KIND", "Code execution is available for coding practice questions");
        }
        Language language = request.language() == null ? defaultLanguage.get() : Language.fromSlug(request.language())
                .orElseThrow(() -> ApiException.badRequest("UNSUPPORTED_LANGUAGE", "Choose Python 3, Java or JavaScript"));
        if (exceedsBytes(request.source(), MAX_SOURCE_BYTES)) {
            throw ApiException.badRequest("SOURCE_TOO_LARGE", "Use at most 32 KiB of source code");
        }
        boolean grade = request.mode() == CodeRunMode.GRADE;
        List<CodingCase> cases = casesFor(questionId, request, grade);
        List<JudgePort.Result> executions = judge.run(language, request.source(), cases.stream().map(CodingCase::input).toList());
        if (cases.size() != executions.size() || executions.stream().anyMatch(result -> !result.state().isVerdict())) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "JUDGE_UNAVAILABLE", "The code judge did not finish the run");
        }
        boolean passed = true;
        List<CodeCaseResult> visible = new ArrayList<>();
        for (int i = 0; i < cases.size(); i++) {
            CodingCase test = cases.get(i);
            JudgePort.Result execution = executions.get(i);
            SubmissionState status = execution.state();
            if (status == SubmissionState.ACCEPTED && test.expected() != null
                    && !OutputNormalizer.matches(test.expected(), execution.stdout())) {
                status = SubmissionState.WRONG_ANSWER;
            }
            passed &= status == SubmissionState.ACCEPTED;
            if (!test.hidden()) {
                visible.add(new CodeCaseResult(test.input(), test.expected(), status, execution.stdout(),
                        execution.stderr(), execution.compileOutput()));
            }
        }
        return new CodeRunResult(request.mode(), grade ? passed : null, visible);
    }

    private List<CodingCase> casesFor(UUID questionId, CodeRunRequest request, boolean includeHidden) {
        if (request.mode() == CodeRunMode.CUSTOM) {
            if (request.cases() == null || request.cases().isEmpty()) {
                throw ApiException.badRequest("CUSTOM_CASES_REQUIRED", "Add at least one custom test case");
            }
            if (request.cases().stream().anyMatch(test -> exceedsBytes(test.input(), MAX_CASE_TEXT_BYTES)
                    || exceedsBytes(test.expected(), MAX_CASE_TEXT_BYTES))) {
                throw ApiException.badRequest("CASE_TEXT_TOO_LARGE", "Use at most 4 KiB for each input or expected output");
            }
            return request.cases().stream().map(test -> new CodingCase(test.input(), test.expected(), false)).toList();
        }
        if (request.cases() != null && !request.cases().isEmpty()) {
            throw ApiException.badRequest("UNEXPECTED_CUSTOM_CASES", "Custom test cases require custom run mode");
        }
        List<CodingCase> stored = repository.findCodingCases(questionId, includeHidden);
        if (stored.isEmpty() || stored.size() > MAX_CASES) {
            throw ApiException.conflict("INVALID_OFFICIAL_CASES", "This question needs between 1 and 10 official test cases");
        }
        return stored;
    }

    private static boolean exceedsBytes(String text, int limit) {
        return text != null && text.getBytes(StandardCharsets.UTF_8).length > limit;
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
