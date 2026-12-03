package com.campusbridge.identity;

public enum Role {
    STUDENT,
    RECRUITER,
    ADMIN;

    /** Spring Security authority name, for example ROLE_STUDENT. */
    public String authority() {
        return "ROLE_" + name();
    }
}
