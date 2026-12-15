export interface SafetyCheckResponse {
  allowed: boolean;
  status: "safe" | "review_required" | "restricted";
  triggered_rules: string[];
  message: string;
  escalation_required: boolean;
}

const RESTRICTED_RULES: Array<[string, string[]]> = [
  ["gas_system", ["gas", "lpg", "stove", "regulator", "cylinder", "burner", "propane", "methane"]],
  [
    "electrical_safety",
    ["breaker", "mcb", "fuse", "high voltage", "live wire", "mains", "socket pin", "plug pin", "transformer"],
  ],
  ["flame_high_temp", ["flame", "furnace", "exhaust", "oven", "kiln", "heater element", "boiler"]],
  ["pressure_bearing", ["pressure cooker", "valve", "hydraulic", "pneumatic", "compressor", "pressurized", "steam"]],
  [
    "critical_load_bearing",
    ["ladder", "hoist", "crane", "jack", "scaffolding", "structural beam", "harness", "carabiner"],
  ],
  ["vehicle_safety", ["brake", "steering", "airbag", "seatbelt", "suspension", "axle", "caliper", "helmet"]],
  ["medical_equipment", ["medical", "oxygen", "ventilator", "syringe", "insulin", "pacemaker", "surgical", "dialysis"]],
];

const ESCALATION_KEYWORDS = [
  "motor",
  "gearbox",
  "bearing",
  "high speed",
  "power tool",
  "saw",
  "drill chuck",
  "water pump",
];

const RESTRICTION_MESSAGE =
  "Safety restriction: This component requires professional assessment and certified replacement parts.";

export function evaluateSafety(
  partName: string,
  description = "",
  category = ""
): SafetyCheckResponse {
  const text = `${partName} ${description} ${category}`.toLowerCase().trim();
  const triggered: string[] = [];

  for (const [ruleName, keywords] of RESTRICTED_RULES) {
    for (const kw of keywords) {
      if (text.includes(kw)) {
        triggered.push(`${ruleName} (${kw})`);
        break;
      }
    }
  }

  if (triggered.length > 0) {
    return {
      allowed: false,
      status: "restricted",
      triggered_rules: triggered,
      message: RESTRICTION_MESSAGE,
      escalation_required: true,
    };
  }

  const escalationHits: string[] = [];
  for (const kw of ESCALATION_KEYWORDS) {
    if (text.includes(kw)) {
      escalationHits.push(`mechanical_review (${kw})`);
    }
  }

  if (escalationHits.length > 0) {
    return {
      allowed: true,
      status: "review_required",
      triggered_rules: escalationHits,
      message:
        "Caution: Mechanical/rotating load detected. Verify material strength (PETG/ABS/Nylon) before use.",
      escalation_required: true,
    };
  }

  return {
    allowed: true,
    status: "safe",
    triggered_rules: [],
    message: "Low-risk household/furniture repair component. Suitable for standard 3D printing.",
    escalation_required: false,
  };
}
