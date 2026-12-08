const { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } = ReactRouterDOM;

function App() {
    const initial = window.__INITIAL__ || {};

    const [session, setSession] = useState(initial.session || { theme: 'day-mode', username: '', role: 'user' });
    const [parts, setParts] = useState(initial.parts || []);
    const [account, setAccount] = useState(initial.account || null);
    const [build, setBuild] = useState(emptyBuild);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [toast, setToast] = useState('');

    const navigate = useNavigate();
    const location = useLocation();

    function showToast(message) {
        setToast(message);
        setTimeout(() => setToast(''), 3500);
    }

    async function loadSession() {
        const res = await fetch('/api/session');
        setSession(await res.json());
    }

    async function loadParts() {
        const res = await fetch('/api/parts');
        setParts(await res.json());
    }

    async function loadAccount() {
        const res = await fetch('/api/account');
        setAccount(res.ok ? await res.json() : null);
    }

    useEffect(() => {
        loadSession();
        loadParts();
        if (session.username) loadAccount();
    }, []);

    useEffect(() => {
        document.body.className = session.theme;
    }, [session.theme]);

    function handleAuth(data, isRegister) {
        setSession({ ...session, username: data.username, role: data.role });
        loadAccount();
        showToast(isRegister ? `Акаунт ${data.username} створено` : `Ви увійшли як ${data.username}`);
    }

    async function handleLogout() {
        await sendJson('/api/logout', 'POST');
        setSession({ ...session, username: '', role: 'user' });
        setAccount(null);
        setDrawerOpen(false);
        showToast('Ви вийшли з акаунта');
    }

    async function handleSaveBuild() {
        const installedList = Object.values(build).filter(Boolean);

        if (!session.username) {
            showToast('Спочатку увійдіть, щоб зберегти збірку');
            setDrawerOpen(true);
            return;
        }
        if (installedList.length === 0) {
            alert('Спочатку оберіть материнську плату!');
            return;
        }

        const totalPrice = installedList.reduce((sum, p) => sum + Number(p.price), 0);
        const { ok, data } = await sendJson('/api/builds', 'POST', { parts: installedList, total_price: totalPrice });

        if (ok) {
            showToast('Збірку збережено в кабінет!');
            loadAccount();
            setDrawerOpen(false);
        } else {
            showToast(`${data.message || 'Не вдалося зберегти збірку'}`);
        }
    }

    function handleLoadBuild(savedBuild) {
        const nextBuild = { ...emptyBuild };
        savedBuild.parts.forEach(part => {
            if (part.type in nextBuild) {
                nextBuild[part.type] = part;
            }
        });

        setBuild(nextBuild);
        navigate('/');
        showToast(`Збірку #${savedBuild.id} завантажено в конфігуратор!`);
    }

    const activePage = location.pathname === '/' ? 'home' : location.pathname.slice(1);

    return (
        <div>
            <Shared.SiteHeader
                active={activePage}
                username={session.username}
                themeLabel={Shared.themeLabel(session.theme)}
                Link={Link}
                onLoginClick={() => setDrawerOpen(!drawerOpen)}
            />

            {toast && <div className="toast" role="status">{toast}</div>}

            <Routes>
                <Route
                    path="/"
                    element={
                        <ConfiguratorPage
                            build={build}
                            setBuild={setBuild}
                            parts={parts}
                            onSave={handleSaveBuild}
                            showToast={showToast}
                        />
                    }
                />
                <Route path="/catalog" element={<CatalogPage parts={parts} />} />
                <Route
                    path="/account"
                    element={
                        <AccountPage
                            account={account}
                            onLogout={handleLogout}
                            onOpenLogin={() => setDrawerOpen(true)}
                        />
                    }
                />
                <Route
                    path="/builds"
                    element={
                        <BuildsPage
                            username={session.username}
                            onLoadBuild={handleLoadBuild}
                            onBuildsChanged={loadAccount}
                            showToast={showToast}
                            onOpenLogin={() => setDrawerOpen(true)}
                        />
                    }
                />
                <Route path="*" element={<NotFoundPage />} />
            </Routes>

            <AccountDrawer
                open={drawerOpen}
                session={session}
                parts={parts}
                onClose={() => setDrawerOpen(false)}
                onAuth={handleAuth}
                onLogout={handleLogout}
                onSaveBuild={handleSaveBuild}
                showToast={showToast}
                reloadParts={loadParts}
            />
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <BrowserRouter>
        <App />
    </BrowserRouter>
);
