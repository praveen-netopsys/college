import { Router } from 'express';
import { Role } from '@prisma/client';
import multer from 'multer';
import { z } from 'zod';
import * as controller from './omr.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

router.use(authenticate, authorize(Role.ADMIN, Role.FACULTY));

const createKeySchema = z.object({
  name: z.string().min(3),
  examScheduleId: z.string().optional(),
  templateId: z.string().default('vizag_sainik_200_5col'),
  totalQuestions: z.coerce.number().int().positive().default(200),
  correctMarks: z.coerce.number().nonnegative().default(1),
  negativeMarks: z.coerce.number().nonnegative().default(0),
  unattemptedMarks: z.coerce.number().default(0),
  sets: z
    .array(
      z.object({
        setCode: z.string().min(1),
        answers: z.record(z.string()),
        bonusQuestions: z.array(z.number().int()).optional(),
      })
    )
    .min(1),
});

router.get('/templates', controller.getTemplates);
router.get('/scanner/devices', controller.getScannerDevices);
router.post('/scanner/scan', controller.scanHardware);
router.post('/parse-key', upload.single('file'), controller.parseKey);
router.get('/keys', controller.listKeys);
router.post('/keys', validate(createKeySchema), controller.createKey);
router.delete('/keys/:id', controller.removeKey);
router.post('/evaluate', upload.single('file'), controller.evaluate);
router.get('/evaluations', controller.listEvaluations);
router.patch('/evaluations/:id/verify', controller.verifyEvaluation);
router.delete('/evaluations/:id', controller.removeEvaluation);
router.get('/evaluations/export', controller.exportEvaluations);

export default router;
