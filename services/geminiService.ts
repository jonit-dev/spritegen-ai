
import { GoogleGenAI, Type } from "@google/genai";
import { GeneratorModel } from "../types";
import { useUIStore } from "../store/useUIStore";

// Helper to get client with current API key
const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API Key is missing.");
    }
    return new GoogleGenAI({ apiKey });
};

export async function generateSpriteSheet(
  prompt: string,
  modelId: GeneratorModel = GeneratorModel.PRO
): Promise<string> {
  const ai = getClient();
  const { generationSpecs } = useUIStore.getState();

  // Construct a strict prompt based on game engine requirements
  const specsPrompt = `
    STRICT TECHNICAL SPECIFICATIONS:
    - Type: Pixel Art Spritesheet
    - Perspective: ${generationSpecs.perspective} View
    - Layout: Exactly ${generationSpecs.directions} Row(s) (Directions) x ${generationSpecs.framesPerDirection} Column(s) (Animation Frames)
    - Style: ${generationSpecs.style} (Clean, No blurry anti-aliasing)
    - Character Scale: Roughly ${generationSpecs.targetSize} per sprite cell
    - Background: Solid Magenta (#FF00FF)
    
    ADDITIONAL REQUIREMENTS:
    ${generationSpecs.customContext ? generationSpecs.customContext : "None"}

    CONTENT DESCRIPTION: ${prompt}

    Constraint: Ensure clear separation between sprites in the grid. Maintain consistent character size and proportion across all frames.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: [
        {
          text: specsPrompt,
        },
      ],
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: modelId === GeneratorModel.PRO ? "1K" : undefined
        }
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
           return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data found in response.");
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}

export async function refineSpriteSheet(
  base64Image: string,
  prompt: string,
  modelId: string = "gemini-2.5-flash-image"
): Promise<string> {
  const ai = getClient();
  try {
    const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, "");

    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64,
            },
          },
          {
            text: `Edit this pixel art image. Instruction: ${prompt}.
            
            STRICT CONSTRAINTS:
            1. EDIT ONLY: Do not generate a new image from scratch. Modify the existing pixels based on the instruction.
            2. MINOR CHANGES: Keep the original pose, silhouette, and composition exactly the same unless explicitly told to move it.
            3. PRESERVE LAYOUT: If this is a sprite strip or grid, keep the exact spacing and dimensions.
            4. STYLE: Maintain the exact pixel art resolution and palette style.
            5. BACKGROUND: Maintain the exact background color of the original image. If the original is transparent, output transparency. If solid, keep the same color. Do not add backgrounds.`,
          },
        ],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image returned from refinement.");
  } catch (error) {
    console.error("Refine Error:", error);
    throw error;
  }
}

export async function refineResizedPixelArt(
  originalBase64Image: string,
  targetWidth: number,
  targetHeight: number
): Promise<string> {
  const ai = getClient();
  try {
    const cleanBase64 = originalBase64Image.replace(/^data:image\/\w+;base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image", 
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: cleanBase64,
            },
          },
          {
            text: `
            I need to downscale/resize this spritesheet to exactly ${targetWidth}x${targetHeight} pixels.
            
            TASK:
            Redraw this spritesheet as crisp, low-resolution pixel art.
            1. Maintain the EXACT grid layout and number of sprites.
            2. Use a limited palette (retro 16-bit style).
            3. NO anti-aliasing or blur. Sharp pixels only.
            4. CRITICAL: The background MUST be a SOLID, FLAT color (MAGENTA #FF00FF). Do not use gradients, shadows, or shading on the background.
            
            Make it look like it was hand-drawn at this smaller size.
            `,
          },
        ],
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image returned from resize refinement.");
  } catch (error) {
    console.error("Resize Refine Error:", error);
    throw error;
  }
}

export async function detectSpriteLayout(base64DataUrl: string): Promise<{ rows: number; cols: number }> {
  const ai = getClient();
  try {
    const match = base64DataUrl.match(/^data:(.*?);base64,(.*)$/);
    if (!match) throw new Error("Invalid image data");

    const mimeType = match[1];
    const data = match[2];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data,
            },
          },
          {
            text: "Analyze this spritesheet image. Count exactly how many rows and columns of sprite frames are in the grid. Return JSON.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rows: { type: Type.INTEGER, description: "Number of rows in the grid" },
            cols: { type: Type.INTEGER, description: "Number of columns in the grid" },
          },
          required: ["rows", "cols"],
        },
      },
    });

    if (response.text) {
      const result = JSON.parse(response.text);
      return {
        rows: Number(result.rows) || 1,
        cols: Number(result.cols) || 1,
      };
    }

    throw new Error("Could not detect layout");
  } catch (error: any) {
    console.error("AI Detection Error:", error);
    throw error;
  }
}

export async function detectAnimationSequences(
  base64DataUrl: string,
  rows: number,
  cols: number
): Promise<{ name: string; indices: number[] }[]> {
  const ai = getClient();
  try {
    const match = base64DataUrl.match(/^data:(.*?);base64,(.*)$/);
    if (!match) throw new Error("Invalid image data");
    const mimeType = match[1];
    const data = match[2];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data,
            },
          },
          {
            text: `This is a spritesheet with a grid of ${rows} rows and ${cols} columns. 
            The total number of frames is ${rows * cols}.
            Analyze the visual content of the frames (reading left-to-right, top-to-bottom) and group them into logical animation sequences (e.g., Idle, Run, Jump, Attack, Hit, Die).
            Return a JSON list of sequences. Each sequence has a 'name' and a list of 'indices' (0-based index of the frames).
            If a frame seems empty or unused, ignore it.
            Example: { "sequences": [{ "name": "Idle", "indices": [0, 1, 2, 3] }, { "name": "Run", "indices": [4, 5, 6, 7] }] }`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sequences: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  indices: { type: Type.ARRAY, items: { type: Type.INTEGER } },
                },
                required: ["name", "indices"],
              },
            },
          },
        },
      },
    });

    if (response.text) {
      const result = JSON.parse(response.text);
      return result.sequences || [];
    }
    return [];
  } catch (error) {
    console.error("Sequence Detection Error:", error);
    throw error;
  }
}
