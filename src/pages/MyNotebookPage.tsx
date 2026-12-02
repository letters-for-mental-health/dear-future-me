import { useState, useEffect, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, FileText, Award, ChevronLeft, ChevronRight, LogIn, X, Check } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { PageWrapper } from '../components/layout/PageWrapper';
import { Button } from '../components/ui/Button';
import { DfmIconSlot } from '../components/ui/DfmIconSlot';
import { ENTRY_COLUMNS, type EntryRow, entries as entriesTable, deleteMyAccount, importJournalsOnce, isSealed, newEntry, softDelete } from '../lib/notebook';
import { track } from '../lib/analytics';
import { site } from '../site';

// ── Types ─────────────────────────────────────────────────────────────────────
type EntryType = 'letter' | 'note' | 'accomplishment';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface Entry {
  id: string;
  type: EntryType;
  title: string;
  body: string;
  date: string;
  dayOfWeek: string;
  // A letter the app sealed until its open date: body not loaded, not editable.
  opens?: string;
}

const TYPE_META: Record<EntryType, { label: string; short: string; icon: ReactNode; color: string; border: string }> = {
  letter: { label: 'Letter', short: 'Letter', icon: <DfmIconSlot variant="logo" size="xs" />, color: 'bg-[#FEE188]/40', border: 'border-[#FEE188]' },
  note: { label: 'Note', short: 'Note', icon: <FileText size={14} />, color: 'bg-[#9FD89C]/25', border: 'border-[#9FD89C]' },
  accomplishment: { label: 'Accomplishment', short: 'Win', icon: <Award size={14} />, color: 'bg-[#FFD1BD]/40', border: 'border-[#FFD1BD]' },
};

const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46744F]';

function toDayKey(iso: string): string {
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(iso).getDay()];
}

function toDisplayDate(iso: string): string {
  return new Date(iso).toLocaleDateString(site.locale, { month: 'short', day: 'numeric', year: 'numeric' });
}

// voice_entries.kind: the app also writes 'moment', 'reflection', 'takeaway'; they list under Notes.
const toType = (kind: string): EntryType => (kind === 'letter' ? 'letter' : kind === 'proud' ? 'accomplishment' : 'note');
const toKind = (type: EntryType) => (type === 'accomplishment' ? 'proud' : type);

function toEntry(row: EntryRow): Entry {
  const sealed = isSealed(row);
  return {
    id: row.id,
    type: toType(row.kind),
    title: row.title ?? '',
    body: sealed ? '' : row.transcript,
    date: toDisplayDate(row.created_at),
    dayOfWeek: toDayKey(row.created_at),
    opens: sealed ? toDisplayDate(row.revisit_at!) : undefined,
  };
}

// ── Grid-paper editor ─────────────────────────────────────────────────────────
function NotebookEditor({
  entry,
  saveState,
  leading,
  onUpdate,
  onDelete,
}: {
  entry: Entry;
  saveState: SaveState;
  leading: ReactNode;
  onUpdate: (updated: Entry) => void;
  onDelete: () => void;
}) {
  const [localTitle, setLocalTitle] = useState(entry.title);
  const [localBody, setLocalBody] = useState(entry.body);
  const [showDelete, setShowDelete] = useState(false);
  const days = ['s', 'm', 't', 'w', 't', 'f', 's'];
  const dayMap: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const todayIdx = dayMap[entry.dayOfWeek] ?? new Date().getDay();

  const meta = TYPE_META[entry.type];
  const dirty = localTitle !== entry.title || localBody !== entry.body;

  useEffect(() => {
    setLocalTitle(entry.title);
    setLocalBody(entry.body);
  // Reset the editor only when a different entry is opened. Depending on
  // entry.title/body would overwrite what the user is currently typing.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.id]);

  const handleBlur = () => {
    onUpdate({ ...entry, title: localTitle, body: localBody });
  };

  const status =
    saveState === 'saving' ? 'Saving…'
      : saveState === 'error' ? 'Not saved'
        : dirty ? 'Saves when you click away'
          : saveState === 'saved' ? 'Saved'
            : '';

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-3 px-3 sm:px-4 py-2 border-b border-[#c8b89a]/40 bg-[#f5f1e8] flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {leading}
          <div className={`flex items-center gap-1.5 text-xs font-comfortaa font-semibold text-[#46744F] px-2.5 py-1 rounded-full border ${meta.color} ${meta.border}`}>
            {meta.icon} {meta.label}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className={`font-comfortaa text-xs whitespace-nowrap flex items-center gap-1 ${saveState === 'error' ? 'text-[#a45a3a]' : 'text-ink-muted'}`}
          >
            {saveState === 'saved' && !dirty && <Check size={12} aria-hidden />}
            {status}
          </span>
          <button
            onClick={() => setShowDelete(true)}
            aria-label="Delete entry"
            className={`w-9 h-9 flex items-center justify-center rounded-lg text-ink-muted hover:text-[#a45a3a] hover:bg-[#FFD1BD]/30 transition-colors ${focusRing}`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Paper area */}
      <div className="flex-1 overflow-y-auto relative bg-[#faf8f2]">
        {/* Spiral rings: fixed spacing, clipped at the edge so narrow screens don't crush them. */}
        <div aria-hidden className="flex gap-[18px] overflow-hidden px-6 pt-3 pb-2 border-b border-[#c8b89a]/30">
          {Array.from({ length: 48 }).map((_, i) => (
            <div key={i} className="w-3 h-3 flex-shrink-0 rounded-full border-[1.5px] border-[#9b8c72]/45 bg-[#e4ddd0]" />
          ))}
        </div>

        {/* Date + day dots */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-2 pb-1">
          <span className="font-mono text-ink-muted text-xs tracking-widest whitespace-nowrap">date {entry.date}</span>
          <div className="flex gap-2" aria-hidden>
            {days.map((d, i) => (
              <span
                key={i}
                className={`font-mono text-xs ${i === todayIdx ? 'text-[#46744F] font-bold' : 'text-ink-muted'}`}
              >
                {d}
              </span>
            ))}
          </div>
        </div>

        {/* Grid overlay */}
        <div aria-hidden className="absolute inset-0 top-20 pointer-events-none bg-grid" style={{ backgroundSize: '20px 20px' }} />

        <div className="relative z-10 px-2 sm:px-4 pb-6 max-w-4xl">
          {/* Title box */}
          <div className="mx-2 mb-2 border border-[#46744F]/25 rounded-lg focus-within:border-[#46744F] transition-colors">
            <label htmlFor="entry-title" className="sr-only">Title</label>
            <input
              id="entry-title"
              type="text"
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              onBlur={handleBlur}
              readOnly={!!entry.opens}
              placeholder="title"
              className="w-full bg-transparent px-3 py-2.5 font-mono text-[#2d4a35] text-base sm:text-sm placeholder:text-[#46744F]/45 focus:outline-none"
            />
          </div>
          {/* Body box */}
          {entry.opens ? (
            <p className="mx-2 px-3 py-6 font-handwriting text-ink-muted text-xl">Sealed until {entry.opens}. It opens in the app on that day.</p>
          ) : (
          <div className="mx-2 border border-[#46744F]/25 rounded-lg focus-within:border-[#46744F] transition-colors">
            <label htmlFor="entry-body" className="sr-only">Entry</label>
            <textarea
              id="entry-body"
              value={localBody}
              onChange={(e) => setLocalBody(e.target.value)}
              onBlur={handleBlur}
              rows={18}
              placeholder="Start writing..."
              className="block w-full bg-transparent px-3 py-3 font-handwriting text-[#2d4a35] placeholder:text-[#46744F]/45 focus:outline-none resize-none"
              style={{ fontSize: '1.25rem', lineHeight: '1.8' }}
            />
          </div>
          )}
          {/* Char count */}
          <div className="flex justify-end mt-1 mr-2">
            <span className="font-comfortaa text-ink-muted text-xs tabular-nums">{localBody.length.toLocaleString()} characters</span>
          </div>
        </div>
      </div>

      {/* Delete confirm overlay */}
      {showDelete && (
        <div className="absolute inset-0 bg-[#F9F5ED]/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-entry-title" className="bg-[#FFFDF8] border-2 border-[#FFD1BD] rounded-2xl p-6 max-w-xs mx-4 shadow-xl text-center">
            <p id="delete-entry-title" className="font-comfortaa font-bold text-[#46744F] mb-2">Delete this entry?</p>
            <p className="font-comfortaa text-ink-muted text-sm mb-5">This can't be undone.</p>
            <div className="flex gap-3 justify-center">
              <button autoFocus onClick={() => setShowDelete(false)} className={`font-comfortaa font-semibold text-sm px-4 py-2 border-2 border-[#9FD89C] rounded-xl text-[#46744F] hover:bg-[#9FD89C]/15 transition-colors ${focusRing}`}>Cancel</button>
              <button
                onClick={() => { onDelete(); setShowDelete(false); }}
                className={`font-comfortaa font-semibold text-sm px-4 py-2 bg-[#c0583a] rounded-xl text-white hover:bg-[#a84a30] transition-colors ${focusRing}`}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function MyNotebookPage() {
  const { user, signOut } = useAuth();
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  async function deleteAccount() {
    setDeletingAccount(true);
    const { error } = await deleteMyAccount();
    if (error) { setOpError(error.message); setDeletingAccount(false); setShowDeleteAccount(false); return; }
    // Drafts live only on this device; clear them so the deletion is complete here too.
    try { localStorage.removeItem('dfm-self-letter-draft'); localStorage.removeItem('dfm-society-draft'); } catch { /* storage off */ }
    await signOut();
    navigate('/');
  }
  const navigate = useNavigate();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // Phones show one pane at a time: the entry list or the open entry.
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');
  const [loading, setLoading] = useState(false);
  const [opError, setOpError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');

  useEffect(() => {
    if (!user) return;
    loadEntries();
  // Intentionally keyed on the user id: re-fetch when the signed-in account
  // changes, not when the loader function is recreated each render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function loadEntries() {
    setLoading(true);
    setOpError('');
    await importJournalsOnce(user!.id);
    const { data, error } = await entriesTable()
      .select(ENTRY_COLUMNS)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Failed to load entries:', error);
      setOpError('Couldn\'t load your entries. Please refresh the page.');
    } else if (data) {
      const mapped = (data as EntryRow[]).map(toEntry);
      setEntries(mapped);
      setActiveId(mapped[0]?.id ?? '');
    }
    setLoading(false);
  }

  const activeEntry = entries.find((e) => e.id === activeId) ?? entries[0];

  const openEntry = (id: string) => {
    setActiveId(id);
    setSaveState('idle');
    setMobileView('editor');
  };

  const createEntry = async (type: EntryType) => {
    setOpError('');
    const { data, error } = await entriesTable()
      .insert(newEntry(toKind(type), 'Untitled', ''))
      .select(ENTRY_COLUMNS)
      .single();

    if (error) {
      console.error('Failed to create entry:', error);
      setOpError('Couldn\'t create entry. Please try again.');
      return;
    }

    const entry = toEntry(data as EntryRow);
    track('future_letter_started', { type: entry.type });
    setEntries((prev) => [entry, ...prev]);
    openEntry(entry.id);
  };

  const updateEntry = async (updated: Entry) => {
    const original = entries.find((e) => e.id === updated.id);
    // Blur with no change: skip, so updated_at only moves on real edits (the app's conflict rule).
    if (updated.opens || (original && original.title === updated.title && original.body === updated.body)) return;
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setSaveState('saving');
    const { error } = await entriesTable()
      .update({ title: updated.title, transcript: updated.body, updated_at: new Date().toISOString() })
      .eq('id', updated.id);
    if (error) {
      console.error('Failed to update entry:', error);
      if (original) setEntries((prev) => prev.map((e) => (e.id === updated.id ? original : e)));
      setOpError('Couldn\'t save changes. Please try again.');
    }
    setSaveState(error ? 'error' : 'saved');
    if (!error) track('future_letter_saved', { type: updated.type });
  };

  const deleteEntry = async () => {
    setOpError('');
    const { error } = await softDelete(activeId);
    if (error) {
      console.error('Failed to delete entry:', error);
      setOpError('Couldn\'t delete entry. Please try again.');
      return;
    }
    const remaining = entries.filter((e) => e.id !== activeId);
    setEntries(remaining);
    setActiveId(remaining[0]?.id ?? '');
    setMobileView('list');
  };

  const displayName = (user?.user_metadata?.name as string) ?? user?.email?.split('@')[0] ?? 'You';

  // Gate: not logged in
  if (!user) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto px-4 py-24 text-center">
          <DfmIconSlot variant="notebook" size="lg" className="mx-auto mb-6" />
          <h1 className="font-comfortaa font-bold text-[#46744F] text-2xl mb-3">Your Notebook</h1>
          <p className="font-handwriting text-ink-muted text-xl mb-8 leading-relaxed">
            All your letters, notes, and accomplishments live here. Sign in to see them.
          </p>
          <Button variant="primary" onClick={() => navigate('/sign-in')} className="inline-flex items-center gap-2">
            <LogIn size={18} aria-hidden /> Sign in to continue
          </Button>
          <p className="font-comfortaa text-sm text-ink-muted mt-6">
            New here?{' '}
            <Link to="/sign-up" className="text-[#46744F] font-semibold underline underline-offset-2">
              Create an account
            </Link>
          </p>
        </div>
      </PageWrapper>
    );
  }

  // Folder groups
  const groups: { label: string; type: EntryType; icon: ReactNode; color: string }[] = [
    { label: 'Letters', type: 'letter', icon: <DfmIconSlot variant="logo" size="xs" />, color: 'text-[#8a7420]' },
    { label: 'Accomplishments', type: 'accomplishment', icon: <Award size={14} />, color: 'text-[#a45a3a]' },
    { label: 'Notes', type: 'note', icon: <FileText size={14} />, color: 'text-[#46744F]' },
  ];

  const editorLeading = (
    <>
      <button
        onClick={() => setMobileView('list')}
        className={`md:hidden flex items-center gap-1 font-comfortaa text-xs font-semibold text-[#46744F] px-2 h-9 -ml-1 rounded-lg hover:bg-[#9FD89C]/20 transition-colors ${focusRing}`}
      >
        <ChevronLeft size={16} aria-hidden /> Entries
      </button>
      <button
        onClick={() => setSidebarOpen((o) => !o)}
        aria-label={sidebarOpen ? 'Hide entry list' : 'Show entry list'}
        aria-expanded={sidebarOpen}
        className={`hidden md:flex w-9 h-9 rounded-lg border border-[#c8b89a]/50 items-center justify-center text-ink-muted hover:text-[#46744F] hover:bg-[#ece8e0] transition-colors ${focusRing}`}
      >
        <ChevronRight size={16} className={`transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
      </button>
    </>
  );

  return (
    <div className="flex h-[calc(100dvh-4rem)] overflow-hidden bg-[#f2ede3]">

      {/* ── Sidebar ──────────────────────────────────────────────────────────── */}
      <aside
        aria-label="Notebook entries"
        className={`${mobileView === 'list' ? 'flex' : 'hidden'} md:flex flex-col w-full border-r border-[#c8b89a]/40 bg-[#f5f1e8] transition-[width] duration-300 flex-shrink-0 ${sidebarOpen ? 'md:w-72' : 'md:w-0 md:overflow-hidden md:border-r-0'}`}
      >
        {/* Sidebar header */}
        <div className="px-4 pt-4 pb-3 border-b border-[#c8b89a]/30">
          <div className="flex items-center justify-between mb-1">
            <h1 className="font-comfortaa font-bold text-[#46744F] text-base">My notebook</h1>
            <DfmIconSlot variant="notebook" size="xs" />
          </div>
          <p className="font-comfortaa text-xs text-ink-muted">
            {loading ? 'Loading…' : opError && entries.length === 0 ? 'Couldn’t load entries' : `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} · only you can see these`}
          </p>
        </div>

        {/* Errors on phones: the editor pane (and its banner) is hidden while the list shows. */}
        {opError && (
          <p role="alert" className="md:hidden px-4 py-2 bg-[#FFD1BD]/50 border-b border-[#FFD1BD] font-comfortaa text-xs text-ink">{opError}</p>
        )}

        {/* New entry */}
        <div className="px-3 py-3 border-b border-[#c8b89a]/30">
          <p className="font-comfortaa text-xs font-semibold uppercase tracking-wider text-ink-muted px-1 mb-2">New</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(['letter', 'note', 'accomplishment'] as EntryType[]).map((t) => (
              <button
                key={t}
                onClick={() => createEntry(t)}
                className={`flex items-center justify-center gap-1 font-comfortaa text-xs font-semibold py-2.5 rounded-xl border-2 transition-colors ${focusRing} ${
                  t === 'letter'
                    ? 'bg-[#46744F] text-[#F9F5ED] border-[#46744F] hover:bg-[#3F6B49]'
                    : 'border-[#9FD89C] text-[#46744F] hover:bg-[#9FD89C]/20'
                }`}
              >
                <Plus size={12} aria-hidden /> {TYPE_META[t].short}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate('/society/write')}
            className={`w-full mt-2 flex items-center justify-center gap-1.5 font-comfortaa font-semibold text-xs text-[#46744F] border-2 border-[#B7E3FF] bg-[#B7E3FF]/20 rounded-xl py-2.5 hover:border-[#46744F] transition-colors ${focusRing}`}
          >
            Write to Society
          </button>
        </div>

        {/* Account deletion (App Store 5.1.1(v)) */}
        <div className="px-3 py-2 border-b border-[#c8b89a]/30">
          <button onClick={() => setShowDeleteAccount(true)} className={`font-comfortaa text-[11px] text-ink-muted underline underline-offset-2 hover:text-[#c0583a] transition-colors ${focusRing}`}>
            Delete account
          </button>
        </div>

        {/* File tree */}
        <nav className="flex-1 overflow-y-auto py-2" aria-label="Entries" aria-busy={loading}>
          {loading ? (
            <div className="px-3 flex flex-col gap-2 pt-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-9 rounded-lg bg-[#e8e0d0]/60 animate-pulse motion-reduce:animate-none" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="font-comfortaa text-xs text-ink-muted px-4 py-3 leading-relaxed">
              {opError ? 'Your entries didn’t load.' : 'Nothing here yet. Start with a letter to your future self.'}
              {opError && (
                <button onClick={loadEntries} className="block mt-3 dfm-link underline">Try again</button>
              )}
            </p>
          ) : (
            groups.map(({ label, type, icon, color }) => {
              const group = entries.filter((e) => e.type === type);
              if (group.length === 0) return null;
              return (
                <div key={type} className="mb-2">
                  <div className={`flex items-center gap-1.5 px-4 py-1.5 font-comfortaa font-bold text-xs uppercase tracking-wider ${color}`}>
                    {icon} {label}
                  </div>
                  <ul>
                    {group.map((entry) => {
                      const active = activeEntry?.id === entry.id;
                      return (
                        <li key={entry.id} className="px-1.5">
                          <button
                            onClick={() => openEntry(entry.id)}
                            aria-current={active ? 'true' : undefined}
                            className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${focusRing} ${
                              active ? 'md:bg-[#e8e0d0] text-ink' : 'text-[#46744F] hover:bg-[#ece8e0]'
                            }`}
                          >
                            <span className="flex-1 min-w-0">
                              <span className={`block font-comfortaa text-sm md:text-xs truncate ${entry.title.trim() && entry.title !== 'Untitled' ? '' : 'italic text-ink-muted'}`}>
                                {entry.title.trim() || 'Untitled'}
                              </span>
                              <span className="block font-comfortaa text-xs text-ink-muted">{entry.opens ? `Opens ${entry.opens}` : entry.date}</span>
                            </span>
                            <ChevronRight size={14} aria-hidden className={`flex-shrink-0 text-ink-muted ${active ? 'md:visible' : 'md:invisible'}`} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </nav>

        {/* User tag */}
        <div className="px-4 py-3 border-t border-[#c8b89a]/30">
          <p className="font-comfortaa text-xs text-ink-muted truncate">Signed in as {displayName}</p>
        </div>
      </aside>

      {/* ── Editor ───────────────────────────────────────────────────────────── */}
      <div className={`${mobileView === 'editor' ? 'flex' : 'hidden'} md:flex flex-1 flex-col relative overflow-hidden`}>
        {/* Operation error banner */}
        {opError && (
          <div role="alert" className="flex items-center justify-between px-4 py-2 bg-[#FFD1BD]/50 border-b border-[#FFD1BD] flex-shrink-0 z-10">
            <span className="font-comfortaa text-ink text-xs">{opError}</span>
            <button onClick={() => setOpError('')} aria-label="Dismiss" className={`ml-3 w-8 h-8 flex items-center justify-center rounded-lg text-ink-muted hover:text-[#46744F] transition-colors ${focusRing}`}>
              <X size={14} />
            </button>
          </div>
        )}

        {activeEntry ? (
          <NotebookEditor
            key={activeEntry.id}
            entry={activeEntry}
            saveState={saveState}
            leading={editorLeading}
            onUpdate={updateEntry}
            onDelete={deleteEntry}
          />
        ) : (
          <div className="flex-1 flex flex-col relative bg-[#faf8f2]">
            <div className="px-3 sm:px-4 py-2 border-b border-[#c8b89a]/40 bg-[#f5f1e8] flex items-center gap-2 h-[53px]">
              {editorLeading}
            </div>
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
              <DfmIconSlot variant="pencil" size="lg" className="mb-4" />
              {loading ? (
                <p className="font-comfortaa text-ink-muted text-sm">Opening your notebook…</p>
              ) : opError ? (
                <>
                  <p className="font-comfortaa font-bold text-[#46744F] mb-2">Your entries didn’t load.</p>
                  <p className="font-comfortaa text-ink-muted text-sm mb-5">Check your connection and try again.</p>
                  <Button variant="secondary" size="sm" onClick={loadEntries}>Try again</Button>
                </>
              ) : (
                <>
                  <p className="font-comfortaa font-bold text-[#46744F] text-lg mb-2">Your notebook is empty</p>
                  <p className="font-handwriting text-ink-muted text-xl mb-6 max-w-sm leading-relaxed">
                    Write a letter to the person you’ll be in a few months. Only you will see it.
                  </p>
                  <Button variant="primary" onClick={() => createEntry('letter')}>Write your first letter</Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {showDeleteAccount && (
        <div className="fixed inset-0 bg-[#F9F5ED]/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" className="bg-[#FFFDF8] border-2 border-[#FFD1BD] rounded-2xl p-6 max-w-sm mx-4 shadow-xl text-center">
            <p id="delete-account-title" className="font-comfortaa font-bold text-[#5D8E67] mb-2">Delete your account?</p>
            <p className="font-comfortaa text-ink-muted text-sm mb-5">Your sign-in, notebook, letters and stories are erased from our server. This can't be undone.</p>
            <div className="flex gap-3 justify-center">
              <button autoFocus disabled={deletingAccount} onClick={() => setShowDeleteAccount(false)} className={`font-comfortaa font-semibold text-sm px-4 py-2 border-2 border-[#9FD89C] rounded-xl text-[#5D8E67] hover:bg-[#9FD89C]/15 transition-colors ${focusRing}`}>Cancel</button>
              <button disabled={deletingAccount} onClick={deleteAccount} className={`font-comfortaa font-semibold text-sm px-4 py-2 bg-[#c0583a] rounded-xl text-white hover:bg-[#a84a30] disabled:opacity-60 transition-colors ${focusRing}`}>
                {deletingAccount ? 'Deleting…' : 'Delete account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
