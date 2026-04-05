import request from 'supertest';
import app from '../../src/app';

// ──────────────────────────────────────────────────
// Financial Record API Integration Tests
// ──────────────────────────────────────────────────

describe('Record API', () => {
  const API = '/api/v1/records';

  describe('GET /records', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(API);
      expect(res.status).toBe(401);
    });
  });

  describe('POST /records', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).post(API).send({
        amount: 5000,
        type: 'INCOME',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        date: '2026-04-01',
      });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /records/:id', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(
        `${API}/550e8400-e29b-41d4-a716-446655440000`,
      );
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /records/:id', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app)
        .patch(`${API}/550e8400-e29b-41d4-a716-446655440000`)
        .send({ amount: 6000 });
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /records/:id', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).delete(
        `${API}/550e8400-e29b-41d4-a716-446655440000`,
      );
      expect(res.status).toBe(401);
    });
  });
});

// ──────────────────────────────────────────────────
// Category API Integration Tests
// ──────────────────────────────────────────────────

describe('Category API', () => {
  const API = '/api/v1/categories';

  describe('GET /categories', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(API);
      expect(res.status).toBe(401);
    });
  });

  describe('POST /categories', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).post(API).send({
        name: 'New Category',
        type: 'BOTH',
      });
      expect(res.status).toBe(401);
    });
  });
});
