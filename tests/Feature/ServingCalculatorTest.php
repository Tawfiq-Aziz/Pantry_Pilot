<?php

namespace Tests\Feature;

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ServingCalculatorTest extends TestCase
{
    public function test_serving_calculator_requires_authentication(): void
    {
        $this->get('/serving-calculator')->assertRedirect('/login');
    }

    public function test_authenticated_user_can_open_serving_calculator(): void
    {
        $this->withoutVite()->actingAs(User::factory()->create());

        $this->get('/serving-calculator')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('ServingCalculator/Index'));
    }
}