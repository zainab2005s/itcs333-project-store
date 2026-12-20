'use strict';
// m4_orders pages: checkout, history, detail.
// Uses apiFetch() / escapeHtml() from /app.js. Talks to other modules only through their JSON contracts.

const nameCache = {};

// Show the product name (catalog contract); fall back to "Product #id".
async function productName(id) {
    if (nameCache[id]) return nameCache[id];
    let name = 'Product #' + id;
    try {
        const res = await fetch('/api/catalog/products/' + id);
        if (res.ok) {
            const p = await res.json();
            if (p && p.name) name = p.name;
        }
    } catch (e) { /* keep the fallback */ }
    nameCache[id] = name;
    return name;
}

function money(n) { return '$' + Number(n).toFixed(2); }

function setMessage(text, cls) {
    const m = document.getElementById('message');
    m.textContent = text;
    m.className = 'total ' + cls;
}

function initCheckout() {
    const btn = document.getElementById('place-order-btn');
    if (!btn) return;

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Processing...';

        const res = await apiFetch('/api/orders', { method: 'POST' });
        if (!res) { btn.disabled = false; btn.textContent = 'Place Order'; return; }

        if (res.status === 201) {
            const order = await res.json();
            const m = document.getElementById('message');
            m.className = 'total ok';
            m.innerHTML = 'Order placed successfully! <a href="/orders/detail.html?id=' + order.id + '">View order #' + order.id + '</a>';
            btn.textContent = 'Order placed';
            return;
        }
        if (res.status === 400) {
            setMessage('Your cart is empty!', 'err');
        } else if (res.status === 401) {
            setMessage('Please log in first.', 'err');
        } else if (res.status === 409) {
            const body = await res.json();
            setMessage('Not enough stock for ' + (await productName(body.product_id)) + '.', 'err');
        } else {
            setMessage('Could not place the order.', 'err');
        }
        btn.disabled = false;
        btn.textContent = 'Place Order';
    });
}

async function initHistory() {
    const list = document.getElementById('orders-list');
    if (!list) return;

    const res = await apiFetch('/api/orders');
    if (!res) { list.textContent = 'Orders are unavailable right now.'; return; }

    if (res.status === 401) {
        list.innerHTML = '<p>Please <a href="/auth/login.html">log in</a> to view your orders.</p>';
        return;
    }

    const body = await res.json();
    if (!body.data || body.data.length === 0) {
        list.innerHTML = '<p>No orders found.</p>';
        return;
    }

    list.innerHTML = body.data.map((order) => `
        <div class="card row">
            <span>Order #${order.id} &mdash; ${money(order.total)} &mdash; ${escapeHtml(order.created_at)}</span>
            <a class="btn" href="/orders/detail.html?id=${order.id}">View Details</a>
        </div>
    `).join('');
}

async function initDetail() {
    const container = document.getElementById('order-detail');
    if (!container) return;

    const orderId = new URLSearchParams(window.location.search).get('id');
    if (!orderId) { container.innerHTML = '<p>Order ID is missing.</p>'; return; }

    const res = await apiFetch('/api/orders/' + encodeURIComponent(orderId));
    if (!res) { container.textContent = 'Orders are unavailable right now.'; return; }

    if (res.status === 401) { container.innerHTML = '<p>Please <a href="/auth/login.html">log in</a> first.</p>'; return; }
    if (res.status === 403) { container.innerHTML = '<p>You are not allowed to view this order.</p>'; return; }
    if (res.status === 404) { container.innerHTML = '<p>Order not found.</p>'; return; }

    const order = await res.json();
    const rows = await Promise.all(order.items.map(async (item) => `
        <tr>
            <td>${escapeHtml(await productName(item.product_id))}</td>
            <td>${item.qty}</td>
            <td>${money(item.unit_price)}</td>
            <td>${money(item.unit_price * item.qty)}</td>
        </tr>`));

    container.innerHTML = `
        <h3>Order #${order.id}</h3>
        <p>Date: ${escapeHtml(order.created_at)}</p>
        <table>
            <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
            <tbody>${rows.join('')}</tbody>
        </table>
        <p class="total">Total: ${money(order.total)}</p>`;
}

document.addEventListener('DOMContentLoaded', () => {
    initCheckout();
    initHistory();
    initDetail();
});
