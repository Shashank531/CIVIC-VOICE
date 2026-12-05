import { useState } from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { Header } from "@/components/Header";
import { HeroSection } from "@/components/HeroSection";
import { ProblemSection } from "@/components/ProblemSection";
import { StorySection } from "@/components/StorySection";
import { AnswerSlipSection } from "@/components/AnswerSlipSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { DepartmentsSection } from "@/components/DepartmentsSection";
import { TryItSection } from "@/components/TryItSection";
import { CrowdFooterSection } from "@/components/CrowdFooterSection";
import {
  ComingSoonModal,
  type ComingSoonPayload,
} from "@/components/ComingSoonModal";

export default function App() {
  const [comingSoon, setComingSoon] = useState<ComingSoonPayload | null>(null);

  return (
    <ThemeProvider>
      <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div aria-hidden="true" className="paper-grain-overlay" />

        <Header onOpenComingSoon={setComingSoon} />

        <main id="main-content" tabIndex={-1} className="outline-none">
          <HeroSection onOpenComingSoon={setComingSoon} />
          <ProblemSection />
          <StorySection />
          <AnswerSlipSection />
          <HowItWorksSection />
          <DepartmentsSection onOpenComingSoon={setComingSoon} />
          <TryItSection onOpenComingSoon={setComingSoon} />
          <CrowdFooterSection onOpenComingSoon={setComingSoon} />
        </main>

        <ComingSoonModal
          payload={comingSoon}
          onClose={() => setComingSoon(null)}
        />
      </div>
    </ThemeProvider>
  );
}
