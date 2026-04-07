import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, BookOpen, Clock, Zap, EyeOff, Users, ArrowUpRight } from "lucide-react";

type StruggleType = 'No Interest' | 'No Time' | 'Not Engaging' | 'No Understanding' | 'None';

interface RadarData {
  category: StruggleType;
  score: number;
  count: number;
  color: string;
  icon: string;
  description: string;
}

interface FrictionRadarProps {
  data: RadarData[];
  activeFilter: StruggleType;
  onFilterChange: (filter: StruggleType) => void;
}

const CATEGORY_ICONS: Record<string, any> = {
  'No Understanding': BookOpen,
  'No Interest': Zap,
  'Not Engaging': EyeOff,
  'No Time': Clock,
};

export default function FrictionRadar({ data, activeFilter, onFilterChange }: FrictionRadarProps) {
  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-[40px] p-10 border border-slate-100 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)] relative overflow-hidden group">
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              Friction Radar
              <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-blue-50 text-[#006BFF] px-3 py-1 rounded-full border border-blue-100/50">
                Live Intelligence
              </span>
            </h3>
            <p className="text-[11px] font-bold text-slate-400 mt-2">Class-wide behavioral bottlenecks detected in real-time</p>
          </div>
          <button className="p-3 hover:bg-slate-50 rounded-2xl transition-all border border-transparent hover:border-slate-100">
            <MoreHorizontal className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.map((item) => {
            const isActive = activeFilter === item.category;
            const isNone = item.count === 0;
            const Icon = CATEGORY_ICONS[item.category] || BookOpen;
            
            const colorMap: Record<string, { border: string; ring: string; dot: string; text: string; bg: string; glow: string }> = {
              blue: { border: 'border-blue-500/20', ring: 'ring-blue-500/5', dot: 'bg-blue-500', text: 'text-blue-600', bg: 'bg-blue-50/50', glow: 'shadow-blue-500/30' },
              rose: { border: 'border-rose-500/20', ring: 'ring-rose-500/5', dot: 'bg-rose-500', text: 'text-rose-600', bg: 'bg-rose-50/50', glow: 'shadow-rose-500/30' },
              amber: { border: 'border-amber-500/20', ring: 'ring-amber-500/5', dot: 'bg-amber-500', text: 'text-amber-600', bg: 'bg-amber-50/50', glow: 'shadow-amber-500/30' },
              indigo: { border: 'border-indigo-500/20', ring: 'ring-indigo-500/5', dot: 'bg-indigo-500', text: 'text-indigo-600', bg: 'bg-indigo-50/50', glow: 'shadow-indigo-500/30' },
            };
            const theme = colorMap[item.color] || colorMap.blue;

            return (
              <motion.button
                key={item.category}
                whileHover={{ y: -8, shadow: "0 25px 50px -12px rgba(0,0,0,0.08)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onFilterChange(isActive ? 'None' : item.category)}
                className={`
                  relative text-left p-8 rounded-[38px] border-2 transition-all duration-500
                  ${isActive 
                    ? `bg-white ${theme.border} shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] ${theme.glow} z-10 scale-[1.02]` 
                    : 'bg-white border-slate-100/80 shadow-[0_4px_20px_rgb(0,0,0,0.01)] hover:border-slate-200 hover:shadow-[0_20px_40px_rgb(0,0,0,0.04)]'
                  }
                `}
              >
                {/* ACTIVE INDICATOR BACKGROUND */}
                {isActive && (
                  <motion.div 
                    layoutId="activeRadarBg"
                    className={`absolute inset-0 rounded-[38px] bg-gradient-to-br ${theme.bg} opacity-[0.05]`}
                  />
                )}

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-8">
                    <div className={`p-4 rounded-2xl transition-all duration-500 ${isActive ? `${theme.bg} ${theme.text}` : isNone ? 'bg-slate-50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    {item.count > 0 && (
                      <div className="flex flex-col items-end">
                        <span className={`text-[20px] font-black ${isActive ? theme.text : 'text-slate-900'} tracking-tighter`}>{item.count}</span>
                        <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Learners</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 mb-8">
                    <h4 className={`text-[17px] font-black leading-tight tracking-tight transition-colors duration-500 ${isActive ? theme.text : isNone ? 'text-slate-500' : 'text-slate-900'}`}>
                      {item.category}
                    </h4>
                    <div className="flex items-center gap-1.5 opacity-80">
                       <Users className="w-3.5 h-3.5 text-slate-400" />
                       <span className={`text-[9px] font-black uppercase tracking-widest ${isNone ? 'text-slate-400' : 'text-slate-500'}`}>Intensity: {item.score}%</span>
                    </div>
                  </div>

                  {/* DATA VISUALIZATION */}
                  <div className="space-y-6">
                    <div className="h-2 w-full bg-slate-50 rounded-full border border-slate-100/50 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: isNone ? 0 : `${item.score}%` }}
                        className={`h-full ${isNone ? 'bg-slate-100' : theme.dot} rounded-full transition-all duration-1000`}
                      />
                    </div>

                    <div className="flex items-end gap-[4px] h-12 pr-1">
                      {[0.3, 0.6, 0.4, 0.8, 0.5, 0.9, 0.6, 0.7, 0.4, 0.6, 0.5, 0.8, 0.4, 0.6].map((val, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ height: 4 }}
                          animate={{ 
                            height: isNone ? 4 : `${val * 100}%`,
                            opacity: isActive ? 1 : isNone ? 0.3 : 0.5
                          }}
                          className={`flex-1 rounded-full transition-all duration-1000 ${isNone ? 'bg-slate-100' : theme.dot}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* SELECTION DOT */}
                  {isActive && (
                    <motion.div 
                      layoutId="activeDot"
                      className={`absolute -top-1 -right-1 w-5 h-5 rounded-full border-[5px] border-white ${theme.dot} shadow-xl`}
                    />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Dynamic Gradient Background Texture */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-500/5 to-transparent blur-[120px] rounded-full pointer-events-none" />
      </div>
    </div>
  );
}
