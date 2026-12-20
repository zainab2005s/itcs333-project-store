'use strict';

// دالة إظهار الأخطاء
function showBanner(message) {
  var banner = document.getElementById('error-banner');
  if (banner) {
    banner.textContent = message;
    banner.style.display = 'block';
  }
}

// 1. جلب التصنيفات
function loadCategories() {
  fetch('/api/catalog/categories')
    .then(function(res) { return res.json(); })
    .then(function(body) {
      if (!body || !body.data) return;
      var select = document.getElementById('categorySelect');
      for (var i = 0; i < body.data.length; i++) {
        var option = document.createElement('option');
        option.value = body.data[i].id;
        option.text = body.data[i].name;
        select.appendChild(option);
      }
    })
    .catch(function() { showBanner('Error loading categories.'); });
}

// 2. جلب المنتجات
function loadProducts() {
  var list = document.getElementById('product-list');
  list.innerHTML = '<p>Loading...</p>';

  var query = document.getElementById('searchInput').value;
  var catId = document.getElementById('categorySelect').value;
  
  var url = '/api/catalog/products';
  var params = [];
  if (query) params.push('q=' + encodeURIComponent(query));
  if (catId) params.push('category_id=' + encodeURIComponent(catId));
  if (params.length > 0) url += '?' + params.join('&');

  fetch(url)
    .then(function(res) {
      if (!res.ok) throw new Error('Network error');
      return res.json();
    })
    .then(function(body) {
      list.innerHTML = '';
      if (!body || !body.data || body.data.length === 0) {
        list.innerHTML = '<p>No products found.</p>';
        return;
      }

      for (var i = 0; i < body.data.length; i++) {
        var p = body.data[i];
        var card = document.createElement('div');
        card.className = 'product-card';
        
        // زر الإضافة للسلة (هذا هو الرابط الذي يربط موديولك بموديول 3)
        card.innerHTML = 
          '<h3>' + p.name + '</h3>' +
          '<p>Price: $' + Number(p.price).toFixed(2) + '</p>' +
          '<p>Stock: ' + p.stock + '</p>' +
          '<button type="button" onclick="addToCart(' + p.id + ')">Add to Cart</button>';
          
        list.appendChild(card);
      }
    })
    .catch(function() { 
      showBanner('Error loading products. Please check server.'); 
    });
}

// 3. دالة إضافة منتج للسلة (تربطك بموديول 3)
function addToCart(productId) {
  fetch('/api/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, qty: 1 })
  })
  .then(function(res) {
    if (res.status === 401) {
      alert('Please login first!');
    } else if (res.ok) {
      alert('Added to cart successfully!');
    } else {
      alert('Failed to add to cart.');
    }
  })
  .catch(function() { alert('Connection error with Cart module.'); });
}

// 4. التشغيل عند تحميل الصفحة
window.onload = function() {
  // تحميل البيانات الأولية
  loadCategories();
  loadProducts();
  
  // 1. ربط الزر الأول (البحث بالاسم)
  var searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', loadProducts);
  }

  // 4. ميزة إضافية: الفلترة التلقائية عند تغيير التصنيف (بدون زر)
  var categorySelect = document.getElementById('categorySelect');
  if (categorySelect) {
    categorySelect.addEventListener('change', function() {
      loadProducts();
    });
  }
};