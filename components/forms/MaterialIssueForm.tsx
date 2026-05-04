"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useBeforeUnloadWhenDirty } from "@/hooks/use-before-unload-dirty";
import { useCallback, useEffect, useRef } from "react";
import { SignatureUpload } from "@/components/SignatureUpload";
import { useFieldArray, useForm } from "react-hook-form";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import {
  clearMaterialDraft,
  loadMaterialDraft,
  mergeMaterialDraft,
  saveMaterialDraft,
} from "@/lib/material-form-draft";
import { toastInfo } from "@/lib/toast";
import {
  isMaterialIssueRowEmpty,
  materialIssueFormSchema,
  parseMaterialIssueQty,
} from "@/lib/validations";
import type { MaterialIssueFormValues } from "@/lib/validations";
import type { MaterialIssueForm as MaterialIssueFormModel } from "@/types";
import { Spinner } from "@/components/ui/spinner";
import Image from "next/image";

export { materialIssueFormSchema, MaterialIssueFormSchema } from "@/lib/validations";
export type { MaterialIssueFormValues } from "@/lib/validations";

export type MaterialIssueFormProps = {
  defaultValues?: Partial<MaterialIssueFormValues>;
  /** When set, used as document `id` instead of generating a new UUID on submit. */
  formId?: string;
  /** When editing an existing document, preserve these fields on submit. */
  preserveMetadata?: { createdAt?: string; status?: string };
  /** Called with payload aligned to `MaterialIssueForm` model (add `id`, `createdAt`, `status` in parent if needed). */
  onSave?: (data: MaterialIssueFormModel) => void | Promise<void>;
  isSaving?: boolean;
  /** Optional logo image URL; if omitted, a placeholder box is shown. */
  logoUrl?: string;
  /** When set, form values are auto-saved to localStorage (debounced) and restored on return. */
  draftStorageKey?: string;
};

function emptyRow(sn: number): MaterialIssueFormValues["items"][number] {
  return {
    sn,
    itemCode: "",
    itemDescription: "",
    qty: "",
    unit: "",
    remarks: "",
  };
}

function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
      {children}
      {required ? <span className="text-red-600"> *</span> : null}
    </label>
  );
}

function TextError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs text-red-600 dark:text-red-400" role="alert">
      {message}
    </p>
  );
}

export function MaterialIssueForm({
  defaultValues,
  formId: formIdProp,
  preserveMetadata,
  onSave,
  isSaving,
  logoUrl,
  draftStorageKey,
}: MaterialIssueFormProps) {
  const today = format(new Date(), "yyyy-MM-dd");

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    getValues,
    formState: { errors },
  } = useForm<MaterialIssueFormValues>({
    resolver: zodResolver(materialIssueFormSchema),
    defaultValues: {
      project: "",
      siteId: "",
      receiverCompany: "",
      receiverName: "",
      miFrom: "",
      date: today,
      requestedBy: "",
      sentThrough: "",
      contactNumber: "",
      vehicleNumber: "",
      items: [
        emptyRow(1),
        emptyRow(2),
        emptyRow(3),
        emptyRow(4),
        emptyRow(5),
      ],
      issuedBy: "",
      issuedBySignature: "",
      issuedByDate: today,
      receivedBy: "",
      receivedById: "",
      receivedByMobile: "",
      receivedByDate: today,
      receivedBySignature: "",
      ...defaultValues,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  const issuedPreview = watch("issuedBySignature");
  const receivedPreview = watch("receivedBySignature");

  const draftRestored = useRef(false);
  useEffect(() => {
    if (!draftStorageKey || draftRestored.current) return;
    draftRestored.current = true;
    const partial = loadMaterialDraft(draftStorageKey);
    if (!partial || Object.keys(partial).length === 0) return;
    const merged = mergeMaterialDraft(getValues(), partial);
    reset(merged);
    toastInfo("Unsaved draft restored from this browser.");
  }, [draftStorageKey, getValues, reset]);

  const saveDraftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!draftStorageKey) return;
    const sub = watch((value) => {
      if (isSaving) return;
      if (saveDraftTimer.current) clearTimeout(saveDraftTimer.current);
      saveDraftTimer.current = setTimeout(() => {
        saveMaterialDraft(draftStorageKey, value as MaterialIssueFormValues);
      }, 900);
    });
    return () => {
      sub.unsubscribe();
      if (saveDraftTimer.current) clearTimeout(saveDraftTimer.current);
    };
  }, [watch, draftStorageKey, isSaving]);

  const syncSerialNumbers = useCallback(
    (list: MaterialIssueFormValues["items"]) =>
      list.map((row, i) => ({ ...row, sn: i + 1 })),
    []
  );

  const submit = handleSubmit(async (values) => {
    const normalizedItems = values.items.filter(
      (row) => !isMaterialIssueRowEmpty(row)
    );
    if (normalizedItems.length < 1) return;

    const items = syncSerialNumbers(normalizedItems).map((row) => ({
      sn: row.sn,
      itemCode: row.itemCode.trim(),
      itemDescription: row.itemDescription.trim(),
      qty: parseMaterialIssueQty(row.qty),
      unit: row.unit.trim(),
      remarks: (row.remarks ?? "").trim(),
    }));

    const id = formIdProp?.trim() || crypto.randomUUID();
    const createdAt =
      preserveMetadata?.createdAt ?? new Date().toISOString();

    const payload: MaterialIssueFormModel = {
      id,
      date: values.date,
      miFrom: values.miFrom,
      project: values.project,
      siteId: values.siteId,
      receiverCompany: values.receiverCompany,
      receiverName: values.receiverName,
      requestedBy: values.requestedBy,
      sentThrough: values.sentThrough,
      contactNumber: values.contactNumber,
      vehicleNumber: values.vehicleNumber,
      items,
      issuedBy: values.issuedBy,
      issuedBySignature: values.issuedBySignature,
      issuedByDate: values.issuedByDate,
      receivedBy: values.receivedBy,
      receivedById: values.receivedById,
      receivedByMobile: values.receivedByMobile,
      receivedByDate: values.receivedByDate,
      receivedBySignature: values.receivedBySignature,
      createdAt,
      status: preserveMetadata?.status ?? "pending",
    };

    await onSave?.(payload);
    if (draftStorageKey) clearMaterialDraft(draftStorageKey);
  });

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-5xl border-2 border-zinc-900 bg-white text-zinc-900 shadow-sm dark:border-zinc-200 dark:bg-zinc-950 dark:text-zinc-100 print:border-black print:bg-white print:text-black"
    >
      {/* Header */}
      <header className="flex flex-col gap-4 border-b-2 border-zinc-900 p-5 sm:flex-row sm:items-stretch sm:justify-between sm:p-6 dark:border-zinc-200 print:border-black">
        <div className="flex-1 space-y-1">
          <p className="text-xs font-bold tracking-[0.2em] text-zinc-600 dark:text-zinc-400 print:text-zinc-700">
            PRIME GATE
          </p>
          <h1 className="text-lg font-bold tracking-tight sm:text-xl md:text-2xl lg:text-3xl">
            MATERIAL ISSUE FORM
          </h1>
          <p className="text-[10px] uppercase tracking-wider text-zinc-500 print:text-zinc-600">
            Internal use — store copy with project records
          </p>
        </div>
        <div className="flex shrink-0 justify-center sm:justify-end">
          {/* <div className="flex h-24 w-32 items-center justify-center overflow-hidden border-2 border-dashed border-zinc-400 bg-zinc-50 text-center text-[10px] font-medium uppercase leading-tight text-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 print:border-zinc-500">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- arbitrary logo URL from props
              <img
                src="/prime-gate-logo.png"
                alt="Prime Gate Logo"
                className="max-h-full max-w-full object-contain p-1"
              />
            ) : (
              <span>
                PRIME
                <br />
                GATE
              </span>
            )}
          </div> */}
          <Image src="/primegate.png" alt="Prime Gate Logo" width={100} height={100} className="max-h-full max-w-full object-contain p-1" />
        </div>
      </header>

      {/* Top two columns */}
      <div className="grid grid-cols-1 gap-0 border-b-2 border-zinc-900 md:grid-cols-2 dark:border-zinc-200 print:border-black">
        <div className="space-y-4 border-b-2 border-zinc-900 p-5 md:border-b-0 md:border-r-2 md:p-6 dark:border-zinc-200 print:border-black">
          <FieldLabel required>Project</FieldLabel>
          <input className="form-field" {...register("project")} />
          <TextError message={errors.project?.message} />

          <FieldLabel required>Site ID / Work order</FieldLabel>
          <input
            className="form-field"
            {...register("siteId")}
          />
          <TextError message={errors.siteId?.message} />

          <FieldLabel required>Receiver&apos;s company</FieldLabel>
          <input
            className="form-field"
            {...register("receiverCompany")}
          />
          <TextError message={errors.receiverCompany?.message} />

          <FieldLabel required>Receiver&apos;s name</FieldLabel>
          <input
            className="form-field"
            {...register("receiverName")}
          />
          <TextError message={errors.receiverName?.message} />
        </div>

        <div className="space-y-4 p-5 md:p-6">
          <FieldLabel required>MI FROM (location)</FieldLabel>
          <input
            className="form-field"
            {...register("miFrom")}
          />
          <TextError message={errors.miFrom?.message} />

          <FieldLabel required>Date</FieldLabel>
          <input
            type="date"
            className="form-field"
            {...register("date")}
          />
          <TextError message={errors.date?.message} />

          <FieldLabel required>Requested by</FieldLabel>
          <input
            className="form-field"
            {...register("requestedBy")}
          />
          <TextError message={errors.requestedBy?.message} />

          <FieldLabel required>Sent through</FieldLabel>
          <input
            className="form-field"
            {...register("sentThrough")}
          />
          <TextError message={errors.sentThrough?.message} />

          <FieldLabel required>Contact number</FieldLabel>
          <input
            className="form-field"
            {...register("contactNumber")}
          />
          <TextError message={errors.contactNumber?.message} />

          <FieldLabel required>Vehicle number</FieldLabel>
          <input
            className="form-field"
            {...register("vehicleNumber")}
          />
          <TextError message={errors.vehicleNumber?.message} />
        </div>
      </div>

      {/* Items table */}
      <div className="table-scroll border-b-2 border-zinc-900 dark:border-zinc-200 print:border-black">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="bg-zinc-100 text-left text-[11px] font-bold uppercase tracking-wide text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 print:bg-zinc-100">
              <th className="border border-zinc-400 px-2 py-2 w-10 dark:border-zinc-600 print:border-zinc-400">
                S/N
              </th>
              <th className="border border-zinc-400 px-2 py-2 dark:border-zinc-600 print:border-zinc-400">
                Item code
              </th>
              <th className="border border-zinc-400 px-2 py-2 min-w-[180px] dark:border-zinc-600 print:border-zinc-400">
                Item description
              </th>
              <th className="border border-zinc-400 px-2 py-2 w-20 dark:border-zinc-600 print:border-zinc-400">
                Qty
              </th>
              <th className="border border-zinc-400 px-2 py-2 w-24 dark:border-zinc-600 print:border-zinc-400">
                Unit
              </th>
              <th className="border border-zinc-400 px-2 py-2 min-w-[120px] dark:border-zinc-600 print:border-zinc-400">
                Remarks
              </th>
              <th className="border border-zinc-400 px-1 py-2 w-12 dark:border-zinc-600 print:border-zinc-400">
                <span className="sr-only">Remove row</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => (
              <tr key={field.id}>
                <td className="border border-zinc-400 px-2 py-1 text-center font-medium tabular-nums dark:border-zinc-600 print:border-zinc-400">
                  {index + 1}
                </td>
                <td className="border border-zinc-400 p-0 dark:border-zinc-600 print:border-zinc-400">
                  <input
                    className="form-field-cell"
                    {...register(`items.${index}.itemCode` as const)}
                  />
                </td>
                <td className="border border-zinc-400 p-0 dark:border-zinc-600 print:border-zinc-400">
                  <input
                    className="form-field-cell"
                    {...register(`items.${index}.itemDescription` as const)}
                  />
                </td>
                <td className="border border-zinc-400 p-0 dark:border-zinc-600 print:border-zinc-400">
                  <input
                    type="number"
                    min={0}
                    step="any"
                    className="form-field-cell tabular-nums"
                    {...register(`items.${index}.qty` as const)}
                  />
                </td>
                <td className="border border-zinc-400 p-0 dark:border-zinc-600 print:border-zinc-400">
                  <input
                    className="form-field-cell"
                    {...register(`items.${index}.unit` as const)}
                  />
                </td>
                <td className="border border-zinc-400 p-0 dark:border-zinc-600 print:border-zinc-400">
                  <input
                    className="form-field-cell"
                    {...register(`items.${index}.remarks` as const)}
                  />
                </td>
                <td className="border border-zinc-400 p-1 text-center dark:border-zinc-600 print:border-zinc-400">
                  <button
                    type="button"
                    className="touch-icon text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-950/40"
                    disabled={fields.length <= 1}
                    aria-label={`Remove row ${index + 1}`}
                    onClick={() => remove(index)}
                  >
                    <FiTrash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(errors.items as { message?: string } | undefined)?.message ? (
          <p className="p-2 text-xs text-red-600 dark:text-red-400">
            {(errors.items as { message?: string }).message}
          </p>
        ) : null}
        {errors.items &&
        Array.isArray(errors.items) &&
        errors.items.some(Boolean) ? (
          <p className="px-2 pb-2 text-xs text-red-600 dark:text-red-400">
            Fix line item errors above (empty rows must be removed or
            completed).
          </p>
        ) : null}
        <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
          <button
            type="button"
            className="touch-btn-sm border-zinc-400 bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
            onClick={() => append(emptyRow(fields.length + 1))}
          >
            <FiPlus className="h-4 w-4" aria-hidden />
            Add line
          </button>
        </div>
      </div>

      {/* Bottom: issued / received */}
      <div className="grid grid-cols-1 gap-0 md:grid-cols-2">
        <div className="space-y-4 border-b-2 border-zinc-900 p-5 md:border-b-0 md:border-r-2 md:p-6 dark:border-zinc-200 print:border-black">
          <h2 className="border-b border-zinc-300 pb-2 text-xs font-bold uppercase tracking-widest text-zinc-700 dark:border-zinc-700 dark:text-zinc-300 print:text-zinc-800">
            Issued by
          </h2>
          <FieldLabel required>Name</FieldLabel>
          <input
            className="form-field"
            {...register("issuedBy")}
          />
          <TextError message={errors.issuedBy?.message} />

          <SignatureUpload
            label="Signature (draw or upload)"
            hint="Draw on the pad and click Upload drawing, or choose an image file. Files are stored in Firebase Storage; the form saves the download URL."
            value={issuedPreview || undefined}
            onChange={(url) =>
              setValue("issuedBySignature", url, { shouldValidate: true })
            }
            disabled={isSaving}
            error={errors.issuedBySignature?.message}
          />

          <FieldLabel required>Date</FieldLabel>
          <input
            type="date"
            className="form-field"
            {...register("issuedByDate")}
          />
          <TextError message={errors.issuedByDate?.message} />
        </div>

        <div className="space-y-4 p-5 md:p-6">
          <h2 className="border-b border-zinc-300 pb-2 text-xs font-bold uppercase tracking-widest text-zinc-700 dark:border-zinc-700 dark:text-zinc-300 print:text-zinc-800">
            Received by
          </h2>
          <FieldLabel required>Name</FieldLabel>
          <input
            className="form-field"
            {...register("receivedBy")}
          />
          <TextError message={errors.receivedBy?.message} />

          <FieldLabel required>ID #</FieldLabel>
          <input
            className="form-field"
            {...register("receivedById")}
          />
          <TextError message={errors.receivedById?.message} />

          <FieldLabel required>Mobile #</FieldLabel>
          <input
            className="form-field"
            {...register("receivedByMobile")}
          />
          <TextError message={errors.receivedByMobile?.message} />

          <FieldLabel required>Date</FieldLabel>
          <input
            type="date"
            className="form-field"
            {...register("receivedByDate")}
          />
          <TextError message={errors.receivedByDate?.message} />

          <SignatureUpload
            label="Signature (draw or upload)"
            hint="Draw on the pad and click Upload drawing, or choose an image file. Files are stored in Firebase Storage; the form saves the download URL."
            value={receivedPreview || undefined}
            onChange={(url) =>
              setValue("receivedBySignature", url, { shouldValidate: true })
            }
            disabled={isSaving}
            error={errors.receivedBySignature?.message}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t-2 border-zinc-900 bg-zinc-50 p-5 dark:border-zinc-200 dark:bg-zinc-900/60 print:border-black print:bg-zinc-50">
        <button
          type="submit"
          disabled={isSaving}
          className="touch-btn min-w-[140px] bg-zinc-900 px-6 text-sm font-semibold uppercase tracking-wide text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isSaving ? (
            <>
              <Spinner size="sm" className="text-white dark:text-zinc-900" />
              Saving…
            </>
          ) : (
            "Save form"
          )}
        </button>
      </div>
    </form>
  );
}
