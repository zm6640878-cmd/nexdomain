import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, PublicUser } from '../types';

interface NavbarProps {
  activeView: AppView;
  currentUser: PublicUser | null;
  onNavigate: (view: AppView, anchorId?: string) => void;
}

export function Navbar({ activeView, currentUser, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLink = (view: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2D4F]/80 bg-[#060B18]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-xl font-bold tracking-tight text-[#F1F5F9] transition-colors hover:text-white whitespace-nowrap shrink-0"
        >
          NEXDOMAIN
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]"
          aria-label="Primary"
        >
          <button
            type="button"
            onClick={() => handleLink('search')}
            className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
              activeView === 'search' ? 'text-white underline underline-offset-8 decoration-[#3B82F6] decoration-2' : ''
            }`}
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'providers')}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Providers
          </button>
          <button
            type="button"
            onClick={() => handleLink('guide')}
            className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
              activeView === 'guide' ? 'text-white underline underline-offset-8 decoration-[#3B82F6] decoration-2' : ''
            }`}
          >
            Guide
          </button>
          <button
            type="button"
            onClick={() => handleLink(currentUser ? 'dashboard' : 'auth')}
            className={`transition-colors hover:text-white whitespace-nowrap shrink-0 ${
              activeView === 'dashboard' ? 'text-white underline underline-offset-8 decoration-[#3B82F6] decoration-2' : ''
            }`}
          >
            Console
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => handleLink(currentUser ? 'dashboard' : 'auth')}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            {currentUser ? 'Open Console' : 'Sign In'}
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#1E2D4F] text-[#CBD5E1] transition-colors hover:bg-[#0E172E] hover:text-white md:hidden"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#1E2D4F] bg-[#0A1122] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => handleLink('search')}
              className="rounded-lg px-3 py-3 text-left text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white"
            >
              Search Subdomains
            </button>
            <button
              type="button"
              onClick={() => handleLink('home', 'providers')}
              className="rounded-lg px-3 py-3 text-left text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white"
            >
              Free Providers
            </button>
            <button
              type="button"
              onClick={() => handleLink('guide')}
              className="rounded-lg px-3 py-3 text-left text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white"
            >
              Deployment Guide
            </button>
            <button
              type="button"
              onClick={() => handleLink(currentUser ? 'dashboard' : 'auth')}
              className="rounded-lg px-3 py-3 text-left text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-[#131E3A] hover:text-white"
            >
              Console
            </button>
            <button
              type="button"
              onClick={() => handleLink(currentUser ? 'dashboard' : 'auth')}
              className="mt-2 w-full rounded-lg bg-[#2563EB] px-4 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              {currentUser ? 'Open Console' : 'Sign In'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
