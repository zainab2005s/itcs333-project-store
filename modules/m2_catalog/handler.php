<?php
declare(strict_types=1);

$rest   = $GLOBALS['__route']['rest'] ?? '';
$method = http_method();
$pdo    = db();

function m2_product_row(array $r): array
{
    return [
        'id'          => (int) $r['id'],
        'category_id' => (int) $r['category_id'],
        'name'        => (string) $r['name'],
        'price'       => (float) $r['price'],
        'stock'       => (int) $r['stock'],
    ];
}

switch (true) {

    case $method === 'GET' && $rest === '/products': {
        $sql  = 'SELECT id, category_id, name, price, stock FROM products WHERE 1=1';
        $args = [];

        $catId = param_id($_GET['category_id'] ?? null);
        if ($catId !== null) {
            $sql   .= ' AND category_id = ?';
            $args[] = $catId;
        }

        $q = isset($_GET['q']) ? trim((string) $_GET['q']) : '';
        if ($q !== '') {
            $sql   .= ' AND name LIKE ?';
            $args[] = '%' . $q . '%';
        }

        $sql .= ' ORDER BY id';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($args);
        $rows = array_map('m2_product_row', $stmt->fetchAll());

        send_json(200, ['data' => $rows]);
    }

    case $method === 'GET' && preg_match('#^/products/([^/]+)$#', $rest, $m): {
        $id = param_id($m[1]);
        if ($id === null) {
            send_error(404, 'NOT_FOUND');
        }

        $stmt = $pdo->prepare(
            'SELECT id, category_id, name, price, stock FROM products WHERE id = ?'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if (!$row) {
            send_error(404, 'NOT_FOUND');
        }

        send_json(200, m2_product_row($row));
    }

    case $method === 'GET' && $rest === '/categories': {
        $stmt = $pdo->query('SELECT id, name FROM categories ORDER BY id');

        $data = array_map(
            static fn(array $r): array => [
                'id'   => (int) $r['id'],
                'name' => (string) $r['name'],
            ],
            $stmt->fetchAll()
        );

        send_json(200, ['data' => $data]);
    }

    default:
        send_error(404, 'NOT_FOUND');
}