const request = require('supertest');

jest.mock('../middleware/auth', () => ({
  protect: (_req, _res, next) => next(),
  authorize: () => (_req, _res, next) => next(),
}));

jest.mock('../services/inventoryService', () => ({
  createMovement: jest.fn().mockResolvedValue({ ok: true, tx: { id: 1 } }),
}));

const app = require('../app');

describe('Inventory Transactions API', () => {
  it('should create an inventory adjustment', async () => {
    const res = await request(app)
      .post('/api/v1/inventory-transactions')
      .send({ productId: 1, type: 'adjust', quantity: 10, reason: 'test' });
    expect([200,201]).toContain(res.statusCode);
    expect(res.body.success).toBe(true);
  });
});