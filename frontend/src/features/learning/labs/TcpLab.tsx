import { useState } from 'react';
import { useLearnText } from '../text';
import { LabMessage, LabShell, StepControls, useStepper } from './LabShell';
import { handshake, type TcpState } from './tcp';

const randomIsn = () => 100 + Math.floor(Math.random() * 9000);

export default function TcpLab() {
  const text = useLearnText();
  const [isn, setIsn] = useState({ x: 100, y: 300 });

  return (
    <LabShell title={text.lab.tcp.title} intro={text.lab.tcp.intro}>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-slate-600 dark:text-slate-400">
          {text.lab.tcp.isn}: <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">x = {isn.x}</span>,{' '}
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">y = {isn.y}</span>
        </span>
        <button
          type="button"
          onClick={() => setIsn({ x: randomIsn(), y: randomIsn() })}
          className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
        >
          {text.lab.tcp.randomize}
        </button>
      </div>
      <HandshakeSteps key={`${isn.x}-${isn.y}`} x={isn.x} y={isn.y} />
    </LabShell>
  );
}

function HandshakeSteps({ x, y }: { x: number; y: number }) {
  const text = useLearnText();
  const steps = handshake(x, y);
  const stepper = useStepper(steps.length - 1, 1100);
  const state = steps[stepper.step];
  const notes = [text.lab.tcp.before, text.lab.tcp.synNote, text.lab.tcp.synAckNote, text.lab.tcp.ackNote];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_minmax(0,2.2fr)_1fr] gap-2 sm:gap-4">
        <Endpoint name={text.lab.tcp.client} state={state.client} />
        <ol className="space-y-2 py-1">
          {steps.slice(1).map((message, index) => {
            const visible = index + 1 <= stepper.step;
            const active = index + 1 === stepper.step;
            const toServer = message.from === 'client';
            return (
              <li
                key={message.flags}
                aria-hidden={!visible}
                className={`transition duration-300 ${visible ? 'opacity-100' : 'opacity-0'} ${
                  visible ? 'translate-x-0' : toServer ? '-translate-x-3' : 'translate-x-3'
                }`}
              >
                <div
                  className={`flex items-center gap-1 text-[11px] font-semibold sm:text-xs ${
                    toServer ? 'justify-start' : 'flex-row-reverse justify-start'
                  }`}
                >
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono ${
                      active
                        ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-slate-950'
                        : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {message.flags}
                  </span>
                  <span className="truncate font-mono text-slate-600 dark:text-slate-400">
                    seq={message.seq}
                    {message.ack !== null ? ` ack=${message.ack}` : ''}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className={`relative mt-1 h-0.5 ${active ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                  <span
                    className={`absolute -top-[5px] size-0 border-y-[6px] border-y-transparent ${
                      toServer
                        ? `right-0 border-l-[9px] ${active ? 'border-l-emerald-600 dark:border-l-emerald-400' : 'border-l-slate-300 dark:border-l-slate-700'}`
                        : `left-0 border-r-[9px] ${active ? 'border-r-emerald-600 dark:border-r-emerald-400' : 'border-r-slate-300 dark:border-r-slate-700'}`
                    }`}
                  />
                </div>
              </li>
            );
          })}
        </ol>
        <Endpoint name={text.lab.tcp.server} state={state.server} />
      </div>
      <LabMessage tone={stepper.step === steps.length - 1 ? 'success' : 'neutral'}>{notes[stepper.step]}</LabMessage>
      <StepControls stepper={stepper} />
    </div>
  );
}

function Endpoint({ name, state }: { name: string; state: TcpState }) {
  const established = state === 'ESTABLISHED';
  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white/80 px-2 py-3 text-center dark:border-slate-700 dark:bg-slate-950/60">
      <span className="text-sm font-semibold">{name}</span>
      <span
        aria-live="polite"
        className={`mt-2 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold break-all sm:text-xs ${
          established
            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
        }`}
      >
        {state}
      </span>
    </div>
  );
}
