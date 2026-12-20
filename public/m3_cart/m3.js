'use strict';

document.addEventListener('DOMContentLoaded', loadCart);

async function loadCart(){
    const response = await fetch('/api/cart');
    const result = await response.json();

    const message = document.getElementById('message');

    if (!response.ok){
        message.textContent = 'Please log in to view your cart.';
        return;
    }

    displayCart(result);
}

function displayCart(result){
    const list = document.getElementById('cart-items');
    const total = document.getElementById('cart-total');

    list.innerHTML = '';

    if (!result.data || result.data.length === 0){
        list.textContent = 'Your cart is empty.';
        total.textContent = '0.00';
        return;
    }

    result.data.forEach(function(item){
        const div = document.createElement('div');

        div.className = 'cart-item';

        div.innerHTML = `
            <h3>Product #${item.product_id}</h3>
            <p>Price: $${Number(item.unit_price).toFixed(2)}</p>
            <p>Quantity: ${item.qty}</p>
            <p>Subtotal: $${Number(item.subtotal).toFixed(2)}</p>

            <input type="number" min="1"
                value="${item.qty}" id="qty-${item.id}">

            <button onclick="updateQuantity(${item.id})">
                Update
            </button>

            <button class="remove" onclick="removeItem(${item.id})">
                Remove
            </button>
        `;

        list.appendChild(div);
    });

    total.textContent = Number(result.total).toFixed(2);
}

async function updateQuantity(id){
    const quantity = Number(
        document.getElementById('qty-' + id).value
    );

    if (!Number.isInteger(quantity) || quantity < 1){
        alert('Enter a valid quantity.');
        return;
    }

    const response = await fetch('/api/cart/' + id , {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ qty: quantity })
    });

    if (response.ok){
        loadCart();
    } else {
        alert('Could not update quantity.');
    }
}

async function removeItem(id){
    const response = await fetch('/api/cart/' + id, {
        method: 'DELETE'
    });

    if (response.ok){
        loadCart();
    } else {
        alert('Could not remove item.');
    }
}

function checkout(){
    alert('Checkout is not available yet.');
}
