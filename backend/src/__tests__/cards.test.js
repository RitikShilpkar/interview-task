const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

jest.mock('../gateway/socket', () => ({
  emitCardEvent: jest.fn(),
  initSocket: jest.fn(),
  getIO: jest.fn(),
}));

const { emitCardEvent } = require('../gateway/socket');

let mongod;
let editorToken;
let viewerToken;
let boardId;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  // Register editor
  await request(app).post('/auth/register').send({ email: 'editor@test.com', password: 'pass', role: 'editor' });
  const editorLogin = await request(app).post('/auth/login').send({ email: 'editor@test.com', password: 'pass' });
  editorToken = editorLogin.body.access_token;

  // Register viewer
  await request(app).post('/auth/register').send({ email: 'viewer@test.com', password: 'pass', role: 'viewer' });
  const viewerLogin = await request(app).post('/auth/login').send({ email: 'viewer@test.com', password: 'pass' });
  viewerToken = viewerLogin.body.access_token;

  // Create a board
  const board = await request(app)
    .post('/boards')
    .set('Authorization', `Bearer ${editorToken}`)
    .send({ name: 'Test Board' });
  boardId = board.body._id;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  await mongoose.connection.collections['cards']?.deleteMany({});
  emitCardEvent.mockClear();
});

async function createCard(overrides = {}) {
  return request(app)
    .post('/cards')
    .set('Authorization', `Bearer ${editorToken}`)
    .send({ boardId, columnId: 'todo', title: 'Test Card', ...overrides });
}

describe('GET /cards', () => {
  it('returns cards for a board', async () => {
    await createCard({ title: 'Card A' });
    const res = await request(app)
      .get(`/cards?boardId=${boardId}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].title).toBe('Card A');
  });

  it('returns 400 when boardId is missing', async () => {
    const res = await request(app).get('/cards').set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(400);
  });

  it('returns 401 when unauthenticated', async () => {
    const res = await request(app).get(`/cards?boardId=${boardId}`);
    expect(res.status).toBe(401);
  });
});

describe('POST /cards', () => {
  it('creates a card and emits card:created', async () => {
    const res = await createCard({ title: 'New Card', description: 'desc', assignee: 'Alice' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('New Card');
    expect(res.body.columnId).toBe('todo');
    expect(res.body.position).toBe(1000);
    expect(emitCardEvent).toHaveBeenCalledWith(boardId, 'card:created', expect.objectContaining({ card: expect.any(Object) }));
  });

  it('assigns incrementing positions', async () => {
    const r1 = await createCard({ title: 'First' });
    const r2 = await createCard({ title: 'Second' });
    expect(r2.body.position).toBeGreaterThan(r1.body.position);
  });

  it('returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/cards')
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ boardId, columnId: 'todo' });
    expect(res.status).toBe(400);
  });

  it('returns 403 when viewer tries to create', async () => {
    const res = await request(app)
      .post('/cards')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ boardId, columnId: 'todo', title: 'x' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /cards/:id', () => {
  it('updates a card and emits card:updated', async () => {
    const created = await createCard({ title: 'Original' });
    const res = await request(app)
      .put(`/cards/${created.body._id}`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ title: 'Updated', description: 'new desc' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated');
    expect(emitCardEvent).toHaveBeenCalledWith(expect.any(String), 'card:updated', expect.any(Object));
  });

  it('returns 404 for unknown card id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/cards/${fakeId}`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ title: 'x' });
    expect(res.status).toBe(404);
  });

  it('returns 403 for viewer', async () => {
    const created = await createCard();
    const res = await request(app)
      .put(`/cards/${created.body._id}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ title: 'x' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /cards/:id', () => {
  it('deletes a card and emits card:deleted', async () => {
    const created = await createCard();
    const res = await request(app)
      .delete(`/cards/${created.body._id}`)
      .set('Authorization', `Bearer ${editorToken}`);
    expect(res.status).toBe(200);
    expect(emitCardEvent).toHaveBeenCalledWith(expect.any(String), 'card:deleted', expect.objectContaining({ id: created.body._id }));
  });

  it('returns 404 for unknown card', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .delete(`/cards/${fakeId}`)
      .set('Authorization', `Bearer ${editorToken}`);
    expect(res.status).toBe(404);
  });

  it('returns 403 for viewer', async () => {
    const created = await createCard();
    const res = await request(app)
      .delete(`/cards/${created.body._id}`)
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
  });
});

describe('PATCH /cards/:id/move', () => {
  it('moves a card to a new column and emits card:moved', async () => {
    const created = await createCard({ columnId: 'todo' });
    const res = await request(app)
      .patch(`/cards/${created.body._id}/move`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ columnId: 'inprogress', position: 1000 });
    expect(res.status).toBe(200);
    expect(res.body.columnId).toBe('inprogress');
    expect(emitCardEvent).toHaveBeenCalledWith(expect.any(String), 'card:moved', expect.objectContaining({ columnId: 'inprogress' }));
  });

  it('returns 400 when columnId is missing', async () => {
    const created = await createCard();
    const res = await request(app)
      .patch(`/cards/${created.body._id}/move`)
      .set('Authorization', `Bearer ${editorToken}`)
      .send({ position: 500 });
    expect(res.status).toBe(400);
  });

  it('returns 403 for viewer', async () => {
    const created = await createCard();
    const res = await request(app)
      .patch(`/cards/${created.body._id}/move`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ columnId: 'done', position: 1000 });
    expect(res.status).toBe(403);
  });
});
