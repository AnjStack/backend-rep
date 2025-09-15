import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

// GET /api/notes - Get all notes for the authenticated user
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

    // Get user's notes with tenant isolation via RLS
    const { data: notes, error } = await supabase
      .from("notes")
      .select(`
        id,
        title,
        content,
        created_at,
        updated_at,
        tenant_id,
        tenants!inner(name, slug, subscription_plan)
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching notes:", error)
      return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 })
    }

    return NextResponse.json({ notes })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// POST /api/notes - Create a new note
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

    // Get user's profile to access tenant_id
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tenant_id, tenants!inner(subscription_plan)")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Check subscription limits using the database function
    const { data: canCreate, error: limitError } = await supabase.rpc("can_create_note")

    if (limitError) {
      console.error("Error checking note limit:", limitError)
      return NextResponse.json({ error: "Failed to check note limit" }, { status: 500 })
    }

    if (!canCreate) {
      return NextResponse.json(
        {
          error: "Note limit reached. Upgrade to Pro for unlimited notes.",
          code: "LIMIT_REACHED",
        },
        { status: 403 },
      )
    }

    // Parse request body
    const { title, content } = await request.json()

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
    }

    // Create the note
    const { data: note, error } = await supabase
      .from("notes")
      .insert({
        title,
        content,
        user_id: user.id,
        tenant_id: profile.tenant_id,
      })
      .select(`
        id,
        title,
        content,
        created_at,
        updated_at,
        tenant_id
      `)
      .single()

    if (error) {
      console.error("Error creating note:", error)
      return NextResponse.json({ error: "Failed to create note" }, { status: 500 })
    }

    return NextResponse.json({ note }, { status: 201 })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
