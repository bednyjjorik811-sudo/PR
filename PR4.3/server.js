import express from 'express';
import { orders } from './data/orders.js';
import { streamOrderPdf } from './services/pdfService.js';
import { streamOrdersExcel } from './services/excelService.js';

const app = express();
app.use(express.static('public'));

function filterOrders(status) {
  return status ? orders.filter(order => order.status === status) : orders;
}

app.get('/api/orders', (req, res) => res.json(filterOrders(req.query.status)));

app.get('/api/orders/export/xlsx', async (req, res) => {
  const list = filterOrders(req.query.status);
  if (!list.length) return res.status(404).json({ error: 'Заказы не найдены' });

  res.attachment('orders-report.xlsx');
  await streamOrdersExcel(list, res);
});

app.param('id', (req, res, next, id) => {
  req.order = orders.find(order => String(order.id) === id);
  if (!req.order) return res.status(404).json({ error: 'Заказ не найден' });
  next();
});

app.get('/api/orders/:id', (req, res) => res.json(req.order));

app.get('/api/orders/:id/pdf', async (req, res) => {
  const type = req.query.download === '1' ? 'attachment' : 'inline';
  const url = `${req.protocol}://${req.get('host')}/api/orders/${req.order.id}`;
  res.type('pdf').set('Content-Disposition', `${type}; filename="order-${req.order.number}.pdf"`);
  await streamOrderPdf(req.order, url, res);
});

app.listen(3000, () => console.log('http://localhost:3000'));
