# 🎬 Аналіз Подій та Швидкість - Покращення

## ✅ Додані Функції

### 1. 🎯 Вибір Швидкості Відтворення

**Розташування:** Playback Controls (центр, внизу)

**Доступні швидкості:**
- `0.25x` - Дуже повільно
- `0.5x` - Повільно
- `0.75x` - Трохи повільніше
- `1x` - Нормально
- `1.25x` - Трохи швидше
- `1.5x` - Швидше
- `2x` - Подвійна швидкість
- `3x` - Потрійна швидкість
- `4x` - Максимальна швидкість

**UI:**
```tsx
<div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border-2 border-border/50">
  <Zap className="w-4 h-4 text-primary" />
  <select value={speed} onChange={...}>
    <option value={0.25}>0.25x</option>
    <option value={0.5}>0.5x</option>
    // ... інші опції
  </select>
</div>
```

**Переваги:**
- ✅ Детальний перегляд швидких подій
- ✅ Прискорення повільних сесій
- ✅ Гнучке налаштування
- ✅ Візуальний індикатор з іконкою

---

### 2. 📊 Розширений Аналіз Подій

**Нова вкладка Analysis тепер включає:**

#### A. Event Details Card (Загальна інформація)

```tsx
<div className="grid grid-cols-2 gap-3">
  {/* Type */}
  <div className="p-3 rounded-lg bg-background border">
    <Layers className="w-4 h-4 text-primary" />
    <span>Type</span>
    <p className="font-semibold uppercase">{selectedEvent.type}</p>
  </div>
  
  {/* Time */}
  <div className="p-3 rounded-lg bg-background border">
    <Clock className="w-4 h-4 text-primary" />
    <span>Time</span>
    <p className="font-semibold font-mono">{formatTimestamp(...)}
</p>
  </div>
  
  {/* Date */}
  <div className="p-3 rounded-lg bg-background border">
    <Calendar className="w-4 h-4 text-primary" />
    <span>Date</span>
    <p className="font-semibold">{new Date(...).toLocaleDateString()}</p>
  </div>
  
  {/* Event ID */}
  <div className="p-3 rounded-lg bg-background border">
    <Hash className="w-4 h-4 text-primary" />
    <span>Event ID</span>
    <p className="font-mono break-all">{selectedEvent.id}</p>
  </div>
</div>
```

**Інформація:**
- ✅ **Type** - Тип події (error, api, state, async, function)
- ✅ **Time** - Час з мілісекундами
- ✅ **Date** - Дата події
- ✅ **Event ID** - Унікальний ідентифікатор
- ✅ **Relative Time** - Час від початку сесії
- ✅ **Position** - Позиція у таймлайні (#X of Y)
- ✅ **Payload Preview** - Попередній перегляд даних (до 500 символів)

---

#### B. Error-Specific Analysis (Для помилок)

**Error Details Card:**
```tsx
<div className="p-4 rounded-xl border bg-destructive/10 border-destructive/30">
  <AlertCircle className="w-5 h-5 text-destructive" />
  <h4>Error Details</h4>
  
  {/* Message */}
  <div>
    <span className="text-xs uppercase">Message</span>
    <p>{selectedEvent.payload.message}</p>
  </div>
  
  {/* Stack Trace */}
  {selectedEvent.payload.stack && (
    <div>
      <span className="text-xs uppercase">Stack Trace</span>
      <pre className="text-xs font-mono text-destructive">
        {selectedEvent.payload.stack}
      </pre>
    </div>
  )}
  
  {/* Source Badge */}
  {selectedEvent.payload.source && (
    <Badge variant="destructive">Source: {source}</Badge>
  )}
</div>
```

**Event Chain (Last 5 events):**
- Візуальний ланцюжок з 5 подій перед помилкою
- Іконки для кожного типу подій
- Badge з типом події
- Час кожної події
- Chevron стрілки між подіями
- Поточна помилка виділена червоним

**Debugging Tips:**
```tsx
<div className="p-4 rounded-xl border bg-amber-500/10 border-amber-500/30">
  <Lightbulb className="w-5 h-5 text-amber-500" />
  <h4>Debugging Tips</h4>
  <ul>
    <li>• Check the event chain above for potential causes</li>
    <li>• Look for failed API calls or state changes</li>
    <li>• Use the timeline to replay events</li>
    <li>• Export this session to share with your team</li>
  </ul>
</div>
```

---

#### C. Non-Error Event Analysis (Для інших подій)

**Event Context:**
```tsx
<div className="p-4 rounded-xl border bg-card/50">
  <TrendingUp className="w-5 h-5 text-primary" />
  <h4>Event Context</h4>
  
  {/* Position Info */}
  <div className="text-sm text-muted-foreground">
    This {type} event occurred at position #{index} in the timeline.
  </div>
  
  {/* Previous Event */}
  {currentEventIndex > 0 && (
    <div className="p-3 rounded-lg bg-muted/30 border">
      <div className="text-xs text-muted-foreground">Previous Event</div>
      <div className="flex items-center gap-2">
        <Icon />
        <span>{event.label}</span>
        <Badge variant="outline">{type}</Badge>
      </div>
    </div>
  )}
  
  {/* Next Event */}
  {currentEventIndex < events.length - 1 && (
    <div className="p-3 rounded-lg bg-muted/30 border">
      <div className="text-xs text-muted-foreground">Next Event</div>
      <div className="flex items-center gap-2">
        <Icon />
        <span>{event.label}</span>
        <Badge variant="outline">{type}</Badge>
      </div>
    </div>
  )}
</div>
```

**Інформація:**
- ✅ Позиція у таймлайні
- ✅ Попередня подія (якщо є)
- ✅ Наступна подія (якщо є)
- ✅ Контекст оточення

---

## 🎨 Візуальні Покращення

### Картки з інформацією:
- **Grid Layout** - 2 колонки для компактності
- **Icons** - Візуальні індикатори для кожного поля
- **Badges** - Кольорові бейджі для типів
- **Borders** - Чіткі межі для розділення
- **Shadows** - Глибина через тіні
- **Hover Effects** - Інтерактивність

### Error Analysis:
- **Red Color Scheme** - Асоціація з помилками
- **Stack Trace** - Повний текст помилки
- **Event Chain** - Візуальний потік подій
- **Tips Section** - Корисні поради

### Context Analysis:
- **Previous/Next** - Навігація по подіях
- **Icons** - Швидка ідентифікація типів
- **Badges** - Додаткова інформація

---

## 📊 Порівняння

### До:
```
Analysis Tab (Error):
- Error Message
- Simple Event Chain (3 events)

Analysis Tab (Other):
- Event Summary (2 lines)
```

### Після:
```
Analysis Tab (All Events):
✓ Event Details Grid (4 cards)
  - Type, Time, Date, ID
✓ Relative Time
✓ Payload Preview (500 chars)

Analysis Tab (Error):
✓ Error Details Card
  - Message
  - Stack Trace
  - Source Badge
✓ Event Chain (5 events)
  - Visual flow with icons
  - Badges and timestamps
✓ Debugging Tips

Analysis Tab (Other):
✓ Event Context
  - Position info
  - Previous event
  - Next event
```

---

## 🎯 Приклади Використання

### Перегляд швидких подій:
```tsx
// Встановити 0.25x для детального перегляду
<select value={0.25}>
```

### Перегляд довгих сесій:
```tsx
// Встановити 2x або 4x для прискорення
<select value={4}>
```

### Аналіз помилки:
```tsx
// Відкрити вкладку Analysis
// Переглянути:
// 1. Event Details (type, time, ID)
// 2. Error Details (message, stack)
// 3. Event Chain (5 events before)
// 4. Debugging Tips
```

### Контекст події:
```tsx
// Для не-error подій:
// 1. Position in timeline
// 2. Previous event
// 3. Next event
```

---

## 💡 Поради

### Швидкість:
- **0.25x-0.5x** - Для аналізу швидких помилок
- **1x** - Нормальний перегляд
- **2x-4x** - Для швидкого перегляду довгих сесій

### Аналіз:
1. **Спочатку** - Event Details (загальна інфо)
2. **Для помилок** - Error Details + Event Chain
3. **Для інших** - Event Context (оточення)

### Debugging:
- Використовуйте Event Chain для пошуку причини
- Перегляньте Stack Trace для деталей
- Export session для команди

---

## 📁 Зміни у Файлах

| Файл | Зміни |
|------|-------|
| `src/App.tsx` | +300 рядків (аналіз + швидкість) |
| `lucide-react` | +4 іконки (Calendar, Hash, Zap) |

---

**Status:** ✅ Все імплементовано  
**Testing:** Ready  
**UX:** Значно покращено
