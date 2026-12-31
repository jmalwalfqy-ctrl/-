import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { useBrandPreferences } from '@/src/context/BrandPreferencesContext';
import { useAuth } from '@/src/context/AuthContext';
import { useToast } from '@/src/components/common/AppFeedback';
import { SamrandaLogo } from '@/src/components/brand/SamrandaLogo';
import { Button, SemanticAlert, TextField } from '@/src/components/ui/Primitives';
import type { AppView } from '@/src/types/marketplace';

interface AuthPageProps {
  initialMode: 'login' | 'register' | 'reset';
  onNavigate: (view: AppView) => void;
  onBack: () => void;
}

function mapFirebaseAuthError(error: unknown, isAr: boolean): string {
  const code = (error as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return isAr
        ? 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل حالياً في إعدادات Firebase Console. يمكنك استخدام زر الدخول بحساب Google فوراً، أو تفعيل Email/Password من Firebase Console ← Authentication ← Sign-in method.'
        : 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In immediately, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    case 'auth/email-already-in-use':
      return isAr ? 'هذا البريد الإلكتروني مستخدم مسبقاً.' : 'This email is already registered.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return isAr ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : 'Invalid email or password.';
    case 'auth/weak-password':
      return isAr ? 'كلمة المرور ضعيفة، استخدم 6 أحرف على الأقل.' : 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return isAr ? 'صيغة البريد الإلكتروني غير صحيحة.' : 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return isAr ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.' : 'Sign-in popup was closed.';
    case 'auth/network-request-failed':
      return isAr ? 'تحقق من اتصال الإنترنت ثم أعد المحاولة.' : 'Network error. Please check your connection.';
    default:
      return error instanceof Error ? error.message : isAr ? 'حدث خطأ أثناء المصادقة.' : 'Authentication failed.';
  }
}

export function AuthPage({ initialMode, onNavigate, onBack }: AuthPageProps) {
  const { locale, isRTL } = useBrandPreferences();
  const isAr = locale === 'ar';
  const { signInWithGoogle, registerWithEmail, loginWithEmail, requestPasswordReset } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState<'buyer' | 'merchant'>('buyer');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const routeAfterAuth = (role: 'buyer' | 'merchant' | 'owner') => {
    if (role === 'owner') {
      onNavigate({ name: 'owner', tab: 'overview' });
    } else if (role === 'merchant') {
      onNavigate({ name: 'merchant', tab: 'overview' });
    } else {
      onNavigate({ name: 'home' });
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const profile = await signInWithGoogle(mode === 'register' ? accountType : 'buyer');
      showToast(
        isAr ? `أهلاً بك ${profile.name}` : `Welcome ${profile.name}`,
        'success'
      );
      routeAfterAuth(profile.role);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, isAr));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg(isAr ? 'يرجى إدخال البريد الإلكتروني.' : 'Please enter your email.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await requestPasswordReset(email);
        setSuccessMsg(
          isAr
            ? 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.'
            : 'Password reset link has been sent to your email.'
        );
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err, isAr));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setErrorMsg(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
        return;
      }
      setLoading(true);
      try {
        const profile = await loginWithEmail(email, password);
        showToast(isAr ? `تم تسجيل الدخول بنجاح` : 'Signed in successfully', 'success');
        routeAfterAuth(profile.role);
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err, isAr));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Registration validation
    if (name.trim().length < 2) {
      setErrorMsg(isAr ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg(
        isAr ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.' : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const profile = await registerWithEmail({
        name,
        email,
        phone,
        password,
        role: accountType,
      });
      showToast(
        isAr ? 'تم إنشاء الحساب بنجاح' : 'Account created successfully',
        'success'
      );
      routeAfterAuth(profile.role);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err, isAr));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-6 sm:py-10 px-4">
      <div className="mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-primary-text cursor-pointer transition-colors"
        >
          <BackIcon className="w-4 h-4" />
          <span>{isAr ? 'العودة' : 'Back'}</span>
        </button>
      </div>

      <div className="bg-surface border border-edge rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <SamrandaLogo variant="stacked" size={56} />
          <h1 className="text-2xl font-extrabold text-ink pt-1">
            {mode === 'login'
              ? isAr
                ? 'تسجيل الدخول'
                : 'Sign In'
              : mode === 'register'
              ? isAr
                ? 'إنشاء حساب جديد'
                : 'Create Account'
              : isAr
              ? 'استعادة كلمة المرور'
              : 'Reset Password'}
          </h1>
          <p className="text-sm text-ink-secondary">
            {mode === 'register'
              ? isAr
                ? 'اختر نوع حسابك (مشتري أو تاجر) وابدأ في سمرندا ماركت'
                : 'Choose Buyer or Merchant to get started'
              : mode === 'reset'
              ? isAr
                ? 'أدخل بريدك الإلكتروني لإرسال رابط إعادة التعيين'
                : 'Enter your email to receive a reset link'
              : isAr
              ? 'سجّل دخولك للوصول إلى السلة أو لوحة متجرك'
              : 'Sign in to access your cart or store dashboard'}
          </p>
        </div>

        {/* Account Type Selector (Registration only — strictly Buyer or Merchant, NEVER Owner!) */}
        {mode === 'register' && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountType('buyer')}
              className={`flex items-center justify-center gap-2.5 h-12 rounded-2xl border text-sm font-bold cursor-pointer transition-all ${
                accountType === 'buyer'
                  ? 'bg-primary-soft border-primary text-primary-text'
                  : 'bg-canvas border-edge text-ink-secondary hover:border-edge-strong'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isAr ? 'مشتري' : 'Buyer'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountType('merchant')}
              className={`flex items-center justify-center gap-2.5 h-12 rounded-2xl border text-sm font-bold cursor-pointer transition-all ${
                accountType === 'merchant'
                  ? 'bg-primary-soft border-primary text-primary-text'
                  : 'bg-canvas border-edge text-ink-secondary hover:border-edge-strong'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>{isAr ? 'تاجر' : 'Merchant'}</span>
            </button>
          </div>
        )}

        {/* Primary Google Sign-In Button (Works immediately out of the box) */}
        {mode !== 'reset' && (
          <div className="space-y-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleAuth}
              className="w-full h-12 rounded-2xl bg-surface hover:bg-surface-subtle border border-edge-strong text-ink font-semibold text-sm flex items-center justify-center gap-3 cursor-pointer transition-colors disabled:opacity-50"
            >
              <User className="w-4 h-4 text-primary-text" />
              <span>
                {mode === 'register'
                  ? isAr
                    ? `المتابعة بحساب Google كـ ${accountType === 'merchant' ? 'تاجر' : 'مشتري'}`
                    : `Continue with Google as ${accountType === 'merchant' ? 'Merchant' : 'Buyer'}`
                  : isAr
                  ? 'الدخول باستخدام حساب Google'
                  : 'Sign in with Google'}
              </span>
            </button>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-edge" />
              <span className="text-xs text-ink-muted">
                {isAr ? 'أو بالبريد الإلكتروني' : 'or with email'}
              </span>
              <div className="flex-1 h-px bg-edge" />
            </div>
          </div>
        )}

        {errorMsg && (
          <SemanticAlert
            tone="danger"
            title={isAr ? 'تعذّر إتمام العملية' : 'Error'}
            description={errorMsg}
          />
        )}
        {successMsg && (
          <SemanticAlert
            tone="success"
            title={isAr ? 'تم الإرسال' : 'Sent'}
            description={successMsg}
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <TextField
                label={isAr ? 'الاسم الكامل' : 'Full Name'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAr ? 'أدخل اسمك الكامل' : 'Enter your name'}
                required
              />
              <TextField
                label={isAr ? 'رقم الهاتف (اختياري)' : 'Phone Number (optional)'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="77xxxxxxx"
                type="tel"
                dir="ltr"
              />
            </>
          )}

          <TextField
            label={isAr ? 'البريد الإلكتروني' : 'Email Address'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            type="email"
            dir="ltr"
            required
          />

          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-ink block">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full h-11 rounded-xl bg-surface text-ink border border-edge hover:border-edge-strong focus:border-primary focus:outline-none ps-4 pe-11 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword
                      ? isAr
                        ? 'إخفاء كلمة المرور'
                        : 'Hide password'
                      : isAr
                      ? 'إظهار كلمة المرور'
                      : 'Show password'
                  }
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-ink block">
                {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full h-11 rounded-xl bg-surface text-ink border border-edge hover:border-edge-strong focus:border-primary focus:outline-none ps-4 pe-11 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={
                    showConfirm
                      ? isAr
                        ? 'إخفاء تأكيد كلمة المرور'
                        : 'Hide confirm password'
                      : isAr
                      ? 'إظهار تأكيد كلمة المرور'
                      : 'Show confirm password'
                  }
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setMode('reset');
                }}
                className="text-xs font-semibold text-primary-text hover:underline cursor-pointer"
              >
                {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
              </button>
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
            {mode === 'login'
              ? isAr
                ? 'دخول'
                : 'Sign In'
              : mode === 'register'
              ? isAr
                ? 'إنشاء الحساب'
                : 'Create Account'
              : isAr
              ? 'إرسال رابط الاستعادة'
              : 'Send Reset Link'}
          </Button>
        </form>

        <div className="pt-3 border-t border-edge text-center text-sm text-ink-secondary">
          {mode === 'login' ? (
            <>
              {isAr ? 'ليس لديك حساب؟ ' : "Don't have an account? "}
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setMode('register');
                }}
                className="font-bold text-primary-text hover:underline cursor-pointer"
              >
                {isAr ? 'إنشاء حساب' : 'Create account'}
              </button>
            </>
          ) : (
            <>
              {isAr ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setMode('login');
                }}
                className="font-bold text-primary-text hover:underline cursor-pointer"
              >
                {isAr ? 'تسجيل الدخول' : 'Sign in'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
