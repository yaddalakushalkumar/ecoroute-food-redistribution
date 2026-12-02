"""
Spoilage Urgency Scorer Module
Calculates a dynamic urgency score (0-100) for surplus food batches.
Factors in:
- Remaining shelf life relative to total shelf life (non-linear decay curve)
- Food category vulnerability (Cooked meals vs Bakery vs Produce vs Packaged)
- Storage requirements (Hot holding, Refrigerated, Ambient)
"""

from datetime import datetime, timezone
from typing import Dict, Any, Optional

# Food category vulnerability multipliers
# Cooked meals and dairy have high bacterial risk; produce decays moderately; packaged goods are stable
CATEGORY_MULTIPLIERS = {
    "cooked_meal": 1.40,
    "dairy": 1.25,
    "bakery": 1.00,
    "produce": 0.85,
    "packaged": 0.55
}

# Storage condition multipliers
# Hot holding drops into temperature danger zone (5°C - 60°C) fastest without active heat.
# Refrigerated items must reach cold storage quickly.
STORAGE_MULTIPLIERS = {
    "hot": 1.35,
    "chilled": 1.15,
    "ambient": 1.00
}

def calculate_urgency_score(
    hours_remaining: float,
    total_shelf_life_hours: float = 24.0,
    food_category: str = "cooked_meal",
    storage_requirement: str = "ambient",
    created_at: Optional[datetime] = None,
    expiry_time: Optional[datetime] = None,
    now: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Computes an urgency score between 0 and 100.
    
    If hours_remaining <= 0, the food is considered expired (score 100 or is_expired=True).
    The decay exponent alpha creates progressive acceleration as the deadline nears.
    """
    if expiry_time and now:
        if expiry_time.tzinfo is None:
            expiry_time = expiry_time.replace(tzinfo=timezone.utc)
        if now.tzinfo is None:
            now = now.replace(tzinfo=timezone.utc)
        delta_seconds = (expiry_time - now).total_seconds()
        hours_remaining = delta_seconds / 3600.0

    if total_shelf_life_hours <= 0:
        total_shelf_life_hours = 24.0

    # Clean inputs
    cat_key = food_category.lower().replace(" ", "_").replace("-", "_")
    cat_mult = CATEGORY_MULTIPLIERS.get(cat_key, 1.0)

    storage_key = storage_requirement.lower()
    storage_mult = STORAGE_MULTIPLIERS.get(storage_key, 1.0)

    if hours_remaining <= 0:
        return {
            "score": 100.0,
            "hours_remaining": max(0.0, hours_remaining),
            "is_expired": True,
            "urgency_level": "EXPIRED",
            "category_multiplier": cat_mult,
            "storage_multiplier": storage_mult
        }

    # Base urgency calculation:
    # fraction_elapsed in [0, 1]
    if hours_remaining >= total_shelf_life_hours:
        fraction_elapsed = 0.05
    else:
        fraction_elapsed = 1.0 - (hours_remaining / total_shelf_life_hours)

    # Exponent alpha = 1.4: progressive acceleration
    alpha = 1.4
    base_urgency = (fraction_elapsed ** alpha) * 60.0

    # Smooth time-critical curve (0 to 30 points) based on remaining hours:
    # 0h -> 30 pts, 2h -> 20 pts, 4h -> 12 pts, 8h -> 5 pts, 24h -> 0 pts
    time_critical_pts = 30.0 / (1.0 + (hours_remaining / 2.0))

    raw_score = (base_urgency + time_critical_pts) * (0.6 + 0.4 * cat_mult) * (0.7 + 0.3 * storage_mult)
    score = round(min(99.0, max(5.0, raw_score)), 1)

    # Assign qualitative urgency level
    if score >= 80:
        urgency_level = "CRITICAL"
    elif score >= 60:
        urgency_level = "HIGH"
    elif score >= 35:
        urgency_level = "MODERATE"
    else:
        urgency_level = "LOW"

    return {
        "score": score,
        "hours_remaining": round(hours_remaining, 2),
        "is_expired": False,
        "urgency_level": urgency_level,
        "category_multiplier": cat_mult,
        "storage_multiplier": storage_mult
    }
