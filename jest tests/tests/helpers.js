const { User, Category, Product, Order, OrderItem } = require('../src/models');

function createUser() {
  return User.create({ name: 'Иван', email: 'ivan@example.com' });
}

function createCategory() {
  return Category.create({ name: 'Техника', slug: 'tech' });
}

function createProduct(categoryId, fields = {}) {
  return Product.create({
    name: 'Мышь',
    sku: 'M-01',
    price: 250,
    stock: 10,
    categoryId,
    ...fields,
  });
}

async function createOrder(user, product) {
  const order = await Order.create({ userId: user.id, totalAmount: product.price * 2 });
  await OrderItem.create({
    orderId: order.id,
    productId: product.id,
    quantity: 2,
    unitPrice: product.price,
  });
  return order;
}

module.exports = { createUser, createCategory, createProduct, createOrder };
