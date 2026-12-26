import React, { useEffect, useState } from 'react';
import {
  X,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useLocalAuth } from '../../auth/LocalAuthContext';
import { UserRole, UserAccount } from '../../types';
import { toUserAccount } from '../../apiAdapter';
import { BrandLogo } from '../common/BrandLogo';
import { useHomeLang } from '../home-v2/HomeLang';

const LOGIN_COUPLE_IMAGE = '/assets/aistudio/Gemini_Generated_Image_887b5c24b36d71b2__1__9e319b3f.jpeg';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin?: (user: UserAccount) => void;
  onLoginSuccess?: (role: UserRole, email: string) => void;
  onOpenRegister?: () => void;
  onSwitchToRegister?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onLoginSuccess,
  onOpenRegister,
  onSwitchToRegister,
}) => {
  const { login, isLoaded } = useLocalAuth();
  const { lang } = useHomeLang();
  const tx = (en: string, bn: string) => (lang === 'bn' ? bn : en);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRecovery, setShowRecovery] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setPassword('');
    setShowRecovery(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading || !isLoaded) return;
    setIsLoading(true);
    setError('');
    try {
      const session = await login(email, password);
      if (!session.user) {
        throw new Error(
          tx('Sign-in did not complete. Please try again.', 'সাইন ইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।'),
        );
      }
      const account = toUserAccount(session.user);
      onLogin?.(account);
      onLoginSuccess?.(account.role, account.email);
      setPassword('');
      onClose();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : tx('Could not sign in. Please try again.', 'সাইন ইন করা যায়নি। আবার চেষ্টা করুন।'),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenRegister = () => {
    onClose();
    (onOpenRegister || onSwitchToRegister)?.();
  };

  return (
    <div
      className="popup-ad-fade fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#0b0f3d]/55 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isLoading) onClose();
      }}
      data-testid="login-modal-backdrop"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        data-testid="login-modal"
        className="popup-ad-pop relative my-auto grid w-full max-w-[900px] grid-cols-1 overflow-hidden rounded-[24px] border border-[#e3e7f2] bg-white shadow-[0_28px_80px_-24px_rgba(11,15,61,0.55)] md:grid-cols-[1.02fr_1fr]"
      >
        {/* Left editorial panel — brand Deep Royal Navy (own site theme) */}
        <div className="relative flex flex-col justify-between bg-gradient-to-b from-[#11165A] via-[#171E72] to-[#0E134C] p-3 text-white sm:p-4 md:p-5">
          {/* Close button on compact mobile top-right */}
          <button
            type="button"
            aria-label={tx('Close login', 'লগইন বন্ধ করুন')}
            onClick={onClose}
            disabled={isLoading}
            className="absolute right-4 top-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#11165A] shadow-sm transition-colors hover:bg-white md:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Framed couple portrait slot (photo already includes EST. 2015 badge & headline) */}
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#0E134C] shadow-lg">
            <img
              src={LOGIN_COUPLE_IMAGE}
              alt={tx(
                'Trusted Bangladeshi couple holding the Shadikabbo app',
                'শাদীকাব্য অ্যাপ হাতে বিশ্বস্ত বাংলাদেশি দম্পতি',
              )}
              className="block h-[220px] w-full object-cover object-[50%_22%] sm:h-[260px] md:h-[385px] md:object-center"
              loading="eager"
              decoding="async"
            />
            {/* Blend bottom edge softly into our own Deep Royal Navy theme */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#11165A]/80 via-[#11165A]/25 to-transparent"
            />
            {/* Diagonal light flash sweep matching the homepage sheen */}
            <div className="popup-ad-image-shine" aria-hidden="true" />
          </div>

          {/* Divider + 3 Trust Points (desktop/tablet) */}
          <div className="mt-4 hidden border-t border-white/15 pt-4 md:block">
            <ul className="space-y-2.5 text-[13px] font-medium text-white/90">
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#f5b4b9]" aria-hidden="true" />
                <span>{tx('Verified profiles', 'যাচাইকৃত প্রোফাইল')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#f5b4b9]" aria-hidden="true" />
                <span>{tx('Photos stay protected', 'ছবি সম্পূর্ণ সুরক্ষিত থাকে')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 shrink-0 text-[#f5b4b9]" aria-hidden="true" />
                <span>{tx('Personal matchmaker support', 'ব্যক্তিগত ম্যাচমেকার সহায়তা')}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right sign-in panel — crisp Pure White */}
        <div className="relative flex flex-col justify-center bg-white px-5 py-6 sm:px-8 sm:py-8 md:px-9 md:py-9">
          <button
            type="button"
            aria-label={tx('Close login', 'লগইন বন্ধ করুন')}
            onClick={onClose}
            disabled={isLoading}
            className="absolute right-4 top-4 hidden h-9 w-9 items-center justify-center rounded-full bg-[#f4f6fb] text-[#52596a] transition-all duration-150 hover:bg-[#e8ecf7] hover:text-[#11165A] active:scale-[0.95] disabled:opacity-50 md:inline-flex cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-4 flex items-center justify-start md:mb-5">
            <BrandLogo size="md" variant="horizontal" inverted={false} />
          </div>

          <h2
            id="login-title"
            className="font-display text-[1.75rem] font-semibold leading-tight text-[#11165A] sm:text-[2rem]"
          >
            {tx('Welcome Back', 'স্বাগতম')}
          </h2>
          <p className="mb-5 mt-1.5 text-sm text-[#555E7A]">
            {tx('Sign in to your ShadiKabbo account.', 'আপনার ShadiKabbo অ্যাকাউন্টে সাইন ইন করুন।')}
          </p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-[#11165A]"
              >
                {tx('Email Address', 'ইমেইল ঠিকানা')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c849b]" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="username"
                  required
                  autoFocus
                  placeholder="name@example.com"
                  className="h-11 w-full rounded-xl border border-[#d7dcea] bg-[#f8f9fd] pl-10 pr-3.5 text-base text-[#11165A] placeholder:text-[#8c93a8] outline-none transition-colors focus:border-[#1F2687] focus:bg-white focus:ring-2 focus:ring-[#1F2687]/12 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-[#11165A]"
              >
                {tx('Password', 'পাসওয়ার্ড')}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7c849b]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  placeholder={tx('Enter your password', 'আপনার পাসওয়ার্ড লিখুন')}
                  className="h-11 w-full rounded-xl border border-[#d7dcea] bg-[#f8f9fd] pl-10 pr-11 text-base text-[#11165A] placeholder:text-[#8c93a8] outline-none transition-colors focus:border-[#1F2687] focus:bg-white focus:ring-2 focus:ring-[#1F2687]/12 sm:text-sm"
                />
                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? tx('Hide password', 'পাসওয়ার্ড লুকান')
                      : tx('Show password', 'পাসওয়ার্ড দেখুন')
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#7c849b] transition-colors hover:text-[#11165A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowRecovery(!showRecovery)}
                className="text-xs font-semibold text-[#D91B2B] transition-colors hover:text-[#b91422] cursor-pointer"
              >
                {tx('Forgot password?', 'পাসওয়ার্ড ভুলে গেছেন?')}
              </button>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {error}
              </p>
            )}

            {showRecovery && (
              <p role="status" className="rounded-xl border border-[#d7dcea] bg-[#f4f6fb] px-3.5 py-2.5 text-xs leading-relaxed text-[#333b5c]">
                {tx(
                  'Contact your Super Admin to reset your login password. Automatic SMS recovery will be added when SMS is connected.',
                  'লগইন পাসওয়ার্ড রিসেট করতে সুপার অ্যাডমিনের সাথে যোগাযোগ করুন। SMS যুক্ত হলে স্বয়ংক্রিয় রিকভারি চালু হবে।',
                )}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading || !isLoaded}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D91B2B] text-sm font-bold text-white shadow-[0_10px_22px_-12px_rgba(217,27,43,0.65)] transition-all duration-150 hover:bg-[#b91422] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              <span>{isLoading ? tx('Signing in…', 'সাইন ইন হচ্ছে…') : tx('Sign In', 'সাইন ইন')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Divider */}
          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#e3e7f2]" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7c849b]">
              {tx('or', 'অথবা')}
            </span>
            <span className="h-px flex-1 bg-[#e3e7f2]" />
          </div>

          <button
            type="button"
            onClick={handleOpenRegister}
            className="flex h-11 w-full items-center justify-center rounded-xl border border-[#d7dcea] bg-white text-sm font-bold text-[#11165A] transition-all duration-150 hover:border-[#1F2687]/40 hover:bg-[#f4f6fb] active:scale-[0.98] cursor-pointer"
          >
            {tx('Create a new account', 'নতুন অ্যাকাউন্ট খুলুন')}
          </button>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#646a78]">
            <Lock className="h-3 w-3 shrink-0 text-[#7c849b]" aria-hidden="true" />
            <span>
              {tx(
                'Your details & photos remain private and encrypted',
                'আপনার তথ্য ও ছবি সুরক্ষিত ও গোপন রাখা হয়',
              )}
            </span>
          </p>
        </div>
      </section>
    </div>
  );
};
