const express = require('express');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');
const { hashPassword, checkPassword } = require('./auth');
const { renderPage } = require('./ssr');

const app = express();
const PORT = 5000;
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'pc-builder-secret';
const DAY = 24 * 60 * 60 * 1000;

const PARTS_FILE = path.join(__dirname, 'parts.json');
const BUILDS_FILE = path.join(__dirname, 'builds.json');
const USERS_FILE = path.join(__dirname, 'users.json');

const PART_TYPES = ['Материнська плата', 'Процесор', 'ОЗП', 'Відеокарта', 'Блок живлення'];
const SOCKET_TYPES = ['Материнська плата', 'Процесор'];
const CATALOG_TYPES = ['ALL', ...PART_TYPES];

app.use(express.json());
app.use(cookieParser(COOKIE_SECRET));

function readJson(filePath) {
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, 'utf-8') || '[]');
}

function writeJson(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function nextId(items) {
    return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function getTheme() {
    const hour = new Date().getHours();
    return (hour >= 20 || hour < 7) ? 'dark-night' : 'day-mode';
}

function findUser(username) {
    return readJson(USERS_FILE).find(u => u.username.toLowerCase() === username.toLowerCase());
}

function createAdminIfNeeded() {
    const users = readJson(USERS_FILE);
    if (users.some(u => u.role === 'admin')) return;

    const password = process.env.ADMIN_PASSWORD || 'admin123';
    users.push({
        id: nextId(users),
        username: 'admin',
        role: 'admin',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
    });
    writeJson(USERS_FILE, users);
    console.log(`Створено адміністратора: admin / ${password}`);
}

function setLoginCookie(res, username, remember) {
    const options = { signed: true, httpOnly: true, sameSite: 'lax' };
    if (remember) options.maxAge = 7 * DAY;
    res.cookie('user', username, options);
}

function validateCredentials(username, password) {
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
        return 'Логін: 3–20 символів, лише латиниця, цифри та _';
    }
    if (typeof password !== 'string' || password.length < 6) {
        return 'Пароль має містити щонайменше 6 символів';
    }
    return null;
}

function validatePart(body) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const watts = Number(body.watts);
    const price = Number(body.price);

    if (!PART_TYPES.includes(body.type)) return { error: 'Невідомий тип деталі' };
    if (!name) return { error: 'Вкажіть назву моделі' };
    if (!Number.isFinite(watts) || watts < 0) return { error: 'Некоректна потужність' };
    if (!Number.isFinite(price) || price < 0) return { error: 'Некоректна ціна' };

    const part = { type: body.type, name, watts, price };
    if (SOCKET_TYPES.includes(body.type)) {
        const socket = typeof body.socket === 'string' ? body.socket.trim() : '';
        if (!socket) return { error: 'Вкажіть сокет' };
        part.socket = socket;
    }
    return { part };
}

function getAccount(user) {
    const builds = readJson(BUILDS_FILE).filter(b => b.author === user.username);
    return {
        username: user.username,
        role: user.role,
        buildsCount: builds.length,
        totalPrice: builds.reduce((sum, b) => sum + Number(b.total_price), 0),
        lastBuildDate: builds.length ? builds[builds.length - 1].date : null
    };
}

app.use((req, res, next) => {
    const username = req.signedCookies.user;
    const user = username ? findUser(username) : null;
    req.user = user ? { username: user.username, role: user.role } : null;
    next();
});

function requireLogin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ status: 'error', message: 'Спочатку увійдіть в акаунт' });
    }
    next();
}

function requireAdmin(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ status: 'error', message: 'Спочатку увійдіть в акаунт' });
    }
    if (req.user.role !== 'admin') {
        return res.status(403).json({ status: 'error', message: 'Потрібні права адміністратора' });
    }
    next();
}

function sendPage(route) {
    return (req, res) => {
        const type = CATALOG_TYPES.includes(req.query.type) ? req.query.type : 'ALL';
        res.send(renderPage(route, {
            theme: getTheme(),
            user: req.user,
            parts: readJson(PARTS_FILE),
            filter: type,
            account: req.user ? getAccount(req.user) : null
        }));
    };
}

app.get('/', sendPage('home'));
app.get('/catalog', sendPage('catalog'));
app.get('/account', sendPage('account'));
app.get('/builds', sendPage('builds'));
app.get('/index.html', (req, res) => res.redirect('/'));
app.get('/catalog.html', (req, res) => res.redirect('/catalog'));

app.use(express.static(path.join(__dirname, 'public'), { index: false }));
app.get('/openapi.json', (req, res) => res.sendFile(path.join(__dirname, 'openapi.json')));

app.get('/api/session', (req, res) => {
    res.json({
        theme: getTheme(),
        username: req.user ? req.user.username : '',
        role: req.user ? req.user.role : 'user'
    });
});

app.post('/api/register', (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = req.body.password;

    const error = validateCredentials(username, password);
    if (error) return res.status(400).json({ status: 'error', message: error });

    if (findUser(username)) {
        return res.status(409).json({ status: 'error', message: 'Такий логін вже зайнятий' });
    }

    const users = readJson(USERS_FILE);
    users.push({
        id: nextId(users),
        username,
        role: 'user',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString()
    });
    writeJson(USERS_FILE, users);

    setLoginCookie(res, username, req.body.remember);
    res.status(201).json({ status: 'ok', username, role: 'user' });
});

app.post('/api/login', (req, res) => {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    const user = username ? findUser(username) : null;
    if (!user || !checkPassword(password, user.passwordHash)) {
        return res.status(401).json({ status: 'error', message: 'Невірний логін або пароль' });
    }

    setLoginCookie(res, user.username, req.body.remember);
    res.json({ status: 'ok', username: user.username, role: user.role });
});

app.post('/api/logout', (req, res) => {
    res.clearCookie('user');
    res.json({ status: 'ok' });
});

app.get('/api/account', requireLogin, (req, res) => {
    res.json(getAccount(req.user));
});

app.get('/api/parts', (req, res) => {
    res.json(readJson(PARTS_FILE));
});

app.post('/api/parts', requireAdmin, (req, res) => {
    const { part, error } = validatePart(req.body);
    if (error) return res.status(400).json({ status: 'error', message: error });

    const parts = readJson(PARTS_FILE);
    part.id = nextId(parts);
    parts.push(part);
    writeJson(PARTS_FILE, parts);
    res.status(201).json({ status: 'ok', part });
});

app.put('/api/parts/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const parts = readJson(PARTS_FILE);
    const index = parts.findIndex(p => p.id === id);
    if (index === -1) return res.status(404).json({ status: 'error', message: 'Деталь не знайдено' });

    const { part, error } = validatePart(req.body);
    if (error) return res.status(400).json({ status: 'error', message: error });

    part.id = id;
    parts[index] = part;
    writeJson(PARTS_FILE, parts);
    res.json({ status: 'ok', part });
});

app.delete('/api/parts/:id', requireAdmin, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const parts = readJson(PARTS_FILE);
    if (!parts.some(p => p.id === id)) {
        return res.status(404).json({ status: 'error', message: 'Деталь не знайдено' });
    }

    writeJson(PARTS_FILE, parts.filter(p => p.id !== id));
    res.json({ status: 'ok' });
});

app.get('/api/builds', requireLogin, (req, res) => {
    const myBuilds = readJson(BUILDS_FILE)
        .filter(b => b.author === req.user.username)
        .reverse();

    const limit = parseInt(req.query.limit, 10);
    if (!isNaN(limit) && limit > 0) {
        return res.json(myBuilds.slice(0, limit));
    }
    res.json(myBuilds);
});

app.post('/api/builds', requireLogin, (req, res) => {
    const { parts, total_price } = req.body;
    if (!Array.isArray(parts) || parts.length === 0) {
        return res.status(400).json({ status: 'error', message: 'Збірка порожня' });
    }

    const builds = readJson(BUILDS_FILE);
    const newBuild = {
        id: nextId(builds),
        author: req.user.username,
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        parts,
        total_price: Number(total_price) || 0
    };

    builds.push(newBuild);
    writeJson(BUILDS_FILE, builds);
    res.status(201).json({ status: 'ok', build: newBuild });
});

app.delete('/api/builds/:id', requireLogin, (req, res) => {
    const id = parseInt(req.params.id, 10);
    const builds = readJson(BUILDS_FILE);
    const build = builds.find(b => b.id === id);

    if (!build) return res.status(404).json({ status: 'error', message: 'Збірку не знайдено' });
    if (build.author !== req.user.username && req.user.role !== 'admin') {
        return res.status(403).json({ status: 'error', message: 'Це не ваша збірка' });
    }

    writeJson(BUILDS_FILE, builds.filter(b => b.id !== id));
    res.json({ status: 'ok' });
});

createAdminIfNeeded();

app.listen(PORT, () => {
    console.log(`Сервер запущено на http://localhost:${PORT}/`);
});
