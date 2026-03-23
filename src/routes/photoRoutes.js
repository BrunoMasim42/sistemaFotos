const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  createPhotoController,
  updatePhotoController,
  deletePhotoController,
  reorderPhotosController
} = require('../controllers/photoController');

const router = express.Router();

router.post('/', requireAuth, upload.single('image'), createPhotoController);
router.put('/:id', requireAuth, updatePhotoController);
router.delete('/:id', requireAuth, deletePhotoController);
router.post('/reorder', requireAuth, reorderPhotosController);

module.exports = router;
