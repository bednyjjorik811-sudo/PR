const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('offline-tracker-db', 1);
  request.onupgradeneeded = () => {
    const db = request.result;
    db.createObjectStore('tasks', { keyPath: 'id' });
    db.createObjectStore('outbox', { keyPath: 'opId', autoIncrement: true });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function runStore(names, mode, action) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const stores = Array.isArray(names) ? names : [names];
    const tx = db.transaction(stores, mode);
    const request = action(...stores.map(name => tx.objectStore(name)));
    tx.oncomplete = () => resolve(request?.result);
    tx.onabort = () => reject(tx.error);
  });
}

export const getAllTasks = () => runStore('tasks', 'readonly', store => store.getAll());
export const putTask = task => runStore('tasks', 'readwrite', store => store.put(task));
export const deleteTaskLocal = id => runStore('tasks', 'readwrite', store => store.delete(id));
export const getOutbox = () => runStore('outbox', 'readonly', store => store.getAll());
export const enqueueOp = op => runStore('outbox', 'readwrite', store => store.add(op));
export const removeOp = id => runStore('outbox', 'readwrite', store => store.delete(id));
export const updateOp = op => runStore('outbox', 'readwrite', store => store.put(op));

export function saveChange(type, task) {
  return runStore(['tasks', 'outbox'], 'readwrite', (tasks, outbox) => {
    if (type === 'DELETE') tasks.delete(task.id);
    else tasks.put({ ...task, syncStatus: 'pending' });

    outbox.add({
      type,
      taskId: task.id,
      payload: type === 'DELETE' ? null : task,
      createdAt: Date.now(),
      retries: 0,
    });
  });
}

export function finishOp(op) {
  return runStore(['tasks', 'outbox'], 'readwrite', (tasks, outbox) => {
    outbox.delete(op.opId);
    outbox.getAll().onsuccess = event => {
      if (event.target.result.some(item => item.taskId === op.taskId)) return;
      tasks.get(op.taskId).onsuccess = event => {
        const task = event.target.result;
        if (task) tasks.put({ ...task, syncStatus: 'synced' });
      };
    };
  });
}

export function replaceAllSyncedTasks(serverTasks) {
  return runStore(['tasks', 'outbox'], 'readwrite', (tasks, outbox) => {
    outbox.getAll().onsuccess = event => {
      const pending = new Set(event.target.result.map(op => op.taskId));
      tasks.getAll().onsuccess = event => {
        for (const task of event.target.result) {
          if (task.syncStatus === 'pending') pending.add(task.id);
          else tasks.delete(task.id);
        }
        for (const task of serverTasks) {
          if (!pending.has(task.id)) tasks.put({ ...task, syncStatus: 'synced' });
        }
      };
    };
  });
}
