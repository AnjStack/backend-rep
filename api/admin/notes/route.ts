import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// GET /api/admin/notes - Get all notes in the admin's tenant (admin only)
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

    // Get all notes in the same tenant with user information
    const { data: notes, error } = await supabase
      .from("notes")
      .select(`
        id,
        title,
        content,
        created_at,
        updated_at,
        user_id,
        tenant_id,
        profiles!inner(email),
        tenants!inner(name, slug)
      `)
      .eq("tenant_id", adminProfile.tenant_id)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching admin notes:", error)
      return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 })
    }

    return NextResponse.json({ notes })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
