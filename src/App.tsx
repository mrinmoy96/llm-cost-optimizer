const principles = [
  { number: '01', title: 'Measure the baseline', detail: 'Start with the model and token volume you already pay for.' },
  { number: '02', title: 'Find safe alternatives', detail: 'Compare task-fit and quality tiers before recommending a downgrade.' },
  { number: '03', title: 'Apply savings once', detail: 'Calculate caching, batch, and routing in a documented order.' },
];

export default function App() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <a className="text-lg font-semibold tracking-tight" href="#top">meterline<span className="text-cyan-400">.</span></a>
        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">LLM Cost Optimizer</span>
      </nav>
      <section id="top" className="mx-auto max-w-6xl px-6 pb-20 pt-16">
        <p className="mb-5 text-sm font-medium uppercase tracking-[0.22em] text-cyan-300">Make every token work harder</p>
        <h1 className="max-w-4xl text-5xl font-semibold leading-tight tracking-tight sm:text-6xl">
          Stop overpaying for <span className="text-cyan-300">AI inference.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          A transparent cost review for your LLM workloads. See where model choice, repeated prompts,
          and flexible processing could reduce your monthly bill.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <span className="rounded-lg bg-cyan-300 px-5 py-3 font-semibold text-slate-950">Day 1 foundation ready</span>
          <span className="rounded-lg border border-slate-700 px-5 py-3 text-slate-300">Calculator arrives on Day 2</span>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 md:grid-cols-3">
        {principles.map((item) => (
          <article key={item.number} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <p className="text-sm text-cyan-300">{item.number}</p>
            <h2 className="mt-4 text-xl font-semibold">{item.title}</h2>
            <p className="mt-3 leading-7 text-slate-400">{item.detail}</p>
          </article>
        ))}
      </section>
      <footer className="border-t border-slate-800 px-6 py-6 text-center text-sm text-slate-500">
        Estimates are indicative only. Final savings depend on workload quality, provider terms, and actual usage.
      </footer>
    </main>
  );
}
