import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileCheck,
  GraduationCap,
  MessageSquare,
  Navigation,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";

const WHAT_WE_DO_CARDS = [
  {
    title: "Understands Your Complaint",
    Icon: MessageSquare,
    text: "You type your complaint in plain English or Hinglish. Our NLP pipeline reads it, understands the meaning, extracts key details like locations, dates and urgency signals.",
  },
  {
    title: "Routes It Correctly",
    Icon: Navigation,
    text: "Machine learning models trained on real Indian grievance data automatically identify which central government ministry should handle your complaint — no manual routing needed.",
  },
  {
    title: "Shows You What To Expect",
    Icon: FileCheck,
    text: "You get the urgency level of your complaint, an expected resolution timeline, and the relevant government policy that applies to your issue — all in plain language.",
  },
] as const;

const TECHNICAL_STEPS = [
  {
    numeral: "01",
    title: "NLP Preprocessing",
    description:
      "Your complaint is tokenized, cleaned and analyzed using NLTK and SpaCy. Named entities like locations and dates are extracted automatically.",
  },
  {
    numeral: "02",
    title: "Feature Engineering",
    description:
      "Text is converted into numerical features using TF-IDF, Bag of Words and custom linguistic features including POS tag distributions and urgency signals.",
  },
  {
    numeral: "03",
    title: "ML Classification",
    description:
      "Three separate machine learning models predict the department, urgency level and resolution time. Models were trained on the CPGRAMS grievance dataset.",
  },
  {
    numeral: "04",
    title: "Policy Summarization",
    description:
      "Relevant government policy sentences are extracted using TF-IDF cosine similarity and shown to you in plain English.",
  },
] as const;

const TECH_GROUPS = [
  {
    label: "Frontend",
    items: ["React", "TypeScript", "Tailwind CSS", "Vite"],
  },
  {
    label: "Backend",
    items: ["FastAPI", "Python"],
  },
  {
    label: "NLP",
    items: ["NLTK", "SpaCy"],
  },
  {
    label: "ML",
    items: ["Scikit-learn", "TextBlob"],
  },
  {
    label: "Dataset",
    items: ["CPGRAMS (Government of India)"],
  },
] as const;

export default function AboutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      {/* Minimal editorial header */}
      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5">
        <div className="civic-container flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <CivicVoiceLogo size="sm" />
        </div>
      </header>

      <main className="relative z-10 py-10 md:py-16">
        <div className="civic-container">
          <div className="civic-grid">
            <div className="col-span-4 md:col-start-2 md:col-span-10 space-y-16 md:space-y-20">
              {/* SECTION A — Header */}
              <section
                aria-labelledby="about-heading"
                className="border-b border-[var(--rule)] pb-10 space-y-4"
              >
                <h1
                  id="about-heading"
                  className="font-display text-[clamp(2.25rem,4.8vw,4.25rem)] leading-[1.03] tracking-[-0.03em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 144, "wght" 450' }}
                >
                  About Civic Voice
                </h1>
                <p className="text-base sm:text-lg leading-relaxed text-[var(--muted)] max-w-[52ch]">
                  An intelligent grievance routing system for Indian citizens
                </p>
              </section>

              {/* SECTION B — What We Do */}
              <section aria-labelledby="what-we-do-heading" className="space-y-6">
                <h2
                  id="what-we-do-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.025em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                >
                  What This System Does
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
                  {WHAT_WE_DO_CARDS.map(({ title, Icon, text }) => (
                    <article
                      key={title}
                      className="flex flex-col justify-between border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-7"
                    >
                      <div>
                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--tint)]/55 text-[var(--accent)]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <h3
                          className="mt-5 font-display text-xl leading-snug tracking-[-0.015em] text-[var(--text)]"
                          style={{
                            fontVariationSettings: '"opsz" 72, "wght" 470',
                          }}
                        >
                          {title}
                        </h3>
                      </div>

                      <p className="mt-3 text-sm leading-[1.65] text-[var(--muted)]">
                        {text}
                      </p>
                    </article>
                  ))}
                </div>
              </section>

              {/* SECTION C — How It Works (Technical) */}
              <section aria-labelledby="tech-how-heading" className="space-y-6">
                <h2
                  id="tech-how-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.025em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                >
                  How It Works
                </h2>

                <ol className="divide-y divide-[var(--rule)] border-y border-[var(--rule-strong)] bg-[var(--surface)]">
                  {TECHNICAL_STEPS.map((step) => (
                    <li
                      key={step.numeral}
                      className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 px-6 py-6 sm:px-8"
                    >
                      <div className="md:col-span-4 flex items-baseline gap-3">
                        <span className="font-mono text-xs font-medium tracking-[0.12em] text-[var(--accent)]">
                          {step.numeral}
                        </span>
                        <h3
                          className="font-display text-xl leading-snug tracking-[-0.015em] text-[var(--text)]"
                          style={{
                            fontVariationSettings: '"opsz" 72, "wght" 470',
                          }}
                        >
                          {step.title}
                        </h3>
                      </div>

                      <p className="md:col-span-8 text-sm sm:text-[0.9375rem] leading-[1.65] text-[var(--muted)]">
                        {step.description}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {/* SECTION D — Tech Stack */}
              <section aria-labelledby="built-with-heading" className="space-y-6">
                <h2
                  id="built-with-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.025em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                >
                  Built With
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
                  {TECH_GROUPS.map((group) => (
                    <div
                      key={group.label}
                      className="border border-[var(--rule-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-3"
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
                        {group.label}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {group.items.map((item) => (
                          <span
                            key={item}
                            className="inline-flex items-center rounded-full border border-[var(--rule-strong)] bg-[var(--bg)]/60 px-3 py-1 text-xs font-medium text-[var(--text)]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* SECTION E — Academic Context */}
              <section aria-labelledby="academic-heading" className="space-y-6">
                <h2
                  id="academic-heading"
                  className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.025em] text-[var(--text)]"
                  style={{ fontVariationSettings: '"opsz" 96, "wght" 460' }}
                >
                  Academic Project
                </h2>

                <article className="border border-[var(--rule-strong)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--tint)]/55 text-[var(--accent)]">
                      <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <p
                      className="font-display text-lg sm:text-xl leading-relaxed tracking-[-0.015em] text-[var(--text)] max-w-[60ch]"
                      style={{
                        fontVariationSettings: '"opsz" 48, "wght" 430',
                      }}
                    >
                      This system was built as a capstone project combining
                      Feature Engineering and Natural Language Processing. It
                      demonstrates how NLP preprocessing, feature engineering and
                      machine learning can solve a real civic problem for Indian
                      citizens.
                    </p>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--rule)] pt-5 text-sm">
                    <div>
                      <dt className="text-xs uppercase tracking-[0.1em] text-[var(--muted)]">
                        Course
                      </dt>
                      <dd className="mt-1 font-medium text-[var(--text)]">
                        Feature Engineering + NLP
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-[0.1em] text-[var(--muted)]">
                        Program
                      </dt>
                      <dd className="mt-1 font-medium text-[var(--text)]">
                        BTech + MBA (AI/ML) — 3rd Year
                      </dd>
                    </div>
                  </dl>
                </article>
              </section>

              {/* SECTION F — Footer row */}
              <footer className="border-t border-[var(--rule)] pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <PrimaryButton
                  type="button"
                  onClick={() => navigate("/#try-it")}
                  className="w-full sm:w-auto"
                >
                  Try It Now
                </PrimaryButton>

                <p className="text-xs text-[var(--muted)] sm:text-right">
                  Data sourced from CPGRAMS — Government of India
                </p>
              </footer>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
