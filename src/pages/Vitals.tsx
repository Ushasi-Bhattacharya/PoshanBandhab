import { Link } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import PageHeading from '@/components/features/PageHeading';

export default function Vitals() {
  return (
    <>
      <PageHeading
        title="Your vitals workspace."
        description="A dedicated space for health measurements. Vitals tracking is not configured yet."
        eyebrow="Vitals"
      />
      <section className="panel p-6" aria-labelledby="vitals-status">
        <HeartPulse size={28} className="text-primary" aria-hidden="true" />
        <h2 id="vitals-status" className="section-title mt-4">Tracking not yet available</h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
          This page does not record vital measurements. You can continue logging sleep,
          activity and reflections in your wellness journal, or review planned meal nutrition.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/journal" className="btn-secondary">Open wellness journal</Link>
          <Link to="/nutrition" className="btn-secondary">View nutrition insights</Link>
        </div>
      </section>
    </>
  );
}
