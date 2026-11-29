<?php

namespace App\Modules\Identity;

enum AccountStatus: string
{
    case Pending = 'pending';
    case Active = 'active';
    case Inactive = 'inactive';
}
