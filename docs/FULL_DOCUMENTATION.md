# Debugging Timeline Tool - Повна Документація

## 📚 Зміст

1. [Огляд інструменту](#огляд-інструменту)
2. [Архітектура системи](#архітектура-системи)
3. [Core Модуль - Детальне пояснення](#core-модуль---детальне-пояснення)
   - [Tracker - Центральний диспетчер](#tracker---центральний-диспетчер)
   - [EventRecorder - Запис подій](#eventrecorder---запис-подій)
   - [PlaybackEngine - Відтворення](#playbackengine---відтворення)
4. [Auto-Tracking - Автоматичне відстеження](#auto-tracking---автоматичне-відстеження)
   - [Fetch Tracking](#fetch-tracking)
   - [Error Tracking](#error-tracking)
   - [Async Operations Tracking](#async-operations-tracking)
   - [State Tracking](#state-tracking)
   - [Function Tracking](#function-tracking)
5. [Утиліти](#утиліти)
6. [UI Компоненти](#ui-компоненти)
7. [Хуки](#хуки)
8. [Приклади використання](#приклади-використання)
9. [API Довідник](#api-довідник)

---

## 🎯 Огляд інструменту

**Debugging Timeline Tool** - це професійний інструмент для запису та аналізу runtime-подій у JavaScript-додатках. Він автоматично відстежує всі асинхронні операції, API-запити, помилки та зміни стану, надаючи можливість переглядати їх у вигляді інтерактивного таймлайну.

### Ключові можливості:

- **Автоматичний запис подій** - без необхідності ручного інструментування коду
- **Інтерактивний таймлайн** - візуалізація подій з можливістю play/pause/seek
- **Аналіз помилок** - автоматичне виявлення причин помилок
- **Експорт/Імпорт** - збереження сесій для подальшого аналізу
- **Statistics** - детальна статистика по всіх типах подій
- **Virtual Scrolling** - продуктивна робота з 10,000+ подіями

### Для чого це потрібно?

Уявіть ситуацію: ваш додаток раптово починає видавати помилку, але ви не знаєте, що її спричинило. Може це був невдалий API-запит? Може стан змінився некоректно? Може це каскад помилок від попереднього збою?

**Debugging Timeline Tool** відповідає на ці питання, записуючи **все** що відбувається у вашому додатку, і надає інструменти для аналізу причинно-наслідкових зв'язків між подіями.

---

## 🏗 Архітектура системи

```
┌─────────────────────────────────────────────────────────────┐
│                     UI Layer (React)                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐  │
│  │  Timeline│ │EventList │ │  Details │ │  Statistics  │  │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   AutoTracker (API Layer)                   │
│  - tracking functions                                │
│  - Configuration management                                 │
│  - Public API                                               │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Core Layer                             │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  Tracker   │  │EventRecorder │  │ PlaybackEngine   │   │
│  │  (Central) │  │  (Legacy)    │  │ (Replay system)  │   │
│  └────────────┘  └──────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Patching Layer                            │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐ │
│  │ Fetch  │ │ Errors │ │ Async  │ │ State  │ │ Function │ │
│  └────────┘ └────────┘ └────────┘ └────────┘ └──────────┘ │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Utilities Layer                           │
│  ┌──────────────┐ ┌────────────┐ ┌──────────────┐         │
│  │CircularBuffer│ │ Serialize  │ │EventAnalysis │         │
│  └──────────────┘ └────────────┘ └──────────────┘         │
└─────────────────────────────────────────────────────────────┘
```

### Потік даних:

```
Browser Events → Patches → Tracker → CircularBuffer → Subscribers → UI
                                                              ↓
                                                    EventDetails/Analysis
```

---

## 🔧 Core Модуль - Детальне пояснення

### Tracker - Центральний диспетчер

**Розташування:** `core/tracker.ts`

**Призначення:** `Tracker` - це серце системи. Він відповідає за:
- Зберігання всіх подій у пам'яті
- Сповіщення підписників про нові події
- Надання API для отримання подій
- Експорт/Імпорт даних
- Статистику

#### Як це працює:

```typescript
// 1. Створення Tracker (вже створено як singleton)
const tracker = new Tracker({
  maxEvents: 10000,      // Максимальна кількість подій (circular buffer)
  throttleMs: 16,        // Throttle для сповіщень (~60fps)
  enableRateLimiting: true,
  rateLimitMax: 100,     // Макс подій на тип за 1 секунду
  rateLimitWindow: 1000, // Часове вікно (1 секунда)
});
```

#### Основні методи:

##### `enable()` / `disable()`

Вмикає/вимикає запис подій. Коли tracker вимкнений, `logEvent()` повертає `null`.

```typescript
tracker.enable();  // Почати запис
tracker.disable(); // Зупинити запис
tracker.isEnabled(); // boolean
```

##### `logEvent(type, payload, metadata)`

Головний метод для запису подій. Викликається всіма patch-модулями.

**Параметри:**
- `type: EventType` - тип події (`state`, `function`, `api`, `error`, `async`)
- `payload: Record<string, unknown>` - дані події (автоматично серіалізуються)
- `metadata?: RuntimeEvent["metadata"]` - додаткові метадані

**Приклад використання:**

```typescript
// Приклад запису API запиту
tracker.logEvent(
  "api",
  {
    operation: "fetch",
    url: "https://api.example.com/users",
    method: "GET",
    status: 200,
    duration: 145,
  },
  {
    source: "fetch",
    duration: 145,
    severity: "info",
  }
);
```

**Що відбувається всередині:**

1. **Перевірка стану:** Якщо tracker вимкнений → повертає `null`
2. **Rate limiting:** Перевіряє, чи не перевищено ліміт подій цього типу
3. **Створення об'єкта події:**
   ```typescript
   const event: RuntimeEvent = {
     id: generateUid(),           // Унікальний ID
     timestamp: Date.now(),       // Час створення
     type,                        // Тип події
     payload: safeSerialize(payload), // Безпечна серіалізація
     metadata,                    // Метадані
   };
   ```
4. **Збереження:** Подія додається у `CircularBuffer`
5. **Сповіщення:** Асинхронне сповіщення всіх підписників (з throttle)

##### `subscribe(callback)`

Підписка на нові події. Повертає функцію для відписки.

```typescript
const unsubscribe = tracker.subscribe((event) => {
  console.log("New event:", event.type, event.payload);
});

// Пізніше, для відписки:
unsubscribe();
```

**Важливо:** Сповіщення throttle-яться (16ms за замовчуванням), щоб уникнути проблем з продуктивністю при великій кількості подій.

##### `getEvents()` / `getEventsByType()` / `getEventAt()`

Методи для отримання подій:

```typescript
// Отримати всі події
const allEvents = tracker.getEvents();

// Отримати події конкретного типу
const errors = tracker.getEventsByType("error");
const apiCalls = tracker.getEventsByType("api");

// Отримати подію за індексом
const firstEvent = tracker.getEventAt(0);
```

##### `export()` / `import(json)`

Експорт та імпорт таймлайну:

```typescript
// Експорт
const json = tracker.export();
// Результат:
// {
//   "events": [...],
//   "metadata": {
//     "exportedAt": "2024-01-01T12:00:00.000Z",
//     "totalEvents": 150,
//     "counts": { "api": 50, "error": 5, ... }
//   }
// }

// Імпорт
tracker.import(json);
```

##### `getStats()`

Отримання статистики:

```typescript
const stats = tracker.getStats();
// {
//   totalEvents: 150,
//   eventsPerType: {
//     state: 45,
//     function: 20,
//     api: 50,
//     error: 5,
//     async: 30
//   },
//   uptime: 120000,          // ms від початку сесії
//   eventsPerSecond: 1.25    // середня кількість подій/сек
// }
```

#### Circular Buffer - Ефективне зберігання

`Tracker` використовує `CircularBuffer` для зберігання подій. Це означає:

- **Фіксований розмір** (за замовчуванням 10,000 подій)
- **Автоматичне перезаписування** найстаріших подій при заповненні
- **O(1) операції** додавання та отримання
- **Мінімальне використання пам'яті**

```typescript
// Приклад роботи CircularBuffer
const buffer = new CircularBuffer(5);

buffer.push("A"); // [A]
buffer.push("B"); // [A, B]
buffer.push("C"); // [A, B, C]
buffer.push("D"); // [A, B, C, D]
buffer.push("E"); // [A, B, C, D, E] - заповнено
buffer.push("F"); // [F, B, C, D, E] - A перезаписано!

buffer.getAll(); // [F, B, C, D, E]
buffer.getSize(); // 5
```

---

### EventRecorder - Запис подій

**Розташування:** `core/EventRecorder.ts`

**Призначення:** Legacy-компонент для запису подій. Більшість функціоналу перенесено в `Tracker`, але `EventRecorder` все ще використовується для:
- Зберігання snapshot'ів стану
- Відтворення стану на конкретний момент часу
- Базового запису подій

#### Основні методи:

##### `start()` / `stop()`

```typescript
recorder.start();  // Почати запис, перехопити fetch та помилки
recorder.stop();   // Зупинити запис, відновити оригінальні функції
```

##### `recordStateChange(name, prevState, nextState)`

Запис зміни стану:

```typescript
recorder.recordStateChange("user.count", 5, 6);
// Створює подію:
// {
//   type: "state",
//   payload: { name: "user.count", prevState: 5, nextState: 6 }
// }
```

##### `getStateAt(timestamp)`

Отримання стану на конкретний момент часу:

```typescript
const state = recorder.getStateAt(1709312345678);
// Повертає останній snapshot перед вказаним timestamp
```

---

### PlaybackEngine - Відтворення

**Розташування:** `core/PlaybackEngine.ts`

**Призначення:** Відтворення записаних подій у реальному часі з можливістю:
- Play/Pause/Stop
- Seek до конкретної події
- Зміна швидкості відтворення
- Обробка natural delays між подіями

#### Як це працює:

```typescript
const playback = new PlaybackEngine(recorder);

// Почати відтворення
playback.play({
  speed: 1.0,      // 1x швидкість
  onEvent: (event) => {
    console.log("Playing event:", event);
  },
  onComplete: () => {
    console.log("Playback complete");
  }
});

// Пауза
playback.pause();

// Перейти до конкретної події
playback.seek(50);  // 50-та подія

// Змінити швидкість
playback.setSpeed(2.0);  // 2x швидше
```

#### Розрахунок затримок:

`PlaybackEngine` намагається відтворити події з тими ж інтервалами, з якими вони відбувалися:

```typescript
// Якщо події відбулися з інтервалом 500ms
// При 1x швидкості: затримка = 500ms
// При 2x швидкості: затримка = 250ms
// При 0.5x швидкості: затримка = 1000ms

private calculateDelay(events: DebugEvent[]): number {
  const currentEvent = events[this.currentIndex - 1];
  const nextEvent = events[this.currentIndex];
  
  const naturalDelay = nextEvent.timestamp - currentEvent.timestamp;
  const cappedDelay = Math.min(naturalDelay, 2000); // Макс 2 секунди
  
  return Math.max(cappedDelay / this.speed, 50); // Мін 50ms
}
```

---

## 🚀 Auto-Tracking - Автоматичне відстеження

### Fetch Tracking

**Розташування:** `core/patches/fetch.ts`

**Призначення:** Автоматичне перехоплення всіх `fetch()` запитів для запису:
- URL та метод запиту
- Статус відповіді
- Тривалість запиту
- Помилки мережі

#### Як це працює:

```typescript
// 1. Patching fetch
function patchFetch(tracker: Tracker): () => void {
  const originalFetch = window.fetch;
  
  window.fetch = async function(input, init) {
    const startTime = performance.now();
    const url = extractUrl(input);
    const method = init?.method || "GET";
    
    try {
      // Виклик оригінального fetch
      const response = await originalFetch(input, init);
      const duration = performance.now() - startTime;
      
      // Запис успішного запиту
      tracker.logEvent("api", {
        operation: "fetch",
        url,
        method,
        status: response.status,
        duration: Math.round(duration),
        ok: response.ok,
      });
      
      return response;
    } catch (error) {
      // Запис помилки
      tracker.logEvent("error", {
        operation: "fetch",
        url,
        method,
        error: error.message,
      });
      throw error;
    }
  };
  
  // Повертає функцію для unpatch
  return () => {
    window.fetch = originalFetch;
  };
}
```

#### Приклад використання:

```typescript
import autoTracker from 'debug-timeline-tool/core';

autoTracker.enable();

// Тепер цей запит автоматично записується
const response = await fetch('https://api.example.com/users');
const data = await response.json();

// У таймлайні з'явиться подія:
// {
//   type: "api",
//   payload: {
//     url: "https://api.example.com/users",
//     method: "GET",
//     status: 200,
//     duration: 145,
//     ok: true
//   }
// }
```

#### Що записується:

| Поле | Опис | Приклад |
|------|------|---------|
| `operation` | Тип операції | `"fetch"` |
| `url` | URL запиту | `"https://api.example.com/users"` |
| `method` | HTTP метод | `"GET"`, `"POST"` |
| `status` | HTTP статус | `200`, `404`, `500` |
| `statusText` | Текст статусу | `"OK"`, `"Not Found"` |
| `duration` | Тривалість (ms) | `145` |
| `ok` | Чи успішний запит | `true`, `false` |
| `contentType` | Тип контенту | `"application/json"` |
| `contentLength` | Розмір відповіді | `"1234"` |

---

### Error Tracking

**Розташування:** `core/patches/errors.ts`

**Призначення:** Перехоплення глобальних помилок та unhandled promise rejection.

#### Як це працює:

```typescript
function patchErrors(tracker: Tracker): () => void {
  // 1. Global error handler
  window.addEventListener("error", (event) => {
    tracker.logEvent("error", {
      source: "global_error",
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error ? {
        name: event.error.name,
        message: event.error.message,
        stack: event.error.stack,
      } : null,
    });
  });
  
  // 2. Unhandled promise rejection handler
  window.addEventListener("unhandledrejection", (event) => {
    tracker.logEvent("error", {
      source: "unhandledrejection",
      reason: event.reason instanceof Error
        ? {
            name: event.reason.name,
            message: event.reason.message,
            stack: event.reason.stack,
          }
        : String(event.reason),
    });
  });
  
  // Return unpatch function
  return () => {
    window.removeEventListener("error", ...);
    window.removeEventListener("unhandledrejection", ...);
  };
}
```

#### Приклади перехоплюваних помилок:

```typescript
// 1. Глобальна помилка
throw new Error("Something went wrong!");
// Записується: { source: "global_error", message: "Something went wrong!" }

// 2. Unhandled Promise rejection
Promise.reject(new Error("Async error"));
// Записується: { source: "unhandledrejection", reason: {...} }

// 3. Помилка в setTimeout
setTimeout(() => {
  throw new Error("Timeout error");
}, 1000);
// Записується як global error
```

---

### Async Operations Tracking

**Розташування:** `core/patches/async.ts`

**Призначення:** Відстеження асинхронних операцій:
- `setTimeout` / `setInterval`
- `Promise` створення та виконання
- `MutationObserver`

#### setTimeout/setInterval Tracking:

```typescript
// Patching setTimeout
const originalSetTimeout = window.setTimeout;
window.setTimeout = function(callback, delay, ...args) {
  const timerId = originalSetTimeout(callback, delay, ...args);
  
  // Запис створення таймера
  tracker.logEvent("async", {
    operation: "setTimeout",
    timerId,
    delay: delay || 0,
    callback: callback.name ? `[Function: ${callback.name}]` : "anonymous",
  });
  
  return timerId;
};

// Patching clearTimeout
const originalClearTimeout = window.clearTimeout;
window.clearTimeout = function(timerId) {
  // Запис скасування таймера
  tracker.logEvent("async", {
    operation: "clearTimeout",
    timerId,
  });
  return originalClearTimeout(timerId);
};
```

#### Promise Tracking:

```typescript
// Patching Promise constructor
const originalPromise = Promise;

const TrackedPromise = function(executor) {
  const promiseId = generateId();
  
  // Запис створення Promise
  tracker.logEvent("async", {
    operation: "promise_created",
    promiseId,
  });
  
  return new originalPromise((resolve, reject) => {
    try {
      executor(
        (value) => {
          // Запис успішного виконання
          tracker.logEvent("async", {
            operation: "promise_resolved",
            promiseId,
          });
          resolve(value);
        },
        (reason) => {
          // Запис помилки
          tracker.logEvent("error", {
            operation: "promise_rejected",
            promiseId,
            reason: reason.message,
          });
          reject(reason);
        }
      );
    } catch (error) {
      // Помилка в executor
      tracker.logEvent("error", {
        operation: "promise_executor_error",
        promiseId,
        error: error.message,
      });
      throw error;
    }
  });
};

// Збереження статичних методів
TrackedPromise.resolve = originalPromise.resolve;
TrackedPromise.all = originalPromise.all;
// ... інші методи
```

#### Приклад використання:

```typescript
autoTracker.enable();

// setTimeout записується
setTimeout(() => {
  console.log("Timeout!");
}, 1000);

// Promise записується
new Promise((resolve) => {
  setTimeout(resolve, 500);
}).then(() => {
  console.log("Resolved!");
});

// У таймлайні:
// 1. async: promise_created
// 2. async: setTimeout (для Promise)
// 3. async: promise_resolved
// 4. async: setTimeout (для зовнішнього)
```

---

### State Tracking

**Розташування:** `core/patches/state.ts`

**Призначення:** Відстеження змін стану за допомогою Proxy.

#### Як це працює:

```typescript
export function createStateTracker(
  tracker: Tracker,
  options = {}
): <T extends object>(state: T, name?: string) => T {
  
  return function trackState<T extends object>(
    state: T,
    name = "anonymous"
  ): T {
    // Запис ініціалізації
    tracker.logEvent("state", {
      operation: "init",
      name,
      initialState: safeSerialize(state),
    });
    
    // Створення Proxy для відстеження змін
    return createProxy(state, [name], 0);
  };
}

function createProxy<T extends object>(
  target: T,
  path: string[],
  depth: number
): T {
  return new Proxy(target, {
    set(target, prop, value, receiver) {
      const oldValue = Reflect.get(target, prop, receiver);
      
      // Запис зміни стану
      tracker.logEvent("state", {
        operation: "mutation",
        path: [...path, String(prop)].join("."),
        property: String(prop),
        oldValue: safeSerialize(oldValue),
        newValue: safeSerialize(value),
      });
      
      return Reflect.set(target, prop, value, receiver);
    },
  });
}
```

#### Приклади використання:

```typescript
import autoTracker from 'debug-timeline-tool/core';

// 1. Базове відстеження стану
const state = autoTracker.createStateTracker(
  { count: 0, user: null },
  "appState"
);

state.count = 1;
// Записується: { path: "appState.count", oldValue: 0, newValue: 1 }

state.user = { name: "John" };
// Записується: { path: "appState.user", oldValue: null, newValue: {...} }

// 2. Відстеження вкладених об'єктів
const settings = autoTracker.createStateTracker(
  { theme: "dark", notifications: true },
  "settings"
);

settings.theme = "light";
// Записується: { path: "settings.theme", oldValue: "dark", newValue: "light" }

// 3. React-style state
const reactState = autoTracker.createReactState(
  { count: 0, name: "" },
  "component"
);

reactState.setState({ count: 1 });
// Записується: { operation: "setState", oldState: {...}, newState: {...} }
```

#### Обмеження:

- **Max depth:** 10 рівнів вкладеності
- **Circular references:** Виявляються та пропускаються
- **Symbols:** Пропускаються за замовчуванням
- **Масиви:** Відстежуються, але заміна всього масиву краща за мутації

---

### Function Tracking

**Розташування:** `core/patches/function.ts`

**Призначення:** Відстеження викликів функцій та методів.

#### Як це працює:

```typescript
export function trackFunction<T extends (...args: unknown[]) => unknown>(
  fn: T,
  tracker: Tracker,
  name?: string
): T {
  return function(...args: unknown[]) {
    const startTime = performance.now();
    
    try {
      const result = fn.apply(this, args);
      const duration = performance.now() - startTime;
      
      // Запис успішного виклику
      tracker.logEvent("function", {
        operation: "call",
        name: name || fn.name || "anonymous",
        arguments: safeSerialize(args.slice(0, 5)),
        result: safeSerialize(result),
        duration: Math.round(duration),
      });
      
      return result;
    } catch (error) {
      // Запис помилки
      tracker.logEvent("error", {
        operation: "function_error",
        name: name || fn.name,
        error: error.message,
      });
      throw error;
    }
  } as T;
}
```

#### Приклади використання:

```typescript
import autoTracker from 'debug-timeline-tool/core';

// 1. Ручне відстеження функції
const add = autoTracker.trackFunction(
  (a: number, b: number) => a + b,
  "addFunction"
);

add(2, 3);
// Записується: { name: "addFunction", arguments: [2, 3], result: 5 }

// 2. Відстеження методів об'єкта
const api = autoTracker.wrapObject({
  fetch: () => fetch('/api'),
  save: (data) => save(data),
}, "api");

api.fetch();
// Записується: { name: "api.fetch", arguments: [] }

// 3. Відстеження класу
class UserService {
  getUser(id: number) {
    return fetch(`/api/users/${id}`);
  }
}

const TrackedUserService = autoTracker.wrapClass(UserService, "UserService");
const service = new TrackedUserService();
service.getUser(1);
// Записується: { name: "UserService.getUser", arguments: [1] }
```

---

## 🛠 Утиліти

### CircularBuffer

**Розташування:** `core/utils/CircularBuffer.ts`

**Призначення:** Ефективне зберігання подій з фіксованим розміром.

```typescript
const buffer = new CircularBuffer<RuntimeEvent>(10000);

buffer.push(event1);  // Додати подію
buffer.get(0);        // Отримати першу подію
buffer.getAll();      // Отримати всі події
buffer.getSize();     // Поточний розмір
buffer.clear();       // Очистити
```

**Переваги:**
- **O(1)** для додавання та отримання
- **Автоматичне видалення** найстаріших подій
- **Мінімальне використання пам'яті**

---

### Serialization

**Розташування:** `core/utils/serialize.ts`

**Призначення:** Безпечна серіалізація об'єктів для запису в події.

```typescript
safeSerialize(value);
serializeToJSON(value);
isSerializable(value);
```

**Обмеження для безпеки:**
- **Max depth:** 5 рівнів
- **Max array length:** 100 елементів
- **Max object properties:** 50 властивостей
- **Max string length:** 1000 символів
- **Circular references:** Виявляються та замінюються на `"[Circular Reference]"`

---

### Event Analysis

**Розташування:** `core/utils/eventAnalysis.ts`

**Призначення:** Розумний аналіз подій для виявлення причин помилок.

#### Основні функції:

##### `findErrorContext(events, errorIndex, lookback)`

Знаходить події перед помилкою для контексту:

```typescript
const context = findErrorContext(events, errorIndex, 10);
// Повертає 10 подій перед помилкою
```

##### `findRootCause(events, errorIndex)`

Знаходить ймовірну причину помилки:

```typescript
const rootCause = findRootCause(events, errorIndex);
// Шукає:
// 1. Невдалі API запити (status >= 400)
// 2. Попередні помилки
// 3. Підозрілі зміни стану
```

##### `buildEventChain(events, startIndex, maxLength)`

Будує ланцюжок пов'язаних подій:

```typescript
const chain = buildEventChain(events, errorIndex, 5);
// Повертає 5 пов'язаних подій
```

##### `findSuspiciousPatterns(events)`

Знаходить підозрілі патерни:

```typescript
const patterns = findSuspiciousPatterns(events);
// Може знайти:
// - Rapid state changes (5+ змін за 1 сек)
// - Error after API call
// - Error cascade (3+ помилки за 5 сек)
```

---

## 🎨 UI Компоненти

### Timeline

**Розташування:** `ui/components/Timeline.tsx`

**Призначення:** Візуалізація подій у вигляді інтерактивного таймлайну.

**Функціонал:**
- Zoom (0.5x - 8x)
- Клік для seek
- Hover tooltip з деталями
- Playhead для поточної позиції
- Колірне кодування типів подій

---

### EventList

**Розташування:** `ui/components/EventList.tsx`

**Призначення:** Список подій з фільтрацією та пошуком.

**Функціонал:**
- Фільтр по типу
- Пошук по payload
- Віртуальний скролінг (react-window)
- Підсвітка вибраної події

---

### EventDetails

**Розташування:** `ui/components/EventDetails.tsx`

**Призначення:** Детальний перегляд події.

**Вкладки:**
- **Payload:** JSON перегляд даних події
- **Diff:** Порівняння станів (для state подій)
- **Context:** 10 подій перед цією
- **Analysis:** Розумний аналіз причин (для помилок)

---

### Stats

**Розташування:** `ui/components/Stats.tsx`

**Призначення:** Статистика по всіх подіях.

**Показує:**
- Загальна кількість подій
- Breakdown по типах
- Uptime
- Events per second

---

## 🪝 Хуки

### usePlayback

**Розташування:** `ui/hooks/usePlayback.ts`

**Призначення:** Управління відтворенням подій.

```typescript
const {
  events,
  currentIndex,
  isPlaying,
  speed,
  selectedEvent,
  play,
  pause,
  seek,
  changeSpeed,
} = usePlayback({ recorder, playback });
```

---

### useErrorReplay

**Розташування:** `ui/hooks/useErrorReplay.ts`

**Призначення:** Спеціалізоване відтворення помилок з контекстом.

```typescript
const {
  contextEvents,
  chain,
  isReplaying,
  startReplay,
  stopReplay,
  progress,
} = useErrorReplay(events, errorIndex, { windowSize: 20 });
```

---

## 📖 Приклади використання

### Базове підключення

```typescript
import autoTracker from 'debug-timeline-tool/core';

// Увімкнути авто-трекінг
autoTracker.enable();

// Тепер автоматично відстежуються:
fetch('/api/data');           // ✅ API-запити
throw new Error('Oops');      // ✅ Помилки
setTimeout(fn, 1000);         // ✅ Таймери
new Promise(...)              // ✅ Проміси
```

### Трекінг стану

```typescript
// Створити tracked state
const state = autoTracker.createStateTracker(
  { count: 0, user: null },
  "appState"
);

// Всі зміни автоматично записуються
state.count = 1;
state.user = { id: 1 };
```

### Трекінг функцій

```typescript
// Ручне обгортання функції
const trackedFn = autoTracker.trackFunction(
  (a, b) => a + b,
  "addFunction"
);

trackedFn(2, 3); // Записується!

// Обгортання об'єкта
const api = autoTracker.wrapObject({
  fetch: () => fetch('/api'),
  save: (data) => save(data),
}, 'api');
```

### Аналіз помилок

```typescript
import { findRootCause, findErrorContext } from 'debug-timeline-tool/core/utils/eventAnalysis';

const tracker = autoTracker.getTracker();
const events = tracker.getEvents();

// Знайти помилку
const errorIndex = events.findIndex(e => e.type === 'error');

// Знайти контекст (10 подій перед помилкою)
const context = findErrorContext(events, errorIndex, 10);

// Знайти причину
const rootCause = findRootCause(events, errorIndex);
console.log("Root cause:", rootCause);
```

### Експорт/Іморт

```typescript
// Експорт
const json = tracker.export();
download(json, 'timeline.json');

// Імпорт
tracker.import(json);
```

---

## 📚 API Довідник

### AutoTracker

```typescript
class AutoTracker {
  // Конфігурація
  constructor(config: AutoTrackerConfig)
  
  // Управління
  enable(): void
  disable(): void
  isEnabled(): boolean
  
  // State tracking
  createStateTracker<T>(state: T, name?: string): T
  trackObject<T>(obj: T, name?: string): T
  createReactState<T>(initial: T, name?: string): { state: T, setState: (u: Partial<T>) => void }
  
  // Function tracking
  trackFunction<T>(fn: T, name?: string): T
  wrapObject<T>(obj: T, name?: string): T
  wrapClass<T>(cls: T, name?: string): T
  
  // Subscription
  subscribe(callback: (event: RuntimeEvent) => void): () => void
  
  // Events
  getEvents(): RuntimeEvent[]
  getEventAt(index: number): RuntimeEvent | null
  getEventsByType(type: EventType): RuntimeEvent[]
  getEventCount(): number
  getEventCounts(): Map<EventType, number>
  getStats(): Stats
  
  // Export/Import
  export(): string
  import(json: string): void
  clear(): void
}
```

### Tracker

```typescript
class Tracker {
  constructor(config: TrackerConfig)
  
  enable(): void
  disable(): void
  isEnabled(): boolean
  
  logEvent(
    type: EventType,
    payload: Record<string, unknown>,
    metadata?: EventMetadata
  ): RuntimeEvent | null
  
  subscribe(callback: EventSubscriber): () => void
  
  getEvents(): RuntimeEvent[]
  getEventsByType(type: EventType): RuntimeEvent[]
  getEventAt(index: number): RuntimeEvent | null
  getEventCount(): number
  getEventCounts(): Map<EventType, number>
  
  clear(): void
  export(): string
  import(json: string): void
  
  getStats(): {
    totalEvents: number
    eventsPerType: Record<EventType, number>
    uptime: number
    eventsPerSecond: number
  }
}
```

### Типи

```typescript
type EventType = "state" | "function" | "api" | "error" | "async"

interface RuntimeEvent {
  id: string
  timestamp: number
  type: EventType
  payload: Record<string, unknown>
  metadata?: {
    source?: string
    duration?: number
    severity?: "info" | "warning" | "error"
  }
}

interface AutoTrackerConfig {
  trackFetch?: boolean
  trackErrors?: boolean
  trackAsync?: boolean
  trackState?: boolean
  trackFunctions?: boolean
  maxEvents?: number
  throttleMs?: number
  enableRateLimiting?: boolean
}
```

---

## 🎯 Best Practices

### 1. Продуктивність

```typescript
// ✅ Добре: Використовувати rate limiting
const tracker = new AutoTracker({
  enableRateLimiting: true,
  rateLimitMax: 100,
});

// ✅ Добре: Обмежити maxEvents
const tracker = new AutoTracker({
  maxEvents: 10000,
});

// ❌ Погано: Відстежувати все без обмежень
const tracker = new AutoTracker({
  maxEvents: Infinity,
  enableRateLimiting: false,
});
```

### 2. State Tracking

```typescript
// ✅ Добре: Створити tracked state на початку
const state = autoTracker.createStateTracker(initialState, "app");

// ✅ Добре: Використовувати setState патерн
const reactState = autoTracker.createReactState(initial, "component");
reactState.setState({ count: 1 });

// ❌ Погано: Мутувати глибоко вкладені об'єкти
state.deep.nested.object.value = 1; // Може не відстежитися
```

### 3. Function Tracking

```typescript
// ✅ Добре: Відстежувати критичні функції
const criticalFn = autoTracker.trackFunction(expensiveFn, "criticalFn");

// ✅ Добре: Відстежувати API об'єкти
const api = autoTracker.wrapObject(apiClient, "api");

// ❌ Погано: Відстежувати всі функції (overhead)
```

### 4. Error Analysis

```typescript
// ✅ Добре: Аналізувати контекст помилки
const context = findErrorContext(events, errorIndex, 10);
const rootCause = findRootCause(events, errorIndex);

// ✅ Добре: Шукати патерни
const patterns = findSuspiciousPatterns(events);

// ❌ Погано: Ігнорувати контекст
console.error(events[errorIndex]); // Тільки сама помилка
```

---

## 🔧 Troubleshooting

### Події не з'являються

1. Перевірте чи увімкнено запис: `autoTracker.isEnabled()`
2. Переконайтесь що `autoTracker.enable()` викликано
3. Перевірте консоль на помилки

### Високе використання пам'яті

1. Зменшіть `maxEvents`: `new AutoTracker({ maxEvents: 5000 })`
2. Увімкніть rate limiting
3. Періодично очищайте: `tracker.clear()`

### Функції не відстежуються

1. Увімкніть `trackFunctions: true`
2. Використовуйте `autoTracker.trackFunction()` вручну
3. Перевірте що функція не arrow function без name

### State не відстежується

1. Використовуйте `createStateTracker()` для Proxy
2. Тільки direct мутації (не `setState` патерни без wrapper)
3. Перевірте max depth limit (10 рівнів)

---

## 📦 Розширення

### Додати власний тип подій

```typescript
const tracker = autoTracker.getTracker();

// Створити custom event
tracker.logEvent("api", {
  operation: "custom_operation",
  data: {...},
}, {
  source: "custom",
  severity: "info",
});
```

### Додати власний патч

```typescript
function patchCustom(tracker: Tracker): () => void {
  const original = window.customAPI;
  
  window.customAPI = function(...args) {
    tracker.logEvent("custom", {
      operation: "custom_call",
      arguments: args,
    });
    return original.apply(this, args);
  };
  
  return () => {
    window.customAPI = original;
  };
}
```

---

Ця документація охоплює всі аспекти роботи з Debugging Timeline Tool. Для додаткових прикладів дивіться папку `/example` у репозиторії.
