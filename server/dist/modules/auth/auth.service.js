"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginUser = loginUser;
exports.refreshAccessToken = refreshAccessToken;
exports.logoutUser = logoutUser;
exports.getCurrentUser = getCurrentUser;
exports.changePassword = changePassword;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("../../config/prisma");
const env_1 = require("../../config/env");
const error_middleware_1 = require("../../middleware/error.middleware");
function signAccessToken(user) {
    return jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role, fullName: user.fullName }, env_1.env.JWT_ACCESS_SECRET, { expiresIn: env_1.env.JWT_ACCESS_EXPIRES_IN });
}
async function createRefreshToken(userId) {
    const token = crypto_1.default.randomBytes(48).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await prisma_1.prisma.refreshToken.create({
        data: { token, userId, expiresAt },
    });
    return token;
}
async function loginUser(email, password) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        include: {
            studentProfile: { select: { id: true, rollNumber: true, departmentId: true, programId: true, currentSemester: true } },
            facultyProfile: { select: { id: true, employeeId: true, departmentId: true, designation: true } },
        },
    });
    if (!user || !user.isActive) {
        throw new error_middleware_1.AppError(401, 'Invalid email or password');
    }
    const valid = await bcrypt_1.default.compare(password, user.passwordHash);
    if (!valid) {
        throw new error_middleware_1.AppError(401, 'Invalid email or password');
    }
    await prisma_1.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    });
    const accessToken = signAccessToken(user);
    const refreshToken = await createRefreshToken(user.id);
    return {
        accessToken,
        refreshToken,
        user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            phone: user.phone,
            role: user.role,
            studentProfile: user.studentProfile,
            facultyProfile: user.facultyProfile,
        },
    };
}
async function refreshAccessToken(token) {
    const stored = await prisma_1.prisma.refreshToken.findUnique({
        where: { token },
        include: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || !stored.user.isActive) {
        throw new error_middleware_1.AppError(401, 'Invalid or expired refresh token');
    }
    const accessToken = signAccessToken(stored.user);
    return { accessToken };
}
async function logoutUser(token) {
    if (!token)
        return;
    await prisma_1.prisma.refreshToken.updateMany({
        where: { token, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}
async function getCurrentUser(userId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            role: true,
            isActive: true,
            lastLoginAt: true,
            studentProfile: {
                include: { department: true, program: true, academicYear: true },
            },
            facultyProfile: {
                include: { department: true },
            },
        },
    });
    if (!user)
        throw new error_middleware_1.AppError(404, 'User not found');
    return user;
}
async function changePassword(userId, currentPassword, newPassword) {
    const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
    if (!user)
        throw new error_middleware_1.AppError(404, 'User not found');
    const valid = await bcrypt_1.default.compare(currentPassword, user.passwordHash);
    if (!valid) {
        throw new error_middleware_1.AppError(400, 'Current password is incorrect');
    }
    const passwordHash = await bcrypt_1.default.hash(newPassword, 10);
    await prisma_1.prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
    });
    return { updated: true };
}
//# sourceMappingURL=auth.service.js.map