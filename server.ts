import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const app = express();
app.use(express.json({ limit: '1mb' }));

const audioCache = new Map<string, string>();

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir']);

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.post('/api/narrate', async (req, res) => {
  try {
    const { id, text, style, voiceName } = req.body ?? {};

    if (typeof text !== 'string' || text.trim().length < 5 || text.length > 2500) {
      res.status(400).json({ error: 'Invalid narration text provided.' });
      return;
    }

    const safeVoice =
      typeof voiceName === 'string' && ALLOWED_VOICES.has(voiceName)
        ? voiceName
        : 'Kore';
    const safeStyle =
      typeof style === 'string' && style.trim().length > 0
        ? style.trim().slice(0, 180)
        : 'Calm, poetic, unhurried nocturnal storyteller with warm New Zealand resonance';

    const cacheKey = `${typeof id === 'string' ? id : text.slice(0, 48)}::${safeVoice}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim(),
              speechMetadata: {
                style: safeStyle,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: safeVoice,
            },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      res.status(502).json({
        error: 'Speech synthesis returned an empty audio payload.',
      });
      return;
    }

    if (audioCache.size > 40) {
      const oldestKey = audioCache.keys().next().value;
      if (oldestKey) {
        audioCache.delete(oldestKey);
      }
    }
    audioCache.set(cacheKey, base64Audio);

    res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      cached: false,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to synthesize storytelling audio.';
    console.error('[TTS Error]', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Observatory server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
