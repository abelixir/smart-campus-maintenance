const Complaint = require('../models/Complaint');

const addWorkUpdate = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (String(complaint.assignedTo) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You are not assigned to this complaint' });
    }

    if (!['Assigned', 'In Progress', 'Resolved'].includes(complaint.status)) {
      return res.status(400).json({ message: `Cannot add work to a ${complaint.status} complaint` });
    }

    const text = String(req.body.note || '').trim();

    if (!text && !req.file) {
      return res.status(400).json({ message: 'Add a note or a photo' });
    }

    if (text) complaint.workNotes.push({ text, byName: req.user.name });
    if (req.file) complaint.completionImage = req.file.path;

    await complaint.save();
    res.status(200).json({ message: 'Work update saved' });
  } catch (error) {
    next(error);
  }
};

module.exports = { addWorkUpdate };