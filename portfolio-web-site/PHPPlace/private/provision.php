<?php
// CLI only; never upload this helper to the document root.
declare(strict_types=1);
if (PHP_SAPI !== 'cli' || $argc !== 2) exit(1);
$name = $argv[1];
$password = rtrim(stream_get_contents(STDIN, 1025), "\r\n");
if ($name === '' || strlen($name)>100 || strlen($password)<12 || strlen($password)>72) {
    fwrite(STDERR, "Use a name of 1–100 bytes and a password of 12–72 bytes.\n"); exit(1);
}
try {
    $c = require __DIR__.'/config.php';
    $db = new PDO('mysql:host='.$c['host'].';port='.($c['port'] ?? 3306).';dbname='.$c['database'].';charset=utf8mb4',
        $c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
    $q = $db->prepare("INSERT INTO usered (ID,NAME,PASSWORD,role) VALUES (?,?,?,'viewer')");
    $q->execute([$c['account_id'],$name,password_hash($password,PASSWORD_DEFAULT)]);
    echo "Account created.\n";
} catch (Throwable $e) { fwrite(STDERR,"Provisioning failed. Verify configuration and that the ID is unused.\n"); exit(1); }