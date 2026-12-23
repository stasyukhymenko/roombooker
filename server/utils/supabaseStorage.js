const normalizeSupabaseUrl = (url = '') => {
  return url
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/rest\/v1$/, '')
    .replace(/\/storage\/v1$/, '')
    .replace(/\/v1$/, '');
};

const getSupabaseConfig = () => ({
  url: normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || ''),
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  bucket: process.env.SUPABASE_BUCKET || process.env.VITE_SUPABASE_BUCKET || 'room-images',
});

const getStoragePathFromPublicUrl = (imageUrl, config) => {
  if (!config.url || !imageUrl) {
    return '';
  }

  try {
    const publicUrl = new URL(imageUrl);
    const projectUrl = new URL(config.url);

    if (publicUrl.origin !== projectUrl.origin) {
      return '';
    }

    const publicPrefix = `/storage/v1/object/public/${config.bucket}/`;

    if (!publicUrl.pathname.startsWith(publicPrefix)) {
      return '';
    }

    return decodeURIComponent(publicUrl.pathname.slice(publicPrefix.length));
  } catch (_error) {
    return '';
  }
};

export const removeStorageFiles = async (imageUrls = []) => {
  const config = getSupabaseConfig();
  const storagePaths = [
    ...new Set(
      imageUrls
        .map((imageUrl) => getStoragePathFromPublicUrl(imageUrl, config))
        .filter((path) => path.startsWith('rooms/')),
    ),
  ];

  if (storagePaths.length === 0) {
    return { configured: Boolean(config.url && config.serviceRoleKey), removed: 0 };
  }

  if (!config.url || !config.serviceRoleKey) {
    return { configured: false, removed: 0 };
  }

  const response = await fetch(`${config.url}/storage/v1/object/${encodeURIComponent(config.bucket)}`, {
    method: 'DELETE',
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: storagePaths }),
  });

  const text = await response.text();

  if (!response.ok) {
    let message = text;

    try {
      message = JSON.parse(text).message || message;
    } catch (_error) {
      // Plain text Supabase errors are fine to show in server logs.
    }

    throw new Error(message || 'Supabase storage delete failed');
  }

  return { configured: true, removed: storagePaths.length };
};
