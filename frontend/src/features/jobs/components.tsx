import { Link } from 'react-router-dom';
import { Badge } from '../../components/form';
import { deadlineLabel, enumLabel, formatDate, formatSalary } from '../../lib/format';
import { ApplicationStatusBadge } from '../applications/status';
import type { JobSkill, Match, MatchSummary, PublicJob, SkillMatch } from './types';

const LEVEL_NAMES = ['None', 'Beginner', 'Intermediate', 'Advanced'];

export function levelName(level: number): string {
  return LEVEL_NAMES[level] ?? `Level ${level}`;
}

/** Score band for colour only; the number is always shown. */
export function matchTone(score: number): 'success' | 'warning' | 'neutral' {
  if (score >= 70) {
    return 'success';
  }
  if (score >= 40) {
    return 'warning';
  }
  return 'neutral';
}

export function MatchBadge({ match }: { match: MatchSummary | null }) {
  if (!match) {
    return null;
  }
  if (!match.available || match.score === null) {
    return <Badge>No skill match available</Badge>;
  }
  return <Badge tone={matchTone(match.score)}>{`${match.score}% match`}</Badge>;
}

export function SkillChips({ skills }: { skills: JobSkill[] }) {
  if (skills.length === 0) {
    return null;
  }
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Skills">
      {skills.map((s) => (
        <li
          key={s.skillId}
          className={`rounded-md border px-2 py-0.5 text-xs ${
            s.required
              ? 'border-indigo-200 bg-indigo-50 text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-100'
              : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
          }`}
        >
          {s.name} · {levelName(s.minLevel)}
          <span className="sr-only">{s.required ? ', required' : ', preferred'}</span>
          {!s.required && <span aria-hidden="true"> (preferred)</span>}
        </li>
      ))}
    </ul>
  );
}

export function JobMeta({ job }: { job: Pick<PublicJob, 'employmentType' | 'experienceLevel' | 'workMode' | 'location' | 'salaryMin' | 'salaryMax'> }) {
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  return (
    <p className="text-sm text-slate-600 dark:text-slate-400">
      {[job.location, enumLabel(job.workMode), enumLabel(job.employmentType), `${enumLabel(job.experienceLevel)} level`, salary]
        .filter(Boolean)
        .join(' · ')}
    </p>
  );
}

export function JobCard({ job }: { job: PublicJob }) {
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">
            <Link
              to={`/jobs/${job.id}`}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              {job.title}
            </Link>
          </h2>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{job.organizationName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MatchBadge match={job.match} />
          {job.applicationStatus && <ApplicationStatusBadge status={job.applicationStatus} />}
        </div>
      </div>
      <div className="mt-2">
        <JobMeta job={job} />
      </div>
      <div className="mt-3">
        <SkillChips skills={job.skills} />
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Posted {formatDate(job.publishedAt)} · {deadlineLabel(job.deadline)} ({formatDate(job.deadline)})
      </p>
    </li>
  );
}

function SkillRow({ skill }: { skill: SkillMatch }) {
  return (
    <tr className="border-t border-slate-200 dark:border-slate-800">
      <th scope="row" className="py-2 pr-3 text-left font-medium">
        {skill.name}
        <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
          {skill.required ? 'Required' : 'Preferred'} · weight {skill.weight}
        </span>
      </th>
      <td className="py-2 pr-3">{levelName(skill.minLevel)}</td>
      <td className="py-2 pr-3">
        {levelName(skill.verifiedLevel)}
        {skill.evidenceAt && (
          <span className="block text-xs text-slate-500 dark:text-slate-400">since {formatDate(skill.evidenceAt)}</span>
        )}
      </td>
      <td className="py-2 pr-3 text-slate-500 dark:text-slate-400">
        {skill.declaredLevel > 0 ? levelName(skill.declaredLevel) : '—'}
      </td>
      <td className="py-2 text-right tabular-nums">
        <span className={skill.met ? 'font-medium text-emerald-700 dark:text-emerald-300' : ''}>{skill.contributionPercent}%</span>
      </td>
    </tr>
  );
}

/**
 * Explains a match score line by line. Only verified levels count; self-declared levels are shown for context.
 * `showLearning` adds track links for gaps (students only).
 */
export function MatchBreakdown({ match, showLearning }: { match: Match; showLearning: boolean }) {
  if (!match.available || match.score === null) {
    return (
      <p className="text-sm text-slate-600 dark:text-slate-400">
        This job lists no skills, so no match score is calculated. Read the description to judge the fit.
      </p>
    );
  }
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <p className="text-3xl font-semibold tabular-nums">{match.score}%</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          weighted from verified platform evidence (required skills count twice)
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm">
          <caption className="sr-only">Skill-by-skill match</caption>
          <thead>
            <tr className="text-left text-xs text-slate-500 uppercase dark:text-slate-400">
              <th scope="col" className="pb-2 pr-3 font-medium">Skill</th>
              <th scope="col" className="pb-2 pr-3 font-medium">Needed</th>
              <th scope="col" className="pb-2 pr-3 font-medium">Verified</th>
              <th scope="col" className="pb-2 pr-3 font-medium">Declared</th>
              <th scope="col" className="pb-2 text-right font-medium">Counts</th>
            </tr>
          </thead>
          <tbody>
            {match.skills.map((skill) => (
              <SkillRow key={skill.skillId} skill={skill} />
            ))}
          </tbody>
        </table>
      </div>
      {showLearning && match.recommendations.length > 0 && (
        <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
          <p className="font-medium">Close the gaps</p>
          <p className="mt-1 text-slate-600 dark:text-slate-400">
            Pass a platform assessment to raise a verified level. Lessons alone do not change it.
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {match.recommendations.map((r) => (
              <li key={r.skillSlug}>
                <Link to="/learn" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                  {r.skillName} track
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
