import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import { Phone, Mail, User, ArrowRight, MessageCircle } from 'lucide-react';

interface TutorApplySectionProps {
  children?: React.ReactNode;
}

const TutorApplySection: React.FC<TutorApplySectionProps> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<'quick' | 'full'>('quick');
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
  });

  const accentColor = '#006BFF';
  const bgColor = '#F8FAFF';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleWhatsAppClick = () => {
    const message = `Hi, I want to join Ottolearn as a tutor. My name is ${formData.fullName || '[Name]'}, Email: ${formData.email || '[Email]'}, Phone: ${formData.phone || '[Phone]'}.`;
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/91XXXXXXXXXX?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleFullAppRedirect = () => {
    setLocation('/become-a-tutor');
  };

  return (
    <section className="py-16 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
      <style>{`
        .otto-heading {
          font-family: 'Inter', sans-serif;
          font-weight: 900;
        }
        .otto-body {
          font-family: 'Inter', sans-serif;
        }
        .otto-shadow {
          box-shadow: 0 10px 30px rgba(0, 107, 255, 0.05);
        }
        .otto-tab-active {
          background-color: ${accentColor};
          color: white;
        }
      `}</style>

      <div className="max-w-xl mx-auto">
        {/* Toggle UI */}
        <div className="flex justify-center mb-8">
          <div className="bg-white/80 backdrop-blur-md p-1 rounded-full flex gap-1 border border-[#006BFF]/10 shadow-sm">
            <button
              onClick={() => setActiveTab('quick')}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 otto-body ${
                activeTab === 'quick' ? 'otto-tab-active shadow-lg' : 'text-gray-400 hover:text-[#006BFF]'
              }`}
            >
              Quick Signup
            </button>
            <button
              onClick={() => setActiveTab('full')}
              className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 otto-body ${
                activeTab === 'full' ? 'otto-tab-active shadow-lg' : 'text-gray-500 hover:text-[#006BFF]'
              }`}
            >
              Full Application
            </button>
          </div>
        </div>

        {/* Card Container */}
        <motion.div
          layout
          className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-[#006BFF]/10 otto-shadow relative overflow-hidden"
        >
          <AnimatePresence mode="wait">
            {activeTab === 'quick' ? (
              <motion.div
                key="quick"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <div className="text-center mb-8">
                  <h2 className="text-3xl md:text-4xl font-black mb-3 otto-heading text-[#1A1A2E]">
                    Get Started in <span className="text-[#006BFF]">60 Seconds</span>
                  </h2>
                  <p className="text-gray-500 text-sm md:text-base otto-body font-medium">
                    Fill in your details and our team will reach out to you on WhatsApp
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input
                      type="text"
                      name="fullName"
                      placeholder="Full Name"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-[#006BFF]/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#006BFF]/10 transition-all otto-body font-bold text-[#1A1A2E]"
                    />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input
                      type="email"
                      name="email"
                      placeholder="Email Address"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-[#006BFF]/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#006BFF]/10 transition-all otto-body font-bold text-[#1A1A2E]"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Phone Number"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50/50 border border-[#006BFF]/5 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#006BFF]/10 transition-all otto-body font-bold text-[#1A1A2E]"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleWhatsAppClick}
                    className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-black text-white transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[#006BFF]/20"
                    style={{ backgroundColor: accentColor }}
                  >
                    <MessageCircle className="w-5 h-5 text-white fill-[#006BFF]" />
                    <span className="otto-body uppercase tracking-widest text-[10px]">Chat on WhatsApp →</span>
                  </button>
                  <p className="text-center mt-6 text-[10px] md:text-xs text-gray-400 otto-body font-medium uppercase tracking-wider">
                    No lengthy process. We'll guide you through everything.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="full"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="text-center md:text-left"
              >
                {children ? (
                  <div className="otto-body">{children}</div>
                ) : (
                  <div className="text-center space-y-8 py-4">
                    <div>
                      <h2 className="text-3xl md:text-4xl font-black mb-3 otto-heading text-[#1A1A2E]">
                        Ready for the <span className="text-[#006BFF]">Deep Dive</span>?
                      </h2>
                      <p className="text-gray-500 text-sm md:text-base otto-body font-medium max-w-sm mx-auto">
                        Fill out our comprehensive application form to join our elite roster of industry experts.
                      </p>
                    </div>

                    <div className="flex justify-center">
                      <div className="w-20 h-20 rounded-full bg-[#006BFF]/10 flex items-center justify-center text-[#006BFF] shadow-inner shadow-[#006BFF]/10">
                        <ArrowRight className="w-8 h-8" />
                      </div>
                    </div>

                    <button
                      onClick={handleFullAppRedirect}
                      className="w-full py-4 rounded-2xl font-black text-white transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[#006BFF]/20 otto-body uppercase tracking-widest text-[10px]"
                      style={{ backgroundColor: accentColor }}
                    >
                      Go to Full Application →
                    </button>

                    <p className="text-[10px] md:text-xs text-gray-400 otto-body font-medium uppercase tracking-wider">
                      Ideal for those who have a course curriculum already planned.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
};

export default TutorApplySection;
