import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Activity, Cpu, Shield, Zap, Target, Globe, BarChart3, Database } from 'lucide-react';

interface FloatingCampusHeroProps {
  onApply: () => void;
  onLogin: () => void;
}

const FloatingCampusHero: React.FC<FloatingCampusHeroProps> = ({ onApply, onLogin }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [artifacts, setArtifacts] = useState<any[]>([]);

  // 1. Initialize floating data artifacts
  useEffect(() => {
    const iconList = [Activity, Cpu, Shield, Zap, Target, Globe, BarChart3, Database];
    const newArtifacts = Array.from({ length: 15 }).map((_, i) => ({
      id: i,
      Icon: iconList[Math.floor(Math.random() * iconList.length)],
      top: `${Math.random() * 80 + 10}%`,
      size: Math.random() * 20 + 15,
      duration: Math.random() * 20 + 40,
      delay: Math.random() * -50,
      opacity: Math.random() * 0.2 + 0.1,
      blur: Math.random() < 0.3 ? 'blur(1px)' : 'none'
    }));
    setArtifacts(newArtifacts);
  }, []);

  // 2. Canvas Constellation Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width: number, height: number;
    let particles: Particle[] = [];
    let pulses: Pulse[] = [];
    const particleCount = 65;

    class Particle {
      x: number; y: number; vx: number; vy: number; size: number;
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.size = Math.random() * 2 + 1;
      }
      update() {
        this.x += this.vx; this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }
      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fill();
      }
    }

    class Pulse {
      start: Particle; end: Particle; progress: number; speed: number; dead: boolean;
      constructor(start: Particle, end: Particle) {
        this.start = start;
        this.end = end;
        this.progress = 0;
        this.speed = Math.random() * 0.02 + 0.01;
        this.dead = false;
      }
      update() {
        this.progress += this.speed;
        if (this.progress >= 1) this.dead = true;
      }
      draw() {
        if (!ctx) return;
        let currX = this.start.x + (this.end.x - this.start.x) * this.progress;
        let currY = this.start.y + (this.end.y - this.start.y) * this.progress;

        ctx.beginPath();
        ctx.arc(currX, currY, 2, 0, Math.PI * 2);
        ctx.fillStyle = "#006BFF";
        ctx.shadowBlur = 12;
        ctx.shadowColor = "#006BFF";
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const init = () => {
      resize();
      particles = Array.from({ length: particleCount }).map(() => new Particle());
    };

    let animationFrameId: number;
    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 0.5;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();

            if (Math.random() > 0.9992) {
              pulses.push(new Pulse(particles[i], particles[j]));
            }
          }
        }
      }

      pulses.forEach((pulse, index) => {
        pulse.update();
        pulse.draw();
        if (pulse.dead) pulses.splice(index, 1);
      });

      particles.forEach(p => {
        p.update();
        p.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    init();
    animate();
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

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

  return (
    <section className="relative w-full h-[100vh] overflow-hidden bg-[#1A1A2E] flex items-center justify-center">
      {/* 2. Parallax Grid & Glows */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(#006BFF 0.5px, transparent 0.5px)',
            backgroundSize: '32px 32px'
          }} />
        <div className="absolute top-[20%] left-[-10%] w-[600px] h-[600px] bg-[#006BFF]/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[10%] right-[-10%] w-[800px] h-[800px] bg-[#006BFF]/5 blur-[150px] rounded-full" />
      </div>

      {/* 3. Floating Data Artifacts */}
      <div className="absolute inset-0 pointer-events-none z-[5] perspective-[1000px] optimize-gpu">
        {artifacts.map((art) => {
          const { Icon } = art;
          return (
            <motion.div
              key={art.id}
              initial={{ x: '110vw' }}
              animate={{
                x: ['110vw', '-110vw'],
                y: [0, -40, 0, 40, 0],
                rotate: [0, 45, -45, 90, 0],
                scale: [0.8, 1.2, 0.9, 1.1, 0.8]
              }}
              transition={{
                duration: art.duration,
                repeat: Infinity,
                delay: art.delay,
                ease: "linear"
              }}
              className="absolute will-change-transform"
              style={{
                top: art.top,
                opacity: art.opacity,
                filter: `drop-shadow(0 0 10px rgba(0,107,255,0.5)) ${art.blur}`
              }}
            >
              <Icon size={art.size} color="#006BFF" />
            </motion.div>
          );
        })}
      </div>

      {/* 4. Constellation Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 z-10" />

      {/* 5. Hero Content */}
      <div className="relative z-20 flex flex-col items-center text-center px-6 max-w-[1600px] mx-auto w-full gap-8 pt-24 lg:pt-32">
        <div className="max-w-5xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
          >
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-white/[0.03] border border-white/10 backdrop-blur-xl mb-8 shadow-2xl relative overflow-hidden group hover:border-[#006BFF]/30 transition-colors"
            >
              <div className="absolute inset-0 bg-[#006BFF]/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="w-1.5 h-1.5 rounded-full bg-[#006BFF] shadow-[0_0_10px_#006BFF] animate-pulse" />
              <span className="text-[10px] font-black tracking-[0.2em] text-white/50 group-hover:text-white transition-colors">Operational Transmission Hub</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="text-5xl md:text-7xl lg:text-[6.5rem] font-black text-white mb-8 leading-[1.05] tracking-tighter drop-shadow-[0_0_30px_rgba(255,255,255,0.1)]"
            >
              Scale Your <br /><span className="text-[#006BFF] drop-shadow-[0_0_30px_rgba(0,107,255,0.3)]">Dispatch.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-base md:text-xl text-white/60 mb-12 leading-relaxed font-medium max-w-3xl mx-auto"
            >
              Signal Operations integrates mission-critical learner tracking and high-frequency engagement nodes into a singular command layer.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-6"
            >
              <MagneticButton
                onClick={onApply}
                className="group relative bg-[#006BFF] text-white px-12 py-6 rounded-2xl font-black text-xs tracking-[0.1em] overflow-hidden shadow-[0_20px_50px_rgba(0,107,255,0.3)] transition-all flex items-center gap-3"
              >
                <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                Apply as a Tutor
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </MagneticButton>
              
              <MagneticButton
                onClick={() => window.open('https://calendly.com', '_blank')}
                className="group px-12 py-6 rounded-2xl font-black text-xs tracking-[0.1em] text-white border border-white/10 backdrop-blur-md bg-white/5 hover:bg-white/10 transition-all flex items-center gap-3 shadow-xl"
              >
                System Overview
                <Sparkles className="w-4 h-4 text-[#006BFF] group-hover:rotate-12 transition-transform" />
              </MagneticButton>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default FloatingCampusHero;
