import {
  PrismaClient,
  Role,
  StudentStatus,
  FacultyStatus,
  FeeStatus,
  PaymentMode,
  TransactionStatus,
  AttendanceStatus,
  ExamType,
  ExamStatus,
  AnnouncementCategory,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function computeGrade(marks: number, maxMarks: number, isAbsent: boolean): string {
  if (isAbsent) return 'AB';
  const pct = (marks / maxMarks) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 40) return 'D';
  return 'F';
}

async function main() {
  console.log('🌱 Seeding EduPulse College Management System database...');

  // Clean existing data in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.examMark.deleteMany();
  await prisma.examSchedule.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.attendanceSession.deleteMany();
  await prisma.feeTransaction.deleteMany();
  await prisma.studentFeeLedger.deleteMany();
  await prisma.feeStructure.deleteMany();
  await prisma.courseSchedule.deleteMany();
  await prisma.course.deleteMany();
  await prisma.student.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.program.deleteMany();
  await prisma.department.deleteMany();
  await prisma.academicYear.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // 1. Academic Years
  const ayPrev = await prisma.academicYear.create({
    data: {
      name: '2024-2025',
      startDate: new Date('2024-07-01'),
      endDate: new Date('2025-05-31'),
      isCurrent: false,
    },
  });

  const ayCurrent = await prisma.academicYear.create({
    data: {
      name: '2025-2026',
      startDate: new Date('2025-07-01'),
      endDate: new Date('2026-05-31'),
      isCurrent: true,
    },
  });

  // 2. Departments
  const deptCSE = await prisma.department.create({
    data: { code: 'CSE', name: 'Computer Science & Engineering', hodName: 'Dr. Vikramaditya Rao' },
  });
  const deptECE = await prisma.department.create({
    data: { code: 'ECE', name: 'Electronics & Communication Engineering', hodName: 'Dr. Ananya Sharma' },
  });
  const deptMECH = await prisma.department.create({
    data: { code: 'MECH', name: 'Mechanical Engineering', hodName: 'Dr. Rajesh Kumar' },
  });
  const deptMBA = await prisma.department.create({
    data: { code: 'MBA', name: 'School of Management', hodName: 'Dr. Meera Nair' },
  });

  // 3. Programs
  const progCSE = await prisma.program.create({
    data: {
      code: 'BTECH-CSE',
      name: 'B.Tech Computer Science & Engineering',
      degreeType: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      departmentId: deptCSE.id,
    },
  });
  const progECE = await prisma.program.create({
    data: {
      code: 'BTECH-ECE',
      name: 'B.Tech Electronics & Communication',
      degreeType: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      departmentId: deptECE.id,
    },
  });
  const progMECH = await prisma.program.create({
    data: {
      code: 'BTECH-MECH',
      name: 'B.Tech Mechanical Engineering',
      degreeType: 'UG',
      durationYears: 4,
      totalSemesters: 8,
      departmentId: deptMECH.id,
    },
  });
  const progMBA = await prisma.program.create({
    data: {
      code: 'MBA-GEN',
      name: 'Master of Business Administration',
      degreeType: 'PG',
      durationYears: 2,
      totalSemesters: 4,
      departmentId: deptMBA.id,
    },
  });

  // 4. Users (Admin, Finance, Faculty, Students)
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const financeHash = await bcrypt.hash('Finance@123', 10);
  const facultyHash = await bcrypt.hash('Faculty@123', 10);
  const studentHash = await bcrypt.hash('Student@123', 10);

  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@edupulse.edu',
      passwordHash: adminHash,
      fullName: 'Dr. Siddharth Menon',
      phone: '+91 98765 43210',
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
  });

  const financeUser = await prisma.user.create({
    data: {
      email: 'finance@edupulse.edu',
      passwordHash: financeHash,
      fullName: 'Kavita Deshmukh',
      phone: '+91 98765 43211',
      role: Role.FINANCE_OFFICER,
      isActive: true,
    },
  });

  // Faculty Users + Profiles
  const facultySpecs = [
    {
      email: 'faculty@edupulse.edu',
      fullName: 'Dr. Vikramaditya Rao',
      phone: '+91 98765 11101',
      employeeId: 'FAC-2019-001',
      departmentId: deptCSE.id,
      designation: 'Professor & HOD',
      qualification: 'Ph.D. Computer Science (IIT Madras)',
      specialization: 'Distributed Systems & Cloud Computing',
      salary: 145000,
    },
    {
      email: 'ananya.sharma@edupulse.edu',
      fullName: 'Dr. Ananya Sharma',
      phone: '+91 98765 11102',
      employeeId: 'FAC-2020-014',
      departmentId: deptECE.id,
      designation: 'Associate Professor',
      qualification: 'Ph.D. VLSI Design',
      specialization: 'Embedded Systems & IoT',
      salary: 122000,
    },
    {
      email: 'rajesh.kumar@edupulse.edu',
      fullName: 'Prof. Rajesh Kumar',
      phone: '+91 98765 11103',
      employeeId: 'FAC-2021-027',
      departmentId: deptMECH.id,
      designation: 'Assistant Professor',
      qualification: 'M.Tech Thermal Engineering',
      specialization: 'CAD/CAM & Robotics',
      salary: 94000,
    },
    {
      email: 'meera.nair@edupulse.edu',
      fullName: 'Dr. Meera Nair',
      phone: '+91 98765 11104',
      employeeId: 'FAC-2018-009',
      departmentId: deptMBA.id,
      designation: 'Professor',
      qualification: 'Ph.D. Financial Management',
      specialization: 'Corporate Finance & FinTech',
      salary: 138000,
    },
  ];

  const facultyProfiles = [];
  for (const f of facultySpecs) {
    const user = await prisma.user.create({
      data: {
        email: f.email,
        passwordHash: facultyHash,
        fullName: f.fullName,
        phone: f.phone,
        role: Role.FACULTY,
        isActive: true,
      },
    });
    const prof = await prisma.faculty.create({
      data: {
        userId: user.id,
        employeeId: f.employeeId,
        departmentId: f.departmentId,
        designation: f.designation,
        qualification: f.qualification,
        specialization: f.specialization,
        salary: f.salary,
        status: FacultyStatus.ACTIVE,
      },
    });
    facultyProfiles.push(prof);
  }

  // 5. Courses & Schedules
  const courseData = [
    {
      code: 'CS301',
      title: 'Database Management Systems',
      credits: 4,
      semesterNumber: 5,
      programId: progCSE.id,
      departmentId: deptCSE.id,
      facultyId: facultyProfiles[0].id,
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:00',
      room: 'CS-101',
    },
    {
      code: 'CS302',
      title: 'Operating Systems & Kernel Design',
      credits: 4,
      semesterNumber: 5,
      programId: progCSE.id,
      departmentId: deptCSE.id,
      facultyId: facultyProfiles[0].id,
      dayOfWeek: 2,
      startTime: '10:15',
      endTime: '11:15',
      room: 'CS-102',
    },
    {
      code: 'CS303',
      title: 'Computer Networks & Security',
      credits: 3,
      semesterNumber: 5,
      programId: progCSE.id,
      departmentId: deptCSE.id,
      facultyId: facultyProfiles[0].id,
      dayOfWeek: 4,
      startTime: '11:30',
      endTime: '12:30',
      room: 'CS-204',
    },
    {
      code: 'EC301',
      title: 'Digital Signal Processing',
      credits: 4,
      semesterNumber: 5,
      programId: progECE.id,
      departmentId: deptECE.id,
      facultyId: facultyProfiles[1].id,
      dayOfWeek: 1,
      startTime: '10:15',
      endTime: '11:15',
      room: 'EC-301',
    },
    {
      code: 'ME301',
      title: 'Thermodynamics & Heat Transfer',
      credits: 4,
      semesterNumber: 5,
      programId: progMECH.id,
      departmentId: deptMECH.id,
      facultyId: facultyProfiles[2].id,
      dayOfWeek: 3,
      startTime: '09:00',
      endTime: '10:00',
      room: 'ME-105',
    },
    {
      code: 'MB201',
      title: 'Corporate Financial Reporting',
      credits: 3,
      semesterNumber: 3,
      programId: progMBA.id,
      departmentId: deptMBA.id,
      facultyId: facultyProfiles[3].id,
      dayOfWeek: 2,
      startTime: '14:00',
      endTime: '15:30',
      room: 'MB-201',
    },
  ];

  const courses = [];
  for (const c of courseData) {
    const course = await prisma.course.create({
      data: {
        code: c.code,
        title: c.title,
        credits: c.credits,
        semesterNumber: c.semesterNumber,
        programId: c.programId,
        departmentId: c.departmentId,
        facultyId: c.facultyId,
      },
    });
    await prisma.courseSchedule.create({
      data: {
        courseId: course.id,
        academicYearId: ayCurrent.id,
        dayOfWeek: c.dayOfWeek,
        startTime: c.startTime,
        endTime: c.endTime,
        room: c.room,
      },
    });
    courses.push(course);
  }

  // 6. Students
  const studentSpecs = [
    {
      email: 'student@edupulse.edu',
      fullName: 'Aarav Patel',
      phone: '+91 98111 22001',
      rollNumber: '23CSE001',
      admissionNumber: 'ADM-2023-001',
      programId: progCSE.id,
      departmentId: deptCSE.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Male',
      guardianName: 'Ramesh Patel',
      guardianPhone: '+91 98111 99001',
    },
    {
      email: 'diya.verma@edupulse.edu',
      fullName: 'Diya Verma',
      phone: '+91 98111 22002',
      rollNumber: '23CSE002',
      admissionNumber: 'ADM-2023-002',
      programId: progCSE.id,
      departmentId: deptCSE.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Female',
      guardianName: 'Suresh Verma',
      guardianPhone: '+91 98111 99002',
    },
    {
      email: 'rohan.iyer@edupulse.edu',
      fullName: 'Rohan Iyer',
      phone: '+91 98111 22003',
      rollNumber: '23CSE003',
      admissionNumber: 'ADM-2023-003',
      programId: progCSE.id,
      departmentId: deptCSE.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Male',
      guardianName: 'Subramanian Iyer',
      guardianPhone: '+91 98111 99003',
    },
    {
      email: 'sneha.reddy@edupulse.edu',
      fullName: 'Sneha Reddy',
      phone: '+91 98111 22004',
      rollNumber: '23CSE004',
      admissionNumber: 'ADM-2023-004',
      programId: progCSE.id,
      departmentId: deptCSE.id,
      currentSemester: 5,
      section: 'B',
      batch: '2023-2027',
      gender: 'Female',
      guardianName: 'Prakash Reddy',
      guardianPhone: '+91 98111 99004',
    },
    {
      email: 'kabir.singh@edupulse.edu',
      fullName: 'Kabir Singh',
      phone: '+91 98111 22005',
      rollNumber: '23CSE005',
      admissionNumber: 'ADM-2023-005',
      programId: progCSE.id,
      departmentId: deptCSE.id,
      currentSemester: 5,
      section: 'B',
      batch: '2023-2027',
      gender: 'Male',
      guardianName: 'Harpreet Singh',
      guardianPhone: '+91 98111 99005',
    },
    {
      email: 'ishita.bose@edupulse.edu',
      fullName: 'Ishita Bose',
      phone: '+91 98111 22006',
      rollNumber: '23ECE001',
      admissionNumber: 'ADM-2023-006',
      programId: progECE.id,
      departmentId: deptECE.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Female',
      guardianName: 'Anirban Bose',
      guardianPhone: '+91 98111 99006',
    },
    {
      email: 'arjun.menon@edupulse.edu',
      fullName: 'Arjun Menon',
      phone: '+91 98111 22007',
      rollNumber: '23ECE002',
      admissionNumber: 'ADM-2023-007',
      programId: progECE.id,
      departmentId: deptECE.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Male',
      guardianName: 'Gopal Menon',
      guardianPhone: '+91 98111 99007',
    },
    {
      email: 'tanvi.joshi@edupulse.edu',
      fullName: 'Tanvi Joshi',
      phone: '+91 98111 22008',
      rollNumber: '23MECH001',
      admissionNumber: 'ADM-2023-008',
      programId: progMECH.id,
      departmentId: deptMECH.id,
      currentSemester: 5,
      section: 'A',
      batch: '2023-2027',
      gender: 'Female',
      guardianName: 'Milind Joshi',
      guardianPhone: '+91 98111 99008',
    },
    {
      email: 'vivaan.kapoor@edupulse.edu',
      fullName: 'Vivaan Kapoor',
      phone: '+91 98111 22009',
      rollNumber: '24MBA001',
      admissionNumber: 'ADM-2024-009',
      programId: progMBA.id,
      departmentId: deptMBA.id,
      currentSemester: 3,
      section: 'A',
      batch: '2024-2026',
      gender: 'Male',
      guardianName: 'Sanjay Kapoor',
      guardianPhone: '+91 98111 99009',
    },
    {
      email: 'naina.gupta@edupulse.edu',
      fullName: 'Naina Gupta',
      phone: '+91 98111 22010',
      rollNumber: '24MBA002',
      admissionNumber: 'ADM-2024-010',
      programId: progMBA.id,
      departmentId: deptMBA.id,
      currentSemester: 3,
      section: 'A',
      batch: '2024-2026',
      gender: 'Female',
      guardianName: 'Alok Gupta',
      guardianPhone: '+91 98111 99010',
    },
  ];

  const students = [];
  for (const s of studentSpecs) {
    const user = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: studentHash,
        fullName: s.fullName,
        phone: s.phone,
        role: Role.STUDENT,
        isActive: true,
      },
    });
    const student = await prisma.student.create({
      data: {
        userId: user.id,
        rollNumber: s.rollNumber,
        admissionNumber: s.admissionNumber,
        programId: s.programId,
        departmentId: s.departmentId,
        academicYearId: ayCurrent.id,
        currentSemester: s.currentSemester,
        section: s.section,
        batch: s.batch,
        gender: s.gender,
        guardianName: s.guardianName,
        guardianPhone: s.guardianPhone,
        address: 'Bengaluru, Karnataka',
        status: StudentStatus.ACTIVE,
      },
    });
    students.push(student);
  }

  // 7. Fee Structures
  const fsCSE = await prisma.feeStructure.create({
    data: {
      name: 'B.Tech CSE Semester 5 Tuition & Lab',
      programId: progCSE.id,
      academicYearId: ayCurrent.id,
      semesterNumber: 5,
      tuitionFee: 85000,
      labFee: 12000,
      libraryFee: 3000,
      examFee: 5000,
      otherFee: 5000,
      totalAmount: 110000,
      dueDate: new Date('2025-08-31'),
    },
  });

  const fsECE = await prisma.feeStructure.create({
    data: {
      name: 'B.Tech ECE Semester 5 Tuition & Lab',
      programId: progECE.id,
      academicYearId: ayCurrent.id,
      semesterNumber: 5,
      tuitionFee: 80000,
      labFee: 15000,
      libraryFee: 3000,
      examFee: 5000,
      otherFee: 2000,
      totalAmount: 105000,
      dueDate: new Date('2025-08-31'),
    },
  });

  const fsMECH = await prisma.feeStructure.create({
    data: {
      name: 'B.Tech MECH Semester 5 Tuition & Workshop',
      programId: progMECH.id,
      academicYearId: ayCurrent.id,
      semesterNumber: 5,
      tuitionFee: 78000,
      labFee: 14000,
      libraryFee: 3000,
      examFee: 5000,
      otherFee: 0,
      totalAmount: 100000,
      dueDate: new Date('2025-08-31'),
    },
  });

  const fsMBA = await prisma.feeStructure.create({
    data: {
      name: 'MBA Semester 3 Tuition & Case Material',
      programId: progMBA.id,
      academicYearId: ayCurrent.id,
      semesterNumber: 3,
      tuitionFee: 120000,
      labFee: 5000,
      libraryFee: 5000,
      examFee: 6000,
      otherFee: 4000,
      totalAmount: 140000,
      dueDate: new Date('2025-08-31'),
    },
  });

  const fsByProgram: Record<string, typeof fsCSE> = {
    [progCSE.id]: fsCSE,
    [progECE.id]: fsECE,
    [progMECH.id]: fsMECH,
    [progMBA.id]: fsMBA,
  };

  // 8. Student Fee Ledgers & Transactions across different months and modes
  const paymentPlans = [
    { paid: 110000, mode: PaymentMode.UPI, monthOffset: -4 },
    { paid: 110000, mode: PaymentMode.NET_BANKING, monthOffset: -3 },
    { paid: 65000, mode: PaymentMode.CARD, monthOffset: -2 },
    { paid: 50000, mode: PaymentMode.UPI, monthOffset: -1 },
    { paid: 0, mode: PaymentMode.CASH, monthOffset: 0 },
    { paid: 105000, mode: PaymentMode.NET_BANKING, monthOffset: -3 },
    { paid: 55000, mode: PaymentMode.CHEQUE, monthOffset: -1 },
    { paid: 100000, mode: PaymentMode.UPI, monthOffset: -2 },
    { paid: 140000, mode: PaymentMode.CARD, monthOffset: -4 },
    { paid: 70000, mode: PaymentMode.CASH, monthOffset: 0 },
  ];

  let receiptCounter = 1001;
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    const fs = fsByProgram[student.programId];
    const totalDue = Number(fs.totalAmount);
    const plan = paymentPlans[i];
    const totalPaid = plan.paid;
    const balance = totalDue - totalPaid;

    let status: FeeStatus = FeeStatus.PENDING;
    if (balance <= 0) status = FeeStatus.PAID;
    else if (totalPaid > 0) status = FeeStatus.PARTIAL;
    else status = FeeStatus.OVERDUE;

    const ledger = await prisma.studentFeeLedger.create({
      data: {
        studentId: student.id,
        feeStructureId: fs.id,
        totalDue,
        discount: 0,
        totalPaid,
        balance,
        status,
      },
    });

    if (totalPaid > 0) {
      const paidDate = new Date();
      paidDate.setMonth(paidDate.getMonth() + plan.monthOffset);

      await prisma.feeTransaction.create({
        data: {
          receiptNumber: `RCPT-2025-${receiptCounter++}`,
          ledgerId: ledger.id,
          studentId: student.id,
          amount: totalPaid,
          paymentMode: plan.mode,
          referenceNo: `TXN${Math.floor(10000000 + Math.random() * 90000000)}`,
          remarks: 'Semester fee installment',
          collectedById: financeUser.id,
          paidAt: paidDate,
          status: TransactionStatus.SUCCESS,
        },
      });
    }
  }

  // 9. Attendance Sessions & Records for CS301
  const cseStudents = students.filter((s) => s.programId === progCSE.id);
  for (let day = 1; day <= 5; day++) {
    const sessionDate = new Date();
    sessionDate.setDate(sessionDate.getDate() - day * 2);
    sessionDate.setHours(9, 0, 0, 0);

    const session = await prisma.attendanceSession.create({
      data: {
        courseId: courses[0].id,
        facultyId: facultyProfiles[0].id,
        academicYearId: ayCurrent.id,
        date: sessionDate,
        topic: `Lecture ${6 - day}: Relational Algebra & Indexing`,
      },
    });

    for (let idx = 0; idx < cseStudents.length; idx++) {
      const st = cseStudents[idx];
      const status =
        idx === 4 && day % 2 === 0
          ? AttendanceStatus.ABSENT
          : idx === 2 && day === 1
          ? AttendanceStatus.LATE
          : AttendanceStatus.PRESENT;

      await prisma.attendanceRecord.create({
        data: {
          sessionId: session.id,
          studentId: st.id,
          status,
        },
      });
    }
  }

  // 10. Exams, Exam Schedules, and Marks
  const midTermExam = await prisma.exam.create({
    data: {
      name: 'Odd Semester Mid-Term Examination 2025',
      examType: ExamType.MID_TERM,
      academicYearId: ayCurrent.id,
      semesterNumber: 5,
      startDate: new Date('2025-10-10'),
      endDate: new Date('2025-10-18'),
      status: ExamStatus.PUBLISHED,
    },
  });

  const cs301Schedule = await prisma.examSchedule.create({
    data: {
      examId: midTermExam.id,
      courseId: courses[0].id,
      examDate: new Date('2025-10-11'),
      startTime: '09:30',
      endTime: '11:30',
      room: 'Exam Hall A',
      maxMarks: 100,
      passingMarks: 40,
    },
  });

  const cs302Schedule = await prisma.examSchedule.create({
    data: {
      examId: midTermExam.id,
      courseId: courses[1].id,
      examDate: new Date('2025-10-13'),
      startTime: '09:30',
      endTime: '11:30',
      room: 'Exam Hall A',
      maxMarks: 100,
      passingMarks: 40,
    },
  });

  const sampleMarks = [92, 84, 76, 68, 54];
  for (let i = 0; i < cseStudents.length; i++) {
    const m1 = sampleMarks[i % sampleMarks.length];
    const m2 = Math.max(35, m1 - 6);
    await prisma.examMark.create({
      data: {
        examScheduleId: cs301Schedule.id,
        studentId: cseStudents[i].id,
        marksObtained: m1,
        isAbsent: false,
        grade: computeGrade(m1, 100, false),
        enteredById: facultyProfiles[0].userId,
      },
    });
    await prisma.examMark.create({
      data: {
        examScheduleId: cs302Schedule.id,
        studentId: cseStudents[i].id,
        marksObtained: m2,
        isAbsent: false,
        grade: computeGrade(m2, 100, false),
        enteredById: facultyProfiles[0].userId,
      },
    });
  }

  // 11. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: 'Odd Semester End-Term Examination Form Submission',
        content:
          'All students are requested to clear pending semester fee dues and submit their examination registration forms before the deadline.',
        category: AnnouncementCategory.EXAM,
        isPinned: true,
        publishedById: adminUser.id,
      },
      {
        title: 'Annual Tech Symposium — TechNova 2026',
        content:
          'Department of CSE & ECE invites project abstracts for TechNova 2026. Last date for team registration is Friday.',
        category: AnnouncementCategory.EVENT,
        departmentId: deptCSE.id,
        isPinned: false,
        publishedById: facultyProfiles[0].userId,
      },
      {
        title: 'Fee Payment Portal Maintenance Window',
        content:
          'Online UPI and NetBanking reconciliation will undergo scheduled maintenance on Sunday from 02:00 AM to 04:00 AM IST.',
        category: AnnouncementCategory.FEES,
        isPinned: false,
        publishedById: financeUser.id,
      },
    ],
  });

  // 12. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      userId: adminUser.id,
      userEmail: adminUser.email,
      userRole: adminUser.role,
      action: 'SYSTEM_SEED',
      entity: 'System',
      method: 'CLI',
      path: 'prisma/seed.ts',
      statusCode: 200,
      details: { message: 'Initial demo data seeded successfully' },
    },
  });

  console.log('✅ Seed complete!');
  console.log('Demo Credentials:');
  console.log('  Admin:   admin@edupulse.edu / Admin@123');
  console.log('  Finance: finance@edupulse.edu / Finance@123');
  console.log('  Faculty: faculty@edupulse.edu / Faculty@123');
  console.log('  Student: student@edupulse.edu / Student@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
