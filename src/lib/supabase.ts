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
 * Upload audio and chart media files.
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

/** Upload an MP4 lesson video to its own Supabase bucket. */
export async function uploadVideoFile(file: File): Promise<string> {
  if (!supabase) {
    throw new Error('Tải video cần Supabase Storage. Hãy cấu hình Supabase trước khi upload.');
  }
  if (file.type !== 'video/mp4' && !file.name.toLowerCase().endsWith('.mp4')) {
    throw new Error('Vui lòng chọn file video định dạng MP4.');
  }
  const filePath = `lessons/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp4`;
  const { error } = await supabase.storage
    .from('lms-videos')
    .upload(filePath, file, { contentType: 'video/mp4', upsert: false });
  if (error) {
    throw new Error(`Lỗi upload video lên Supabase Storage: ${error.message}`);
  }
  const { data } = supabase.storage.from('lms-videos').getPublicUrl(filePath);
  return data.publicUrl;
}
