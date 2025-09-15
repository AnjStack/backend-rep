import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// POST /api/subscription/upgrade - Upgrade tenant to Pro plan
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get the authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user's profile and check if they're admin
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, tenant_id, tenants!inner(subscription_plan)")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    // Only admins can upgrade subscriptions
    if (profile.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    // Check if already on Pro plan
    if (profile.tenants.subscription_plan === "pro") {
      return NextResponse.json({ error: "Already on Pro plan" }, { status: 400 })
    }

    // Parse request body for payment simulation
    const { paymentMethod } = await request.json()

    if (!paymentMethod) {
      return NextResponse.json({ error: "Payment method required" }, { status: 400 })
    }

    // Simulate payment processing (in real app, integrate with Stripe/etc)
    // For demo purposes, we'll just update the subscription
    const { data: updatedTenant, error: updateError } = await supabase
      .from("tenants")
      .update({
        subscription_plan: "pro",
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.tenant_id)
      .select()
      .single()

    if (updateError) {
      console.error("Error upgrading subscription:", updateError)
      return NextResponse.json({ error: "Failed to upgrade subscription" }, { status: 500 })
    }

    return NextResponse.json({
      message: "Successfully upgraded to Pro plan",
      tenant: updatedTenant,
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
