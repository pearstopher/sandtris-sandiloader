<?php
// Leaderboard logic for scores.php (#65), kept free of web code so tests can load it.
declare(strict_types=1);

const KEEP = 10;
const KEEP_ROWS = 200;

/** Monday 00:00 UTC of the week containing $ts (seconds since 1970). */
function week_start(int $ts): int {
    $day = intdiv($ts, 86400);        // 1970-01-01 was a Thursday, 3 days after a Monday
    $sinceMonday = ($day + 3) % 7;
    return ($day - $sinceMonday) * 86400;
}

function format_rows(array $rows): array {
    return array_map(fn($r) => ['name' => $r['name'], 'score' => (int)$r['score'], 'lines' => (int)$r['lines']], $rows);
}

function all_time_scores(PDO $db): array {
    return format_rows($db->query('SELECT name, score, lines FROM scores ORDER BY score DESC, id ASC LIMIT ' . KEEP)
        ->fetchAll(PDO::FETCH_ASSOC));
}

/**
 * The weekly board is the week of the most recent run on record, so only a run registered in a
 * new week starts a new board; a week nobody plays changes nothing. "current" says whether that
 * week is the one $now falls in (if not, any score qualifies for the new week's board).
 */
function weekly_scores(PDO $db, int $now): array {
    $latest = $db->query('SELECT MAX(at) FROM scores')->fetchColumn();
    if ($latest === false || $latest === null) {
        return ['scores' => [], 'current' => true];
    }
    $start = week_start((int)$latest);
    $stmt = $db->prepare('SELECT name, score, lines FROM scores WHERE at >= ? ORDER BY score DESC, id ASC LIMIT ' . KEEP);
    $stmt->execute([$start]);
    return ['scores' => format_rows($stmt->fetchAll(PDO::FETCH_ASSOC)), 'current' => $start === week_start($now)];
}

/** Keeps the table small: the best of all time plus the best of the latest week. */
function prune_scores(PDO $db): void {
    $latest = $db->query('SELECT MAX(at) FROM scores')->fetchColumn();
    $start = $latest === false || $latest === null ? 0 : week_start((int)$latest);
    $keep = KEEP_ROWS;
    $db->exec("DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY score DESC, id ASC LIMIT $keep)
        AND id NOT IN (SELECT id FROM scores WHERE at >= $start ORDER BY score DESC, id ASC LIMIT $keep)");
}

function board_reply(PDO $db, int $now): array {
    $weekly = weekly_scores($db, $now);
    return ['scores' => all_time_scores($db), 'weekly' => $weekly['scores'], 'weeklyCurrent' => $weekly['current']];
}
