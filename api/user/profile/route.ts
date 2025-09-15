import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/user/profile - Get current user's profile and tenant info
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

    // Get user's profile with tenant information
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(`
        id,
        email,
        role,
        created_at,
        tenant_id,
        tenants!inner(
          id,
          name,
          slug,
          subscription_plan
        )
      `)
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 })
    }

    // Get user's note count
    const { data: noteCount, error: countError } = await supabase.rpc("get_user_note_count")

    if (countError) {
      console.error("Error getting note count:", countError)
      return NextResponse.json({ error: "Failed to get note count" }, { status: 500 })
    }

    // Get note limit based on subscription
    const noteLimit = profile.tenants.subscription_plan === "pro" ? null : 3

    return NextResponse.json({
      profile: {
        ...profile,
        noteCount,
        noteLimit,
        canCreateNote: profile.tenants.subscription_plan === "pro" || noteCount < 3,
      },
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
