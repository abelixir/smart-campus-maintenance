const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const { addWorkUpdate } = require('../controllers/workController');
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

router.use(protect);

router.post('/', authorize('reporter'), upload.single('image'), createComplaint);
router.get('/', everyone, getComplaints);
router.get('/my', authorize('reporter'), getMyComplaints);
router.get('/recommendations', staff, getRecommendations);
router.post('/generate-schedule', staff, getRecommendations);
router.get('/evaluation', staff, getEvaluation);
router.post('/:id/work', authorize('technician'), upload.single('photo'), addWorkUpdate);
router.patch('/:id/status', authorize('technician', 'supervisor', 'admin'), updateComplaintStatus);
router.patch('/:id/assign', staff, assignComplaintToTechnician);
router.patch('/:id/priority', staff, updateComplaintPriority);
router.get('/:id', everyone, getComplaintById);

module.exports = router;