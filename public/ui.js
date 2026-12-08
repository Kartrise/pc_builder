const { useState, useEffect } = React;

const MOBO = 'Материнська плата';
const CPU = 'Процесор';
const RAM = 'ОЗП';
const GPU = 'Відеокарта';
const PSU = 'Блок живлення';

const emptyBuild = {
    [MOBO]: null,
    [CPU]: null,
    [RAM]: null,
    [GPU]: null,
    [PSU]: null
};

const CURRENCIES = ['USD', 'EUR', 'PLN', 'GBP'];

async function sendJson(url, method, body) {
    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        return { ok: res.ok, status: res.status, data };
    } catch (e) {
        return { ok: false, status: 0, data: { message: 'Немає зв’язку із сервером' } };
    }
}

function wattsLabel(part) {
    return part.type === PSU ? `Потужність: ${part.watts} Вт` : `${part.watts} Вт`;
}

function onEnter(handler) {
    return e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handler();
        }
    };
}

function HardwareImage({ baseName, alt, className }) {
    const [src, setSrc] = useState(`images/${baseName}.png`);

    function handleError() {
        if (src.endsWith('.png')) {
            setSrc(`images/${baseName}.jpg`);
        }
    }

    return <img src={src} alt={alt} className={className} onError={handleError} />;
}

function CurrencyConverter({ totalUah }) {
    const [currency, setCurrency] = useState('USD');
    const [rate, setRate] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    async function fetchRate(code) {
        if (loading) return;

        setLoading(true);
        setError(null);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);

        try {
            const res = await fetch(`https://open.er-api.com/v6/latest/${code}`, { signal: controller.signal });
            if (!res.ok) throw new Error(`Помилка сервера (${res.status})`);

            const data = await res.json();
            if (data.result !== 'success' || typeof data.rates.UAH !== 'number') {
                throw new Error('Некоректна відповідь сервера');
            }
            setRate(data.rates.UAH);
        } catch (e) {
            setRate(null);
            setError(e.name === 'AbortError' ? 'Сервер не відповів вчасно' : 'Офлайн (курс недоступний)');
        } finally {
            clearTimeout(timer);
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchRate(currency);
    }, [currency]);

    return (
        <div className="currency-box">
            <div className="currency-row">
                <span aria-live="polite">
                    {loading && '↻ Завантаження курсу...'}
                    {error && <span className="red">{error}</span>}
                    {!loading && !error && rate && (
                        <>У {currency}: <strong>{(totalUah / rate).toFixed(2)}</strong> (1 {currency} = {rate.toFixed(1)}₴)</>
                    )}
                </span>
                <span className="currency-controls">
                    <select
                        className="currency-select"
                        value={currency}
                        disabled={loading}
                        aria-label="Валюта"
                        onChange={e => setCurrency(e.target.value)}
                    >
                        {CURRENCIES.map(code => <option key={code}>{code}</option>)}
                    </select>
                    <button
                        className="refresh-btn"
                        onClick={() => fetchRate(currency)}
                        disabled={loading}
                        title="Оновити курс"
                        aria-label="Оновити курс"
                    >
                        ↻
                    </button>
                </span>
            </div>
        </div>
    );
}

function PartSlot({ part, slotClass, baseName, label, plusSize, onClick }) {
    return (
        <div
            className={`board-slot ${slotClass} ${part ? 'installed' : ''}`}
            role="button"
            tabIndex={0}
            aria-label={part ? `${label}: ${part.name}` : `Обрати: ${label}`}
            onClick={onClick}
            onKeyDown={onEnter(onClick)}
        >
            {part ? (
                <>
                    <HardwareImage key={part.id} baseName={baseName} alt={part.name} className="part-visual" />
                    <span className="slot-tooltip">{part.name} • {part.price} грн</span>
                </>
            ) : (
                <>
                    <span className="slot-plus" style={{ fontSize: plusSize }}>+</span>
                    <span className="slot-label">{label}</span>
                </>
            )}
        </div>
    );
}
