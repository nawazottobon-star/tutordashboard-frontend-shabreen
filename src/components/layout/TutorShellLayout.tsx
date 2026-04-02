import { useState } from "react";
import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { Activity, BookOpen, ClipboardList, Home, Mail, MessageSquare, Sparkles } from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import TutorCopilotSheet from "@/components/tutor/TutorCopilotSheet";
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
  SidebarTrigger,
} from "@/components/ui/sidebar";

type TutorShellLayoutProps = {
  children: ReactNode;
};

function TutorShellLayoutContent({ children }: TutorShellLayoutProps) {
  const { handleLogout } = useTutorDashboard();
  const [location, setLocation] = useLocation();
  const [copilotOpen, setCopilotOpen] = useState(false);

  const navItems = [
    { label: "Command Center", icon: Home, href: "/tutors/command-center" },
    { label: "Classroom", icon: BookOpen, href: "/tutors/classroom" },
    { label: "Live Monitor", icon: Activity, href: "/tutors/live-monitor" },
    { label: "Messaging", icon: Mail, href: "/tutors/messaging" },
    { label: "Task Management", icon: ClipboardList, href: "/tutors/task-management" },
    { label: "AI Copilot", icon: Sparkles, action: () => setCopilotOpen(true) },
    { label: "Cold Calling", icon: MessageSquare, href: "/tutors/cold-calling" },
  ] as const;

  return (
    <SiteLayout headerProps={{ onLogout: handleLogout }}>
      <SidebarProvider>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="gap-2 px-2 pb-0 pt-2">
            <div className="flex items-center justify-between px-2">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Tutor Ops</p>
              <SidebarTrigger className="text-slate-500" />
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.href ? location === item.href : false;
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => {
                        if (item.action) {
                          item.action();
                          return;
                        }
                        if (item.href) {
                          setLocation(item.href);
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
