export interface MySqlHealthResult {
  ok: boolean;
  message: string;
  error?: string;
  php?: string;
  driver?: string;
  tables?: string[];
  counts?: Record<string, number>;
}

export async function testMySqlConnection(): Promise<MySqlHealthResult> {
  const res = await fetch('/api/health.php', {
    method: 'GET',
    cache: 'no-store',
    headers: { 'Accept': 'application/json' },
  });

  let data: MySqlHealthResult;
  try {
    data = await res.json();
  } catch {
    throw new Error('Respons API bukan JSON. Pastikan file PHP berjalan di cPanel.');
  }

  if (!res.ok || !data.ok) {
    throw new Error(data.error || data.message || 'Koneksi gagal');
  }

  return data;
}

export async function fetchProjectsFromMySql() {
  const res = await fetch('/api/projects.php', {
    method: 'GET',
    cache: 'no-store',
    headers: { 'Accept': 'application/json' },
  });

  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || data.message || 'Gagal membaca data proyek dari MySQL');
  }
  return data.data as any[];
}
