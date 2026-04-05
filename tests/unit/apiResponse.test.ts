import { ApiResponse, PaginationMeta } from '../../src/shared/responses/ApiResponse';

// ──────────────────────────────────────────────────
// ApiResponse Unit Tests
// ──────────────────────────────────────────────────

// Mock Express Response
function createMockResponse() {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  return res;
}

describe('ApiResponse', () => {
  describe('success', () => {
    it('should return a success response with default status 200', () => {
      const res = createMockResponse();
      const data = { id: '1', name: 'Test' };

      ApiResponse.success(res, data, 'Fetched successfully');

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        statusCode: 200,
        message: 'Fetched successfully',
        data,
      });
    });

    it('should accept custom status code', () => {
      const res = createMockResponse();
      ApiResponse.success(res, null, 'OK', 202);
      expect(res.status).toHaveBeenCalledWith(202);
    });
  });

  describe('created', () => {
    it('should return 201 response', () => {
      const res = createMockResponse();
      const data = { id: '1' };

      ApiResponse.created(res, data);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        statusCode: 201,
        message: 'Resource created successfully',
        data,
      });
    });
  });

  describe('paginated', () => {
    it('should return paginated response with meta', () => {
      const res = createMockResponse();
      const data = [{ id: '1' }, { id: '2' }];
      const meta: PaginationMeta = {
        page: 1,
        limit: 10,
        total: 50,
        totalPages: 5,
        hasNextPage: true,
        hasPrevPage: false,
      };

      ApiResponse.paginated(res, data, meta);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        statusCode: 200,
        message: 'Success',
        data,
        meta,
      });
    });
  });

  describe('noContent', () => {
    it('should return 204 with no body', () => {
      const res = createMockResponse();
      ApiResponse.noContent(res);
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.send).toHaveBeenCalled();
    });
  });

  describe('error', () => {
    it('should return error response', () => {
      const res = createMockResponse();
      const errors = [{ field: 'email', message: 'Required' }];

      ApiResponse.error(res, 'Validation failed', 422, errors);

      expect(res.status).toHaveBeenCalledWith(422);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          statusCode: 422,
          message: 'Validation failed',
          errors,
        }),
      );
    });

    it('should not include stack in production', () => {
      const res = createMockResponse();
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      ApiResponse.error(res, 'Error', 500, undefined, 'stack trace');

      const call = res.json.mock.calls[0][0];
      expect(call.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });

    it('should include stack in development', () => {
      const res = createMockResponse();
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      ApiResponse.error(res, 'Error', 500, undefined, 'stack trace here');

      const call = res.json.mock.calls[0][0];
      expect(call.stack).toBe('stack trace here');

      process.env.NODE_ENV = originalEnv;
    });
  });
});
