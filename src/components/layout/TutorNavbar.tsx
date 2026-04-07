import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import content from '@/content/content.json';
import ThemeToggle from './ThemeToggle';
import { useTheme } from '@/context/ThemeContext';

interface TutorNavbarProps {
  onApply: () => void;
  onLogin: () => void;
}

const TutorNavbar: React.FC<TutorNavbarProps> = ({ onApply, onLogin }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = content.navbar.links;

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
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

  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-[100] transition-all duration-500 px-6 py-4",
        scrolled
          ? "bg-white/90 backdrop-blur-xl border-b border-[#006BFF]/10 py-3 shadow-sm"
          : "bg-transparent"
      )}
    >
      <div className="max-w-[1400px] mx-auto flex items-center justify-between">
        {/* Brand */}
        <div
          className="flex items-center gap-2 cursor-pointer group"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <div className="w-10 h-10 bg-[#006BFF] rounded-xl flex items-center justify-center shadow-lg shadow-[#006BFF]/20 group-hover:scale-110 transition-transform">
            <span className="text-white font-black text-xl">O</span>
          </div>
          <div className="flex flex-col">
            <span className={cn(
              "font-black text-2xl tracking-tighter leading-none transition-colors",
              scrolled ? "text-[#1E1E2E]" : "text-white"
            )}>
              {content.navbar.brand.name.split('learn')[0]}<span className="text-[#006BFF]">learn</span>
            </span>
            <span className={cn(
              "text-[8px] font-black tracking-[0.1em] mt-0.5",
              scrolled ? "text-[#1E1E2E]/40" : "text-white/40"
            )}>
              {content.navbar.brand.portal}
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-10">
          <div className="flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => scrollToSection(e, link.href)}
                className={cn(
                  "text-sm font-bold tracking-wide hover:text-[#006BFF] transition-colors relative group",
                  scrolled ? "text-[#1E1E2E]" : "text-white"
                )}
              >
                {link.name}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#006BFF] transition-all group-hover:w-full" />
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <MagneticButton
              onClick={onLogin}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-[13px] tracking-widest transition-all",
                scrolled
                  ? "bg-[#006BFF]/10 text-[#006BFF] hover:bg-[#006BFF]/20"
                  : "bg-white/10 text-white hover:bg-white/20 backdrop-blur-md"
              )}
            >
              <UserCircle size={16} />
              {content.navbar.actions.login}
            </MagneticButton>
            <MagneticButton
              onClick={onApply}
              className="group flex items-center gap-2 px-8 py-2.5 bg-[#006BFF] text-white rounded-xl font-bold text-[13px] tracking-widest shadow-lg shadow-[#006BFF]/30 hover:shadow-[#006BFF]/50 transition-all relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              {content.navbar.actions.join}
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </MagneticButton>
          </div>
        </div>

        {/* Mobile Menu Button & Theme Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            className="p-2 rounded-xl transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X size={28} className={scrolled ? "text-[#1E1E2E]" : "text-white"} />
            ) : (
              <Menu size={28} className={scrolled ? "text-[#1E1E2E]" : "text-white"} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-full left-0 right-0 bg-white border-b border-[#006BFF]/10 overflow-hidden lg:hidden shadow-2xl"
          >
            <div className="p-6 flex flex-col gap-6">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => scrollToSection(e, link.href)}
                  className="text-lg font-black tracking-widest text-[#1E1E2E] hover:text-[#006BFF] transition-colors"
                >
                  {link.name}
                </a>
              ))}
              <div className="flex flex-col gap-3 pt-6 border-t border-[#006BFF]/10">
                <button
                  onClick={() => {
                    onLogin();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-[#006BFF]/10 text-[#006BFF] rounded-2xl font-black text-sm tracking-widest"
                >
                  <UserCircle size={20} />
                  {content.navbar.actions.mobileLogin}
                </button>
                <button
                  onClick={() => {
                    onApply();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-[#006BFF] text-white rounded-2xl font-black text-sm tracking-widest shadow-lg"
                >
                  {content.navbar.actions.mobileApply}
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
};

export default TutorNavbar;
