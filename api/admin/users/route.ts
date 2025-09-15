import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/admin/users - Get all users in the admin's tenant (admin only)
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

    // Check if user is admin
    const { data: adminProfile, error: adminError } = await supabase
      .from("profiles")
      .select("role, tenant_id")
      .eq("id", user.id)
      .single()

    if (adminError || !adminProfile || adminProfile.role !== "admin") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    // Get all users in the same tenant
    const { data: users, error } = await supabase
      .from("profiles")
      .select(`
        id,
        email,
        role,
        created_at,
        tenant_id,
        tenants!inner(name, slug, subscription_plan)
      `)
      .eq("tenant_id", adminProfile.tenant_id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching users:", error)
      return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
    }

    // Get note counts for each user
    const usersWithCounts = await Promise.all(
      users.map(async (userProfile) => {
        const { data: notes, error: notesError } = await supabase
          .from("notes")
          .select("id")
          .eq("user_id", userProfile.id)

        return {
          ...userProfile,
          noteCount: notesError ? 0 : notes?.length || 0,
        }
      }),
    )

    return NextResponse.json({ users: usersWithCounts })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
