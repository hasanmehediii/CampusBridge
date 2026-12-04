import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../api/errors';
import { LoadingState } from '../../../components/feedback';
import { Badge, Button, FormAlert, SelectField, TextAreaField, formError } from '../../../components/form';
import { formatTemplate, useLanguage } from '../../../lib/i18n';
import { useTheme } from '../../../lib/theme';
import { useLearnText } from '../../learning/text';
import { usePracticeCodeRun } from '../api';
import type { CodeRunMode, CodeRunResult, CustomCodeCase, PracticeQuestionDetail } from '../types';
import {
  browserStorage, codingLanguages, editorLanguage, exceedsBytes, isCodingLanguage, loadCustomCases, loadDraft,
  loadLanguage, MAX_CASE_BYTES, MAX_CUSTOM_CASES, MAX_SOURCE_BYTES, normalizeOutput, saveCustomCases,
  saveDraft, saveLanguage, starterCode,
} from './code';

const CodeEditor = lazy(() => import('./CodeEditor').catch(() => import('./PlainCodeEditor')));

export function CodingWorkspace({ question }: { question: PracticeQuestionDetail }) {
  const { practice: text } = useLearnText();
  const { lang } = useLanguage();
  const { theme } = useTheme();
  const [language, setLanguage] = useState(() => loadLanguage(question.id, question.language));
  const starter = starterCode(language, text.starterHeader);
  const [code, setCode] = useState(() => loadDraft(browserStorage(), question.id, language) ?? starter);
  const [customCases, setCustomCases] = useState(() => loadCustomCases(question.id).map((test, id) => ({ ...test, id })));
  const [mode, setMode] = useState<'SAMPLES' | 'CUSTOM'>(() =>
    customCases.length > 0 || question.sampleCases.length === 0 ? 'CUSTOM' : 'SAMPLES',
  );
  const nextCaseId = useRef(customCases.length);
  const run = usePracticeCodeRun(question.id);
  const reasonId = `judge-reason-${question.id}`;
  const casesId = `practice-cases-${question.id}`;
  const dirty = code !== starter && code.trim() !== '';
  const sourceTooLarge = exceedsBytes(code, MAX_SOURCE_BYTES);
  const invalidCases = customCases.some((test) => exceedsBytes(test.input, MAX_CASE_BYTES)
    || exceedsBytes(test.expected ?? '', MAX_CASE_BYTES));
  const judgeAvailable = question.availableLanguages.includes(language);
  const runDisabled = !judgeAvailable || !dirty || sourceTooLarge || run.isPending;
  const modeDisabled = mode === 'CUSTOM'
    ? customCases.length === 0 || invalidCases
    : question.sampleCases.length === 0;

  useEffect(() => {
    const timer = window.setTimeout(
      () => saveDraft(browserStorage(), question.id, code === starter ? '' : code, language), 400,
    );
    return () => window.clearTimeout(timer);
  }, [code, language, question.id, starter]);

  useEffect(() => {
    saveCustomCases(question.id, customCases.map(({ input, expected }) => ({ input, expected })));
  }, [customCases, question.id]);

  function chooseLanguage(next: string) {
    if (!isCodingLanguage(next) || next === language) return;
    const storage = browserStorage();
    saveDraft(storage, question.id, dirty ? code : '', language);
    saveLanguage(question.id, next);
    run.reset();
    setLanguage(next);
    setCode(loadDraft(storage, question.id, next) ?? starterCode(next, text.starterHeader));
  }

  function execute(runMode: CodeRunMode) {
    const cases = runMode === 'CUSTOM' ? customCases.map(({ input, expected }) => ({ input, expected })) : undefined;
    run.mutate({ source: code, mode: runMode, cases, language });
  }

  function updateCase(id: number, value: Partial<CustomCodeCase>) {
    setCustomCases((cases) => cases.map((test) => test.id === id ? { ...test, ...value } : test));
  }

  const judgeFailed = run.error instanceof ApiError
    && ['JUDGE_DISABLED', 'JUDGE_UNAVAILABLE', 'JUDGE_LANGUAGE_UNAVAILABLE'].includes(run.error.code);
  const showOutputCheck = !judgeAvailable || judgeFailed;
  const error = judgeFailed
    ? text.judgeRetry
    : formError(run.error, lang);

  return (
    <section className="min-w-0 space-y-4" aria-labelledby={`workspace-${question.id}`}>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:px-5 dark:border-slate-800 dark:bg-slate-950/65">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={`workspace-${question.id}`} className="text-base font-bold text-slate-950 dark:text-white">
              {text.workspaceTitle}
            </h2>
            <SelectField label={text.languageLabel} value={language} disabled={run.isPending}
              onChange={(event) => chooseLanguage(event.target.value)}>
              {Object.entries(codingLanguages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </SelectField>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{text.tabHint}</p>
          {language === 'java' && <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{text.javaHint}</p>}
        </div>
        <Suspense fallback={<div className="grid h-72 place-items-center p-4 sm:h-80"><LoadingState label={text.loadingEditor} /></div>}>
          <CodeEditor key={language} value={code} onChange={setCode} language={editorLanguage(language)}
            dark={theme === 'dark'} ariaLabel={formatTemplate(text.editorLabel, { language: codingLanguages[language] })} />
        </Suspense>
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 p-3 sm:px-5 dark:border-slate-800 dark:bg-slate-950/65">
          <Button disabled={runDisabled || modeDisabled} busy={run.isPending && run.variables?.mode !== 'GRADE'}
            aria-describedby={judgeAvailable ? undefined : reasonId} onClick={() => execute(mode)}>
            {text.run}
          </Button>
          <Button variant="secondary" disabled={runDisabled} busy={run.isPending && run.variables?.mode === 'GRADE'}
            aria-describedby={judgeAvailable ? undefined : reasonId} onClick={() => execute('GRADE')}>
            {text.submitCode}
          </Button>
          <Button variant="secondary" disabled={!dirty} onClick={() => setCode(starter)}>{text.clearDraft}</Button>
          {dirty && <span className="text-xs text-slate-600 dark:text-slate-400">{text.draftSaved}</span>}
        </div>
      </div>
      {sourceTooLarge && <FormAlert message={text.sourceLimit} />}
      {!judgeAvailable && (
        <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          <p id={reasonId}>{question.availableLanguages.length === 0 ? text.judgeUnavailable
            : formatTemplate(text.languageUnavailable, { language: codingLanguages[language] })}</p>
          <a href={`#${casesId}`} className="mt-1 inline-block rounded-sm font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2">
            {text.goToCases}
          </a>
        </div>
      )}
      <FormAlert message={error} />
      <div id={casesId} className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="max-w-xs">
          <SelectField label={text.testCases} value={mode} disabled={run.isPending}
            onChange={(event) => setMode(event.target.value === 'CUSTOM' ? 'CUSTOM' : 'SAMPLES')}>
            <option value="SAMPLES">{text.sampleCases}</option>
            <option value="CUSTOM">{text.customCases}</option>
          </SelectField>
        </div>
        {mode === 'SAMPLES' && (
          question.sampleCases.length ? (
            <ol className="mt-4 space-y-4">
              {question.sampleCases.map((sample, index) => (
                <li key={index} className="grid gap-3 sm:grid-cols-2">
                  <OutputBlock title={formatTemplate(text.input, { n: index + 1 })} value={sample.input} />
                  <OutputBlock title={formatTemplate(text.expected, { n: index + 1 })} value={sample.expected} />
                  {sample.demoOutput != null && (
                    <details className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 dark:border-slate-700 dark:bg-slate-950/60">
                      <summary className="cursor-pointer rounded-sm text-sm font-medium text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300">
                        {formatTemplate(text.demoOutputCase, { n: index + 1 })}
                      </summary>
                      <div className="mt-3">
                        <OutputBlock title={text.demoOutputSource} value={sample.demoOutput} />
                      </div>
                    </details>
                  )}
                  {showOutputCheck && (
                    <ManualOutputCheck number={index + 1} expected={sample.expected} />
                  )}
                </li>
              ))}
            </ol>
          ) : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{text.noSamples}</p>
        )}
        {mode === 'CUSTOM' && (
          <fieldset disabled={run.isPending} className="mt-4 space-y-4">
            <legend className="sr-only">{text.customCases}</legend>
            {customCases.map((test, index) => {
              const n = index + 1;
              return (
                <div key={test.id} className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <TextAreaField label={formatTemplate(text.input, { n })} value={test.input} rows={2}
                    spellCheck={false} className="font-mono"
                    error={exceedsBytes(test.input, MAX_CASE_BYTES) ? text.caseLimit : undefined}
                    onChange={(event) => updateCase(test.id, { input: event.target.value })} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={test.expected !== null}
                      onChange={(event) => updateCase(test.id, { expected: event.target.checked ? '' : null })} />
                    {formatTemplate(text.compareOutput, { n })}
                  </label>
                  {test.expected !== null && (
                    <TextAreaField label={formatTemplate(text.expected, { n })} value={test.expected} rows={2}
                      spellCheck={false} className="font-mono"
                      error={exceedsBytes(test.expected, MAX_CASE_BYTES) ? text.caseLimit : undefined}
                      onChange={(event) => updateCase(test.id, { expected: event.target.value })} />
                  )}
                  {showOutputCheck && test.expected !== null && (
                    <ManualOutputCheck key={JSON.stringify([test.input, test.expected])} number={n} expected={test.expected} />
                  )}
                  <Button variant="secondary" onClick={() => setCustomCases((cases) => cases.filter((item) => item.id !== test.id))}>
                    {formatTemplate(text.removeCase, { n })}
                  </Button>
                </div>
              );
            })}
            <Button variant="secondary" disabled={customCases.length >= MAX_CUSTOM_CASES} onClick={() => {
              const id = nextCaseId.current++;
              setCustomCases((cases) => [...cases, { id, input: '', expected: null }]);
            }}>
              {text.addCase}
            </Button>
          </fieldset>
        )}
      </div>
      {run.isPending && <p role="status" className="text-sm text-slate-600 dark:text-slate-300">{text.runningCode}</p>}
      {run.data && <RunResults result={run.data} />}
    </section>
  );
}

function ManualOutputCheck({ number, expected }: { number: number; expected: string }) {
  const { practice: text } = useLearnText();
  const [output, setOutput] = useState('');
  const [checked, setChecked] = useState(false);
  const matches = checked && normalizeOutput(output) === normalizeOutput(expected);

  return (
    <details className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:col-span-2 dark:border-slate-700 dark:bg-slate-950/60">
      <summary className="cursor-pointer rounded-sm text-sm font-medium text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:text-emerald-300">
        {formatTemplate(text.manualCase, { n: number })}
      </summary>
      <div className="mt-3 space-y-3">
        <TextAreaField label={formatTemplate(text.manualOutput, { n: number })} value={output} rows={2} spellCheck={false} className="font-mono"
          onChange={(event) => {
            setOutput(event.target.value);
            setChecked(false);
          }} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setChecked(true)}>{text.manualCheck}</Button>
          <div role="status">
            {checked && <Badge tone={matches ? 'success' : 'warning'}>{matches ? text.outputMatches : text.outputDiffers}</Badge>}
          </div>
        </div>
      </div>
    </details>
  );
}

function RunResults({ result }: { result: CodeRunResult }) {
  const { practice: text } = useLearnText();
  return (
    <section className="space-y-3" aria-label={text.runResults}>
      <div role="status">
        <h3 className="font-semibold">
          {result.mode === 'GRADE' ? (result.passed ? text.gradePassed : text.gradeFailed) : text.runResults}
        </h3>
      </div>
      <ol className="space-y-3">
        {result.cases.map((test, index) => (
          <li key={index} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-medium">{formatTemplate(text.caseResult, { n: index + 1 })}</h4>
              <Badge tone={test.status !== 'ACCEPTED' ? 'danger' : test.expected === null ? 'neutral' : 'success'}>
                {test.status === 'ACCEPTED' && test.expected === null ? text.completed : text.caseStatus[test.status]}
              </Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <OutputBlock title={formatTemplate(text.input, { n: index + 1 })} value={test.input} />
              {test.expected !== null && <OutputBlock title={formatTemplate(text.expected, { n: index + 1 })} value={test.expected} />}
              <OutputBlock title={text.stdout} value={test.stdout} />
              {test.stderr && <OutputBlock title={text.stderr} value={test.stderr} />}
              {test.compileOutput && <OutputBlock title={text.compileOutput} value={test.compileOutput} />}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function OutputBlock({ title, value }: { title: string; value: string }) {
  const { practice: text } = useLearnText();
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{title}</p>
      <pre className="mt-1 max-h-52 overflow-auto rounded-xl bg-slate-950 p-3 text-sm text-emerald-100">
        {value === '' ? text.empty : value}
      </pre>
    </div>
  );
}
