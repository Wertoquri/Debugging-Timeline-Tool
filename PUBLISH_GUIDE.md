# 📦 Публікація в NPM та VSCode Marketplace

## 🎯 Підготовка до публікації

### 1. Оновіть package.json

Відкрийте `package.json` і замініть:

```json
{
  "name": "debug-timeline-tool",          // ✅ Унікальна назва
  "version": "2.0.0",                      // ✅ Версія
  "author": {
    "name": "Your Name",                   // ← Ваше ім'я
    "email": "your.email@example.com",     // ← Ваш email
    "url": "https://github.com/yourusername" // ← Ваш GitHub
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/debug-timeline-tool" // ← Ваш репозиторій
  }
}
```

---

## 📤 Публікація в NPM

### Крок 1: Створіть акаунт на NPM

```bash
# Відвідайте https://www.npmjs.com/
# Створіть акаунт або увійдіть
```

### Крок 2: Увійдіть в NPM з терміналу

```bash
npm login
```

Введіть ваші:
- Username
- Password
- Email

### Крок 3: Зберіть бібліотеку

```bash
npm run build:lib
```

### Крок 4: Перевірте що буде опубліковано

```bash
npm pack --dry-run
```

### Крок 5: Опублікуйте!

```bash
# Для першої публікації
npm publish --access public

# Для наступних версій
npm version patch  # 2.0.0 → 2.0.1
npm publish
```

### Крок 6: Перевірте публікацію

Відвідайте: `https://www.npmjs.com/package/debug-timeline-tool`

---

## 📦 Публікація VSCode Розширення

### Крок 1: Встановіть VSCE

```bash
npm install -g @vscode/vsce
```

### Крок 2: Створіть акаунт Microsoft

1. Відвідайте: https://aka.ms/vscode-publish-account
2. Створіть Microsoft акаунт
3. Створіть Publisher ID

### Крок 3: Оновіть package.json

В `vscode-extension/package.json`:

```json
{
  "publisher": "your-publisher-id",  // ← Ваш Publisher ID
  "name": "debug-timeline-tool",
  "version": "2.0.0"
}
```

### Крок 4: Зберіть розширення

```bash
cd vscode-extension
npm install
npm run esbuild-base
```

### Крок 5: Створіть .vscodeignore

Створіть файл `vscode-extension/.vscodeignore`:

```
.vscode/**
src/**
.vscodeignore
*.md
.gitignore
node_modules/**
```

### Крок 6: Перевірте розширення

```bash
vsce ls
```

### Крок 7: Опублікуйте!

```bash
# Увійдіть (створіть Personal Access Token)
vsce login your-publisher-id

# Опублікуйте
vsce publish
```

### Крок 8: Перевірте

Відвідайте: `https://marketplace.visualstudio.com/items?itemName=your-publisher-id.debug-timeline-tool`

---

## 🚀 Автоматизація (CI/CD)

### GitHub Actions для NPM

Створіть `.github/workflows/npm-publish.yml`:

```yaml
name: Publish to NPM

on:
  release:
    types: [created]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm install
      - run: npm run build:lib
      - run: npm publish --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

### GitHub Actions для VSCode

Створіть `.github/workflows/vsce-publish.yml`:

```yaml
name: Publish to VSCE

on:
  release:
    types: [created]

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
        working-directory: ./vscode-extension
      - run: npm run esbuild-base
        working-directory: ./vscode-extension
      - uses: lannonbr/vsce-action@master
        with:
          args: "publish -p $VSCE_TOKEN"
        env:
          VSCE_TOKEN: ${{ secrets.VSCE_TOKEN }}
```

---

## 📝 Версіонування

### SemVer (Semantic Versioning)

```
MAJOR.MINOR.PATCH
  │     │     │
  │     │     └─ Backward-compatible bug fixes
  │     └─────── Backward-compatible new features
  └───────────── Breaking changes
```

### Приклади:

```bash
# Bug fix
npm version patch    # 2.0.0 → 2.0.1

# New feature (backward compatible)
npm version minor    # 2.0.1 → 2.1.0

# Breaking change
npm version major    # 2.1.0 → 3.0.0
```

---

## 🔑 Секрети для GitHub Actions

### Додайте secrets в GitHub:

1. **NPM_TOKEN**:
   - Зайдіть на https://www.npmjs.com/settings/your-username/tokens
   - Створіть новий токен
   - Додайте в GitHub Secrets як `NPM_TOKEN`

2. **VSCE_TOKEN**:
   - Зайдіть на https://dev.azure.com/
   - Створіть Personal Access Token
   - Додайте в GitHub Secrets як `VSCE_TOKEN`

---

## ✅ Чеклист перед публікацією

### NPM:
- [ ] Унікальна назва package.json
- [ ] Версія 2.0.0 або вище
- [ ] Автор та репозиторій заповнені
- [ ] LICENSE файл присутній
- [ ] README.md з інструкціями
- [ ] `npm run build:lib` працює
- [ ] `npm pack --dry-run` показує правильні файли

### VSCode:
- [ ] Publisher ID створено
- [ ] package.json оновлено
- [ ] .vscodeignore створено
- [ ] vsce login виконано
- [ ] Extension працює локально

---

## 🎉 Після публікації

### Додайте badges в README:

```markdown
[![NPM Version](https://img.shields.io/npm/v/debug-timeline-tool)](https://www.npmjs.com/package/debug-timeline-tool)
[![VSCode Extension](https://img.shields.io/visual-studio-marketplace/v/your-publisher-id.debug-timeline-tool)](https://marketplace.visualstudio.com/items?itemName=your-publisher-id.debug-timeline-tool)
```

### Поділіться з світом:

1. Twitter / X
2. Reddit (r/javascript, r/typescript, r/webdev)
3. Dev.to
4. Product Hunt
5. Hacker News

---

## 📊 Просування

### Стратегії:

1. **Demo GIFs** - Додайте анімації в README
2. **Video Tutorial** - Запишіть 2-хвилинне демо
3. **Blog Post** - Напишіть про створення інструменту
4. **Examples** - Додайте приклади використання
5. **Documentation** - Зробіть документацію зрозумілою

---

**Готово!** Тепер ваш інструмент доступний розробникам по всьому світу! 🌍🎉
