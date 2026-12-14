const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const {
  createComplaint,
  getMyComplaints,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
  assignComplaintToTechnician,
  updateComplaintPriority,
  getRecommendations,
  getComplaintRecommendations,
  getEvaluation,
  getEvaluationSummary,
} = require('../controllers/complaintController');

const router = express.Router();

router.use(protect);

router.post('/', authorize('reporter'), upload.single('image'), createComplaint);
router.get('/my', authorize('reporter'), getMyComplaints);
router.get('/', authorize('reporter', 'technician', 'supervisor', 'admin'), getComplaints);
router.get('/recommendations', authorize('supervisor', 'admin'), getRecommendations);
router.post('/generate-schedule', authorize('supervisor', 'admin'), getComplaintRecommendations);
router.get('/evaluation', authorize('supervisor', 'admin'), getEvaluation);
router.patch('/:id/status', authorize('technician', 'supervisor', 'admin'), updateComplaintStatus);
router.patch('/:id/assign', authorize('supervisor', 'admin'), assignComplaintToTechnician);
router.patch('/:id/priority', authorize('supervisor', 'admin'), updateComplaintPriority);
router.get('/:id', authorize('reporter', 'technician', 'supervisor', 'admin'), getComplaintById);

module.exports = router;