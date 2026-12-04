# Demo learning content

Original, synthetic content for the CampusBridge demo. All names, data and problems are fictional. The content loads only with the demo profile (`DEMO_SEED_ENABLED=true`) and is shown in the UI as demo content.

## Files

| File | Track | Skill slug |
| --- | --- | --- |
| `learning/programming-fundamentals.yml` | Programming fundamentals | `programming-fundamentals` |
| `learning/dsa.yml` | Data structures and algorithms | `dsa` |
| `learning/sql.yml` | SQL and databases | `sql` |
| `learning/networking.yml` | Computer networking (Akram) | `networking` |
| `learning/operating-systems.yml` | Operating systems (Akram) | `operating-systems` |
| `learning/ai-ml.yml` | AI and machine learning theory (Mim) | `ai-ml` |
| `learning/backend-design.yml` | Backend design and logic (Mim) | `backend-design` |

Matching uses these seven skill slugs. Each track's slug equals its skill slug, so a match gap can link to the track. `learning.SkillCatalog` upserts these seven skills on every start, and `LearningContentImporter` loads these files when `DEMO_SEED_ENABLED=true`. The eight demo jobs come from `recruitment.RecruitmentDemoSeed`.

## Format

```yaml
track:
  slug: kebab-case, unique
  skill: skill slug
  title, summary
  modules:
    - title
      lessons:
        - slug, title, minutes
          body: sanitized Markdown
practice:            # immediate feedback; never creates verified evidence
  - <question>
assessment:          # platform test, published on import; a pass creates verified evidence
  slug, title, level (1-3), durationSeconds, passPercent
  questions: [<question>]
# or, for one test per level:
assessments:
  - <assessment>     # at most one per level
```

A question has a globally unique `slug`, `kind`, `difficulty` (`EASY`, `MEDIUM`, `HARD`), `points`, `prompt` (Markdown) and `explanation` (Markdown).

- `MCQ`: `options` (list of `key` and `label`) and `answer` (one option key). Optional `label` marks theory variants, such as SQL output prediction.
- `CODING`: `language` (the default editor language, `python3` in the seed), `cases` (list of `input`, `expected`, `hidden`, `weight`) and `referenceSolution` (server-side Python 3 source for the demo). Practice cases can be used with Python 3, Java and JavaScript. At least one sample (`hidden: false`) and one hidden case, at most 10 cases.

The importer stores reference source and canonical fixture outputs in `demo_coding_references` and `demo_coding_case_results`. It backfills existing questions when their stored cases match the bundled seed. The practice page labels seeded outputs and displays them for public samples. The reference source and hidden cases stay on the server. Apply the migration and enable demo seeding when reproducing this data on another instance.

Each platform test is inserted once by slug and never changed afterwards, like questions: to change a test, give it a new slug. Its questions must be listed under that test in the same file. Programming, DSA and SQL have a test for each of levels 1, 2 and 3; the other tracks have level 1.

Answer keys, explanations for assessment questions and hidden cases are server-only. They must never appear in a student payload before the attempt is graded.

## Verification

- `ContentFixturesTest` checks structure, unique slugs, answer keys, case rules and counts.
- The authored Python references were checked offline against the fixture outputs. SQL output-prediction answers were checked against the same fixture tables in SQLite. The SQL is never executed by the app.
- Coding outputs follow the default judge rule: line endings become `\n`, and trailing whitespace and trailing blank lines are ignored.
