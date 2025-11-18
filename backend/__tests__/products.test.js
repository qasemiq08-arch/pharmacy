const request = require('supertest');
const app = require('../app');

jest.mock('../repositories/productsRepo', () => ({
  list: jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 }),
}));

// Increase timeout for this test suite
jest.setTimeout(30000);

describe('Product API', () => {

  it('should get all products', async () => {
    const res = await request(app).get('/api/v1/products');
    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});