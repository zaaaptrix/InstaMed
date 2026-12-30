"""Idempotent database seed script for InstaMed.

Usage (from backend/ directory with .venv active):
    python -m scripts.seed           # Seeds medicines + demo users, shops & stock
    python -m scripts.seed --no-demo # Seeds only medicines.csv (e.g. production)
"""
import argparse
import csv
import sys
from pathlib import Path

# Allow running directly via `python scripts/seed.py` as well as `python -m scripts.seed`.
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from geoalchemy2.elements import WKTElement
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import Medicine, MedicineType, Shop, ShopInventory, User, UserRole

MEDICINES_CSV = Path(__file__).resolve().parent / "data" / "medicines.csv"
DEMO_PASSWORD = "DemoPass123!"

DEMO_CUSTOMER = {
    "role": UserRole.CUSTOMER,
    "name": "Aarav Sharma",
    "age": 28,
    "email": "customer@instamed.app",
    "phone": "+91-98100-00001",
    "default_latitude": 28.6315,   # Connaught Place, New Delhi
    "default_longitude": 77.2167,
}

# 3 shops spaced across different distances from the demo customer location:
# - Verma Medical Store:   ~0.7 km (visible at 1 km, 3 km, 5 km+)
# - CityCare Pharmacy:     ~2.0 km (visible at 3 km, 5 km+)
# - GreenCross Chemists:   ~4.8 km (visible at 5 km+)
DEMO_SHOPS = [
    {
        "chemist": {
            "name": "Priya Verma",
            "age": 34,
            "email": "chemist1@instamed.app",
            "phone": "+91-98100-11223",
        },
        "shop": {
            "name": "Verma Medical Store",
            "address": "Block B-12, Inner Circle, Connaught Place, New Delhi",
            "phone": "+91-98100-11223",
            "latitude": 28.6358,
            "longitude": 77.2215,
        },
        "inventory": [
            # (name, strength, medicine_type, stock_quantity, reserved_quantity)
            ("Paracetamol", "500mg", "tablet", 40, 0),
            ("Dolo 650", "650mg", "tablet", 25, 3),  # available_quantity = 22
            ("Crocin Advance", "500mg", "tablet", 18, 0),
            ("Cetirizine", "10mg", "tablet", 30, 0),
            ("Azithromycin", "500mg", "tablet", 12, 0),
            ("Pantoprazole", "40mg", "tablet", 20, 0),
            ("Vitamin D3", "60000IU", "tablet", 10, 0),
            ("Ambroxol", "30mg/5ml", "syrup", 8, 0),
            ("Benadryl Cough Formula", "100ml", "syrup", 6, 0),
            ("Omeprazole", "20mg", "capsule", 15, 0),
            ("Clotrimazole", "1%", "cream", 9, 0),
            ("Volini Pain Relief", "30g", "gel", 14, 0),
            ("Saline Nasal", "0.9%", "drops", 11, 0),
            ("Salbutamol", "100mcg", "inhaler", 0, 0),  # out of stock for filter tests
            ("Povidone Iodine", "5%", "ointment", 7, 0),
        ],
    },
    {
        "chemist": {
            "name": "Rohan Gupta",
            "age": 39,
            "email": "chemist2@instamed.app",
            "phone": "+91-98100-44556",
        },
        "shop": {
            "name": "CityCare Pharmacy",
            "address": "42 Janpath Road, Near Sansad Marg, New Delhi",
            "phone": "+91-98100-44556",
            "latitude": 28.6155,
            "longitude": 77.2065,
        },
        "inventory": [
            ("Paracetamol", "500mg", "tablet", 22, 0),
            ("Paracetamol", "650mg", "tablet", 16, 0),
            ("Ibuprofen", "400mg", "tablet", 35, 0),
            ("Combiflam", "400mg/325mg", "tablet", 28, 0),
            ("Levocetirizine", "5mg", "tablet", 19, 0),
            ("Azithromycin", "500mg", "tablet", 0, 0),  # out of stock
            ("Augmentin", "625mg", "tablet", 14, 0),
            ("Ondansetron", "4mg", "tablet", 24, 0),
            ("Cetirizine", "5mg/5ml", "syrup", 9, 0),
            ("Pantoprazole DSR", "40mg/30mg", "capsule", 18, 0),
            ("Diclofenac", "1%", "gel", 10, 0),
            ("Vitamin C Facial", "10%", "serum", 5, 0),
            ("Moxifloxacin Eye", "0.5%", "drops", 7, 0),
            ("Salbutamol", "100mcg", "inhaler", 6, 0),
            ("Insulin Glargine", "100IU/ml", "injection", 4, 0),
        ],
    },
    {
        "chemist": {
            "name": "Meera Nair",
            "age": 31,
            "email": "chemist3@instamed.app",
            "phone": "+91-98100-77889",
        },
        "shop": {
            "name": "GreenCross Chemists",
            "address": "Market Block C, Defence Colony, New Delhi",
            "phone": "+91-98100-77889",
            "latitude": 28.5900,
            "longitude": 77.2300,
        },
        "inventory": [
            ("Dolo 650", "650mg", "tablet", 50, 0),
            ("Fexofenadine", "120mg", "tablet", 16, 0),
            ("Montelukast", "10mg", "tablet", 20, 0),
            ("Metformin", "500mg", "tablet", 30, 0),
            ("Atorvastatin", "10mg", "tablet", 25, 0),
            ("Amoxicillin", "500mg", "capsule", 18, 0),
            ("Doxycycline", "100mg", "capsule", 12, 0),
            ("Mupirocin", "2%", "cream", 8, 0),
            ("Mupirocin", "2%", "ointment", 6, 0),
            ("Niacinamide", "10%", "serum", 9, 0),
            ("Xylometazoline Nasal", "0.1%", "drops", 13, 0),
            ("Budesonide", "200mcg", "inhaler", 5, 0),
            ("Ceftriaxone", "1g", "injection", 10, 0),
            ("Paracetamol", "250mg/5ml", "syrup", 14, 0),
        ],
    },
]


def seed_medicines(db: Session) -> tuple[int, int]:
    inserted = 0
    skipped = 0

    existing_keys = set(
        db.execute(
            select(Medicine.name, Medicine.strength, Medicine.medicine_type)
        ).all()
    )

    with MEDICINES_CSV.open("r", encoding="utf-8", newline="") as csv_file:
        reader = csv.DictReader(csv_file)
        for row_num, row in enumerate(reader, start=2):
            name = row["name"].strip()
            strength = row["strength"].strip()
            raw_type = row["medicine_type"].strip().lower()

            try:
                med_type = MedicineType(raw_type)
            except ValueError as exc:
                raise ValueError(
                    f"Invalid medicine_type '{raw_type}' on line {row_num} of {MEDICINES_CSV}"
                ) from exc

            key = (name, strength, med_type)
            if key in existing_keys:
                skipped += 1
                continue

            db.add(
                Medicine(
                    name=name,
                    strength=strength,
                    medicine_type=med_type,
                    created_by_user_id=None,
                )
            )
            existing_keys.add(key)
            inserted += 1

    db.flush()
    return inserted, skipped


def get_or_create_user(
    db: Session,
    *,
    role: UserRole,
    name: str,
    age: int | None,
    email: str,
    phone: str | None,
    default_latitude: float | None = None,
    default_longitude: float | None = None,
) -> tuple[User, bool]:
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        return existing, False

    user = User(
        role=role,
        name=name,
        age=age,
        email=email,
        phone=phone,
        password_hash=hash_password(DEMO_PASSWORD),
        default_latitude=default_latitude,
        default_longitude=default_longitude,
    )
    db.add(user)
    db.flush()
    return user, True


def seed_demo_data(db: Session) -> dict[str, int]:
    stats = {
        "users_added": 0,
        "users_skipped": 0,
        "shops_added": 0,
        "shops_skipped": 0,
        "inventory_added": 0,
        "inventory_skipped": 0,
    }

    _, created = get_or_create_user(db, **DEMO_CUSTOMER)
    stats["users_added" if created else "users_skipped"] += 1

    # Lookup map of (name, strength, medicine_type) -> Medicine.id
    med_lookup = {
        (m.name, m.strength, m.medicine_type.value): m.id
        for m in db.scalars(select(Medicine)).all()
    }

    for entry in DEMO_SHOPS:
        chemist, user_created = get_or_create_user(
            db, role=UserRole.CHEMIST, **entry["chemist"]
        )
        stats["users_added" if user_created else "users_skipped"] += 1

        shop = db.scalar(select(Shop).where(Shop.chemist_id == chemist.id))
        if shop is None:
            s_data = entry["shop"]
            # PostGIS WKT uses POINT(longitude latitude) order!
            point = WKTElement(
                f"POINT({s_data['longitude']} {s_data['latitude']})", srid=4326
            )
            shop = Shop(
                chemist_id=chemist.id,
                name=s_data["name"],
                address=s_data["address"],
                phone=s_data["phone"],
                latitude=s_data["latitude"],
                longitude=s_data["longitude"],
                location=point,
            )
            db.add(shop)
            db.flush()
            stats["shops_added"] += 1
        else:
            stats["shops_skipped"] += 1

        existing_inv = set(
            db.scalars(
                select(ShopInventory.medicine_id).where(
                    ShopInventory.shop_id == shop.id
                )
            ).all()
        )

        for name, strength, med_type, stock_qty, reserved_qty in entry["inventory"]:
            med_id = med_lookup.get((name, strength, med_type))
            if med_id is None:
                raise ValueError(
                    f"Demo inventory references missing medicine: {name} {strength} ({med_type})"
                )
            if med_id in existing_inv:
                stats["inventory_skipped"] += 1
                continue

            db.add(
                ShopInventory(
                    shop_id=shop.id,
                    medicine_id=med_id,
                    stock_quantity=stock_qty,
                    reserved_quantity=reserved_qty,
                )
            )
            existing_inv.add(med_id)
            stats["inventory_added"] += 1

    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed InstaMed database.")
    parser.add_argument(
        "--no-demo",
        action="store_true",
        help="Seed only medicines.csv without demo users, shops, or inventory.",
    )
    args = parser.parse_args()

    with SessionLocal() as db:
        meds_added, meds_skipped = seed_medicines(db)
        print(f"Medicines: {meds_added} added, {meds_skipped} already existed")

        if not args.no_demo:
            stats = seed_demo_data(db)
            print(
                f"Users:     {stats['users_added']} added, {stats['users_skipped']} already existed"
            )
            print(
                f"Shops:     {stats['shops_added']} added, {stats['shops_skipped']} already existed"
            )
            print(
                f"Inventory: {stats['inventory_added']} added, {stats['inventory_skipped']} already existed"
            )

        db.commit()

        totals = {
            "medicines": db.scalar(select(func.count(Medicine.id))),
            "users": db.scalar(select(func.count(User.id))),
            "shops": db.scalar(select(func.count(Shop.id))),
            "shop_inventory": db.scalar(select(func.count(ShopInventory.id))),
        }
        print(f"Totals -> {totals}")

        if not args.no_demo:
            print(f"\nDemo password for all seeded accounts: {DEMO_PASSWORD}")
            print("  Customer: customer@instamed.app")
            print("  Chemist1: chemist1@instamed.app (Verma Medical Store, ~0.7 km)")
            print("  Chemist2: chemist2@instamed.app (CityCare Pharmacy, ~2.0 km)")
            print("  Chemist3: chemist3@instamed.app (GreenCross Chemists, ~4.8 km)")


if __name__ == "__main__":
    main()
