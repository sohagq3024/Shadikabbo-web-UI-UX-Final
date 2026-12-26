import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getLocalSession, loginLocalAccount, logoutLocalAccount, registerLocalAccount, setCsrfToken,
  type LocalAuthSession, type LocalRegistrationInput, type Me,
} from '@workspace/api-client-react';

type AuthUser = Me & { primaryEmailAddress: { emailAddress: string } | null };
interface AuthState {
  user: AuthUser | null;
  isLoaded: boolean;
  login: (email: string, password: string) => Promise<LocalAuthSession>;
  register: (input: LocalRegistrationInput) => Promise<LocalAuthSession>;
  signOut: () => Promise<void>;
}
const Context = createContext<AuthState | null>(null);

export function LocalAuthProvider({ children }: { children: React.ReactNode }) {
  const client = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState('');
  const identity = useRef<string | null>(null);
  const commit = (session: LocalAuthSession) => {
    if (identity.current !== (session.user?.id || null)) client.clear();
    identity.current = session.user?.id || null;
    setCsrfToken(session.csrfToken);
    setUser(session.user ? { ...session.user, primaryEmailAddress: session.user.email ? { emailAddress: session.user.email } : null } : null);
    setIsLoaded(true);
    setError('');
  };
  const load = async (signal?: AbortSignal) => {
    try { commit(await getLocalSession({ signal, cache: 'no-store' })); }
    catch (failure) {
      if (!signal?.aborted) {
        setIsLoaded(false);
        setError(failure instanceof Error ? failure.message : 'Could not load your sign-in session.');
      }
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);
  const state: AuthState = {
    user, isLoaded,
    login: async (email, password) => {
      const result = await loginLocalAccount({ email: email.trim().toLowerCase(), password });
      commit(result); return result;
    },
    register: async (input) => {
      const result = await registerLocalAccount(input);
      commit(result); return result;
    },
    signOut: async () => {
      await logoutLocalAccount();
      commit({ user: null, csrfToken: null });
    },
  };
  return <Context.Provider value={state}>
    {error && <div role="alert" className="bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
      {error} <button type="button" onClick={() => void load()} className="ml-2 font-bold underline">Retry sign-in connection</button>
    </div>}
    {children}
  </Context.Provider>;
}

export function useLocalAuth() {
  const context = useContext(Context);
  if (!context) throw new Error('LocalAuthProvider is required');
  return context;
}
export function useAuth() {
  const { user, isLoaded } = useLocalAuth();
  return { isLoaded, isSignedIn: Boolean(user) };
}
export function useUser() {
  const { user, isLoaded } = useLocalAuth();
  return { user, isLoaded };
}
