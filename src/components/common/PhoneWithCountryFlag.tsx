import React from 'react';
import { COUNTRY_OPTIONS, findCallingCountry } from '../../data/registrationOptions';
import { useFlagIcons } from '../../utils/flagIcons';

interface PhoneWithCountryFlagProps {
  phone?: string | null;
  countryCode?: string | null;
  className?: string;
  emptyLabel?: string;
}

function resolvePhoneCountry(phone?: string | null, countryCode?: string | null) {
  const explicitCountry = countryCode
    ? findCallingCountry(COUNTRY_OPTIONS, countryCode)
    : undefined;
  if (explicitCountry) return explicitCountry;

  const compactPhone = String(phone || '').replace(/[^\d+]/g, '');
  const internationalPhone = compactPhone.startsWith('00')
    ? `+${compactPhone.slice(2)}`
    : compactPhone;
  const matches = COUNTRY_OPTIONS
    .filter((country) => internationalPhone.startsWith(country.dialCode))
    .sort((a, b) => b.dialCode.length - a.dialCode.length);
  const longestCode = matches[0]?.dialCode;
  if (!longestCode) return undefined;

  const longestMatches = matches.filter((country) => country.dialCode === longestCode);
  return longestMatches.length === 1 ? longestMatches[0] : undefined;
}

export const PhoneWithCountryFlag: React.FC<PhoneWithCountryFlagProps> = ({
  phone,
  countryCode,
  className = '',
  emptyLabel = 'Not provided',
}) => {
  useFlagIcons();
  const value = phone?.trim();
  if (!value) return <span className={className}>{emptyLabel}</span>;

  const country = resolvePhoneCountry(value, countryCode);
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className}`}>
      {country && (
        <span
          role="img"
          aria-label={`${country.name} flag`}
          className={`fi fi-${country.code.toLowerCase()} shrink-0`}
        />
      )}
      <span className="min-w-0 font-mono">{value}</span>
    </span>
  );
};
