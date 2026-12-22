import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { auditLogger } from './middleware/audit.middleware';
import { errorHandler } from './middleware/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import dashboardRoutes from './modules/dashboard/dashboard.routes';
import studentsRoutes from './modules/students/students.routes';
import facultyRoutes from './modules/faculty/faculty.routes';
import academicsRoutes from './modules/academics/academics.routes';
import feesRoutes from './modules/fees/fees.routes';
import attendanceRoutes from './modules/attendance/attendance.routes';
import examsRoutes from './modules/exams/exams.routes';
import communicationsRoutes from './modules/communications/communications.routes';
import reportsRoutes from './modules/reports/reports.routes';
import usersRoutes from './modules/users/users.routes';
import auditRoutes from './modules/audit/audit.routes';
import omrRoutes from './modules/omr/omr.routes';

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'edupulse-cms-server', timestamp: new Date().toISOString() });
});

app.use(auditLogger);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/students', studentsRoutes);
app.use('/api/v1/faculty', facultyRoutes);
app.use('/api/v1/academics', academicsRoutes);
app.use('/api/v1/fees', feesRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/exams', examsRoutes);
app.use('/api/v1/communications', communicationsRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/omr', omrRoutes);

const clientDistCandidates = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
];
const clientDistPath = clientDistCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));

if (clientDistPath) {
  app.use('/client/dist', express.static(clientDistPath));
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

app.use(errorHandler);

export default app;
