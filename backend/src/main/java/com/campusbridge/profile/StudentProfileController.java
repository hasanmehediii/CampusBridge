package com.campusbridge.profile;

import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.profile.dto.ProfileDtos.StudentProfileResponse;
import com.campusbridge.profile.dto.ProfileDtos.UpdateStudentProfileRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/students/me")
public class StudentProfileController {

    private final ProfileService service;

    public StudentProfileController(ProfileService service) {
        this.service = service;
    }

    @GetMapping
    StudentProfileResponse get(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.getOwn(principal.currentUser());
    }

    @PatchMapping
    StudentProfileResponse update(@Valid @RequestBody UpdateStudentProfileRequest request,
                                  @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.updateOwn(principal.currentUser(), request);
    }
}
