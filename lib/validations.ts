import { z } from "zod";

/** Shared copy for consistent UI / API error strings. */
export const materialIssueValidationMessages = {
  required: (label: string) => `${label} is required`,
  project: "Project is required",
  siteId: "Site ID / Work order is required",
  receiverCompany: "Receiver's company is required",
  receiverName: "Receiver's name is required",
  miFrom: "MI FROM (location) is required",
  date: "Date is required",
  dateFormat: "Use date format YYYY-MM-DD",
  dateInvalid: "Enter a valid calendar date",
  requestedBy: "Requested by is required",
  sentThrough: "Sent through is required",
  contactNumber: "Contact number is required",
  contactPhoneInvalid: "Enter a valid contact number (digits, spaces, +, parentheses, dot, hyphen)",
  vehicleNumber: "Vehicle number is required",
  itemsMinArray: "Add at least one line item",
  itemsOneComplete: "Add at least one complete line item",
  itemCode: "Item code is required",
  itemDescription: "Description is required",
  itemUnit: "Unit is required",
  itemQty: "QTY must be greater than 0",
  issuedBy: "Issued by name is required",
  issuedSignature: "Issued by signature image is required",
  issuedSignatureFormat:
    "Draw or upload a signature (saved as image URL or data URL)",
  issuedByDate: "Issued by date is required",
  receivedBy: "Received by name is required",
  receivedById: "ID # is required",
  receivedMobile: "Mobile # is required",
  receivedPhoneInvalid:
    "Enter a valid mobile number (at least 8 digits; spaces, +, () allowed)",
  receivedByDate: "Received by date is required",
  receivedSignature: "Received by signature image is required",
  receivedSignatureFormat:
    "Draw or upload a signature (saved as image URL or data URL)",
  emailInvalid: "Enter a valid email address",
} as const;

/** Optional email (empty allowed) — use for future contact email fields or server-side checks. */
export const optionalEmailSchema = z
  .string()
  .trim()
  .refine(
    (s) => s.length === 0 || z.string().email().safeParse(s).success,
    { message: materialIssueValidationMessages.emailInvalid }
  );

/** Required email field. */
export const emailSchema = z
  .string()
  .trim()
  .min(1, materialIssueValidationMessages.emailInvalid)
  .email(materialIssueValidationMessages.emailInvalid);

/** Primary contact / landline style number (header “Contact number”). */
export const phoneNumberSchema = z
  .string()
  .trim()
  .min(1, materialIssueValidationMessages.contactNumber)
  .regex(
    /^[\d\s+().-]{6,}$/,
    materialIssueValidationMessages.contactPhoneInvalid
  );

/** Mobile number (receiver) — slightly stricter minimum length. */
export const mobilePhoneSchema = z
  .string()
  .trim()
  .min(1, materialIssueValidationMessages.receivedMobile)
  .regex(
    /^[\d\s+().-]{8,}$/,
    materialIssueValidationMessages.receivedPhoneInvalid
  );

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** HTML `input[type=date]` value: `YYYY-MM-DD`, real calendar date. */
export const materialIssueDateStringSchema = z
  .string()
  .trim()
  .min(1, materialIssueValidationMessages.date)
  .regex(ISO_DATE, materialIssueValidationMessages.dateFormat)
  .refine((s) => {
    const [y, m, d] = s.split("-").map(Number);
    if (!y || !m || !d) return false;
    const dt = new Date(y, m - 1, d);
    return (
      dt.getFullYear() === y &&
      dt.getMonth() === m - 1 &&
      dt.getDate() === d
    );
  }, materialIssueValidationMessages.dateInvalid);

function isSignatureValue(s: string): boolean {
  return s.startsWith("data:image/") || s.startsWith("https://");
}

export const materialIssueItemRowSchema = z.object({
  sn: z.number().int().min(1),
  itemCode: z.string(),
  itemDescription: z.string(),
  qty: z.union([z.string(), z.number()]),
  unit: z.string(),
  remarks: z.string(),
});

export type MaterialIssueItemRow = z.infer<typeof materialIssueItemRowSchema>;

export function parseMaterialIssueQty(qty: string | number): number {
  if (typeof qty === "number") return qty;
  return parseFloat(String(qty).trim());
}

export function isMaterialIssueRowEmpty(
  row: MaterialIssueItemRow
): boolean {
  const raw =
    typeof row.qty === "string" ? row.qty.trim() : String(row.qty ?? "");
  const q = parseFloat(raw);
  return (
    !row.itemCode.trim() &&
    !row.itemDescription.trim() &&
    !row.unit.trim() &&
    !(Number.isFinite(q) && q > 0) &&
    !row.remarks.trim()
  );
}

/**
 * Full material issue form (React Hook Form shape).
 * Includes required fields, ISO dates, phone numbers, item array rules, and signatures.
 */
export const MaterialIssueFormSchema = z.object({
  project: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.project),
  siteId: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.siteId),
  receiverCompany: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.receiverCompany),
  receiverName: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.receiverName),
  miFrom: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.miFrom),
  date: materialIssueDateStringSchema,
  requestedBy: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.requestedBy),
  sentThrough: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.sentThrough),
  contactNumber: phoneNumberSchema,
  vehicleNumber: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.vehicleNumber),
  items: z
    .array(materialIssueItemRowSchema)
    .min(1, materialIssueValidationMessages.itemsMinArray)
    .superRefine((rows, ctx) => {
      const filled = rows.filter((r) => !isMaterialIssueRowEmpty(r));
      if (filled.length < 1) {
        ctx.addIssue({
          code: "custom",
          message: materialIssueValidationMessages.itemsOneComplete,
          path: ["items"],
        });
        return;
      }
      rows.forEach((row, index) => {
        if (isMaterialIssueRowEmpty(row)) return;
        if (!row.itemCode.trim()) {
          ctx.addIssue({
            code: "custom",
            message: materialIssueValidationMessages.itemCode,
            path: ["items", index, "itemCode"],
          });
        }
        if (!row.itemDescription.trim()) {
          ctx.addIssue({
            code: "custom",
            message: materialIssueValidationMessages.itemDescription,
            path: ["items", index, "itemDescription"],
          });
        }
        if (!row.unit.trim()) {
          ctx.addIssue({
            code: "custom",
            message: materialIssueValidationMessages.itemUnit,
            path: ["items", index, "unit"],
          });
        }
        const q = parseMaterialIssueQty(row.qty);
        if (!Number.isFinite(q) || q <= 0) {
          ctx.addIssue({
            code: "custom",
            message: materialIssueValidationMessages.itemQty,
            path: ["items", index, "qty"],
          });
        }
      });
    }),
  issuedBy: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.issuedBy),
  issuedBySignature: z
    .string()
    .min(1, materialIssueValidationMessages.issuedSignature)
    .refine(
      isSignatureValue,
      materialIssueValidationMessages.issuedSignatureFormat
    ),
  issuedByDate: materialIssueDateStringSchema,
  receivedBy: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.receivedBy),
  receivedById: z
    .string()
    .trim()
    .min(1, materialIssueValidationMessages.receivedById),
  receivedByMobile: mobilePhoneSchema,
  receivedByDate: materialIssueDateStringSchema,
  receivedBySignature: z
    .string()
    .min(1, materialIssueValidationMessages.receivedSignature)
    .refine(
      isSignatureValue,
      materialIssueValidationMessages.receivedSignatureFormat
    ),
});

/** Alias matching existing app imports (`materialIssueFormSchema`). */
export const materialIssueFormSchema = MaterialIssueFormSchema;

export type MaterialIssueFormValues = z.infer<typeof MaterialIssueFormSchema>;
