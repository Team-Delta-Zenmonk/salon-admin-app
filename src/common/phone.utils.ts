import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export interface CountryDialOption {
  code: CountryCode;
  name: string;
  dialCode: string;
}

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = getCountries()
  .map((code) => ({
    code,
    name: regionNames?.of(code) || code,
    dialCode: `+${getCountryCallingCode(code)}`,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function isValidInternationalPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith("+")) return false;
  const parsed = parsePhoneNumberFromString(trimmed);
  return Boolean(parsed && parsed.isValid());
}

export function parsePhoneParts(
  value?: string | null,
  fallbackCountry: CountryCode = "US"
): { country: CountryCode; national: string } {
  if (!value) return { country: fallbackCountry, national: "" };
  const trimmed = value.trim();
  if (trimmed.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(trimmed);
    if (parsed?.country) {
      return { country: parsed.country, national: parsed.nationalNumber };
    }
    const matched = COUNTRY_DIAL_OPTIONS.find((opt) => trimmed.startsWith(opt.dialCode));
    if (matched) {
      return {
        country: matched.code,
        national: trimmed.slice(matched.dialCode.length).replace(/\D/g, ""),
      };
    }
  }
  return { country: fallbackCountry, national: trimmed.replace(/\D/g, "") };
}

export function buildPhoneValue(country: CountryCode, nationalDigits: string): string {
  const digits = nationalDigits.replace(/\D/g, "");
  if (!digits) return "";
  const dialCode = `+${getCountryCallingCode(country)}`;
  return `${dialCode}${digits}`;
}

