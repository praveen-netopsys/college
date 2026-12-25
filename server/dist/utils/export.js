"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateExcelBuffer = generateExcelBuffer;
const exceljs_1 = __importDefault(require("exceljs"));
async function generateExcelBuffer(sheetName, columns, rows) {
    const workbook = new exceljs_1.default.Workbook();
    workbook.creator = 'Vizag Sainik Academy';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet(sheetName);
    sheet.columns = columns.map((c) => ({
        header: c.header,
        key: c.key,
        width: c.width ?? 22,
    }));
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0F172A' },
    };
    for (const row of rows) {
        sheet.addRow(row);
    }
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
}
//# sourceMappingURL=export.js.map