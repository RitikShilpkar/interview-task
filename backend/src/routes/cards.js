const express = require('express');
const Card = require('../models/Card');
const { authenticate, requireRole } = require('../middleware/auth');
const { emitCardEvent } = require('../gateway/socket');

const router = express.Router();

async function rebalancePositions(boardId, columnId) {
  const cards = await Card.find({ boardId, columnId }).sort({ position: 1 });
  const updates = cards.map((card, i) =>
    Card.updateOne({ _id: card._id }, { $set: { position: (i + 1) * 1000 } })
  );
  await Promise.all(updates);
}

// GET /cards?boardId=
router.get('/', authenticate, async (req, res) => {
  const { boardId } = req.query;
  if (!boardId) return res.status(400).json({ message: 'boardId query param required' });
  const cards = await Card.find({ boardId }).sort({ columnId: 1, position: 1 });
  res.json(cards);
});

// POST /cards — editor only
router.post('/', authenticate, requireRole('editor'), async (req, res) => {
  const { boardId, columnId, title, description, assignee, dueDate, clientMutationId } = req.body;
  if (!boardId || !columnId || !title) {
    return res.status(400).json({ message: 'boardId, columnId, and title are required' });
  }
  const last = await Card.findOne({ boardId, columnId }).sort({ position: -1 });
  const position = last ? last.position + 1000 : 1000;
  const card = await Card.create({
    boardId, columnId, title,
    description: description ?? '',
    assignee: assignee ?? '',
    dueDate: dueDate ? new Date(dueDate) : null,
    position,
    createdBy: req.user.sub,
  });
  emitCardEvent(boardId, 'card:created', { card, clientMutationId });
  res.status(201).json(card);
});

// PUT /cards/:id — editor only
router.put('/:id', authenticate, requireRole('editor'), async (req, res) => {
  const { title, description, assignee, dueDate, clientMutationId } = req.body;
  const card = await Card.findByIdAndUpdate(
    req.params.id,
    { $set: { title, description, assignee, dueDate: dueDate ? new Date(dueDate) : null } },
    { new: true, runValidators: true }
  );
  if (!card) return res.status(404).json({ message: 'Card not found' });
  emitCardEvent(String(card.boardId), 'card:updated', { card, clientMutationId });
  res.json(card);
});

// DELETE /cards/:id — editor only
router.delete('/:id', authenticate, requireRole('editor'), async (req, res) => {
  const card = await Card.findByIdAndDelete(req.params.id);
  if (!card) return res.status(404).json({ message: 'Card not found' });
  emitCardEvent(String(card.boardId), 'card:deleted', { id: req.params.id, clientMutationId: req.body?.clientMutationId });
  res.json({ message: 'Card deleted', id: req.params.id });
});

// PATCH /cards/:id/move — editor only
router.patch('/:id/move', authenticate, requireRole('editor'), async (req, res) => {
  const { columnId, position, clientMutationId } = req.body;
  if (!columnId || position === undefined) {
    return res.status(400).json({ message: 'columnId and position are required' });
  }
  const card = await Card.findByIdAndUpdate(
    req.params.id,
    { $set: { columnId, position } },
    { new: true, runValidators: true }
  );
  if (!card) return res.status(404).json({ message: 'Card not found' });

  const neighbours = await Card.find({ boardId: card.boardId, columnId }).sort({ position: 1 });
  const minGap = neighbours.reduce((min, c, i, arr) => {
    if (i === 0) return min;
    return Math.min(min, c.position - arr[i - 1].position);
  }, Infinity);
  if (isFinite(minGap) && minGap < 1) {
    await rebalancePositions(card.boardId, columnId);
  }

  emitCardEvent(String(card.boardId), 'card:moved', { _id: card._id, columnId, position, clientMutationId });
  res.json(card);
});

module.exports = router;
module.exports.rebalancePositions = rebalancePositions;
