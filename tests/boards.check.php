<?php
// Run by boards.test.js: exits non-zero with a message when a check fails.
declare(strict_types=1);
require __DIR__ . '/../site-files/api/boards.php';

function check(bool $ok, string $what): void {
    if (!$ok) { fwrite(STDERR, "FAILED: $what\n"); exit(1); }
}

// 2026-12-23 is a Wednesday; its week starts Monday 2026-12-21 00:00 UTC.
$mon = gmmktime(0, 0, 0, 12, 21, 2026);
check(week_start(gmmktime(15, 30, 0, 12, 23, 2026)) === $mon, 'Wednesday maps to its Monday');
check(week_start($mon) === $mon, 'Monday 00:00 starts its own week');
check(week_start($mon - 1) === $mon - 7 * 86400, 'Sunday 23:59:59 is the previous week');
check(week_start($mon + 7 * 86400 - 1) === $mon, 'Sunday 23:59:59 ends the week');
check(week_start(0) === -3 * 86400, 'epoch Thursday');

$db = new PDO('sqlite::memory:');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->exec('CREATE TABLE scores (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, score INTEGER NOT NULL,
    lines INTEGER NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL)');
function add(PDO $db, string $name, int $score, int $at): void {
    $db->prepare('INSERT INTO scores (name, score, lines, who, at) VALUES (?, ?, 1, "w", ?)')->execute([$name, $score, $at]);
}

check(board_reply($db, $mon)['weekly'] === [], 'empty database gives empty boards');

// Last week: one big score. This week: nothing yet.
add($db, 'old', 9000, $mon - 86400);
$now = $mon + 3 * 86400;
$r = board_reply($db, $now);
check($r['weeklyCurrent'] === false, 'a quiet week does not reset the board');
check(count($r['weekly']) === 1 && $r['weekly'][0]['name'] === 'old', 'old week stays until a run is registered');

// First run of the new week, much lower: clears the weekly board, all-time keeps both.
add($db, 'new', 50, $now);
prune_scores($db);
$r = board_reply($db, $now);
check($r['weeklyCurrent'] === true, 'new run makes the week current');
check(count($r['weekly']) === 1 && $r['weekly'][0]['name'] === 'new', 'weekly board holds only the new week');
check(array_column($r['scores'], 'name') === ['old', 'new'], 'all-time keeps older scores');

// Pruning keeps the best overall and the latest week, nothing else.
for ($i = 0; $i < 250; $i++) { add($db, "o$i", 1000 + $i, $mon - 86400 * 20 + $i); }
add($db, 'low-this-week', 1, $now + 1);
prune_scores($db);
$names = $db->query('SELECT name FROM scores')->fetchAll(PDO::FETCH_COLUMN);
check(in_array('low-this-week', $names, true) && in_array('new', $names, true), 'latest week rows survive pruning');
check(!in_array('o0', $names, true) && in_array('old', $names, true), 'only the best older rows survive');
echo "ok\n";
