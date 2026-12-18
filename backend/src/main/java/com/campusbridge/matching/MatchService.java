package com.campusbridge.matching;

import com.campusbridge.matching.MatchCalculator.Requirement;
import com.campusbridge.matching.MatchCalculator.StudentLevel;
import com.campusbridge.profile.StudentSkillService;
import com.campusbridge.profile.StudentSkillService.SkillLevels;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Computes job matches from a student's verified platform evidence (profile module). Company-private assessment
 * results never reach {@code student_skills}, so they are excluded by construction. Callers are responsible for
 * authorization: this service only calculates.
 */
@Service
public class MatchService {

    private final StudentSkillService studentSkills;

    public MatchService(StudentSkillService studentSkills) {
        this.studentSkills = studentSkills;
    }

    @Transactional(readOnly = true)
    public MatchResult match(UUID studentId, List<Requirement> requirements) {
        return MatchCalculator.calculate(requirements, levelsOf(studentId));
    }

    /** Match inputs for database-side job ranking. Only verified levels contribute to the score. */
    @Transactional(readOnly = true)
    public Map<UUID, Integer> verifiedLevels(UUID studentId) {
        Map<UUID, Integer> levels = new HashMap<>();
        studentSkills.skillLevels(studentId).forEach((skillId, level) -> levels.put(skillId, level.verifiedLevel()));
        return levels;
    }

    private Map<UUID, StudentLevel> levelsOf(UUID studentId) {
        Map<UUID, StudentLevel> levels = new HashMap<>();
        for (Map.Entry<UUID, SkillLevels> entry : studentSkills.skillLevels(studentId).entrySet()) {
            SkillLevels l = entry.getValue();
            levels.put(entry.getKey(), new StudentLevel(l.verifiedLevel(), l.declaredLevel(), l.evidenceAt()));
        }
        return levels;
    }
}
