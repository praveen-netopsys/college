"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const controller = __importStar(require("./fees.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const rbac_middleware_1 = require("../../middleware/rbac.middleware");
const validate_middleware_1 = require("../../middleware/validate.middleware");
const fees_schema_1 = require("./fees.schema");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authenticate);
router.get('/structures', controller.getStructures);
router.post('/structures', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), (0, validate_middleware_1.validate)(fees_schema_1.createFeeStructureSchema), controller.createStructure);
router.patch('/structures/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), controller.updateStructure);
router.delete('/structures/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), controller.deleteStructure);
router.get('/ledgers', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER, client_1.Role.STUDENT), controller.getLedgers);
router.patch('/ledgers/:id', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), controller.updateLedger);
router.get('/ledgers/export', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), controller.exportLedgers);
router.get('/transactions', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER, client_1.Role.STUDENT), controller.getTransactions);
router.post('/payments', (0, rbac_middleware_1.authorize)(client_1.Role.ADMIN, client_1.Role.FINANCE_OFFICER), (0, validate_middleware_1.validate)(fees_schema_1.collectPaymentSchema), controller.collectPayment);
router.get('/transactions/:id/receipt', controller.downloadReceipt);
exports.default = router;
//# sourceMappingURL=fees.routes.js.map