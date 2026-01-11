#!/usr/bin/env node

/**
 * Popup Views System Debugging Script
 * This script tests if popups are being displayed and views are being recorded
 */

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "your-supabase-url";
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "your-anon-key";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testPopupSystem() {
  console.log("🧪 Popup Views System Diagnostic Test\n");

  try {
    // Test 1: Check if popup_hero table exists and has data
    console.log("📋 Test 1: Checking popup_hero table...");
    const { data: popups, error: popupsError } = await supabase
      .from("popup_hero")
      .select("*")
      .limit(1);

    if (popupsError) {
      console.error("❌ Error accessing popup_hero table:", popupsError.message);
      console.error("   → Solution: Ensure table exists in Supabase");
      return;
    }

    if (!popups || popups.length === 0) {
      console.warn("⚠️  No popups found in database");
      console.log("   → Create a popup first from the admin dashboard");
    } else {
      console.log(`✅ Found ${popups.length} popup(s)`);
      console.log(`   First popup: "${popups[0].title}"`);
      console.log(`   Is active: ${popups[0].is_active}`);
      console.log(`   Start date: ${new Date(popups[0].start_date).toLocaleString()}`);
    }

    // Test 2: Check if popup_hero_views table exists
    console.log("\n📋 Test 2: Checking popup_hero_views table...");
    const { data: views, error: viewsError } = await supabase
      .from("popup_hero_views")
      .select("*")
      .limit(1);

    if (viewsError) {
      console.error("❌ Error accessing popup_hero_views table:", viewsError.message);
      console.error("   → Solution: Create the table with this SQL:\n");
      console.log(`
CREATE TABLE IF NOT EXISTS public.popup_hero_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  popup_id UUID NOT NULL REFERENCES public.popup_hero(id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  user_id UUID,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_popup_hero_views_popup_id 
ON public.popup_hero_views(popup_id);

CREATE INDEX IF NOT EXISTS idx_popup_hero_views_session_id 
ON public.popup_hero_views(session_id);
      `);
      return;
    }

    console.log(`✅ popup_hero_views table exists`);
    console.log(`   Total views recorded: ${views?.length || 0}`);

    // Test 3: Check RLS policies
    console.log("\n📋 Test 3: Testing INSERT permission (RLS policies)...");
    const testSessionId = "11111111-1111-1111-1111-111111111111";
    
    if (popups && popups.length > 0) {
      const { error: insertError } = await supabase
        .from("popup_hero_views")
        .insert({
          popup_id: popups[0].id,
          session_id: testSessionId,
        });

      if (insertError) {
        console.error("❌ INSERT failed:", insertError.message);
        if (insertError.message.includes("policy")) {
          console.error("   → Issue: RLS policy blocking INSERT");
          console.log("   → Solution: Add this policy to popup_hero_views table:\n");
          console.log(`
CREATE POLICY "Allow anonymous to insert views"
ON public.popup_hero_views
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
          `);
        }
      } else {
        console.log("✅ INSERT permission working");
        // Clean up test record
        await supabase
          .from("popup_hero_views")
          .delete()
          .eq("session_id", testSessionId);
      }
    }

    // Test 4: Check SELECT permission
    console.log("\n📋 Test 4: Testing SELECT permission...");
    const { data: selectTest, error: selectError } = await supabase
      .from("popup_hero_views")
      .select("popup_id, session_id")
      .limit(1);

    if (selectError) {
      console.error("❌ SELECT failed:", selectError.message);
      console.log("   → Solution: Add this policy to popup_hero_views table:\n");
      console.log(`
CREATE POLICY "Allow select views for analytics"
ON public.popup_hero_views
FOR SELECT
TO authenticated, anon
USING (true);
      `);
    } else {
      console.log("✅ SELECT permission working");
    }

    // Test 5: Check active popup that should display
    console.log("\n📋 Test 5: Checking for active popup to display...");
    const now = new Date().toISOString();
    const { data: activePopups, error: activeError } = await supabase
      .from("popup_hero")
      .select("*")
      .eq("is_active", true)
      .lte("start_date", now)
      .or(`end_date.is.null,end_date.gte.${now}`)
      .order("created_at", { ascending: false })
      .limit(1);

    if (activeError) {
      console.error("❌ Error fetching active popups:", activeError.message);
    } else if (!activePopups || activePopups.length === 0) {
      console.warn("⚠️  No active popup found to display");
      console.log("   → Make sure you have a popup with:");
      console.log("     - is_active = true");
      console.log("     - start_date in the past or now");
      console.log("     - end_date in the future or null");
    } else {
      console.log(`✅ Active popup found: "${activePopups[0].title}"`);
    }

    // Test 6: Stats calculation test
    console.log("\n📋 Test 6: Testing stats calculation...");
    const { data: statsPopups, error: statsError } = await supabase
      .from("popup_hero")
      .select("*");

    if (!statsError && statsPopups) {
      const { data: statsViews } = await supabase
        .from("popup_hero_views")
        .select("popup_id, session_id");

      console.log(`   Total popups: ${statsPopups.length}`);
      console.log(`   Total views: ${statsViews?.length || 0}`);

      statsPopups.forEach((popup) => {
        const popupViews = (statsViews || []).filter((v) => v.popup_id === popup.id);
        const uniqueSessions = new Set(popupViews.map((v) => v.session_id)).size;
        console.log(`   - "${popup.title}": ${popupViews.length} views, ${uniqueSessions} unique`);
      });
    }

    // Summary
    console.log("\n✅ Diagnostic complete!");
    console.log("\nNext steps:");
    console.log("1. Ensure popup_hero_views table exists (check error messages above)");
    console.log("2. Set up RLS policies for INSERT and SELECT (if errors found)");
    console.log("3. Create an active popup in the admin dashboard");
    console.log("4. Visit the home page to trigger popup display and view recording");
    console.log("5. Check the browser console for any JavaScript errors");
    console.log("6. Open Developer Tools → Network tab to check Supabase requests");

  } catch (error) {
    console.error("❌ Fatal error:", error.message);
  }
}

testPopupSystem();
