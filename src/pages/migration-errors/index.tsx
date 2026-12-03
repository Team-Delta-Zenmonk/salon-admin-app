import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  listSalonsAction,
  clearActionMessage,
  DEFAULT_PAGE_LIMIT,
  type SalonItem,
} from "@/features/salons";
import { retrySalonProvisionService } from "@/features/salons/list-salons/list-salons.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { showSnackbar } from "@/components/ui/snackbar";
import { sanitizeSearchQuery } from "@/lib/utils";
import { SalonsTable } from "@/pages/salons/_components/salons-table";

export const MigrationErrorsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const {
    data: salons,
    total,
    page,
    limit,
    totalPages,
    hasMore,
    isLoading,
    error,
    actionMessage,
  } = useAppSelector((state) => state.salons);

  const [searchInput, setSearchInput] = useState("");
  const [retryingUuid, setRetryingUuid] = useState<string | null>(null);
  const hasUserTypedRef = useRef(false);

  const fetchFailedSalons = (targetPage = 1, isAppend = false, search = searchInput) => {
    dispatch(
      listSalonsAction({
        page: targetPage,
        limit: DEFAULT_PAGE_LIMIT,
        schema_status: "failed",
        search: search.trim() || undefined,
        isAppend,
      })
    );
  };

  useEffect(() => {
    fetchFailedSalons(1, false, "");
  }, [dispatch]);

  useEffect(() => {
    if (!hasUserTypedRef.current) return;
    const timer = setTimeout(() => {
      fetchFailedSalons(1, false, searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, dispatch]);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === page || isLoading) return;
    fetchFailedSalons(newPage, false);
  };

  const handleLoadMore = () => {
    if (isLoading || !hasMore) return;
    fetchFailedSalons(page + 1, true);
  };

  const handleRetryMigration = async (salon: SalonItem) => {
    setRetryingUuid(salon.uuid);
    try {
      const res = await retrySalonProvisionService(salon.uuid);
      showSnackbar(res?.message || "Tenant provisioning re-queued", "success");
      fetchFailedSalons(1, false);
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { error?: string; message?: string } } })?.response?.data
          ?.error ||
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to retry tenant provisioning";
      showSnackbar(errMsg, "error");
    } finally {
      setRetryingUuid(null);
    }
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
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
            <AlertTriangle className="h-7 w-7 text-destructive" />
            <span>Migration Errors</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Salons whose private tenant schema provisioning failed. Retry provisioning below.
          </p>
        </div>
      </div>

      <Card className="border-border">
        <CardHeader className="flex flex-col md:flex-row gap-5 justify-between border-b border-border p-5">
          <CardTitle className="text-base sm:text-lg">Failed Tenant Migrations</CardTitle>
          <CardTitle className="text-base sm:text-lg text-destructive">Total Failed: {total}</CardTitle>
        </CardHeader>

        <div className="p-4 sm:px-6 border-b border-border bg-muted/10">
          <div className="w-full sm:max-w-md">
            <Input
              value={searchInput}
              placeholder="Search failed salons by name, email, or subdomain..."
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
            emptyMessage="No salons with failed schema migrations."
            onRetry={() => fetchFailedSalons(1, false)}
            onRetryMigration={handleRetryMigration}
            retryingUuid={retryingUuid}
          />
        </CardContent>
      </Card>
    </div>
  );
};
