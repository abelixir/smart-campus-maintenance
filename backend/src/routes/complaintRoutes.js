const express = require('express');
const { body, param } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { upload } = require('../config/cloudinary');
const { addWorkUpdate } = require('../controllers/workController');
const { getOptions } = require('../controllers/setupController');
const {
  createComplaint,
  getMyComplaints,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaintToTechnician,
  updateComplaintPriority,
  getRecommendations,
  getEvaluation,
} = require('../controllers/complaintController');

const router = express.Router();
const staff = authorize('supervisor', 'admin');
const everyone = authorize('reporter', 'technician', 'supervisor', 'admin');

const STATUSES = ['Submitted', 'Reviewed', 'Scheduled', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Rejected'];
const id = param('id').isMongoId().withMessage('Invalid complaint id');
const rating = (name) => body(name).optional().isInt({ min: 1, max: 5 }).withMessage(`${name} must be a whole number from 1 to 5`);

router.use(protect);

router.post(
  '/',
  authorize('reporter'),
  upload.single('image'),
  validate([
    body('title').trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3 to 150 characters'),
    body('description').trim().isLength({ min: 5, max: 2000 }).withMessage('Description must be 5 to 2000 characters'),
    body('category').trim().notEmpty().isLength({ max: 60 }).withMessage('Category is required (max 60 characters)'),
    body('location').trim().notEmpty().isLength({ max: 100 }).withMessage('Location is required (max 100 characters)'),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Urgent']).withMessage('Invalid priority'),
  ]),
  createComplaint
);

router.get('/', everyone, getComplaints);
router.get('/options', authorize('reporter', 'supervisor', 'admin'), getOptions);
router.get('/my', authorize('reporter'), getMyComplaints);
router.get('/recommendations', staff, getRecommendations);
router.post('/generate-schedule', staff, getRecommendations);
router.get('/evaluation', staff, getEvaluation);

router.post(
  '/:id/work',
  authorize('technician'),
  upload.single('photo'),
  validate([id, body('note').optional().trim().isLength({ max: 500 }).withMessage('Note is too long (max 500)')]),
  addWorkUpdate
);

router.patch(
  '/:id/status',
  authorize('technician', 'supervisor', 'admin'),
  validate([
    id,
    body('status').isIn(STATUSES).withMessage('Invalid status'),
    body('note').optional().trim().isLength({ max: 300 }).withMessage('Note is too long (max 300)'),
  ]),
  updateComplaintStatus
);

router.patch(
  '/:id/assign',
  staff,
  validate([
    id,
    body('technicianId').isMongoId().withMessage('A valid technician id is required'),
    body('overrideReason').optional().trim().isLength({ max: 300 }).withMessage('Reason is too long (max 300)'),
  ]),
  assignComplaintToTechnician
);

router.patch(
  '/:id/priority',
  staff,
  validate([
    id,
    rating('severity'),
    rating('safetyRisk'),
    rating('affectedPeople'),
    body('estimatedDuration').optional().isFloat({ min: 0, max: 1440 }).withMessage('Estimated duration must be 0 to 1440 minutes'),
  ]),
  updateComplaintPriority
);

router.get('/:id', everyone, validate([id]), getComplaintById);

module.exports = router;