import request from 'supertest';
import app from '../../src/app';

// ──────────────────────────────────────────────────
// User API Integration Tests
// ──────────────────────────────────────────────────

describe('User API', () => {
  const API = '/api/v1/users';

  describe('GET /users', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(API);
      expect(res.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app)
        .get(API)
        .set('Authorization', 'Bearer invalid');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /users', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).post(API).send({
        email: 'new@test.com',
        password: 'Test@123',
        firstName: 'New',
        lastName: 'User',
        role: 'VIEWER',
      });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /users/:id', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(`${API}/550e8400-e29b-41d4-a716-446655440000`);
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /users/:id/status', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app)
        .patch(`${API}/550e8400-e29b-41d4-a716-446655440000/status`)
        .send({ status: 'INACTIVE' });
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app)
        .delete(`${API}/550e8400-e29b-41d4-a716-446655440000`);
      expect(res.status).toBe(401);
    });
  });
});
