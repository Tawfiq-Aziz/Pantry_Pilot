<?php

namespace Tests\Feature;

use App\Models\GroceryItem;
use App\Models\GroceryPurchase;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GroceryPurchaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_snapshots_estimates_and_cannot_be_replayed(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);
        $milk = ['name' => 'Milk', 'user_id' => $user->id, 'quantity' => 2, 'category' => 'Dairy'];
        $item = GroceryItem::create($milk + ['is_completed' => true, 'expected_price' => 2.20]);
        $unpriced = GroceryItem::create($milk + ['is_completed' => true]);
        $pending = GroceryItem::create($milk);
        $payload = ['source' => 'checklist', 'purchased_on' => '2025-01-01', 'items' => [
            ['id' => $item->id, 'actual' => '4.55'], ['id' => $unpriced->id, 'actual' => '1.02'],
        ]];
        $this->post('/checklist/purchases', $payload)->assertRedirect();
        $receipt = GroceryPurchase::sole();
        $this->assertSame(557, $receipt->total_cents);
        $this->assertSame(440, $receipt->items[0]['estimated_cents']);
        $this->assertNull($receipt->items[1]['estimated_cents']);
        $this->assertTrue($pending->is(GroceryItem::sole()));
        $this->post('/checklist/purchases', $payload)->assertSessionHasErrors('items');
        $this->assertDatabaseCount('grocery_purchases', 1);
    }

    public function test_invalid_receipts_leave_the_checklist_untouched(): void
    {
        $user = User::factory()->create();
        $item = GroceryItem::create(['user_id' => $user->id, 'name' => 'Rice', 'is_completed' => true]);
        $payload = ['source' => 'checklist', 'purchased_on' => '2025-01-01', 'items' => [['id' => $item->id, 'actual' => '3.50']]];
        $this->actingAs(User::factory()->create())->post('/checklist/purchases', $payload)->assertSessionHasErrors('items');
        $payload['items'][0]['actual'] = '-1.00';
        $this->actingAs($user)->post('/checklist/purchases', $payload)->assertSessionHasErrors('items.0.actual');
        $this->assertDatabaseCount('grocery_purchases', 0);
        $this->assertDatabaseHas('grocery_items', ['id' => $item->id]);
    }

    public function test_reports_respect_dates_and_account_ownership(): void
    {
        $user = User::factory()->create();
        $this->withoutVite()->actingAs($user);
        $payload = ['source' => 'manual', 'items' => [['name' => 'Tea', 'category' => 'Other', 'quantity' => 1, 'actual' => '1.99']]];
        foreach (['2024-12-31', '2025-01-01', '2025-01-06'] as $date) {
            $this->post('/checklist/purchases', $payload + ['purchased_on' => $date])->assertSessionHasNoErrors();
        }
        $url = '/checklist/reports?date=2025-01-01';
        $this->get($url.'&period=week')->assertInertia(fn (Assert $page) => $page->component('Checklist/Reports')->has('purchases', 2)->where('purchases.1.purchased_on', '2024-12-31'));
        $this->get($url)->assertInertia(fn (Assert $page) => $page->has('purchases', 2)->where('purchases.0.purchased_on', '2025-01-06'));
        $receipt = GroceryPurchase::first();
        $edit = '/checklist/purchases/'.$receipt->id;
        $this->put($edit, ['purchased_on' => '2025-01-01', 'items' => [['actual' => '4.99']]])->assertSessionHasNoErrors();
        $this->assertSame(499, $receipt->fresh()->total_cents);
        $this->actingAs(User::factory()->create());
        $this->get($url)->assertInertia(fn (Assert $page) => $page->has('purchases', 0));
        $this->put($edit)->assertForbidden();
        $this->delete($edit)->assertForbidden();
        $this->actingAs($user)->delete($edit)->assertRedirect();
        $this->assertDatabaseMissing('grocery_purchases', ['id' => $receipt->id]);
    }
}
