const express = require('express');
const Board = require('../models/Board');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /boards — editor only
router.post('/', authenticate, requireRole('editor'), async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  const board = await Board.create({ name, ownerId: req.user.sub });
  res.status(201).json(board);
});

// GET /boards/:id — any authenticated user
router.get('/:id', authenticate, async (req, res) => {
  const board = await Board.findById(req.params.id);
  if (!board) return res.status(404).json({ message: 'Board not found' });
  res.json(board);
});

module.exports = router;
