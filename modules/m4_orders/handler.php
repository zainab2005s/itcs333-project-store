<?php
declare(strict_types=1);

/**
 * ITCS333 Project — m4_orders handler.
 * Endpoints (see contracts/orders.md):
 *   POST /api/orders        checkout (cart -> order, decrement stock, clear cart)
 *   GET  /api/orders        order history of the current user
 *   GET  /api/orders/{id}   one order with items (owner or admin)
 *
 * Auth: relies on the session contract from M1 ($_SESSION['user_id']).
 * Portable SQL only (prepared statements, no engine-specific syntax).
 */

$rest = rtrim($GLOBALS['__route']['rest'] ?? '', '/');
$method = http_method();
$pdo = db();

function m4_require_user(): int
{
    if (empty($_SESSION['user_id'])) {
        send_error(401, 'AUTH_REQUIRED');
    }
    return (int) $_SESSION['user_id'];
}

function m4_now(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

function m4_is_admin(PDO $pdo, int $uid): bool
{
    $stmt = $pdo->prepare('SELECT is_admin FROM users WHERE id = ?');
    $stmt->execute([$uid]);
    $row = $stmt->fetch();
    return $row && (int) $row['is_admin'] === 1;
}

function m4_order_with_items(PDO $pdo, array $order): array
{
    $stmt = $pdo->prepare(
        'SELECT product_id, qty, unit_price FROM order_items WHERE order_id = ? ORDER BY id'
    );
    $stmt->execute([(int) $order['id']]);
    $items = array_map(static fn($i) => [
        'product_id' => (int) $i['product_id'],
        'qty' => (int) $i['qty'],
        'unit_price' => (float) $i['unit_price'],
    ], $stmt->fetchAll());

    return [
        'id' => (int) $order['id'],
        'user_id' => (int) $order['user_id'],
        'total' => (float) $order['total'],
        'created_at' => $order['created_at'],
        'items' => $items,
    ];
}

/** POST /api/orders — checkout. */
function m4_checkout(PDO $pdo): void
{
    $uid = m4_require_user();

    $cart = $pdo->prepare(
        'SELECT c.product_id, c.qty, p.price
         FROM cart_items c JOIN products p ON p.id = c.product_id
         WHERE c.user_id = ? ORDER BY c.id'
    );
    $cart->execute([$uid]);
    $lines = $cart->fetchAll();
    if (!$lines) {
        send_error(400, 'CART_EMPTY');
    }

    $failedProduct = null;
    $order = null;

    $pdo->beginTransaction();
    try {
        // Atomic stock decrement: succeeds only if enough stock remains.
        $decStock = $pdo->prepare(
            'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
        );
        $total = 0.0;
        foreach ($lines as $l) {
            $qty = (int) $l['qty'];
            $pid = (int) $l['product_id'];
            $decStock->execute([$qty, $pid, $qty]);
            if ($decStock->rowCount() !== 1) {
                $failedProduct = $pid;
                break;
            }
            $total += (float) $l['price'] * $qty;
        }

        if ($failedProduct === null) {
            $total = round($total, 2);
            $orderId = db_insert_and_get_id($pdo, 'orders', [
                'user_id' => $uid,
                'total' => $total,
                'created_at' => m4_now(),
            ]);
            $insItem = $pdo->prepare(
                'INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES (?, ?, ?, ?)'
            );
            foreach ($lines as $l) {
                $insItem->execute([
                    $orderId,
                    (int) $l['product_id'],
                    (int) $l['qty'],
                    (float) $l['price'],
                ]);
            }
            $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?')->execute([$uid]);

            $get = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
            $get->execute([$orderId]);
            $order = $get->fetch();
            $pdo->commit();
        } else {
            $pdo->rollBack();
        }
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        send_error(500, 'SERVER_ERROR');
    }

    // send_* helpers exit, so they are called only after the transaction is closed.
    if ($failedProduct !== null) {
        send_error(409, 'INSUFFICIENT_STOCK', ['product_id' => $failedProduct]);
    }
    send_json(201, m4_order_with_items($pdo, $order));
}

/** GET /api/orders — history. */
function m4_list(PDO $pdo): void
{
    $uid = m4_require_user();
    $stmt = $pdo->prepare(
        'SELECT id, total, created_at FROM orders WHERE user_id = ? ORDER BY id DESC'
    );
    $stmt->execute([$uid]);
    $rows = array_map(static fn($o) => [
        'id' => (int) $o['id'],
        'total' => (float) $o['total'],
        'created_at' => $o['created_at'],
    ], $stmt->fetchAll());
    send_json(200, ['data' => $rows]);
}

/** GET /api/orders/{id} — detail (owner or admin). */
function m4_detail(PDO $pdo, int $id): void
{
    $uid = m4_require_user();
    $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $stmt->execute([$id]);
    $order = $stmt->fetch();
    if (!$order) {
        send_error(404, 'NOT_FOUND');
    }
    if ((int) $order['user_id'] !== $uid && !m4_is_admin($pdo, $uid)) {
        send_error(403, 'FORBIDDEN');
    }
    send_json(200, m4_order_with_items($pdo, $order));
}

if ($method === 'POST' && $rest === '') {
    m4_checkout($pdo);
} elseif ($method === 'GET' && $rest === '') {
    m4_list($pdo);
} elseif ($method === 'GET' && preg_match('#^/(\d+)$#', $rest, $mm)) {
    m4_detail($pdo, (int) $mm[1]);
}

send_error(404, 'NOT_FOUND');