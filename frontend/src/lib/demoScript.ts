export type DemoSceneId =
  | "opening"
  | "problem"
  | "scanning"
  | "analysis"
  | "voice"
  | "cad"
  | "offline"
  | "safety"
  | "print_verify"
  | "closing";

export interface DemoScene {
  index: number;
  id: DemoSceneId;
  title: string;
  startSec: number;
  endSec: number;
  timecode: string;
  dimension: "Innovation" | "Mobile Relevance" | "Technical Feasibility" | "Real-World Impact";
  onScreenHeadline: string;
  onScreenSubtext?: string;
  voiceover: string;
  hindiDialogue?: {
    user: string;
    app: string;
  };
  sourceType: "Live App + 3D Studio" | "Editorial Footage" | "Live Prototype Output";
}

export const TOTAL_DURATION_SEC = 125; // 2:05

export const DEMO_SCENES: DemoScene[] = [
  {
    index: 1,
    id: "opening",
    title: "Opening — The Product",
    startSec: 0,
    endSec: 12,
    timecode: "0:00 – 0:12",
    dimension: "Innovation",
    onScreenHeadline: "MISTRI PRINT",
    onScreenSubtext: "AI-Powered Repair Manufacturing.",
    voiceover:
      "What if a broken household component could be recreated using nothing more than your smartphone?",
    sourceType: "Live App + 3D Studio",
  },
  {
    index: 2,
    id: "problem",
    title: "The Real-World Problem",
    startSec: 12,
    endSec: 27,
    timecode: "0:12 – 0:27",
    dimension: "Real-World Impact",
    onScreenHeadline: "ONE BROKEN PART.",
    onScreenSubtext: "ONE UNNECESSARY REPLACEMENT?",
    voiceover:
      "Every day, repair workers face a simple problem. Small components break, but replacement parts are often unavailable. People end up replacing entire products because of one missing component.",
    sourceType: "Editorial Footage",
  },
  {
    index: 3,
    id: "scanning",
    title: "Smartphone Scanning",
    startSec: 27,
    endSec: 42,
    timecode: "0:27 – 0:42",
    dimension: "Mobile Relevance",
    onScreenHeadline: "SMARTPHONE-POWERED SCANNING.",
    onScreenSubtext: "Calibrated ArUco mat · Multi-angle capture",
    voiceover:
      "Mistri Print turns an ordinary smartphone into a smart repair assistant. Simply place the broken component on a calibrated mat and capture it from multiple angles.",
    sourceType: "Live Prototype Output",
  },
  {
    index: 4,
    id: "analysis",
    title: "AI Analysis & Measurements",
    startSec: 42,
    endSec: 58,
    timecode: "0:42 – 0:58",
    dimension: "Technical Feasibility",
    onScreenHeadline: "CABINET KNOB",
    onScreenSubtext: "Calibrated contour dimensions with uncertainty ranges",
    voiceover:
      "On-device computer vision identifies the component, analyses calibrated images, and estimates its dimensions. The user can review and correct measurements before generating the replacement.",
    sourceType: "Live Prototype Output",
  },
  {
    index: 5,
    id: "voice",
    title: "Hindi Voice Assistant",
    startSec: 58,
    endSec: 67,
    timecode: "0:58 – 1:07",
    dimension: "Mobile Relevance",
    onScreenHeadline: "HINDI VOICE INTERACTION",
    onScreenSubtext: "Hands-free capture for busy workshops",
    voiceover:
      "With Hindi voice interaction, repair workers can operate the application naturally, even while their hands are occupied.",
    hindiDialogue: {
      user: "Photo Kheencho.",
      app: "Scanning ke liye taiyaar.",
    },
    sourceType: "Live Prototype Output",
  },
  {
    index: 6,
    id: "cad",
    title: "Parametric 3D Generation",
    startSec: 67,
    endSec: 82,
    timecode: "1:07 – 1:22",
    dimension: "Technical Feasibility",
    onScreenHeadline: "PARAMETRIC CAD GENERATION.",
    onScreenSubtext: "Interactive Three.js geometry · Binary STL & 3MF export",
    voiceover:
      "Mistri Print converts measurements into editable parametric CAD models, allowing supported replacement components to be customized and prepared for 3D printing.",
    sourceType: "Live Prototype Output",
  },
  {
    index: 7,
    id: "offline",
    title: "Offline Capability",
    startSec: 82,
    endSec: 92,
    timecode: "1:22 – 1:32",
    dimension: "Mobile Relevance",
    onScreenHeadline: "ON-DEVICE TEMPLATE WORKFLOW",
    onScreenSubtext: "Airplane Mode active · Client-side 3D adjustment",
    voiceover:
      "Designed for local repair environments, Mistri Print brings essential supported workflows directly onto the device, reducing dependence on continuous internet connectivity.",
    sourceType: "Live App + 3D Studio",
  },
  {
    index: 8,
    id: "safety",
    title: "Responsible AI & Safety",
    startSec: 92,
    endSec: 102,
    timecode: "1:32 – 1:42",
    dimension: "Innovation",
    onScreenHeadline: "SAFETY CHECK FAILED.",
    onScreenSubtext:
      "This component requires professional assessment and certified replacement parts.",
    voiceover:
      "Not every component should be recreated. Our safety system identifies restricted applications and prevents unsuitable designs from proceeding.",
    sourceType: "Live Prototype Output",
  },
  {
    index: 9,
    id: "print_verify",
    title: "3D Printing & Fit Verification",
    startSec: 102,
    endSec: 115,
    timecode: "1:42 – 1:55",
    dimension: "Real-World Impact",
    onScreenHeadline: "PRINT & FIT VERIFICATION",
    onScreenSubtext: "Dimensional comparison against original target",
    voiceover:
      "Once approved, the replacement design is prepared for 3D printing. Mistri Print then compares the printed component against the original to assess dimensional compatibility.",
    sourceType: "Live Prototype Output",
  },
  {
    index: 10,
    id: "closing",
    title: "Closing — The Vision",
    startSec: 115,
    endSec: 125,
    timecode: "1:55 – 2:05",
    dimension: "Real-World Impact",
    onScreenHeadline: "Broken Parts. Smart Repairs.",
    onScreenSubtext: "Made Possible with Mistri Print.",
    voiceover:
      "Mistri Print. Making repair smarter, manufacturing more accessible, and waste less necessary.",
    sourceType: "Editorial Footage",
  },
];

export const COMPLIANCE_ITEMS = [
  {
    category: "Authenticity",
    detail:
      "Live prototype API outputs (/api/scan/analyze, /api/cad/generate, /api/safety/check, /api/verify/fit) and real Three.js CAD meshes power screens 3–9.",
  },
  {
    category: "Technical Accuracy",
    detail:
      "Demonstrates calibrated multi-angle ArUco scanning rather than single-photo 3D reconstruction, shows real uncertainty ranges, and states that dimensional match does not guarantee mechanical strength.",
  },
  {
    category: "Honest Offline Scope",
    detail:
      "Airplane Mode scene demonstrates only genuinely offline client-side parametric 3D template customization — without claiming full cloud sync offline.",
  },
  {
    category: "Originality & Device Notice",
    detail:
      "Displays an iQOO 16 form factor strictly as a visual demonstration device with zero implied corporate sponsorship, endorsement, or partnership.",
  },
];

export function formatTimecode(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC, Math.floor(sec)));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function getSceneAtTime(sec: number): DemoScene {
  for (const scene of DEMO_SCENES) {
    if (sec >= scene.startSec && sec < scene.endSec) {
      return scene;
    }
  }
  return DEMO_SCENES[DEMO_SCENES.length - 1];
}

export function buildProductionScriptText(): string {
  const lines = [
    "MISTRI PRINT — HACKATHON PRODUCT DEMONSTRATION PRODUCTION SCRIPT",
    "Format: 9:16 Vertical (1080 x 1920) | Target Duration: 2:05 | Category: Open Innovation",
    "Device Visual: iQOO 16 (No official sponsorship, endorsement, or partnership implied)",
    "========================================================================",
    "",
  ];

  for (const s of DEMO_SCENES) {
    lines.push(`[${s.index.toString().padStart(2, "0")}] ${s.title.toUpperCase()} (${s.timecode})`);
    lines.push(`Evaluation Dimension: ${s.dimension}`);
    lines.push(`On-Screen Title: ${s.onScreenHeadline}${s.onScreenSubtext ? " — " + s.onScreenSubtext : ""}`);
    if (s.hindiDialogue) {
      lines.push(`Hindi Dialogue (User): "${s.hindiDialogue.user}"`);
      lines.push(`Hindi Dialogue (App):  "${s.hindiDialogue.app}"`);
    }
    lines.push(`Voiceover (EN): "${s.voiceover}"`);
    lines.push("");
  }

  lines.push("STRICT COMPETITION COMPLIANCE NOTES:");
  for (const c of COMPLIANCE_ITEMS) {
    lines.push(`- ${c.category}: ${c.detail}`);
  }
  return lines.join("\n");
}
