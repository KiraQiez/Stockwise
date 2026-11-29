<?php

namespace App\Models;

use App\Modules\Audit\Actions\RecordAudit;
use App\Modules\Audit\AuditEvent;
use App\Modules\Identity\AccountStatus;
use App\Modules\Identity\Capability;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property AccountStatus $status
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'status' => AccountStatus::class,
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    public function hasCapability(Capability $capability): bool
    {
        return $this->status === AccountStatus::Active
            && $this->hasVerifiedEmail()
            && $this->getPermissionsViaRoles()->contains('name', $capability->value);
    }

    public function hasAdministrativeCapability(): bool
    {
        return array_any(Capability::cases(), fn (Capability $capability): bool => (
            str_starts_with($capability->value, 'users.')
            || str_starts_with($capability->value, 'roles.')
            || $capability === Capability::ViewAudit
        ) && $this->hasCapability($capability));
    }

    public function markEmailAsVerified(): bool
    {
        return DB::transaction(function (): bool {
            $account = self::query()->lockForUpdate()->findOrFail($this->id);

            if ($account->email !== $this->email || $account->hasVerifiedEmail() || $account->status === AccountStatus::Inactive) {
                return false;
            }

            $account->forceFill(['email_verified_at' => now()])->save();
            app(RecordAudit::class)->handle(AuditEvent::UserVerified, $account->id, $account->id);
            $this->email_verified_at = $account->email_verified_at;

            return true;
        });
    }
}
