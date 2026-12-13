import PDFDocument from "pdfkit";
import QRCode from "qrcode";

export interface ReceiptData {
  bookingCode: string;
  qrToken: string;
  visitorName: string;
  visitorEmail: string | null;
  visitorPhone: string | null;
  visitDate: string;
  timeSlot: string;
  paymentMethod: string;
  iciciTxnRef: string | null;
  totalAmountInr: number;
  items: Array<{
    label: string;
    quantity: number;
    unitPriceInr: number;
    lineTotalInr: number;
  }>;
}

export async function generateTicketPdfBuffer(data: ReceiptData): Promise<Buffer> {
  const qrDataUrl = await QRCode.toDataURL(data.qrToken, { width: 180, margin: 1 });
  const qrImageBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header
    doc.fontSize(18).fillColor("#0B132B").text("INDIAN NAVAL MARITIME MUSEUM", { align: "left" });
    doc.fontSize(10).fillColor("#3A506B").text("K.J. Herschel Road, Veli, Fort Kochi, Kerala 682001");
    doc.moveDown(0.5);
    doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor("#3A506B").stroke();
    doc.moveDown(1);

    // Title + QR
    const topY = doc.y;
    doc.fontSize(14).fillColor("#0B132B").text("Official Entry Pass & Payment Receipt");
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#1C2541");
    doc.text(`Booking Code: ${data.bookingCode}`);
    doc.text(`Visitor Name: ${data.visitorName}`);
    if (data.visitorEmail) doc.text(`Email: ${data.visitorEmail}`);
    if (data.visitorPhone) doc.text(`Phone: ${data.visitorPhone}`);
    doc.text(`Visit Date: ${data.visitDate} (IST)`);
    doc.text(`Time Slot: ${data.timeSlot}`);
    doc.text(`Payment Method: ${data.paymentMethod}`);
    if (data.iciciTxnRef) doc.text(`Transaction Ref: ${data.iciciTxnRef}`);

    doc.image(qrImageBuffer, 410, topY, { width: 120, height: 120 });

    doc.y = Math.max(doc.y, topY + 135);
    doc.moveDown(1);

    // Itemized Table
    doc.fontSize(11).fillColor("#0B132B").text("Ticket Breakdown");
    doc.moveDown(0.4);
    for (const item of data.items) {
      doc
        .fontSize(10)
        .fillColor("#1C2541")
        .text(
          `${item.label}  ×  ${item.quantity}  (@ INR ${item.unitPriceInr})  =  INR ${item.lineTotalInr}`
        );
    }

    doc.moveDown(0.8);
    doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor("#3A506B").stroke();
    doc.moveDown(0.5);
    doc.fontSize(13).fillColor("#0B132B").text(`Total Paid: INR ${data.totalAmountInr}`, { align: "right" });

    doc.moveDown(1.5);
    doc
      .fontSize(9)
      .fillColor("#3A506B")
      .text(
        "Present this QR pass at the Fort Kochi museum entry gate. Valid for single-use entry on the specified visit date only."
      );

    doc.end();
  });
}
