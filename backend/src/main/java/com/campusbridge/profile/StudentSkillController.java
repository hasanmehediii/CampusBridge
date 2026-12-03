package com.campusbridge.profile;

import com.campusbridge.identity.AuthenticatedUser;
import com.campusbridge.profile.dto.SkillDtos.StudentSkillResponse;
import com.campusbridge.profile.dto.SkillDtos.UpdateDeclaredSkillsRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/students/me/skills")
public class StudentSkillController {

    private final StudentSkillService service;

    public StudentSkillController(StudentSkillService service) {
        this.service = service;
    }

    @GetMapping
    List<StudentSkillResponse> list(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.listOwn(principal.currentUser());
    }

    @PutMapping
    List<StudentSkillResponse> replaceDeclared(@Valid @RequestBody UpdateDeclaredSkillsRequest request,
                                               @AuthenticationPrincipal AuthenticatedUser principal) {
        return service.replaceDeclared(principal.currentUser(), request);
    }
}
