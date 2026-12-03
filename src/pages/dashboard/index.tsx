import React, { useEffect, useState, useRef } from "react";
import { PlusCircle, CheckCircle2, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  listSalonsAction,
  clearActionMessage,
  DEFAULT_PAGE_LIMIT,
  type SalonItem,
} from "@/features/salons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sanitizeSearchQuery } from "@/lib/utils";
import { SalonsTable } from "@/pages/salons/_components/salons-table";
import { ExtendTrialModal } from "@/pages/salons/_components/extend-trial-modal";
import { UpdatePlanModal } from "@/pages/salons/_components/update-plan-modal";
import { UpdateDurationModal } from "@/pages/salons/_components/update-duration-modal";
import { ToggleStatusModal } from "@/pages/salons/_components/toggle-status-modal";
import { CreateSalonModal } from "@/pages/salons/_components/create-salon-modal";
import { SalonFilters } from "./_components/salon-filters";

export const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const {
    data: salons,
    total,
    totalTenants,
    page,
    limit,
    totalPages,
    hasMore,
    isLoading,
    error,
    actionMessage,
  } = useAppSelector((state) => state.salons);

  const [searchInput, setSearchInput] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<string>("all");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  const [selectedSalon, setSelectedSalon] = useState<SalonItem | null>(null);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [durationModalOpen, setDurationModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const hasUserTypedRef = useRef(false);

  const getFilterParams = (plan: string, statuses: string[], search: string) => ({
    plan: plan !== "all" ? plan : undefined,
    status: statuses.length > 0 ? statuses.join(",") : undefined,
    search: search.trim() || undefined,
  });

  useEffect(() => {
    dispatch(
      listSalonsAction({
        page: 1,
        limit: DEFAULT_PAGE_LIMIT,
        exclude_schema_status: "failed",
        isAppend: false,
      })
    );
  }, [dispatch]);

  useEffect(() => {
    if (!hasUserTypedRef.current) return;
    const timer = setTimeout(() => {
      const activeFilters = getFilterParams(selectedPlan, selectedStatuses, searchInput);
      dispatch(listSalonsAction({ ...activeFilters, page: 1, isAppend: false }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, selectedPlan, selectedStatuses, dispatch]);

  const handleApplyFilters = (newPlan: string, newStatuses: string[]) => {
    setSelectedPlan(newPlan);
    setSelectedStatuses(newStatuses);
    const activeFilters = getFilterParams(newPlan, newStatuses, searchInput);
    dispatch(listSalonsAction({ ...activeFilters, page: 1, isAppend: false }));
  };

  const handleResetFilters = () => {
    setSelectedPlan("all");
    setSelectedStatuses([]);
    const activeFilters = getFilterParams("all", [], searchInput);
    dispatch(listSalonsAction({ ...activeFilters, page: 1, isAppend: false }));
  };

  const handleClearFiltersAndReload = (targetPage?: number) => {
    hasUserTypedRef.current = false;
    setSearchInput("");
    setSelectedPlan("all");
    setSelectedStatuses([]);
    const pageToFetch = typeof targetPage === "number" ? targetPage : page;
    dispatch(
      listSalonsAction({
        page: Math.max(1, pageToFetch),
        limit: DEFAULT_PAGE_LIMIT,
        exclude_schema_status: "failed",
        isAppend: false,
      })
    );
  };

  const handleRefresh = () => {
    const activeFilters = getFilterParams(selectedPlan, selectedStatuses, searchInput);
    dispatch(listSalonsAction({ ...activeFilters, page: 1, isAppend: false }));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === page || isLoading) return;
    const activeFilters = getFilterParams(selectedPlan, selectedStatuses, searchInput);
    dispatch(listSalonsAction({ ...activeFilters, page: newPage, isAppend: false }));
  };

  const handleUpdatePlan = (salon: SalonItem) => {
    setSelectedSalon(salon);
    setPlanModalOpen(true);
  };

  const handleUpdateDuration = (salon: SalonItem) => {
    setSelectedSalon(salon);
    setDurationModalOpen(true);
  };

  const handleLoadMore = () => {
    if (isLoading || !hasMore) return;
    const activeFilters = getFilterParams(selectedPlan, selectedStatuses, searchInput);
    dispatch(listSalonsAction({ ...activeFilters, page: page + 1, isAppend: true }));
  };

  return (
    <div className="space-y-8">
      {actionMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center justify-between text-xs text-foreground shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-semibold">{actionMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(clearActionMessage())}
            className="text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Real-time multi-tenant monitoring, SaaS entitlement governance, and platform health.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={() => setCreateModalOpen(true)} className="gap-1.5 shrink-0">
            <PlusCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Provision Salon</span>
          </Button>
        </div>
      </div>

      <Card className="border-border">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border p-5">
          <div className="flex flex-col md:flex-row gap-5 justify-between w-full">
            <CardTitle className="text-base sm:text-lg">Salon Owners & Tenants Directory</CardTitle>
            <CardTitle className="text-base sm:text-lg">Total Tenant: {totalTenants || total}</CardTitle>
          </div>
        </CardHeader>

        <div className="p-4 sm:px-6 border-b border-border bg-muted/10">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
            <div className="w-full sm:flex-1 sm:max-w-md">
              <Input
                value={searchInput}
                placeholder="Search by name, email, or subdomain..."
                onKeyDown={(e) => {
                  if (e.key === " ") {
                    const target = e.currentTarget;
                    const cursor = target.selectionStart ?? 0;
                    if (cursor === 0 || target.value[cursor - 1] === " ") {
                      e.preventDefault();
                    }
                  }
                }}
                onChange={(e) => {
                  const sanitized = sanitizeSearchQuery(e.target.value);
                  hasUserTypedRef.current = true;
                  setSearchInput(sanitized);
                }}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="shrink-0 flex items-center justify-end gap-2.5">
              {(selectedPlan !== "all" || selectedStatuses.length > 0) && (
                <button type="button" onClick={handleResetFilters} className="text-xs text-muted-foreground hover:text-foreground underline cursor-pointer font-medium">
                  Clear all
                </button>
              )}
              <SalonFilters
                selectedPlan={selectedPlan}
                selectedStatuses={selectedStatuses}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
              />
            </div>
          </div>
        </div>

        <CardContent className="p-0">
          <SalonsTable
            salons={salons}
            isLoading={isLoading}
            page={page}
            total={total}
            hasMore={hasMore}
            limit={limit}
            onPageChange={handlePageChange}
            onLoadMore={handleLoadMore}
            error={error}
            emptyMessage='No salons found. Click "Provision Salon" to onboard the first tenant.'
            onRetry={handleRefresh}
            onExtendTrial={(salon) => {
              setSelectedSalon(salon);
              setTrialModalOpen(true);
            }}
            onOverridePlan={(salon) => {
              setSelectedSalon(salon);
              setPlanModalOpen(true);
            }}
            onToggleStatus={(salon) => {
              setSelectedSalon(salon);
              setStatusModalOpen(true);
            }}
            onUpdatePlan={handleUpdatePlan}
            onUpdateDuration={handleUpdateDuration}
          />
        </CardContent>
      </Card>

      <ExtendTrialModal
        isOpen={trialModalOpen}
        onClose={() => {
          setTrialModalOpen(false);
          setSelectedSalon(null);
        }}
        salon={selectedSalon}
        onSuccess={() => handleClearFiltersAndReload(page)}
      />

      <UpdatePlanModal
        isOpen={planModalOpen}
        onClose={() => {
          setPlanModalOpen(false);
          setSelectedSalon(null);
        }}
        salon={selectedSalon}
        onSuccess={() => handleClearFiltersAndReload(page)}
      />

      <UpdateDurationModal
        isOpen={durationModalOpen}
        onClose={() => {
          setDurationModalOpen(false);
          setSelectedSalon(null);
        }}
        salon={selectedSalon}
        onSuccess={() => handleClearFiltersAndReload(page)}
      />

      <ToggleStatusModal
        isOpen={statusModalOpen}
        onClose={() => {
          setStatusModalOpen(false);
          setSelectedSalon(null);
        }}
        salon={selectedSalon}
        onSuccess={() => handleClearFiltersAndReload(page)}
      />

      <CreateSalonModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => handleClearFiltersAndReload(1)}
      />
    </div>
  );
};
