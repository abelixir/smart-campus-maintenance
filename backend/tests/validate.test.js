const express = require('express');
const request = require('supertest');
const { body } = require('express-validator');
const validate = require('../src/middleware/validate');

const app = express();
app.use(express.json());
app.post(
  '/complaints',
  validate([
    body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
    body('severity').optional().isInt({ min: 1, max: 5 }).withMessage('severity must be a whole number from 1 to 5'),
  ]),
  (req, res) => res.json({ ok: true })
);

describe('validate middleware', () => {
  test('rejects invalid input with a 400 and a clear message', async () => {
    const res = await request(app).post('/complaints').send({ title: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Title must be at least 3 characters');
  });

  test('rejects an out-of-range rating', async () => {
    const res = await request(app).post('/complaints').send({ title: 'Broken door', severity: 9 });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('severity');
  });

  test('lets valid input through', async () => {
    const res = await request(app).post('/complaints').send({ title: 'Broken door', severity: 4 });
    expect(res.status).toBe(200);
  });
});