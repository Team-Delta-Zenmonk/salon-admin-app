import React, { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { showSnackbar } from "@/components/ui/snackbar";
import {
  getSalonMigrationErrorService,
  retrySalonProvisionService,
  type SalonItem,
  type SalonMigrationErrorResponse,
} from "@/features/salons/list-salons/list-salons.service";

interface MigrationErrorModalProps {
  isOpen: boolean;
  onClose: () => void;
  salon: SalonItem | null;
  onSuccess?: () => void;
}

export const MigrationErrorModal: React.FC<MigrationErrorModalProps> = ({
  isOpen,
  onClose,
  salon,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [details, setDetails] = useState<SalonMigrationErrorResponse | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !salon) return;
    let active = true;
    setLoading(true);
    setFetchError(null);
    setDetails(null);

    getSalonMigrationErrorService(salon.uuid)
      .then((res) => {
        if (active) setDetails(res);
      })
      .catch((err: any) => {
        if (active) {
          setFetchError(
            err?.response?.data?.message ||
              err?.response?.data?.error ||
              "Failed to load migration error details"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, salon]);

  if (!salon) return null;

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const res = await retrySalonProvisionService(salon.uuid);
      showSnackbar(res.message || "Tenant provisioning re-enqueued", "success");
      onClose();
      onSuccess?.();
    } catch (err: any) {
      showSnackbar(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to retry tenant provisioning",
        "error"
      );
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={retrying ? () => {} : onClose}
      title="Tenant Schema Migration Error"
      description={`Provisioning failure details for ${salon.name} (${salon.email})`}
      maxWidth="lg"
    >
      <div className="space-y-4">
        {loading && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
            Loading migration logs...
          </div>
        )}

        {fetchError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{fetchError}</span>
          </div>
        )}

        {!loading && !fetchError && details && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-3">
              <div>
                <p className="text-xs text-muted-foreground">Schema Name</p>
                <p className="font-mono text-xs font-medium mt-0.5">
                  {details.schema_name || "Not assigned"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Schema Status</p>
                <p className="font-medium uppercase text-xs text-destructive mt-0.5">
                  {details.schema_status}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Error Message</p>
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 font-mono text-xs text-destructive break-words">
                {details.migration?.error_message || "No error message recorded."}
              </div>
            </div>

            {details.migration?.error_stack && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Stack Trace</p>
                <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/30 p-3 font-mono text-[11px] text-muted-foreground whitespace-pre-wrap">
                  {details.migration.error_stack}
                </pre>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <Button variant="outline" size="sm" onClick={onClose} disabled={retrying}>
            Close
          </Button>
          <Button
            size="sm"
            onClick={handleRetry}
            disabled={loading || retrying || details?.schema_status === "success"}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
            <span>{retrying ? "Retrying..." : "Retry Provisioning"}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
};

