<?php
// Shared top 10 (#15). GET lists the scores; POST {name, score, lines} adds one.
// Scores come from the browser, so they can be faked; the limits below only stop spam and nonsense.
declare(strict_types=1);

const MAX_NAME = 16;
const MAX_SCORE = 10000000;
const MAX_LINES = 100000;
const MIN_SECONDS_BETWEEN = 15;
const MAX_PER_HOUR = 20;
const KEEP = 10;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $body): never {
    http_response_code($status);
    echo json_encode($body);
    exit;
}

/** Opens the database, creating the folder, a deny-all .htaccess and the table on first use. */
function open_db(): PDO {
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0750, true);
    }
    // The database must never be downloadable over the web.
    if (!is_file("$dir/.htaccess")) {
        file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
    }
    if (!is_file("$dir/index.html")) {
        file_put_contents("$dir/index.html", '');
    }
    $db = new PDO('sqlite:' . $dir . '/scores.sqlite');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->exec('PRAGMA busy_timeout = 3000');
    $db->exec('CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        score INTEGER NOT NULL,
        lines INTEGER NOT NULL,
        who TEXT NOT NULL,
        at INTEGER NOT NULL
    )');
    $db->exec('CREATE INDEX IF NOT EXISTS scores_best ON scores (score DESC, id ASC)');
    return $db;
}

function top_scores(PDO $db): array {
    $rows = $db->query('SELECT name, score, lines FROM scores ORDER BY score DESC, id ASC LIMIT ' . KEEP)
        ->fetchAll(PDO::FETCH_ASSOC);
    return array_map(fn($r) => ['name' => $r['name'], 'score' => (int)$r['score'], 'lines' => (int)$r['lines']], $rows);
}

/** Trims, drops control characters and cuts to the maximum length; null if nothing is left. */
function clean_name(mixed $name): ?string {
    if (!is_string($name)) {
        return null;
    }
    $name = preg_replace('/[\p{C}\p{Z}]+/u', ' ', $name);
    if ($name === null) {
        return null;
    }
    $name = trim($name);
    $name = mb_substr($name, 0, MAX_NAME, 'UTF-8');
    return $name === '' ? null : $name;
}

function whole_number(mixed $value, int $min, int $max): ?int {
    if (is_float($value) && $value == floor($value)) {
        $value = (int)$value;
    }
    return is_int($value) && $value >= $min && $value <= $max ? $value : null;
}

try {
    $db = open_db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        reply(200, ['scores' => top_scores($db)]);
    }
    if ($method !== 'POST') {
        header('Allow: GET, POST');
        reply(405, ['error' => 'Method not allowed']);
    }

    $raw = file_get_contents('php://input', false, null, 0, 2048);
    $data = json_decode($raw === false ? '' : $raw, true);
    if (!is_array($data)) {
        reply(400, ['error' => 'Send JSON']);
    }
    $name = clean_name($data['name'] ?? null);
    $score = whole_number($data['score'] ?? null, 1, MAX_SCORE);
    $lines = whole_number($data['lines'] ?? null, 0, MAX_LINES);
    if ($name === null || $score === null || $lines === null) {
        reply(400, ['error' => 'Invalid name, score or lines']);
    }

    // The address is stored hashed, only to rate limit.
    $who = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|sandtris');
    $now = time();
    $recent = $db->prepare('SELECT COUNT(*) AS n, MAX(at) AS last FROM scores WHERE who = ? AND at > ?');
    $recent->execute([$who, $now - 3600]);
    $row = $recent->fetch(PDO::FETCH_ASSOC);
    if ((int)$row['n'] >= MAX_PER_HOUR || ($row['last'] !== null && $now - (int)$row['last'] < MIN_SECONDS_BETWEEN)) {
        reply(429, ['error' => 'Too many submissions, try again soon']);
    }

    $insert = $db->prepare('INSERT INTO scores (name, score, lines, who, at) VALUES (?, ?, ?, ?, ?)');
    $insert->execute([$name, $score, $lines, $who, $now]);

    // Keep the table small: only the best scores are ever shown.
    $db->exec('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY score DESC, id ASC LIMIT 200)');

    reply(200, ['scores' => top_scores($db)]);
} catch (Throwable $e) {
    reply(500, ['error' => 'Server error']);
}
