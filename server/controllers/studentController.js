const Student = require('../models/Student');
const { AppError } = require('../middleware/errorMiddleware');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickStudentFields(body) {
  const allowed = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];
  const picked = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      picked[key] = body[key];
    }
  }
  return picked;
}

async function getStudentStats(_req, res, next) {
  try {
    const [summary] = await Student.aggregate([
      {
        $addFields: {
          studentAvg: {
            $cond: {
              if: { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
              then: { $avg: '$marks.score' },
              else: null,
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          activeStudents: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
          },
          averageMarks: { $avg: '$studentAvg' },
          studentsWithMarks: {
            $sum: { $cond: [{ $ne: ['$studentAvg', null] }, 1, 0] },
          },
        },
      },
    ]);

    const recentStudents = await Student.find()
      .sort({ createdAt: -1, _id: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      data: {
        totalStudents: summary ? summary.totalStudents : 0,
        activeStudents: summary ? summary.activeStudents : 0,
        averageMarks:
          summary && summary.averageMarks !== null
            ? Number(summary.averageMarks.toFixed(2))
            : null,
        studentsWithMarks: summary ? summary.studentsWithMarks : 0,
        recentStudents,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listStudents(req, res, next) {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const sortField = req.query.sort || 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;

    const filter = {};
    if (search) {
      filter.name = { $regex: escapeRegex(search), $options: 'i' };
    }
    if (req.query.isActive === 'true') {
      filter.isActive = true;
    } else if (req.query.isActive === 'false') {
      filter.isActive = false;
    }

    const sortStage =
      sortField === 'marks'
        ? { hasMarks: -1, averageMarks: order, _id: 1 }
        : { [sortField]: order, _id: 1 };

    const skip = (page - 1) * limit;

    const [result] = await Student.aggregate([
      { $match: filter },
      {
        $addFields: {
          averageMarks: {
            $cond: {
              if: { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
              then: { $round: [{ $avg: '$marks.score' }, 2] },
              else: null,
            },
          },
          hasMarks: {
            $cond: {
              if: { $gt: [{ $size: { $ifNull: ['$marks', []] } }, 0] },
              then: 1,
              else: 0,
            },
          },
        },
      },
      { $sort: sortStage },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                __v: 0,
                hasMarks: 0,
              },
            },
          ],
          metadata: [{ $count: 'total' }],
        },
      },
    ]);

    const total = result?.metadata?.[0]?.total || 0;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const data = (result?.data || []).map((doc) => ({
      ...doc,
      id: doc._id.toString(),
    }));

    return res.status(200).json({
      success: true,
      data,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    return next(err);
  }
}

async function getStudentById(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return next(new AppError('Student not found', 404));
    }
    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

async function createStudent(req, res, next) {
  try {
    const payload = pickStudentFields(req.body);
    const student = await Student.create(payload);
    return res.status(201).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

async function replaceStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return next(new AppError('Student not found', 404));
    }

    const payload = pickStudentFields(req.body);
    student.name = payload.name;
    student.rollNumber = payload.rollNumber;
    student.email = payload.email;
    student.marks = Array.isArray(payload.marks) ? payload.marks : [];
    student.isActive = typeof payload.isActive === 'boolean' ? payload.isActive : true;
    if (payload.enrolledAt !== undefined) {
      student.enrolledAt = payload.enrolledAt;
    }

    await student.save();

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

async function patchStudent(req, res, next) {
  try {
    const updates = pickStudentFields(req.body);
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
        context: 'query',
      }
    );

    if (!student) {
      return next(new AppError('Student not found', 404));
    }

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return next(new AppError('Student not found', 404));
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStudentStats,
  listStudents,
  getStudentById,
  createStudent,
  replaceStudent,
  patchStudent,
  deleteStudent,
};
