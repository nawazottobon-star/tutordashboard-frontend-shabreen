import React from 'react';

const Footer: React.FC = () => {
    return (
        <footer className="bg-[#1A1A2E] text-white py-12 border-t border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
                {/* Logo Section */}
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 bg-[#006BFF] transform rotate-45 rounded-sm shadow-lg shadow-[#006BFF]/20" />
                    <span className="text-2xl font-black text-white tracking-tight uppercase">
                        Ottolearn<span className="text-[#006BFF]">.</span>
                    </span>
                </div>
                <p className="text-white/60 text-[11px] font-bold uppercase tracking-wider leading-relaxed max-w-sm">
                    Empowering professional instructors with high-frequency telemetry tools and unified command layers.
                </p>

                {/* Links */}
                <div className="flex items-center gap-8 text-sm font-medium text-slate-300/80">
                    <button className="hover:text-white transition-colors">Privacy</button>
                    <button className="hover:text-white transition-colors">Terms</button>
                    <button className="hover:text-white transition-colors">Contact</button>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
