"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = authorize;
const client_1 = require("@prisma/client");
function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({ success: false, message: 'Authentication required' });
            return;
        }
        if (req.user.role === client_1.Role.SUPER_ADMIN || allowedRoles.includes(req.user.role)) {
            next();
            return;
        }
        res.status(403).json({
            success: false,
            message: `Access denied. Required role: ${allowedRoles.join(', ')}`,
        });
    };
}
//# sourceMappingURL=rbac.middleware.js.map