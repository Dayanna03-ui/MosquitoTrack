import AsyncStorage from '@react-native-async-storage/async-storage';

export const API = 'https://li311qw6zg.execute-api.us-east-2.amazonaws.com/prod';

const OFFLINE_QUEUE_KEY = '@mosquito_offline_queue';

export type Detection = {
  box_idx: number;
  x1: number; y1: number; x2: number; y2: number;
  conf: number;
  species: string;
  cls_conf: number;
  is_new: boolean;
};

export type LaminaStats = {
  total_accumulated: number;
  fill_percent: number;
  should_change: boolean;
};

export type AnophelesAlert = {
  level:   'confirmed' | 'possible';
  title:   string;
  body:    string;
  count:   number;
  species: string[];
} | null;

export type AnalyzeResult = {
  captura_id:      string;
  lamina_id:       string;
  timestamp:       string;
  total_detected:  number;
  new_mosquitoes:  number;
  detections:      Detection[];
  annotated_url:   string;
  crop_urls:       Record<string, string>;
  lamina_stats:    LaminaStats;
  anopheles_alert: AnophelesAlert;
};

export type SensorReading = {
  lamina_id:        string;
  timestamp:        string;
  temperature:      number;
  humidity:         number;
  condition:        'favorable' | 'moderate' | 'unfavorable';
  condition_detail: { level: string; label: string; color: string };
};

export type Lamina = {
  lamina_id:           string;
  nombre?:             string;
  total_mosquitos:     number;
  fill_percent:        number;
  should_change:       boolean;
  inicio?:             string;
  fin?:                string;
  activa?:             boolean;
  previous_lamina_id?: string;
  last_sensor?:        SensorReading;
};

export type Capture = {
  captura_id:      string;
  lamina_id:       string;
  timestamp:       string;
  new_count:       number;
  detections:      Detection[];
  annotated_url:   string;
  raw_url?:        string;
  anopheles_alert: AnophelesAlert;
};

export type OfflineItem = {
  id: string;
  lamina_id: string;
  image_b64: string;
  queued_at: string;
};

// ── Fetch helper ─────────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Láminas ──────────────────────────────────────────────────────────────────

export const listLaminas = () => apiFetch<Lamina[]>('/laminas');

export const getLamina = (id: string) => apiFetch<Lamina>(`/laminas/${id}`);

export const createLamina = (lamina_id?: string, nombre?: string, previous_lamina_id?: string) =>
  apiFetch<Lamina>('/laminas', {
    method: 'POST',
    body: JSON.stringify({ lamina_id, nombre, previous_lamina_id }),
  });

export const resetLamina = (id: string) =>
  apiFetch<{ lamina_id: string; status: string }>(`/laminas/${id}/reset`, { method: 'POST' });

export const listAllLaminas = () =>
  apiFetch<Lamina[]>('/laminas/all');

export const restoreLamina = (current_id: string, previous_lamina_id: string) =>
  apiFetch<Lamina>(`/laminas/${current_id}/restore`, {
    method: 'POST',
    body: JSON.stringify({ previous_lamina_id }),
  });

export type LaminaMatchResult = {
  iou_score:       number;
  species_score:   number;
  overall_score:   number;
  recommendation:  string;
  new_detections:  number;
  prev_detections: number;
};

export const evaluateLaminaMatch = (new_id: string, prev_id: string) =>
  apiFetch<LaminaMatchResult>(`/laminas/${new_id}/match/${prev_id}`);

export const listCaptures = (id: string, limit = 50) =>
  apiFetch<Capture[]>(`/laminas/${id}/history?limit=${limit}`);

export const getLatestSensor = () =>
  apiFetch<SensorReading | null>('/sensors/latest');

// ── Analyze ──────────────────────────────────────────────────────────────────

export const analyze = (lamina_id: string, image_b64: string) =>
  apiFetch<AnalyzeResult>('/analyze', {
    method: 'POST',
    body: JSON.stringify({ lamina_id, image_base64: image_b64 }),
  });

// ── Devices (push tokens) ────────────────────────────────────────────────────

export const registerDevice = (token: string, lamina_id?: string) =>
  apiFetch('/devices', {
    method: 'POST',
    body: JSON.stringify({ token, lamina_id }),
  }).catch(() => {}); // silencioso si el endpoint no existe aún

// ── Offline queue ─────────────────────────────────────────────────────────────

export async function enqueueOffline(lamina_id: string, image_b64: string) {
  const queue = await getOfflineQueue();
  const item: OfflineItem = {
    id: Date.now().toString(),
    lamina_id,
    image_b64,
    queued_at: new Date().toISOString(),
  };
  queue.push(item);
  await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export async function getOfflineQueue(): Promise<OfflineItem[]> {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function removeFromQueue(id: string) {
  const queue = await getOfflineQueue();
  await AsyncStorage.setItem(
    OFFLINE_QUEUE_KEY,
    JSON.stringify(queue.filter(i => i.id !== id))
  );
}

export async function flushOfflineQueue(
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  const queue = await getOfflineQueue();
  let done = 0;
  for (const item of queue) {
    try {
      await analyze(item.lamina_id, item.image_b64);
      await removeFromQueue(item.id);
      done++;
      onProgress?.(done, queue.length);
    } catch {
      break; // aún sin conexión
    }
  }
  return done;
}

// ── Ping (warmup check) ───────────────────────────────────────────────────────

export async function ping(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/ping`, { signal: AbortSignal.timeout(5000) });
    return res.ok;
  } catch {
    return false;
  }
}
