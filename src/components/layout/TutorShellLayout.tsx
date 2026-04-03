import { useState } from "react";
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
  const { handleLogout, selectedFormat } = useTutorDashboard();
  const [location, setLocation] = useLocation();
  const [copilotOpen, setCopilotOpen] = useState(false);

  const navItems = [
    { label: "Classroom", icon: BookOpen, href: "/tutors/classroom" },
    { label: "Live Monitor", icon: Activity, href: "/tutors/live-monitor" },
    { label: "Messaging", icon: Mail, href: "/tutors/messaging" },
    { label: "Cohort Members", icon: Users, href: "/tutors/command-center/members" },
    { label: "Task Management", icon: ClipboardList, href: "/tutors/task-management" },
    { label: "AI Copilot", icon: Sparkles, action: () => setCopilotOpen(true) },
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
        {!isWorkshopView && (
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
        <SidebarInset className="min-h-[calc(100svh-4rem)]">
          {children}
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
