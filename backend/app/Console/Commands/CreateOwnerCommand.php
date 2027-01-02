<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class CreateOwnerCommand extends Command
{
    protected $signature = 'aurelia:create-owner
                            {--name= : Owner full name (prompted interactively if omitted)}
                            {--email= : Owner email address (prompted interactively if omitted)}';

    protected $description = 'Create the initial clinic owner account securely (password is prompted hidden, never passed via CLI)';

    public function handle(): int
    {
        $name = $this->option('name') ?? $this->ask('Owner full name');
        $email = mb_strtolower(trim((string) ($this->option('email') ?? $this->ask('Owner email address'))));

        if (User::where('email', $email)->exists()) {
            $this->error('A user with this email address already exists. No account was created.');

            return self::FAILURE;
        }

        // Never accept a password via CLI option (avoids shell history / process list exposure).
        $password = (string) $this->secret('Password (hidden)');
        $confirmation = (string) $this->secret('Confirm password (hidden)');

        $validator = Validator::make(
            [
                'name' => $name,
                'email' => $email,
                'password' => $password,
                'password_confirmation' => $confirmation,
            ],
            [
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
                'password' => ['required', 'string', 'confirmed', Password::defaults()],
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = new User;
        $user->name = trim((string) $name);
        $user->email = $email;
        $user->password = $password;
        $user->role = UserRole::Owner;
        $user->branch_id = null;
        $user->is_active = true;
        $user->email_verified_at = now();
        $user->save();

        $this->info("Owner account created for {$user->email}.");

        return self::SUCCESS;
    }
}
