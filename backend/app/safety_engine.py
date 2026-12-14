from typing import List, Tuple
from .schemas import SafetyCheckResponse

RESTRICTED_RULES = [
    ("gas_system", ["gas", "lpg", "stove", "regulator", "cylinder", "burner", "propane", "methane"]),
    ("electrical_safety", ["breaker", "mcb", "fuse", "high voltage", "live wire", "mains", "socket pin", "plug pin", "transformer"]),
    ("flame_high_temp", ["flame", "furnace", "exhaust", "oven", "kiln", "heater element", "boiler"]),
    ("pressure_bearing", ["pressure cooker", "valve", "hydraulic", "pneumatic", "compressor", "pressurized", "steam"]),
    ("critical_load_bearing", ["ladder", "hoist", "crane", "jack", "scaffolding", "structural beam", "harness", "carabiner"]),
    ("vehicle_safety", ["brake", "steering", "airbag", "seatbelt", "suspension", "axle", "caliper", "helmet"]),
    ("medical_equipment", ["medical", "oxygen", "ventilator", "syringe", "insulin", "pacemaker", "surgical", "dialysis"]),
]

ESCALATION_KEYWORDS = [
    "motor", "gearbox", "bearing", "high speed", "power tool", "saw", "drill chuck", "water pump"
]

RESTRICTION_MESSAGE = (
    "Safety restriction: This component requires professional assessment and certified replacement parts."
)


def evaluate_safety(part_name: str, description: str = "", category: str = "") -> SafetyCheckResponse:
    text = f"{part_name} {description} {category}".lower().strip()
    triggered: List[str] = []

    for rule_name, keywords in RESTRICTED_RULES:
        for kw in keywords:
            if kw in text:
                triggered.append(f"{rule_name} ({kw})")
                break

    if triggered:
        return SafetyCheckResponse(
            allowed=False,
            status="restricted",
            triggered_rules=triggered,
            message=RESTRICTION_MESSAGE,
            escalation_required=True,
        )

    escalation_hits: List[str] = []
    for kw in ESCALATION_KEYWORDS:
        if kw in text:
            escalation_hits.append(f"mechanical_review ({kw})")

    if escalation_hits:
        return SafetyCheckResponse(
            allowed=True,
            status="review_required",
            triggered_rules=escalation_hits,
            message="Caution: Mechanical/rotating load detected. Verify material strength (PETG/ABS/Nylon) before use.",
            escalation_required=True,
        )

    return SafetyCheckResponse(
        allowed=True,
        status="safe",
        triggered_rules=[],
        message="Low-risk household/furniture repair component. Suitable for standard 3D printing.",
        escalation_required=False,
    )
