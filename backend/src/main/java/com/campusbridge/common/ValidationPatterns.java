package com.campusbridge.common;

/** Shared regular expressions for request validation. */
public final class ValidationPatterns {

    /** An absolute http or https URL with no whitespace. Empty strings are rejected; send null instead. */
    public static final String HTTP_URL = "^https?://[^\\s/$.?#][^\\s]*$";

    private ValidationPatterns() {
    }
}
