const Complaint = require('../models/Complaint');
const Category = require('../models/Category');
const Location = require('../models/Location');
const User = require('../models/User');
const { calculatePriorityScore, getWaitingLevel } = require('../utils/priorityScore');
const { isEligible, generateRecommendations, comparePriorityAwareVsFCFS } = require('../utils/scheduler');

const CLOSED = ['Resolved', 'Closed', 'Rejected'];

const populateComplaint = (query) =>
  query
    .populate('category', 'name')
    .populate('location', 'name')
    .populate('reporter', 'name email role')
    .populate('assignedTo', 'name email role')
    .populate('statusHistory.changedBy', 'name email role');

const refreshWaitingLevels = async () => {
  const open = await Complaint.find({ status: { $nin: CLOSED } })
    .select('severity safetyRisk affectedPeople waitingLevel createdAt')
    .lean();

  const updates = open
    .map((c) => ({ ...c, level: getWaitingLevel(c.createdAt) }))
    .filter((c) => c.level !== c.waitingLevel)
    .map((c) => ({
      updateOne: {
        filter: { _id: c._id },
        update: {
          $set: {
            waitingLevel: c.level,
            priorityScore: calculatePriorityScore({ ...c, waitingLevel: c.level }),
          },
        },
      },
    }));

  if (updates.length) await Complaint.bulkWrite(updates);
};

const getSchedulingData = async () => {
  await refreshWaitingLevels();

  const [complaints, users, active] = await Promise.all([
    populateComplaint(
      Complaint.find({
        status: { $in: ['Submitted', 'Reviewed', 'Scheduled', 'Assigned'] },
        assignedTo: null,
      })
    ),
    User.find({ role: 'technician', isActive: true }).select('name skills isAvailable').lean(),
    Complaint.find({ status: { $nin: CLOSED }, assignedTo: { $ne: null } })
      .select('assignedTo estimatedDuration')
      .lean(),
  ]);

  const technicians = users.map((user) => {
    const mine = active.filter((c) => String(c.assignedTo) === String(user._id));

    return {
      ...user,
      openJobs: mine.length,
      workloadMinutes: mine.reduce((sum, c) => sum + (c.estimatedDuration || 60), 0),
    };
  });

  return { complaints, technicians };
};

const createComplaint = async (req, res, next) => {
  try {
    const { title, description, category, location, priority } = req.body;

    if (!title || !description || !category || !location) {
      return res.status(400).json({ message: 'Title, description, category and location are required' });
    }

    const categoryDoc =
      (await Category.findOne({ name: category })) || (await Category.create({ name: category }));
    const locationDoc =
      (await Location.findOne({ name: location })) || (await Location.create({ name: location }));

    const complaint = await Complaint.create({
      title,
      description,
      category: categoryDoc._id,
      location: locationDoc._id,
      priority: priority || 'Medium',
      image: req.file?.path || req.file?.secure_url || '',
      reporter: req.user._id,
      statusHistory: [{ status: 'Submitted', changedBy: req.user._id, note: 'Complaint submitted' }],
    });

    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint: await populateComplaint(Complaint.findById(complaint._id)),
    });
  } catch (error) {
    next(error);
  }
};

const listComplaints = async (res, query) => {
  await refreshWaitingLevels();
  const complaints = await populateComplaint(Complaint.find(query).sort({ createdAt: -1 }));
  res.status(200).json({ count: complaints.length, complaints });
};

const getMyComplaints = async (req, res, next) => {
  try {
    await listComplaints(res, { reporter: req.user._id });
  } catch (error) {
    next(error);
  }
};

const getComplaints = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'reporter') query.reporter = req.user._id;
    if (req.user.role === 'technician') query.assignedTo = req.user._id;
    await listComplaints(res, query);
  } catch (error) {
    next(error);
  }
};

const getComplaintById = async (req, res, next) => {
  try {
    await refreshWaitingLevels();
    const complaint = await populateComplaint(Complaint.findById(req.params.id));

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const userId = String(req.user._id);

    if (req.user.role === 'reporter' && String(complaint.reporter?._id) !== userId) {
      return res.status(403).json({ message: 'You are not authorized to view this complaint' });
    }

    if (req.user.role === 'technician' && String(complaint.assignedTo?._id) !== userId) {
      return res.status(403).json({ message: 'You are not assigned to this complaint' });
    }

    res.status(200).json(complaint);
  } catch (error) {
    next(error);
  }
};

const getAllowedTransitions = (role, status) => {
  if (role === 'technician') {
    return { Assigned: ['In Progress'], 'In Progress': ['Resolved'] }[status] || [];
  }

  return (
    {
      Submitted: ['Reviewed', 'Rejected'],
      Reviewed: ['Scheduled', 'Rejected'],
      Scheduled: ['Assigned', 'Rejected'],
      Assigned: ['In Progress', 'Rejected'],
      'In Progress': ['Resolved', 'Rejected'],
      Resolved: ['Closed'],
    }[status] || []
  );
};

const updateComplaintStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (req.user.role === 'technician' && String(complaint.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update complaints assigned to you' });
    }

    if (!getAllowedTransitions(req.user.role, complaint.status).includes(status)) {
      return res.status(400).json({ message: `Cannot change ${complaint.status} to ${status}` });
    }

    if (['Assigned', 'In Progress', 'Resolved'].includes(status) && !complaint.assignedTo) {
      return res.status(400).json({ message: 'Assign a technician first' });
    }

    complaint.status = status;
    complaint.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: note || `Status updated to ${status}`,
    });
    await complaint.save();

    res.status(200).json({
      message: 'Complaint status updated successfully',
      complaint: await populateComplaint(Complaint.findById(complaint._id)),
    });
  } catch (error) {
    next(error);
  }
};

const assignComplaintToTechnician = async (req, res, next) => {
  try {
    const { technicianId, note, isOverride } = req.body;
    const reason = String(req.body.overrideReason || '').trim();

    if (!technicianId) {
      return res.status(400).json({ message: 'Technician ID is required' });
    }

    const complaint = await Complaint.findById(req.params.id).populate('category', 'name');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (CLOSED.includes(complaint.status)) {
      return res.status(400).json({ message: `Cannot assign a ${complaint.status} complaint` });
    }

    const technician = await User.findById(technicianId);

    if (!technician || technician.role !== 'technician' || !technician.isActive) {
      return res.status(400).json({ message: 'A valid active technician is required' });
    }

    const eligible = isEligible(complaint, technician);

    if ((isOverride || !eligible) && !reason) {
      return res.status(400).json({
        message: eligible
          ? 'Override reason is required'
          : 'Technician is unavailable or lacks the skill. Give a reason to assign anyway.',
      });
    }

    complaint.assignedTo = technician._id;
    complaint.status = 'Assigned';
    complaint.statusHistory.push({
      status: 'Assigned',
      changedBy: req.user._id,
      note: reason ? `Override: ${reason}` : note || `Assigned to ${technician.name}`,
    });
    await complaint.save();

    res.status(200).json({
      message: 'Complaint assigned successfully',
      complaint: await populateComplaint(Complaint.findById(complaint._id)),
    });
  } catch (error) {
    next(error);
  }
};

const getRecommendations = async (req, res, next) => {
  try {
    const recommendations = generateRecommendations(await getSchedulingData());
    res.status(200).json({ count: recommendations.length, recommendations });
  } catch (error) {
    next(error);
  }
};

const getEvaluationSummary = async (req, res, next) => {
  try {
    res.status(200).json(comparePriorityAwareVsFCFS(await getSchedulingData()));
  } catch (error) {
    next(error);
  }
};

const updateComplaintPriority = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    for (const key of ['severity', 'safetyRisk', 'affectedPeople']) {
      if (req.body[key] === undefined) continue;
      const value = Number(req.body[key]);

      if (!(value >= 1 && value <= 5)) {
        return res.status(400).json({ message: `${key} must be between 1 and 5` });
      }

      complaint[key] = value;
    }

    const { estimatedDuration } = req.body;

    if (estimatedDuration !== undefined) {
      if (!(Number(estimatedDuration) >= 0)) {
        return res.status(400).json({ message: 'Estimated duration must be 0 or more minutes' });
      }

      complaint.estimatedDuration = Number(estimatedDuration);
    }

    complaint.waitingLevel = getWaitingLevel(complaint.createdAt);
    complaint.statusHistory.push({
      status: complaint.status,
      changedBy: req.user._id,
      note: 'Supervisor updated priority assessment',
    });
    await complaint.save();

    res.status(200).json({
      message: 'Priority assessment updated successfully',
      complaint: await populateComplaint(Complaint.findById(complaint._id)),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createComplaint,
  getMyComplaints,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaintToTechnician,
  updateComplaintPriority,
  getRecommendations,
  getComplaintRecommendations: getRecommendations,
  getEvaluationSummary,
  getEvaluation: getEvaluationSummary,
};