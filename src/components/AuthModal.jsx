import React, { Component, lazy, Suspense, useEffect, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { X, Lock, Mail, User, Phone, MapPin, ArrowRight, ShieldCheck, CheckCircle2, AlertCircle, Eye, EyeOff, Loader2, ChevronDown } from 'lucide-react';
import { isValidEmail, normalizePhone } from '../utils/financialHealthCheck';
import { COUNTRY_CODES, isValidAccountPhone, toAccountPhone } from '../utils/phone';

// three.js is only downloaded when someone actually opens this window.
const AuthScene = lazy(() => import('./auth/AuthScene'));

/** The 3D backdrop is decoration: if it cannot load, the form must still work. */
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const EMPTY_LOGIN = { email: '', password: '' };
const EMPTY_SIGNUP = { name: '', email: '', dial: '91', phone: '', city: '', password: '' };

const list = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

/** A button with depth: it lifts on hover, sinks when pressed, and ripples from the point that was touched. */
function PressButton({ children, className = '', lift = 2, sink = 3, onPointerDown, ...props }) {
  const [ripples, setRipples] = useState([]);

  const ripple = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const size = Math.max(box.width, box.height) * 2.2;
    setRipples((all) => [...all, { id: event.timeStamp, size, x: event.clientX - box.left - size / 2, y: event.clientY - box.top - size / 2 }]);
    onPointerDown?.(event);
  };

  return (
    <motion.button
      onPointerDown={ripple}
      whileHover={{ y: -lift }}
      whileTap={{ y: sink, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
      className={`relative cursor-pointer select-none overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F5BC7] ${className}`}
      {...props}
    >
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-current"
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
          initial={{ scale: 0, opacity: 0.3 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          onAnimationComplete={() => setRipples((all) => all.filter((other) => other.id !== r.id))}
        />
      ))}
      {children}
    </motion.button>
  );
}

/** Small round keys (show password, close). */
const ROUND_KEY = 'flex items-center justify-center rounded-full border border-white bg-gradient-to-b from-white to-[#E6EAF3] text-[#1A3170] shadow-[0_3px_0_#C3CBDD,0_6px_12px_-4px_rgba(15,31,69,0.4),inset_0_1px_0_#fff] active:shadow-[0_0_0_#C3CBDD,inset_0_2px_4px_rgba(15,31,69,0.2)]';

function Field({ id, label, icon: Icon, prefix, error, trailing, ...input }) {
  return (
    <motion.div variants={item}>
      <label htmlFor={id} className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#1A3170]">
        {label}
      </label>
      <div
        className={`group flex items-center gap-2 rounded-xl border bg-white px-3 transition-all duration-200 focus-within:-translate-y-px focus-within:shadow-[0_8px_20px_-8px_rgba(47,91,199,0.45)] ${
          error ? 'border-red-400' : 'border-[#E4E8F0] focus-within:border-[#2F5BC7]'
        }`}
      >
        <Icon className="h-4 w-4 shrink-0 text-[#94A3B8] transition-all duration-200 group-focus-within:scale-110 group-focus-within:text-[#C9A04F]" />
        {prefix}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full min-w-0 bg-transparent py-2.5 text-[13px] text-[#0F1F45] placeholder-[#94A3B8] focus:outline-none"
          {...input}
        />
        {trailing}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-[11px] font-medium text-red-600">
          {error}
        </p>
      )}
    </motion.div>
  );
}

/** The dial code in front of the mobile number: shows "+91", opens the list of countries. */
function CountrySelect({ value, onChange }) {
  return (
    <span className="relative flex shrink-0 items-center gap-1 border-r border-[#E4E8F0] pr-2 text-xs font-semibold text-[#0F1F45] focus-within:text-[#2F5BC7]">
      {value === 'other' ? 'Other' : `+${value}`}
      <ChevronDown className="h-3 w-3" />
      <select aria-label="Country code" value={value} onChange={onChange} className="absolute inset-0 w-full cursor-pointer opacity-0">
        {COUNTRY_CODES.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name} (+{country.code})
          </option>
        ))}
        <option value="other">Other country (type the code)</option>
      </select>
    </span>
  );
}

function PasswordToggle({ shown, onToggle }) {
  return (
    <PressButton
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      lift={1}
      sink={2}
      className={`${ROUND_KEY} h-7 w-7 shrink-0`}
    >
      <motion.span key={shown ? 'off' : 'on'} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} transition={{ duration: 0.25 }}>
        {shown ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </motion.span>
    </PressButton>
  );
}

// Main action: a polished gold key, matching the coins.
function SubmitButton({ busy, busyLabel, children }) {
  return (
    <motion.div variants={item} className="pb-1.5 pt-1">
      <PressButton
        type="submit"
        disabled={busy}
        sink={4}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#F7DF9E] bg-[linear-gradient(180deg,#FFE9AE_0%,#F1C65C_45%,#D9A334_55%,#E9BA4B_100%)] py-3.5 text-[13px] font-extrabold text-[#0F1F45] shadow-[0_5px_0_#9C7122,0_14px_24px_-10px_rgba(156,113,34,0.8),inset_0_1px_0_rgba(255,255,255,0.8)] [text-shadow:0_1px_0_rgba(255,255,255,0.45)] active:shadow-[0_1px_0_#9C7122,0_4px_10px_-6px_rgba(156,113,34,0.8),inset_0_2px_5px_rgba(120,80,10,0.35)] disabled:cursor-wait disabled:opacity-70"
      >
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent"
          initial={{ left: '-35%' }}
          animate={{ left: '135%' }}
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
        />
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="relative">{busyLabel}</span>
          </>
        ) : (
          <>
            <span className="relative">{children}</span>
            <motion.span className="relative" animate={{ x: [0, 4, 0] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1 }}>
              <ArrowRight className="h-4 w-4" />
            </motion.span>
          </>
        )}
      </PressButton>
    </motion.div>
  );
}

function AuthDialog() {
  const { authModalTab, closeAuthModal, openAuthModal, login, signup, loading } = useAuth();
  const isLogin = authModalTab === 'login';

  const [loginData, setLoginData] = useState(EMPTY_LOGIN);
  const [signupData, setSignupData] = useState(EMPTY_SIGNUP);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [alert, setAlert] = useState(null);
  const [done, setDone] = useState('');
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && closeAuthModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Leave the success tick up briefly, then close.
  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(closeAuthModal, 1300);
    return () => clearTimeout(timer);
  }, [done]);

  const switchTab = (tab) => {
    if (tab === authModalTab) return;
    setErrors({});
    setAlert(null);
    setShowPassword(false);
    setTurn((n) => n + 1);
    openAuthModal(tab);
  };

  const edit = (setter, field) => (event) => {
    let { value } = event.target;
    if (field === 'phone') {
      const india = signupData.dial === '91';
      value = (india ? normalizePhone(value) : value).replace(/\D/g, '').slice(0, india ? 10 : 15);
    }
    setter((data) => ({ ...data, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setAlert(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const data = isLogin ? loginData : signupData;
    const found = {};
    if (!isLogin && data.name.trim().length < 2) found.name = 'Please enter your full name.';
    if (!isValidEmail(data.email)) found.email = 'Please enter a valid email address.';
    const phone = isLogin ? '' : toAccountPhone(data.dial, data.phone);
    if (!isLogin && !isValidAccountPhone(phone)) {
      found.phone = data.dial === '91' ? 'Please enter a valid 10-digit mobile number.' : 'Please enter a valid mobile number.';
    }
    if (isLogin && !data.password) found.password = 'Please enter your password.';
    if (!isLogin && data.password.length < 8) found.password = 'At least 8 characters.';
    setErrors(found);
    setAlert(null);
    if (Object.keys(found).length) return;

    const { dial, ...account } = data;
    const result = isLogin ? await login({ ...data, isAdminLogin: false }) : await signup({ ...account, phone });
    if (result.success) setDone(result.message);
    else setAlert(result.message);
  };

  const strength = Math.min(signupData.password.length / 8, 1);
  const passwordToggle = <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />;

  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div onClick={closeAuthModal} className="absolute inset-0 bg-[#0F1F45]/55 backdrop-blur-md" />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        initial={{ opacity: 0, scale: 0.92, y: 28, rotateX: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        style={{ transformPerspective: 1200 }}
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#FDFBF8] text-left shadow-[0_40px_90px_-30px_rgba(5,12,35,0.8)] md:max-w-[880px]"
      >
        <div className="grid max-h-[calc(100dvh-24px)] overflow-y-auto md:grid-cols-[0.85fr_1.15fr]">
          {/* 3D panel */}
          <div className="relative h-36 overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#243E86_0%,#132453_55%,#0A1533_100%)] md:h-auto md:min-h-[520px]">
            <SceneBoundary>
              <Suspense fallback={null}>
                <AuthScene turn={turn} />
              </Suspense>
            </SceneBoundary>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-[#0A1533] via-[#0A1533]/80 to-transparent px-7 pb-7 pt-16 md:block">
              <p className="font-serif-luxury text-[22px] font-bold leading-tight text-white">
                Your Money Deserves a Plan.
                <span className="block text-[#E2B24E]">Not Just an Investment.</span>
              </p>
              <p className="mt-3 text-[11px] font-semibold tracking-wide text-[#AEBBD3]">
                Trusted Process · Personalised for You · Long-Term Focus
              </p>
            </div>
          </div>

          {/* Form panel */}
          <div className="relative overflow-x-hidden px-5 py-5 sm:px-8 sm:py-6 md:self-center">
            <div className="mb-1.5 flex items-center gap-2 text-[#2F5BC7]">
              <ShieldCheck className="h-4 w-4" />
              <span className="font-mono text-[11px] uppercase tracking-wider">Solahana Secure Auth</span>
            </div>
            <h2 id="auth-title" className="font-serif-luxury pr-8 text-[22px] font-bold leading-snug text-[#0F1F45]">
              {isLogin ? 'Welcome Back to Solahana' : 'Create Your Solahana Account'}
            </h2>

            <div className="mt-3 flex gap-1 rounded-2xl border border-[#DDE2EE] bg-[#EBEEF6] p-1.5 shadow-[inset_0_2px_5px_rgba(15,31,69,0.16)]">
              {[['login', 'Log In'], ['signup', 'Register']].map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => switchTab(tab)}
                  aria-pressed={authModalTab === tab}
                  className="relative flex-1 cursor-pointer rounded-xl py-2 text-xs font-bold transition-transform active:scale-95"
                >
                  {authModalTab === tab && (
                    <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-xl border border-[#3A57A8] bg-gradient-to-b from-[#2B478F] to-[#132453] shadow-[0_3px_0_#0A1533,0_8px_14px_-6px_rgba(10,21,51,0.7),inset_0_1px_0_rgba(255,255,255,0.25)]" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
                  )}
                  <span className={`relative transition-colors ${authModalTab === tab ? 'text-white' : 'text-[#5B6B84]'}`}>{label}</span>
                </button>
              ))}
            </div>

            <AnimatePresence initial={false}>
              {alert && (
                <motion.div
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto', x: [0, -7, 7, -4, 4, 0] }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{alert}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              <motion.form
                key={authModalTab}
                noValidate
                onSubmit={submit}
                initial={{ opacity: 0, x: isLogin ? -30 : 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isLogin ? 30 : -30 }}
                transition={{ duration: 0.2 }}
                className="mt-3.5"
              >
                <motion.div variants={list} initial="hidden" animate="show" className="space-y-3">
                  {isLogin ? (
                    <>
                      <Field id="login-email" label="Email Address" icon={Mail} type="email" autoComplete="email" placeholder="name@domain.com" value={loginData.email} onChange={edit(setLoginData, 'email')} error={errors.email} />
                      <Field id="login-password" label="Password" icon={Lock} type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" value={loginData.password} onChange={edit(setLoginData, 'password')} error={errors.password} trailing={passwordToggle} />
                      <SubmitButton busy={loading} busyLabel="Authenticating...">Log In to Account</SubmitButton>
                      <motion.p variants={item} className="flex flex-wrap items-center justify-center gap-2 pb-1 text-xs text-[#5B6B84]">
                        New to Solahana?
                        <PressButton type="button" onClick={() => switchTab('signup')} lift={1} sink={2} className="rounded-full border border-white bg-gradient-to-b from-white to-[#E6EAF3] px-3.5 py-1.5 font-bold text-[#1A3170] shadow-[0_3px_0_#C3CBDD,0_6px_12px_-4px_rgba(15,31,69,0.35)] active:shadow-[0_0_0_#C3CBDD,inset_0_2px_4px_rgba(15,31,69,0.2)]">
                          Create an account
                        </PressButton>
                      </motion.p>
                    </>
                  ) : (
                    <>
                      <Field id="signup-name" label="Full Name *" icon={User} type="text" autoComplete="name" placeholder="e.g. Vikramaditya Sharma" value={signupData.name} onChange={edit(setSignupData, 'name')} error={errors.name} />
                      <Field id="signup-email" label="Email Address *" icon={Mail} type="email" autoComplete="email" placeholder="vikram@domain.com" value={signupData.email} onChange={edit(setSignupData, 'email')} error={errors.email} />
                      <Field
                        id="signup-phone"
                        label="Mobile Number *"
                        icon={Phone}
                        prefix={
                          <CountrySelect
                            value={signupData.dial}
                            onChange={(event) => {
                              setSignupData((data) => ({ ...data, dial: event.target.value, phone: '' }));
                              setErrors((current) => ({ ...current, phone: undefined }));
                            }}
                          />
                        }
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder={signupData.dial === '91' ? '98765 43210' : signupData.dial === 'other' ? 'Country code + number' : 'Mobile number'}
                        required
                        value={signupData.phone}
                        onChange={edit(setSignupData, 'phone')}
                        error={errors.phone}
                        trailing={isValidAccountPhone(toAccountPhone(signupData.dial, signupData.phone)) && (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </motion.span>
                        )}
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Field id="signup-password" label="Password *" icon={Lock} type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="Min 8 characters" value={signupData.password} onChange={edit(setSignupData, 'password')} error={errors.password} trailing={passwordToggle} />
                          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#E4E8F0]">
                            <motion.div className={`h-full ${strength === 1 ? 'bg-emerald-500' : 'bg-[#C9A04F]'}`} initial={false} animate={{ width: `${strength * 100}%` }} />
                          </div>
                        </div>
                        <Field id="signup-city" label="City (Optional)" icon={MapPin} type="text" autoComplete="address-level2" placeholder="e.g. Mumbai" value={signupData.city} onChange={edit(setSignupData, 'city')} />
                      </div>
                      <SubmitButton busy={loading} busyLabel="Creating Account...">Register &amp; Start Planning</SubmitButton>
                    </>
                  )}
                </motion.div>
              </motion.form>
            </AnimatePresence>

            <AnimatePresence>
              {done && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FDFBF8] px-8 text-center">
                  <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
                    <CheckCircle2 className="h-16 w-16 text-emerald-600" />
                  </motion.div>
                  <p role="status" className="text-sm font-bold text-[#0F1F45]">{done}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="absolute right-4 top-4">
          <PressButton type="button" onClick={closeAuthModal} aria-label="Close" lift={1} sink={2} className={`${ROUND_KEY} group h-8 w-8`}>
            <X className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
          </PressButton>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function AuthModal() {
  const { authModalOpen } = useAuth();
  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{authModalOpen && <AuthDialog />}</AnimatePresence>
    </MotionConfig>
  );
}
