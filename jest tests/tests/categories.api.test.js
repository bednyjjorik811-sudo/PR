const request = require('supertest');
const app = require('../src/app');
const { Category } = require('../src/models');
const { createCategory, createProduct } = require('./helpers');

test('POST /api/categories создаёт категорию', async () => {
  const { body } = await request(app).post('/api/categories')
    .send({ name: 'Книги', slug: 'books' }).expect(201);

  expect(body.success).toBe(true);
  expect(body.data).toMatchObject({ id: expect.any(Number), slug: 'books' });
});

test('POST /api/categories возвращает 409 при повторном slug', async () => {
  const category = await createCategory();
  await request(app).post('/api/categories')
    .send({ name: 'Телефоны', slug: category.slug }).expect(409);
  expect(await Category.count()).toBe(1);
});

test('DELETE /api/categories/:id возвращает 404 для неизвестной категории', async () => {
  await request(app).delete('/api/categories/99999').expect(404);
});

test('DELETE /api/categories/:id запрещает удаление категории с товарами', async () => {
  const category = await createCategory();
  await createProduct(category.id);

  const { body } = await request(app).delete('/api/categories/' + category.id).expect(409);
  expect(body.success).toBe(false);
  expect(body.error).toMatch(/products/i);
  expect(await Category.findByPk(category.id)).not.toBeNull();
});
