"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const prisma_1 = require("./config/prisma");
async function bootstrap() {
    try {
        await prisma_1.prisma.$connect();
        console.log('✅ PostgreSQL connected via Prisma');
        app_1.default.listen(env_1.env.PORT, () => {
            console.log(`🚀 EduPulse CMS Server listening on http://localhost:${env_1.env.PORT}`);
        });
    }
    catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
}
bootstrap();
//# sourceMappingURL=server.js.map