import React, { useEffect, useRef, useState } from "react";
import { Calendar, Zap, Clock, ShieldBan, ShieldCheck, RefreshCw, MoreVertical } from "lucide-react";
import type { SalonItem } from "@/features/salons";
import { Button } from "@/components/ui/button";
import { isSalonSuspended } from "../salons.utils";
import { cn } from "@/lib/utils";

export interface SalonActionsProps {
  salon: SalonItem;
  onExtendTrial?: (salon: SalonItem) => void;
  onOverridePlan?: (salon: SalonItem) => void;
  onToggleStatus?: (salon: SalonItem) => void;
  onUpdatePlan?: (salon: SalonItem) => void;
  onUpdateDuration?: (salon: SalonItem) => void;
  onRetryMigration?: (salon: SalonItem) => void;
  retryingUuid?: string | null;
  menuOnMultiple?: boolean;
  className?: string;
  size?: "xs" | "sm";
}

interface ActionItem {
  key: string;
  label: string;
  ariaLabel: string;
  icon: React.ReactNode;
  variant: "default" | "secondary" | "outline";
  disabled?: boolean;
  destructive?: boolean;
  onClick: () => void;
}

export const SalonActions: React.FC<SalonActionsProps> = ({
  salon,
  onExtendTrial,
  onToggleStatus,
  onUpdatePlan,
  onUpdateDuration,
  onRetryMigration,
  retryingUuid,
  menuOnMultiple = false,
  className,
  size = "xs",
}) => {
  const isSuspended = isSalonSuspended(salon);
  const isRetrying = retryingUuid === salon.uuid;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const actions: ActionItem[] = [];

  if (!isSuspended) {
    if (onExtendTrial) {
      actions.push({
        key: "trial",
        label: "+Trial",
        ariaLabel: "Extend Trial",
        icon: <Calendar className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />,
        variant: "secondary",
        onClick: () => onExtendTrial(salon),
      });
    }
    if (onUpdatePlan) {
      actions.push({
        key: "plan",
        label: "Plan",
        ariaLabel: "Update Subscription Plan",
        icon: <Zap className="h-3 w-3 text-primary shrink-0" />,
        variant: "secondary",
        onClick: () => onUpdatePlan(salon),
      });
    }
    if (onUpdateDuration) {
      actions.push({
        key: "duration",
        label: "Duration",
        ariaLabel: "Update Subscription Duration",
        icon: <Clock className="h-3 w-3 text-primary shrink-0" />,
        variant: "secondary",
        onClick: () => onUpdateDuration(salon),
      });
    }
  }

  if (salon.schema_status === "failed" && onRetryMigration) {
    actions.push({
      key: "retry",
      label: isRetrying ? "Retrying..." : "Retry",
      ariaLabel: "Retry Migration",
      icon: <RefreshCw className={cn("h-3 w-3 shrink-0", isRetrying && "animate-spin")} />,
      variant: "default",
      disabled: isRetrying,
      onClick: () => onRetryMigration(salon),
    });
  }

  if (onToggleStatus) {
    actions.push({
      key: "status",
      label: isSuspended ? "Reactivate" : "Suspend",
      ariaLabel: isSuspended ? "Reactivate Salon" : "Suspend Salon",
      icon: isSuspended ? (
        <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
      ) : (
        <ShieldBan className="h-3 w-3 text-destructive shrink-0" />
      ),
      variant: isSuspended ? "default" : "outline",
      destructive: !isSuspended,
      onClick: () => onToggleStatus(salon),
    });
  }

  if (menuOnMultiple && actions.length > 1) {
    return (
      <div ref={menuRef} className={cn("relative inline-flex justify-end", className)}>
        <Button
          type="button"
          variant="outline"
          size="xs"
          aria-label="Salon actions"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="h-8 w-8 p-0 flex items-center justify-center rounded-lg"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-border bg-card shadow-xl py-1 z-50">
            {actions.map((action) => (
              <button
                key={action.key}
                type="button"
                disabled={action.disabled}
                aria-label={action.ariaLabel}
                onClick={() => {
                  setMenuOpen(false);
                  action.onClick();
                }}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-left transition-colors hover:bg-muted/60 disabled:opacity-50 cursor-pointer",
                  action.destructive ? "text-destructive" : "text-foreground"
                )}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-1.5 flex-wrap sm:flex-nowrap", className)}>
      {actions.map((action) => (
        <Button
          key={action.key}
          variant={action.variant}
          size={size}
          disabled={action.disabled}
          className="inline-flex items-center justify-start gap-1 text-[11px] px-2 font-medium shrink-0 w-auto"
          aria-label={action.ariaLabel}
          onClick={action.onClick}
        >
          {action.icon}
          <span>{action.label}</span>
        </Button>
      ))}
    </div>
  );
};
