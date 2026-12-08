import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Landmark,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { CivicVoiceLogo } from "@/components/CivicVoiceLogo";
import { PrimaryButton } from "@/components/PrimaryButton";
import { getDepartments } from "@/lib/api";

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<string[] | null>(null);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setHasError(false);

    getDepartments()
      .then((data) => {
        if (isActive) setDepartments(data);
      })
      .catch(() => {
        if (isActive) setHasError(true);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [retryCount]);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredDepartments = (departments ?? []).reduce<
    { name: string; index: number }[]
  >((matches, name, index) => {
    if (name.toLocaleLowerCase().includes(normalizedSearch)) {
      matches.push({ name, index });
    }
    return matches;
  }, []);

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div aria-hidden="true" className="paper-grain-overlay" />

      <header className="relative z-10 border-b border-[var(--rule)] py-4 md:py-5">
        <div className="civic-container flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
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
            <div className="col-span-4 md:col-start-2 md:col-span-10">
              <section aria-labelledby="departments-heading">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="max-w-3xl">
                    <h1
                      id="departments-heading"
                      className="font-display text-[clamp(2.25rem,4.6vw,4rem)] leading-[1.04] tracking-[-0.03em] text-[var(--text)]"
                      style={{
                        fontVariationSettings: '"opsz" 144, "wght" 450',
                      }}
                    >
                      Government Departments
                    </h1>
                    <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                      All central government ministries and departments you can
                      file complaints against
                    </p>
                  </div>

                  {!isLoading && !hasError && departments && (
                    <span className="inline-flex w-fit shrink-0 items-center rounded-full border border-[var(--rule-strong)] bg-[var(--tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)]">
                      {departments.length}{" "}
                      {departments.length === 1 ? "department" : "departments"}
                    </span>
                  )}
                </div>
              </section>

              {isLoading ? (
                <div
                  className="mt-12 flex min-h-48 items-center justify-center gap-3 border-y border-[var(--rule)] text-sm text-[var(--muted)]"
                  role="status"
                  aria-live="polite"
                >
                  <LoaderCircle
                    className="h-5 w-5 animate-spin text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <span>Loading departments...</span>
                </div>
              ) : hasError ? (
                <div
                  className="mt-12 flex min-h-48 flex-col items-center justify-center border-y border-[var(--rule)] px-5 py-10 text-center"
                  role="alert"
                >
                  <AlertCircle
                    className="h-6 w-6 text-[var(--accent)]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-display text-xl text-[var(--text)]">
                    Departments could not be loaded
                  </p>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Please check your connection and try again.
                  </p>
                  <PrimaryButton
                    onClick={() => setRetryCount((count) => count + 1)}
                    className="mt-5"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry
                  </PrimaryButton>
                </div>
              ) : (
                <>
                  <section
                    aria-label="Search departments"
                    className="mt-10 md:mt-12"
                  >
                    <label className="sr-only" htmlFor="department-search">
                      Search departments by name
                    </label>
                    <div className="flex min-h-14 items-center gap-3 border border-[var(--rule-strong)] bg-[var(--surface)] px-4 transition-colors focus-within:border-[var(--accent)] sm:px-5">
                      <Search
                        className="h-5 w-5 shrink-0 text-[var(--muted)]"
                        aria-hidden="true"
                      />
                      <input
                        id="department-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search departments..."
                        className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch("")}
                          aria-label="Clear search"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p
                      className="mt-3 text-xs text-[var(--muted)]"
                      aria-live="polite"
                    >
                      {filteredDepartments.length}{" "}
                      {filteredDepartments.length === 1
                        ? "department"
                        : "departments"}{" "}
                      found
                    </p>
                  </section>

                  {filteredDepartments.length > 0 ? (
                    <section
                      aria-label="Government departments"
                      className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3"
                    >
                      {filteredDepartments.map(({ name, index }) => (
                        <article
                          key={`${name}-${index}`}
                          className="group flex min-h-40 flex-col justify-between border border-[var(--rule)] bg-[var(--surface)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--rule-strong)] hover:shadow-sm sm:p-6"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <Landmark
                              className="h-5 w-5 shrink-0 text-[var(--muted)] transition-colors group-hover:text-[var(--accent)]"
                              aria-hidden="true"
                            />
                          </div>
                          <h2
                            className="mt-6 font-display text-lg leading-snug tracking-[-0.015em] text-[var(--text)]"
                            style={{
                              fontVariationSettings: '"opsz" 48, "wght" 430',
                            }}
                          >
                            {name}
                          </h2>
                        </article>
                      ))}
                    </section>
                  ) : (
                    <div className="mt-6 flex min-h-48 items-center justify-center border-y border-[var(--rule)] px-5 text-center">
                      <p className="font-display text-lg text-[var(--muted)]">
                        No departments found for your search
                      </p>
                    </div>
                  )}
                </>
              )}

              <footer className="mt-12 border-t border-[var(--rule)] pt-6 md:mt-16">
                <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                  Data sourced from CPGRAMS — Government of India grievance
                  portal
                </p>
              </footer>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
