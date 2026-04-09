const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');

// Stub socket.io so card routes don't crash (no real httpServer in tests)
jest.mock('../gateway/socket', () => ({
  emitCardEvent: jest.fn(),
  initSocket: jest.fn(),
  getIO: jest.fn(),
}));

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe('POST /auth/register', () => {
  it('creates a new user and returns 201', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'editor@test.com', password: 'pass123', role: 'editor' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('editor@test.com');
    expect(res.body.role).toBe('editor');
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('returns 400 when email is missing', async () => {
    const res = await request(app).post('/auth/register').send({ password: 'pass' });
    expect(res.status).toBe(400);
  });

  it('returns 409 when email already exists', async () => {
    await request(app).post('/auth/register').send({ email: 'dup@test.com', password: 'pass' });
    const res = await request(app).post('/auth/register').send({ email: 'dup@test.com', password: 'pass' });
    expect(res.status).toBe(409);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/auth/register').send({ email: 'user@test.com', password: 'secret', role: 'editor' });
  });

  it('returns access_token and role on valid credentials', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'user@test.com', password: 'secret' });
    expect(res.status).toBe(200);
    expect(res.body.access_token).toBeDefined();
    expect(res.body.role).toBe('editor');
  });

  it('returns 401 on wrong password', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'user@test.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('returns 401 on unknown email', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'nobody@test.com', password: 'x' });
    expect(res.status).toBe(401);
  });

  it('returns 400 when password is missing', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'user@test.com' });
    expect(res.status).toBe(400);
  });
});
