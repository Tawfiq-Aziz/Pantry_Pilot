<?php

namespace Tests\Feature;

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CookingTimerTest extends TestCase
{
    public function test_cooking_timer_requires_authentication(): void
    {
        $this->get('/cooking-timer')->assertRedirect('/login');
    }

    public function test_authenticated_user_can_open_cooking_timer(): void
    {
        $this->withoutVite()->actingAs(User::factory()->create());

        $this->get('/cooking-timer')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('CookingTimer/Index'));
    }
}