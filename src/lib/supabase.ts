import { createClient, User as SupabaseAuthUser, Session } from '@supabase/supabase-js';
import {
  VetAppointment,
  User as AppUser,
  UserRole,
  Animal,
  AnimalSpecies,
  HealthStatus,
  LoginCredentialRecord,
  LoginAuthMethod,
} from '../types/livestock';

// Helper function to format and clean Supabase URLs
function sanitizeSupabaseUrl(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  
  let cleaned = rawUrl.trim().replace(/^['"]|['"]$/g, '').trim();
  if (!cleaned) return null;

  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    cleaned = `https://${cleaned}`;
  }

  // Strip trailing slashes
  cleaned = cleaned.replace(/\/+$/, '');

  // If user or environment variable included /rest/v1 or /rest or /auth/v1, strip it so PostgREST doesn't 404 with PGRST125
  cleaned = cleaned.replace(/\/(rest|auth|storage|graphql)(\/v\d+)?\/?$/i, '');
  cleaned = cleaned.replace(/\/+$/, '');

  if (!cleaned || cleaned.includes('your-project.supabase.co')) return null;

  try {
    const parsed = new URL(cleaned);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? cleaned : null;
  } catch {
    return null;
  }
}

function sanitizeSupabaseKey(rawKey?: string): string | null {
  if (!rawKey || typeof rawKey !== 'string') return null;
  const cleaned = rawKey.trim().replace(/^['"]|['"]$/g, '').trim();
  return cleaned && cleaned !== 'your_supabase_anon_key' ? cleaned : null;
}

// Supabase project configurations
const rawUrl = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_SUPABASE_URL : undefined;
const rawKey = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_SUPABASE_ANON_KEY : undefined;
const rawGoogleClientId = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GOOGLE_CLIENT_ID : undefined;

const configuredSupabaseUrl = sanitizeSupabaseUrl(rawUrl);
const configuredSupabaseKey = sanitizeSupabaseKey(rawKey);

export const isSupabaseConfigured = Boolean(configuredSupabaseUrl && configuredSupabaseKey);
// These placeholders ensure a missing configuration fails closed instead of silently using a different project.
export const SUPABASE_URL = configuredSupabaseUrl || 'https://supabase.invalid';
export const SUPABASE_ANON_KEY = configuredSupabaseKey || 'missing-supabase-anon-key';

const GOOGLE_CLIENT_ID = typeof rawGoogleClientId === 'string' ? rawGoogleClientId.trim() : '';

type GoogleIdentityCredentialResponse = { credential?: string };
type GoogleIdentityPromptNotification = {
  isNotDisplayed?: () => boolean;
  isSkippedMoment?: () => boolean;
  isDismissedMoment?: () => boolean;
};

interface GoogleIdentityApi {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (response: GoogleIdentityCredentialResponse) => void | Promise<void>;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        ux_mode?: 'popup' | 'redirect';
      }) => void;
      prompt: (listener?: (notification: GoogleIdentityPromptNotification) => void) => void;
      renderButton: (parent: HTMLElement, options: {
        theme?: 'outline' | 'outline_dark' | 'filled_blue' | 'filled_black';
        size?: 'large' | 'medium' | 'small';
        text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
        shape?: 'rectangular' | 'pill' | 'circle' | 'square';
        width?: number;
      }) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityApi;
  }
}

let googleIdentityScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Identity Services is only available in a browser.'));
  }

  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleIdentityScriptPromise) return googleIdentityScriptPromise;

  googleIdentityScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity-services]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Could not load Google Identity Services.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentityServices = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Google Identity Services.'));
    document.head.appendChild(script);
  });

  return googleIdentityScriptPromise;
}

/**
 * Renders Google's own branded sign-in button. Google owns the click interaction,
 * which enables its popup UX instead of the Supabase-hosted OAuth redirect.
 */
export async function renderGoogleIdentityButton(
  container: HTMLElement,
  onCredential: (credential: string) => void | Promise<void>,
  width = 320,
): Promise<void> {
  if (!isSupabaseConfigured || !GOOGLE_CLIENT_ID) {
    throw new Error('Google sign-in is not configured for this deployment.');
  }

  await loadGoogleIdentityScript();
  const googleIdentity = window.google?.accounts?.id;
  if (!googleIdentity) {
    throw new Error('Google sign-in is unavailable in this browser.');
  }

  googleIdentity.initialize({
    client_id: GOOGLE_CLIENT_ID,
    ux_mode: 'popup',
    cancel_on_tap_outside: true,
    callback: async (response) => {
      if (response?.credential) await onCredential(response.credential);
    },
  });

  container.replaceChildren();
  googleIdentity.renderButton(container, {
    theme: 'filled_black',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    width: Math.min(400, Math.max(120, width)),
  });
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export interface SupabaseResponse<T> {
  data: T | null;
  error: string | null;
  isBackendSaved: boolean;
}

/**
 * Maps Supabase Auth User object to application User model
 */
export function mapSupabaseUserToAppUser(sbUser: SupabaseAuthUser, dbProfile?: any): AppUser {
  const metadata = sbUser.user_metadata || {};
  // Prefer DB profile data, fallback to auth metadata, then defaults
  const role: UserRole = dbProfile?.role || (metadata.role as UserRole) || 'farmer';
  const name = dbProfile?.full_name || metadata.full_name || metadata.name || sbUser.email?.split('@')[0] || 'Herd Manager';

  // Default avatars based on role
  const defaultAvatars: Record<UserRole, string> = {
    admin: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    farmer: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
    veterinarian: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
    worker: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  };

  const avatar = dbProfile?.avatar_url || metadata.avatar_url || metadata.picture || defaultAvatars[role] || defaultAvatars.farmer;

  return {
    id: sbUser.id,
    name: name,
    email: dbProfile?.email || sbUser.email || '',
    phone: dbProfile?.phone || metadata.phone || '',
    role: role,
    farmName: dbProfile?.farm_name || metadata.farm_name || '',
    avatar: avatar,
    licenseNumber: dbProfile?.license_number || metadata.license_number || (role === 'veterinarian' ? 'VET-DVM-STATE-892' : undefined),
    assignedBarns: dbProfile?.assigned_barns || metadata.assigned_barns || (role === 'worker' ? ['Barn Alpha', 'Barn Beta', 'Isolation Wing'] : undefined),
    createdAt: dbProfile?.created_at || sbUser.created_at,
  };
}

/**
 * Legacy Supabase-hosted Google OAuth flow used as a compatibility fallback.
 */
async function supabaseSignInWithGoogleOAuth(options?: {
  preferPopup?: boolean;
}): Promise<{ error: string | null; url?: string }> {
  if (!isSupabaseConfigured) {
    return {
      error: 'Supabase is not configured for this deployment. Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_GOOGLE_CLIENT_ID in Vercel Environment Variables and redeploy.',
    };
  }
  try {
    const redirectUrl = typeof window !== 'undefined' ? window.location.origin : undefined;
    
    // We request the OAuth URL from Supabase with skipBrowserRedirect so we can safely handle iframe/popup
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data?.url) {
      const isIframe = typeof window !== 'undefined' && window.self !== window.top;
      const shouldUsePopup = options?.preferPopup ?? isIframe;

      if (shouldUsePopup && typeof window !== 'undefined') {
        const width = 550;
        const height = 650;
        const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
        const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
        
        const popup = window.open(
          data.url,
          'google_oauth_popup',
          `width=${width},height=${height},left=${left},top=${top},status=no,menubar=no,toolbar=no,location=no,resizable=yes`
        );

        if (!popup || popup.closed || typeof popup.closed === 'undefined') {
          // If popup is blocked by browser policies, open in top window or redirect
          window.location.href = data.url;
        }
      } else if (typeof window !== 'undefined') {
        window.location.href = data.url;
      }
    }

    return { error: null, url: data?.url || undefined };
  } catch (err: any) {
    return { error: err.message || 'Failed to initialize Google OAuth' };
  }
}

/**
 * Checks if current window is an OAuth popup callback and notifies opener
 */
export function handleOAuthPopupCallback(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.opener && window.name === 'google_oauth_popup') {
      const hash = window.location.hash;
      const search = window.location.search;
      if (hash.includes('access_token=') || search.includes('code=')) {
        window.opener.postMessage({ type: 'SUPABASE_GOOGLE_AUTH_SUCCESS' }, window.location.origin);
        setTimeout(() => {
          window.close();
        }, 500);
        return true;
      }
    }
  } catch (e) {
    // ignore cross-origin access issues
  }
  return false;
}

/**
 * Extracts and cleans OAuth errors from URL hash/query parameters
 */
export function extractOAuthErrorFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.location.hash ? window.location.hash.substring(1) : '';
    const search = window.location.search ? window.location.search.substring(1) : '';
    const params = new URLSearchParams(hash || search);
    const errorMsg = params.get('error_description') || params.get('error');
    if (errorMsg) {
      window.history.replaceState(null, '', window.location.pathname);
      return decodeURIComponent(errorMsg.replace(/\+/g, ' '));
    }
  } catch (e) {
    // ignore
  }
  return null;
}

/**
 * Fetch or synchronize user profile from Supabase profiles table
 */
export async function getOrSyncUserProfile(sbUser: SupabaseAuthUser): Promise<{ appUser: AppUser; isNewOAuthUser: boolean }> {
  let dbProfile: any = null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', sbUser.id)
      .maybeSingle();

    if (!error && data) {
      dbProfile = data;
    }
  } catch (e) {
    console.warn('Profiles table sync check notice:', e);
  }

  // Check if role is unset in metadata, DB, and local storage (new Google OAuth user)
  const storedRole = localStorage.getItem(`livestock_role_${sbUser.id}`);
  const hasEstablishedRole = !!dbProfile?.role || !!sbUser.user_metadata?.role || !!storedRole;
  const isNewOAuthUser = !hasEstablishedRole;

  let appUser: AppUser;
  if (dbProfile) {
    appUser = mapSupabaseUserToAppUser(sbUser, dbProfile);
    if (storedRole && !dbProfile.role) {
      appUser.role = storedRole as UserRole;
    }
  } else {
    appUser = mapSupabaseUserToAppUser(sbUser);
    if (storedRole) {
      appUser.role = storedRole as UserRole;
    }
    // Attempt non-blocking profile creation
    try {
      await supabase.from('profiles').upsert([
        {
          id: sbUser.id,
          email: sbUser.email,
          full_name: appUser.name,
          role: appUser.role,
          farm_name: appUser.farmName || 'Green Meadows Dairy & Ranch',
          phone: appUser.phone || '',
          avatar_url: appUser.avatar,
          updated_at: new Date().toISOString(),
        },
      ]);
    } catch (upsertErr) {
      console.warn('Auto profile upsert warning:', upsertErr);
    }
  }

  return { appUser, isNewOAuthUser };
}

/**
 * Update user profile & role in Supabase auth and profiles table
 */
export async function updateUserProfile(params: {
  userId: string;
  fullName?: string;
  role: UserRole;
  farmName?: string;
  phone?: string;
  avatarUrl?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Update Supabase Auth user metadata
    await supabase.auth.updateUser({
      data: {
        full_name: params.fullName,
        name: params.fullName,
        role: params.role,
        farm_name: params.farmName,
        phone: params.phone,
        avatar_url: params.avatarUrl,
      },
    });

    // 2. Persist to profiles table
    const { error } = await supabase.from('profiles').upsert([
      {
        id: params.userId,
        full_name: params.fullName,
        role: params.role,
        farm_name: params.farmName,
        phone: params.phone,
        avatar_url: params.avatarUrl,
        updated_at: new Date().toISOString(),
      },
    ]);

    if (error) {
      console.warn('Profiles table update notice:', error.message);
    }

    localStorage.setItem(`livestock_role_${params.userId}`, params.role);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to update profile' };
  }
}

/**
 * Sign up a new user with Supabase Auth and save profile metadata
 */
export async function supabaseSignUp(params: {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  farmName?: string;
  phone?: string;
}): Promise<{ user: AppUser | null; session: Session | null; error: string | null; confirmationRequired: boolean }> {
  if (!isSupabaseConfigured) {
    return {
      user: null,
      session: null,
      error: 'Supabase is not configured for this deployment. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.',
      confirmationRequired: false,
    };
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName,
          name: params.fullName,
          role: params.role,
          farm_name: params.farmName || 'Green Meadows Dairy & Ranch',
          phone: params.phone || '+1 (555) 439-0192',
        },
      },
    });

    if (error) {
      return { user: null, session: null, error: error.message, confirmationRequired: false };
    }

    if (!data.user) {
      return { user: null, session: null, error: 'Registration failed to create user.', confirmationRequired: false };
    }

    // Try to record profile to 'profiles' table if it exists in Supabase
    try {
      await supabase.from('profiles').upsert([
        {
          id: data.user.id,
          email: params.email,
          full_name: params.fullName,
          role: params.role,
          farm_name: params.farmName || 'Green Meadows Dairy & Ranch',
          updated_at: new Date().toISOString(),
        },
      ]);
    } catch (profileErr) {
      // Non-blocking: table might not exist or be restricted by RLS
      console.warn('Profiles table sync note:', profileErr);
    }

    const appUser = mapSupabaseUserToAppUser(data.user);
    const confirmationRequired = !data.session && !!data.user;

    return {
      user: appUser,
      session: data.session,
      error: null,
      confirmationRequired,
    };
  } catch (err: any) {
    return {
      user: null,
      session: null,
      error: err.message || 'An unexpected error occurred during signup.',
      confirmationRequired: false,
    };
  }
}

/**
 * Sign in existing user with email and password via Supabase
 */
export async function supabaseSignIn(
  email: string,
  password: string
): Promise<{ user: AppUser | null; session: Session | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    return {
      user: null,
      session: null,
      error: 'Supabase is not configured for this deployment. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.',
    };
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { user: null, session: null, error: error.message };
    }

    if (!data.user) {
      return { user: null, session: null, error: 'User record not found.' };
    }

    const appUser = mapSupabaseUserToAppUser(data.user);
    return { user: appUser, session: data.session, error: null };
  } catch (err: any) {
    return { user: null, session: null, error: err.message || 'Failed to authenticate.' };
  }
}

/**
 * Sign out current user from Supabase
 */
export async function supabaseSignOut(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  } catch (err: any) {
    return { error: err.message || 'Sign out failed' };
  }
}

/**
 * Send password reset email via Supabase
 */
export async function supabaseResetPassword(email: string): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      error: 'Supabase is not configured for this deployment. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.',
    };
  }
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || 'Password reset request failed' };
  }
}

/**
 * Update authenticated user's email address via Supabase Auth.
 * Supabase sends a confirmation link or 6-digit OTP to the new email address.
 */
export async function supabaseUpdateEmail(newEmail: string): Promise<{
  data: any;
  error: string | null;
  confirmationSent: boolean;
}> {
  try {
    const { data, error } = await supabase.auth.updateUser({
      email: newEmail,
    });

    if (error) {
      return { data: null, error: error.message, confirmationSent: false };
    }

    return { data, error: null, confirmationSent: true };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to update email address', confirmationSent: false };
  }
}

/**
 * Verify 6-digit OTP code for email change, signup confirmation, or recovery
 */
export async function supabaseVerifyOtp(params: {
  email: string;
  token: string;
  type?: 'email_change' | 'recovery' | 'signup' | 'magiclink' | 'email';
}): Promise<{
  session: Session | null;
  user: AppUser | null;
  error: string | null;
}> {
  try {
    const otpType: any = params.type || 'email_change';
    const { data, error } = await supabase.auth.verifyOtp({
      email: params.email,
      token: params.token.trim(),
      type: otpType,
    });

    if (error) {
      return { session: null, user: null, error: error.message };
    }

    const appUser = data.user ? mapSupabaseUserToAppUser(data.user) : null;
    return { session: data.session, user: appUser, error: null };
  } catch (err: any) {
    return { session: null, user: null, error: err.message || 'OTP verification failed' };
  }
}

/**
 * Update authenticated user's password in Supabase Auth
 */
export async function supabaseUpdatePassword(newPassword: string): Promise<{
  data: any;
  error: string | null;
}> {
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to update password' };
  }
}

/**
 * General user update method supporting email, password, and custom metadata
 */
export async function supabaseUpdateUser(attributes: {
  email?: string;
  password?: string;
  data?: Record<string, any>;
}): Promise<{ data: any; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.updateUser(attributes);
    if (error) {
      return { data: null, error: error.message };
    }
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to update user' };
  }
}

/**
 * Map a raw Supabase database row to the application's Animal interface
 */
export function mapSupabaseRowToAnimal(row: any): Animal {
  const id = row.id ? String(row.id) : (row.tag_number ? `LST-${String(row.tag_number).replace(/[^0-9]/g, '').slice(-4) || '1000'}` : `LST-${Math.floor(1000 + Math.random() * 9000)}`);
  const tagNumber = row.tag_number || row.tagNumber || `TAG-${id}`;
  const species = (row.species as AnimalSpecies) || 'cattle';
  const ageVal = row.age ?? row.age_months ?? row.ageMonths;
  const age = ageVal !== undefined && ageVal !== null && Number.isFinite(Number(ageVal)) ? Number(ageVal) : 24;
  const weightVal = row.weight ?? row.weight_kg ?? row.weightKg;
  const weight = weightVal !== undefined && weightVal !== null && Number.isFinite(Number(weightVal)) ? Number(weightVal) : 500;
  const idealWeightVal = row.ideal_weight ?? row.ideal_weight_kg ?? row.idealWeightKg;
  const idealWeight = idealWeightVal !== undefined && idealWeightVal !== null && Number.isFinite(Number(idealWeightVal)) ? Number(idealWeightVal) : weight;
  const healthScoreVal = row.health_score ?? row.healthScore;
  const healthScore = healthScoreVal !== undefined && healthScoreVal !== null && Number.isFinite(Number(healthScoreVal)) ? Number(healthScoreVal) : 92;
  const bcsVal = row.bcs_score ?? row.bcsScore;
  const bcsScore = bcsVal !== undefined && bcsVal !== null && Number.isFinite(Number(bcsVal)) ? Number(bcsVal) : 3.5;

  return {
    id: id,
    tagNumber: tagNumber,
    name: row.name || 'Unnamed Animal',
    species: species,
    breed: row.breed || 'Standard',
    gender: (row.gender === 'male' || row.gender === 'female') ? row.gender : 'female',
    dob: row.dob || '2023-01-01',
    ageMonths: age,
    weightKg: weight,
    idealWeightKg: idealWeight,
    penLocation: row.pen_location || row.penLocation || 'Main Barn Stall 1',
    status: (row.health_status as HealthStatus) || (row.status as HealthStatus) || 'healthy',
    healthScore: healthScore,
    photoUrl: row.photo_url || row.photoUrl || row.image_url || 'https://images.unsplash.com/photo-1546445317-29f4545e9d53?auto=format&fit=crop&w=800&q=80',
    bcsScore: bcsScore,
    lastCheckup: row.last_checkup || row.lastCheckup || new Date().toISOString().split('T')[0],
    assignedVet: row.assigned_vet || row.assignedVet || 'Dr. Sarah Jenkins, DVM',
    qrData: row.qr_data || row.qrData || `LIVESTOCKAI://ANIMAL/${id}?tag=${tagNumber}&farm=GreenMeadows`,
    vitals: row.vitals || undefined,
    weightHistory: Array.isArray(row.weight_history) ? row.weight_history : (Array.isArray(row.weightHistory) ? row.weightHistory : [
      { date: '2026-08', weightKg: weight, targetKg: weight }
    ]),
    recentAlerts: Array.isArray(row.recent_alerts) ? row.recent_alerts : (Array.isArray(row.recentAlerts) ? row.recentAlerts : []),
    recentScans: Array.isArray(row.recent_scans) ? row.recent_scans : (Array.isArray(row.recentScans) ? row.recentScans : []),
  };
}

/**
 * Format an Animal instance into a Supabase record payload
 */
export function mapAnimalToSupabasePayload(animal: Partial<Animal>, minimal: boolean = false): Record<string, any> {
  const age = typeof animal.ageMonths === 'number' ? animal.ageMonths : 1;
  const weight = typeof animal.weightKg === 'number' ? animal.weightKg : 0;
  const tagNumber = animal.tagNumber || `TAG-${animal.id || Date.now()}`;

  if (minimal) {
    return {
      name: animal.name || 'Unnamed Animal',
      tag_number: tagNumber,
      species: animal.species || 'cattle',
      breed: animal.breed || 'Standard',
      age: age,
      weight: weight,
    };
  }

  return {
    name: animal.name || 'Unnamed Animal',
    tag_number: tagNumber,
    species: animal.species || 'cattle',
    breed: animal.breed || 'Standard',
    age: age,
    weight: weight,
  };
}

/**
 * Fetch all animals directly from Supabase 'animals' table
 */
export async function fetchAnimalsFromSupabase(): Promise<{ data: Animal[]; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('animals')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      console.warn('Supabase fetch animals warning:', error.message);
      return { data: [], error: error.message };
    }

    if (!data || data.length === 0) {
      return { data: [], error: null };
    }

    const mapped = data.map((row: any) => mapSupabaseRowToAnimal(row));
    return { data: mapped, error: null };
  } catch (err: any) {
    console.error('Exception fetching animals from Supabase:', err);
    return { data: [], error: err.message || 'Failed to fetch animals from Supabase' };
  }
}

/**
 * Save or Upsert an animal into Supabase 'animals' table
 */
export async function saveAnimalToSupabase(animal: {
  name: string;
  tag_number?: string;
  tagNumber?: string;
  species: string;
  breed?: string;
  age?: number | string;
  ageMonths?: number;
  weight?: number;
  weightKg?: number;
  [key: string]: any;
}): Promise<{ data: any; error: string | null }> {
  const tagNumber = animal.tag_number || animal.tagNumber || `TAG-${Date.now()}`;
  const age = typeof animal.ageMonths === 'number'
    ? animal.ageMonths
    : (typeof animal.age === 'string' ? parseInt(animal.age, 10) || 1 : animal.age || 1);
  const weight = typeof animal.weightKg === 'number' ? animal.weightKg : (animal.weight || 0);

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) {
    return { data: null, error: 'User not authenticated to save animal' };
  }

  const payload: Record<string, any> = {
    name: animal.name || 'Unnamed',
    tag_number: tagNumber,
    species: animal.species || 'cattle',
    breed: animal.breed || 'Standard',
    age: age,
    weight: weight,
    owner_id: authData.user.id,
  };
  if (animal.gender !== undefined) payload.gender = animal.gender;
  if (animal.dob !== undefined) payload.dob = animal.dob;
  if (animal.ideal_weight !== undefined || animal.idealWeightKg !== undefined) {
    payload.ideal_weight = animal.ideal_weight ?? animal.idealWeightKg;
  }
  if (animal.pen_location !== undefined || animal.penLocation !== undefined) {
    payload.pen_location = animal.pen_location ?? animal.penLocation;
  }
  if (animal.health_status !== undefined || animal.status !== undefined) {
    payload.health_status = animal.health_status ?? animal.status;
  }
  if (animal.health_score !== undefined || animal.healthScore !== undefined) {
    payload.health_score = animal.health_score ?? animal.healthScore;
  }
  if (animal.photo_url !== undefined || animal.photoUrl !== undefined) {
    payload.photo_url = animal.photo_url ?? animal.photoUrl;
  }
  if (animal.bcs_score !== undefined || animal.bcsScore !== undefined) {
    payload.bcs_score = animal.bcs_score ?? animal.bcsScore;
  }
  if (animal.assigned_vet !== undefined || animal.assignedVet !== undefined) {
    payload.assigned_vet = animal.assigned_vet ?? animal.assignedVet;
  }
  if (animal.last_checkup !== undefined || animal.lastCheckup !== undefined) {
    payload.last_checkup = animal.last_checkup ?? animal.lastCheckup;
  }

  try {
    // Match the database's owner-scoped unique constraint.
    const { data, error } = await supabase
      .from('animals')
      .upsert(payload, { onConflict: 'owner_id,tag_number' })
      .select();

    if (error) {
      console.error('Supabase animal save error:', error.message);
      return { data: null, error: error.message };
    }

    console.log('Animal saved/updated in Supabase successfully');
    return { data, error: null };
  } catch (err: any) {
    console.error('Exception adding animal to Supabase:', err);
    return { data: null, error: err.message || 'Failed to insert animal into Supabase' };
  }
}

/**
 * Update an existing animal record in Supabase
 */
export async function updateAnimalInSupabase(
  tagNumberOrId: string,
  updates: Partial<Animal>
): Promise<{ data: any; error: string | null }> {
  try {
    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.tagNumber !== undefined) updatePayload.tag_number = updates.tagNumber;
    if (updates.species !== undefined) updatePayload.species = updates.species;
    if (updates.breed !== undefined) updatePayload.breed = updates.breed;
    if (updates.gender !== undefined) updatePayload.gender = updates.gender;
    if (updates.dob !== undefined) updatePayload.dob = updates.dob;
    if (updates.ageMonths !== undefined) updatePayload.age = updates.ageMonths;
    if (updates.weightKg !== undefined) updatePayload.weight = updates.weightKg;
    if (updates.idealWeightKg !== undefined) updatePayload.ideal_weight = updates.idealWeightKg;
    if (updates.penLocation !== undefined) updatePayload.pen_location = updates.penLocation;
    if (updates.status !== undefined) updatePayload.health_status = updates.status;
    if (updates.healthScore !== undefined) updatePayload.health_score = updates.healthScore;
    if (updates.photoUrl !== undefined) updatePayload.photo_url = updates.photoUrl;
    if (updates.bcsScore !== undefined) updatePayload.bcs_score = updates.bcsScore;
    if (updates.assignedVet !== undefined) updatePayload.assigned_vet = updates.assignedVet;
    if (updates.lastCheckup !== undefined) updatePayload.last_checkup = updates.lastCheckup;

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      return { data: null, error: 'User not authenticated to update animal' };
    }

    // First try updating by tag_number scoped to current owner
    let { data, error } = await supabase
      .from('animals')
      .update(updatePayload)
      .eq('owner_id', authData.user.id)
      .eq('tag_number', tagNumberOrId)
      .select();

    // If not found by tag_number and identifier is numeric, try updating by SERIAL id
    if (!error && (!data || data.length === 0) && /^\d+$/.test(String(tagNumberOrId))) {
      const res = await supabase
        .from('animals')
        .update(updatePayload)
        .eq('owner_id', authData.user.id)
        .eq('id', Number(tagNumberOrId))
        .select();
      data = res.data;
      error = res.error;
    }

    if (error) {
      console.error('Supabase update animal error:', error.message);
      return { data: null, error: error.message };
    }

    return { data, error: null };
  } catch (err: any) {
    console.error('Exception updating animal in Supabase:', err);
    return { data: null, error: err.message || 'Failed to update animal in Supabase' };
  }
}

/**
 * Delete an animal record from Supabase
 */
export async function deleteAnimalFromSupabase(tagNumberOrId: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      return { success: false, error: 'User not authenticated to delete animal' };
    }

    let { data, error } = await supabase
      .from('animals')
      .delete()
      .eq('owner_id', authData.user.id)
      .eq('tag_number', tagNumberOrId)
      .select('id');

    if (!error && (!data || data.length === 0) && /^\d+$/.test(String(tagNumberOrId))) {
      const res = await supabase
        .from('animals')
        .delete()
        .eq('owner_id', authData.user.id)
        .eq('id', Number(tagNumberOrId))
        .select('id');
      error = res.error;
    }

    if (error) {
      console.error('Supabase delete animal error:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err: any) {
    console.error('Exception deleting animal in Supabase:', err);
    return { success: false, error: err.message || 'Failed to delete animal in Supabase' };
  }
}

/**
 * Import/Sync all existing animals to Supabase 'animals' table
 * Maps all fields, prevents duplicates via tag_number / id checking,
 * and preserves existing remote records.
 */
export async function importAllAnimalsToSupabase(animalsList: Animal[]): Promise<{
  successCount: number;
  failedCount: number;
  results: any[];
  error?: string;
  mappedFields: string[];
  unmappedNotes: string[];
}> {
  const mappedFields = [
    'name -> name',
    'tagNumber -> tag_number (Unique Key)',
    'species -> species',
    'breed -> breed',
    'ageMonths -> age',
    'weightKg -> weight',
  ];

  const unmappedNotes = [
    'IoT vitals, thermal scans & weight history are dynamically maintained in real-time sensor streams and local state.',
  ];

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const owner_id = authData.user?.id;
    if (authError || !owner_id) {
      return {
        successCount: 0,
        failedCount: animalsList.length,
        results: [],
        error: 'Sign in before syncing animals to Supabase.',
        mappedFields,
        unmappedNotes,
      };
    }

    // 1. Fetch currently stored animals from Supabase to prevent duplicates / overwriting
    const { data: existingRows } = await supabase.from('animals').select('tag_number, id').eq('owner_id', owner_id);
    const existingTags = new Set(
      (existingRows || []).map((r: any) => String(r.tag_number).toLowerCase().trim())
    );

    let successCount = 0;
    let failedCount = 0;
    const insertedResults: any[] = [];

    for (const animal of animalsList) {
      const tagValue = animal.tagNumber || animal.id;
      const cleanTag = tagValue.toLowerCase().trim();
      const payload: any = {
        name: animal.name,
        tag_number: tagValue,
        species: animal.species,
        breed: animal.breed || 'Standard',
        gender: animal.gender || 'female',
        dob: animal.dob || null,
        age: animal.ageMonths || 1,
        weight: animal.weightKg || 0,
        ideal_weight: animal.idealWeightKg || animal.weightKg || 0,
        pen_location: animal.penLocation || 'Main Barn Stall 1',
        health_status: animal.status || 'healthy',
        health_score: animal.healthScore || 92,
        photo_url: animal.photoUrl || null,
        bcs_score: animal.bcsScore || 3.5,
        assigned_vet: animal.assignedVet || null,
        last_checkup: animal.lastCheckup || null,
        owner_id,
      };

      if (existingTags.has(cleanTag)) {
        // Record already exists in Supabase, update it to preserve latest data
        const { data: updateData, error: updateError } = await supabase
          .from('animals')
          .update(payload)
          .eq('owner_id', owner_id)
          .eq('tag_number', tagValue)
          .select();

        if (!updateError) {
          successCount++;
          if (updateData && updateData[0]) insertedResults.push(updateData[0]);
        } else {
          console.warn(`Update note for ${animal.name}:`, updateError.message);
          failedCount++;
        }
      } else {
        // Insert new record into Supabase
        const { data: insertData, error: insertError } = await supabase
          .from('animals')
          .insert([payload])
          .select();

        if (!insertError) {
          successCount++;
          if (insertData && insertData[0]) insertedResults.push(insertData[0]);
          existingTags.add(cleanTag);
        } else {
          console.error(`Failed to insert ${animal.name} (${animal.tagNumber}):`, insertError.message);
          failedCount++;
        }
      }
    }

    console.log(`Supabase sync complete: ${successCount} animals synced, ${failedCount} failed.`);

    return {
      successCount,
      failedCount,
      results: insertedResults,
      error: failedCount > 0 ? `${failedCount} records failed during import` : undefined,
      mappedFields,
      unmappedNotes,
    };
  } catch (err: any) {
    console.error('Failed to import animals to Supabase:', err);
    return {
      successCount: 0,
      failedCount: animalsList.length,
      results: [],
      error: err.message || 'Import operation failed',
      mappedFields,
      unmappedNotes,
    };
  }
}

/**
 * Save an appointment booking to the Supabase backend table
 */
export async function saveAppointmentToSupabase(
  appointment: Omit<VetAppointment, 'id' | 'created_at'> & { id?: string }
): Promise<SupabaseResponse<VetAppointment>> {
  const newId = appointment.id || `APT-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();

  const { data: authData } = await supabase.auth.getUser();
  const owner_id = authData.user?.id;

  const recordPayload: any = {
    id: newId,
    animal_id: appointment.animal_id || null,
    animal_name: appointment.animal_name,
    tag_number: appointment.tag_number || null,
    species: appointment.species || 'cattle',
    farmer_name: appointment.farmer_name,
    farmer_email: appointment.farmer_email,
    farmer_phone: appointment.farmer_phone,
    farm_name: appointment.farm_name || 'Green Meadows Dairy & Ranch',
    veterinarian: appointment.veterinarian,
    appointment_date: appointment.appointment_date,
    appointment_time: appointment.appointment_time,
    reason: appointment.reason,
    priority: appointment.priority || 'routine',
    notes: appointment.notes || '',
    location: appointment.location || 'Barn Stall 1',
    status: appointment.status || 'confirmed',
    created_at: now,
  };

  if (owner_id) {
    recordPayload.owner_id = owner_id;
  }


  try {
    // Insert into the primary 'appointments' table
    const { data, error } = await supabase
      .from('appointments')
      .insert([recordPayload])
      .select()
      .single();

    if (error) {
      console.error('Supabase insert error on appointments table:', error);
      return {
        data: null,
        error: error.message,
        isBackendSaved: false,
      };
    }

    return {
      data: data as VetAppointment,
      error: null,
      isBackendSaved: true,
    };
  } catch (err: any) {
    console.error('Network exception saving appointment to Supabase:', err);
    return {
      data: null,
      error: err.message || 'Failed to connect to Supabase backend',
      isBackendSaved: false,
    };
  }
}

/**
 * Fetch all appointments from Supabase backend
 */
export async function fetchAppointmentsFromSupabase(): Promise<{
  data: VetAppointment[];
  error: string | null;
}> {
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: true });

    if (error) {
      console.error('Error fetching appointments from Supabase:', error);
      return { data: [], error: error.message };
    }

    return { data: (data as VetAppointment[]) || [], error: null };
  } catch (err: any) {
    return { data: [], error: err.message || 'Could not fetch appointments from backend' };
  }
}

/**
 * Test connectivity to Supabase backend
 */
export async function testSupabaseConnection(): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured) {
    return { ok: false, message: 'Supabase is not configured for this deployment.' };
  }

  try {
    const { error } = await supabase.from('appointments').select('id').limit(1);
    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true, message: `Connected to Supabase (${SUPABASE_URL})` };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Connection failed' };
  }
}

/**
 * Helper to inspect device/browser architecture
 */
export function getClientDeviceInfo(): {
  deviceInfo: string;
  userAgent: string;
  locationHint: string;
  ipAddress: string;
} {
  if (typeof window === 'undefined') {
    return {
      deviceInfo: 'Node.js Server Environment',
      userAgent: 'Server-Side Runner',
      locationHint: 'UTC',
      ipAddress: '127.0.0.1',
    };
  }

  const ua = navigator.userAgent || '';
  let os = 'Unknown OS';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Unknown Browser';
  if (/Chrome/i.test(ua) && !/Edg|OPR/i.test(ua)) browser = 'Google Chrome';
  else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Apple Safari';
  else if (/Firefox/i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Edg/i.test(ua)) browser = 'Microsoft Edge';

  const screenResolution = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const locale = navigator.language || 'en-US';

  return {
    deviceInfo: `${browser} on ${os} (${screenResolution})`,
    userAgent: ua,
    locationHint: `${tz} (${locale})`,
    ipAddress: window.location.hostname || 'localhost',
  };
}

const LOGIN_HISTORY_STORAGE_KEY_PREFIX = 'livestock_login_credentials_audit';

function getLoginHistoryStorageKey(userId?: string): string | null {
  return userId ? `${LOGIN_HISTORY_STORAGE_KEY_PREFIX}:${userId}` : null;
}

/**
 * Initiates Google Identity Services sign-in and exchanges the returned ID token with Supabase.
 * This keeps the account chooser anchored to the app's Google OAuth client instead of the
 * Supabase project hostname. If GIS is unavailable, the hosted Supabase OAuth flow is retained.
 */
export async function supabaseSignInWithGoogle(options?: {
  preferPopup?: boolean;
}): Promise<{ error: string | null; url?: string }> {
  if (!isSupabaseConfigured) {
    return {
      error: 'Supabase is not configured for this deployment. Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_GOOGLE_CLIENT_ID in Vercel Environment Variables and redeploy.',
    };
  }
  if (!GOOGLE_CLIENT_ID) return supabaseSignInWithGoogleOAuth(options);

  try {
    await loadGoogleIdentityScript();
    const googleIdentity = window.google?.accounts?.id;
    if (!googleIdentity) {
      return { error: 'Google sign-in is unavailable in this browser. Please allow Google sign-in for this site or try another browser.' };
    }

    const identityResult = await new Promise<{ error: string | null; fallback: boolean }>((resolve) => {
      let settled = false;
      const finish = (result: { error: string | null; fallback?: boolean }) => {
        if (settled) return;
        settled = true;
        resolve({ error: result.error, fallback: Boolean(result.fallback) });
      };

      googleIdentity.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: async (response) => {
          if (!response?.credential) {
            finish({ error: 'Google did not return an identity token.' });
            return;
          }

          const { error } = await supabase.auth.signInWithIdToken({
            provider: 'google',
            token: response.credential,
          });
          finish({ error: error?.message || null });
        },
      });

      googleIdentity.prompt((notification) => {
        if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
          finish({ error: 'Google sign-in was blocked or dismissed by the browser. Please allow Google sign-in for this site and try again.' });
        } else if (notification?.isDismissedMoment?.()) {
          finish({ error: 'Google sign-in was cancelled.' });
        }
      });
    });

    return { error: identityResult.error };
  } catch (err: any) {
    return { error: 'Google sign-in could not load in this browser. Please allow Google sign-in for this site or try another browser.' };
  }
}

/**
 * Retrieve local cached login credentials history
 */
export function getStoredLoginHistory(userId?: string): LoginCredentialRecord[] {
  if (typeof window === 'undefined') return [];
  const storageKey = getLoginHistoryStorageKey(userId);
  if (!storageKey) return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

/**
 * Persist local login credentials history
 */
export function setStoredLoginHistory(userId: string, records: LoginCredentialRecord[]): void {
  if (typeof window === 'undefined') return;
  const storageKey = getLoginHistoryStorageKey(userId);
  if (!storageKey) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(records.slice(0, 100)));
  } catch (e) {
    console.warn('Failed to save local login credentials log:', e);
  }
}

/**
 * Record a login credential event (email, time, user info, device, method) to Supabase
 */
export async function recordLoginCredentialToSupabase(params: {
  userId: string;
  email: string;
  userName?: string;
  role: UserRole;
  farmName?: string;
  phone?: string;
  loginMethod: LoginAuthMethod;
  status?: 'success' | 'failed' | 'logged_out';
  sessionId?: string;
  metadata?: Record<string, any>;
}): Promise<{ success: boolean; record: LoginCredentialRecord; isBackendSaved: boolean; error?: string }> {
  const clientInfo = getClientDeviceInfo();
  const now = new Date().toISOString();
  const logId = `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

  const record: LoginCredentialRecord = {
    id: logId,
    userId: params.userId,
    email: params.email || 'anonymous@guest.agri',
    userName: params.userName || params.email?.split('@')[0] || 'Herd Manager',
    role: params.role,
    farmName: params.farmName || 'Green Meadows Dairy & Ranch',
    phone: params.phone || '+1 (555) 439-0192',
    loginTime: now,
    loginMethod: params.loginMethod,
    status: params.status || 'success',
    ipAddress: clientInfo.ipAddress,
    userAgent: clientInfo.userAgent,
    deviceInfo: clientInfo.deviceInfo,
    sessionId: params.sessionId || `SES-${Date.now().toString(36)}`,
    locationHint: clientInfo.locationHint,
    metadata: {
      ...params.metadata,
      appVersion: '3.4.0',
      platform: 'web',
      recordedAt: now,
    },
    syncedToSupabase: false,
  };

  // Only authenticated users receive a persisted local audit history.
  // Failed and demo attempts do not have an account boundary, so they are not cached in shared browser storage.
  let isBackendSaved = false;
  let backendError: string | undefined;

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.id !== record.userId) {
    return {
      success: true,
      record,
      isBackendSaved: false,
      error: 'Audit event was not persisted because no matching authenticated user is available.',
    };
  }

  const currentLogs = getStoredLoginHistory(authData.user.id);
  const updatedLogs = [record, ...currentLogs.filter((log) => log.id !== record.id)].slice(0, 100);
  setStoredLoginHistory(authData.user.id, updatedLogs);

  const dbPayload = {
    id: record.id,
    user_id: record.userId,
    email: record.email,
    user_name: record.userName,
    role: record.role,
    farm_name: record.farmName,
    phone: record.phone,
    login_time: record.loginTime,
    login_method: record.loginMethod,
    status: record.status,
    ip_address: record.ipAddress,
    user_agent: record.userAgent,
    device_info: record.deviceInfo,
    session_id: record.sessionId,
    location_hint: record.locationHint,
    metadata: record.metadata,
    created_at: now,
  };

  try {
    const { error } = await supabase
      .from('login_logs')
      .insert([dbPayload]);

    if (!error) {
      isBackendSaved = true;
      record.syncedToSupabase = true;
      // Mark as synced in local cache
      const updatedSynced = updatedLogs.map((l) => (l.id === record.id ? { ...l, syncedToSupabase: true } : l));
      setStoredLoginHistory(authData.user.id, updatedSynced);
    } else {
      backendError = error.message;
      // Fallback try to profiles table update to record last login
      try {
        await supabase.from('profiles').upsert([
          {
            id: record.userId,
            email: record.email,
            full_name: record.userName,
            role: record.role,
            last_login_at: now,
            last_login_method: record.loginMethod,
            updated_at: now,
          },
        ]);
      } catch (profErr) {
        // ignore
      }
    }
  } catch (err: any) {
    backendError = err.message || 'Failed to reach Supabase endpoint';
  }

  return {
    success: true,
    record,
    isBackendSaved,
    error: backendError,
  };
}

/**
 * Fetch all login credential history records from Supabase
 */
export async function fetchLoginCredentialsFromSupabase(): Promise<{
  data: LoginCredentialRecord[];
  isBackendFetched: boolean;
  error: string | null;
}> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const authenticatedUserId = authData.user?.id;
  if (authError || !authenticatedUserId) {
    return {
      data: [],
      isBackendFetched: false,
      error: 'Sign in before viewing login audit records.',
    };
  }

  const localRecords = getStoredLoginHistory(authenticatedUserId);

  try {
    const { data, error } = await supabase
      .from('login_logs')
      .select('*')
      .order('login_time', { ascending: false })
      .limit(100);

    if (error) {
      return {
        data: localRecords,
        isBackendFetched: false,
        error: error.message,
      };
    }

    if (data && Array.isArray(data) && data.length > 0) {
      const mappedRemote: LoginCredentialRecord[] = data.map((row: any) => ({
        id: String(row.id),
        userId: row.user_id || row.userId || 'USR-ANON',
        email: row.email || '',
        userName: row.user_name || row.userName || row.email?.split('@')[0] || 'User',
        role: (row.role as UserRole) || 'farmer',
        farmName: row.farm_name || row.farmName || 'Green Meadows Dairy & Ranch',
        phone: row.phone || '',
        loginTime: row.login_time || row.timestamp || row.created_at || new Date().toISOString(),
        loginMethod: (row.login_method as LoginAuthMethod) || 'email_password',
        status: (row.status as 'success' | 'failed' | 'logged_out') || 'success',
        ipAddress: row.ip_address || row.ipAddress,
        userAgent: row.user_agent || row.userAgent,
        deviceInfo: row.device_info || row.deviceInfo,
        sessionId: row.session_id || row.sessionId,
        locationHint: row.location_hint || row.locationHint,
        metadata: row.metadata,
        syncedToSupabase: true,
      }));

      // Merge remote with any un-synced local records
      const combined = [...mappedRemote];
      for (const loc of localRecords) {
        if (!combined.some((r) => r.id === loc.id || (r.email === loc.email && Math.abs(new Date(r.loginTime).getTime() - new Date(loc.loginTime).getTime()) < 2000))) {
          combined.push(loc);
        }
      }

      combined.sort((a, b) => new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime());
      setStoredLoginHistory(authenticatedUserId, combined);

      return {
        data: combined,
        isBackendFetched: true,
        error: null,
      };
    }

    return {
      data: localRecords,
      isBackendFetched: true,
      error: null,
    };
  } catch (err: any) {
    return {
      data: localRecords,
      isBackendFetched: false,
      error: err.message || 'Could not query login logs from Supabase',
    };
  }
}

/**
 * Batch import or share all login credential records to Supabase
 */
export async function importAllLoginCredentialsToSupabase(
  records?: LoginCredentialRecord[]
): Promise<{ successCount: number; failedCount: number; error?: string }> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const authenticatedUserId = authData.user?.id;
  if (authError || !authenticatedUserId) {
    return {
      successCount: 0,
      failedCount: records?.length || 0,
      error: 'Sign in before importing login audit records.',
    };
  }

  const logsToImport = records && records.length > 0
    ? records
    : getStoredLoginHistory(authenticatedUserId);

  if (logsToImport.length === 0) {
    return { successCount: 0, failedCount: 0, error: 'No login credential records found to import.' };
  }

  const ownLogs = logsToImport.filter((record) => record.userId === authenticatedUserId);
  const skippedRecords = logsToImport.length - ownLogs.length;
  if (ownLogs.length === 0) {
    return {
      successCount: 0,
      failedCount: skippedRecords,
      error: 'Only records belonging to the signed-in user can be imported.',
    };
  }

  let successCount = 0;
  let failedCount = skippedRecords;

  const payloads = ownLogs.map((rec) => ({
    id: rec.id,
    user_id: rec.userId,
    email: rec.email,
    user_name: rec.userName,
    role: rec.role,
    farm_name: rec.farmName,
    phone: rec.phone,
    login_time: rec.loginTime,
    login_method: rec.loginMethod,
    status: rec.status,
    ip_address: rec.ipAddress,
    user_agent: rec.userAgent,
    device_info: rec.deviceInfo,
    session_id: rec.sessionId,
    location_hint: rec.locationHint,
    metadata: rec.metadata,
    created_at: rec.loginTime,
  }));

  try {
    // Attempt batch upsert/insert
    const { error } = await supabase
      .from('login_logs')
      .upsert(payloads, { onConflict: 'id' });

    if (!error) {
      successCount = ownLogs.length;
      // Mark all as synced
      const ownLogIds = new Set(ownLogs.map((log) => log.id));
      const synced = logsToImport.map((log) => (
        ownLogIds.has(log.id) ? { ...log, syncedToSupabase: true } : log
      ));
      setStoredLoginHistory(authenticatedUserId, synced);
      return {
        successCount,
        failedCount,
        error: skippedRecords > 0 ? `${skippedRecords} records were skipped because they belong to another user.` : undefined,
      };
    }

    // Fallback: Individual inserts if bulk upsert encountered constraint mismatch
    for (const payload of payloads) {
      try {
        const { error: singleError } = await supabase
          .from('login_logs')
          .insert([payload]);

        if (!singleError) {
          successCount++;
        } else {
          failedCount++;
        }
      } catch (e) {
        failedCount++;
      }
    }

    return {
      successCount,
      failedCount,
      error: failedCount > 0 ? `${failedCount} records were not imported.` : undefined,
    };
  } catch (err: any) {
    return {
      successCount: 0,
      failedCount: ownLogs.length + skippedRecords,
      error: err.message || 'Batch import failed',
    };
  }
}

/**
 * Generate CSV string from Login Credential records and trigger browser download
 */
export function exportLoginCredentialsToCSV(records: LoginCredentialRecord[], filename = 'livestock_login_credentials_audit.csv'): void {
  if (!records || records.length === 0) return;

  const headers = [
    'Log ID',
    'Email Address',
    'User Name',
    'Role',
    'Farm Name',
    'Phone',
    'Login Timestamp (UTC)',
    'Login Method',
    'Status',
    'Device & OS',
    'Location / Timezone',
    'Session ID',
    'Supabase Synced',
  ];

  const escapeCSV = (val: any) => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((r) => [
    escapeCSV(r.id),
    escapeCSV(r.email),
    escapeCSV(r.userName),
    escapeCSV(r.role),
    escapeCSV(r.farmName || ''),
    escapeCSV(r.phone || ''),
    escapeCSV(r.loginTime),
    escapeCSV(r.loginMethod),
    escapeCSV(r.status),
    escapeCSV(r.deviceInfo || ''),
    escapeCSV(r.locationHint || ''),
    escapeCSV(r.sessionId || ''),
    escapeCSV(r.syncedToSupabase ? 'YES' : 'PENDING'),
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
