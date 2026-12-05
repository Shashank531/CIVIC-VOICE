export function ProblemSection() {
  return (
    <section
      aria-labelledby="problem-heading"
      className="section-spacer min-h-[100svh] md:min-h-[120vh] flex items-center"
    >
      <div className="civic-container">
        <div className="civic-grid">
          <div className="col-span-4 md:col-start-2 md:col-span-10">
            <h2 id="problem-heading" className="sr-only">
              The problem with filing a complaint
            </h2>
            <div
              className="font-display text-[clamp(2.125rem,4.6vw,4.25rem)] leading-[1.12] tracking-[-0.025em] text-[var(--text)] max-w-[24ch]"
              style={{
                fontVariationSettings: '"opsz" 144, "wght" 430',
              }}
            >
              <p>You file a complaint.</p>
              <p className="my-10 md:my-16 text-[var(--accent)]">
                Then silence.
              </p>
              <p>
                Who has it? Is it urgent? How long should you wait?
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
