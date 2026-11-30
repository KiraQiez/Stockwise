<?php

use App\Modules\Identity\Models\Role;

return [
    'password' => 'password',
    'disabled_message' => 'This feature is unavailable in demo mode.',

    'accounts' => [
        'superadmin@example.com' => ['name' => 'Super Admin', 'role' => Role::SUPER_ADMIN],
        'admin@example.com' => ['name' => 'Administrator', 'role' => 'Administrator'],
        'warehousemanager@example.com' => ['name' => 'Warehouse Manager', 'role' => 'Warehouse Manager'],
        'warehousestaff1@example.com' => ['name' => 'Warehouse Staff 1', 'role' => 'Warehouse Staff'],
        'warehousestaff2@example.com' => ['name' => 'Warehouse Staff 2', 'role' => 'Warehouse Staff'],
        'procurementofficer@example.com' => ['name' => 'Procurement Officer', 'role' => 'Procurement Officer'],
        'analyst@example.com' => ['name' => 'Analyst', 'role' => 'Analyst'],
    ],
];
