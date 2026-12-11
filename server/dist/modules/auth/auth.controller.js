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
exports.login = login;
exports.refresh = refresh;
exports.logout = logout;
exports.me = me;
exports.changePassword = changePassword;
const authService = __importStar(require("./auth.service"));
const env_1 = require("../../config/env");
const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env_1.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};
async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        const result = await authService.loginUser(email, password);
        res.cookie('refreshToken', result.refreshToken, COOKIE_OPTIONS);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
}
async function refresh(req, res, next) {
    try {
        const token = req.body?.refreshToken || req.cookies?.refreshToken;
        if (!token) {
            res.status(401).json({ success: false, message: 'Refresh token missing' });
            return;
        }
        const result = await authService.refreshAccessToken(token);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
}
async function logout(req, res, next) {
    try {
        const token = req.body?.refreshToken || req.cookies?.refreshToken;
        await authService.logoutUser(token);
        res.clearCookie('refreshToken');
        res.json({ success: true, message: 'Logged out successfully' });
    }
    catch (err) {
        next(err);
    }
}
async function me(req, res, next) {
    try {
        const user = await authService.getCurrentUser(req.user.id);
        res.json({ success: true, data: user });
    }
    catch (err) {
        next(err);
    }
}
async function changePassword(req, res, next) {
    try {
        const { currentPassword, newPassword } = req.body;
        const data = await authService.changePassword(req.user.id, currentPassword, newPassword);
        res.json({ success: true, data, message: 'Password updated successfully' });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=auth.controller.js.map