<?php

namespace App\Modules\Identity;

enum AccountStatus: string
{
    case Active = 'active';
    case Inactive = 'inactive';
}
