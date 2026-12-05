package com.campusbridge.admin;

import com.campusbridge.identity.AuthService;
import com.campusbridge.identity.CurrentUser;
import com.campusbridge.identity.Emails;
import com.campusbridge.identity.Role;
import com.campusbridge.identity.UserAccount;
import com.campusbridge.identity.UserAccountRepository;
import com.campusbridge.identity.dto.AuthDtos;
import com.campusbridge.identity.dto.AuthDtos.RecruiterRegistrationRequest;
import com.campusbridge.identity.dto.AuthDtos.StudentRegistrationRequest;
import com.campusbridge.organization.OrganizationService;
import com.campusbridge.organization.OrganizationStatus;
import com.campusbridge.profile.CvService;
import com.campusbridge.profile.ProfileService;
import com.campusbridge.profile.dto.ProfileDtos.UpdateStudentProfileRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Local demo accounts: fictional students, recruiters and organizations, all marked "(Demo)" and using the
 * {@code demo.campusbridge.local} domain. Runs only with {@code DEMO_SEED_ENABLED=true} and a {@code DEMO_PASSWORD}
 * of at least 10 characters. Existing emails are skipped. Cloud use requires the one-off seed profile.
 * Organizations are approved by the bootstrap admin, so set the admin variables too.
 */
@Component
@Profile("!cloud | cloud-seed")
@Order(Ordered.LOWEST_PRECEDENCE)
@ConditionalOnProperty(name = "campusbridge.demo.seed-enabled", havingValue = "true")
public class DemoSeedRunner implements ApplicationRunner {

    public static final String DOMAIN = "demo.campusbridge.local";

    private static final Logger log = LoggerFactory.getLogger(DemoSeedRunner.class);

    record DemoStudent(String local, String name, String university, String department, int semester,
                       int graduationYear, String bio) {
    }

    record DemoOrganization(String local, String recruiterName, String orgName, String website, String description,
                            OrganizationStatus status) {
    }

    static final List<DemoStudent> STUDENTS = List.of(
            new DemoStudent("nadia", "Nadia Rahman (Demo)", "Demo University of Technology", "CSE", 7, 2027,
                    "Fictional demo student interested in backend development."),
            new DemoStudent("tanvir", "Tanvir Ahmed (Demo)", "Demo Institute of Science", "CSE", 5, 2028,
                    "Fictional demo student learning data structures and SQL."),
            new DemoStudent("farhana", "Farhana Akter (Demo)", "Demo University of Technology", "Software Engineering",
                    8, 2026, "Fictional demo student preparing for networking and OS roles."));

    static final List<DemoOrganization> ORGANIZATIONS = List.of(
            new DemoOrganization("hr.lumen", "Rafiq Hasan (Demo)", "Lumen Softworks (Demo)", "https://example.com",
                    "Fictional software company in Dhaka used for the CampusBridge demo.", OrganizationStatus.APPROVED),
            new DemoOrganization("hr.padma", "Sadia Islam (Demo)", "Padma Data Labs (Demo)", "https://example.org",
                    "Fictional data and analytics company in Chattogram.", OrganizationStatus.APPROVED),
            new DemoOrganization("hr.meghna", "Imran Kabir (Demo)", "Meghna Cloud Services (Demo)",
                    "https://example.net", "Fictional cloud and networking company in Sylhet.",
                    OrganizationStatus.APPROVED),
            new DemoOrganization("hr.pending", "Nusrat Jahan (Demo)", "Karnaphuli Startups (Demo)", null,
                    "Fictional organization left pending to demonstrate admin approval.", OrganizationStatus.PENDING));

    private final AuthService auth;
    private final ProfileService profiles;
    private final CvService cvs;
    private final OrganizationService organizations;
    private final UserAccountRepository users;
    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final String password;

    public DemoSeedRunner(AuthService auth, ProfileService profiles, CvService cvs, OrganizationService organizations,
                          UserAccountRepository users, JdbcTemplate jdbc, TransactionTemplate tx,
                          @Value("${campusbridge.demo.password:}") String password) {
        this.auth = auth;
        this.profiles = profiles;
        this.cvs = cvs;
        this.organizations = organizations;
        this.users = users;
        this.jdbc = jdbc;
        this.tx = tx;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (password.length() < AuthDtos.PASSWORD_MIN) {
            log.warn("Demo seed skipped: set DEMO_PASSWORD with at least {} characters", AuthDtos.PASSWORD_MIN);
            return;
        }
        UUID adminId = jdbc.query("SELECT id FROM users WHERE role = 'ADMIN' ORDER BY created_at LIMIT 1",
                rs -> rs.next() ? rs.getObject(1, UUID.class) : null);
        int created = 0;
        for (DemoStudent student : STUDENTS) {
            created += tx.execute(status -> seedStudent(student)) ? 1 : 0;
        }
        for (DemoOrganization org : ORGANIZATIONS) {
            created += tx.execute(status -> seedOrganization(org, adminId)) ? 1 : 0;
        }
        log.info("Demo seed finished: {} new demo accounts (domain {})", created, DOMAIN);
        if (adminId == null) {
            log.warn("Demo organizations stay PENDING because no admin account exists");
        }
    }

    static String email(String local) {
        return local + "@" + DOMAIN;
    }

    private boolean seedStudent(DemoStudent s) {
        if (users.existsByEmail(Emails.normalize(email(s.local())))) {
            return false;
        }
        UserAccount account = auth.registerStudent(new StudentRegistrationRequest(email(s.local()), password, s.name()));
        profiles.updateOwn(new CurrentUser(account.getId(), Role.STUDENT), new UpdateStudentProfileRequest(
                s.name(), s.university(), "BSc", s.department(), s.semester(), s.graduationYear(), new BigDecimal("3.50"),
                null, null, s.bio()));
        cvs.storeSynthetic(account.getId(), s.local() + "-demo-cv.pdf", SyntheticCvPdf.render(List.of(
                s.name(), "SYNTHETIC DEMO CV - fictional person, not a real applicant", "",
                "Education: BSc in " + s.department() + ", " + s.university(),
                "Expected graduation: " + s.graduationYear(), "", s.bio(), "",
                "Generated by the CampusBridge demo seed.")));
        return true;
    }

    private boolean seedOrganization(DemoOrganization o, UUID adminId) {
        if (users.existsByEmail(Emails.normalize(email(o.local())))) {
            return false;
        }
        UserAccount account = auth.registerRecruiter(new RecruiterRegistrationRequest(email(o.local()), password,
                o.recruiterName(), o.orgName(), o.website(), o.description()));
        if (o.status() != OrganizationStatus.PENDING && adminId != null) {
            UUID orgId = organizations.membershipsOf(account.getId()).getFirst().organizationId();
            organizations.changeStatus(orgId, o.status(), new CurrentUser(adminId, Role.ADMIN));
        }
        return true;
    }
}
