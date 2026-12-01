import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = "https://hmyhfcaqvywhnrmhedmf.supabase.co";
const supabaseKey = "sb_publishable_GVevVxl-ieOa5GI-AO6JjA_ZfWfNJS8";

export const supabase = createClient(supabaseUrl, supabaseKey);