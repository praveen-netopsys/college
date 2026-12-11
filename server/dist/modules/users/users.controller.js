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
exports.list = list;
exports.create = create;
exports.updateStatus = updateStatus;
exports.updateRole = updateRole;
exports.update = update;
exports.remove = remove;
const usersService = __importStar(require("./users.service"));
async function list(req, res, next) {
    try {
        const data = await usersService.listUsers(req.query);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function create(req, res, next) {
    try {
        const data = await usersService.createUser(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateStatus(req, res, next) {
    try {
        const data = await usersService.toggleUserStatus(String(req.params.id), Boolean(req.body.isActive));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function updateRole(req, res, next) {
    try {
        const data = await usersService.updateUserRole(String(req.params.id), req.body.role);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function update(req, res, next) {
    try {
        const data = await usersService.updateUser(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function remove(req, res, next) {
    try {
        const data = await usersService.deleteUser(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=users.controller.js.map