package com.campusbridge.identity;

import java.util.Locale;

public final class Emails {

    private Emails() {
    }

    /** Trimmed and lower-cased. The database enforces the same form. */
    public static String normalize(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }
}
