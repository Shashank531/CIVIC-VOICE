import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Lenis from "lenis";
import ResultsPage from "@/pages/ResultsPage";
import DepartmentsPage from "@/pages/DepartmentsPage";
import AboutPage from "@/pages/AboutPage";
import SignInPage from "@/pages/SignInPage";
import FileComplaintPage from "@/pages/FileComplaintPage";
import DashboardPage from "@/pages/DashboardPage";
import AnalyticsPage from "@/pages/AnalyticsPage";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { Header } from "@/components/Header";
import { BackgroundAudioControl } from "@/components/BackgroundAudioControl";
import { CustomCursor } from "@/components/CustomCursor";
import { HeroSection } from "@/components/HeroSection";
import { ProblemSection } from "@/components/ProblemSection";
import { StorySection } from "@/components/StorySection";
import { AnswerSlipSection } from "@/components/AnswerSlipSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { DepartmentsSection } from "@/components/DepartmentsSection";
import {
  TryItSection,
  type TryDraftPreset,
} from "@/components/TryItSection";
import type { Department } from "@/data/departments";
import { CrowdFooterSection } from "@/components/CrowdFooterSection";
import {
  ComingSoonModal,
  type ComingSoonPayload,
} from "@/components/ComingSoonModal";
import {
  WebGLErrorBoundary,
  detectWebGLSupport,
} from "@/components/three/WebGLErrorBoundary";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "@/hooks/useMediaPreferences";
import { gsap, ScrollTrigger, scrollVelocityStore } from "@/lib/scrollSetup";

const CivicSceneCanvas = lazy(
  () => import("@/components/three/CivicSceneCanvas"),
);

function CivicVoicePage() {
  const { theme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile(768);
  const [webglOk, setWebglOk] = useState(detectWebGLSupport);
  const [sceneReady, setSceneReady] = useState(false);
  const [comingSoon, setComingSoon] = useState<ComingSoonPayload | null>(null);
  const [tryDraft, setTryDraft] = useState<TryDraftPreset | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const enable3D = webglOk && !reducedMotion;

  useEffect(() => {
    if (reducedMotion) {
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", (e: Lenis) => {
      scrollVelocityStore.velocity = e.velocity;
      ScrollTrigger.update();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const handleJumpTo = (target: string | number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target);
    } else if (typeof target === "number") {
      window.scrollTo({ top: target, behavior: "smooth" });
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleTryDepartment = (dept: Department) => {
    setTryDraft((prev) => ({
      text: `Issue regarding ${dept.name}: ${dept.description.charAt(0).toLowerCase()}${dept.description.slice(1)}`,
      deptId: dept.id,
      key: (prev?.key ?? 0) + 1,
    }));
    handleJumpTo("#try-it");
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Subtle paper grain overlay */}
      <div aria-hidden="true" className="paper-grain-overlay" />

      {/* Single lazy-loaded R3F Canvas behind HTML text */}
      {enable3D && (
        <WebGLErrorBoundary onError={() => setWebglOk(false)}>
          <Suspense fallback={null}>
            <CivicSceneCanvas
              isDark={theme === "dark"}
              isMobile={isMobile}
              onReady={() => setSceneReady(true)}
              onWebGLError={() => setWebglOk(false)}
            />
          </Suspense>
        </WebGLErrorBoundary>
      )}

      <Header onOpenComingSoon={setComingSoon} />

      <main id="main-content" tabIndex={-1} className="relative z-10 outline-none">
        <HeroSection
          onOpenComingSoon={setComingSoon}
          showStaticSheet={!enable3D || !sceneReady}
        />
        <ProblemSection />
        <StorySection enable3D={enable3D} onJumpTo={handleJumpTo} />
        <AnswerSlipSection />
        <HowItWorksSection />
        <DepartmentsSection
          onOpenComingSoon={setComingSoon}
          onTryDepartment={handleTryDepartment}
        />
        <TryItSection
          enable3D={enable3D}
          draftPreset={tryDraft}
          onOpenComingSoon={setComingSoon}
        />
        <CrowdFooterSection onOpenComingSoon={setComingSoon} />
      </main>

      <ComingSoonModal
        payload={comingSoon}
        onClose={() => setComingSoon(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<CivicVoicePage />} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/file" element={<FileComplaintPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
          <BackgroundAudioControl />
          <CustomCursor />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
