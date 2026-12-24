import React from 'react';
import { ChevronDown } from 'lucide-react';
import { COUNTRY_CODES } from '../../utils/phone';

/** The dial code in front of a mobile number: shows "+91" and opens the list of countries. */
export default function CountrySelect({ value, onChange, className = '' }) {
  return (
    <span className={`flex shrink-0 items-center gap-1 border-r border-[#E4E8F0] pr-2 text-[13px] font-semibold text-[#0F1F45] focus-within:text-[#2F5BC7] ${className || 'relative'}`}>
      {value === 'other' ? 'Other' : `+${value}`}
      <ChevronDown className="h-3 w-3" />
      <select aria-label="Country code" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full cursor-pointer opacity-0">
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
