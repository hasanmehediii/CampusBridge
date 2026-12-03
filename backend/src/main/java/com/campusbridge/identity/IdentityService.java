package com.campusbridge.identity;

import com.campusbridge.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Read access to user accounts for other modules. Never exposes password hashes. */
@Service
public class IdentityService {

    private final UserAccountRepository users;
    private final Clock clock;

    public IdentityService(UserAccountRepository users, Clock clock) {
        this.users = users;
        this.clock = clock;
    }

    public record UserSummary(UUID id, String email, String displayName, Role role) {
    }

    @Transactional(readOnly = true)
    public UserSummary get(UUID userId) {
        return users.findById(userId).map(IdentityService::summary)
                .orElseThrow(() -> ApiException.notFound("User"));
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserSummary> getAll(Collection<UUID> ids) {
        return users.findAllById(ids).stream().map(IdentityService::summary)
                .collect(Collectors.toMap(UserSummary::id, Function.identity()));
    }

    @Transactional
    public void rename(UUID userId, String displayName) {
        users.findById(userId).orElseThrow(() -> ApiException.notFound("User"))
                .rename(displayName.strip(), clock.instant());
    }

    private static UserSummary summary(UserAccount account) {
        return new UserSummary(account.getId(), account.getEmail(), account.getDisplayName(), account.getRole());
    }
}
