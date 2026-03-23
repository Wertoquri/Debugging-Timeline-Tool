# 📥 Як Імпортувати Приклад

## Швидкий Старт

### 1. Імпорт DemoApp у ваш проект

```tsx
// src/App.tsx
import { DemoApp } from './example/demo';

function App() {
  return (
    <div className="App">
      <DemoApp />
    </div>
  );
}

export default App;
```

### 2. Запуск з демо-додатком

```bash
npm run dev
```

DemoApp автоматично з'явиться у лівій панелі!

---

## 📚 Способи Використання

### Спосіб 1: Повний імпорт DemoApp

```tsx
import { DemoApp } from './example/demo';

// Використання
<DemoApp />
```

**Переваги:**
- ✅ Готовий до використання
- ✅ Всі функції працюють
- ✅ Красивий UI

---

### Спосіб 2: Використання як шаблон

```tsx
// YourComponent.tsx
import React, { useState } from 'react';
import autoTracker from './core';
import { Button } from './components/ui/button';

// Створіть власний tracked state
const myState = autoTracker.createStateTracker(
  { count: 0, data: null },
  'myState'
);

export function YourComponent() {
  const [count, setCount] = useState(0);
  
  const handleClick = () => {
    setCount(c => c + 1);
    myState.count++; // Auto-tracked!
  };
  
  return (
    <Button onClick={handleClick}>
      Click me
    </Button>
  );
}
```

**Переваги:**
- ✅ Повний контроль
- ✅ Власний дизайн
- ✅ Гнучкість

---

### Спосіб 3: Копіювання окремих функцій

```tsx
// Copy specific features from demo

// 1. Counter functionality
const [count, setCount] = useState(0);
const handleIncrement = () => {
  setCount(c => c + 1);
  appState.count++; // Tracked
};

// 2. API fetching
const handleFetch = async () => {
  const response = await fetch('/api/data');
  const data = await response.json();
  // Auto-tracked!
};

// 3. Error simulation
const handleError = () => {
  throw new Error('Test error');
};
```

---

## 🎨 Компоненти з Прикладу

### Card Components

```tsx
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from './components/ui/card';

// Usage
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Description</CardDescription>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

### Badge Components

```tsx
import { Badge } from './components/ui/badge';

// Usage
<Badge variant="default">Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="success">Success</Badge>
<Badge variant="destructive">Error</Badge>
```

### Button Components

```tsx
import { Button } from './components/ui/button';

// Usage
<Button variant="default">Click</Button>
<Button variant="outline">Outline</Button>
<Button variant="destructive">Delete</Button>
<Button isLoading>Loading</Button>
<Button leftIcon={<Search />}>Search</Button>
```

---

## 📋 Повний Приклад Інтеграції

```tsx
// src/pages/Dashboard.tsx
import React from 'react';
import { DemoApp } from '../example/demo';
import { Card } from '../components/ui/card';

export function Dashboard() {
  return (
    <div className="container mx-auto p-8">
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>🧪 Demo Application</CardTitle>
          <CardDescription>
            Test the debugging timeline tool
          </CardDescription>
        </CardHeader>
      </Card>
      
      <DemoApp />
    </div>
  );
}
```

---

## 🔧 Налаштування

### Змінити конфігурацію tracker

```tsx
// example/demo.tsx
const appState = autoTracker.createStateTracker(
  {
    count: 0,
    user: null,
    settings: { theme: "dark", notifications: true },
  },
  "appState", // Name for tracking
);
```

### Додати власні події

```tsx
const handleCustomAction = () => {
  const tracker = autoTracker.getTracker();
  
  tracker.logEvent('function', {
    operation: 'custom_action',
    data: { custom: 'data' },
  });
};
```

---

## 🎯 Функції в Прикладі

### 1. Counter (Лічильник)
```tsx
// Імпорт
import { DemoApp } from './example/demo';

// Функції
handleIncrement()  // +1
handleDecrement()  // -1
```

### 2. API Requests
```tsx
// Функції
handleFetchUser()    // Fetch user from API
handleFetchPosts()   // Fetch posts from API
```

### 3. Async Operations
```tsx
// Функції
handleAsyncOperation()  // Test setTimeout + Promise
```

### 4. State Mutations
```tsx
// Функції
handleSettingsChange()  // Toggle theme & notifications
```

### 5. Error Testing
```tsx
// Функції
handleSimulateError()  // Throw test error
```

---

## 🚀 Запуск

```bash
# 1. Встановіть залежності
npm install

# 2. Запустіть dev server
npm run dev

# 3. Відкрийте браузер
http://localhost:5173
```

---

## 📁 Структура Файлів

```
debug-timeline-tool/
├── example/
│   ├── demo.tsx          ← Demo App (головний файл)
│   └── index.tsx         ← Entry point
├── src/
│   ├── components/ui/
│   │   ├── button.tsx    ← Button component
│   │   ├── card.tsx      ← Card components
│   │   ├── badge.tsx     ← Badge component
│   │   └── input.tsx     ← Input component
│   └── core/
│       └── index.ts      ← AutoTracker
└── package.json
```

---

## 💡 Поради

### 1. Використовуйте готові компоненти

```tsx
// Замість створення власних кнопок
import { Button } from './components/ui/button';
```

### 2. Копіюйте патерни

```tsx
// З demo.tsx
const handleIncrement = () => {
  setCount(c => c + 1);
  appState.count++; // Auto-tracked!
};
```

### 3. Експериментуйте

```tsx
// Додайте власні функції
const handleCustom = () => {
  // Your code here
  appState.customValue = 'tracked!';
};
```

---

## ❓ Поширені Питання

### Як імпортувати тільки частину функцій?

```tsx
// Копіюйте потрібні функції з demo.tsx
const { handleIncrement, handleFetchUser } = DemoApp;
```

### Як змінити дизайн?

```tsx
// Редагуйте example/demo.tsx
// Змініть класи Tailwind або замініть компоненти
```

### Як додати власні події?

```tsx
const tracker = autoTracker.getTracker();
tracker.logEvent('custom', { data: 'value' });
```

---

**Готово!** Тепер ви можете використовувати DemoApp у своєму проекті! 🎉
