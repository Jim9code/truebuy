const express = require('express');
const auth = require('../middleware/auth');
const { listHistory, saveHistory, deleteHistory } = require('../controllers/historyController');

const router = express.Router();

router.get('/', auth, listHistory);
router.post('/', auth, saveHistory);
router.delete('/:id', auth, deleteHistory);

module.exports = router;

