require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Board = require('./models/Board');
const connectDB = require('./config/db');

async function seed() {
  await connectDB();

  // Seed users
  const existingEditor = await User.findOne({ email: 'editor@demo.com' });
  let editor = existingEditor;
  if (!editor) {
    const passwordHash = await User.hashPassword('pass123');
    editor = await User.create({ email: 'editor@demo.com', passwordHash, role: 'editor' });
    console.log('Created editor user: editor@demo.com / pass123');
  }

  const existingViewer = await User.findOne({ email: 'viewer@demo.com' });
  if (!existingViewer) {
    const passwordHash = await User.hashPassword('pass123');
    await User.create({ email: 'viewer@demo.com', passwordHash, role: 'viewer' });
    console.log('Created viewer user: viewer@demo.com / pass123');
  }

  // Seed board
  let board = await Board.findOne({ name: 'Demo Board' });
  if (!board) {
    board = await Board.create({ name: 'Demo Board', ownerId: editor._id });
    console.log(`Created board: ${board._id}`);
  }

  console.log(`\nSet in frontend/.env:\nVITE_BOARD_ID=${board._id}\n`);
  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });
