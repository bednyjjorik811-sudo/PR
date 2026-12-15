const request = require('supertest');
const app = require('../src/app');
const { Order, OrderItem, Product } = require('../src/models');
const { createUser, createCategory, createProduct, createOrder } = require('./helpers');

let user, product, items;

beforeEach(async () => {
  user = await createUser();
  const category = await createCategory();
  product = await createProduct(category.id);
  items = [{ productId: product.id, quantity: 3 }];
});

async function expectNoOrders() {
  expect(await Order.count()).toBe(0);
  expect(await OrderItem.count()).toBe(0);
}

test('POST /api/orders создаёт заказ, считает сумму и уменьшает остаток', async () => {
  const { body } = await request(app).post('/api/orders')
    .send({ userId: user.id, items }).expect(201);

  expect(body.success).toBe(true);
  expect(body.data.status).toBe('pending');
  expect(Number(body.data.totalAmount)).toBe(750);
  expect(body.data.items).toHaveLength(1);
  expect(body.data.items[0]).toMatchObject(items[0]);
  expect((await product.reload()).stock).toBe(7);
});

test('POST /api/orders отклоняет неизвестного пользователя', async () => {
  await request(app).post('/api/orders').send({ userId: 99999, items }).expect(400);
  await expectNoOrders();
});

test('POST /api/orders откатывает заказ при ошибке во второй позиции', async () => {
  items.push({ productId: 99999, quantity: 1 });
  await request(app).post('/api/orders').send({ userId: user.id, items }).expect(400);

  await expectNoOrders();
  expect((await product.reload()).stock).toBe(10);
});

test('GET /api/orders/:id возвращает пользователя, позиции и товары', async () => {
  const order = await createOrder(user, product);
  const { body } = await request(app).get('/api/orders/' + order.id).expect(200);

  expect(body.data.user.email).toBe(user.email);
  expect(body.data.items).toHaveLength(1);
  expect(body.data.items[0].product.sku).toBe(product.sku);
});

test('DELETE /api/orders/:id удаляет заказ и позиции, сохраняя товар', async () => {
  const order = await createOrder(user, product);
  expect(await OrderItem.count()).toBe(1);
  await request(app).delete('/api/orders/' + order.id).expect(204);

  await expectNoOrders();
  expect(await Product.count()).toBe(1);
});

test('POST /api/orders без userId возвращает 400', async () => {
  await request(app).post('/api/orders').send({ items }).expect(400);
  await expectNoOrders();
});

test('POST /api/orders не меняет остаток при нехватке товара', async () => {
  await product.update({ stock: 5 });
  items[0].quantity = 10;
  await request(app).post('/api/orders').send({ userId: user.id, items }).expect(400);

  expect((await product.reload()).stock).toBe(5);
  await expectNoOrders();
});
