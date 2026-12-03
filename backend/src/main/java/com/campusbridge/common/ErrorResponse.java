package com.campusbridge.common;

import java.util.List;

/** Standard API error body: {code, message, fieldErrors, requestId}. */
public record ErrorResponse(String code, String message, List<FieldErrorResponse> fieldErrors, String requestId) {

    public record FieldErrorResponse(String field, String message) {
    }
}
