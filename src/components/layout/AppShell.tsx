import { type ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { AllianceBanner } from '../banners/AllianceBanner';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex flex-col min-h-screen bg-[#F9F5ED]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#46744F] focus:text-[#F9F5ED] focus:font-comfortaa focus:font-bold focus:text-sm"
      >
        Skip to content
      </a>
      <AllianceBanner />
      <Navbar />
      <div id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </div>
      <Footer />
    </div>
  );
}
