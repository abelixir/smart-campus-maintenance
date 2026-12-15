const mongoose = require('mongoose');
const { calculatePriorityScore } = require('../utils/priorityScore');
const { notify, notifyRoles } = require('../utils/notify');

const STATUSES = ['Submitted', 'Reviewed', 'Scheduled', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];

const rating = { type: Number, min: 1, max: 5, default: 1 };

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const workNoteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    byName: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    referenceNumber: { type: String, unique: true, sparse: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    location: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', required: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Urgent'], default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'Submitted' },
    severity: rating,
    safetyRisk: rating,
    affectedPeople: rating,
    waitingLevel: rating,
    priorityScore: { type: Number, default: 1 },
    estimatedDuration: { type: Number, min: 0, default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    image: { type: String, default: '' },
    completionImage: { type: String, default: '' },
    workNotes: [workNoteSchema],
    statusHistory: [statusHistorySchema],
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, priorityScore: -1, createdAt: 1 });
complaintSchema.index({ reporter: 1, createdAt: -1 });
complaintSchema.index({ assignedTo: 1, status: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ location: 1 });

complaintSchema.pre('validate', function () {
  if (!this.referenceNumber) {
    const year = (this.createdAt || new Date()).getFullYear();
    this.referenceNumber = `CC-${year}-${this._id.toString().slice(-8).toUpperCase()}`;
  }

  this.priorityScore = calculatePriorityScore(this);
});

complaintSchema.pre('save', function () {
  this.$locals.wasNew = this.isNew;
  this.$locals.statusChanged = this.isModified('status');
  this.$locals.assignedChanged = this.isModified('assignedTo');
});

complaintSchema.post('save', async function (doc) {
  try {
    const { wasNew, statusChanged, assignedChanged } = doc.$locals;
    const ref = doc.referenceNumber;

    if (wasNew) {
      await notifyRoles(['supervisor', 'admin'], `New complaint ${ref}: ${doc.title}`, doc._id);
      return;
    }

    if (statusChanged) {
      await notify([doc.reporter], `${ref} is now ${doc.status}`, doc._id);
    }

    if (assignedChanged && doc.assignedTo) {
      await notify([doc.assignedTo], `New task assigned: ${ref} ${doc.title}`, doc._id);
    }
  } catch (error) {
    console.error('Notification error:', error.message);
  }
});

module.exports = mongoose.model('Complaint', complaintSchema);