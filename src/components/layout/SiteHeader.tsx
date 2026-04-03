import { useState } from "react";
import type { ReactNode } from "react";
import { SITE_NAV_LINKS } from "@/constants/navigation";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Search,
  X,
} from "lucide-react";
import { BRAND_ACCENT_TEXT, BRAND_PRIMARY_TEXT } from "@/constants/theme";

export interface SiteHeaderUser {
  name: string;
  email: string;
  avatarUrl?: string;
  initials?: string;
}

export interface SiteHeaderProps {
  cartCount?: number;
  currentPath?: string;
  onNavigate?: (href: string) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
  showBranding?: boolean;
  isAuthenticated?: boolean;
  user?: SiteHeaderUser;
  onLogout?: () => void;
  onLoginClick?: () => void;
  className?: string;
  tutorSelector?: ReactNode;
}

export function SiteHeader({
  cartCount = 0,
  currentPath,
  onNavigate,
  searchQuery = "",
  onSearchChange,
  showSearch = true,
  showBranding = true,
  isAuthenticated = false,
  user,
  onLogout,
  onLoginClick,
  className,
  tutorSelector,
}: SiteHeaderProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleNavigate = (href: string) => {
    onNavigate?.(href);
    setIsMobileOpen(false);
  };

  const isActive = (href: string) => {
    if (!currentPath) {
      return href === "/";
    }
    if (href === "/") {
      return currentPath === "/";
    }
    return currentPath.startsWith(href);
  };

  const initials =
    user?.initials ||
    user?.name
      ?.split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <header className={cn("border-b border-slate-100 py-4 px-4 sm:px-6 lg:px-8 bg-white/80 backdrop-blur-xl sticky top-0 z-50", className)}>
      <div className="flex flex-wrap lg:flex-nowrap items-center gap-4">
        {showBranding ? (
          <div className="font-black text-2xl tracking-tighter text-[#1A1A2E] uppercase">
            Otto
            <i className={cn(BRAND_ACCENT_TEXT, "not-italic text-[#006BFF]")}>learn</i>{" "}
            <em className={cn(BRAND_PRIMARY_TEXT, "not-italic text-[#006BFF] opacity-50")}>//</em>
            <span className="ml-2 text-[10px] font-black text-slate-400 tracking-[0.3em]">SIGNAL</span>
          </div>
        ) : null}
        {tutorSelector ? (
          <div className="flex items-center gap-2 min-w-0">{tutorSelector}</div>
        ) : null}

        <nav className="hidden items-center gap-8 text-slate-600 lg:flex ml-auto">
          {SITE_NAV_LINKS.map((link) => (
            <button
              key={link.key}
              type="button"
              onClick={() => handleNavigate(link.href)}
              className={cn(
                "relative pb-1 text-[10px] font-black uppercase tracking-[0.2em] transition-all",
                isActive(link.href)
                  ? "text-[#006BFF]"
                  : "text-slate-400 hover:text-[#1A1A2E]",
              )}
              aria-current={isActive(link.href) ? "page" : undefined}
            >
              <span className="inline-flex items-center gap-2">
                {link.label}
                {link.key === "cart" && cartCount > 0 ? (
                  <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-50 px-1 text-[10px] font-black text-[#006BFF] border border-blue-100">
                    {cartCount}
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  "absolute left-0 -bottom-1 h-0.5 w-full rounded-full bg-[#006BFF] transition-all duration-300",
                  isActive(link.href) ? "opacity-100 w-full" : "opacity-0 w-0",
                )}
                aria-hidden="true"
              />
            </button>
          ))}
        </nav>
        <div
          className={cn(
            "ml-8 hidden w-[280px] items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/50 px-4 py-2.5 text-sm transition-all duration-300 lg:flex focus-within:border-[#006BFF]/30 focus-within:bg-white focus-within:shadow-sm",
            showSearch ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none",
          )}
          aria-hidden={!showSearch}
        >
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <Input
            id="site-search"
            type="search"
            placeholder="SYSTEM SEARCH..."
            aria-label="Search courses"
            value={searchQuery}
            onChange={(event) => onSearchChange?.(event.target.value)}
            className="h-auto min-w-[180px] border-none bg-transparent p-0 text-[10px] font-black uppercase tracking-widest outline-none focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-slate-300"
            tabIndex={showSearch ? 0 : -1}
          />
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-3 py-2 text-[11px] font-black uppercase tracking-widest text-[#1A1A2E] shadow-sm transition hover:border-[#006BFF]/20 hover:shadow-md sm:flex"
                  title="Account menu"
                >
                  <Avatar className="h-7 w-7 border-2 border-white shadow-sm">
                    {user.avatarUrl ? (
                      <AvatarImage src={user.avatarUrl} alt={user.name} referrerPolicy="no-referrer" />
                    ) : (
                      <AvatarFallback className="text-[10px] font-black bg-[#006BFF] text-white">
                        {initials}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <span className="truncate max-w-[100px]">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-2xl border-slate-100 shadow-2xl p-2" sideOffset={12}>
                <DropdownMenuLabel className="font-normal p-4 bg-slate-50 rounded-xl mb-2">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-black uppercase tracking-tighter text-[#1A1A2E]">{user.name}</span>
                    <span className="truncate text-[10px] font-bold text-slate-400 uppercase tracking-widest">{user.email}</span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="flex items-center gap-3 text-rose-600 focus:text-rose-600 cursor-pointer rounded-xl py-3 font-black uppercase tracking-widest text-[9px]"
                  onSelect={(e) => {
                    e.preventDefault();
                    if (onLogout) {
                      onLogout();
                    } else {
                      window.location.href = '/';
                    }
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Terminate Session
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              onClick={onLoginClick}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E] shadow-sm transition hover:bg-slate-50 sm:flex"
              variant="outline"
            >
              <LogIn className="h-4 w-4 text-[#006BFF]" />
              Initialize
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-10 w-10 rounded-xl border border-slate-100"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5 text-slate-500" />}
          </Button>
        </div>
      </div>

      {isMobileOpen ? (
        <div className="mt-4 space-y-3 border-t border-gray-100 pt-4 lg:hidden">
          {showSearch ? (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <Input
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(event) => onSearchChange?.(event.target.value)}
                className="h-10 rounded-full border-gray-200 bg-gray-100 pl-10"
              />
            </div>
          ) : null}

          <nav className="flex flex-col gap-1 text-gray-700">
            {SITE_NAV_LINKS.map((link) => (
              <button
                key={link.key}
                type="button"
                onClick={() => handleNavigate(link.href)}
                className={cn(
                  "flex items-center justify-between py-1 text-base font-semibold",
                  isActive(link.href) ? "text-gray-900" : "text-gray-600",
                )}
                aria-current={isActive(link.href) ? "page" : undefined}
              >
                <span>{link.label}</span>
                {link.key === "cart" && cartCount > 0 ? (
                  <span className="text-sm text-gray-500">({cartCount})</span>
                ) : null}
              </button>
            ))}

            {isAuthenticated ? (
              <Button
                variant="ghost"
                className="mt-2 justify-start gap-2 p-0 text-destructive hover:bg-transparent hover:text-destructive"
                onClick={() => {
                  if (onLogout) {
                    onLogout();
                  } else {
                    window.location.href = '/';
                  }
                }}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="mt-2 justify-start gap-2 p-0"
                onClick={onLoginClick}
              >
                <LogIn className="h-4 w-4" />
                Login / Sign up
              </Button>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
