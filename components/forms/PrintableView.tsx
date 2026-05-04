"use client";

import { forwardRef, type ReactNode } from "react";
import type { MaterialIssueForm } from "@/types";

export type PrintableViewProps = {
  form: MaterialIssueForm;
  logoUrl?: string;
};

function PrintLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wide text-zinc-700 print:text-black">
      {children}
    </span>
  );
}

function PrintValue({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`min-h-[1.75rem] border border-zinc-500 bg-white px-2 py-1 text-sm text-black print:border-black print:text-black ${className}`}
    >
      {children === "" || children == null ? (
        <span className="text-zinc-400 print:text-zinc-500">—</span>
      ) : (
        children
      )}
    </div>
  );
}

/**
 * Read-only material issue layout for printing (mirrors the editable form structure).
 */
export const PrintableView = forwardRef<HTMLDivElement, PrintableViewProps>(
  function PrintableView({ form, logoUrl }, ref) {
    const items = form.items?.length ? form.items : [];
    const printLogoSrc = logoUrl?.trim() || "/primegate.png";

    return (
      <div
        ref={ref}
        className="printable-material-form mx-auto max-w-[210mm] bg-white text-black print:max-w-none"
      >
        <article className="border-2 border-black bg-white text-black print:border-2 print:border-black">
          <header className="flex flex-col gap-3 border-b-2 border-black p-4 sm:flex-row sm:items-stretch sm:justify-between sm:p-5 print:break-inside-avoid print:border-black">
            <div className="flex-1 space-y-0.5">
              <p className="text-[10px] font-bold tracking-[0.25em] text-zinc-700 print:text-black">
                PRIME GATE
              </p>
              <h1 className="text-lg font-bold leading-tight tracking-tight sm:text-xl print:text-black">
                MATERIAL ISSUE FORM
              </h1>
              <p className="text-[9px] font-medium uppercase tracking-wide text-zinc-600 print:text-zinc-700">
                Internal use — store copy with project records
              </p>
              <p className="pt-1 font-mono text-[10px] text-zinc-600 print:text-zinc-800">
                Form ID: {form.id}
                {form.createdAt ? (
                  <>
                    {" "}
                    · Created:{" "}
                    {new Date(form.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </>
                ) : null}
                {form.status ? (
                  <>
                    {" "}
                    · Status: {form.status}
                  </>
                ) : null}
              </p>
            </div>
            <div className="flex shrink-0 justify-center sm:justify-end">
              {/* <div className="flex h-[5.5rem] w-[7.5rem] items-center justify-center border-2 border-dashed border-zinc-500 bg-zinc-50 text-center text-[9px] font-semibold uppercase leading-tight text-zinc-500 print:border-black print:text-zinc-600">
                {printLogoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                 
                ) : (
                  <span>
                    Company
                    <br />
                    logo
                  </span>
                )}
              </div> */}
               <img
                    src={printLogoSrc}
                    alt="Company logo"
                    className="max-h-full max-w-full object-contain p-1"
                  />
            </div>
          </header>

          <div className="grid grid-cols-1 border-b-2 border-black md:grid-cols-2 print:break-inside-avoid print:border-black">
            <section className="space-y-3 border-b-2 border-black p-4 md:border-b-0 md:border-r-2 md:p-5 print:border-black">
              <div>
                <PrintLabel>Project</PrintLabel>
                <PrintValue>{form.project}</PrintValue>
              </div>
              <div>
                <PrintLabel>Site ID / Work order</PrintLabel>
                <PrintValue>{form.siteId}</PrintValue>
              </div>
              <div>
                <PrintLabel>Receiver&apos;s company</PrintLabel>
                <PrintValue>{form.receiverCompany}</PrintValue>
              </div>
              <div>
                <PrintLabel>Receiver&apos;s name</PrintLabel>
                <PrintValue>{form.receiverName}</PrintValue>
              </div>
            </section>

            <section className="space-y-3 p-4 md:p-5">
              <div>
                <PrintLabel>MI FROM (location)</PrintLabel>
                <PrintValue>{form.miFrom}</PrintValue>
              </div>
              <div>
                <PrintLabel>Date</PrintLabel>
                <PrintValue>{form.date}</PrintValue>
              </div>
              <div>
                <PrintLabel>Requested by</PrintLabel>
                <PrintValue>{form.requestedBy}</PrintValue>
              </div>
              <div>
                <PrintLabel>Sent through</PrintLabel>
                <PrintValue>{form.sentThrough}</PrintValue>
              </div>
              <div>
                <PrintLabel>Contact number</PrintLabel>
                <PrintValue>{form.contactNumber}</PrintValue>
              </div>
              <div>
                <PrintLabel>Vehicle number</PrintLabel>
                <PrintValue>{form.vehicleNumber}</PrintValue>
              </div>
            </section>
          </div>

          <div className="border-b-2 border-black print:border-black">
            <table className="w-full border-collapse text-[11px] print:text-[10px]">
              <thead>
                <tr className="bg-zinc-100 text-left font-bold uppercase tracking-wide text-black print:bg-zinc-200 print:text-black">
                  <th className="w-8 border border-black px-1 py-1.5 print:border-black">
                    S/N
                  </th>
                  <th className="border border-black px-1 py-1.5 print:border-black">
                    Item code
                  </th>
                  <th className="min-w-[28%] border border-black px-1 py-1.5 print:border-black">
                    Item description
                  </th>
                  <th className="w-12 border border-black px-1 py-1.5 text-center print:border-black">
                    Qty
                  </th>
                  <th className="w-14 border border-black px-1 py-1.5 print:border-black">
                    Unit
                  </th>
                  <th className="min-w-[18%] border border-black px-1 py-1.5 print:border-black">
                    Remarks
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((row, index) => (
                  <tr
                    key={`${row.sn}-${index}`}
                    className="print:break-inside-avoid"
                  >
                    <td className="border border-black px-1 py-1 text-center font-medium tabular-nums print:border-black">
                      {row.sn ?? index + 1}
                    </td>
                    <td className="border border-black px-1 py-1 print:border-black">
                      {row.itemCode}
                    </td>
                    <td className="border border-black px-1 py-1 print:border-black">
                      {row.itemDescription}
                    </td>
                    <td className="border border-black px-1 py-1 text-center tabular-nums print:border-black">
                      {row.qty}
                    </td>
                    <td className="border border-black px-1 py-1 print:border-black">
                      {row.unit}
                    </td>
                    <td className="border border-black px-1 py-1 print:border-black">
                      {row.remarks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 print:break-inside-avoid">
            <section className="space-y-3 border-b-2 border-black p-4 md:border-b-0 md:border-r-2 md:p-5 print:border-black">
              <h2 className="border-b border-black pb-1 text-[10px] font-bold uppercase tracking-widest text-black print:border-black">
                Issued by
              </h2>
              <div>
                <PrintLabel>Name</PrintLabel>
                <PrintValue>{form.issuedBy}</PrintValue>
              </div>
              <div>
                <PrintLabel>Signature</PrintLabel>
                <div className="min-h-[4.5rem] border border-black bg-white p-1 print:border-black">
                  {form.issuedBySignature ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.issuedBySignature}
                      alt="Issued by signature"
                      className="max-h-24 w-full object-contain object-left"
                    />
                  ) : (
                    <span className="text-zinc-400 print:text-zinc-500">—</span>
                  )}
                </div>
              </div>
              <div>
                <PrintLabel>Date</PrintLabel>
                <PrintValue>{form.issuedByDate}</PrintValue>
              </div>
            </section>

            <section className="space-y-3 p-4 md:p-5">
              <h2 className="border-b border-black pb-1 text-[10px] font-bold uppercase tracking-widest text-black print:border-black">
                Received by
              </h2>
              <div>
                <PrintLabel>Name</PrintLabel>
                <PrintValue>{form.receivedBy}</PrintValue>
              </div>
              <div>
                <PrintLabel>ID #</PrintLabel>
                <PrintValue>{form.receivedById}</PrintValue>
              </div>
              <div>
                <PrintLabel>Mobile #</PrintLabel>
                <PrintValue>{form.receivedByMobile}</PrintValue>
              </div>
              <div>
                <PrintLabel>Date</PrintLabel>
                <PrintValue>{form.receivedByDate}</PrintValue>
              </div>
              <div>
                <PrintLabel>Signature</PrintLabel>
                <div className="min-h-[4.5rem] border border-black bg-white p-1 print:border-black">
                  {form.receivedBySignature ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.receivedBySignature}
                      alt="Received by signature"
                      className="max-h-24 w-full object-contain object-left"
                    />
                  ) : (
                    <span className="text-zinc-400 print:text-zinc-500">—</span>
                  )}
                </div>
              </div>
            </section>
          </div>
        </article>
      </div>
    );
  }
);
