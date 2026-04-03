import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import {
  BarChart3,
  Video,
  Globe,
  ArrowRight,
  CheckCircle2,
  X,
  ShieldCheck,
  TrendingUp,
  Brain,
  Layout,
  MessageSquare,
  ChevronRight,
  Sparkles,
  Loader2
} from 'lucide-react';
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion';
import { buildApiUrl } from "@/lib/api";
import { writeStoredSession, writeAdminSession, resetSessionHeartbeat } from '@/utils/session';
import type { StoredSession } from '@/types/session';
import TutorApplySection from '@/components/tutor/TutorApplySection';
import WaveGallery from '@/components/layout/WaveGallery';
import FeatureGrid from '@/components/layout/FeatureGrid';
import TutorNavbar from '@/components/layout/TutorNavbar';
import TutorFooter from '@/components/layout/TutorFooter';
import FloatingCampusHero from '@/components/layout/FloatingCampusHero';
import { Timeline } from '@/components/ui/timeline';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import PricingSection from '@/components/tutor/PricingSection';
import TutorTypesSection from '@/components/tutor/TutorTypesSection';

// --- 1. TYPES & INTERFACES ---
interface TutorApplication {
  // Step 1: Who You Are
  fullName: string;
  email: string;
  phone: string;
  city: string;
  timezone: string;

  // Step 2: Your Expertise
  expertise_streams: string[];
  expertise_other_text: string;
  years_of_experience: number;
  linkedin_url: string;
  bio: string;

  // Step 3: Your Course Idea
  course_title: string;
  availability: string;
  teaching_formats: string[];
  course_description: string;
  target_audience: string;

  // Step 4: How You'll Earn
  payment_model: 'commission' | 'subscription';
  payout_method: string;
  agreed_to_terms: boolean;

  // Legacy/Compatibility
  headline?: string;
  expertiseArea?: string;
}

const EXPERTISE_STREAMS = ['Tech', 'Business', 'Design', 'Marketing', 'Product', 'Other'];
const TEACHING_FORMATS = ['Live Sessions', 'Recorded Video', '1-on-1 Mentorship', 'Project-based Coaching'];
const PAYOUT_METHODS = ['Bank Transfer', 'UPI', 'PayPal'];
const TIMEZONES = [
  'UTC-05:00 (EST)', 'UTC-08:00 (PST)', 'UTC+00:00 (GMT)', 'UTC+05:30 (IST)', 'UTC+09:00 (JST)'
];
const AVAILABILITY_OPTIONS = ['Full-time', 'Part-time', 'Weekends', 'Flexible'];

const STORAGE_KEY = 'tutor_application_draft';

// --- 2. Description helper (client-safe template) ---
const THEME = {
  bg: 'hsl(var(--background))',      // Clean Light Blue-Gray from system
  primary: 'hsl(var(--primary))',    // Modern Bright Blue from system
  accent: 'hsl(var(--primary))',     // Using Primary for accents
  text: 'hsl(var(--foreground))',    // Deep Navy Text from system
  muted: 'rgba(26, 26, 46, 0.6)',    // Still using a hardcoded alpha for consistency with navy
  card: 'hsl(var(--card))',
  secondaryBg: 'hsl(var(--secondary))' // Soft Blue Overlay from system
};

// --- DESCRIPTION HELPER ---
const generateCourseDescription = async (
  title: string,
  expertise: string,
): Promise<string> => {
  if (!title || !expertise) {
    return "Describe your proposed curriculum, learning objectives, and the skills learners will gain.";
  }

  return [
    `${title} takes learners inside real workflows that ${expertise.toLowerCase()} teams use every day.`,
    "You will define a production-grade project, ship weekly deliverables, and review your work with industry mentors.",
    "By the end, participants graduate with a polished portfolio, repeatable playbooks, and the confidence to lead in their role.",
  ].join(" ");
};

const GrainOverlay = () => (
  <div className="fixed inset-0 pointer-events-none z-[100] opacity-[0.035] will-change-transform"
    style={{
      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3F%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
      mixBlendMode: 'multiply',
      transform: 'translateZ(0)'
    }}
  />
);


const SectionHeader = ({ badge, title, subline, light = false }: { badge?: string; title: React.ReactNode; subline?: string; light?: boolean }) => {
  const containerRef = useRef(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

  const titleString = typeof title === 'string' ? title : '';
  const words = titleString ? titleString.split(' ') : [];

  return (
    <div ref={containerRef} className="mb-12 text-center max-w-4xl mx-auto space-y-4 relative z-10">
      {badge && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={isInView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={`inline-flex items-center gap-2 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.3em] mb-2 shadow-sm border ${light ? 'bg-white/10 text-white border-white/20' : 'bg-[#006BFF]/5 text-[#006BFF] border-[#006BFF]/10'
            }`}
        >
          <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${light ? 'bg-white' : 'bg-[#006BFF]'}`} />
          {badge}
        </motion.div>
      )}

      <h2 className={`text-4xl md:text-7xl font-black mb-4 leading-[1.1] tracking-tighter overflow-hidden ${light ? 'text-white' : 'text-[#1A1A2E]'}`}>
        <AnimatePresence>
          {typeof title === 'string' ? (
            <div className="flex flex-wrap justify-center gap-x-[0.2em]">
              {words.map((word, i) => (
                <span key={i} className="inline-block overflow-hidden pb-1">
                  <motion.span
                    initial={{ y: "100%" }}
                    animate={isInView ? { y: 0 } : {}}
                    transition={{
                      duration: 0.8,
                      delay: i * 0.1,
                      ease: [0.215, 0.61, 0.355, 1],
                    }}
                    className="inline-block"
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8 }}
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>
      </h2>

      {subline && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 0.6 } : {}}
          transition={{ duration: 1, delay: 0.5 }}
          className={`text-sm md:text-base font-medium max-w-2xl mx-auto leading-relaxed ${light ? 'text-white' : 'text-[#1A1A2E]'}`}
        >
          {subline}
        </motion.p>
      )}
    </div>
  );
};

const CursorGlow = () => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
      animate={{
        background: `radial-gradient(600px at ${mousePos.x}px ${mousePos.y}px, rgba(0, 107, 255, 0.04), transparent 80%)`
      }}
    />
  );
};


const FloatingShapes = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden optimize-gpu">
    <motion.div
      animate={{
        y: [0, -20, 0],
        x: [0, 15, 0],
        opacity: [0.03, 0.06, 0.03],
      }}
      transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      className="absolute top-[20%] left-[10%] w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-[#006BFF] to-transparent blur-[80px] will-change-transform"
    />
    <motion.div
      animate={{
        y: [0, 25, 0],
        x: [0, -15, 0],
        opacity: [0.02, 0.05, 0.02],
      }}
      transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      className="absolute bottom-[20%] right-[5%] w-[500px] h-[500px] rounded-full bg-gradient-to-bl from-[#006BFF] to-transparent blur-[100px] will-change-transform"
    />
  </div>
);

const LiquidProgressBar = ({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) => {
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="w-full mb-12 space-y-6">
      <div className="flex justify-between items-end px-2">
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#006BFF]">Mission Progress</span>
          <h3 className="text-2xl font-black text-[#1A1A2E] tracking-tighter">Sequence 0{currentStep} / 0{totalSteps}</h3>
        </div>
        <div className="text-right">
          <span className="text-3xl font-black text-[#1A1A2E] tracking-tighter">{Math.round(progress)}%</span>
        </div>
      </div>

      <div className="relative h-4 w-full bg-[#1A1A2E]/5 rounded-full overflow-hidden border border-[#1A1A2E]/5">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 left-0 bg-[#006BFF] shadow-[0_0_20px_rgba(0,107,255,0.4)]"
        >
          {/* Liquid Wave Effect inside progress bar */}
          <motion.div
            animate={{ x: [-20, 20], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 w-[200%] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-20deg]"
          />
        </motion.div>
      </div>

      <div className="flex justify-between px-2">
        {['Identity', 'Expertise', 'Manifest', 'Financial'].map((label, i) => (
          <div key={label} className="text-center group cursor-pointer">
            <div className={`text-[10px] font-black tracking-[0.1em] transition-colors duration-300 ${i + 1 <= currentStep ? 'text-[#006BFF]' : 'text-slate-300'}`}>
              {label}
            </div>
            <motion.div
              animate={{
                scale: i + 1 === currentStep ? [1, 1.2, 1] : 1,
                backgroundColor: i + 1 <= currentStep ? '#006BFF' : '#E2E8F0'
              }}
              transition={{ duration: 0.5, repeat: i + 1 === currentStep ? Infinity : 0 }}
              className="w-1 h-1 rounded-full mx-auto mt-2"
            />
          </div>
        ))}
      </div>
    </div>
  );
};





// --- REVEAL VARIANTS ---
const revealVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut"
    }
  }
};

// --- 4. MAIN COMPONENT ---
const timelineData = [
  {
    badge: "STEP 01",
    title: "Submit Your Vision",
    description: "Validate real learner demand using platform insights and data signals. Start with a simple course proposal.",
    image: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2070&auto=format&fit=crop"
  },
  {
    badge: "STEP 02",
    title: "Design Your Syllabus",
    description: "Co-create your curriculum with AI-powered guidance and expert feedback to ensure high engagement and retention.",
    image: "https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?q=80&w=2070&auto=format&fit=crop"
  },
  {
    badge: "STEP 03",
    title: "Onboarding & QA",
    description: "Go through our streamlined quality verification to ensure your content meets the platform's premium standards.",
    image: "https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=2070&auto=format&fit=crop"
  },
  {
    badge: "STEP 04",
    title: "Launch & Monetize",
    description: "Go live and start earning. Track your performance with real-time analytics and automated student feedback loops.",
    image: "https://images.unsplash.com/photo-1553729459-efe14ef6055d?q=80&w=2070&auto=format&fit=crop"
  }
];

const initialFormState: TutorApplication = {
  fullName: "",
  email: "",
  phone: "",
  city: "",
  timezone: TIMEZONES[3], // IST default
  expertise_streams: [],
  expertise_other_text: "",
  years_of_experience: 0,
  linkedin_url: "",
  bio: "",
  course_title: "",
  availability: "Flexible",
  teaching_formats: [],
  course_description: "",
  target_audience: "",
  payment_model: 'commission',
  payout_method: "Bank Transfer",
  agreed_to_terms: false,
};

const MagneticButton = ({ children, className, onClick, ...props }: any) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const { left, top, width, height } = ref.current!.getBoundingClientRect();
    const x = (clientX - (left + width / 2)) * 0.35;
    const y = (clientY - (top + height / 2)) * 0.35;
    setPosition({ x, y });
  };

  const handleMouseLeave = () => {
    setPosition({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: position.x, y: position.y }}
      transition={{ type: "spring", stiffness: 150, damping: 15, mass: 0.1 }}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
};

const BecomeTutor: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<TutorApplication>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { ...initialFormState };
    try {
      const parsed = JSON.parse(saved);
      // Merge and ensure arrays
      const merged = { ...initialFormState, ...parsed };
      if (!Array.isArray(merged.expertise_streams)) merged.expertise_streams = [];
      if (!Array.isArray(merged.teaching_formats)) merged.teaching_formats = [];
      return merged;
    } catch (e) {
      return { ...initialFormState };
    }
  });
  const [, setLocation] = useLocation();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeItem, setActiveItem] = useState<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Auto-save to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
  }, [formData]);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
      infinite: false,
    });

    lenisRef.current = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
    };
  }, []);

  // Typewriter state
  const fullText = "Your knowledge can change a career.";
  const [typedText, setTypedText] = useState("");

  const openLoginModal = () => {
    setLoginError(null);
    setShowLoginModal(true);
  };

  const closeLoginModal = () => {
    setShowLoginModal(false);
    setLoginEmail("");
    setLoginPassword("");
    setLoginError(null);
    setIsLoggingIn(false);
  };

  useEffect(() => {
    let index = 0;
    const timer = setInterval(() => {
      setTypedText((prev: string) => fullText.slice(0, index + 1));
      index++;
      if (index === fullText.length) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, []);

  // Scroll Reveal Observer
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.1 });

    const elements = document.querySelectorAll('.reveal');
    elements.forEach((el) => observerRef.current?.observe(el));

    return () => observerRef.current?.disconnect();
  }, []);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;

    setFormData((prev: TutorApplication) => ({
      ...prev,
      [name]: val
    }));
  };

  const handleMultiSelect = (name: keyof TutorApplication, value: string) => {
    setFormData(prev => {
      const current = prev[name] as string[];
      if (current.includes(value)) {
        return { ...prev, [name]: current.filter(v => v !== value) };
      }
      return { ...prev, [name]: [...current, value] };
    });
  };

  const handleAiGenerate = async () => {
    if (!formData.course_title || (formData.expertise_streams.length === 0 && !formData.expertise_other_text)) {
      alert("Please enter a Course Title and select/enter your Expertise first.");
      return;
    }

    setIsGenerating(true);
    try {
      const expertiseLabel = formData.expertise_streams.includes('Other')
        ? formData.expertise_other_text
        : formData.expertise_streams[0];
      const description = await generateCourseDescription(formData.course_title, expertiseLabel);
      setFormData(prev => ({ ...prev, course_description: description }));
    } catch (error) {
      console.error("AI Generation failed", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleTutorLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please enter both email and password.");
      return;
    }

    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const response = await fetch(buildApiUrl("/api/tutors/login"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim().toLowerCase(), password: loginPassword }),
      });
      const contentType = response.headers.get("content-type") ?? "";
      const responseText = await response.text();
      const payload = contentType.includes("application/json")
        ? JSON.parse(responseText)
        : null;

      if (!response.ok) {
        throw new Error(payload?.message ?? "Wrong email or wrong password");
      }

      if (!payload) {
        console.error("Tutor login returned a non-JSON response", {
          url: buildApiUrl("/api/tutors/login"),
          status: response.status,
          contentType,
          preview: responseText.slice(0, 200),
        });
        throw new Error("Login endpoint returned HTML instead of JSON. Check the frontend Docker VITE_API_BASE_URL value.");
      }

      const session: StoredSession = {
        accessToken: payload.session?.accessToken,
        accessTokenExpiresAt: payload.session?.accessTokenExpiresAt,
        refreshToken: payload.session?.refreshToken,
        refreshTokenExpiresAt: payload.session?.refreshTokenExpiresAt,
        sessionId: payload.session?.sessionId,
        role: payload.user?.role,
        userId: payload.user?.id,
        email: payload.user?.email,
        fullName: payload.user?.fullName,
      };

      writeStoredSession(session);
      resetSessionHeartbeat();

      const userPayload = {
        id: payload.user?.id,
        email: payload.user?.email,
        fullName: payload.user?.fullName,
        role: payload.user?.role,
        tutorId: payload.user?.tutorId,
        displayName: payload.user?.displayName,
      };

      localStorage.setItem("user", JSON.stringify(userPayload));
      localStorage.setItem("isAuthenticated", "true");

      if (payload.user?.role === 'admin') {
        writeAdminSession(payload.session?.accessToken, payload.user);
        closeLoginModal();
        setLocation('/admin');
        return;
      }

      closeLoginModal();
      setLocation("/tutors");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Wrong email or wrong password");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));

  const getCourseSuggestions = () => {
    if (formData.expertise_streams.length === 0) return [];
    const stream = formData.expertise_streams[0];
    const suggestions: Record<string, string[]> = {
      'Tech': ['Full-Stack Web Development', 'AI & Machine Learning Foundations', 'Cloud Architecture Masterclass'],
      'Business': ['Strategic Management', 'Digital Marketing Zero to Hero', 'Financial Modeling for Startups'],
      'Design': ['UI/UX Design Essentials', 'Motion Graphics Workshop', 'Brand Identity Design'],
      'Marketing': ['Growth Hacking 101', 'Social Media Strategy', 'B2B Content Marketing'],
      'Product': ['Product Management Level Up', 'Agile & Scrum Practices', 'User Research Methodologies'],
    };
    return suggestions[stream] || [`Advanced ${stream} Concepts`, `The Complete ${stream} Guide`];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 4) {
      nextStep();
      return;
    }

    setSubmitMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/tutor-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(error?.message ?? "Failed to submit tutor application.");
      }

      setIsSubmitted(true);
      localStorage.removeItem(STORAGE_KEY);
      setFormData({ ...initialFormState });
    } catch (error) {
      setSubmitMessage(error instanceof Error ? error.message : "Submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F8FAFF] text-[#1A1A2E] overflow-x-hidden font-sans selection:bg-[#006BFF]/10 selection:text-[#006BFF]">
      <GrainOverlay />
      <CursorGlow />

      <TutorNavbar
        onApply={() => document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' })}
        onLogin={openLoginModal}
      />

      {/* Hero Section */}
      <FloatingCampusHero
        onApply={() => document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' })}
        onLogin={openLoginModal}
      />

      <motion.section
        id="gap"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="scroll-mt-24"
      >
        <WaveGallery />
      </motion.section>

      <div className="relative h-40 w-full -mt-20 mb-[-1px] z-20 pointer-events-none overflow-hidden">
        {/* Layered Liquid Waves */}
        <svg viewBox="0 0 1440 120" className="absolute bottom-[-1px] w-full h-full" preserveAspectRatio="none">
          <motion.path
            initial={{ d: "M0,60 C480,120 960,0 1440,60 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,60 C480,120 960,0 1440,60 L1440,120 L0,120 Z", "M0,60 C480,0 960,120 1440,60 L1440,120 L0,120 Z", "M0,60 C480,120 960,0 1440,60 L1440,120 L0,120 Z"] }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            fill="#E0E7FF"
            fillOpacity="0.4"
          />
          <motion.path
            initial={{ d: "M0,80 C360,20 1080,140 1440,80 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,80 C360,20 1080,140 1440,80 L1440,120 L0,120 Z", "M0,80 C360,140 1080,20 1440,80 L1440,120 L0,120 Z", "M0,80 C360,20 1080,140 1440,80 L1440,120 L0,120 Z"] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            fill="#F8FAFF"
            fillOpacity="0.6"
          />
          <path
            d="M0,100 C480,150 960,50 1440,100 L1440,120 L0,120 Z"
            fill="#F8FAFF"
          />
        </svg>
      </div>


      <motion.section
        id="ecosystem"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={revealVariants}
        className="pt-2 pb-0 relative overflow-hidden scroll-mt-24"
      >
        <FloatingShapes />
        {/* Background Atmosphere */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Subtle Eco-Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: 'radial-gradient(#1A1A2E 0.5px, transparent 0.5px)',
              backgroundSize: '30px 30px',
              maskImage: 'linear-gradient(to bottom, black, transparent)'
            }} />

          {/* Layered Atmospheric Glows (Blobs) */}
          <div className="absolute top-[10%] right-[-10%] w-[800px] h-[800px] bg-[#006BFF]/5 blur-[150px] rounded-full animate-pulse" style={{ animationDuration: '8s' }} />
          <div className="absolute bottom-[20%] left-[-15%] w-[700px] h-[700px] bg-[#006BFF]/10 blur-[120px] rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1000px] h-[1000px] bg-[#006BFF]/5 blur-[160px] rounded-full" />
        </div>

        <div className="max-w-[1400px] mx-auto px-6 md:px-12 relative z-10 mb-0">
          <SectionHeader
            badge="ECOSYSTEM READY"
            title={
              <>
                Why <span className="highlight-premium">teach</span> with us?
              </>
            }
            subline="Experience a living platform that works as hard as you do."
          />
        </div>

        {/* Feature Grid Section */}
        <div className="max-w-[1400px] mx-auto px-6 md:px-12 relative z-10 pb-2">
          <FeatureGrid />
        </div>

      </motion.section>

      <div className="relative h-24 w-full -mt-12 mb-[-1px] z-20 pointer-events-none overflow-hidden">
        {/* Layered Liquid Waves - FeatureGrid Transition */}
        <svg viewBox="0 0 1440 120" className="absolute bottom-[-1px] w-full h-full" preserveAspectRatio="none">
          <motion.path
            initial={{ d: "M0,40 C480,100 960,0 1440,40 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,40 C480,100 960,0 1440,40 L1440,120 L0,120 Z", "M0,40 C480,0 960,100 1440,40 L1440,120 L0,120 Z", "M0,40 C480,100 960,0 1440,40 L1440,120 L0,120 Z"] }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            fill="#E0E7FF"
            fillOpacity="0.3"
          />
          <motion.path
            initial={{ d: "M0,60 C360,10 1080,120 1440,60 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,60 C360,10 1080,120 1440,60 L1440,120 L0,120 Z", "M0,60 C360,120 1080,10 1440,60 L1440,120 L0,120 Z", "M0,60 C360,10 1080,120 1440,60 L1440,120 L0,120 Z"] }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            fill="#F8FAFF"
            fillOpacity="0.5"
          />
          <path
            d="M0,80 C480,130 960,30 1440,80 L1440,120 L0,120 Z"
            fill="#F8FAFF"
          />
        </svg>
      </div>

      <TutorTypesSection />

      <motion.section
        id="process"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        variants={revealVariants}
        className="pt-0 pb-12 relative overflow-hidden bg-[#F8FAFF] scroll-mt-24"
      >
        <FloatingShapes />
        {/* Background Atmosphere for Timeline */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Subtle Eco-Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: 'radial-gradient(#1A1A2E 0.5px, transparent 0.5px)',
              backgroundSize: '30px 30px',
              maskImage: 'linear-gradient(to bottom, black, transparent)'
            }} />

          {/* Layered Sunset Atmospheric Glows */}
          <div className="absolute top-[20%] left-[-15%] w-[800px] h-[800px] bg-[#006BFF]/5 blur-[140px] rounded-full" />
          <div className="absolute bottom-[10%] right-[-10%] w-[900px] h-[900px] bg-[#006BFF]/10 blur-[160px] rounded-full animate-pulse" style={{ animationDuration: '10s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-[1000px] bg-[#006BFF]/5 blur-[180px] rounded-full" />
        </div>
        <Timeline
          data={timelineData}
          badge="STRATEGIC JOURNEY"
          title={
            <>
              How it <span className="highlight-premium">works</span>
            </>
          }
          subline="Your journey to becoming a top-tier tutor starts here. Follow these simple steps to launch your workspace."
        />
      </motion.section>

      <div className="relative h-10 w-full -mt-6 mb-[-1px] z-20 pointer-events-none overflow-hidden">
        {/* Layered Liquid Waves - Timeline to Form Transition */}
        <svg viewBox="0 0 1440 120" className="absolute bottom-[-1px] w-full h-full" preserveAspectRatio="none">
          <motion.path
            initial={{ d: "M0,60 C480,0 960,120 1440,60 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,60 C480,0 960,120 1440,60 L1440,120 L0,120 Z", "M0,60 C480,120 960,0 1440,60 L1440,120 L0,120 Z", "M0,60 C480,0 960,120 1440,60 L1440,120 L0,120 Z"] }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            fill="#F0F4FF"
            fillOpacity="0.3"
          />
          <motion.path
            initial={{ d: "M0,80 C360,140 1080,20 1440,80 L1440,120 L0,120 Z" }}
            animate={{ d: ["M0,80 C360,140 1080,20 1440,80 L1440,120 L0,120 Z", "M0,80 C360,20 1080,140 1440,80 L1440,120 L0,120 Z", "M0,80 C360,140 1080,20 1440,80 L1440,120 L0,120 Z"] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            fill="#F8FAFF"
            fillOpacity="0.6"
          />
          <path
            d="M0,100 C480,50 960,150 1440,100 L1440,120 L0,120 Z"
            fill="#F8FAFF"
          />
        </svg>
      </div>


      <PricingSection />

      <motion.section
        id="apply"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.05 }}
        variants={revealVariants}
        className="py-12 px-6 md:px-12 relative scroll-mt-24 bg-gradient-to-b from-[#F8FAFF] to-[#E0E7FF]/30"
      >
        <div className="max-w-[1000px] mx-auto relative z-10">
          <TutorApplySection>
            {isSubmitted ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-12 text-center"
              >
                <div className="w-20 h-20 bg-[#006BFF] text-white rounded-[24px] flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-blue-500/30">
                  <CheckCircle2 size={32} className="stroke-[3]" />
                </div>
                <h3 className="text-3xl font-black text-[#1A1A2E] tracking-tight mb-4">Application Submitted</h3>
                <p className="text-[#1A1A2E]/60 max-w-md mx-auto mb-8 font-medium">
                  Thank you for applying to Ottolearn. Our academic review team will verify your proposal personally and get back to you within 48 hours.
                </p>
                <MagneticButton
                  type="button"
                  onClick={() => setIsSubmitted(false)}
                  className="px-8 py-3 bg-[#1A1A2E] text-white rounded-xl font-black tracking-wide text-xs hover:bg-[#006BFF] transition-all shadow-xl"
                >
                  Submit Another Proposal
                </MagneticButton>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <LiquidProgressBar currentStep={currentStep} totalSteps={4} />

                <AnimatePresence mode="wait">
                  {currentStep === 1 && (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-2 border-b border-[#1A1A2E]/10 pb-2">
                        <ShieldCheck className="w-4 h-4 text-[#006BFF]" />
                        <h4 className="text-[12px] font-black tracking-widest text-[#006BFF]">Step 1: Who You Are</h4>
                      </div>
                      <div className="grid md:grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Full Name</label>
                          <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} required className="form-premium-input" placeholder="Your legal name" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Email Address</label>
                          <input type="email" name="email" value={formData.email} onChange={handleChange} required className="form-premium-input" placeholder="you@example.com" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Phone Number</label>
                          <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="form-premium-input" placeholder="+1 (555) 000-0000" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">City</label>
                          <input type="text" name="city" value={formData.city} onChange={handleChange} required className="form-premium-input" placeholder="Bangalore, India" />
                        </div>
                        <div className="space-y-1 md:col-span-2">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Timezone</label>
                          <select name="timezone" value={formData.timezone} onChange={handleChange} required className="form-premium-input appearance-none">
                            {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                          </select>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {currentStep === 2 && (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-2 border-b border-[#1A1A2E]/10 pb-2">
                        <Brain className="w-4 h-4 text-[#006BFF]" />
                        <h4 className="text-[12px] font-black tracking-widest text-[#006BFF]">Step 2: Your Expertise</h4>
                      </div>
                      <div className="space-y-6">
                        <div className="space-y-4">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Expertise Streams (Select 1 or more)</label>
                          <div className="flex flex-wrap gap-2">
                            {EXPERTISE_STREAMS.map(stream => (
                              <button
                                key={stream}
                                type="button"
                                onClick={() => handleMultiSelect('expertise_streams', stream)}
                                className={`px-3 py-1.5 rounded-lg border font-bold text-[10px] transition-all ${formData.expertise_streams.includes(stream) ? 'bg-[#006BFF] border-[#006BFF] text-white' : 'border-[#1A1A2E]/10 text-[#1A1A2E] hover:border-[#006BFF]/20'
                                  }`}
                              >
                                {stream}
                              </button>
                            ))}
                          </div>
                        </div>

                        {formData.expertise_streams.includes('Other') && (
                          <div className="space-y-1 animate-in fade-in slide-in-from-top-2">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Please specify expertise</label>
                            <input type="text" name="expertise_other_text" value={formData.expertise_other_text} onChange={handleChange} className="form-premium-input" placeholder="e.g. Bio-Tech, Law, Pottery" />
                          </div>
                        )}

                        <div className="grid md:grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Years of Experience</label>
                            <input type="number" name="years_of_experience" value={formData.years_of_experience} onChange={handleChange} required className="form-premium-input" placeholder="e.g. 5" />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">LinkedIn / Portfolio URL</label>
                            <input type="url" name="linkedin_url" value={formData.linkedin_url} onChange={handleChange} className="form-premium-input" placeholder="https://linkedin.com/in/yourprofile" />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Short Bio</label>
                          <textarea name="bio" rows={4} value={formData.bio} onChange={handleChange} required className="form-premium-input resize-none" placeholder="Briefly describe your background (max 200 characters)" maxLength={200} />
                          <div className="text-right text-[10px] font-bold text-[#1A1A2E]/30">{formData.bio.length} / 200</div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {currentStep === 3 && (
                    <motion.div
                      key="step3"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-2 border-b border-[#1A1A2E]/10 pb-2">
                        <Layout className="w-4 h-4 text-[#006BFF]" />
                        <h4 className="text-[12px] font-black tracking-widest text-[#006BFF]">Step 3: Your Course Idea</h4>
                      </div>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Proposed Course Title</label>
                          <input type="text" name="course_title" value={formData.course_title} onChange={handleChange} required className="form-premium-input" placeholder="e.g. Advanced RAG Architectures" />
                          <div className="flex flex-wrap gap-2">
                            {getCourseSuggestions().map(suggestion => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, course_title: suggestion }))}
                                className="text-[10px] font-bold px-3 py-1 bg-[#006BFF]/5 text-[#006BFF] rounded-full hover:bg-[#006BFF]/10 transition-colors"
                              >
                                + {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">General Availability</label>
                            <select name="availability" value={formData.availability} onChange={handleChange} required className="form-premium-input appearance-none">
                              {AVAILABILITY_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Preferred Format</label>
                            <div className="flex flex-wrap gap-2">
                              {TEACHING_FORMATS.map(fmt => (
                                <button
                                  key={fmt}
                                  type="button"
                                  onClick={() => handleMultiSelect('teaching_formats', fmt)}
                                  className={`text-[10px] px-3 py-1.5 rounded-lg border font-bold transition-all ${formData.teaching_formats.includes(fmt) ? 'bg-[#1A1A2E] border-[#1A1A2E] text-white' : 'border-[#1A1A2E]/10 text-[#1A1A2E]'
                                    }`}
                                >
                                  {fmt}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex justify-between items-center px-1">
                            <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40">Course Description</label>
                            <MagneticButton type="button" onClick={handleAiGenerate} disabled={isGenerating} className="flex items-center gap-2 text-xs font-black text-[#006BFF] hover:text-[#E64833] disabled:opacity-50 transition-colors tracking-widest bg-[#006BFF]/5 px-3 py-1 rounded-full">
                              {isGenerating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                              {isGenerating ? 'Thinking...' : 'AI Assist'}
                            </MagneticButton>
                          </div>
                          <div className="relative">
                            <textarea name="course_description" rows={3} value={formData.course_description} onChange={handleChange} required className="form-premium-input resize-none" placeholder="Detailed syllabus/overview..." />
                            <AnimatePresence>
                              {isGenerating && (
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="absolute inset-0 bg-[#006BFF]/10 backdrop-blur-[2px] rounded-xl overflow-hidden pointer-events-none"
                                >
                                  <motion.div
                                    animate={{
                                      y: ["0%", "100%", "0%"],
                                    }}
                                    transition={{
                                      duration: 2,
                                      repeat: Infinity,
                                      ease: "linear"
                                    }}
                                    className="absolute inset-x-0 h-[2px] bg-[#006BFF] shadow-[0_0_15px_#006BFF]"
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Target Audience</label>
                          <textarea name="target_audience" rows={2} value={formData.target_audience} onChange={handleChange} required className="form-premium-input resize-none" placeholder="Describe your ideal student..." />
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {currentStep === 4 && (
                    <motion.div
                      key="step4"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-2 border-b border-[#1A1A2E]/10 pb-2">
                        <TrendingUp className="w-4 h-4 text-[#006BFF]" />
                        <h4 className="text-[12px] font-black tracking-widest text-[#006BFF]">Step 4: How You'll Earn</h4>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Payment Model</label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { id: 'commission', label: 'Commission Model', sub: 'Keep 70%' },
                              { id: 'subscription', label: 'Subscription Model', sub: 'Keep 80% + fee' }
                            ].map(model => (
                              <button
                                key={model.id}
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, payment_model: model.id as any }))}
                                className={`p-2 rounded-xl border text-left transition-all ${formData.payment_model === model.id ? 'bg-[#FFC48C]/10 border-[#006BFF]' : 'border-[#1A1A2E]/10'
                                  }`}
                              >
                                <div className="font-black text-[#1A1A2E] text-xs mb-0.5">{model.label}</div>
                                <div className="text-[10px] font-medium text-[#1A1A2E]/60">{model.sub}</div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-black tracking-wider text-[#1A1A2E]/40 px-1">Preferred Payout Method</label>
                          <select name="payout_method" value={formData.payout_method} onChange={handleChange} required className="form-premium-input appearance-none">
                            {PAYOUT_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                          </select>
                        </div>

                        <div className="flex items-start gap-2 bg-[#1A1A2E]/5 p-3 rounded-xl border border-[#1A1A2E]/10">
                          <div className="relative flex items-center h-4">
                            <input
                              type="checkbox"
                              name="agreed_to_terms"
                              checked={formData.agreed_to_terms}
                              onChange={handleChange}
                              required
                              className="w-4 h-4 text-[#006BFF] border-[#1A1A2E]/20 rounded focus:ring-[#006BFF]"
                            />
                          </div>
                          <div className="text-[10px]">
                            <label htmlFor="agreed_to_terms" className="font-bold text-[#1A1A2E]">Terms & Conditions</label>
                            <p className="text-[#1A1A2E]/60">I agree to Ottolearn's instructor agreement.</p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit / Navigation Action */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-[#1A1A2E]/10">
                  <div className="flex items-center gap-4">
                    {currentStep > 1 && (
                      <button
                        type="button"
                        onClick={prevStep}
                        className="px-6 py-2 bg-[#1A1A2E]/5 text-[#1A1A2E] font-black text-xs rounded-lg hover:bg-[#1A1A2E]/10 transition-all flex items-center gap-2"
                      >
                        <ArrowRight size={14} className="rotate-180" />
                        Back
                      </button>
                    )}
                    <div className="flex items-start gap-4 text-[#1A1A2E]/40 max-w-sm">
                      {currentStep === 4 && <CheckCircle2 size={24} className="text-[#006BFF] shrink-0" />}
                      <p className="text-[10px] md:text-xs font-medium leading-relaxed">
                        {currentStep < 4 ? `Step ${currentStep} of 4. Your draft is automatically saved.` : 'By submitting, you agree to our Terms. We review every application personally within 48 hours.'}
                      </p>
                    </div>
                  </div>

                  <div className="w-full md:w-auto text-center md:text-right space-y-2">
                    <MagneticButton
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full md:w-48 rounded-xl bg-[#006BFF] py-3 text-xs font-black tracking-widest text-white shadow-lg shadow-[#006BFF]/20 transition-all disabled:opacity-50"
                    >
                      {isSubmitting ? "Sending..." : (currentStep < 4 ? "Next Step" : "Apply Now")}
                    </MagneticButton>
                    {submitMessage && (
                      <p className={`text-sm font-bold ${submitMessage.includes('successfully') ? 'text-emerald-600' : 'text-[#006BFF]'}`}>
                        {submitMessage}
                      </p>
                    )}
                  </div>
                </div>
              </form>
            )}
          </TutorApplySection>
        </div>
      </motion.section>

      {/* Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-[100] px-6 flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeLoginModal}
              className="absolute inset-0 bg-[#1A1A2E]/60 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl rounded-[48px] bg-white p-16 shadow-2xl text-left border border-white/20 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#006BFF]/5 rounded-full -mr-32 -mt-32 blur-3xl" />

              <button
                type="button"
                onClick={closeLoginModal}
                className="absolute right-10 top-10 text-slate-300 hover:text-[#006BFF] transition-colors"
              >
                <X size={24} />
              </button>

              <div className="space-y-6 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#006BFF] animate-pulse" />
                  <p className="text-[10px] font-black tracking-[0.2em] text-[#006BFF]">
                    Operational Command
                  </p>
                </div>
                <h3 className="text-4xl font-black text-[#1A1A2E] tracking-tight leading-none">Authentication</h3>
                <p className="text-sm text-slate-400 font-bold tracking-widest max-w-sm">
                  Access your strategic tutor dispatch and mission control progress.
                </p>
              </div>

              <form className="mt-16 space-y-8 relative z-10" onSubmit={handleTutorLogin}>
                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest text-[#1A1A2E]/40 px-2">
                    Email
                  </label>
                  <motion.input
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full rounded-2xl border-none bg-slate-50 px-8 py-5 text-[#1A1A2E] font-black placeholder-slate-300 focus:bg-white focus:ring-4 focus:ring-[#006BFF]/10 transition-all text-sm tracking-tight"
                    placeholder="ARCHITECT@OTTOLEARN.COM"
                    autoFocus
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black tracking-widest text-[#1A1A2E]/40 px-2">
                    Password
                  </label>
                  <motion.input
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full rounded-2xl border-none bg-slate-50 px-8 py-5 text-[#1A1A2E] font-black placeholder-slate-300 focus:bg-white focus:ring-4 focus:ring-[#006BFF]/10 transition-all text-sm"
                    placeholder="••••••••"
                  />
                </div>

                {loginError && (
                  <motion.p
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-xs font-black tracking-widest text-rose-500 bg-rose-50 rounded-2xl px-6 py-4 flex items-center gap-3 border border-rose-100"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    {loginError}
                  </motion.p>
                )}

                <MagneticButton
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full rounded-2xl bg-[#1A1A2E] py-6 text-xs font-black tracking-[0.2em] text-white shadow-2xl shadow-navy-900/20 transition-all disabled:opacity-50 hover:bg-[#006BFF]"
                >
                  {isLoggingIn ? "Syncing..." : "Login"}
                </MagneticButton>

                <div className="flex items-center justify-center gap-4 opacity-20 group">
                  <ShieldCheck className="w-4 h-4" />
                  <p className="text-[9px] font-black text-[#1A1A2E] tracking-[0.3em]">
                    Secure Data Terminal
                  </p>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer Branding */}
      <TutorFooter />
    </div>
  );
};

export default BecomeTutor;
