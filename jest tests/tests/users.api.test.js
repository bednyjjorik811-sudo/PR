const request = require('supertest');
const app = require('../src/app');
const { User } = require('../src/models');
const { createUser, createCategory, createProduct, createOrder } = require('./helpers');

test('POST /api/users по умолчанию назначает роль customer', async () => {
  const { body } = await request(app).post('/api/users')
    .send({ name: 'Анна', email: 'anna@example.com' }).expect(201);

  expect(body.success).toBe(true);
  expect(body.data.role).toBe('customer');
});

test('POST /api/users сохраняет роль admin', async () => {
  const { body } = await request(app).post('/api/users')
    .send({ name: 'Анна', email: 'anna@example.com', role: 'admin' }).expect(201);

  expect(body.data.role).toBe('admin');
  expect((await User.findByPk(body.data.id)).role).toBe('admin');
});

test('GET /api/users/:id возвращает заказы с позициями', async () => {
  const user = await createUser();
  const category = await createCategory();
  const product = await createProduct(category.id);
  await createOrder(user, product);
  await createOrder(user, product);

  const { body } = await request(app).get('/api/users/' + user.id).expect(200);
  expect(body.data.id).toBe(user.id);
  expect(body.data.orders).toHaveLength(2);
  for (const order of body.data.orders) {
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toMatchObject({ productId: product.id, quantity: 2 });
  }
});

test('GET /api/users/:id возвращает 404 для неизвестного пользователя', async () => {
  const { body } = await request(app).get('/api/users/99999').expect(404);
  expect(body.success).toBe(false);
});

test('DELETE /api/users/:id удаляет пользователя', async () => {
  const user = await createUser();
  await request(app).delete('/api/users/' + user.id).expect(204);
  expect(await User.findByPk(user.id)).toBeNull();
});
