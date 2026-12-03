package com.campusbridge.identity;

import java.util.UUID;

/**
 * The signed-in user as feature services see it. Always taken from the server session, never from the request
 * body. Controllers obtain it with {@code @AuthenticationPrincipal AuthenticatedUser principal} and
 * {@code principal.currentUser()}.
 */
public record CurrentUser(UUID id, Role role) {

    public boolean is(Role expected) {
        return role == expected;
    }
}
