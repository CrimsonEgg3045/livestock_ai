import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Session } from '@supabase/supabase-js';
import { User, UserRole, LoginCredentialRecord, LoginAuthMethod } from '../types/livestock';
import {
  supabase,
  supabaseSignIn,
  supabaseSignUp,
  supabaseSignOut,
  supabaseResetPassword,
  supabaseSignInWithGoogle,
  supabaseUpdateEmail,
  supabaseVerifyOtp,
  supabaseUpdatePassword,
  extractOAuthErrorFromUrl,
  handleOAuthPopupCallback,
  getOrSyncUserProfile,
  updateUserProfile,
  recordLoginCredentialToSupabase,
  fetchLoginCredentialsFromSupabase,
  importAllLoginCredentialsToSupabase,
  getStoredLoginHistory,
} from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  currentUser: User;
  session: Session | null;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  isLoading: boolean;
  oauthError: string | null;
  clearOAuthError: () => void;
  isGoogleOnboardingOpen: boolean;
  setIsGoogleOnboardingOpen: (open: boolean) => void;
  isAccountSettingsOpen: boolean;
  setIsAccountSettingsOpen: (open: boolean) => void;
  isLoginAuditModalOpen: boolean;
  setIsLoginAuditModalOpen: (open: boolean) => void;
  loginHistory: LoginCredentialRecord[];
  refreshLoginHistory: () => Promise<LoginCredentialRecord[]>;
  importLoginsToSupabase: (records?: LoginCredentialRecord[]) => Promise<{ successCount: number; failedCount: number; error?: string }>;
  recordLoginEvent: (params: {
    userId?: string;
    email?: string;
    userName?: string;
    role?: UserRole;
    farmName?: string;
    phone?: string;
    loginMethod: LoginAuthMethod;
    status?: 'success' | 'failed' | 'logged_out';
    metadata?: Record<string, any>;
  }) => Promise<void>;
  completeGoogleOnboarding: (params: { role: UserRole; farmName?: string; phone?: string }) => Promise<{ success: boolean; error?: string }>;
  login: (email: string, password: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  signInWithGoogleCredential: (credential: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: UserRole;
    farmName?: string;
    phone?: string;
  }) => Promise<{ success: boolean; confirmationRequired?: boolean; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateEmail: (newEmail: string) => Promise<{ success: boolean; confirmationSent?: boolean; error?: string }>;
  verifyEmailOtp: (params: { email: string; token: string; type?: 'email_change' | 'recovery' | 'signup' | 'magiclink' | 'email' }) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  setRole: (role: UserRole) => void;
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  loginAs: (role: UserRole) => void;
  exitDemo: () => Promise<void>;
  canPrescribe: boolean;
  canManageHerd: boolean;
  canUploadScan: boolean;
  isWorkerOnly: boolean;
  isAdmin: boolean;
}

const PRESET_USERS: Record<UserRole, User> = {
  admin: {
    id: 'USR-ADM-01',
    name: 'Chief Admin Director',
    email: 'admin@livestockai.ag',
    phone: '+1 (555) 901-4422',
    role: 'admin',
    farmName: 'LiveStockAI Central Agricultural Ops',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  },
  farmer: {
    id: 'USR-FARM-01',
    name: 'Eleanor Sterling',
    email: 'eleanor@greenmeadows.agri',
    phone: '+1 (555) 234-8900',
    role: 'farmer',
    farmName: 'Green Meadows Dairy & Ranch (240 Head)',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80',
  },
  veterinarian: {
    id: 'USR-VET-01',
    name: 'Dr. Sarah Jenkins, DVM',
    email: 'dr.jenkins@valleyvet.org',
    phone: '+1 (555) 890-4412',
    role: 'veterinarian',
    farmName: 'Valley Agricultural Veterinary Clinic',
    licenseNumber: 'VET-DVM-99402-STATE',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=200&q=80',
  },
  worker: {
    id: 'USR-WRK-01',
    name: 'Marcus Vance',
    email: 'marcus.v@greenmeadows.agri',
    phone: '+1 (555) 771-3301',
    role: 'worker',
    farmName: 'Green Meadows Dairy & Ranch',
    assignedBarns: ['Barn A', 'Barn B', 'Quarantine Q1'],
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isGoogleOnboardingOpen, setIsGoogleOnboardingOpen] = useState(false);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isLoginAuditModalOpen, setIsLoginAuditModalOpen] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [loginHistory, setLoginHistory] = useState<LoginCredentialRecord[]>(() => getStoredLoginHistory());
  const [isDemoSession, setIsDemoSession] = useState(false);

  const clearOAuthError = () => setOauthError(null);

  // Helper to record login events directly to Supabase and local cache
  const recordLoginEvent = useCallback(
    async (params: {
      userId?: string;
      email?: string;
      userName?: string;
      role?: UserRole;
      farmName?: string;
      phone?: string;
      loginMethod: LoginAuthMethod;
      status?: 'success' | 'failed' | 'logged_out';
      metadata?: Record<string, any>;
    }) => {
      const activeUser = user || PRESET_USERS.farmer;
      const targetUserId = params.userId || activeUser.id;
      const targetEmail = params.email || activeUser.email || 'techuser831@gmail.com';
      const targetName = params.userName || activeUser.name;
      const targetRole = params.role || activeUser.role || 'farmer';
      const targetFarm = params.farmName || activeUser.farmName || 'Green Meadows Dairy & Ranch';
      const targetPhone = params.phone || activeUser.phone || '+1 (555) 439-0192';

      try {
        const result = await recordLoginCredentialToSupabase({
          userId: targetUserId,
          email: targetEmail,
          userName: targetName,
          role: targetRole,
          farmName: targetFarm,
          phone: targetPhone,
          loginMethod: params.loginMethod,
          status: params.status || 'success',
          metadata: params.metadata,
        });

        if (result.record) {
          setLoginHistory((prev) => {
            const next = [result.record, ...prev.filter((r) => r.id !== result.record.id)].slice(0, 100);
            return next;
          });
        }
      } catch (err) {
        console.warn('Record login credential warning:', err);
      }
    },
    [user]
  );

  // Fetch or refresh all login histories from Supabase
  const refreshLoginHistory = useCallback(async (): Promise<LoginCredentialRecord[]> => {
    const res = await fetchLoginCredentialsFromSupabase();
    setLoginHistory(res.data);
    return res.data;
  }, []);

  // Import / Share all login credentials to Supabase
  const importLoginsToSupabase = useCallback(
    async (records?: LoginCredentialRecord[]) => {
      const res = await importAllLoginCredentialsToSupabase(records || loginHistory);
      await refreshLoginHistory();
      return res;
    },
    [loginHistory, refreshLoginHistory]
  );

  // Initialize Supabase session & check for OAuth response
  useEffect(() => {
    let mounted = true;

    // Handle case where this window is the OAuth popup completing authentication
    const isPopupCallback = handleOAuthPopupCallback();
    if (isPopupCallback) {
      return;
    }

    // Check for any OAuth errors in URL on mount
    const detectedError = extractOAuthErrorFromUrl();
    if (detectedError) {
      setOauthError(detectedError);
    }

    async function initSession() {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Initial session retrieve warning:', error.message);
        }

        if (mounted) {
          if (initialSession?.user) {
            setSession(initialSession);
            const { appUser, isNewOAuthUser } = await getOrSyncUserProfile(initialSession.user);
            setUser(appUser);
            localStorage.setItem('liveStock_authenticated_user', JSON.stringify(appUser));
            localStorage.setItem('liveStock_role', appUser.role);

            // Record login credential restore in Supabase
            recordLoginCredentialToSupabase({
              userId: appUser.id,
              email: appUser.email,
              userName: appUser.name,
              role: appUser.role,
              farmName: appUser.farmName,
              phone: appUser.phone,
              loginMethod: 'session_restore',
              status: 'success',
              sessionId: initialSession.access_token ? initialSession.access_token.slice(-12) : undefined,
            });

            if (isNewOAuthUser) {
              setIsGoogleOnboardingOpen(true);
            }
          } else {
            // Check if there was a saved guest/demo session in local storage for fallback
            const savedUser = localStorage.getItem('liveStock_authenticated_user');
            if (savedUser) {
              try {
                const parsed = JSON.parse(savedUser);
                if (parsed && parsed.email) {
                  setUser(parsed);
                  if (typeof parsed.id === 'string' && parsed.id.startsWith('USR-')) {
                    setIsDemoSession(true);
                  }
                }
              } catch (e) {
                // ignore
              }
            }
          }
          setIsLoading(false);
          // Refresh background history from Supabase
          refreshLoginHistory();
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        if (mounted) setIsLoading(false);
      }
    }

    initSession();

    // Listen for cross-window messages from OAuth popups
    const handleMessage = async (event: MessageEvent) => {
      // Only accept the callback signal from our own deployed origin.
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'SUPABASE_GOOGLE_AUTH_SUCCESS') {
        const { data: { session: newSession } } = await supabase.auth.getSession();
        if (newSession?.user) {
          setSession(newSession);
          const { appUser, isNewOAuthUser } = await getOrSyncUserProfile(newSession.user);
          setUser(appUser);
          localStorage.setItem('liveStock_authenticated_user', JSON.stringify(appUser));
          localStorage.setItem('liveStock_role', appUser.role);

          // Log Google OAuth Login to Supabase
          recordLoginCredentialToSupabase({
            userId: appUser.id,
            email: appUser.email,
            userName: appUser.name,
            role: appUser.role,
            farmName: appUser.farmName,
            phone: appUser.phone,
            loginMethod: 'google_oauth',
            status: 'success',
            metadata: { provider: 'google', via: 'popup_callback' },
          });

          if (isNewOAuthUser) {
            setIsGoogleOnboardingOpen(true);
          }
        }
      }
    };
    window.addEventListener('message', handleMessage);

    // Listen to Supabase auth events (SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, USER_UPDATED)
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!mounted) return;
        setSession(newSession);

        if (newSession?.user) {
          const { appUser, isNewOAuthUser } = await getOrSyncUserProfile(newSession.user);
          setUser(appUser);
          localStorage.setItem('liveStock_authenticated_user', JSON.stringify(appUser));
          localStorage.setItem('liveStock_role', appUser.role);

          if (event === 'SIGNED_IN') {
            const provider = (newSession.user.app_metadata?.provider as string) || 'google_oauth';
            const method: LoginAuthMethod = provider === 'google' ? 'google_oauth' : 'email_password';
            recordLoginCredentialToSupabase({
              userId: appUser.id,
              email: appUser.email,
              userName: appUser.name,
              role: appUser.role,
              farmName: appUser.farmName,
              phone: appUser.phone,
              loginMethod: method,
              status: 'success',
              metadata: { event, provider },
            });
          }

          if (isNewOAuthUser) {
            setIsGoogleOnboardingOpen(true);
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setIsGoogleOnboardingOpen(false);
          localStorage.removeItem('liveStock_authenticated_user');
        }
        setIsLoading(false);
      }
    );

    return () => {
      mounted = false;
      window.removeEventListener('message', handleMessage);
      authListener.subscription.unsubscribe();
    };
  }, [refreshLoginHistory]);

  // Google Identity Services sign in, exchanged for a Supabase session
  const signInWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setOauthError(null);
    const result = await supabaseSignInWithGoogle({ preferPopup: true });
    setIsLoading(false);

    if (result.error) {
      setOauthError(result.error);
      recordLoginCredentialToSupabase({
        userId: 'USR-AUTH-FAIL',
        email: 'attempted_google_user',
        userName: 'Unauthenticated User',
        role: 'farmer',
        loginMethod: 'google_oauth',
        status: 'failed',
        metadata: { error: result.error },
      });
      return { success: false, error: result.error };
    }

    return { success: true };
  };

  const signInWithGoogleCredential = async (credential: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setOauthError(null);
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: credential,
    });
    setIsLoading(false);

    if (error) {
      setOauthError(error.message);
      recordLoginCredentialToSupabase({
        userId: 'USR-AUTH-FAIL',
        email: 'attempted_google_user',
        userName: 'Unauthenticated User',
        role: 'farmer',
        loginMethod: 'google_oauth',
        status: 'failed',
        metadata: { error: error.message, via: 'google_identity_services' },
      });
      return { success: false, error: error.message };
    }

    return { success: true };
  };

  // Complete onboarding for new Google OAuth users
  const completeGoogleOnboarding = async (params: {
    role: UserRole;
    farmName?: string;
    phone?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'No active session found.' };
    }

    const updatedUser: User = {
      ...user,
      role: params.role,
      farmName: params.farmName || user.farmName,
      phone: params.phone || user.phone,
    };

    const res = await updateUserProfile({
      userId: user.id,
      fullName: user.name,
      role: params.role,
      farmName: updatedUser.farmName,
      phone: updatedUser.phone,
      avatarUrl: user.avatar,
    });

    if (!res.success) {
      return { success: false, error: res.error };
    }

    setUser(updatedUser);
    localStorage.setItem('liveStock_authenticated_user', JSON.stringify(updatedUser));
    localStorage.setItem('liveStock_role', params.role);
    setIsGoogleOnboardingOpen(false);

    // Record profile completion / role configuration to Supabase
    recordLoginCredentialToSupabase({
      userId: updatedUser.id,
      email: updatedUser.email,
      userName: updatedUser.name,
      role: params.role,
      farmName: updatedUser.farmName,
      phone: updatedUser.phone,
      loginMethod: 'google_oauth',
      status: 'success',
      metadata: { onboardingComplete: true, configuredRole: params.role },
    });

    return { success: true };
  };

  // Supabase Email/Password Login method
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    const result = await supabaseSignIn(email, password);
    setIsLoading(false);

    if (result.error) {
      recordLoginCredentialToSupabase({
        userId: 'USR-FAIL',
        email: email,
        userName: email.split('@')[0],
        role: 'farmer',
        loginMethod: 'email_password',
        status: 'failed',
        metadata: { failureReason: result.error },
      });
      return { success: false, error: result.error };
    }

    if (result.user) {
      setUser(result.user);
      setSession(result.session);
      localStorage.setItem('liveStock_authenticated_user', JSON.stringify(result.user));
      localStorage.setItem('liveStock_role', result.user.role);

      // Record successful login credential to Supabase
      recordLoginCredentialToSupabase({
        userId: result.user.id,
        email: result.user.email,
        userName: result.user.name,
        role: result.user.role,
        farmName: result.user.farmName,
        phone: result.user.phone,
        loginMethod: 'email_password',
        status: 'success',
        sessionId: result.session?.access_token ? result.session.access_token.slice(-12) : undefined,
      });

      return { success: true, user: result.user };
    }

    return { success: false, error: 'Login failed to return valid user profile.' };
  };

  // Supabase Sign Up method
  const signUp = async (params: {
    email: string;
    password: string;
    fullName: string;
    role: UserRole;
    farmName?: string;
    phone?: string;
  }) => {
    setIsLoading(true);
    const result = await supabaseSignUp(params);
    setIsLoading(false);

    if (result.error) {
      recordLoginCredentialToSupabase({
        userId: 'USR-SIGNUP-FAIL',
        email: params.email,
        userName: params.fullName,
        role: params.role,
        farmName: params.farmName,
        phone: params.phone,
        loginMethod: 'signup',
        status: 'failed',
        metadata: { failureReason: result.error },
      });
      return { success: false, error: result.error };
    }

    if (result.user) {
      if (result.session) {
        setUser(result.user);
        setSession(result.session);
        localStorage.setItem('liveStock_authenticated_user', JSON.stringify(result.user));
        localStorage.setItem('liveStock_role', result.user.role);
      }

      // Record new account registration credential log to Supabase
      recordLoginCredentialToSupabase({
        userId: result.user.id,
        email: params.email,
        userName: params.fullName,
        role: params.role,
        farmName: params.farmName,
        phone: params.phone,
        loginMethod: 'signup',
        status: 'success',
        metadata: { confirmationRequired: result.confirmationRequired },
      });

      return {
        success: true,
        confirmationRequired: result.confirmationRequired,
      };
    }

    return { success: false, error: 'Failed to create user account' };
  };

  // Supabase Sign Out method
  const logout = async () => {
    setIsLoading(true);
    if (user) {
      recordLoginCredentialToSupabase({
        userId: user.id,
        email: user.email,
        userName: user.name,
        role: user.role,
        farmName: user.farmName,
        phone: user.phone,
        loginMethod: 'session_restore',
        status: 'logged_out',
        metadata: { action: 'user_signout' },
      });
    }
    await supabaseSignOut();
    setUser(null);
    setSession(null);
    setIsDemoSession(false);
    setIsGoogleOnboardingOpen(false);
    localStorage.removeItem('liveStock_authenticated_user');
    setIsLoading(false);
  };

  // Supabase Password Reset method
  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string }> => {
    const res = await supabaseResetPassword(email);
    return {
      success: res.success,
      error: res.error || undefined,
    };
  };

  // Supabase Email Update method (Sends confirmation link or OTP to new email)
  const updateEmail = async (newEmail: string): Promise<{ success: boolean; confirmationSent?: boolean; error?: string }> => {
    const res = await supabaseUpdateEmail(newEmail);
    if (!res.error && res.confirmationSent) {
      return { success: true, confirmationSent: true };
    }
    return { success: false, error: res.error || 'Failed to request email update' };
  };

  // Supabase Verify OTP code (for email_change, recovery, or signup)
  const verifyEmailOtp = async (params: {
    email: string;
    token: string;
    type?: 'email_change' | 'recovery' | 'signup' | 'magiclink' | 'email';
  }): Promise<{ success: boolean; error?: string }> => {
    const res = await supabaseVerifyOtp(params);
    if (!res.error) {
      if (res.user) {
        setUser(res.user);
        localStorage.setItem('liveStock_authenticated_user', JSON.stringify(res.user));
      }
      if (res.session) {
        setSession(res.session);
      }
      return { success: true };
    }
    return { success: false, error: res.error || 'Invalid or expired OTP token' };
  };

  // Supabase Password Update method
  const updatePassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    const res = await supabaseUpdatePassword(newPassword);
    if (!res.error) {
      return { success: true };
    }
    return { success: false, error: res.error || 'Failed to update password' };
  };

  const setRole = (role: UserRole) => {
    if (user) {
      const updated = { ...user, role };
      setUser(updated);
      localStorage.setItem('liveStock_authenticated_user', JSON.stringify(updated));
      localStorage.setItem('liveStock_role', role);
      localStorage.setItem(`livestock_role_${user.id}`, role);

      // Record role switch event to Supabase
      recordLoginCredentialToSupabase({
        userId: user.id,
        email: user.email,
        userName: user.name,
        role: role,
        farmName: user.farmName,
        phone: user.phone,
        loginMethod: 'role_switch',
        status: 'success',
        metadata: { previousRole: user.role, newRole: role },
      });
    }
  };

  const loginAs = (role: UserRole) => {
    const preset = PRESET_USERS[role] || PRESET_USERS.farmer;
    setUser(preset);
    setIsDemoSession(true);
    localStorage.setItem('liveStock_authenticated_user', JSON.stringify(preset));
    localStorage.setItem('liveStock_role', role);
    setIsLoginModalOpen(false);

    // Record demo quick access login to Supabase
    recordLoginCredentialToSupabase({
      userId: preset.id,
      email: preset.email,
      userName: preset.name,
      role: role,
      farmName: preset.farmName,
      phone: preset.phone,
      loginMethod: 'demo_quick_access',
      status: 'success',
      metadata: { presetRole: role, accessType: 'instant_demo' },
    });
  };

  const exitDemo = async () => {
    setIsLoading(true);
    setIsDemoSession(false);
    localStorage.removeItem('liveStock_authenticated_user');
    localStorage.removeItem('liveStock_role');
    
    // Check if we have a real supabase session to restore
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession?.user) {
      setSession(currentSession);
      const { appUser } = await getOrSyncUserProfile(currentSession.user);
      setUser(appUser);
      localStorage.setItem('liveStock_authenticated_user', JSON.stringify(appUser));
      localStorage.setItem('liveStock_role', appUser.role);
    } else {
      setUser(null);
      setSession(null);
    }
    setIsLoading(false);
  };

  // Effective user representation (for components reading currentUser)
  const currentUser: User = user || PRESET_USERS.farmer;
  const isAuthenticated = !!user;
  const currentRole = user?.role || 'farmer';

  const canPrescribe = currentRole === 'veterinarian' || currentRole === 'admin';
  const canManageHerd = currentRole === 'farmer' || currentRole === 'veterinarian' || currentRole === 'admin';
  const canUploadScan = true;
  const isWorkerOnly = currentRole === 'worker';
  const isAdmin = currentRole === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        currentUser,
        session,
        isAuthenticated,
        isDemoSession,
        isLoading,
        oauthError,
        clearOAuthError,
        isGoogleOnboardingOpen,
        setIsGoogleOnboardingOpen,
        isAccountSettingsOpen,
        setIsAccountSettingsOpen,
        isLoginAuditModalOpen,
        setIsLoginAuditModalOpen,
        loginHistory,
        refreshLoginHistory,
        importLoginsToSupabase,
        recordLoginEvent,
        completeGoogleOnboarding,
        login,
        signInWithGoogle,
        signInWithGoogleCredential,
        loginAs,
        exitDemo,
        signUp,
        logout,
        resetPassword,
        updateEmail,
        verifyEmailOtp,
        updatePassword,
        setRole,
        isLoginModalOpen,
        setIsLoginModalOpen,
        canPrescribe,
        canManageHerd,
        canUploadScan,
        isWorkerOnly,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


