package com.campusbridge.config;

import com.campusbridge.common.ErrorResponses;
import com.campusbridge.identity.AccountUserDetailsService;
import com.campusbridge.identity.Role;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;

/**
 * Session cookie authentication with CSRF protection on every mutation, including login and registration.
 * Unknown routes are denied. Errors use the standard {code,message,fieldErrors,requestId} body.
 */
@Configuration
public class SecurityConfig {

    private static final String API = "/api/v1";

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, SecurityContextRepository contextRepository,
                                            CsrfTokenRepository csrfTokenRepository, ErrorResponses errors)
            throws Exception {
        return http
                .securityContext(context -> context.securityContextRepository(contextRepository))
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokenRepository))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .headers(headers -> headers.frameOptions(frame -> frame.deny()))
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint((request, response, ex) -> errors.write(request, response, 401,
                                "UNAUTHENTICATED", "Please sign in"))
                        .accessDeniedHandler((request, response, ex) -> {
                            if (ex instanceof CsrfException) {
                                errors.write(request, response, 403, "CSRF_INVALID",
                                        "Your session token is missing or expired. Reload and try again");
                            } else {
                                errors.write(request, response, 403, "FORBIDDEN",
                                        "You do not have access to this");
                            }
                        }))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/readiness").permitAll()
                        .requestMatchers(HttpMethod.GET, API + "/auth/csrf").permitAll()
                        .requestMatchers(HttpMethod.POST, API + "/auth/login", API + "/auth/logout",
                                API + "/auth/register/student", API + "/auth/register/recruiter").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(API + "/admin/**").hasRole(Role.ADMIN.name())
                        .requestMatchers(API + "/students/me", API + "/students/me/**")
                        .hasRole(Role.STUDENT.name())
                        .requestMatchers(API + "/organizations/**").hasRole(Role.RECRUITER.name())
                        .requestMatchers(API + "/**").authenticated()
                        .anyRequest().denyAll())
                .build();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder(@Value("${campusbridge.security.bcrypt-strength:12}") int strength) {
        return new BCryptPasswordEncoder(strength);
    }

    @Bean
    AuthenticationManager authenticationManager(AccountUserDetailsService userDetailsService,
                                                PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return new ProviderManager(provider);
    }
}
