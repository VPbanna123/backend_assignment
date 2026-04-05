import request from 'supertest';
import app from '../../src/app';

// ──────────────────────────────────────────────────
// Dashboard API Integration Tests
// ──────────────────────────────────────────────────

describe('Dashboard API', () => {
  const API = '/api/v1/dashboard';

  describe('GET /dashboard/summary', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(`${API}/summary`);
      expect(res.status).toBe(401);
    });
  });

  describe('GET /dashboard/category-breakdown', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(`${API}/category-breakdown`);
      expect(res.status).toBe(401);
    });
  });

  describe('GET /dashboard/monthly-trends', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(`${API}/monthly-trends`);
      expect(res.status).toBe(401);
    });
  });

  describe('GET /dashboard/recent-activity', () => {
    it('should return 401 without authentication', async () => {
      const res = await request(app).get(`${API}/recent-activity`);
      expect(res.status).toBe(401);
    });
  });
});

// ──────────────────────────────────────────────────
// Health Check & General Tests
// ──────────────────────────────────────────────────

describe('General API', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('running');
      expect(res.body.timestamp).toBeDefined();
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/v1/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Route not found');
    });
  });

  describe('API docs', () => {
    it('should serve swagger JSON', async () => {
      const res = await request(app).get('/api/docs.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.0');
      expect(res.body.info.title).toContain('Zorvyn');
    });
  });
});
