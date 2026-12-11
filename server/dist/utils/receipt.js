"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReceiptNumber = generateReceiptNumber;
exports.generateReceiptPdfBuffer = generateReceiptPdfBuffer;
const crypto_1 = __importDefault(require("crypto"));
const pdfkit_1 = __importDefault(require("pdfkit"));
function generateReceiptNumber() {
    const year = new Date().getFullYear();
    const suffix = crypto_1.default.randomInt(100000, 999999);
    return `RCPT-${year}-${suffix}`;
}
function generateReceiptPdfBuffer(data) {
    return new Promise((resolve, reject) => {
        const doc = new pdfkit_1.default({ size: 'A4', margin: 50 });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
        // Header banner
        doc.rect(0, 0, doc.page.width, 95).fill('#0F172A');
        doc.fillColor('#FFFFFF').fontSize(20).text('EduPulse Institute of Technology', 50, 28);
        doc.fontSize(10).fillColor('#CBD5E1').text('OFFICIAL FEE PAYMENT RECEIPT', 50, 56);
        doc
            .fontSize(10)
            .fillColor('#FFFFFF')
            .text(`Receipt #: ${data.receiptNumber}`, 380, 32, { align: 'right' });
        doc
            .fontSize(9)
            .fillColor('#CBD5E1')
            .text(`Date: ${data.paidAt.toISOString().slice(0, 10)}`, 380, 50, { align: 'right' });
        doc.fillColor('#0F172A');
        let y = 125;
        const addRow = (label, value) => {
            doc.font('Helvetica-Bold').fontSize(10).text(label, 50, y, { width: 170 });
            doc.font('Helvetica').fontSize(10).text(value, 220, y, { width: 320 });
            y += 22;
        };
        addRow('Student Name:', data.studentName);
        addRow('Roll Number:', data.rollNumber);
        addRow('Program:', data.programName);
        addRow('Department:', data.departmentName);
        addRow('Fee Head:', data.feeStructureName);
        addRow('Payment Mode:', data.paymentMode);
        if (data.referenceNo)
            addRow('Reference No.:', data.referenceNo);
        if (data.collectedBy)
            addRow('Collected By:', data.collectedBy);
        if (data.remarks)
            addRow('Remarks:', data.remarks);
        y += 12;
        doc.moveTo(50, y).lineTo(545, y).strokeColor('#CBD5E1').stroke();
        y += 18;
        doc.font('Helvetica-Bold').fontSize(13).fillColor('#10B981');
        doc.text(`Amount Paid: INR ${data.amount.toLocaleString('en-IN')}`, 50, y);
        y += 24;
        doc.font('Helvetica').fontSize(10).fillColor('#475569');
        doc.text(`Remaining Ledger Balance: INR ${data.balanceRemaining.toLocaleString('en-IN')}`, 50, y);
        doc
            .fontSize(8)
            .fillColor('#94A3B8')
            .text('This is a computer-generated receipt and does not require a physical signature.', 50, 760, { align: 'center', width: 495 });
        doc.end();
    });
}
//# sourceMappingURL=receipt.js.map