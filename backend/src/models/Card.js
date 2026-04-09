const mongoose = require('mongoose');

const COLUMNS = ['todo', 'inprogress', 'done'];

const cardSchema = new mongoose.Schema(
  {
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    columnId: { type: String, enum: COLUMNS, required: true },
    position: { type: Number, required: true, default: 0 },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    assignee: { type: String, default: '' },
    dueDate: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

cardSchema.index({ boardId: 1, columnId: 1, position: 1 });

module.exports = mongoose.model('Card', cardSchema);
module.exports.COLUMNS = COLUMNS;
