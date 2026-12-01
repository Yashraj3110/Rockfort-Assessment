<?php

namespace App\Models\HomeEase;

use Laravel\Sanctum\PersonalAccessToken as SanctumPersonalAccessToken;

class PersonalAccessToken extends SanctumPersonalAccessToken
{
    protected $connection = 'homeease';

    protected $table = 'personal_access_tokens';
}
