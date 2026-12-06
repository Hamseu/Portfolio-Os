<?php
// CLI-only fixture setup for a freshly created, empty loopback test database.
if (PHP_SAPI !== 'cli') exit(1);
$database = getenv('CV_TEST_DB');
$private = getenv('CV_DEV_PRIVATE');
if (!preg_match('/^cv_test_[a-z0-9_]+$/D', $database) || !is_dir($private) || file_exists($private.'/config.php')) exit(1);
$config = [
    'host' => '127.0.0.1',
    'port' => (int)(getenv('CV_TEST_PORT') ?: 3306),
    'database' => $database,
    'user' => getenv('CV_TEST_USER'),
    'password' => getenv('CV_TEST_DB_PASSWORD'),
    'account_id' => 1,
    'ttl_seconds' => 3, // Deliberately short, isolated expiration fixture.
    'sliding' => false,
];
$db = new PDO('mysql:host=127.0.0.1;port='.$config['port'].';dbname='.$database.';charset=utf8mb4',
    $config['user'], $config['password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
if ($db->query('SHOW TABLES')->fetch()) exit(1);
$db->exec(file_get_contents(__DIR__.'/../private/schema.sql'));
$db->prepare("INSERT INTO usered VALUES (1, ?, ?, 'viewer')")->execute(['fixture',password_hash('fixture-only',PASSWORD_DEFAULT)]);
file_put_contents($private.'/config.php',"<?php return ".var_export($config,true).";");
foreach (['en','ru','kz'] as $lang) {
    $pages = [];
    foreach (['home','about','education','projects'] as $id) {
        $pages[$id] = ['title'=>"Fixture $id $lang",'sections'=>[['heading'=>'Example','text'=>'Test only.']],'alt'=>'Test illustration'];
    }
    file_put_contents("$private/$lang.json",json_encode($pages));
}
mkdir($private.'/material/ProjectsFiles',0700,true);
file_put_contents($private.'/material/ProjectsFiles/AlmatyAir_Project_Image.png',base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a+S8AAAAASUVORK5CYII='));
$jpeg = base64_decode('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAKAAoDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKKKAP/2Q==');
foreach (['AboutMeFiles/Person_Self_Image.jpeg','EducationFiles/kbtu_front_build.jpg'] as $path) {
    mkdir($private.'/material/'.dirname($path),0700,true);
    file_put_contents($private.'/material/'.$path,$jpeg);
}
