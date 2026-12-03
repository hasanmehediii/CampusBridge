import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button, fieldError, FormAlert, formError, TextAreaField, TextField } from '../../../components/form';
import { useMe, useRegisterRecruiter, useRegisterStudent } from '../api';
import { homeFor } from '../types';
import { AuthCard } from './LoginPage';

type AccountType = 'student' | 'recruiter';

const blankToNull = (value: string) => (value.trim() === '' ? null : value.trim());

export function RegisterPage() {
  const me = useMe();
  const navigate = useNavigate();
  const student = useRegisterStudent();
  const recruiter = useRegisterRecruiter();
  const [type, setType] = useState<AccountType>('student');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    organizationName: '',
    organizationWebsite: '',
    organizationDescription: '',
  });

  const mutation = type === 'student' ? student : recruiter;
  const busy = student.isPending || recruiter.isPending;

  if (me.data && !busy) {
    return <Navigate to={homeFor(me.data.role)} replace />;
  }

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const done = { onSuccess: (user: { role: 'STUDENT' | 'RECRUITER' | 'ADMIN' }) => void navigate(homeFor(user.role), { replace: true }) };
    const account = { fullName: form.fullName, email: form.email, password: form.password };
    if (type === 'student') {
      student.mutate(account, done);
    } else {
      recruiter.mutate(
        {
          ...account,
          organizationName: form.organizationName,
          organizationWebsite: blankToNull(form.organizationWebsite),
          organizationDescription: blankToNull(form.organizationDescription),
        },
        done,
      );
    }
  }

  const error = mutation.error;

  return (
    <AuthCard title="Create an account">
      <div role="radiogroup" aria-label="Account type" className="mb-6 grid grid-cols-2 gap-2">
        {(['student', 'recruiter'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={type === value}
            onClick={() => setType(value)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              type === value
                ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            {value === 'student' ? 'Student' : 'Recruiter'}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormAlert message={formError(error)} />
        <TextField label="Full name" autoComplete="name" required value={form.fullName} onChange={set('fullName')} error={fieldError(error, 'fullName')} />
        <TextField label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={fieldError(error, 'email')} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={72}
          hint="10 to 72 characters."
          value={form.password}
          onChange={set('password')}
          error={fieldError(error, 'password')}
        />
        {type === 'recruiter' && (
          <>
            <TextField
              label="Organization name"
              required
              value={form.organizationName}
              onChange={set('organizationName')}
              error={fieldError(error, 'organizationName')}
            />
            <TextField
              label="Organization website"
              type="url"
              placeholder="https://"
              value={form.organizationWebsite}
              onChange={set('organizationWebsite')}
              error={fieldError(error, 'organizationWebsite')}
            />
            <TextAreaField
              label="About the organization"
              rows={3}
              value={form.organizationDescription}
              onChange={set('organizationDescription')}
              error={fieldError(error, 'organizationDescription')}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              An administrator reviews new organizations before they can post jobs or tests.
            </p>
          </>
        )}
        <Button type="submit" busy={busy} className="w-full">
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
        Already registered?{' '}
        <Link to="/login" className="font-medium text-indigo-700 hover:underline dark:text-indigo-300">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
