require('dotenv').config();

const bcrypt = require('bcryptjs');
const { connectDatabase, disconnectDatabase } = require('../config/db');
const Student = require('../models/Student');
const User = require('../models/User');

const SAMPLE_STUDENTS = [
  {
    name: 'Aarav Sharma',
    rollNumber: '23CS001',
    email: 'aarav.sharma@college.edu',
    marks: [
      { subject: 'Data Structures', score: 91 },
      { subject: 'Database Systems', score: 88 },
      { subject: 'Web Engineering', score: 94 },
    ],
    enrolledAt: new Date('2025-08-12T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Diya Nair',
    rollNumber: '23CS002',
    email: 'diya.nair@college.edu',
    marks: [
      { subject: 'Data Structures', score: 96 },
      { subject: 'Database Systems', score: 92 },
      { subject: 'Operating Systems', score: 89 },
    ],
    enrolledAt: new Date('2025-08-13T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Rohan Kulkarni',
    rollNumber: '23CS003',
    email: 'rohan.kulkarni@college.edu',
    marks: [
      { subject: 'Data Structures', score: 74 },
      { subject: 'Database Systems', score: 79 },
      { subject: 'Computer Networks', score: 81 },
    ],
    enrolledAt: new Date('2025-08-14T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Meera Iyer',
    rollNumber: '23CS004',
    email: 'meera.iyer@college.edu',
    marks: [
      { subject: 'AI Assisted Engineering', score: 95 },
      { subject: 'Database Systems', score: 90 },
    ],
    enrolledAt: new Date('2025-08-15T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Kabir Verma',
    rollNumber: '23CS005',
    email: 'kabir.verma@college.edu',
    marks: [
      { subject: 'Data Structures', score: 65 },
      { subject: 'Web Engineering', score: 72 },
    ],
    enrolledAt: new Date('2025-08-16T09:00:00Z'),
    isActive: false,
  },
  {
    name: 'Ananya Rao',
    rollNumber: '23CS006',
    email: 'ananya.rao@college.edu',
    marks: [],
    enrolledAt: new Date('2025-08-17T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Vikram Patel',
    rollNumber: '23CS007',
    email: 'vikram.patel@college.edu',
    marks: [
      { subject: 'Software Testing', score: 84 },
      { subject: 'Cloud Computing', score: 87 },
    ],
    enrolledAt: new Date('2025-08-18T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Sneha Reddy',
    rollNumber: '23CS008',
    email: 'sneha.reddy@college.edu',
    marks: [
      { subject: 'Algorithms', score: 88 },
      { subject: 'Database Systems', score: 85 },
    ],
    enrolledAt: new Date('2025-08-19T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Siddharth Menon',
    rollNumber: '23CS009',
    email: 'siddharth.menon@college.edu',
    marks: [
      { subject: 'Machine Learning', score: 90 },
      { subject: 'Web Engineering', score: 86 },
    ],
    enrolledAt: new Date('2025-08-20T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Priya Deshmukh',
    rollNumber: '23CS010',
    email: 'priya.deshmukh@college.edu',
    marks: [
      { subject: 'Computer Networks', score: 78 },
      { subject: 'Operating Systems', score: 82 },
    ],
    enrolledAt: new Date('2025-08-21T09:00:00Z'),
    isActive: false,
  },
  {
    name: 'Arjun Malhotra',
    rollNumber: '23CS011',
    email: 'arjun.malhotra@college.edu',
    marks: [
      { subject: 'Data Structures', score: 93 },
      { subject: 'AI Assisted Engineering', score: 91 },
    ],
    enrolledAt: new Date('2025-08-22T09:00:00Z'),
    isActive: true,
  },
  {
    name: 'Neha Joshi',
    rollNumber: '23CS012',
    email: 'neha.joshi@college.edu',
    marks: [
      { subject: 'Database Systems', score: 83 },
      { subject: 'Software Testing', score: 80 },
    ],
    enrolledAt: new Date('2025-08-23T09:00:00Z'),
    isActive: true,
  },
];

async function runSeed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI must be set in .env before running seed.');
    process.exit(1);
  }

  try {
    await connectDatabase(uri);

    let insertedCount = 0;
    for (const student of SAMPLE_STUDENTS) {
      const exists = await Student.findOne({
        $or: [{ rollNumber: student.rollNumber }, { email: student.email }],
      });
      if (!exists) {
        await Student.create(student);
        insertedCount += 1;
      }
    }
    console.log(`Seed complete: inserted ${insertedCount} new student(s).`);

    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const adminName = process.env.SEED_ADMIN_NAME || 'Lab Administrator';

    if (
      adminEmail &&
      adminPassword &&
      !adminPassword.startsWith('replace_with_')
    ) {
      const existingAdmin = await User.findOne({ email: adminEmail.trim().toLowerCase() });
      if (!existingAdmin) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await User.create({
          name: adminName,
          email: adminEmail.trim().toLowerCase(),
          passwordHash,
          role: 'admin',
        });
        console.log(`Development admin account created for ${adminEmail}.`);
      } else {
        console.log(`Development admin account already exists for ${adminEmail}.`);
      }
    } else {
      console.log(
        'Skipped optional admin seed: set SEED_ADMIN_EMAIL and a non-placeholder SEED_ADMIN_PASSWORD in .env to create one.'
      );
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

runSeed();
