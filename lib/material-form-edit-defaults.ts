import type { MaterialIssueFormValues } from "@/lib/validations";
import type { MaterialIssueForm } from "@/types";

/** Map a stored form into react-hook-form defaults for `MaterialIssueForm` (edit mode). */
export function materialFormToEditDefaults(
  form: MaterialIssueForm
): Partial<MaterialIssueFormValues> {
  const padded = (form.items ?? []).map((it, i) => ({
    sn: i + 1,
    itemCode: it.itemCode,
    itemDescription: it.itemDescription,
    qty: String(it.qty),
    unit: it.unit,
    remarks: it.remarks ?? "",
  }));
  while (padded.length < 5) {
    padded.push({
      sn: padded.length + 1,
      itemCode: "",
      itemDescription: "",
      qty: "",
      unit: "",
      remarks: "",
    });
  }
  return {
    project: form.project,
    siteId: form.siteId,
    receiverCompany: form.receiverCompany,
    receiverName: form.receiverName,
    miFrom: form.miFrom ?? "",
    date: form.date,
    requestedBy: form.requestedBy,
    sentThrough: form.sentThrough,
    contactNumber: form.contactNumber,
    vehicleNumber: form.vehicleNumber,
    items: padded,
    issuedBy: form.issuedBy,
    issuedBySignature: form.issuedBySignature ?? "",
    issuedByDate: form.issuedByDate ?? form.date,
    receivedBy: form.receivedBy,
    receivedById: form.receivedById ?? "",
    receivedByMobile: form.receivedByMobile ?? "",
    receivedByDate: form.receivedByDate ?? form.date,
    receivedBySignature: form.receivedBySignature ?? "",
  };
}
