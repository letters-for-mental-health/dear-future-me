import supabase from '../supabase/client';

// One notebook for the site and the DFM app: public.voice_entries (CLOUD_SYNC.md §2 on
// voice-v1). The app syncs by "newest updated_at wins", so every edit sets updated_at,
// and delete is a soft delete (deleted_at) so the app's devices drop their copies too.

export const ENTRY_COLUMNS = 'id, kind, title, transcript, created_at, updated_at, revisit_at, delivered_at';

export type EntryRow = {
  id: string;
  kind: string;
  title: string | null;
  transcript: string;
  created_at: string;
  updated_at: string;
  revisit_at: string | null;
  delivered_at: string | null;
};

export const entries = () => supabase.from('voice_entries');

// The app keeps a letter sealed until its open date; the site never shows it early.
export const isSealed = (r: EntryRow) =>
  !!r.revisit_at && !r.delivered_at && new Date(r.revisit_at) > new Date();

export function newEntry(kind: string, title: string, transcript: string) {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), kind, title, transcript, source: 'typed', device: 'website', created_at: now, updated_at: now };
}

export function softDelete(id: string) {
  const now = new Date().toISOString();
  return entries().update({ deleted_at: now, updated_at: now }).eq('id', id);
}

// Copies the user's old `journals` rows in. The server makes repeat calls a no-op;
// this just skips the round trip after the first success in this page load.
const imported = new Set<string>();
export async function importJournalsOnce(userId: string) {
  if (imported.has(userId)) return;
  const { error } = await supabase.rpc('import_journals');
  if (error) console.error('import_journals failed:', error);
  else imported.add(userId);
}

// Self-service account deletion (App Store 5.1.1(v)). delete_my_account() removes the
// auth user; every user table cascades. Sign out locally after it resolves.
export function deleteMyAccount() {
  return supabase.rpc('delete_my_account');
}
