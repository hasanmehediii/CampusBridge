import { useId, useState } from 'react';
import { useLearnText } from '../text';
import { LabMessage, LabShell, labInputClass, labLabelClass } from './LabShell';
import { describeSubnet, parseCidr, sameSubnet } from './subnet';

const PRESETS = ['192.168.10.37/24', '10.0.0.70/26', '172.16.5.9/20', '8.8.8.8/32'];

export default function SubnetLab() {
  const text = useLearnText();
  const id = useId();
  const [cidr, setCidr] = useState(PRESETS[0]);
  const [other, setOther] = useState('192.168.10.200');
  const info = describeSubnet(cidr);
  const prefix = parseCidr(cidr)?.prefix ?? 0;
  const same = info ? sameSubnet(info.address, other.trim(), prefix) : null;
  const bits = info
    ? info.address
        .split('.')
        .map((o) => Number(o).toString(2).padStart(8, '0'))
        .join('')
    : '';

  return (
    <LabShell title={text.lab.subnet.title} intro={text.lab.subnet.intro}>
      <div className="space-y-5">
        <div>
          <label htmlFor={`${id}-cidr`} className={labLabelClass}>
            {text.lab.subnet.input}
          </label>
          <input
            id={`${id}-cidr`}
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            aria-invalid={info ? undefined : true}
            aria-describedby={info ? undefined : `${id}-error`}
            spellCheck={false}
            className={labInputClass}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCidr(preset)}
                aria-pressed={cidr === preset}
                className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  cidr === preset
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {info ? (
          <>
            <div>
              <p className={labLabelClass}>{text.lab.subnet.bits}</p>
              <p className="mt-1 overflow-x-auto rounded-xl border border-slate-200 bg-white/80 px-3 py-2 font-mono text-sm tracking-wider whitespace-nowrap dark:border-slate-700 dark:bg-slate-950/60">
                {[...bits].map((bit, i) => (
                  <span
                    key={i}
                    className={`${i < info.prefix ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'} ${
                      i % 8 === 7 && i < 31 ? 'mr-2' : ''
                    } ${i === info.prefix - 1 ? 'border-r-2 border-slate-400 pr-0.5 dark:border-slate-500' : ''}`}
                  >
                    {bit}
                  </span>
                ))}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">{info.prefix}</span> |{' '}
                <span className="font-semibold text-amber-700 dark:text-amber-300">{32 - info.prefix}</span>
              </p>
            </div>
            <dl className="grid gap-2 sm:grid-cols-2">
              <Fact label={text.lab.subnet.mask} value={info.mask} />
              <Fact label={text.lab.subnet.network} value={info.network} />
              <Fact label={text.lab.subnet.broadcast} value={info.broadcast} />
              <Fact label={text.lab.subnet.range} value={`${info.firstHost} – ${info.lastHost}`} />
              <Fact label={text.lab.subnet.total} value={info.totalAddresses.toLocaleString('en-US')} />
              <Fact label={text.lab.subnet.usable} value={info.usableHosts.toLocaleString('en-US')} strong />
            </dl>
            <p>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                  info.isPrivate
                    ? 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:ring-emerald-800/70'
                    : 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/70 dark:text-sky-200 dark:ring-sky-800/70'
                }`}
              >
                {info.isPrivate ? text.lab.subnet.private : text.lab.subnet.public}
              </span>
            </p>
            <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-950/60">
              <p className="text-sm font-semibold">{text.lab.subnet.compareTitle}</p>
              <label htmlFor={`${id}-other`} className={`${labLabelClass} mt-2`}>
                {text.lab.subnet.compareWith}
              </label>
              <input
                id={`${id}-other`}
                value={other}
                onChange={(e) => setOther(e.target.value)}
                aria-invalid={same === null ? true : undefined}
                spellCheck={false}
                className={labInputClass}
              />
              <div className="mt-3">
                {same === null ? (
                  <LabMessage tone="warning">{text.lab.invalid}</LabMessage>
                ) : (
                  <LabMessage tone={same ? 'success' : 'warning'}>
                    {same ? text.lab.subnet.same : text.lab.subnet.different}
                  </LabMessage>
                )}
              </div>
            </div>
          </>
        ) : (
          <p id={`${id}-error`} role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
            {text.lab.invalid}
          </p>
        )}
      </div>
    </LabShell>
  );
}

function Fact({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/80 px-3 py-2 dark:border-slate-700 dark:bg-slate-950/60">
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className={`font-mono text-sm ${strong ? 'font-bold text-emerald-800 dark:text-emerald-300' : 'font-medium'}`}>{value}</dd>
    </div>
  );
}
