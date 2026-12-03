import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { LoadingState } from '../../../components/feedback';
import { useLearnText } from '../text';
import { hasLab, type LabLessonSlug } from './registry';

const LABS: Record<LabLessonSlug, LazyExoticComponent<ComponentType>> = {
  'complexity-and-binary-search': lazy(() => import('./BinarySearchLab')),
  'stacks-queues-bfs': lazy(() => import('./BfsLab')),
  'processes-threads-scheduling': lazy(() => import('./SchedulerLab')),
  'layers-and-addressing': lazy(() => import('./SubnetLab')),
  'tcp-udp-dns': lazy(() => import('./TcpLab')),
  'select-where-order-by': lazy(() => import('./SqlLab')),
};

/** The lesson's interactive lab, or nothing when the lesson has none. */
export function LessonLab({ slug }: { slug: string }) {
  const text = useLearnText();
  if (!hasLab(slug)) {
    return null;
  }
  const Lab = LABS[slug];
  return (
    <div id="lab" className="mt-12 scroll-mt-24">
      <Suspense fallback={<LoadingState label={text.lab.eyebrow} />}>
        <Lab />
      </Suspense>
    </div>
  );
}
