import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { env, isLive } from './integrations';

/** null only when the Supabase env vars are missing (the app then shows a setup screen). */
export const supabase: SupabaseClient | null = isLive.backend ? createClient(env.supabaseUrl!, env.supabaseAnonKey!, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

export const sb = (): SupabaseClient => {
  if (!supabase) throw new Error('The database is not connected.');
  return supabase;
};

export async function signUpWithPassword(email: string, password: string, name: string): Promise<{ needsConfirm: boolean }> {
  const { data, error } = await sb().auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: location.origin } });
  if (error) throw error;
  return { needsConfirm: !data.session };
}
export async function signInWithPassword(email: string, password: string) {
  const { error } = await sb().auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signInWithEmail(email: string) {
  const { error } = await sb().auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin } });
  if (error) throw error;
}
export async function signInWithGoogle() {
  const { error } = await sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
  if (error) throw error;
}
export async function resetPassword(email: string) {
  const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: location.origin });
  if (error) throw error;
}
export const signOut = () => { try { sessionStorage.removeItem('tbr-owner-landed'); } catch { /* blocked */ } return supabase?.auth.signOut(); };
export type { Session };
