package com.campusbridge.identity;

import org.springframework.security.core.CredentialsContainer;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.io.Serial;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Session principal. Holds no password hash after authentication. */
public final class AuthenticatedUser implements UserDetails, CredentialsContainer {

    @Serial
    private static final long serialVersionUID = 1L;

    private final UUID id;
    private final String email;
    private final Role role;
    private final boolean enabled;
    private transient String passwordHash;

    AuthenticatedUser(UUID id, String email, Role role, boolean enabled, String passwordHash) {
        this.id = id;
        this.email = email;
        this.role = role;
        this.enabled = enabled;
        this.passwordHash = passwordHash;
    }

    static AuthenticatedUser from(UserAccount account) {
        return new AuthenticatedUser(account.getId(), account.getEmail(), account.getRole(), account.isEnabled(),
                account.getPasswordHash());
    }

    public CurrentUser currentUser() {
        return new CurrentUser(id, role);
    }

    public UUID id() {
        return id;
    }

    public Role role() {
        return role;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.authority()));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /** Called by Spring Security after authentication succeeds. */
    @Override
    public void eraseCredentials() {
        passwordHash = null;
    }
}
