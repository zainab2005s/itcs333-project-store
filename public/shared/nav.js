'use strict';
// Shared navbar + error banner for EVERY module page (one file, whole team uses it).
// Edit SITE_LINKS once so the hrefs match the real page names, then everybody pulls.

const SITE_LINKS = [
  { label: 'Home',      href: '/' },
  { label: 'Catalog',   href: '/catalog/index.html' },
  { label: 'Cart',      href: '/cart/index.html' },
  { label: 'Checkout',  href: '/orders/checkout.html' },
  { label: 'My Orders', href: '/orders/history.html' },
  { label: 'Admin',     href: '/admin/index.html' },
];
const LOGIN_PAGE = '/auth/login.html';

document.addEventListener('DOMContentLoaded', async () => {
  let host = document.getElementById('site-nav');
  if (!host) {
    host = document.createElement('div');
    host.id = 'site-nav';
    document.body.prepend(host);
  }

  const links = SITE_LINKS.map((l) => {
    const active = location.pathname === l.href ? ' active' : '';
    return `<li class="nav-item"><a class="nav-link${active}" href="${l.href}">${l.label}</a></li>`;
  }).join('');

  host.innerHTML = `
    <nav class="navbar navbar-expand-md navbar-dark bg-dark">
      <div class="container">
        <a class="navbar-brand" href="/">Campus Marketplace</a>
        <ul class="navbar-nav me-auto">${links}</ul>
        <span class="navbar-text" id="nav-user"></span>
      </div>
    </nav>`;

  // The error banner used by apiFetch() in app.js
  if (!document.getElementById('error-banner')) {
    const b = document.createElement('div');
    b.id = 'error-banner';
    b.className = 'alert alert-warning container mt-3';
    b.style.display = 'none';
    host.after(b);
  }

  // Who is logged in? (auth contract: GET /api/auth/me)
  const box = document.getElementById('nav-user');
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const me = await res.json();
      box.textContent = 'Hi, ' + me.username + ' ';
      const out = document.createElement('button');
      out.className = 'btn btn-sm btn-outline-light ms-2';
      out.textContent = 'Logout';
      out.onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        location.href = LOGIN_PAGE;
      };
      box.appendChild(out);
    } else {
      box.innerHTML = `<a class="btn btn-sm btn-outline-light" href="${LOGIN_PAGE}">Login</a>`;
    }
  } catch (e) {
    box.textContent = '';
  }
});