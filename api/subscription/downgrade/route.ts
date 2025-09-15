import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// POST /api/subscription/downgrade - Downgrade tenant to Free plan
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

    // Only admins can downgrade subscriptions
    if (profile.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    // Check if already on Free plan
    if (profile.tenants.subscription_plan === "free") {
      return NextResponse.json({ error: "Already on Free plan" }, { status: 400 })
    }

    // Check if downgrade would violate note limits
    const { data: totalNotes, error: countError } = await supabase
      .from("notes")
      .select("id", { count: "exact" })
      .eq("tenant_id", profile.tenant_id)

    if (countError) {
      console.error("Error counting notes:", countError)
      return NextResponse.json({ error: "Failed to check note count" }, { status: 500 })
    }

    const noteCount = totalNotes?.length || 0
    if (noteCount > 3) {
      return NextResponse.json(
        {
          error: "Cannot downgrade: You have more than 3 notes. Please delete some notes first.",
          code: "TOO_MANY_NOTES",
          noteCount,
        },
        { status: 400 },
      )
    }

    // Update subscription to free
    const { data: updatedTenant, error: updateError } = await supabase
      .from("tenants")
      .update({
        subscription_plan: "free",
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.tenant_id)
      .select()
      .single()

    if (updateError) {
      console.error("Error downgrading subscription:", updateError)
      return NextResponse.json({ error: "Failed to downgrade subscription" }, { status: 500 })
    }

    return NextResponse.json({
      message: "Successfully downgraded to Free plan",
      tenant: updatedTenant,
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
