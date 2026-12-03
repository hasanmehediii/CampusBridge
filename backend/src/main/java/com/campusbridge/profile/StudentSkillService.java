package com.campusbridge.profile;

import com.campusbridge.common.ApiException;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Role;
import com.campusbridge.profile.dto.SkillDtos.DeclaredSkill;
import com.campusbridge.profile.dto.SkillDtos.StudentSkillResponse;
import com.campusbridge.profile.dto.SkillDtos.UpdateDeclaredSkillsRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Student skills. The student edits only declared levels. Verified levels change only through
 * {@link #raiseVerifiedLevel}, called by the assessment module after valid platform evidence, and never go down.
 */
@Service
public class StudentSkillService {

    public static final int MAX_LEVEL = 3;

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public StudentSkillService(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<StudentSkillResponse> listOwn(CurrentUser user) {
        requireStudent(user);
        return list(user.id());
    }

    @Transactional
    public List<StudentSkillResponse> replaceDeclared(CurrentUser user, UpdateDeclaredSkillsRequest request) {
        requireStudent(user);
        Map<UUID, Integer> wanted = new HashMap<>();
        for (DeclaredSkill skill : request.skills()) {
            if (wanted.put(skill.skillId(), skill.level()) != null) {
                throw ApiException.badRequest("DUPLICATE_SKILL", "Each skill can be listed once");
            }
        }
        requireKnownSkills(wanted.keySet());

        Instant now = clock.instant();
        UUID studentId = user.id();
        jdbc.update("UPDATE student_skills SET declared_level = 0, updated_at = ? WHERE student_id = ?",
                Timestamp.from(now), studentId);
        for (Map.Entry<UUID, Integer> entry : wanted.entrySet()) {
            jdbc.update("""
                    INSERT INTO student_skills (student_id, skill_id, declared_level, verified_level, updated_at)
                    VALUES (?, ?, ?, 0, ?)
                    ON CONFLICT (student_id, skill_id)
                    DO UPDATE SET declared_level = EXCLUDED.declared_level, updated_at = EXCLUDED.updated_at
                    """, studentId, entry.getKey(), entry.getValue(), Timestamp.from(now));
        }
        jdbc.update("DELETE FROM student_skills WHERE student_id = ? AND declared_level = 0 AND verified_level = 0",
                studentId);
        return list(studentId);
    }

    /**
     * For the assessment module only, inside the transaction that stores the evidence. Raises the verified level
     * to {@code level} if it is higher; a lower level changes nothing. Atomic under concurrent submissions.
     *
     * @return the verified level after the call
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public int raiseVerifiedLevel(UUID studentId, UUID skillId, int level, Instant evidenceAt) {
        if (level < 1 || level > MAX_LEVEL) {
            throw new IllegalArgumentException("Verified level must be between 1 and " + MAX_LEVEL);
        }
        requireKnownSkills(Set.of(skillId));
        Timestamp at = Timestamp.from(evidenceAt);
        return jdbc.queryForObject("""
                INSERT INTO student_skills (student_id, skill_id, declared_level, verified_level, evidence_at, updated_at)
                VALUES (?, ?, 0, ?, ?, ?)
                ON CONFLICT (student_id, skill_id) DO UPDATE SET
                    verified_level = GREATEST(student_skills.verified_level, EXCLUDED.verified_level),
                    evidence_at = CASE WHEN EXCLUDED.verified_level > student_skills.verified_level
                                       THEN EXCLUDED.evidence_at ELSE student_skills.evidence_at END,
                    updated_at = EXCLUDED.updated_at
                RETURNING verified_level
                """, Integer.class, studentId, skillId, level, at, Timestamp.from(clock.instant()));
    }

    /** For matching: verified level per skill id. Skills without evidence are absent (level 0). */
    @Transactional(readOnly = true)
    public Map<UUID, Integer> verifiedLevels(UUID studentId) {
        Map<UUID, Integer> levels = new HashMap<>();
        jdbc.query("SELECT skill_id, verified_level FROM student_skills WHERE student_id = ? AND verified_level > 0",
                rs -> {
                    levels.put(rs.getObject("skill_id", UUID.class), rs.getInt("verified_level"));
                }, studentId);
        return levels;
    }

    /** Declared and verified levels of one skill. Only the verified level counts towards a job match. */
    public record SkillLevels(int declaredLevel, int verifiedLevel, Instant evidenceAt) {
    }

    /**
     * For matching: declared and verified levels per skill id, with the evidence time of the verified level.
     * Skills the student has no row for are absent (both levels 0).
     */
    @Transactional(readOnly = true)
    public Map<UUID, SkillLevels> skillLevels(UUID studentId) {
        Map<UUID, SkillLevels> levels = new HashMap<>();
        jdbc.query("SELECT skill_id, declared_level, verified_level, evidence_at FROM student_skills WHERE student_id = ?",
                rs -> {
                    Timestamp evidence = rs.getTimestamp("evidence_at");
                    levels.put(rs.getObject("skill_id", UUID.class), new SkillLevels(rs.getInt("declared_level"),
                            rs.getInt("verified_level"), evidence == null ? null : evidence.toInstant()));
                }, studentId);
        return levels;
    }

    private List<StudentSkillResponse> list(UUID studentId) {
        return jdbc.query("""
                SELECT s.id, s.slug, s.name, s.category, ss.declared_level, ss.verified_level, ss.evidence_at
                FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
                WHERE ss.student_id = ?
                ORDER BY s.category, s.name
                """, (rs, i) -> {
            Timestamp evidence = rs.getTimestamp("evidence_at");
            return new StudentSkillResponse(rs.getObject("id", UUID.class), rs.getString("slug"),
                    rs.getString("name"), rs.getString("category"), rs.getInt("declared_level"),
                    rs.getInt("verified_level"), evidence == null ? null : evidence.toInstant());
        }, studentId);
    }

    private void requireKnownSkills(Set<UUID> ids) {
        if (ids.isEmpty()) {
            return;
        }
        Set<UUID> found = new HashSet<>(jdbc.queryForList("SELECT id FROM skills WHERE id = ANY (?)", UUID.class,
                (Object) ids.toArray(new UUID[0])));
        if (!found.containsAll(ids)) {
            throw ApiException.badRequest("UNKNOWN_SKILL", "One or more skills do not exist");
        }
    }

    private static void requireStudent(CurrentUser user) {
        if (!user.is(Role.STUDENT)) {
            throw ApiException.forbidden("Only students have skills");
        }
    }
}
