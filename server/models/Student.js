const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const markSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      minlength: [1, 'Subject cannot be empty'],
      maxlength: [80, 'Subject cannot exceed 80 characters'],
    },
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: [0, 'Score must be at least 0'],
      max: [100, 'Score cannot exceed 100'],
    },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Roll number must be at least 2 characters'],
      maxlength: [30, 'Roll number cannot exceed 30 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    marks: {
      type: [markSchema],
      default: [],
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

studentSchema.virtual('averageMarks').get(function () {
  if (!Array.isArray(this.marks) || this.marks.length === 0) {
    return null;
  }
  const sum = this.marks.reduce((acc, item) => acc + item.score, 0);
  return Number((sum / this.marks.length).toFixed(2));
});

studentSchema.pre('save', function (next) {
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
  if (this.rollNumber) {
    this.rollNumber = this.rollNumber.trim();
  }
  next();
});

studentSchema.pre(['findOneAndUpdate', 'updateOne'], function (next) {
  const update = this.getUpdate();
  if (update) {
    if (update.email) {
      update.email = String(update.email).trim().toLowerCase();
    }
    if (update.$set && update.$set.email) {
      update.$set.email = String(update.$set.email).trim().toLowerCase();
    }
  }
  next();
});

studentSchema.index({ name: 1 });

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
