import { GoogleGenAI } from "@google/genai";
import { CarView, LogoSettings } from "../types";

// Helper to resize and convert File to Base64 (JPEG) to avoid payload limits
const processImage = async (file: File): Promise<{ data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // Resize to max 1024 to ensure payload fits within API limits (approx 1MB per image)
        const MAX_SIZE = 1024;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to JPEG 0.8
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          const base64 = dataUrl.split(',')[1];
          resolve({ data: base64, mimeType: 'image/jpeg' });
        } else {
             reject(new Error("Canvas context failed"));
        }
      };
      img.onerror = () => reject(new Error("Failed to load image for processing"));
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

interface GenerateRequestParams {
  ref1: File; // Front
  ref2: File; // Side
  ref3: File; // Rear
  ref4: File; // Interior
  targetView: CarView;
  targetColor: string;
  studioStyle: string;
  logoSettings?: LogoSettings;
}

export const generateStudioImage = async ({
  ref1,
  ref2,
  ref3,
  ref4,
  targetView,
  targetColor,
  studioStyle,
  logoSettings
}: GenerateRequestParams): Promise<string> => {
  
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // 1. SELECT ONLY RELEVANT IMAGES to avoid confusion/safety blocks
  // This drastically improves success rate by focusing the model.
  let activeFiles: File[] = [];
  let inputDescription = "";
  let viewInstruction = "";

  switch (targetView) {
    case CarView.FRONT_ANGLE:
      activeFiles = [ref1];
      inputDescription = "Image 1: FRONT VIEW of the car.";
      viewInstruction = "Generate a studio shot of this car from the FRONT 3/4 ANGLE. Match Image 1 geometry exactly.";
      break;
    case CarView.SIDE:
      activeFiles = [ref2];
      inputDescription = "Image 1: SIDE PROFILE of the car.";
      viewInstruction = "Generate a studio shot of this car from the SIDE PROFILE. Match Image 1 geometry exactly.";
      break;
    case CarView.REAR_ANGLE:
      activeFiles = [ref3];
      inputDescription = "Image 1: REAR VIEW of the car.";
      viewInstruction = "Generate a studio shot of this car from the REAR 3/4 ANGLE. Match Image 1 geometry exactly.";
      break;
    case CarView.INTERIOR:
      activeFiles = [ref4];
      inputDescription = "Image 1: INTERIOR DASHBOARD/COCKPIT.";
      viewInstruction = "Generate a high-end studio shot of this INTERIOR. Match Image 1 details exactly.";
      break;
  }

  // Validation
  for (let i = 0; i < activeFiles.length; i++) {
    if (activeFiles[i].type === 'image/svg+xml') {
        throw new Error(`Reference image is SVG (not supported). Use PNG/JPEG.`);
    }
  }
  
  // Process active images
  const processedRefs = await Promise.all(activeFiles.map(processImage));

  // Construct parts
  const parts: any[] = processedRefs.map(img => ({
    inlineData: { mimeType: img.mimeType, data: img.data }
  }));

  // Logic for Logo Instructions
  let logoInstruction = "";
  if (logoSettings && logoSettings.previewUrl && logoSettings.file) {
    if (logoSettings.file.type === 'image/svg+xml') {
       throw new Error(`Logo file is SVG. Use PNG/JPEG.`);
    }

    // Process logo
    const processedLogo = await processImage(logoSettings.file);
    
    // Add logo as the LAST image
    parts.push({ inlineData: { mimeType: processedLogo.mimeType, data: processedLogo.data } });

    const posMap = {
      'top-left': 'UPPER LEFT corner',
      'top-right': 'UPPER RIGHT corner',
      'bottom-left': 'LOWER LEFT corner',
      'bottom-right': 'LOWER RIGHT corner'
    };

    const styleMap = {
      'original': 'Keep original logo colors.',
      'white': 'Make the logo PURE WHITE.',
      'black': 'Make the logo PURE BLACK.',
      'invert': 'Invert colors.'
    };

    logoInstruction = `
    BRANDING/LOGO INSTRUCTION:
    - The LAST image provided is a LOGO.
    - Overlay this logo in the ${posMap[logoSettings.position]}.
    - Style: ${styleMap[logoSettings.style]}.
    - Size: Moderate/Professional (approx ${logoSettings.scale}% scale).
    - Ensure it is clearly visible.
    `;
  }

  // Color Logic
  const colorInstruction = targetColor === 'Original'
    ? "Maintain the car's ORIGINAL COLOR from the reference."
    : `Change the car body color to **${targetColor}**. Keep all other materials (glass, plastic, metal) original.`;

  // Environment Logic
  let environmentPrompt = "";
  switch (studioStyle) {
    case 'White Studio':
      environmentPrompt = "Background: Infinite White Studio. Lighting: Soft, high-key.";
      break;
    case 'Urban Sunset':
      environmentPrompt = "Background: Blurred City Street at Golden Hour. Lighting: Warm sunset.";
      break;
    case 'Modern Grey':
      environmentPrompt = "Background: Neutral Grey Studio. Lighting: Softbox overhead.";
      break;
    case 'Dark Cinematic':
    default:
      environmentPrompt = "Background: Dark/Black Studio. Lighting: Dramatic, cinematic, cool tones.";
      break;
  }

  // Final Prompt
  const prompt = `
    Role: Professional Automotive Photographer & Retoucher.
    
    INPUTS:
    ${inputDescription}
    ${logoSettings ? '- Last Image: LOGO Asset.' : ''}

    TASK:
    ${viewInstruction}

    STYLES:
    1. COLOR: ${colorInstruction}
    2. ENVIRONMENT: ${environmentPrompt}
    3. QUALITY: Photorealistic, 8k, Sharp Focus.
    
    CONSTRAINTS (CRITICAL):
    - DO NOT CHANGE THE CAR'S SHAPE.
    - DO NOT FIX DENTS OR SCRATCHES. PRESERVE CONDITION.
    - ONLY CHANGE LIGHTING AND BACKGROUND.
    
    ${logoInstruction}
  `;

  // Add the text prompt to parts
  parts.push({ text: prompt } as any);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview', 
      contents: { parts: parts },
      config: {
        imageConfig: {
          aspectRatio: "16:9", 
          imageSize: "2K", 
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image data returned from API");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};