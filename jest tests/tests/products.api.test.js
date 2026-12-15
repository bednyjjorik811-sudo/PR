const request = require('supertest');
const app = require('../src/app');
const { Category, Product } = require('../src/models');
const { createCategory, createProduct } = require('./helpers');

test('GET /api/products?active=false возвращает только скрытые товары', async () => {
  const category = await createCategory();
  await createProduct(category.id);
  const hidden = await createProduct(category.id, { sku: 'M-02', active: false });

  const { body } = await request(app).get('/api/products?active=false').expect(200);
  expect(body.data).toHaveLength(1);
  expect(body.data[0]).toMatchObject({ id: hidden.id, active: false });
});

test('GET /api/products?category=tech фильтрует товары по slug', async () => {
  const tech = await createCategory();
  const books = await Category.create({ name: 'Книги', slug: 'books' });
  const first = await createProduct(tech.id);
  const second = await createProduct(tech.id, { name: 'Клавиатура', sku: 'K-01' });
  await createProduct(books.id, { name: 'Учебник', sku: 'B-01' });

  const { body } = await request(app).get('/api/products?category=tech').expect(200);
  expect(body.data).toHaveLength(2);
  expect(body.data.map(product => product.id)).toEqual(expect.arrayContaining([first.id, second.id]));
  for (const product of body.data) {
    expect(product.category.slug).toBe(tech.slug);
  }
});

test('GET /api/products/:id возвращает товар с категорией', async () => {
  const category = await createCategory();
  const product = await createProduct(category.id);
  const { body } = await request(app).get('/api/products/' + product.id).expect(200);

  expect(body.data.id).toBe(product.id);
  expect(body.data.category.name).toBe(category.name);
});

test('GET /api/products/:id возвращает 404 для неизвестного товара', async () => {
  await request(app).get('/api/products/99999').expect(404);
});

test('POST /api/products возвращает 409 при повторном SKU', async () => {
  const category = await createCategory();
  const product = { name: 'Мышь', sku: 'M-01', price: 250, categoryId: category.id };

  await request(app).post('/api/products').send(product).expect(201);
  await request(app).post('/api/products').send({ ...product, name: 'Клавиатура' }).expect(409);
  expect(await Product.count()).toBe(1);
});
