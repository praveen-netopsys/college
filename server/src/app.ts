import express from 'express';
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

app.use(helmet());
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

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

app.use(errorHandler);

export default app;
