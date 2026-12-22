"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const env_1 = require("./config/env");
const audit_middleware_1 = require("./middleware/audit.middleware");
const error_middleware_1 = require("./middleware/error.middleware");
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const dashboard_routes_1 = __importDefault(require("./modules/dashboard/dashboard.routes"));
const students_routes_1 = __importDefault(require("./modules/students/students.routes"));
const faculty_routes_1 = __importDefault(require("./modules/faculty/faculty.routes"));
const academics_routes_1 = __importDefault(require("./modules/academics/academics.routes"));
const fees_routes_1 = __importDefault(require("./modules/fees/fees.routes"));
const attendance_routes_1 = __importDefault(require("./modules/attendance/attendance.routes"));
const exams_routes_1 = __importDefault(require("./modules/exams/exams.routes"));
const communications_routes_1 = __importDefault(require("./modules/communications/communications.routes"));
const reports_routes_1 = __importDefault(require("./modules/reports/reports.routes"));
const users_routes_1 = __importDefault(require("./modules/users/users.routes"));
const audit_routes_1 = __importDefault(require("./modules/audit/audit.routes"));
const omr_routes_1 = __importDefault(require("./modules/omr/omr.routes"));
const app = (0, express_1.default)();
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false,
}));
app.use((0, cors_1.default)({
    origin: env_1.env.CORS_ORIGIN,
    credentials: true,
}));
app.use(express_1.default.json({ limit: '2mb' }));
app.use((0, cookie_parser_1.default)());
app.use((0, morgan_1.default)('dev'));
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'edupulse-cms-server', timestamp: new Date().toISOString() });
});
app.use(audit_middleware_1.auditLogger);
app.use('/api/v1/auth', auth_routes_1.default);
app.use('/api/v1/dashboard', dashboard_routes_1.default);
app.use('/api/v1/students', students_routes_1.default);
app.use('/api/v1/faculty', faculty_routes_1.default);
app.use('/api/v1/academics', academics_routes_1.default);
app.use('/api/v1/fees', fees_routes_1.default);
app.use('/api/v1/attendance', attendance_routes_1.default);
app.use('/api/v1/exams', exams_routes_1.default);
app.use('/api/v1/communications', communications_routes_1.default);
app.use('/api/v1/reports', reports_routes_1.default);
app.use('/api/v1/users', users_routes_1.default);
app.use('/api/v1/audit', audit_routes_1.default);
app.use('/api/v1/omr', omr_routes_1.default);
const clientDistCandidates = [
    path_1.default.resolve(__dirname, '../../client/dist'),
    path_1.default.resolve(process.cwd(), 'client/dist'),
];
const clientDistPath = clientDistCandidates.find((p) => fs_1.default.existsSync(path_1.default.join(p, 'index.html')));
if (clientDistPath) {
    app.use('/client/dist', express_1.default.static(clientDistPath));
    app.use(express_1.default.static(clientDistPath));
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
            next();
            return;
        }
        res.sendFile(path_1.default.join(clientDistPath, 'index.html'));
    });
}
app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'API route not found' });
});
app.use(error_middleware_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map