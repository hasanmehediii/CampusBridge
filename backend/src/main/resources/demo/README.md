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

AI/ML theory and backend design (Mim) use the same format. Skill slugs are proposed until agreed with Mim for matching.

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
assessment:          # platform skill assessment; a pass creates verified evidence
  slug, title, level (1-3), durationSeconds, passPercent
  questions: [<question>]
```

A question has a globally unique `slug`, `kind`, `difficulty` (`EASY`, `MEDIUM`, `HARD`), `points`, `prompt` (Markdown) and `explanation` (Markdown).

- `MCQ`: `options` (list of `key` and `label`) and `answer` (one option key). Optional `label` marks theory variants, such as SQL output prediction.
- `CODING`: `language` (`python3`), `cases` (list of `input`, `expected`, `hidden`, `weight`). At least one sample (`hidden: false`) and one hidden case, at most 10 cases.

Answer keys, explanations for assessment questions and hidden cases are server-only. They must never appear in a student payload before the attempt is graded.

## Verification

- `ContentFixturesTest` checks structure, unique slugs, answer keys, case rules and counts.
- Coding case outputs were generated from reference solutions. SQL output-prediction answers were checked against the same fixture tables in SQLite. The SQL is never executed by the app.
- Coding outputs follow the default judge rule: line endings become `\n`, and trailing whitespace and trailing blank lines are ignored.
