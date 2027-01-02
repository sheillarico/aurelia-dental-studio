<?php

namespace App\Enums;

enum UserRole: string
{
    case Patient = 'patient';
    case Dentist = 'dentist';
    case Staff = 'staff';
    case Owner = 'owner';

    public function homePath(): string
    {
        return match ($this) {
            self::Patient => '/my/appointments',
            self::Dentist => '/dentist/schedule',
            self::Staff => '/staff',
            self::Owner => '/owner',
        };
    }

    public function prefix(): string
    {
        return match ($this) {
            self::Patient => '/my',
            self::Dentist => '/dentist',
            self::Staff => '/staff',
            self::Owner => '/owner',
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::Patient => 'Patient',
            self::Dentist => 'Dentist',
            self::Staff => 'Staff',
            self::Owner => 'Owner',
        };
    }
}
