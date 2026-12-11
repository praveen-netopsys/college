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
exports.createSchedule = createSchedule;
exports.getMarks = getMarks;
exports.saveMarks = saveMarks;
exports.myResults = myResults;
exports.update = update;
exports.remove = remove;
exports.removeSchedule = removeSchedule;
const examsService = __importStar(require("./exams.service"));
async function list(req, res, next) {
    try {
        const data = await examsService.listExams(req.query.academicYearId);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function create(req, res, next) {
    try {
        const data = await examsService.createExam(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function createSchedule(req, res, next) {
    try {
        const data = await examsService.createExamSchedule(req.body);
        res.status(201).json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function getMarks(req, res, next) {
    try {
        const data = await examsService.getScheduleMarks(String(req.params.scheduleId));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function saveMarks(req, res, next) {
    try {
        const data = await examsService.saveMarks(String(req.params.scheduleId), req.body.entries, req.user.id);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function myResults(req, res, next) {
    try {
        const data = await examsService.getMyExamResults(req.user.id);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function update(req, res, next) {
    try {
        const data = await examsService.updateExam(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function remove(req, res, next) {
    try {
        const data = await examsService.deleteExam(String(req.params.id));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
async function removeSchedule(req, res, next) {
    try {
        const data = await examsService.deleteExamSchedule(String(req.params.scheduleId));
        res.json({ success: true, data });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=exams.controller.js.map