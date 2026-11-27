import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('http') &&
    supabaseAnonKey.length > 20
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

/**
 * Upload media file (MP3 audio or PNG/JPG chart image).
 * - If Supabase is configured: uploads to public bucket `lms-media` and returns public URL.
 * - If running in Local Mode: converts file to Data URL so it works immediately in browser.
 */
export async function uploadMediaFile(
  file: File,
  folder: 'audio' | 'images'
): Promise<string> {
  if (supabase) {
    const ext = file.name.split('.').pop() || 'bin';
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('lms-media')
      .upload(filePath, file, { upsert: true });
    if (error) {
      throw new Error(`Lỗi upload lên Supabase Storage: ${error.message}`);
    }
    const { data } = supabase.storage.from('lms-media').getPublicUrl(filePath);
    return data.publicUrl;
  }

  // Local fallback: FileReader Data URL
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc file cục bộ.'));
    reader.readAsDataURL(file);
  });
}
