const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { createApp } = require('../app');
const Student = require('../models/Student');
const Contact = require('../models/Contact');
const {
  setupTestDatabase,
  clearTestDatabase,
  teardownTestDatabase,
  createAuthenticatedTestUser,
} = require('./testHelper');

describe('Student API, Search/Pagination/Sorting, Health & Contact', () => {
  let app;
  let accessToken;

  before(async () => {
    await setupTestDatabase();
    app = createApp({ authRateLimitMax: 500 });
  });

  after(async () => {
    await teardownTestDatabase();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    const auth = await createAuthenticatedTestUser(request, app);
    accessToken = auth.accessToken;
  });

  it('GET /health returns HTTP 200 with ok status and connected database', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
    assert.ok(res.body.port);
  });

  it('POST /api/students creates a valid student (201) and normalizes email', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: '  Aarav Sharma  ',
        rollNumber: ' 23CS101 ',
        email: '  Aarav.Sharma@College.EDU ',
        marks: [
          { subject: 'Algorithms', score: 92 },
          { subject: 'DBMS', score: 88 },
        ],
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.name, 'Aarav Sharma');
    assert.equal(res.body.data.rollNumber, '23CS101');
    assert.equal(res.body.data.email, 'aarav.sharma@college.edu');
    assert.equal(res.body.data.averageMarks, 90);
    assert.equal(res.body.data.isActive, true);
  });

  it('POST /api/students rejects invalid email or missing required fields with 400', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'A',
        email: 'not-an-email',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  });

  it('POST /api/students returns 409 for duplicate rollNumber or duplicate email', async () => {
    await Student.create({
      name: 'First Student',
      rollNumber: '23CS200',
      email: 'first@college.edu',
    });

    const dupRoll = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Second Student',
        rollNumber: '23CS200',
        email: 'second@college.edu',
      });
    assert.equal(dupRoll.status, 409);
    assert.equal(dupRoll.body.success, false);

    const dupEmail = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Third Student',
        rollNumber: '23CS201',
        email: 'FIRST@college.edu',
      });
    assert.equal(dupEmail.status, 409);
    assert.equal(dupEmail.body.success, false);
  });

  it('GET /api/students/:id returns student (200), 404 when missing, and 400 for invalid ID', async () => {
    const created = await Student.create({
      name: 'Diya Nair',
      rollNumber: '23CS102',
      email: 'diya@college.edu',
    });

    const okRes = await request(app).get(`/api/students/${created._id}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.name, 'Diya Nair');

    const missingRes = await request(app).get('/api/students/64b64c4f5311236168a109ca');
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.body.success, false);

    const invalidRes = await request(app).get('/api/students/not-a-valid-id');
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);
  });

  it('PUT replaces full representation and PATCH updates only requested fields', async () => {
    const created = await Student.create({
      name: 'Rohan Kulkarni',
      rollNumber: '23CS103',
      email: 'rohan@college.edu',
      marks: [{ subject: 'Math', score: 85 }],
      isActive: true,
    });

    const putRes = await request(app)
      .put(`/api/students/${created._id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Rohan K. Kulkarni',
        rollNumber: '23CS103',
        email: 'rohan.k@college.edu',
        isActive: false,
      });

    assert.equal(putRes.status, 200);
    assert.equal(putRes.body.data.name, 'Rohan K. Kulkarni');
    assert.equal(putRes.body.data.isActive, false);
    assert.deepEqual(putRes.body.data.marks, []);

    const patchRes = await request(app)
      .patch(`/api/students/${created._id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        isActive: true,
      });

    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.isActive, true);
    assert.equal(patchRes.body.data.name, 'Rohan K. Kulkarni');
  });

  it('DELETE /api/students/:id returns 204 with empty response body', async () => {
    const created = await Student.create({
      name: 'Temp Student',
      rollNumber: '23CS999',
      email: 'temp@college.edu',
    });

    const delRes = await request(app)
      .delete(`/api/students/${created._id}`)
      .set('Authorization', `Bearer ${accessToken}`);

    assert.equal(delRes.status, 204);
    assert.equal(delRes.text, '');

    const checkRes = await request(app).get(`/api/students/${created._id}`);
    assert.equal(checkRes.status, 404);
  });

  it('GET /api/students supports pagination, case-insensitive search, and sorting by name & average marks', async () => {
    await Student.insertMany([
      {
        name: 'Zara Khan',
        rollNumber: '23CS010',
        email: 'zara@college.edu',
        marks: [{ subject: 'CS', score: 70 }],
      },
      {
        name: 'Aravind Rao',
        rollNumber: '23CS011',
        email: 'aravind@college.edu',
        marks: [{ subject: 'CS', score: 95 }, { subject: 'DB', score: 91 }],
      },
      {
        name: 'Ramesh Babu',
        rollNumber: '23CS012',
        email: 'ramesh@college.edu',
        marks: [],
      },
      {
        name: 'Meera Iyer',
        rollNumber: '23CS013',
        email: 'meera@college.edu',
        marks: [{ subject: 'CS', score: 82 }],
      },
    ]);

    // Pagination metadata
    const page1 = await request(app).get('/api/students?page=1&limit=2&sort=name&order=asc');
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, 4);
    assert.equal(page1.body.page, 1);
    assert.equal(page1.body.limit, 2);
    assert.equal(page1.body.totalPages, 2);
    assert.equal(page1.body.data.length, 2);
    assert.equal(page1.body.data[0].name, 'Aravind Rao');
    assert.equal(page1.body.data[1].name, 'Meera Iyer');

    // Search filter + consistent count
    const searchRes = await request(app).get('/api/students?search=ra');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.total, 4);

    const narrowSearch = await request(app).get('/api/students?search=zara');
    assert.equal(narrowSearch.status, 200);
    assert.equal(narrowSearch.body.total, 1);
    assert.equal(narrowSearch.body.totalPages, 1);
    assert.equal(narrowSearch.body.data[0].name, 'Zara Khan');

    // Empty search result returns totalPages: 0
    const emptySearch = await request(app).get('/api/students?search=nonexistentxyz');
    assert.equal(emptySearch.status, 200);
    assert.equal(emptySearch.body.total, 0);
    assert.equal(emptySearch.body.totalPages, 0);

    // Sort by average marks desc (students with empty marks appear last)
    const marksDesc = await request(app).get('/api/students?sort=marks&order=desc');
    assert.equal(marksDesc.status, 200);
    assert.equal(marksDesc.body.data[0].name, 'Aravind Rao');
    assert.equal(marksDesc.body.data[1].name, 'Meera Iyer');
    assert.equal(marksDesc.body.data[2].name, 'Zara Khan');
    assert.equal(marksDesc.body.data[3].name, 'Ramesh Babu');
    assert.equal(marksDesc.body.data[3].averageMarks, null);
  });

  it('POST /api/contact persists inquiry in MongoDB and validates payload', async () => {
    const badRes = await request(app).post('/api/contact').send({
      name: 'X',
      email: 'bad',
      subject: 'Hi',
      message: 'short',
    });
    assert.equal(badRes.status, 400);

    const okRes = await request(app).post('/api/contact').send({
      name: 'Student Applicant',
      email: 'applicant@college.edu',
      subject: 'Lab Demo Inquiry',
      message: 'Testing full-stack contact form persistence in MongoDB.',
    });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.body.success, true);

    const savedCount = await Contact.countDocuments();
    assert.equal(savedCount, 1);
  });
});
