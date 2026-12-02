"""
Database and State Management Module
Uses SQLite with sqlite3 for zero-friction local persistence.
Provides methods to reset, query, insert donations, update demands, and log matches.
"""

import sqlite3
import json
import os
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

from backend.algorithms.urgency_scorer import calculate_urgency_score
from backend.seed_data import DEFAULT_DONORS, DEFAULT_RECIPIENTS, DEFAULT_VOLUNTEERS, DEFAULT_BATCHES

DB_PATH = os.path.join(os.path.dirname(__file__), "food_network.db")

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db(force_reset: bool = False):
    """Initializes tables and seeds default dataset if empty or force_reset=True."""
    conn = get_db()
    cursor = conn.cursor()

    if force_reset:
        cursor.execute("DROP TABLE IF EXISTS deliveries")
        cursor.execute("DROP TABLE IF EXISTS batches")
        cursor.execute("DROP TABLE IF EXISTS volunteers")
        cursor.execute("DROP TABLE IF EXISTS recipients")
        cursor.execute("DROP TABLE IF EXISTS donors")

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS donors (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        donor_type TEXT NOT NULL,
        address TEXT NOT NULL,
        lat REAL NOT NULL,
        lon REAL NOT NULL,
        contact_phone TEXT NOT NULL,
        created_at TEXT NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS recipients (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        recipient_type TEXT NOT NULL,
        address TEXT NOT NULL,
        lat REAL NOT NULL,
        lon REAL NOT NULL,
        total_capacity_kg REAL NOT NULL,
        remaining_demand_kg REAL NOT NULL,
        has_cold_storage INTEGER NOT NULL,
        dietary_restriction TEXT NOT NULL,
        urgent_request INTEGER NOT NULL,
        contact_person TEXT NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS volunteers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        vehicle_type TEXT NOT NULL,
        max_capacity_kg REAL NOT NULL,
        lat REAL NOT NULL,
        lon REAL NOT NULL,
        is_available INTEGER NOT NULL,
        phone TEXT NOT NULL
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS batches (
        id TEXT PRIMARY KEY,
        donor_id TEXT NOT NULL,
        donor_name TEXT NOT NULL,
        food_name TEXT NOT NULL,
        food_category TEXT NOT NULL,
        quantity_kg REAL NOT NULL,
        estimated_servings INTEGER NOT NULL,
        dietary_tag TEXT NOT NULL,
        storage_requirement TEXT NOT NULL,
        hours_remaining REAL NOT NULL,
        total_shelf_life_hours REAL NOT NULL,
        donor_lat REAL NOT NULL,
        donor_lon REAL NOT NULL,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (donor_id) REFERENCES donors(id)
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS deliveries (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL,
        batch_name TEXT NOT NULL,
        donor_id TEXT NOT NULL,
        donor_name TEXT NOT NULL,
        donor_lat REAL NOT NULL,
        donor_lon REAL NOT NULL,
        recipient_id TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        recipient_lat REAL NOT NULL,
        recipient_lon REAL NOT NULL,
        volunteer_id TEXT,
        volunteer_name TEXT,
        allocated_kg REAL NOT NULL,
        allocated_servings INTEGER NOT NULL,
        distance_km REAL NOT NULL,
        travel_time_minutes REAL NOT NULL,
        urgency_score REAL NOT NULL,
        match_score REAL NOT NULL,
        algorithm TEXT NOT NULL,
        explanation TEXT,
        breakdown_json TEXT,
        status TEXT NOT NULL,
        created_at TEXT NOT NULL,
        confirmed_at TEXT
    )
    """)

    conn.commit()

    # Check if donors exist; if not, seed data
    cursor.execute("SELECT COUNT(*) FROM donors")
    if cursor.fetchone()[0] == 0:
        seed_database(conn)

    conn.close()

def seed_database(conn: sqlite3.Connection):
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).isoformat()

    for d in DEFAULT_DONORS:
        cursor.execute("""
        INSERT INTO donors (id, name, donor_type, address, lat, lon, contact_phone, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (d["id"], d["name"], d["donor_type"], d["address"], d["lat"], d["lon"], d["contact_phone"], now_iso))

    for r in DEFAULT_RECIPIENTS:
        cursor.execute("""
        INSERT INTO recipients (id, name, recipient_type, address, lat, lon, total_capacity_kg, remaining_demand_kg, has_cold_storage, dietary_restriction, urgent_request, contact_person)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            r["id"], r["name"], r["recipient_type"], r["address"], r["lat"], r["lon"],
            r["total_capacity_kg"], r["remaining_demand_kg"], 1 if r["has_cold_storage"] else 0,
            r["dietary_restriction"], 1 if r["urgent_request"] else 0, r["contact_person"]
        ))

    for v in DEFAULT_VOLUNTEERS:
        cursor.execute("""
        INSERT INTO volunteers (id, name, vehicle_type, max_capacity_kg, lat, lon, is_available, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (v["id"], v["name"], v["vehicle_type"], v["max_capacity_kg"], v["lat"], v["lon"], 1 if v["is_available"] else 0, v["phone"]))

    for b in DEFAULT_BATCHES:
        cursor.execute("""
        INSERT INTO batches (id, donor_id, donor_name, food_name, food_category, quantity_kg, estimated_servings, dietary_tag, storage_requirement, hours_remaining, total_shelf_life_hours, donor_lat, donor_lon, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            b["id"], b["donor_id"], b["donor_name"], b["food_name"], b["food_category"],
            b["quantity_kg"], b["estimated_servings"], b["dietary_tag"], b["storage_requirement"],
            b["hours_remaining"], b["total_shelf_life_hours"], b["donor_lat"], b["donor_lon"],
            b["status"], now_iso
        ))

    conn.commit()

def fetch_all_donors() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM donors ORDER BY name").fetchall()
    conn.close()
    return [dict(r) for r in rows]

def fetch_all_recipients() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM recipients ORDER BY name").fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["has_cold_storage"] = bool(d["has_cold_storage"])
        d["urgent_request"] = bool(d["urgent_request"])
        result.append(d)
    return result

def fetch_all_volunteers() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM volunteers ORDER BY name").fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        d["is_available"] = bool(d["is_available"])
        result.append(d)
    return result

def fetch_all_batches() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM batches ORDER BY hours_remaining ASC").fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        # Compute live dynamic urgency
        urgency = calculate_urgency_score(
            hours_remaining=d["hours_remaining"],
            total_shelf_life_hours=d["total_shelf_life_hours"],
            food_category=d["food_category"],
            storage_requirement=d["storage_requirement"]
        )
        d["urgency_score"] = urgency["score"]
        d["urgency_level"] = urgency["urgency_level"]
        d["is_expired"] = urgency["is_expired"]
        result.append(d)
    return result

def fetch_all_deliveries() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM deliveries ORDER BY created_at DESC").fetchall()
    conn.close()
    result = []
    for r in rows:
        d = dict(r)
        if d.get("breakdown_json"):
            try:
                d["breakdown"] = json.loads(d["breakdown_json"])
            except Exception:
                d["breakdown"] = {}
        result.append(d)
    return result

def insert_batch(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = get_db()
    cursor = conn.cursor()
    
    # Generate new ID if not present
    new_id = data.get("id") or f"bat_{int(datetime.now().timestamp() * 1000)}"
    now_iso = datetime.now(timezone.utc).isoformat()
    
    # Lookup donor details if missing
    donor_id = data["donor_id"]
    donor = cursor.execute("SELECT * FROM donors WHERE id = ?", (donor_id,)).fetchone()
    if not donor:
        raise ValueError(f"Donor with ID {donor_id} not found")
        
    donor_name = donor["name"]
    donor_lat = donor["lat"]
    donor_lon = donor["lon"]

    quantity_kg = float(data.get("quantity_kg", 10.0))
    raw_servings = data.get("estimated_servings")
    if raw_servings is None:
        servings = int(quantity_kg * 2.5)
    else:
        servings = int(raw_servings)
    hours_remaining = float(data.get("hours_remaining", 4.0))
    total_shelf_life = float(data.get("total_shelf_life_hours", max(hours_remaining, 12.0)))

    cursor.execute("""
    INSERT INTO batches (
        id, donor_id, donor_name, food_name, food_category, quantity_kg,
        estimated_servings, dietary_tag, storage_requirement, hours_remaining,
        total_shelf_life_hours, donor_lat, donor_lon, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        new_id, donor_id, donor_name, data["food_name"], data["food_category"],
        quantity_kg, servings, data.get("dietary_tag", "veg"),
        data.get("storage_requirement", "ambient"), hours_remaining,
        total_shelf_life, donor_lat, donor_lon, "available", now_iso
    ))
    conn.commit()
    conn.close()

    return {
        "id": new_id,
        "donor_id": donor_id,
        "donor_name": donor_name,
        "food_name": data["food_name"],
        "food_category": data["food_category"],
        "quantity_kg": quantity_kg,
        "estimated_servings": servings,
        "dietary_tag": data.get("dietary_tag", "veg"),
        "storage_requirement": data.get("storage_requirement", "ambient"),
        "hours_remaining": hours_remaining,
        "total_shelf_life_hours": total_shelf_life,
        "donor_lat": donor_lat,
        "donor_lon": donor_lon,
        "status": "available",
        "created_at": now_iso
    }

def update_recipient_demand(recipient_id: str, new_demand_kg: float, urgent: Optional[bool] = None):
    conn = get_db()
    cursor = conn.cursor()
    if urgent is not None:
        cursor.execute("""
        UPDATE recipients SET remaining_demand_kg = ?, urgent_request = ? WHERE id = ?
        """, (new_demand_kg, 1 if urgent else 0, recipient_id))
    else:
        cursor.execute("""
        UPDATE recipients SET remaining_demand_kg = ? WHERE id = ?
        """, (new_demand_kg, recipient_id))
    conn.commit()
    conn.close()

def toggle_recipient_urgency(recipient_id: str) -> bool:
    conn = get_db()
    cursor = conn.cursor()
    row = cursor.execute("SELECT urgent_request FROM recipients WHERE id = ?", (recipient_id,)).fetchone()
    if not row:
        conn.close()
        raise ValueError(f"Recipient {recipient_id} not found")
    new_val = 0 if row["urgent_request"] else 1
    cursor.execute("UPDATE recipients SET urgent_request = ? WHERE id = ?", (new_val, recipient_id))
    conn.commit()
    conn.close()
    return bool(new_val)

def confirm_delivery(delivery_id: str):
    conn = get_db()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    UPDATE deliveries SET status = 'delivered', confirmed_at = ? WHERE id = ?
    """, (now_iso, delivery_id))
    # Update corresponding batch status
    deliv = cursor.execute("SELECT batch_id FROM deliveries WHERE id = ?", (delivery_id,)).fetchone()
    if deliv:
        cursor.execute("UPDATE batches SET status = 'delivered' WHERE id = ?", (deliv["batch_id"],))
    conn.commit()
    conn.close()

def save_deliveries(matches: List[Dict[str, Any]], algorithm: str):
    conn = get_db()
    cursor = conn.cursor()
    now_iso = datetime.now(timezone.utc).isoformat()
    
    # Clear prior active deliveries if fresh run
    cursor.execute("DELETE FROM deliveries")

    for idx, m in enumerate(matches):
        d_id = f"del_{m['batch_id']}_{idx}"
        cursor.execute("""
        INSERT INTO deliveries (
            id, batch_id, batch_name, donor_id, donor_name, donor_lat, donor_lon,
            recipient_id, recipient_name, recipient_lat, recipient_lon,
            volunteer_id, volunteer_name, allocated_kg, allocated_servings,
            distance_km, travel_time_minutes, urgency_score, match_score,
            algorithm, explanation, breakdown_json, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            d_id, m["batch_id"], m["batch_name"], m["donor_id"], m["donor_name"],
            m["donor_lat"], m["donor_lon"], m["recipient_id"], m["recipient_name"],
            m["recipient_lat"], m["recipient_lon"], m.get("volunteer_id"), m.get("volunteer_name"),
            m["allocated_kg"], m["allocated_servings"], m["distance_km"], m["travel_time_minutes"],
            m.get("urgency_score", 0.0), m.get("match_score", 0.0), algorithm,
            m.get("explanation"), json.dumps(m.get("breakdown", {})), "assigned", now_iso
        ))
        
        # Update batch status
        cursor.execute("UPDATE batches SET status = 'matched' WHERE id = ?", (m["batch_id"],))
        
        # Deduct recipient demand
        cursor.execute("""
        UPDATE recipients SET remaining_demand_kg = MAX(0.0, remaining_demand_kg - ?)
        WHERE id = ?
        """, (m["allocated_kg"], m["recipient_id"]))

    conn.commit()
    conn.close()
