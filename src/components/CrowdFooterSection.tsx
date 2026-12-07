import { useNavigate } from "react-router-dom";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { CrowdCanvas } from "@/components/skiper/skiper39";
import { useAuth } from "@/context/AuthContext";
import type { ComingSoonPayload } from "@/components/ComingSoonModal";
import { DEPARTMENT_COUNT } from "@/data/departments";

interface CrowdFooterSectionProps {
  onOpenComingSoon?: (payload: ComingSoonPayload) => void;
}

export function CrowdFooterSection({
  onOpenComingSoon: _onOpenComingSoon,
}: CrowdFooterSectionProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  return (
    <div className="section-spacer min-h-[100svh] border-t border-[var(--rule)] bg-[var(--bg)] flex flex-col justify-end pt-16 md:pt-24">
      {/* Section 8: Closing human statement + Crowd walking directly on the footer top hairline */}
      <section aria-labelledby="crowd-heading" className="relative flex-1 flex flex-col justify-between">
        <div className="civic-container pb-6 md:pb-8">
          <div className="civic-grid items-end gap-y-8">
            <div className="col-span-4 md:col-span-8">
              <h2
                id="crowd-heading"
                className="font-display text-[clamp(2.25rem,4.6vw,4.25rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)] max-w-[16ch]"
                style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
              >
                Every complaint comes from a person.
              </h2>
            </div>

            <div className="col-span-4 md:col-start-9 md:col-span-4 flex flex-col sm:flex-row md:flex-col lg:flex-row md:items-start lg:items-center gap-4 md:justify-end">
              <PrimaryButton
                type="button"
                onClick={() => navigate("/file")}
              >
                File a complaint
              </PrimaryButton>
              <a
                href="#how-it-works"
                className="text-sm font-medium text-[var(--text)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-[var(--accent)] hover:text-[var(--accent)] transition-colors py-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
              >
                See how it works
              </a>
            </div>
          </div>
        </div>

        {__HAS_ALL_PEEPS__ && (
          <div className="relative h-[230px] sm:h-[260px] md:h-[290px] w-full overflow-hidden">
            <CrowdCanvas
              src="/images/peeps/all-peeps.png"
              rows={15}
              cols={7}
              className="absolute inset-0 h-full w-full dark:[filter:drop-shadow(0_0_0.75px_rgba(236,235,243,0.58))]"
            />
          </div>
        )}
      </section>

      {/* Footer */}
      <footer
        id="about"
        className="border-t border-[var(--rule-strong)] pt-10 pb-8 md:pt-12 md:pb-10"
      >
        <div className="civic-container">
          <div className="civic-grid gap-y-10 pb-10 md:pb-12">
            {/* Student project statement */}
            <div className="col-span-4 md:col-span-5 space-y-5">
              <CivicVoiceLogo size="sm" showDivider />
              <p className="text-sm leading-relaxed text-[var(--muted)] max-w-[44ch]">
                Civic Voice is a student project. It is not an official
                government website and is not affiliated with CPGRAMS or any
                government body.
              </p>
            </div>

            {/* Sections */}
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
                    onClick={() => navigate("/analytics")}
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    Model analytics
                  </button>
                </li>
                <li>
                  <a
                    href="https://github.com/Shashank531/CIVIC-VOICE"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[var(--accent)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    GitHub repo
                  </a>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="col-span-2 md:col-start-10 md:col-span-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                Complaints
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--text)]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("/file")}
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    File a complaint
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate(user ? "/dashboard" : "/sign-in")}
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    {user ? `Dashboard (${user.user_code})` : "Sign in"}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("/departments")}
                    className="hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-sm"
                  >
                    See all {DEPARTMENT_COUNT}
                  </button>
                </li>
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
