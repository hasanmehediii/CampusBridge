-- V5: company tests. Owner: Sojib.
-- V3 kept assessment_invitations.application_id as a plain UUID because V4 (applications) did not exist yet on
-- every database. Both exist now, so the invitation is tied to the application it came from.
ALTER TABLE assessment_invitations
    ADD CONSTRAINT assessment_invitations_application_fk
        FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE RESTRICT;

-- The recruiter results page lists a test's invitations newest first.
CREATE INDEX assessment_invitations_assessment_idx ON assessment_invitations (assessment_id, created_at DESC);
