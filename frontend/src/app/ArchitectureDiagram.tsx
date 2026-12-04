import { useId } from 'react';
import type { DocsSectionContent } from '../lib/docsContent';

type Architecture = DocsSectionContent['architecture'];
type NodeId = keyof Architecture['diagramNodes'];

const icons: Record<NodeId, string> = {
  browser: 'M3 4h18v12H3zM8 20h8m-4-4v4',
  gateway: 'M3 8h18m-4-4 4 4-4 4M21 16H3m4-4-4 4 4 4',
  api: 'M8 6 2 12l6 6m8-12 6 6-6 6m-3-15-2 18',
  database: 'M4 6a8 3 0 1 0 16 0A8 3 0 1 0 4 6zm0 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  cv: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  judge: 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM9 12l2 2 4-4',
};

const layouts = {
  wide: {
    width: 960,
    height: 358,
    nodes: {
      browser: [24, 18, 276], gateway: [342, 18, 276], api: [660, 18, 276],
      database: [24, 238, 276], cv: [342, 238, 276], judge: [660, 238, 276],
    },
    arrows: ['M300 68H336', 'M618 68H654', 'M798 118V176H162V232', 'M480 176V232'],
    optionalArrow: 'M798 176V232',
  },
  narrow: {
    width: 320,
    height: 714,
    nodes: {
      browser: [16, 12, 288], gateway: [16, 132, 288], api: [16, 252, 288],
      database: [48, 380, 256], cv: [48, 492, 256], judge: [48, 604, 256],
    },
    arrows: ['M160 112V126', 'M160 232V246', 'M160 352V365H25V542H42', 'M25 430H42'],
    optionalArrow: 'M25 542V654H42',
  },
} satisfies Record<string, {
  width: number;
  height: number;
  nodes: Record<NodeId, [number, number, number]>;
  arrows: string[];
  optionalArrow: string;
}>;

const nodeOrder: NodeId[] = ['browser', 'gateway', 'api', 'database', 'cv', 'judge'];

export function ArchitectureDiagram({ architecture }: { architecture: Architecture }) {
  return (
    <figure className="mt-7 overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-sm dark:border-emerald-500/20 dark:bg-slate-900">
      <h3 className="px-5 pt-5 text-base font-semibold tracking-tight text-slate-950 sm:px-7 sm:pt-6 sm:text-lg dark:text-white">
        {architecture.diagramTitle}
      </h3>
      <div className="bg-cb-grid mx-3 mt-3 rounded-2xl bg-emerald-50/60 py-2 sm:mx-5 dark:bg-slate-950/60">
        <DiagramImage architecture={architecture} layout="wide" className="mx-auto hidden h-auto w-full max-w-5xl lg:block" />
        <DiagramImage architecture={architecture} layout="narrow" className="mx-auto block h-auto w-full max-w-xs lg:hidden" />
      </div>
      <figcaption className="px-5 py-4 text-sm leading-relaxed text-slate-600 sm:px-7 dark:text-slate-300">
        {architecture.diagramExample}
      </figcaption>
    </figure>
  );
}

function DiagramImage({ architecture, layout, className }: {
  architecture: Architecture;
  layout: keyof typeof layouts;
  className: string;
}) {
  const markerId = useId();
  const { width, height, nodes, arrows, optionalArrow } = layouts[layout];
  const marker = `url(#${markerId})`;

  return (
    <svg role="img" aria-label={architecture.diagramDescription} viewBox={`0 0 ${width} ${height}`}
      width={width} height={height} className={className}>
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 8 4 0 8z" className="fill-emerald-700 dark:fill-emerald-400" />
        </marker>
      </defs>
      <g fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-emerald-700 dark:stroke-emerald-400">
        {arrows.map((path) => <path key={path} d={path} markerEnd={marker} />)}
        <path d={optionalArrow} markerEnd={marker} strokeDasharray="5 5" />
      </g>
      {nodeOrder.map((id) => {
        const [x, y, nodeWidth] = nodes[id];
        const { title, detail } = architecture.diagramNodes[id];
        const isApi = id === 'api';
        return (
          <g key={id} transform={`translate(${x} ${y})`}>
            <rect width={nodeWidth} height="100" rx="16" strokeWidth="1.5" strokeDasharray={id === 'judge' ? '5 4' : undefined}
              className={isApi ? 'fill-emerald-900 stroke-emerald-900 dark:stroke-emerald-500' : 'fill-white stroke-emerald-800/25 dark:fill-slate-900 dark:stroke-emerald-400/35'} />
            <rect x="16" y="12" width="32" height="32" rx="8" className={isApi ? 'fill-white/15' : 'fill-emerald-100 dark:fill-emerald-950'} />
            <path d={icons[id]} transform="translate(22 18) scale(.83)" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
              className={isApi ? 'stroke-white' : 'stroke-emerald-800 dark:stroke-emerald-300'} />
            <text x="16" y="66" className={`text-[18px] font-bold ${isApi ? 'fill-white' : 'fill-slate-950 dark:fill-slate-50'}`}>{title}</text>
            <text x="16" y="86" className={`text-[13px] ${isApi ? 'fill-emerald-100' : 'fill-slate-600 dark:fill-slate-300'}`}>{detail}</text>
          </g>
        );
      })}
    </svg>
  );
}
