const express = require('express');
const {
  listScreensController,
  createScreenController,
  updateScreenController,
  getScreenDetailController,
  publishScreenController,
  getPlayerDataController
} = require('../controllers/screenController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, listScreensController);
router.post('/', requireAuth, createScreenController);
router.get('/player/:slug/data', getPlayerDataController);
router.get('/:id', requireAuth, getScreenDetailController);
router.put('/:id', requireAuth, updateScreenController);
router.post('/:id/publish', requireAuth, publishScreenController);

module.exports = router;
