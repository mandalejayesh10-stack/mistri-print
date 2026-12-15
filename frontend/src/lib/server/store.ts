import crypto from "crypto";

export interface StoredUser {
  id: number;
  name: string;
  phone: string;
  workshop_name: string;
  city: string;
  preferred_language: string;
  password_hash: string;
}

export interface StoredScanProject {
  id: number;
  title: string;
  category: string;
  template_id: string;
  status: string;
  measurements_json: Record<string, number>;
  parameters_json: Record<string, number>;
  safety_status: string;
  safety_reason: string;
  stl_filename?: string;
  threemf_filename?: string;
  created_at: string;
}

export interface StoredPrintJob {
  id: number;
  project_id?: number;
  part_title: string;
  printer_name: string;
  material: string;
  layer_height_mm: number;
  infill_percent: number;
  orientation: string;
  estimated_minutes: number;
  estimated_grams: number;
  status: string;
  created_at: string;
}

export interface StoredFitVerification {
  id: number;
  project_id?: number;
  part_title: string;
  tolerance_mm: number;
  original_dims_json: Record<string, number>;
  printed_dims_json: Record<string, number>;
  max_deviation_mm: number;
  passed: boolean;
  notes: string;
  created_at: string;
}

export interface StoredLibraryItem {
  id: number;
  title: string;
  category: string;
  template_id: string;
  measurements_json: Record<string, number>;
  recommended_material: string;
  version: string;
  verification_status: string;
  creator_name: string;
  creator_city: string;
  license_type: string;
  downloads: number;
}

export interface StoredCadFile {
  filename: string;
  contentType: string;
  buffer: Buffer;
}

export interface MemoryStore {
  nextIds: {
    user: number;
    project: number;
    printJob: number;
    fitVerification: number;
    libraryItem: number;
  };
  users: StoredUser[];
  scanProjects: StoredScanProject[];
  printJobs: StoredPrintJob[];
  fitVerifications: StoredFitVerification[];
  libraryItems: StoredLibraryItem[];
  cadFiles: Map<string, StoredCadFile>;
}

export function hashPassword(pw: string): string {
  return crypto.createHash("sha256").update(pw, "utf8").digest("hex");
}

function createInitialStore(): MemoryStore {
  return {
    nextIds: {
      user: 2,
      project: 1,
      printJob: 1,
      fitVerification: 1,
      libraryItem: 5,
    },
    users: [
      {
        id: 1,
        name: "Ramesh Mistri",
        phone: "9876543210",
        workshop_name: "Vishwakarma Furniture & Repair",
        city: "Pune",
        preferred_language: "en",
        password_hash: hashPassword("1234"),
      },
    ],
    scanProjects: [],
    printJobs: [],
    fitVerifications: [],
    libraryItems: [
      {
        id: 1,
        title: "Godrej-Style Wardrobe Round Knob (35mm)",
        category: "cabinet_knob",
        template_id: "cabinet_knob",
        measurements_json: {
          diameter: 35.2,
          height: 28.4,
          base_diameter: 22.0,
          screw_hole_diameter: 4.2,
          screw_length: 14.0,
        },
        recommended_material: "PETG",
        version: "1.2",
        verification_status: "verified",
        creator_name: "Ramesh Vishwakarma",
        creator_city: "Pune",
        license_type: "CC-BY-4.0 (Repair Use)",
        downloads: 142,
      },
      {
        id: 2,
        title: "Modular Kitchen Drawer Pull Cap (32mm)",
        category: "cylindrical_cap",
        template_id: "cylindrical_cap",
        measurements_json: {
          outer_diameter: 32.0,
          inner_diameter: 27.6,
          height: 18.0,
          wall_thickness: 2.2,
        },
        recommended_material: "PLA+",
        version: "1.0",
        verification_status: "verified",
        creator_name: "Suresh Mistri",
        creator_city: "Nashik",
        license_type: "CC0 (Public Domain)",
        downloads: 89,
      },
      {
        id: 3,
        title: "Wardrobe Shelf Support Clip (18mm)",
        category: "plastic_clip",
        template_id: "plastic_clip",
        measurements_json: {
          width: 18.0,
          length: 34.0,
          height: 14.0,
          slot_gap: 8.0,
          wall_thickness: 2.8,
        },
        recommended_material: "PETG",
        version: "1.1",
        verification_status: "verified",
        creator_name: "Anil Patil",
        creator_city: "Nagpur",
        license_type: "CC-BY-4.0 (Repair Use)",
        downloads: 64,
      },
      {
        id: 4,
        title: "Wooden Cupboard Slide Latch",
        category: "simple_latch",
        template_id: "mechanical_latch",
        measurements_json: {
          length: 54.0,
          width: 24.0,
          thickness: 4.5,
          hole_diameter: 4.5,
        },
        recommended_material: "ABS",
        version: "1.0",
        verification_status: "community",
        creator_name: "Kiran Sharma",
        creator_city: "Jaipur",
        license_type: "CC-BY-SA-4.0",
        downloads: 37,
      },
    ],
    cadFiles: new Map(),
  };
}

const globalForStore = globalThis as unknown as {
  __mistriPrintStore?: MemoryStore;
};

export function getStore(): MemoryStore {
  if (!globalForStore.__mistriPrintStore) {
    globalForStore.__mistriPrintStore = createInitialStore();
  }
  return globalForStore.__mistriPrintStore;
}
