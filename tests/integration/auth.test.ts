import request from 'supertest';
import app from '../../src/app';

// ──────────────────────────────────────────────────
// Auth Integration Tests
// ──────────────────────────────────────────────────

describe('Auth API', () => {
  const API = '/api/v1/auth';

  describe('POST /auth/register', () => {
    it('should return 422 for missing required fields', async () => {
      const res = await request(app).post(`${API}/register`).send({});

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
      expect(res.body.errors.length).toBeGreaterThan(0);
    });

    it('should return 422 for invalid email', async () => {
      const res = await request(app).post(`${API}/register`).send({
        email: 'not-valid',
        password: 'StrongP@ss1',
        firstName: 'Test',
        lastName: 'User',
      });

      expect(res.status).toBe(422);
      expect(res.body.errors.some((e: any) => e.field === 'email')).toBe(true);
    });

    it('should return 422 for weak password', async () => {
      const res = await request(app).post(`${API}/register`).send({
        email: 'test@example.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User',
      });

      expect(res.status).toBe(422);
    });
  });

  describe('POST /auth/login', () => {
    it('should return 422 for missing credentials', async () => {
      const res = await request(app).post(`${API}/login`).send({});

      expect(res.status).toBe(422);
    });

    it('should return 401 for invalid credentials', async () => {
      const res = await request(app).post(`${API}/login`).send({
        email: 'nonexistent@example.com',
        password: 'WrongP@ss1',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /auth/me', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get(`${API}/me`);

      expect(res.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app)
        .get(`${API}/me`)
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('should return 422 without refresh token', async () => {
      const res = await request(app).post(`${API}/refresh`).send({});

      expect(res.status).toBe(422);
    });

    it('should return 401 with invalid refresh token', async () => {
      const res = await request(app).post(`${API}/refresh`).send({
        refreshToken: 'invalid-token',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/change-password', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).post(`${API}/change-password`).send({
        currentPassword: 'Old@Pass1',
        newPassword: 'New@Pass1',
        confirmPassword: 'New@Pass1',
      });

      expect(res.status).toBe(401);
    });
  });
});
