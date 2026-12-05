import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { CrowdCanvas } from "@/components/skiper/skiper39";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";

interface CrowdFooterSectionProps {
  onOpenComingSoon: (payload: ComingSoonPayload) => void;
}

export function CrowdFooterSection({
  onOpenComingSoon,
}: CrowdFooterSectionProps) {
  return (
    <div className="section-spacer">
      {/* Section 8: Crowd stage resting directly on the footer top hairline */}
      <section aria-labelledby="crowd-heading" className="relative">
        <div className="civic-container pb-6 md:pb-8">
          <h2
            id="crowd-heading"
            className="font-display text-[clamp(2rem,4.2vw,3.75rem)] leading-[1.06] tracking-[-0.025em] text-[var(--text)] max-w-[18ch]"
            style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
          >
            Every complaint comes from a person.
          </h2>
        </div>

        <div className="relative h-[220px] sm:h-[280px] md:h-[320px] w-full overflow-hidden">
          {__HAS_ALL_PEEPS__ && (
            <CrowdCanvas
              src="/images/peeps/all-peeps.png"
              rows={15}
              cols={7}
              className="absolute inset-0 h-full w-full"
            />
          )}
        </div>
      </section>

      {/* Footer */}
      <footer
        id="about"
        className="border-t border-[var(--rule-strong)] pt-10 pb-8 md:pt-14 md:pb-10"
      >
        <div className="civic-container">
          <div className="civic-grid gap-y-10 pb-12 md:pb-16">
            {/* Student project statement */}
            <div className="col-span-4 md:col-span-5 space-y-5">
              <CivicVoiceLogo size="sm" showDivider />
              <p className="text-sm leading-relaxed text-[var(--muted)] max-w-[44ch]">
                Civic Voice is a student project. It is not an official
                government website and is not affiliated with CPGRAMS or any
                government body.
              </p>
            </div>

            {/* Links */}
            <div className="col-span-2 md:col-start-7 md:col-span-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                Explore
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--text)]">
                <li>
                  <a
                    href="#how-it-works"
                    className="hover:text-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    How it works
                  </a>
                </li>
                <li>
                  <a
                    href="#departments"
                    className="hover:text-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    Departments
                  </a>
                </li>
                <li>
                  <a
                    href="#try-it"
                    className="hover:text-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    Try it
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenComingSoon({
                        actionLabel: "File a complaint",
                        targetPath: "/file",
                      })
                    }
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    File a complaint
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenComingSoon({
                        actionLabel: "Sign in",
                        targetPath: "/sign-in",
                      })
                    }
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    Sign in
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenComingSoon({
                        actionLabel: "See all 40 departments",
                        targetPath: "/departments",
                      })
                    }
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    See all 40
                  </button>
                </li>
              </ul>
            </div>

            {/* Credits */}
            <div className="col-span-2 md:col-start-10 md:col-span-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                Credits
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--muted)] leading-relaxed">
                <li>
                  Interactive primitives by{" "}
                  <a
                    href="https://skiper-ui.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)]"
                  >
                    Skiper UI
                  </a>
                </li>
                <li>
                  Crowd illustrations by{" "}
                  <a
                    href="https://www.openpeeps.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:text-[var(--accent)]"
                  >
                    Open Peeps
                  </a>
                </li>
                <li>Typeset in Fraunces &amp; Inter.</li>
              </ul>
            </div>
          </div>

          {/* Giant wordmark */}
          <div className="border-t border-[var(--rule)] pt-6 md:pt-8 select-none overflow-hidden">
            <p
              aria-hidden="true"
              className="font-display text-[clamp(3.25rem,13vw,11rem)] leading-[0.88] tracking-[-0.04em] whitespace-nowrap"
              style={{ fontVariationSettings: '"opsz" 144, "wght" 500' }}
            >
              <span className="text-[var(--text)]">Civic </span>
              <span className="text-[var(--accent)]">Voice</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
