"use client";

import dynamic from "next/dynamic";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { FormPageSkeleton } from "@/components/ui/skeleton";

const MaterialIssueForm = dynamic(
  () =>
    import("@/components/forms/MaterialIssueForm").then((m) => ({
      default: m.MaterialIssueForm,
    })),
  { loading: () => <FormPageSkeleton />, ssr: false }
);
import { MATERIAL_FORMS_COLLECTION } from "@/lib/dashboard-form-utils";
import { materialDraftStorageKey } from "@/lib/material-form-draft";
import { setDocument } from "@/lib/firebase";
import { toast } from "@/lib/toast";
import { materialIssueFormSchema } from "@/lib/validations";
import type { MaterialIssueForm as MaterialIssueFormModel } from "@/types";

function toFormValuesForParse(data: MaterialIssueFormModel) {
  return {
    project: data.project,
    siteId: data.siteId,
    receiverCompany: data.receiverCompany,
    receiverName: data.receiverName,
    miFrom: data.miFrom ?? "",
    date: data.date,
    requestedBy: data.requestedBy,
    sentThrough: data.sentThrough,
    contactNumber: data.contactNumber,
    vehicleNumber: data.vehicleNumber,
    items: data.items.map((row) => ({
      sn: row.sn,
      itemCode: row.itemCode,
      itemDescription: row.itemDescription,
      qty: row.qty,
      unit: row.unit,
      remarks: row.remarks ?? "",
    })),
    issuedBy: data.issuedBy,
    issuedBySignature: data.issuedBySignature ?? "",
    issuedByDate: data.issuedByDate ?? "",
    receivedBy: data.receivedBy,
    receivedById: data.receivedById ?? "",
    receivedByMobile: data.receivedByMobile ?? "",
    receivedByDate: data.receivedByDate ?? "",
    receivedBySignature: data.receivedBySignature ?? "",
  };
}

export default function CreateFormPage() {
  const router = useRouter();
  const [formId] = useState(() => crypto.randomUUID());
  const [formDefaults] = useState(() => ({
    date: format(new Date(), "yyyy-MM-dd"),
    issuedByDate: format(new Date(), "yyyy-MM-dd"),
    receivedByDate: format(new Date(), "yyyy-MM-dd"),
  }));
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = useCallback(
    async (data: MaterialIssueFormModel) => {
      const parsed = materialIssueFormSchema.safeParse(
        toFormValuesForParse(data)
      );
      if (!parsed.success) {
        const flat = parsed.error.flatten();
        const fieldMsg = Object.values(flat.fieldErrors)
          .flat()
          .find(Boolean);
        toast.error(
          flat.formErrors[0] ??
            fieldMsg ??
            parsed.error.issues[0]?.message ??
            "Please fix validation errors before saving."
        );
        return;
      }

      setIsSaving(true);
      const tid = toast.loading("Saving form…");
      try {
        await setDocument(MATERIAL_FORMS_COLLECTION, data.id, data);
        toast.success(`Form saved (ID ${data.id.slice(0, 8)}…). Redirecting…`, {
          id: tid,
        });
        await new Promise((r) => setTimeout(r, 750));
        router.push("/dashboard/view-forms");
      } catch {
        toast.error(
          "Could not save to Firestore. Check your connection and security rules.",
          { id: tid }
        );
      } finally {
        setIsSaving(false);
      }
    },
    [router]
  );

  return (
    <div className="relative space-y-6 pb-16">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="page-title">New material issue form</h1>
          <p className="page-subtitle">
            All required fields are validated before save. Main form date
            defaults to today and can be edited in the form.
          </p>
        </div>
        <div className="w-full shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-3 text-xs text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 md:max-w-xs md:py-2">
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">
            Form ID
          </span>
          <p className="mt-1 font-mono text-[11px] break-all text-zinc-700 dark:text-zinc-300">
            {formId}
          </p>
        </div>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-500">
        Main and signature dates default to today and remain editable in the
        form.
      </p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        A draft is auto-saved in this browser (local only) until you save the
        form successfully.
      </p>

      <MaterialIssueForm
        formId={formId}
        defaultValues={formDefaults}
        draftStorageKey={materialDraftStorageKey("create", formId)}
        onSave={handleSave}
        isSaving={isSaving}
      />
    </div>
  );
}
