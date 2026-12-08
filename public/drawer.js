function AuthForm({ onAuth }) {
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState({ username: '', password: '', confirm: '', remember: true });
    const [loginError, setLoginError] = useState(false);
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const isRegister = mode === 'register';

    function changeMode(newMode) {
        setMode(newMode);
        setMessage('');
    }

    function checkUsername() {
        const name = form.username;
        setLoginError(name.length > 0 && !/^[A-Za-z0-9_]{3,20}$/.test(name));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage('');

        if (isRegister && form.password !== form.confirm) {
            setMessage('Паролі не співпадають');
            return;
        }

        setSending(true);
        const url = isRegister ? '/api/register' : '/api/login';
        const { ok, data } = await sendJson(url, 'POST', form);
        setSending(false);

        if (ok) {
            onAuth(data, isRegister);
        } else {
            setMessage(data.message || 'Помилка авторизації');
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <div className="tabs">
                <button
                    type="button"
                    className={`btn ${isRegister ? 'btn-outline' : ''}`}
                    onClick={() => changeMode('login')}
                >
                    Вхід
                </button>
                <button
                    type="button"
                    className={`btn ${isRegister ? '' : 'btn-outline'}`}
                    onClick={() => changeMode('register')}
                >
                    Реєстрація
                </button>
            </div>

            <label htmlFor="auth-username">Логін:</label>
            <input
                id="auth-username"
                type="text"
                required
                aria-invalid={loginError}
                style={{ border: loginError ? '2px solid #ff6b6b' : '1px solid #555' }}
                value={form.username}
                onBlur={checkUsername}
                onChange={e => setForm({ ...form, username: e.target.value })}
            />
            {loginError && <p className="form-error">3–20 символів: латиниця, цифри, _</p>}

            <label htmlFor="auth-password">Пароль:</label>
            <input
                id="auth-password"
                type="password"
                required
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
            />

            {isRegister && (
                <>
                    <label htmlFor="auth-confirm">Повторіть пароль:</label>
                    <input
                        id="auth-confirm"
                        type="password"
                        required
                        value={form.confirm}
                        onChange={e => setForm({ ...form, confirm: e.target.value })}
                    />
                </>
            )}

            <label className="remember-label">
                <input
                    type="checkbox"
                    checked={form.remember}
                    onChange={e => setForm({ ...form, remember: e.target.checked })}
                />
                Запам'ятати мене
            </label>

            {message && <p className="form-error" role="alert">{message}</p>}

            <button type="submit" className="btn btn-full" disabled={sending}>
                {sending ? 'Зачекайте...' : isRegister ? 'Зареєструватись' : 'Увійти'}
            </button>
        </form>
    );
}

function AdminPanel({ parts, showToast, reloadParts }) {
    const emptyForm = { type: CPU, name: '', socket: 'AM4', watts: 65, price: 5000 };

    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [listType, setListType] = useState(CPU);

    const showSocketInput = form.type === MOBO || form.type === CPU;

    async function handleSubmit(e) {
        e.preventDefault();

        const payload = {
            type: form.type,
            name: form.name,
            watts: Number(form.watts),
            price: Number(form.price)
        };
        if (showSocketInput) {
            payload.socket = form.socket;
        }

        const url = editingId ? `/api/parts/${editingId}` : '/api/parts';
        const { ok, data } = await sendJson(url, editingId ? 'PUT' : 'POST', payload);

        if (!ok) {
            showToast(`${data.message || 'Не вдалося зберегти деталь'}`);
            return;
        }

        showToast(editingId ? 'Деталь оновлено!' : 'Деталь додано! Вона вже з’явилась і в Каталозі.');
        setForm(editingId ? emptyForm : { ...form, name: '' });
        setEditingId(null);
        reloadParts();
    }

    function startEdit(part) {
        setEditingId(part.id);
        setForm({
            type: part.type,
            name: part.name,
            socket: part.socket || 'AM4',
            watts: part.watts,
            price: part.price
        });
    }

    function cancelEdit() {
        setEditingId(null);
        setForm(emptyForm);
    }

    async function handleDelete(part) {
        if (!window.confirm(`Видалити "${part.name}" з бази?`)) return;

        const { ok, data } = await sendJson(`/api/parts/${part.id}`, 'DELETE');
        if (ok) {
            showToast('Деталь видалено!');
            reloadParts();
        } else {
            showToast(`${data.message || 'Не вдалося видалити'}`);
        }
    }

    return (
        <div>
            <form onSubmit={handleSubmit}>
                <h4 className="admin-title">{editingId ? 'Редагувати деталь' : 'Додати деталь у базу'}</h4>
                <label htmlFor="admin-type">Тип:</label>
                <select id="admin-type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                    <option>{MOBO}</option>
                    <option>{CPU}</option>
                    <option>{GPU}</option>
                    <option>{RAM}</option>
                    <option>{PSU}</option>
                </select>
                <label htmlFor="admin-name">Назва моделі:</label>
                <input
                    id="admin-name"
                    type="text"
                    required
                    placeholder="Напр. NVIDIA RTX 4080"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                />

                {showSocketInput && (
                    <>
                        <label htmlFor="admin-socket">Сокет:</label>
                        <input
                            id="admin-socket"
                            type="text"
                            required
                            placeholder="AM4, LGA1700 або AM5"
                            value={form.socket}
                            onChange={e => setForm({ ...form, socket: e.target.value })}
                        />
                    </>
                )}

                <label htmlFor="admin-watts">
                    {form.type === PSU ? 'Потужність БЖ (Вт):' : 'Енергоспоживання (Вт):'}
                </label>
                <input
                    id="admin-watts"
                    type="number"
                    required
                    min="0"
                    value={form.watts}
                    onChange={e => setForm({ ...form, watts: e.target.value })}
                />
                <label htmlFor="admin-price">Ціна (грн):</label>
                <input
                    id="admin-price"
                    type="number"
                    required
                    min="0"
                    value={form.price}
                    onChange={e => setForm({ ...form, price: e.target.value })}
                />
                <button type="submit" className="btn btn-full">
                    {editingId ? 'Зберегти зміни' : 'Додати в базу'}
                </button>
                {editingId && (
                    <button type="button" className="btn btn-outline btn-full more-btn" onClick={cancelEdit}>
                        Скасувати редагування
                    </button>
                )}
            </form>

            <h4 className="admin-title admin-list-title">Деталі в базі</h4>
            <select value={listType} aria-label="Тип деталей у списку" onChange={e => setListType(e.target.value)}>
                <option>{MOBO}</option>
                <option>{CPU}</option>
                <option>{GPU}</option>
                <option>{RAM}</option>
                <option>{PSU}</option>
            </select>

            {parts.filter(p => p.type === listType).map(part => (
                <div key={part.id} className="part-row modal-part">
                    <div>
                        <strong>{part.name}</strong><br />
                        <small className="green">{part.socket ? `${part.socket} | ` : ''}{part.watts} Вт | {part.price} грн</small>
                    </div>
                    <div className="btn-group">
                        <button
                            className="btn btn-outline btn-mini"
                            onClick={() => startEdit(part)}
                            title="Редагувати"
                            aria-label={`Редагувати ${part.name}`}
                        >
                            ✎
                        </button>
                        <button
                            className="btn btn-danger btn-mini"
                            onClick={() => handleDelete(part)}
                            title="Видалити"
                            aria-label={`Видалити ${part.name}`}
                        >
                            ✕
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
}

function AccountDrawer({ open, session, parts, onClose, onAuth, onLogout, onSaveBuild, showToast, reloadParts }) {
    const [tab, setTab] = useState('menu');
    const { Link } = ReactRouterDOM;

    const isAdmin = session.role === 'admin';

    useEffect(() => {
        setTab('menu');
    }, [session.username]);

    return (
        <aside
            className={`right-drawer ${open ? 'open' : ''}`}
            aria-label="Авторизація та кабінет"
            aria-hidden={!open}
        >
            <div className="drawer-head">
                <h3>{session.username ? `Кабінет: ${session.username}` : 'Авторизація'}</h3>
                <button className="btn btn-outline" onClick={onClose}>Закрити ✕</button>
            </div>

            {!session.username ? (
                <AuthForm onAuth={onAuth} />
            ) : (
                <div>
                    <div className="tabs">
                        <button className={`btn ${tab === 'menu' ? '' : 'btn-outline'}`} onClick={() => setTab('menu')}>
                            Кабінет
                        </button>
                        {isAdmin && (
                            <button className={`btn ${tab === 'admin' ? '' : 'btn-outline'}`} onClick={() => setTab('admin')}>
                                Панель Адміна
                            </button>
                        )}
                    </div>

                    {tab === 'menu' && (
                        <div className="drawer-menu">
                            <button className="btn btn-full" onClick={onSaveBuild}>✓ Зберегти поточну збірку</button>
                            <Link to="/builds" className="btn btn-outline btn-full" onClick={onClose}>
                                Збережені збірки
                            </Link>
                            <Link to="/account" className="btn btn-outline btn-full" onClick={onClose}>
                                Особистий кабінет
                            </Link>
                            <button className="btn btn-danger btn-full" onClick={onLogout}>Вийти</button>
                        </div>
                    )}

                    {tab === 'admin' && isAdmin && (
                        <AdminPanel parts={parts} showToast={showToast} reloadParts={reloadParts} />
                    )}
                </div>
            )}
        </aside>
    );
}
