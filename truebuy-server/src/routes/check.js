const express = require('express');
const auth = require('../middleware/auth');
const { uploadCheck, liveFrame, carInspection, getLiveSession } = require('../controllers/checkController');

const router = express.Router();

router.post('/upload', auth, uploadCheck);
router.post('/live-frame', auth, liveFrame);
router.get('/live-session', auth, getLiveSession);
router.post('/car', auth, carInspection);

module.exports = router;

