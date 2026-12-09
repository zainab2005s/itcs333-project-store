'use strict';

function initCheckout() {
    const btn = document.getElementById('place-order-btn');
    if (!btn) return; 

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = 'Processing...';
        
        const res = await apiFetch('/api/orders', { method: 'POST' });
        if (!res) { btn.disabled = false; return; }

        if (res.status === 201) {
            document.getElementById('message').innerHTML = 'Order placed successfully! <a href="history.html">View Orders</a>';
            document.getElementById('message').style.color = 'green';
        } else if (res.status === 400) {
            document.getElementById('message').textContent = 'Your cart is empty!';
            document.getElementById('message').style.color = 'red';
            btn.disabled = false;
            btn.textContent = 'Place Order';
        } else if (res.status === 401) {
            document.getElementById('message').textContent = 'Please log in first.';
            document.getElementById('message').style.color = 'red';
        }
    });
}


async function initHistory() {
    const list = document.getElementById('orders-list');
    if (!list) return; 

    const res = await apiFetch('/api/orders');
    if (!res) return;

    if (res.status === 401) {
        list.innerHTML = '<li>Please log in to view your orders.</li>';
        return;
    }

    const body = await res.json();
    if (!body.data || body.data.length === 0) {
        list.innerHTML = '<li>No orders found.</li>';
        return;
    }

    list.innerHTML = body.data.map(order => `
        <li>
            Order #${order.id} - Total: $${Number(order.total).toFixed(2)} - Date: ${order.created_at}
            <a href="detail.html?id=${order.id}">View Details</a>
        </li>
    `).join('');
}


async function initDetail() {
    const container = document.getElementById('order-detail');
    if (!container) return; 

    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('id');

    if (!orderId) {
        container.innerHTML = '<p>Order ID is missing.</p>';
        return;
    }

    const res = await apiFetch(`/api/orders/${orderId}`);
    if (!res) return;

    if (res.status === 404) {
        container.innerHTML = '<p>Order not found.</p>';
        return;
    }

    const order = await res.json();
    let itemsHtml = order.items.map(item => `
        <li>Product ID: ${item.product_id} - Qty: ${item.qty} - Price: $${Number(item.unit_price).toFixed(2)}</li>
    `).join('');

    container.innerHTML = `
        <h2>Order #${order.id}</h2>
        <p>Date: ${order.created_at}</p>
        <p>Total: $${Number(order.total).toFixed(2)}</p>
        <h3>Items:</h3>
        <ul>${itemsHtml}</ul>
    `;
}
document.addEventListener('DOMContentLoaded', () => {
    initCheckout();
    initHistory();
    initDetail();
});