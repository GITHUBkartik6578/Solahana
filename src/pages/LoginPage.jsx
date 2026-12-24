import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AuthCard } from '../components/AuthModal';

export default function LoginPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');

  return (
    <div className="flex min-h-screen flex-col items-center bg-[radial-gradient(circle_at_50%_0%,#EEF2FB_0%,#FFFFFF_65%)] px-4 pb-20 pt-28 text-[#0F1F45] sm:px-6">
      <div className="mb-6 max-w-md space-y-2 text-center">
        <span className="rounded-full bg-[#EEF2FB] px-3.5 py-1 font-mono text-[10px] uppercase tracking-widest text-[#1A3170]">
          SOLAHANA CLIENT PORTAL
        </span>
        <h1 className="font-serif-luxury text-3xl font-bold tracking-tight">Client Login</h1>
        <p className="text-xs font-light leading-relaxed text-[#64748B]">
          Sign in to access your personalized wealth planning dashboard, saved calculations, and consultation history.
        </p>
      </div>

      <MotionConfig reducedMotion="user">
        <AuthCard tab={tab} onTab={setTab} onDone={() => navigate('/dashboard')} />
      </MotionConfig>

      <p className="mt-6 text-center text-[11px] text-[#64748B]">
        Are you an administrator?{' '}
        <button type="button" onClick={() => navigate('/admin/login')} className="cursor-pointer font-semibold text-[#1A3170] hover:underline">
          Admin Portal Login →
        </button>
      </p>
    </div>
  );
}
