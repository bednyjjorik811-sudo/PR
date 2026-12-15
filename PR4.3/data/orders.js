export const statuses = { new: 'Новый', paid: 'Оплачен', cancelled: 'Отменён' };

export const orders = [
  {
    id: 1,
    number: 'INV-2026-001',
    date: '10.12.2026',
    customer: { name: 'Иван Петров', email: 'petrov@example.com' },
    status: 'paid',
    items: [
      { title: 'Стол письменный с двумя выдвижными ящиками и полкой для документов', qty: 2, price: 8500 },
      { title: 'Кресло офисное с регулируемыми подлокотниками и сетчатой спинкой', qty: 2, price: 7200 },
      { title: 'Лампа настольная', qty: 3, price: 1200 },
      { title: 'Подставка для монитора с отделением для хранения канцелярских принадлежностей', qty: 2, price: 950 },
      { title: 'Органайзер настольный', qty: 4, price: 340 },
      { title: 'Бумага для принтера А4, 500 листов', qty: 10, price: 420 },
      { title: 'Папка для документов с кольцевым механизмом и прозрачным карманом', qty: 8, price: 210 },
      { title: 'Блокнот в клетку', qty: 12, price: 155 },
      { title: 'Ручка шариковая синяя', qty: 30, price: 25 },
      { title: 'Набор цветных маркеров для магнитной доски со стираемой губкой', qty: 2, price: 480 },
      { title: 'Степлер металлический', qty: 3, price: 320 },
      { title: 'Скобы для степлера', qty: 10, price: 45 },
      { title: 'Дырокол с линейкой', qty: 2, price: 590 },
      { title: 'Калькулятор настольный с большим дисплеем и двойным питанием', qty: 2, price: 860 },
      { title: 'Ножницы канцелярские', qty: 5, price: 125 },
      { title: 'Стикеры для заметок', qty: 10, price: 85 },
      { title: 'Лоток вертикальный для сортировки входящих и исходящих документов', qty: 4, price: 530 },
      { title: 'Корзина для бумаг', qty: 2, price: 450 },
      { title: 'Доска магнитно-маркерная с алюминиевой рамой и полкой для маркеров', qty: 1, price: 3400 },
      { title: 'Магниты для доски', qty: 3, price: 150 },
      { title: 'Часы настенные', qty: 1, price: 1350 },
      { title: 'Сетевой фильтр на шесть розеток с защитой от перегрузки и кабелем 3 м', qty: 2, price: 1150 },
      { title: 'Клавиатура проводная', qty: 2, price: 1100 },
      { title: 'Мышь беспроводная', qty: 2, price: 890 },
      { title: 'Коврик для мыши с мягкой опорой для запястья и нескользящим основанием', qty: 2, price: 470 },
      { title: 'Кабель HDMI', qty: 2, price: 650 },
      { title: 'Флешка 64 ГБ', qty: 4, price: 780 },
      { title: 'Гарнитура для видеоконференций с микрофоном и регулятором громкости', qty: 2, price: 2300 },
    ],
  },
  {
    id: 2,
    number: 'INV-2026-002',
    date: '11.12.2026',
    customer: { name: 'Анна Орлова', email: 'orlova@example.com' },
    status: 'new',
    items: [
      { title: 'Ежедневник', qty: 3, price: 650 },
      { title: 'Карандаш', qty: 10, price: 30 },
    ],
  },
  {
    id: 3,
    number: 'INV-2026-003',
    date: '12.12.2026',
    customer: { name: 'Олег Смирнов', email: 'smirnov@example.com' },
    status: 'cancelled',
    items: [{ title: 'Полка настенная', qty: 2, price: 1200 }],
  },
];

export function total(order) {
  return order.items.reduce((sum, item) => sum + item.qty * item.price, 0);
}
