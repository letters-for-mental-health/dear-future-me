import { Heart } from 'lucide-react';
import { LogoSlot } from '../ui/LogoSlot';
import { PartnerLogoSlot } from '../ui/PartnerLogoSlot';
import { footerLinks } from '../../data';
import { Link } from 'react-router-dom';
import { site } from '../../site';

const link = 'inline-flex items-center min-h-11 min-w-11 text-sm font-comfortaa text-ink-muted hover:text-ink hover:underline underline-offset-4 transition-colors';

export function Footer() {
  return (
    <footer className="bg-[#F9F5ED] border-t border-[#9FD89C]/40 mt-auto">
      <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr] gap-10 mb-10">
          <div className="flex flex-col gap-3 sm:col-span-2 md:col-span-1">
            <LogoSlot size="lg" />
            <p className="font-handwriting text-ink-muted text-lg leading-snug max-w-xs">
              A space for students to pause, reflect, and remember they are more than what they achieve.
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="font-comfortaa font-bold text-green-deep mb-4 text-xs uppercase tracking-widest">Pages</h2>
            <ul className="flex flex-col">
              {footerLinks.map(({ label, path }) => (
                <li key={path}>
                  <Link to={path} className={link}>{label}</Link>
                </li>
              ))}
              {/* The fact sheet has US data only. Static page, not a router route, so a plain anchor. */}
              {site.id === 'us' && (
                <li>
                  <a href="/factsheet" className={link}>Program Fact Sheet</a>
                </li>
              )}
            </ul>
          </nav>

          <div>
            <h2 className="font-comfortaa font-bold text-green-deep mb-4 text-xs uppercase tracking-widest">In collaboration with</h2>
            <PartnerLogoSlot name="NeuroHealth Alliance" className="w-fit" />
          </div>
        </div>

        <div className="border-t border-[#9FD89C]/30 pt-6">
          <p className="text-xs font-comfortaa text-ink-muted flex items-center gap-1">
            © 2026 Dear Future Me. Made with <Heart size={11} className="text-[#e8a487]" fill="currentColor" aria-label="love" /> for students.
          </p>
        </div>
      </div>
    </footer>
  );
}
