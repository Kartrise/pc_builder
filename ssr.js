const fs = require('fs');
const path = require('path');
const React = require('react');
const { renderToString } = require('react-dom/server');
const Shared = require('./public/shared.js');

const h = React.createElement;
const TEMPLATE_FILE = path.join(__dirname, 'public', 'index.html');

function renderContent(route, data) {
    const header = h(Shared.SiteHeader, {
        active: route,
        username: data.user ? data.user.username : '',
        themeLabel: Shared.themeLabel(data.theme)
    });

    let main = null;
    if (route === 'catalog') {
        main = h(Shared.CatalogView, { parts: data.parts, filter: data.filter });
    } else if (route === 'account') {
        main = h(Shared.AccountView, { account: data.account });
    }

    return renderToString(h('div', null, header, main));
}

function renderPage(route, data) {
    const template = fs.readFileSync(TEMPLATE_FILE, 'utf-8');

    const initial = {
        session: {
            theme: data.theme,
            username: data.user ? data.user.username : '',
            role: data.user ? data.user.role : 'user'
        },
        parts: data.parts,
        account: data.account
    };
    const initialJson = JSON.stringify(initial).replace(/</g, '\\u003c');
    const content = route === 'home' || route === 'builds' ? '' : renderContent(route, data);

    return template
        .replace('<body>', () => `<body class="${data.theme}">`)
        .replace('<!--ssr-->', () => content)
        .replace('<!--initial-->', () => `<script>window.__INITIAL__ = ${initialJson};</script>`);
}

module.exports = { renderPage };
