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
    <div id="tour-friction-radar" className="bg-white/80 backdrop-blur-xl rounded-[24px] p-6 border border-slate-100 shadow-[0_20px_40px_-16px_rgba(0,0,0,0.05)] relative overflow-hidden group">
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              Friction Radar
              <span className="text-[9px] font-black uppercase tracking-[0.2em] bg-blue-50 text-[#006BFF] px-2 py-0.5 rounded-full border border-blue-100/50">
                Live Intelligence
              </span>
            </h3>
            <p className="text-[10px] font-bold text-slate-400 mt-1">Class-wide behavioral bottlenecks detected in real-time</p>
          </div>
          
          <div className="flex items-center gap-2">
            <AnimatePresence>
              {activeFilter !== 'None' && (
                <motion.button
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  onClick={() => onFilterChange('None')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest hover:bg-slate-200 transition-colors flex items-center gap-2"
                >
                  <MoreHorizontal className="w-3 h-3" />
                  Clear Filter
                </motion.button>
              )}
            </AnimatePresence>
            <button className="p-2 hover:bg-slate-50 rounded-xl transition-all border border-transparent hover:border-slate-100">
              <MoreHorizontal className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                whileHover={{ y: -4, shadow: "0 15px 30px -12px rgba(0,0,0,0.08)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onFilterChange(isActive ? 'None' : item.category)}
                className={`
                  relative text-left p-5 rounded-[20px] border-2 transition-all duration-300
                  ${isActive 
                    ? `bg-white ${theme.border} shadow-[0_15px_30px_-15px_rgba(0,0,0,0.1)] ${theme.glow} z-10 scale-[1.01]` 
                    : 'bg-white border-slate-100/80 shadow-[0_4px_12px_rgb(0,0,0,0.01)] hover:border-slate-200'
                  }
                `}
              >
                {/* ACTIVE INDICATOR BACKGROUND */}
                {isActive && (
                  <motion.div 
                    layoutId="activeRadarBg"
                    className={`absolute inset-0 rounded-[20px] bg-gradient-to-br ${theme.bg} opacity-[0.05]`}
                  />
                )}

                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-3 rounded-xl transition-all duration-300 ${isActive ? `${theme.bg} ${theme.text}` : isNone ? 'bg-slate-50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {item.count > 0 && (
                      <div className="flex flex-col items-end">
                        <span className={`text-[16px] font-black ${isActive ? theme.text : 'text-slate-900'} tracking-tighter`}>{item.count}</span>
                        <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Learners</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-0.5 mb-6">
                    <h4 className={`text-[15px] font-black leading-tight tracking-tight transition-colors duration-300 ${isActive ? theme.text : isNone ? 'text-slate-500' : 'text-slate-900'}`}>
                      {item.category}
                    </h4>
                    <div className="flex items-center gap-1.5 opacity-80">
                       <Users className="w-3 h-3 text-slate-400" />
                       <span className={`text-[8px] font-black uppercase tracking-widest ${isNone ? 'text-slate-400' : 'text-slate-500'}`}>Intensity: {item.score}%</span>
                    </div>
                  </div>

                  {/* DATA VISUALIZATION */}
                  <div className="space-y-2">
                    <div className="h-1.5 w-full bg-slate-50 rounded-full border border-slate-100/50 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: isNone ? 0 : `${item.score}%` }}
                        className={`h-full ${isNone ? 'bg-slate-100' : theme.dot} rounded-full transition-all duration-1000`}
                      />
                    </div>
                  </div>

                  {/* SELECTION DOT */}
                  {isActive && (
                    <motion.div 
                      layoutId="activeDot"
                      className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-[4px] border-white ${theme.dot} shadow-lg`}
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
