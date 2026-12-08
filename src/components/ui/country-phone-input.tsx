import React, { useEffect, useRef, useState } from "react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import type { CountryCode } from "libphonenumber-js";
import { Check, ChevronDown } from "lucide-react";
import {
  COUNTRY_DIAL_OPTIONS,
  buildPhoneValue,
  parsePhoneParts,
} from "@/common/phone.utils";
import { Input } from "@/components/ui/input";
import { EllipsisCell } from "@/components/ui/ellipsis-cell";
import { cn } from "@/lib/utils";

interface CountryPhoneFieldProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  label?: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  defaultCountry?: CountryCode;
  id?: string;
}

function PhoneInputInner({
  value,
  onChange,
  onBlur,
  placeholder,
  disabled,
  error,
  defaultCountry = "US",
  id,
}: {
  value?: string;
  onChange: (val: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  defaultCountry?: CountryCode;
  id?: string;
}) {
  const parsed = parsePhoneParts(value, defaultCountry);
  const [country, setCountry] = useState<CountryCode>(parsed.country);
  const [national, setNational] = useState<string>(parsed.national);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = parsePhoneParts(value, defaultCountry);
    if (value && next.national !== national) {
      setCountry(next.country);
      setNational(next.national);
    } else if (!value && national !== "") {
      setNational("");
    }
  }, [value, defaultCountry, national]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleCountryChange = (newCountry: CountryCode) => {
    setCountry(newCountry);
    setIsOpen(false);
    onChange(buildPhoneValue(newCountry, national));
  };

  const handleNumberChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 15);
    setNational(digits);
    onChange(buildPhoneValue(country, digits));
  };

  const selectedOption = COUNTRY_DIAL_OPTIONS.find((opt) => opt.code === country);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2">
        <div ref={dropdownRef} className="relative w-28 shrink-0 text-left">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label="Country code"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            className={cn(
              "flex h-10 w-full items-center justify-between gap-1.5 rounded-lg border border-border bg-input-bg px-2.5 py-2 text-sm text-foreground",
              "transition-all duration-150 hover:border-primary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
              "disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
              isOpen && "border-primary ring-2 ring-primary/20"
            )}
          >
            <EllipsisCell
              value={selectedOption ? `${selectedOption.code} (${selectedOption.dialCode})` : country}
              className="min-w-0 flex-1 text-xs font-medium"
            />
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
                isOpen && "rotate-180 text-primary"
              )}
            />
          </button>

          {isOpen && (
            <div className="absolute left-0 z-50 mt-1.5 w-[250px] overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-lg shadow-black/10">
              <div
                role="listbox"
                className="flex max-h-60 flex-col gap-1 overflow-y-auto p-1.5"
              >
                {COUNTRY_DIAL_OPTIONS.map((opt) => {
                  const isSelected = opt.code === country;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleCountryChange(opt.code)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer text-left",
                        isSelected
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <span className="truncate">{`${opt.name} (${opt.dialCode})`}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <Input
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder={placeholder || "Phone number"}
            value={national}
            onChange={(e) => handleNumberChange(e.target.value)}
            onBlur={onBlur}
            disabled={disabled}
            error={error}
          />
        </div>
      </div>
    </div>
  );
}

export function CountryPhoneField<T extends FieldValues>({
  name,
  control,
  label,
  placeholder,
  disabled,
  defaultCountry = "US",
  id,
}: CountryPhoneFieldProps<T>) {
  const generatedId = React.useId();
  const fieldId = id || generatedId;

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <div className="w-full space-y-1.5 text-left">
          {label && (
            <label htmlFor={fieldId} className="block text-xs font-semibold tracking-wide text-foreground">
              {label}
            </label>
          )}
          <PhoneInputInner
            id={fieldId}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            placeholder={placeholder}
            disabled={disabled}
            error={fieldState.error?.message}
            defaultCountry={defaultCountry}
          />
        </div>
      )}
    />
  );
}

