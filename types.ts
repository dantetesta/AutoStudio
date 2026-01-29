export enum CarView {
  FRONT_ANGLE = 'Frente (Angulado)',
  SIDE = 'Lateral (Perfil)',
  REAR_ANGLE = 'Traseira (Angulado)',
  INTERIOR = 'Interior (Cockpit)'
}

export interface UploadedImages {
  ref1: File | null; // Primary (Front/Wheels)
  ref2: File | null; // Side
  ref3: File | null; // Rear
  ref4: File | null; // Interior
}

export interface GeneratedImage {
  view: CarView;
  imageUrl: string;
  loading: boolean;
}

export type LogoPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type LogoStyle = 'original' | 'white' | 'black' | 'invert';

export interface LogoSettings {
  file: File | null;
  previewUrl: string | null;
  position: LogoPosition;
  scale: number; // 1 to 100
  style: LogoStyle;
}

// Window interface augmentation for Gemini API Key selection
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}