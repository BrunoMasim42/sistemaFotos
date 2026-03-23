const { getScreenById } = require('../services/screenService');
const { createPhoto, updatePhoto, deletePhoto, reorderPhotos, getPhotoById } = require('../services/photoService');

function createPhotoController(req, res) {
  const screenId = Number(req.body.screen_id);
  const title = (req.body.title || '').trim();
  const displaySeconds = Number(req.body.display_seconds || 5);

  if (!req.file) {
    return res.status(400).json({ message: 'Envie uma imagem.' });
  }
  if (!screenId || !getScreenById(screenId)) {
    return res.status(400).json({ message: 'Tela inválida.' });
  }
  if (!title) {
    return res.status(400).json({ message: 'Título da foto é obrigatório.' });
  }
  if (displaySeconds < 5 || displaySeconds > 30) {
    return res.status(400).json({ message: 'O tempo deve estar entre 5 e 30 segundos.' });
  }

  const photo = createPhoto({ screenId, title, file: req.file, displaySeconds });
  return res.status(201).json({ photo });
}

function updatePhotoController(req, res) {
  const id = Number(req.params.id);
  const photo = getPhotoById(id);
  if (!photo) {
    return res.status(404).json({ message: 'Foto não encontrada.' });
  }

  const title = (req.body.title || photo.title).trim();
  const displaySeconds = Number(req.body.display_seconds ?? photo.display_seconds);
  const isActive = req.body.is_active === 'false' ? false : req.body.is_active === 'true' ? true : Boolean(photo.is_active);

  if (displaySeconds < 5 || displaySeconds > 30) {
    return res.status(400).json({ message: 'O tempo deve estar entre 5 e 30 segundos.' });
  }

  const updated = updatePhoto(id, { title, displaySeconds, isActive });
  return res.json({ photo: updated });
}

function deletePhotoController(req, res) {
  const id = Number(req.params.id);
  const deleted = deletePhoto(id);
  if (!deleted) {
    return res.status(404).json({ message: 'Foto não encontrada.' });
  }
  return res.json({ message: 'Foto removida com sucesso.' });
}

function reorderPhotosController(req, res) {
  const screenId = Number(req.body.screen_id);
  const photoIds = Array.isArray(req.body.photo_ids) ? req.body.photo_ids.map(Number) : [];
  if (!screenId || !photoIds.length) {
    return res.status(400).json({ message: 'Dados de ordenação inválidos.' });
  }

  reorderPhotos(screenId, photoIds);
  return res.json({ message: 'Ordem atualizada com sucesso.' });
}

module.exports = {
  createPhotoController,
  updatePhotoController,
  deletePhotoController,
  reorderPhotosController
};
