(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('react'));
    } else {
        root.Shared = factory(root.React);
    }
})(this, function (React) {
    const h = React.createElement;

    const CATEGORIES = [
        { type: 'Материнська плата', title: 'Материнські плати', label: 'Материнські плати', hasSocket: true, powerLabel: 'Споживання' },
        { type: 'Процесор', title: 'Процесори (CPU)', label: 'Процесори', hasSocket: true, powerLabel: 'TDP / Споживання' },
        { type: 'Відеокарта', title: 'Відеокарти (GPU)', label: 'Відеокарти', hasSocket: false, powerLabel: 'Споживання' },
        { type: 'ОЗП', title: 'Оперативна пам’ять (RAM)', label: 'Оперативна пам\'ять', hasSocket: false, powerLabel: 'Споживання' },
        { type: 'Блок живлення', title: 'Блоки живлення (PSU)', label: 'Блоки живлення', hasSocket: false, powerLabel: 'Потужність' }
    ];

    const BOARD_AREAS = [
        { type: 'Процесор', coords: '107,75,158,126' },
        { type: 'ОЗП', coords: '143,32,218,167' },
        { type: 'Відеокарта', coords: '20,160,211,195' },
        { type: 'Материнська плата', coords: '0,0,300,300' }
    ];

    const THUMBS = [
        { type: 'Процесор', image: 'cpu' },
        { type: 'ОЗП', image: 'ram' },
        { type: 'Відеокарта', image: 'gpu' },
        { type: 'Блок живлення', image: 'psu' }
    ];

    function themeLabel(theme) {
        return theme === 'dark-night' ? '☾ Ніч' : '☼ День';
    }

    function catalogLink(type) {
        return type === 'ALL' ? '/catalog' : `/catalog?type=${encodeURIComponent(type)}`;
    }

    function DefaultLink({ to, children, ...rest }) {
        return h('a', { href: to, ...rest }, children);
    }

    function SiteHeader({ active, username, themeLabel, Link, onLoginClick }) {
        const NavLink = Link || DefaultLink;

        return h('header', { className: 'main-header' },
            h('nav', { 'aria-label': 'Головна навігація' },
                h(NavLink, { to: '/', className: active === 'home' ? 'active' : '' }, 'Головна (Конфігуратор)'),
                h(NavLink, { to: '/catalog', className: active === 'catalog' ? 'active' : '' }, 'Каталог комплектуючих')
            ),
            h('div', { className: 'header-right' },
                h('span', { className: 'theme-label' }, 'Сервер: ' + themeLabel),
                h('button', { id: 'loginBtn', onClick: onLoginClick, 'aria-label': 'Авторизація та кабінет' },
                    '◉ ' + (username ? `Кабінет (${username})` : 'Авторизація')
                )
            )
        );
    }

    function CatalogIntro({ Link, onNavigate }) {
        function areaClick(type) {
            if (!onNavigate) return undefined;
            return e => {
                e.preventDefault();
                onNavigate(catalogLink(type));
            };
        }

        return h('section', { className: 'catalog-intro' },
            h('figure', { className: 'board-figure' },
                h('img', {
                    src: 'images/motherboard.png',
                    width: 300,
                    height: 300,
                    alt: 'Схема материнської плати',
                    useMap: '#board-map'
                }),
                h('map', { name: 'board-map' },
                    BOARD_AREAS.map(area => h('area', {
                        key: area.type,
                        shape: 'rect',
                        coords: area.coords,
                        href: catalogLink(area.type),
                        alt: area.type,
                        title: area.type,
                        onClick: areaClick(area.type)
                    }))
                ),
                h('figcaption', null, 'Натисніть на слот, щоб побачити такі деталі')
            ),
            h('div', { className: 'thumbs' },
                THUMBS.map(item => h('figure', { key: item.type },
                    h(Link, { to: catalogLink(item.type) },
                        h('img', { src: `images/${item.image}.png`, width: 90, height: 90, alt: item.type })
                    ),
                    h('figcaption', null, item.type)
                ))
            ),
            h('div', { className: 'intro-text' },
                h('h3', null, 'Обов\'язкові компоненти:'),
                h('ul', { className: 'parts-list' },
                    h('li', null, 'Материнська плата'),
                    h('li', null, 'Процесор (CPU)'),
                    h('li', null, 'Відеокарта (GPU)'),
                    h('li', null, 'Оперативна пам\'ять (RAM)'),
                    h('li', null, 'Блок живлення (PSU)')
                ),
                h('h3', null, 'Порядок збирання:'),
                h('ol', { className: 'parts-list' },
                    h('li', null, 'Обрати материнську плату потрібної платформи (AMD або Intel)'),
                    h('li', null, 'Встановлювати сумісні бажані комплектуючі')
                )
            )
        );
    }

    function CategoryTable({ category, parts }) {
        const items = parts
            .filter(p => p.type === category.type)
            .sort((a, b) => Number(a.price) - Number(b.price));

        if (items.length === 0) return null;

        return h('section', { className: 'category-section' },
            h('h2', { className: 'category-title' }, `${category.title} (${items.length})`),
            h('table', { className: 'components-table', 'aria-label': category.title },
                h('thead', null,
                    h('tr', null,
                        h('th', null, '№'),
                        h('th', null, 'Модель'),
                        category.hasSocket && h('th', null, 'Сокет'),
                        h('th', null, category.powerLabel),
                        h('th', null, 'Ціна')
                    )
                ),
                h('tbody', null,
                    items.map((part, index) => h('tr', { key: part.id },
                        h('td', null, index + 1),
                        h('td', null, h('strong', null, part.name)),
                        category.hasSocket && h('td', null, part.socket || '—'),
                        h('td', null, `${part.watts} Вт`),
                        h('td', { className: 'price-cell' }, `${part.price} грн`)
                    ))
                )
            )
        );
    }

    function CatalogView({ parts, filter, Link, onNavigate }) {
        const NavLink = Link || DefaultLink;
        const activeFilter = CATEGORIES.some(c => c.type === filter) ? filter : 'ALL';
        const visible = CATEGORIES.filter(c => activeFilter === 'ALL' || c.type === activeFilter);
        const filters = [{ type: 'ALL', label: 'Усі категорії' }, ...CATEGORIES];

        return h('main', { className: 'catalog-area' },
            h('h1', null, 'Каталог доступних комплектуючих'),
            h('p', { className: 'catalog-note' },
                'Усі комплектуючі упорядковано за категоріями та синхронізовано з базою даних (',
                h('code', null, 'parts.json'),
                ').'
            ),
            h(CatalogIntro, { Link: NavLink, onNavigate }),
            h('nav', { className: 'filter-bar', 'aria-label': 'Фільтр за категоріями' },
                filters.map(f => h(NavLink, {
                    key: f.type,
                    to: catalogLink(f.type),
                    className: 'filter-btn' + (f.type === activeFilter ? ' active' : ''),
                    'aria-current': f.type === activeFilter ? 'true' : undefined
                }, f.label))
            ),
            h('div', { id: 'catalog-sections' },
                visible.map(category => h(CategoryTable, { key: category.type, category, parts }))
            )
        );
    }

    function AccountView({ account, Link, onLogout, onOpenLogin }) {
        const NavLink = Link || DefaultLink;

        if (!account) {
            return h('main', { className: 'catalog-area' },
                h('h1', null, 'Особистий кабінет'),
                h('p', { className: 'catalog-note' }, 'Щоб побачити свій кабінет, спочатку увійдіть або зареєструйтесь.'),
                h('button', { className: 'btn account-btn', onClick: onOpenLogin }, '◉ Авторизація')
            );
        }

        return h('main', { className: 'catalog-area' },
            h('h1', null, 'Особистий кабінет'),
            h('dl', { className: 'account-info' },
                h('dt', null, 'Користувач'),
                h('dd', null, account.username),
                h('dt', null, 'Роль'),
                h('dd', null, account.role === 'admin' ? 'Адміністратор' : 'Користувач'),
                h('dt', null, 'Збережених збірок'),
                h('dd', null, String(account.buildsCount)),
                h('dt', null, 'Загальна вартість збірок'),
                h('dd', null, `${account.totalPrice} грн`),
                h('dt', null, 'Остання збірка'),
                h('dd', null, account.lastBuildDate || '—')
            ),
            account.role === 'admin' && h('p', { className: 'catalog-note' },
                'Панель адміністратора доступна у вікні авторизації (кнопка ◉ у шапці).'
            ),
            h('div', { className: 'account-actions' },
                h(NavLink, { to: '/builds', className: 'btn' }, '≡ Мої збережені збірки'),
                h('button', { className: 'btn btn-outline', onClick: onLogout }, 'Вийти')
            )
        );
    }

    return { themeLabel, catalogLink, SiteHeader, CatalogView, AccountView };
});
