import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/subscription/status - Get current subscription status
export async function GET() {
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

    // Get user's tenant subscription info
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(`
        role,
        tenant_id,
        tenants!inner(
          id,
          name,
          slug,
          subscription_plan,
          created_at,
          updated_at
        )
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    // Get total notes count for the tenant
    const { data: notes, error: notesError } = await supabase
      .from("notes")
      .select("id", { count: "exact" })
      .eq("tenant_id", profile.tenant_id)

    if (notesError) {
      console.error("Error counting notes:", notesError)
      return NextResponse.json({ error: "Failed to get notes count" }, { status: 500 })
    }

    const totalNotes = notes?.length || 0
    const isProPlan = profile.tenants.subscription_plan === "pro"
    const noteLimit = isProPlan ? null : 3
    const canUpgrade = profile.role === "admin" && !isProPlan
    const canDowngrade = profile.role === "admin" && isProPlan && totalNotes <= 3

    return NextResponse.json({
      subscription: {
        plan: profile.tenants.subscription_plan,
        tenant: profile.tenants,
        totalNotes,
        noteLimit,
        canUpgrade,
        canDowngrade,
        isAdmin: profile.role === "admin",
      },
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
