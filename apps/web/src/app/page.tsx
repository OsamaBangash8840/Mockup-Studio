import { NewCaptureForm } from '@/components/NewCaptureForm';
import { ProjectGrid } from '@/components/ProjectGrid';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-[1400px] px-6">
      <section className="mx-auto max-w-2xl pb-16 pt-20 text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">Mockups from any URL.</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-zinc-500">
          Paste a link. We capture desktop, tablet and mobile screens, then you frame them in clean device mockups.
        </p>
        <div className="mt-10 text-left">
          <NewCaptureForm />
        </div>
      </section>

      <section className="border-t border-zinc-100 py-12">
        <ProjectGrid />
      </section>
    </div>
  );
}
