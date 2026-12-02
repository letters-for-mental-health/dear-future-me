import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, BookOpen, LogOut, ExternalLink } from 'lucide-react';
import { DfmIconSlot } from '../ui/DfmIconSlot';
import { BEFORE_IT_BREAKS_URL, navLinks } from '../../data';
import { useAuth } from '../../context/auth-context';
import { site } from '../../site';

const { beforeItBreaks: showGame, notebook: showNotebook } = site.features;

// navLinks comes from the edition config (src/site). The logo already links home,
// so "Home" is only listed in the mobile menu.
const desktopLinks = navLinks.filter((l) => l.path !== '/');

const pill = 'inline-flex items-center gap-1.5 min-h-9 px-2.5 xl:px-3 rounded-full whitespace-nowrap text-sm font-comfortaa font-semibold transition-colors';
const pillIdle = 'text-ink-muted hover:text-ink hover:bg-[#9FD89C]/20';
const pillActive = 'bg-[#9FD89C]/45 text-ink';

const row = 'flex items-center gap-2 min-h-12 px-4 rounded-xl text-base font-comfortaa font-semibold transition-colors';
const rowIdle = 'text-ink-muted hover:bg-[#9FD89C]/15 hover:text-ink';
const rowActive = 'bg-[#9FD89C]/40 text-ink';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();

  // Close the mobile menu on navigation and on Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    await signOut();
    navigate('/');
  };

  const displayName = user?.user_metadata?.name ?? user?.email?.split('@')[0] ?? 'You';

  return (
    <nav className="sticky top-0 z-50 bg-[#F9F5ED]/90 backdrop-blur-sm border-b border-[#9FD89C]/30" aria-label="Main">
      <div className="max-w-page mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 gap-4">
        <Link to="/" className="flex items-center gap-2 min-h-11 rounded-lg shrink-0" aria-label="Dear Future Me, home">
          <DfmIconSlot variant="logo" size="sm" />
          <span className="font-comfortaa font-bold text-green-deep text-[15px] leading-none whitespace-nowrap">Dear Future Me</span>
        </Link>

        {/* Desktop */}
        <div className="hidden lg:flex items-center gap-1">
          {desktopLinks.map(({ label, path }) => (
            <NavLink key={path} to={path} className={({ isActive }) => `${pill} ${isActive ? pillActive : pillIdle}`}>
              {label}
            </NavLink>
          ))}
          {showGame && (
            <a href={BEFORE_IT_BREAKS_URL} target="_blank" rel="noreferrer" className={`${pill} ${pillIdle} !hidden xl:!inline-flex`}>
              Before It Breaks <ExternalLink size={12} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}

          <span className="w-px h-5 bg-[#9FD89C]/50 mx-2" aria-hidden="true" />

          {user ? (
            <>
              {showNotebook && (
                <NavLink
                  to="/notebook"
                  title={`Signed in as ${displayName}`}
                  className={({ isActive }) => `${pill} ${isActive ? 'bg-[#FEE188]/60 text-ink' : 'text-ink-muted hover:text-ink hover:bg-[#FEE188]/30'}`}
                >
                  <BookOpen size={14} aria-hidden="true" /> My Notebook
                </NavLink>
              )}
              <button type="button" onClick={handleLogout} className={`${pill} ${pillIdle}`}>
                <LogOut size={14} aria-hidden="true" /> Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/sign-in" className={({ isActive }) => `${pill} ${isActive ? pillActive : pillIdle}`}>
                Sign In
              </NavLink>
              <Link to="/sign-up" className={`${pill} ml-1 px-4 bg-[#46744F] text-[#F9F5ED] hover:bg-[#3F6B49]`}>
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          className="lg:hidden -mr-2 p-3 rounded-xl text-ink hover:bg-[#9FD89C]/20"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div id="mobile-menu" className="lg:hidden border-t border-[#9FD89C]/25 bg-[#F9F5ED] px-4 sm:px-6 pt-2 pb-4 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="flex flex-col gap-0.5">
            {navLinks.map(({ label, path }) => (
              <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `${row} ${isActive ? rowActive : rowIdle}`}>
                {label}
              </NavLink>
            ))}
            {showGame && (
              <a href={BEFORE_IT_BREAKS_URL} target="_blank" rel="noreferrer" className={`${row} ${rowIdle}`}>
                Before It Breaks <ExternalLink size={14} aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#9FD89C]/25">
            {user ? (
              <>
                {showNotebook && (
                  <Link to="/notebook" className="flex items-center justify-center gap-1.5 min-h-12 rounded-full text-sm font-comfortaa font-bold text-ink border-2 border-[#FEE188] bg-[#FEE188]/30">
                    <BookOpen size={14} aria-hidden="true" /> My Notebook
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="first:col-span-full min-h-12 rounded-full text-sm font-comfortaa font-bold text-ink-muted border-2 border-[#9FD89C]/60">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/sign-in" className="flex items-center justify-center min-h-12 rounded-full text-sm font-comfortaa font-bold text-ink border-2 border-[#46744F]">
                  Sign In
                </Link>
                <Link to="/sign-up" className="flex items-center justify-center min-h-12 rounded-full text-sm font-comfortaa font-bold bg-[#46744F] text-[#F9F5ED] border-2 border-[#46744F]">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
