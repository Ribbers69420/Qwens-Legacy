export type GenieMovementKey =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface GenieWorldHandle {
  interactionId: string;
  sendKey: (action: 'key_down' | 'key_up', input: GenieMovementKey) => Promise<void>;
  steerWorld: (text: string) => Promise<boolean>;
  stop: () => Promise<void>;
}

interface SessionTokenResponse {
  interactionId?: string;
  authToken?: string;
  error?: string;
  code?: string;
}

const KEY_CODE_MAP: Record<string, GenieMovementKey> = {
  KeyW: 'key_w',
  KeyA: 'key_a',
  KeyS: 'key_s',
  KeyD: 'key_d',
  ArrowUp: 'arrow_up',
  ArrowDown: 'arrow_down',
  ArrowLeft: 'arrow_left',
  ArrowRight: 'arrow_right',
};

export function mapKeyboardCodeToGenieKey(code: string): GenieMovementKey | null {
  return KEY_CODE_MAP[code] ?? null;
}

/**
 * Compresses a 16:9 image URL to base64 JPEG strictly under 45 KB raw bytes
 * to comply with the WebRTC DataChannel 64 KB world_setup payload limit.
 */
async function compressImageUrlForGenie(imageUrl: string): Promise<{
  mime_type: 'image/jpeg';
  data: string;
} | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load reference image'));
      el.src = imageUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const qualities = [0.68, 0.55, 0.42, 0.3];
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      const base64 = dataUrl.split(',')[1] ?? '';
      const rawBytes = Math.floor((base64.length * 3) / 4);
      if (rawBytes <= 44_000) {
        return { mime_type: 'image/jpeg', data: base64 };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function requestGenieSessionToken(): Promise<{
  interactionId: string;
  authToken: string;
}> {
  const response = await fetch('/api/genie/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  const payload = (await response.json().catch(() => ({}))) as SessionTokenResponse;
  if (!response.ok || !payload.interactionId || !payload.authToken) {
    throw new Error(
      payload.error ||
        `Genie 4 session could not be initialized (HTTP ${response.status}).`,
    );
  }

  return {
    interactionId: payload.interactionId,
    authToken: payload.authToken,
  };
}

export async function startGenieWorld(params: {
  videoEl: HTMLVideoElement;
  worldPrompt: string;
  referenceImageUrl?: string | null;
  onError: (message: string) => void;
  onEnded: () => void;
}): Promise<GenieWorldHandle> {
  const { videoEl, worldPrompt, referenceImageUrl, onError, onEnded } = params;
  const [{ interactionId, authToken }, { GoogleGenAI }] = await Promise.all([
    requestGenieSessionToken(),
    import('@google/genai'),
  ]);

  const clientAi = new GoogleGenAI({
    apiKey: authToken,
    apiVersion: 'v1beta',
  });

  const session = await clientAi.interactions.connect(interactionId, {
    transport: 'webrtc',
  });

  session.transport.setVideoElement(videoEl);

  let closed = false;

  const ended = (async () => {
    try {
      for await (const event of session.receive()) {
        if (event.event_type === 'error') {
          onError(event.error?.message ?? 'Genie 4 session encountered an error.');
        } else if (event.event_type === 'interaction.completed') {
          closed = true;
          onEnded();
        }
      }
    } catch (err) {
      if (!closed) {
        onError(err instanceof Error ? err.message : String(err));
      }
    }
  })();

  const referenceImage = referenceImageUrl
    ? await compressImageUrlForGenie(referenceImageUrl)
    : null;

  await session.send({
    event_type: 'world_setup',
    world_prompt: { text: worldPrompt },
    ...(referenceImage ? { reference_image: referenceImage } : {}),
  });

  const sendKey = async (
    action: 'key_down' | 'key_up',
    input: GenieMovementKey,
  ) => {
    if (closed) return;
    await session.send({ event_type: 'user_action', action, input });
  };

  let cooldownUntil = 0;
  const steerWorld = async (text: string): Promise<boolean> => {
    const trimmed = text.trim();
    if (!trimmed || closed || Date.now() < cooldownUntil) {
      return false;
    }
    cooldownUntil = Date.now() + 2000;
    for (let i = 0; i < 10; i++) {
      if (closed) break;
      await session.send(trimmed);
      await new Promise((r) => setTimeout(r, 150));
    }
    return true;
  };

  const stop = async () => {
    if (closed) return;
    closed = true;
    try {
      await session.complete();
      await ended;
    } catch {
      session.detach();
    }
  };

  return { interactionId, sendKey, steerWorld, stop };
}
