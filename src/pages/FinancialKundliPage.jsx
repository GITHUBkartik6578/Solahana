import React from 'react';
import WealthDiagnostic from '../components/diagnostic/WealthDiagnostic';

/**
 * /financial-health-checkup: the Solahana Financial Health Check-up, now the Wealth & Financial Architecture Diagnostic
 * sent by the owner (profile, ten questions, five pillars, a 100-point index). Browser memory only; the earlier
 * "Kundli" questionnaire (src/components/kundli) is no longer shown here, but its contact screen is still used.
 */
export default function FinancialKundliPage() {
  return (
    <div className="kundli-page min-h-screen bg-[#F8FAFC] px-4 pb-32 pt-28 sm:px-6 lg:pt-32">
      <div className="mx-auto max-w-[1200px]">
        <h1 className="kundli-noprint text-[12px] font-bold uppercase tracking-[0.18em] text-[#1A3170]">Solahana Financial Health Check-up</h1>
        <div className="mt-5">
          <WealthDiagnostic />
        </div>
      </div>
    </div>
  );
}
