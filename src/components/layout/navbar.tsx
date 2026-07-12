"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { Package, Menu, X, User, LogOut, Shield, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useAppStore, navigateTo, type ViewId } from "@/lib/store";
import { APP_NAME } from "@/lib/constants";
import { generateAvatar, getAvatarColor } from "@/lib/format";

interface PublicSettings {
  site_title?: string;
  site_logo_url?: string;
  company_name?: string;
}

/** Accept http(s) absolute URLs and root-relative paths ("/..."). */
function isValidLogoUrl(url: string | undefined | null): url is string {
  if (!url || typeof url !== "string") return false;
  const v = url.trim();
  if (!v) return false;
  return v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/");
}

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "how-it-works", label: "How It Works" },
  { id: "community", label: "Community" },
  { id: "videos", label: "Videos" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export function Navbar() {
  const { data: session } = useSession();
  const { currentView } = useAppStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pub, setPub] = useState<PublicSettings>({});

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/public-settings", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as PublicSettings;
        if (active) setPub(data);
      } catch {
        /* ignore — keep defaults */
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleNav = (view: ViewId) => {
    navigateTo(view);
    setMobileOpen(false);
  };

  const isAdmin = session?.user?.role === "ADMIN";
  const isStaff = session?.user?.role === "ADMIN" || session?.user?.role === "MODERATOR";

  const brandName = pub.site_title || pub.company_name || APP_NAME;
  const logoUrl = isValidLogoUrl(pub.site_logo_url) ? pub.site_logo_url : null;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        scrolled ? "glass border-b border-border/40 shadow-sm" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <button
          onClick={() => handleNav("home")}
          className="flex min-w-0 items-center gap-2 font-bold text-lg"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={brandName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-md"
              style={{ maxWidth: "36px", maxHeight: "36px" }}
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
              <Package className="h-5 w-5" />
            </div>
          )}
          <span
            className="truncate text-sm font-bold sm:text-lg"
            style={{ maxWidth: "calc(100vw - 180px)" }}
            suppressHydrationWarning
          >
            {brandName}
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${
                currentView === item.id ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Side */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={session.user.image ?? undefined} alt={session.user.name ?? "User"} />
                    <AvatarFallback className={getAvatarColor(session.user.name ?? "U")}>
                      {generateAvatar(session.user.name ?? "U")}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{session.user.name}</span>
                    <span className="text-xs text-muted-foreground">{session.user.email}</span>
                    {isStaff && (
                      <span className="mt-1 inline-flex w-fit items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                        <Shield className="h-3 w-3" />
                        {session.user.role}
                      </span>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleNav("profile")}>
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </DropdownMenuItem>
                {isStaff && (
                  <DropdownMenuItem onClick={() => handleNav("admin")}>
                    <Settings className="mr-2 h-4 w-4" />
                    Admin Panel
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button onClick={() => handleNav("login")} size="sm" className="hidden sm:flex">
              Sign In
            </Button>
          )}

          {/* Mobile Menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px]">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={brandName}
                      className="h-5 w-5 shrink-0 rounded object-cover"
                      style={{ maxWidth: "20px", maxHeight: "20px" }}
                    />
                  ) : (
                    <Package className="h-5 w-5 text-primary" />
                  )}
                  <span suppressHydrationWarning>{brandName}</span>
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-6 flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                      currentView === item.id
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                {!session && (
                  <Button onClick={() => handleNav("login")} className="mt-4">
                    Sign In / Register
                  </Button>
                )}
                {session && isStaff && (
                  <Button
                    onClick={() => handleNav("admin")}
                    variant="outline"
                    className="mt-4"
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    Admin Panel
                  </Button>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
