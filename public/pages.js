function ConfiguratorPage({ build, setBuild, parts, onSave, showToast }) {
    const [sidebarMode, setSidebarMode] = useState('normal');
    const [selectingType, setSelectingType] = useState(null);

    const mobo = build[MOBO];
    const selectedPsu = build[PSU];
    const installedList = Object.values(build).filter(Boolean);
    const totalPrice = installedList.reduce((sum, p) => sum + Number(p.price), 0);
    const systemWatts = installedList
        .filter(p => p.type !== PSU)
        .reduce((sum, p) => sum + Number(p.watts), 0);
    const psuInsufficient = selectedPsu && systemWatts * 1.15 > Number(selectedPsu.watts);

    function handleSelectPart(part) {
        if (part.type === MOBO) {
            const nextBuild = { ...build, [MOBO]: part };
            if (nextBuild[CPU] && nextBuild[CPU].socket !== part.socket) {
                nextBuild[CPU] = null;
                showToast(`! Процесор знято: несумісний із сокетом ${part.socket}`);
            }
            setBuild(nextBuild);
        } else {
            if (mobo && part.type === CPU && part.socket !== mobo.socket) {
                alert(`Несумісно! ${part.name} (${part.socket}) не підходить до плати ${mobo.name} (${mobo.socket}).`);
                return;
            }
            setBuild({ ...build, [part.type]: part });
        }
        setSelectingType(null);
    }

    return (
        <>
            {sidebarMode === 'collapsed' && (
                <button className="sidebar-toggle-btn" onClick={() => setSidebarMode('normal')}>
                    ▶ Збірка ({totalPrice} грн)
                </button>
            )}

            <aside className={`left-sidebar ${sidebarMode}`} aria-label="Обрані деталі">
                <div className="sidebar-head">
                    <strong>≡ Обрані деталі</strong>
                    <div className="btn-group">
                        <button
                            className="btn btn-outline btn-small"
                            onClick={() => setSidebarMode(sidebarMode === 'expanded' ? 'normal' : 'expanded')}
                        >
                            {sidebarMode === 'expanded' ? '◀ Звузити' : 'Характеристики ▶'}
                        </button>
                        <button
                            className="btn btn-outline btn-small"
                            aria-label="Згорнути вікно"
                            onClick={() => setSidebarMode('collapsed')}
                        >
                            ✕
                        </button>
                    </div>
                </div>

                <div className="sidebar-list">
                    {installedList.length === 0 ? (
                        <p className="empty-text">
                            Натисніть <b>+</b> по центру екрана, щоб обрати материнську плату.
                        </p>
                    ) : (
                        installedList.map(item => (
                            <div key={item.id} className="part-row">
                                <div className="flex-between">
                                    <span className="part-type">{item.type}</span>
                                    <strong>{item.price} грн</strong>
                                </div>
                                <div className="part-name">{item.name}</div>
                                {sidebarMode === 'expanded' && (
                                    <div className="part-details">
                                        {item.socket
                                            ? <span>Сокет: <b>{item.socket}</b></span>
                                            : <span>Стандарт: <b>Універсальний</b></span>}
                                        <span>
                                            {item.type === PSU ? 'Потужність: ' : 'Споживання: '}
                                            <b>{item.watts} Вт</b>
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                <div className="sidebar-footer">
                    <div className="stat-row">
                        <span>Споживання ПК:</span>
                        <strong>{systemWatts} Вт</strong>
                    </div>
                    <div className="stat-row psu-row">
                        <span>Живлення (БЖ):</span>
                        {selectedPsu ? (
                            <strong className={psuInsufficient ? 'red' : 'green'}>
                                {selectedPsu.watts} Вт {psuInsufficient && '(Мало!)'}
                            </strong>
                        ) : (
                            <span className="gray">від {Math.round(systemWatts * 1.4)} Вт</span>
                        )}
                    </div>
                    <div className="stat-row total-row">
                        <span>Разом:</span>
                        <strong className="green">{totalPrice} грн</strong>
                    </div>
                    <CurrencyConverter totalUah={totalPrice} />
                    <button className="btn btn-full" onClick={onSave}>
                        ✓ Зберегти збірку
                    </button>
                </div>
            </aside>

            <main className="workspace">
                {!mobo ? (
                    <div
                        className="start-plus-card"
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectingType(MOBO)}
                        onKeyDown={onEnter(() => setSelectingType(MOBO))}
                    >
                        <span className="start-plus-symbol">+</span>
                        <span className="start-plus-text">Обрати материнську плату</span>
                    </div>
                ) : (
                    <div>
                        <div className="mobo-head">
                            <div>
                                <small className="green">Основа збірки ({mobo.socket}):</small>
                                <h3>{mobo.name}</h3>
                            </div>
                            <button className="btn btn-outline" onClick={() => setSelectingType(MOBO)}>
                                Змінити плату
                            </button>
                        </div>

                        <div className="rig-layout">
                            <div className="board-stage">
                                <HardwareImage key={mobo.id} baseName="motherboard" alt={MOBO} className="mobo-bg" />

                                <PartSlot
                                    part={build[CPU]}
                                    slotClass="slot-cpu"
                                    baseName="cpu"
                                    label="Процесор"
                                    plusSize="26px"
                                    onClick={() => setSelectingType(CPU)}
                                />
                                <PartSlot
                                    part={build[RAM]}
                                    slotClass="slot-ram"
                                    baseName="ram"
                                    label="ОЗП"
                                    plusSize="26px"
                                    onClick={() => setSelectingType(RAM)}
                                />
                                <PartSlot
                                    part={build[GPU]}
                                    slotClass="slot-gpu"
                                    baseName="gpu"
                                    label="Відеокарта"
                                    plusSize="24px"
                                    onClick={() => setSelectingType(GPU)}
                                />
                            </div>

                            <div className="psu-connector-wrap">
                                <div className="psu-cable" title="Кабель живлення 24-pin ATX"></div>
                                <div
                                    className={`psu-slot-box ${selectedPsu ? 'installed' : ''}`}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={selectedPsu ? `${PSU}: ${selectedPsu.name}` : `Обрати: ${PSU}`}
                                    onClick={() => setSelectingType(PSU)}
                                    onKeyDown={onEnter(() => setSelectingType(PSU))}
                                >
                                    {selectedPsu ? (
                                        <>
                                            <HardwareImage key={selectedPsu.id} baseName="psu" alt={selectedPsu.name} className="part-visual" />
                                            <span className="slot-tooltip">
                                                {selectedPsu.name} ({selectedPsu.watts} Вт) • {selectedPsu.price} грн
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="slot-plus" style={{ fontSize: '30px' }}>+</span>
                                            <span style={{ fontSize: '12px', marginTop: '4px' }}>Блок живлення</span>
                                            <small style={{ fontSize: '10px', color: '#888', marginTop: '4px' }}>24-pin ATX</small>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {selectingType && (
                <div className="modal-backdrop" onClick={() => setSelectingType(null)}>
                    <div
                        className="modal-box"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="modal-title"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="modal-head">
                            <h3 id="modal-title">Оберіть: {selectingType}</h3>
                            <button
                                className="btn btn-danger"
                                style={{ padding: '4px 10px' }}
                                aria-label="Закрити"
                                onClick={() => setSelectingType(null)}
                            >
                                ✕
                            </button>
                        </div>

                        {parts.filter(p => p.type === selectingType).map(part => {
                            const incompatible = mobo && part.type === CPU && part.socket !== mobo.socket;
                            return (
                                <div
                                    key={part.id}
                                    className="part-row modal-part"
                                    style={{ opacity: incompatible ? 0.5 : 1 }}
                                >
                                    <div>
                                        <strong>{part.name}</strong><br />
                                        <small className={incompatible ? 'red' : 'green'}>
                                            {part.socket ? `Сокет: ${part.socket} | ` : ''}
                                            {wattsLabel(part)} | {part.price} грн
                                            {incompatible && ' (Несумісно з платою)'}
                                        </small>
                                    </div>
                                    <button className="btn" onClick={() => handleSelectPart(part)}>Встановити</button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    );
}

function CatalogPage({ parts }) {
    const { Link, useSearchParams, useNavigate } = ReactRouterDOM;
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    return (
        <Shared.CatalogView
            parts={parts}
            filter={searchParams.get('type') || 'ALL'}
            Link={Link}
            onNavigate={navigate}
        />
    );
}

function AccountPage({ account, onLogout, onOpenLogin }) {
    const { Link } = ReactRouterDOM;

    return (
        <Shared.AccountView
            account={account}
            Link={Link}
            onLogout={onLogout}
            onOpenLogin={onOpenLogin}
        />
    );
}

function SavedBuild({ savedBuild, onLoad, onDownload, onDelete }) {
    return (
        <div className="part-row">
            <div className="flex-between">
                <strong>Збірка #{savedBuild.id} ({savedBuild.author})</strong>
                <span className="green">{savedBuild.total_price} грн</span>
            </div>
            <small className="build-date">{savedBuild.date}</small>
            <div className="build-parts">
                {savedBuild.parts.map(p => p.name).join(' • ')}
            </div>
            <div className="build-actions">
                <button className="btn btn-mini btn-load" onClick={() => onLoad(savedBuild)}>
                    ↑ На плату
                </button>
                <button
                    className="btn btn-outline btn-mini"
                    onClick={() => onDownload(savedBuild)}
                    title="Завантажити кошторис у .txt"
                >
                    ↓ .TXT
                </button>
                <button
                    className="btn btn-danger btn-mini"
                    onClick={() => onDelete(savedBuild.id)}
                    title="Видалити збірку"
                    aria-label={`Видалити збірку #${savedBuild.id}`}
                >
                    ✕
                </button>
            </div>
        </div>
    );
}

function downloadBuildTxt(savedBuild) {
    const wattsSum = savedBuild.parts
        .filter(p => p.type !== PSU)
        .reduce((sum, p) => sum + Number(p.watts || 0), 0);

    const lines = [
        `=== КОШТОРИС ЗБІРКИ ПК #${savedBuild.id} ===`,
        `Автор: ${savedBuild.author}`,
        `Дата збереження: ${savedBuild.date}`,
        `----------------------------------------`,
        ...savedBuild.parts.map(p => {
            const specs = [
                p.socket ? `сокет ${p.socket}` : null,
                p.type === PSU ? `потужність ${p.watts} Вт` : `${p.watts} Вт`
            ].filter(Boolean).join(', ');
            return `• ${p.type}: ${p.name} (${specs}) — ${p.price} грн`;
        }),
        `----------------------------------------`,
        `Розрахункове споживання системи: ${wattsSum} Вт`,
        `ЗАГАЛЬНА ВАРТІСТЬ: ${savedBuild.total_price} грн`
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pc_build_${savedBuild.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
}

function BuildsPage({ username, onLoadBuild, onBuildsChanged, showToast, onOpenLogin }) {
    const [builds, setBuilds] = useState([]);
    const [limit, setLimit] = useState(3);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function loadBuilds(newLimit) {
        setLoading(true);
        setError('');

        const res = await fetch(`/api/builds?limit=${newLimit}`).catch(() => null);
        if (res && res.ok) {
            setBuilds(await res.json());
            setLimit(newLimit);
        } else {
            setError('Не вдалося завантажити збірки');
        }
        setLoading(false);
    }

    useEffect(() => {
        if (username) loadBuilds(3);
    }, [username]);

    async function handleDelete(id) {
        const { ok } = await sendJson(`/api/builds/${id}`, 'DELETE');
        if (ok) {
            showToast(`✕ Збірку #${id} видалено!`);
            loadBuilds(limit);
            onBuildsChanged();
        }
    }

    const hasMore = builds.length >= limit;

    return (
        <main className="catalog-area">
            <h1>Збережені збірки</h1>

            {!username ? (
                <>
                    <p className="catalog-note">Збережені збірки доступні лише після авторизації.</p>
                    <button className="btn account-btn" onClick={onOpenLogin}>◉ Авторизація</button>
                </>
            ) : (
                <div className="builds-list">
                    {error && <p className="form-error" role="alert">{error}</p>}
                    {!error && builds.length === 0 && !loading && (
                        <p className="empty-text">Збережених збірок поки немає.</p>
                    )}
                    {builds.map(b => (
                        <SavedBuild
                            key={b.id}
                            savedBuild={b}
                            onLoad={onLoadBuild}
                            onDownload={downloadBuildTxt}
                            onDelete={handleDelete}
                        />
                    ))}
                    {loading && <p className="empty-text" role="status">↻ Завантаження...</p>}
                    {hasMore && (
                        <button
                            className="btn btn-outline more-btn"
                            disabled={loading}
                            onClick={() => loadBuilds(limit + 3)}
                        >
                            Завантажити ще збірки
                        </button>
                    )}
                </div>
            )}
        </main>
    );
}

function NotFoundPage() {
    const { Link } = ReactRouterDOM;

    return (
        <main className="catalog-area">
            <h1>Сторінку не знайдено</h1>
            <p className="catalog-note">
                Перейдіть на <Link to="/" className="green">головну</Link>.
            </p>
        </main>
    );
}
