const { listScreens, createScreen, updateScreen, getScreenById, getScreenBySlug } = require('../services/screenService');
const { listPhotosByScreen, listActivePhotosByScreen } = require('../services/photoService');
const { getLastPublish, logPublish } = require('../services/logService');
const { tvRefreshSeconds } = require('../config/env');

function listScreensController(_, res) {
  return res.json({ screens: listScreens() });
}

function createScreenController(req, res) {
  const { name, location } = req.body;
  if (!name?.trim()) {
    return res.status(400).json({ message: 'Nome da tela é obrigatório.' });
  }

  const screen = createScreen({ name: name.trim(), location: location?.trim() || '' });
  return res.status(201).json({ screen });
}

function updateScreenController(req, res) {
  const id = Number(req.params.id);
  const current = getScreenById(id);
  if (!current) {
    return res.status(404).json({ message: 'Tela não encontrada.' });
  }

  const screen = updateScreen(id, {
    name: req.body.name?.trim() || current.name,
    location: req.body.location?.trim() || current.location,
    is_active: typeof req.body.is_active === 'boolean' ? req.body.is_active : Boolean(current.is_active)
  });

  return res.json({ screen });
}

function getScreenDetailController(req, res) {
  const id = Number(req.params.id);
  const screen = getScreenById(id);
  if (!screen) {
    return res.status(404).json({ message: 'Tela não encontrada.' });
  }

  const photos = listPhotosByScreen(id);
  const lastPublish = getLastPublish(id);
  return res.json({ screen, photos, lastPublish });
}

function publishScreenController(req, res) {
  const id = Number(req.params.id);
  const screen = getScreenById(id);
  if (!screen) {
    return res.status(404).json({ message: 'Tela não encontrada.' });
  }

  logPublish(id, 'publish', `Publicação manual da tela ${screen.name}`);
  return res.json({ message: 'Tela publicada com sucesso.' });
}

function getPlayerDataController(req, res) {
  const screen = getScreenBySlug(req.params.slug);
  if (!screen) {
    return res.status(404).json({ message: 'Tela não encontrada ou inativa.' });
  }

  const photos = listActivePhotosByScreen(screen.id);
  const lastPublish = getLastPublish(screen.id);
  return res.json({
    screen,
    photos,
    lastPublish,
    refreshSeconds: tvRefreshSeconds,
    serverTime: new Date().toISOString()
  });
}

module.exports = {
  listScreensController,
  createScreenController,
  updateScreenController,
  getScreenDetailController,
  publishScreenController,
  getPlayerDataController
};
