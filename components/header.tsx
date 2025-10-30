"use client";

import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "@/components/theme-toggle";
import { AudioWaveform, X, Menu, MessageCircle, LogOut } from "lucide-react";
import { SignInButton } from "./auth/sign-in-button";
import { useState } from "react";
import { Button } from "./ui/button";
import { useSession } from "@/lib/contexts/session-context";

export function Header() {
  const { isAuthenticated, logout, user } = useSession();
  console.log("Header: Auth state: ", {
    isAuthenticated,
    user,
  });
  const navItems = [
    { href: "/features", label: "Features" },
    { href: "/about", label: "About Aura" },
  ];

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="w-full fixed top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent">
        <header className="relative max-w-6xl mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <Link
              href="/"
              className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            >
              <AudioWaveform className="w-7 h-7 text-primary animate-pulse-gentle" />
              <div className="flex flex-col">
                <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/80">
                  Aura3.0
                </span>
              </div>
            </Link>
            <div className="flex items-center gap-4">
              <nav className="hidden md:flex items-center space-x-1">
                {navItems.map((item) => {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors relative group"
                    >
                      {item.label}
                      <span className="absolute left-0 bottom-0 w-full h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-200 origin-left"></span>
                    </Link>
                  );
                })}
              </nav>
              <div className="flex items-center gap-3">
                <ThemeToggle />
                {isAuthenticated ? (
                  <>
                    <Button
                      asChild
                      className="hidden md:flex gap-2 bg-primary/90 hover:bg-primary"
                    >
                      <Link href="/dashboard">
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Start Chat
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      onClick={logout}
                      className="text-muted-foreground hover: text-foreground transition-colors"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <SignInButton />
                )}

                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                >
                  {isMenuOpen ? (
                    <X className="h-5 w-5 " />
                  ) : (
                    <Menu className="h-5 w-5 " />
                  )}
                </Button>
              </div>
            </div>
          </div>
          {isMenuOpen && (
            <div className="md:hidden border-t border-primary/10">
              <nav className="flex flex-col space-y-1 py-4">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-primary/5 rounded-md transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
                {isAuthenticated && (
                  <Button
                    asChild
                    className="mt-2 mx-4 gap-2 bg-primary/90 hover:bg-primary"
                  >
                    <Link href="/dashboard">
                      <MessageCircle className="w-4 h-4" />
                      <span>Start Chat</span>
                    </Link>
                  </Button>
                )}
              </nav>
            </div>
          )}
        </header>
      </div>
    </div>
  );
}
