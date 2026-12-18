const SUPABASE_URL = "https://nqhrtwvqrnptuwtxmour.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_3YAq5i52Sade9eARl4TSYw_ukK2zRZ7";

const { createClient } = supabase;

const db = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Sithuwili Dahana - Supabase Connected!");