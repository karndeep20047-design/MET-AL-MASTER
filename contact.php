<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed.']);
    exit;
}

// Honeypot spam trap — silently succeed for bots
if (!empty($_POST['website'])) {
    echo json_encode(['ok' => true]);
    exit;
}

$name     = trim((string)($_POST['name'] ?? ''));
$phone    = trim((string)($_POST['phone'] ?? ''));
$email    = trim((string)($_POST['email'] ?? ''));
$location = trim((string)($_POST['location'] ?? ''));
$service  = trim((string)($_POST['service'] ?? 'General metal fabrication'));
$message  = trim((string)($_POST['message'] ?? ''));

if ($name === '' || mb_strlen($name) > 120) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid full name.']);
    exit;
}

if ($phone === '' || mb_strlen($phone) > 40) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid phone number.']);
    exit;
}

if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'error' => 'Please enter a valid email address or leave it blank.']);
    exit;
}

$cleanHeader = static function (string $val): string {
    return str_replace(["\r", "\n"], ' ', $val);
};

$timestamp = gmdate('Y-m-d\TH:i:s\Z');
$entry = [
    'timestamp' => $timestamp,
    'name'      => $name,
    'phone'     => $phone,
    'email'     => $email,
    'location'  => $location,
    'service'   => $service,
    'message'   => $message,
    'ip'        => $_SERVER['REMOTE_ADDR'] ?? '',
];

// Persist enquiry locally so no lead is lost if SMTP/mail() is not configured
$storageDir = __DIR__ . DIRECTORY_SEPARATOR . 'storage';
if (!is_dir($storageDir)) {
    @mkdir($storageDir, 0750, true);
}
$logFile = $storageDir . DIRECTORY_SEPARATOR . 'enquiries.jsonl';
@file_put_contents($logFile, json_encode($entry, JSON_UNESCAPED_UNICODE) . PHP_EOL, FILE_APPEND | LOCK_EX);

// Send email notification (works automatically on cPanel / configured PHP mail servers)
$to = 'metalmaster.kundi@gmail.com';
$subject = 'New Website Enquiry: ' . $cleanHeader($service) . ' — ' . $cleanHeader($name);
$body = implode("\r\n", [
    'New website enquiry for Met-Al Master Engineering Ltd.',
    '------------------------------------------------------',
    'Date (UTC): ' . $timestamp,
    'Name:       ' . $name,
    'Phone:      ' . $phone,
    'Email:      ' . ($email !== '' ? $email : 'Not provided'),
    'Location:   ' . ($location !== '' ? $location : 'Not provided'),
    'Service:    ' . $service,
    '',
    'Project Details:',
    $message !== '' ? $message : '(No additional details provided)',
]);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Met-Al Master Website <no-reply@' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . '>',
];
if ($email !== '') {
    $headers[] = 'Reply-To: ' . $cleanHeader($name) . ' <' . $cleanHeader($email) . '>';
}

$mailSent = @mail($to, $subject, $body, implode("\r\n", $headers));

echo json_encode([
    'ok'       => true,
    'mailSent' => (bool)$mailSent,
]);
