import { getOutbox, updateOp, finishOp, replaceAllSyncedTasks } from './db.js';

let isSyncing = false;
let repeat = false;

async function sendOperation(op) {
  const methods = { CREATE: 'POST', UPDATE: 'PATCH', DELETE: 'DELETE' };
  const url = op.type === 'CREATE' ? '/api/tasks' : '/api/tasks/' + op.taskId;
  return fetch(url, {
    method: methods[op.type],
    headers: { 'Content-Type': 'application/json' },
    body: op.payload ? JSON.stringify(op.payload) : null,
  });
}

export async function syncOutbox(render, log) {
  if (!navigator.onLine) return;
  if (isSyncing) {
    repeat = true;
    return;
  }

  isSyncing = true;
  let sent = 0;
  try {
    do {
      repeat = false;
      const queue = await getOutbox();
      for (const op of queue) {
        const response = await sendOperation(op).catch(() => null);
        if (!response || response.status >= 500) {
          op.retries++;
          op.lastAttemptAt = Date.now();
          await updateOp(op);
          log('Сервер недоступен. Очередь сохранена.');
          return;
        }
        if (!response.ok) {
          log(`Ошибка ${response.status} при отправке ${op.type}`);
          return;
        }

        await finishOp(op);
        sent++;
        await render();
      }

      const response = await fetch('/api/tasks');
      if (!response.ok) throw new Error();
      await replaceAllSyncedTasks(await response.json());
      await render();
    } while (repeat);
    log(`Синхронизация завершена. Отправлено операций: ${sent}`);
  } catch {
    log('Не удалось обновить список задач');
  } finally {
    isSyncing = false;
  }
}
