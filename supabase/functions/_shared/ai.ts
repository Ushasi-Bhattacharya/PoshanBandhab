
import { AppError } from './cors.ts';

/**
 * Provider-independent AI response format.
 *
 * The existing recipe-generation and food-plating functions expect
 * an OpenAI-compatible response structure. We preserve that structure
 * internally, even though Gemini uses a different API response format.
 */
interface AIResponse {
  choices?: {
    message?: {
      content?: string;
      images?: {
        image_url?: {
          url?: string;
        };
      }[];
    };
  }[];
}

interface GeminiTextResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
    finishReason?: string;
  }[];
  error?: {
    message?: string;
  };
}

interface GeminiImageResponse {
  output_image?: {
    data?: string;
    mime_type?: string;
  };
  steps?: {
    type?: string;
    content?: {
      type?: string;
      data?: string;
      mime_type?: string;
    }[];
  }[];
  error?: {
    message?: string;
  };
}

const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta';

function getProvider(): string {
  return (Deno.env.get('AI_PROVIDER') || 'gemini').toLowerCase();
}

function getApiKey(): string {
  const key = Deno.env.get('GEMINI_API_KEY');

  if (!key) {
    throw new AppError(
      503,
      'Gemini is not configured on this backend.'
    );
  }

  return key;
}

function getTextModel(): string {
  return Deno.env.get('GEMINI_TEXT_MODEL') || 'gemini-3.8-flash';
}

function getImageModel(): string {
  return Deno.env.get('GEMINI_IMAGE_MODEL') || 'gemini-3.1-flash-image';
}

/**
 * Makes a request to Gemini's text-generation API.
 */
async function generateGeminiText(
  system: string,
  input: unknown
): Promise<AIResponse> {
  const key = getApiKey();
  const model = getTextModel();

  const response = await fetch(
    `${GEMINI_API}/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: system }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: JSON.stringify(input),
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
      signal: AbortSignal.timeout(120000),
    }
  );

  if (!response.ok) {
    throw new AppError(
      502,
      `Gemini text generation failed (HTTP ${response.status}).`
    );
  }

  const result =
    await response.json() as GeminiTextResponse;

  const text = result.candidates?.[0]?.content?.parts
    ?.map(part => part.text || '')
    .join('')
    .trim();

  if (!text) {
    throw new AppError(
      502,
      'Gemini returned no usable recipe text.'
    );
  }

  // Preserve the response structure expected by intelligence.ts.
  return {
    choices: [
      {
        message: {
          content: text,
        },
      },
    ],
  };
}

/**
 * Makes a request to Gemini's image-generation API.
 */
async function generateGeminiImage(
  system: string,
  input: unknown
): Promise<AIResponse> {
  const key = getApiKey();
  const model = getImageModel();

  const prompt = [
    system,
    '',
    'Reference data:',
    JSON.stringify(input),
    '',
    'Follow the system instructions carefully.',
  ].join('\n');

  const response = await fetch(
    `${GEMINI_API}/interactions`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        model,
        input: [
          {
            type: 'text',
            text: prompt,
          },
        ],
        response_format: {
          type: 'image',
          mime_type: 'image/png',
          aspect_ratio: '4:3',
          image_size: '1K',
        },
      }),
      signal: AbortSignal.timeout(120000),
    }
  );

  if (!response.ok) {
    throw new AppError(
      502,
      `Gemini image generation failed (HTTP ${response.status}).`
    );
  }

  const result =
    await response.json() as GeminiImageResponse;

  // The Interactions API can return the image through output_image.
  let imageData = result.output_image?.data;
  let mimeType = result.output_image?.mime_type;

  // Also inspect model-output steps as a fallback.
  if (!imageData) {
    for (const step of result.steps || []) {
      if (step.type !== 'model_output') continue;

      const imagePart = step.content?.find(
        part => part.type === 'image' && !!part.data
      );

      if (imagePart?.data) {
        imageData = imagePart.data;
        mimeType = imagePart.mime_type;
        break;
      }
    }
  }

  if (!imageData) {
    throw new AppError(
      502,
      'Gemini did not return a generated image.'
    );
  }

  const supportedTypes = [
    'image/png',
    'image/jpeg',
    'image/webp',
  ];

  const safeMimeType = supportedTypes.includes(mimeType || '')
    ? mimeType!
    : 'image/png';

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imageData)) {
    throw new AppError(
      502,
      'Gemini returned an invalid image.'
    );
  }

  // Preserve the response structure expected by recipe-plating/index.ts.
  return {
    choices: [
      {
        message: {
          images: [
            {
              image_url: {
                url: `data:${safeMimeType};base64,${imageData}`,
              },
            },
          ],
        },
      },
    ],
  };
}

/**
 * Public AI interface.
 *
 * Other application functions should call this function rather than
 * communicating directly with a particular AI provider.
 */
export async function ai(
  system: string,
  input: unknown,
  image = false
): Promise<AIResponse> {
  const provider = getProvider();

  switch (provider) {
    case 'gemini':
      return image
        ? await generateGeminiImage(system, input)
        : await generateGeminiText(system, input);

    default:
      throw new AppError(
        503,
        `The configured AI provider "${provider}" is not supported.`
      );
  }
}
