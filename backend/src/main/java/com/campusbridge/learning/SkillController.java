package com.campusbridge.learning;

import com.campusbridge.learning.SkillCatalogService.Skill;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The skill catalog for any signed-in user: job editors, skill pickers and match explanations. */
@RestController
public class SkillController {

    private final SkillCatalogService catalog;

    public SkillController(SkillCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/api/v1/skills")
    List<Skill> list() {
        return catalog.all();
    }
}
