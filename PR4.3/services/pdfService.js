import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { statuses, total } from '../data/orders.js';

function inWords(sum) {
  const units = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять',
    'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
    'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
  const plural = new Intl.PluralRules('ru');

  function group(n, forms, female = false) {
    const rest = n % 100;
    const digit = rest < 20 ? rest : rest % 10;
    const unit = female && digit < 3 ? ['', 'одна', 'две'][digit] : units[digit];
    return [hundreds[Math.floor(n / 100)], tens[Math.floor(rest / 10)], unit, forms[plural.select(n)]]
      .filter(Boolean).join(' ');
  }

  const thousands = Math.floor(sum / 1000);
  const prefix = thousands ? group(thousands, { one: 'тысяча', few: 'тысячи', many: 'тысяч' }, true) + ' ' : '';
  return prefix + group(sum % 1000, { one: 'рубль', few: 'рубля', many: 'рублей' });
}

export async function streamOrderPdf(order, verifyUrl, res) {
  const qr = await QRCode.toBuffer(verifyUrl, { width: 240, margin: 2 });
  const doc = new PDFDocument({ size: 'A4', margin: 40, bufferPages: true });
  doc.pipe(res);
  doc.registerFont('Regular', 'fonts/regular.ttf');
  doc.registerFont('Bold', 'fonts/bold.ttf');

  doc.font('Bold').fontSize(18).text('Счёт № ' + order.number, 40, 42);
  doc.font('Regular').fontSize(11).text('Дата: ' + order.date, 40, 78);
  doc.text('Клиент: ' + order.customer.name, 40, 96);
  doc.text('Email: ' + order.customer.email, 40, 114);
  doc.text('Статус: ' + statuses[order.status], 40, 132);
  doc.image(qr, 455, 36, { width: 100 });
  doc.fontSize(9).text('Проверить заказ', 450, 138, { width: 110, align: 'center' });

  const widths = [30, 250, 55, 85, 95];
  const bottom = doc.page.height - 60;
  const money = value => value.toLocaleString('ru-RU', { minimumFractionDigits: 2 });
  let y = 168;

  function row(values, height, color) {
    if (color) doc.rect(40, y, 515, height).fill(color);
    let x = 40;
    values.forEach((value, i) => {
      doc.fillColor('#222').text(String(value), x + 6, y + 7, {
        width: widths[i] - 12,
        align: i < 2 ? 'left' : 'right',
      });
      x += widths[i];
    });
    y += height;
    doc.moveTo(40, y).lineTo(555, y).strokeColor('#cccccc').stroke();
  }

  function header() {
    doc.font('Bold').fontSize(10);
    row(['№', 'Наименование', 'Кол-во', 'Цена', 'Сумма'], 27, '#dce4ed');
    doc.font('Regular').fontSize(10);
  }

  header();
  order.items.forEach(({ title, qty, price }, i) => {
    const height = doc.heightOfString(title, { width: widths[1] - 12 }) + 15;
    if (y + height > bottom) {
      doc.addPage();
      y = 40;
      header();
    }
    row([i + 1, title, qty, money(price), money(qty * price)], height, i % 2 ? '#f4f6f8' : null);
  });

  if (y + 90 > bottom) {
    doc.addPage();
    y = 40;
  }
  const sum = total(order);
  doc.font('Bold').fontSize(16).text('Итого: ' + money(sum) + ' руб.', 40, y + 18);
  doc.fontSize(12).text(inWords(sum), 40, y + 45, { width: 515 });

  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const label = `Страница ${i + 1} из ${count}`;
    doc.font('Regular').fontSize(9).fillColor('#555');
    doc.text(label, (doc.page.width - doc.widthOfString(label)) / 2, doc.page.height - 30, { lineBreak: false });
  }
  doc.end();
}
