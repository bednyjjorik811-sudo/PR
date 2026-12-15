import ExcelJS from 'exceljs';
import { statuses, total } from '../data/orders.js';

function autoFitColumns(sheet) {
  sheet.columns.forEach(column => {
    let width = 10;
    column.eachCell(cell => {
      width = Math.max(width, cell.text.length + 5);
    });
    column.width = Math.min(width, 50);
  });
}

function format(sheet, last, prices) {
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = `A1:${last}${sheet.rowCount - 1}`;
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF324960' } };
  header.height = 24;
  sheet.lastRow.font = { bold: true };
  const border = { style: 'thin', color: { argb: 'FFB7C3CE' } };
  sheet.eachRow(row => row.eachCell(cell => {
    cell.border = { top: border, bottom: border, left: border, right: border };
    cell.alignment = { vertical: 'middle', wrapText: true };
  }));
  autoFitColumns(sheet);
  for (const key of prices) {
    const column = sheet.getColumn(key);
    column.numFmt = '#,##0.00 "₽"';
    column.width = Math.max(column.width, 17);
  }
}

export async function streamOrdersExcel(orders, res) {
  const book = new ExcelJS.Workbook();
  const summary = book.addWorksheet('Сводка по заказам');
  const details = book.addWorksheet('Детализация позиций');
  summary.addRow(['Номер', 'Дата', 'Клиент', 'Статус', 'Позиции', 'Итоговая сумма']);
  details.addRow(['№ заказа', 'Наименование', 'Кол-во', 'Цена', 'Сумма']);

  let amount = 0;
  for (const order of orders) {
    const first = details.rowCount + 1;
    for (const { title, qty, price } of order.items) {
      const i = details.rowCount + 1;
      const row = details.addRow([order.number, title, qty, price, { formula: `C${i}*D${i}`, result: qty * price }]);
      if (title.length > 45) row.height = 42;
    }
    const sum = total(order);
    amount += sum;
    summary.addRow([order.number, order.date, order.customer.name, statuses[order.status], order.items.length,
      { formula: `SUM('Детализация позиций'!E${first}:E${details.rowCount})`, result: sum }]);
  }

  const end = summary.rowCount;
  summary.addRow(['Итого', '', 'Заказов', { formula: `COUNTA(A2:A${end})`, result: orders.length },
    { formula: `SUM(E2:E${end})`, result: details.rowCount - 1 },
    { formula: `SUM(F2:F${end})`, result: amount }]);
  details.addRow(['Итого', '', '', '', { formula: `SUM(E2:E${details.rowCount})`, result: amount }]);

  format(summary, 'F', ['F']);
  format(details, 'E', ['D', 'E']);
  await book.xlsx.write(res);
  res.end();
}
