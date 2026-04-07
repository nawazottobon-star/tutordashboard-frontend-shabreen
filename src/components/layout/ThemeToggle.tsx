import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ className }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={toggleTheme}
      className={cn(
        "relative w-12 h-12 flex items-center justify-center rounded-2xl overflow-hidden transition-all duration-500 shadow-xl",
        theme === 'dark' 
          ? "bg-[#1A1A2E] border-2 border-white/20 text-white shadow-white/5" 
          : "bg-white border-2 border-[#006BFF]/20 text-[#006BFF] shadow-[#006BFF]/10",
        className
      )}
      aria-label="Toggle Theme"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={theme}
          initial={{ y: 20, rotate: 90, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -20, rotate: -90, opacity: 0 }}
          transition={{ duration: 0.4, ease: "anticipate" }}
          className="flex items-center justify-center"
        >
          {theme === 'light' ? (
            <Sun size={20} className="stroke-[2.5]" />
          ) : (
            <Moon size={20} className="stroke-[2.5]" />
          )}
        </motion.div>
      </AnimatePresence>
      
      {/* Decorative Particle Pulse */}
      <motion.div
        animate={{
          scale: [1, 1.5, 1],
          opacity: [0, 0.3, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className={cn(
          "absolute inset-0 rounded-xl",
          theme === 'dark' ? "bg-white/20" : "bg-[#006BFF]/20"
        )}
      />
    </motion.button>
  );
};

export default ThemeToggle;
