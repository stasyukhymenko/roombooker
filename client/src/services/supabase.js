import { createClient } from '@supabase/supabase-js';

const normalizeSupabaseUrl = (url = '') => {
  return url
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/, '')
    .replace(/\/storage\/v1$/, '')
    .replace(/\/v1$/, '');
};

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const SUPABASE_BUCKET = import.meta.env.VITE_SUPABASE_BUCKET || 'room-images';
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const uploadRoomImage = async (file) => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }

  const extension = file.name.split('.').pop() || 'jpg';
  const filePath = `rooms/${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from(SUPABASE_BUCKET).upload(filePath, file, {
    cacheControl: '3600',
    contentType: file.type,
    upsert: false,
  });

  if (error) {
    const status = error.statusCode || error.status;
    const details = [error.message, status ? `status: ${status}` : '', error.error]
      .filter(Boolean)
      .join(' ');
    throw new Error(details || 'Supabase upload failed.');
  }

  const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
};

const getStoragePathFromPublicUrl = (imageUrl) => {
  if (!supabaseUrl || !imageUrl) {
    return '';
  }

  try {
    const publicUrl = new URL(imageUrl);
    const projectUrl = new URL(supabaseUrl);

    if (publicUrl.origin !== projectUrl.origin) {
      return '';
    }

    const publicPrefix = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;

    if (!publicUrl.pathname.startsWith(publicPrefix)) {
      return '';
    }

    return decodeURIComponent(publicUrl.pathname.slice(publicPrefix.length));
  } catch (_error) {
    return '';
  }
};

export const removeRoomImages = async (imageUrls = []) => {
  if (!supabase || imageUrls.length === 0) {
    return { removed: 0 };
  }

  const storagePaths = [
    ...new Set(imageUrls.map(getStoragePathFromPublicUrl).filter((path) => path.startsWith('rooms/'))),
  ];

  if (storagePaths.length === 0) {
    return { removed: 0 };
  }

  const { error } = await supabase.storage.from(SUPABASE_BUCKET).remove(storagePaths);

  if (error) {
    throw new Error(error.message || 'Supabase remove failed.');
  }

  return { removed: storagePaths.length };
};
