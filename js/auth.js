import { db, run } from './supabase.js';
import { LOGIN_DOMAIN } from './config.js';

let profile = null; // { id, display_name, role } of the signed-in person

export async function loadProfile() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return (profile = null);
  profile = await run(db.from('profiles').select('id, display_name, role').eq('id', session.user.id).maybeSingle());
  if (!profile) {
    await db.auth.signOut();
    throw new Error('This person has no profile yet. Add a row for them in the profiles table.');
  }
  return profile;
}

export async function signIn(name, pin) {
  // A full email signs in as-is; a short name becomes name@farm.local.
  const login = name.trim().toLowerCase();
  const email = login.includes('@') ? login : `${login}@${LOGIN_DOMAIN}`;
  const { error } = await db.auth.signInWithPassword({ email, password: pin });
  if (error) throw new Error('That name and PIN did not match.');
  return loadProfile();
}

export async function signOut() {
  await db.auth.signOut();
  profile = null;
}

export const currentProfile = () => profile;
export const isOwner = () => profile?.role === 'owner';
