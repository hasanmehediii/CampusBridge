package com.campusbridge.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "student_profiles")
public class StudentProfile {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(length = 160)
    private String university;

    @Column(length = 120)
    private String degree;

    @Column(length = 120)
    private String department;

    private Integer semester;

    @Column(name = "graduation_year")
    private Integer graduationYear;

    @Column(precision = 3, scale = 2)
    private BigDecimal cgpa;

    @Column(name = "github_url", length = 300)
    private String githubUrl;

    @Column(name = "portfolio_url", length = 300)
    private String portfolioUrl;

    @Column(length = 2000)
    private String bio;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(nullable = false)
    private long version;

    protected StudentProfile() {
    }

    public StudentProfile(UUID userId, Instant now) {
        this.userId = userId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    void update(String university, String degree, String department, Integer semester, Integer graduationYear,
                BigDecimal cgpa, String githubUrl, String portfolioUrl, String bio, Instant now) {
        this.university = university;
        this.degree = degree;
        this.department = department;
        this.semester = semester;
        this.graduationYear = graduationYear;
        this.cgpa = cgpa;
        this.githubUrl = githubUrl;
        this.portfolioUrl = portfolioUrl;
        this.bio = bio;
        this.updatedAt = now;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getUniversity() {
        return university;
    }

    public String getDegree() {
        return degree;
    }

    public String getDepartment() {
        return department;
    }

    public Integer getSemester() {
        return semester;
    }

    public Integer getGraduationYear() {
        return graduationYear;
    }

    public BigDecimal getCgpa() {
        return cgpa;
    }

    public String getGithubUrl() {
        return githubUrl;
    }

    public String getPortfolioUrl() {
        return portfolioUrl;
    }

    public String getBio() {
        return bio;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
