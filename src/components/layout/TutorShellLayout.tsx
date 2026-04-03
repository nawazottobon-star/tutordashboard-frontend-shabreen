import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { Activity, BookOpen, ClipboardList, Home, Mail, MessageSquare, Sparkles, Users } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import TutorCopilotSheet from "@/components/tutor/TutorCopilotSheet";
import TutorGlobalSelector from "@/components/tutor/TutorGlobalSelector";
import { TutorDashboardProvider, useTutorDashboard } from "@/contexts/TutorDashboardContext";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";

type TutorShellLayoutProps = {
  children: ReactNode;
};

function TutorShellLayoutContent({ children }: TutorShellLayoutProps) {
  const { handleLogout, selectedFormat, selectedCourseId } = useTutorDashboard();
  const [location, setLocation] = useLocation();
  const [copilotOpen, setCopilotOpen] = useState(false);

  const navItems = [
    { label: "Classroom", icon: BookOpen, href: "/tutors/classroom" },
    { label: "Live Monitor", icon: Activity, href: "/tutors/live-monitor" },
    { label: "Messaging", icon: Mail, href: "/tutors/messaging" },
    { label: "Cohort Members", icon: Users, href: "/tutors/command-center/members" },
    { label: "Task Management", icon: ClipboardList, href: "/tutors/task-management" },
    { label: "Cold Calling", icon: MessageSquare, href: "/tutors/cold-calling" },
  ] as const;

  const isWorkshopView = location === "/tutors/command-center" && selectedFormat === 'workshop';
  const isOnDemandView = location === "/tutors/command-center" && selectedFormat === 'ondemand';

  const filteredNavItems = navItems.filter(item => {
    if (isOnDemandView) {
      return !["Messaging", "Task Management", "Cold Calling", "Cohort Members"].includes(item.label);
    }
    if (selectedFormat !== 'cohort') {
      return item.label !== "Cohort Members";
    }
    return true;
  });

  return (
    <SiteLayout headerProps={{ onLogout: handleLogout, tutorSelector: <TutorGlobalSelector />, showBranding: false }}>
      <SidebarProvider>
        {!isWorkshopView && !!selectedCourseId && (
          <Sidebar variant="inset" collapsible="icon" className="pt-16">
            <SidebarHeader className="gap-2 px-2 pb-0 pt-2">
              <div className="flex items-center justify-between px-2">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Tutor Ops</p>
                <SidebarTrigger className="text-slate-500" />
              </div>
            </SidebarHeader>
            <SidebarContent>
              <div className="sticky top-0 z-10 bg-sidebar px-1 pt-1">
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={location === "/tutors/command-center"}
                      onClick={() => setLocation("/tutors/command-center")}
                    >
                      <Home />
                      <span>Command Center</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
                <SidebarSeparator className="my-2" />
              </div>
              <SidebarMenu>
                {filteredNavItems.map((item) => {
                  const Icon = item.icon;
                  const href = 'href' in item ? (item as any).href : undefined;
                  const action = 'action' in item ? (item as any).action : undefined;
                  const isActive = href ? location === href : false;
                  
                  return (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton
                        isActive={isActive}
                        onClick={() => {
                          if (action) {
                            action();
                            return;
                          }
                          if (href) {
                            setLocation(href);
                          }
                        }}
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarContent>
            <SidebarRail />
          </Sidebar>
        )}
        <SidebarInset className="min-h-[calc(100svh-4rem)] relative">
          {children}
          
          {/* Floating AI Copilot Button (Stable Drag) */}
          <AnimatePresence>
            {!copilotOpen && (
              <div className="fixed bottom-8 right-8 z-[100]">
                <motion.button
                  drag
                  dragMomentum={true}
                  dragTransition={{ bounceStiffness: 600, bounceDamping: 20 }}
                  dragElastic={0.05}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
                  whileHover={{ scale: 1.05, y: -4 }}
                  whileTap={{ scale: 0.95, cursor: "grabbing" }}
                  whileDrag={{ 
                    scale: 1.1, 
                    boxShadow: "0 40px 80px rgba(0,107,255,0.4)",
                  }}
                  onClick={() => setCopilotOpen(true)}
                  className="group relative flex items-center justify-center gap-3 px-6 h-14 bg-[#006BFF] text-white rounded-full shadow-[0_20px_50px_rgba(0,107,255,0.3)] overflow-hidden border border-white/20 cursor-grab active:cursor-grabbing"
                >
                  {/* Animated Background Pulse */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#006BFF] to-[#00A3FF] opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  {/* Glassmorphism Shine */}
                  <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                  
                  <div className="relative z-10 flex items-center gap-3 pointer-events-none">
                    <Sparkles className="w-4 h-4 group-hover:animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] whitespace-nowrap">AI Copilot</span>
                  </div>

                  {/* Decorative Aura */}
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white/20 blur-xl rounded-full pointer-events-none" />
                </motion.button>
              </div>
            )}
          </AnimatePresence>
        </SidebarInset>
        <TutorCopilotSheet open={copilotOpen} onOpenChange={setCopilotOpen} />
      </SidebarProvider>
    </SiteLayout>
  );
}

export default function TutorShellLayout({ children }: TutorShellLayoutProps) {
  return (
    <TutorDashboardProvider>
      <TutorShellLayoutContent>{children}</TutorShellLayoutContent>
    </TutorDashboardProvider>
  );
}
