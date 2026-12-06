<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Content-Type: application/json; charset=utf-8');
function stop(int $status): void {
    http_response_code($status);
    echo '{}';
    exit;
}
function unavailable(string $operation): void {
    // Use fixed labels only: exception messages and request data can contain secrets.
    error_log('Portfolio API failure: ' . $operation);
    stop(503);
}
$operation = 'request processing';
try {
    $action = $_GET['action'] ?? '';
    $methods = ['login'=>'POST', 'logout'=>'POST', 'content'=>'GET', 'media'=>'GET'];
    if (!is_string($action) || !isset($methods[$action])) stop(404);
    if ($_SERVER['REQUEST_METHOD'] !== $methods[$action]) stop(405);
    $local = PHP_SAPI === 'cli-server' && in_array($_SERVER['SERVER_ADDR'] ?? $_SERVER['REMOTE_ADDR'], ['127.0.0.1','::1'], true);
    if (!$local && !in_array(strtolower($_SERVER['HTTPS'] ?? ''), ['1','on'], true)) stop(403);
    $digest = '';
    if ($action !== 'login') {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (!preg_match('/^Bearer ([a-f0-9]{64})$/D', $header, $match)) stop(401);
        $digest = hash('sha256', $match[1]);
    } else {
        $raw = file_get_contents('php://input', false, null, 0, 4097);
        if (strlen($raw) > 4096) stop(400);
        $body = json_decode($raw, true);
        if (!is_array($body)) stop(400);
        $name = $body['name'] ?? null;
        $password = $body['password'] ?? null;
        if (!is_string($name) || $name === '' || strlen($name)>400 ||
            !is_string($password) || $password === '' || strlen($password)>72 || strpos($password, "\0") !== false) stop(400);
    }
    $private = dirname(__DIR__) . '/cv-private';
    // Local PHP development uses the repository layout, never a web-accessible config.
    if ($local) $private = getenv('CV_DEV_PRIVATE') ?: dirname(__DIR__) . '/private';
    $operation = 'configuration';
    $c = require $private . '/config.php';
    if (!is_int($c['ttl_seconds']) || $c['ttl_seconds'] < 1) unavailable($operation);
    $operation = 'database connection';
    $db = new PDO('mysql:host='.$c['host'].';port='.($c['port'] ?? 3306).';dbname='.$c['database'].';charset=utf8mb4',
        $c['user'], $c['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES=>false]);
    function query(PDO $db, string $sql, array $args = []): PDOStatement {
        $q = $db->prepare($sql);
        $q->execute($args);
        return $q;
    }
    $operation = 'database operation';
    $now = time();
    $expires = $now + $c['ttl_seconds'];
    if ($action === 'login') {
        $db->beginTransaction();
        $gate = query($db, 'SELECT since_epoch, attempts FROM cv_login_gate WHERE id=1 FOR UPDATE')->fetch();
        if (!$gate) unavailable('missing login gate');
        $since = (int)$gate['since_epoch'];
        $attempts = (int)$gate['attempts'];
        if ($now - $since >= 300) { $since = $now; $attempts = 0; }
        if ($attempts >= 10) stop(429);
        $hash = query($db,'SELECT PASSWORD FROM usered WHERE ID=? AND BINARY NAME=?',[$c['account_id'],$name])->fetchColumn();
        $valid = password_verify($password, $hash ?: '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.') && $hash;
        query($db,'UPDATE cv_login_gate SET since_epoch=?, attempts=? WHERE id=1',[$since,$valid ? 0 : $attempts+1]);
        if (!$valid) { $db->commit(); stop(401); }
        $token = bin2hex(random_bytes(32));
        query($db,'DELETE FROM cv_sessions WHERE expires<=?',[$now]);
        query($db,'INSERT INTO cv_sessions (digest,expires) VALUES (?,?)',[hash('sha256',$token),$expires]);
        $db->commit();
        echo json_encode(['token'=>$token]);
        exit;
    }
    $db->beginTransaction();
    if (!query($db,'SELECT 1 FROM cv_sessions WHERE digest=? AND expires>? FOR UPDATE',[$digest,$now])->fetchColumn()) stop(401);
    if ($action === 'logout') {
        query($db,'DELETE FROM cv_sessions WHERE digest=?',[$digest]);
        $db->commit();
        stop(200);
    }
    if ($c['sliding']) query($db,'UPDATE cv_sessions SET expires=? WHERE digest=?',[$expires,$digest]);
    $db->commit();
    $operation = 'private content';
    if ($action === 'content') {
        $lang = $_GET['lang'] ?? '';
        if (!in_array($lang,['en','ru','kz'],true)) stop(400);
        $file = $private.'/'.$lang.'.json';
        $page = $_GET['page'] ?? '';
        if (!in_array($page, ['home','about','education','projects'], true)) stop(400);
        $pages = json_decode(file_get_contents($file), true);
        if (!isset($pages[$page])) unavailable($operation);
        echo json_encode($pages[$page], JSON_UNESCAPED_UNICODE);
        exit;
    } else {
        $media = ['about'=>'AboutMeFiles/Person_Self_Image.jpeg','education'=>'EducationFiles/kbtu_front_build.jpg','projects'=>'ProjectsFiles/AlmatyAir_Project_Image.png'];
        $id = $_GET['id'] ?? '';
        if (!is_string($id) || !isset($media[$id])) stop(404);
        $file = $private.'/material/'.$media[$id];
    }
    if (!is_readable($file)) unavailable('private media');
    if ($action === 'media') header('Content-Type: '.($id === 'projects' ? 'image/png' : 'image/jpeg'));
    readfile($file);
} catch (Throwable $e) {
    unavailable($operation);
}
