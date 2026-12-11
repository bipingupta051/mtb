import type { jsPDF } from "jspdf";
import type { InvoiceRecord } from "./api";

const margin = 18;

function formatAmount(amount: number): string {
  return `INR ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function drawItemsHeader(document: jsPDF, y: number): void {
  document.setFillColor(244, 247, 241);
  document.roundedRect(margin, y, 174, 11, 2, 2, "F");
  document.setFont("helvetica", "bold");
  document.setFontSize(8);
  document.setTextColor(93, 108, 97);
  document.text("ITEM", 22, y + 7);
  document.text("QTY", 122, y + 7, { align: "center" });
  document.text("PRICE", 157, y + 7, { align: "right" });
  document.text("TOTAL", 190, y + 7, { align: "right" });
}

function drawStorefront(document: jsPDF, x: number, y: number): void {
  document.setFillColor(255, 255, 255);
  document.roundedRect(x, y, 26, 26, 4, 4, "F");
  document.setFillColor(215, 242, 122);
  document.roundedRect(x + 4, y + 5, 18, 7, 2, 2, "F");
  document.setFillColor(21, 58, 50);
  document.rect(x + 5, y + 13, 16, 8, "F");
  document.setFillColor(255, 255, 255);
  document.rect(x + 7, y + 14, 12, 6, "F");
  document.setFillColor(215, 242, 122);
  document.rect(x + 9, y + 16, 3, 4, "F");
  document.rect(x + 14, y + 16, 3, 4, "F");
}

export async function downloadInvoicePdf(
  invoice: InvoiceRecord,
  shopName: string,
  shopLogoDataUrl: string | null = null,
): Promise<void> {
  const { jsPDF: JsPDF } = await import("jspdf");
  const document = new JsPDF({ format: "a4", unit: "mm" });
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();

  document.setProperties({
    title: `Invoice ${invoice.id}`,
    subject: `Invoice for ${invoice.customer}`,
    author: shopName,
  });

  document.setFillColor(21, 58, 50);
  document.rect(0, 0, pageWidth, 50, "F");
  if (shopLogoDataUrl) {
    document.setFillColor(255, 255, 255);
    document.roundedRect(margin, 12, 26, 26, 4, 4, "F");
    document.addImage(shopLogoDataUrl, "JPEG", margin + 1, 13, 24, 24);
  } else {
    drawStorefront(document, margin, 12);
  }
  document.setFont("helvetica", "bold");
  document.setFontSize(22);
  document.setTextColor(255, 255, 255);
  document.text("myapp.", margin + 34, 20);
  document.setFontSize(10);
  document.setTextColor(215, 242, 122);
  document.text("INVOICE", pageWidth - margin, 18, { align: "right" });
  document.setFontSize(8);
  document.setTextColor(255, 255, 255);
  document.text(invoice.id, pageWidth - margin, 27, { align: "right" });
  document.setFont("helvetica", "normal");
  document.setFontSize(10);
  document.text(document.splitTextToSize(shopName, 90), margin + 34, 36);

  document.setFont("helvetica", "bold");
  document.setFontSize(8);
  document.setTextColor(135, 148, 138);
  document.text("BILLED TO", margin, 66);
  document.setFontSize(12);
  document.setTextColor(40, 58, 49);
  document.text(document.splitTextToSize(invoice.customer, 82), margin, 74);

  document.setFont("helvetica", "normal");
  document.setFontSize(8);
  document.setTextColor(135, 148, 138);
  document.text("DATE", 125, 64);
  document.text("PAYMENT METHOD", 165, 64);
  document.setFont("helvetica", "bold");
  document.setTextColor(52, 68, 58);
  document.text(invoice.date, 125, 71);
  document.text(invoice.method, 165, 71);

  drawItemsHeader(document, 96);
  let cursorY = 113;
  const items = invoice.items.length > 0
    ? invoice.items
    : [{ name: "Item details unavailable for this older invoice", quantity: 1, unitPrice: invoice.amount, lineTotal: invoice.amount }];
  for (const item of items) {
    const nameLines = document.splitTextToSize(item.name, 82);
    const rowHeight = Math.max(12, nameLines.length * 5 + 5);
    if (cursorY + rowHeight > pageHeight - 48) {
      document.addPage();
      drawItemsHeader(document, 20);
      cursorY = 37;
    }

    document.setFont("helvetica", "normal");
    document.setFontSize(9);
    document.setTextColor(52, 68, 58);
    document.text(nameLines, 22, cursorY + 4);
    document.text(String(item.quantity), 122, cursorY + 4, { align: "center" });
    document.text(formatAmount(item.unitPrice), 157, cursorY + 4, { align: "right" });
    document.setFont("helvetica", "bold");
    document.text(formatAmount(item.lineTotal), 190, cursorY + 4, { align: "right" });
    cursorY += rowHeight;
    document.setDrawColor(235, 239, 233);
    document.line(margin, cursorY, pageWidth - margin, cursorY);
  }

  if (cursorY + 34 > pageHeight - 16) {
    document.addPage();
    cursorY = 24;
  }
  const totalY = cursorY + 14;
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.setTextColor(110, 124, 114);
  document.text("Subtotal", 142, totalY, { align: "right" });
  document.text(formatAmount(invoice.amount), 190, totalY, { align: "right" });
  document.setDrawColor(220, 228, 218);
  document.line(118, totalY + 4, 192, totalY + 4);
  document.setFont("helvetica", "bold");
  document.setFontSize(12);
  document.setTextColor(33, 58, 46);
  document.text("TOTAL", 142, totalY + 14, { align: "right" });
  document.text(formatAmount(invoice.amount), 190, totalY + 14, { align: "right" });

  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setFont("helvetica", "normal");
    document.setFontSize(8);
    document.setTextColor(145, 156, 147);
    document.text("Thank you for your business.", margin, pageHeight - 11);
    document.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 11, { align: "right" });
  }

  document.save(`invoice-${invoice.id.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`);
}
