from sqlalchemy import delete, select

from app.db.session import SessionLocal
from app.models import Medicine, SearchLog, ShopInventory

LAT = 28.6315
LNG = 77.2167


def test_nearby_radius_filtering(client):
    r1 = client.get(f"/shops/nearby?lat={LAT}&lng={LNG}&radius_km=1").json()
    r3 = client.get(f"/shops/nearby?lat={LAT}&lng={LNG}&radius_km=3").json()
    r5 = client.get(f"/shops/nearby?lat={LAT}&lng={LNG}&radius_km=5").json()
    assert len(r1) == 1
    assert len(r3) == 2
    assert len(r5) == 3
    distances = [s["distance_km"] for s in r5]
    assert distances == sorted(distances)


def test_fuzzy_medicine_search_privacy_and_filters(client):
    orig_salbutamol = None
    try:
        # Temporarily force Verma's Salbutamol to 0 so the test stays self-contained
        # even if demo stock was edited manually during exploration.
        with SessionLocal() as db:
            sal_med = db.scalar(
                select(Medicine).where(Medicine.name == "Salbutamol")
            )
            verma_sal = db.scalar(
                select(ShopInventory).where(
                    ShopInventory.shop_id == 1,
                    ShopInventory.medicine_id == sal_med.id,
                )
            )
            dolo_med = db.scalar(select(Medicine).where(Medicine.name == "Dolo 650"))
            verma_dolo = db.scalar(
                select(ShopInventory).where(
                    ShopInventory.shop_id == 1,
                    ShopInventory.medicine_id == dolo_med.id,
                )
            )
            expected_verma_dolo_avail = (
                verma_dolo.stock_quantity - verma_dolo.reserved_quantity
            )
            orig_salbutamol = (
                verma_sal.id,
                verma_sal.stock_quantity,
                verma_sal.reserved_quantity,
            )
            verma_sal.stock_quantity = 0
            verma_sal.reserved_quantity = 0
            db.commit()

        # Typo-tolerant pg_trgm search
        r = client.get(f"/shops/search?q=paracetmol&lat={LAT}&lng={LNG}&radius_km=3")
        assert r.status_code == 200
        shops = r.json()
        assert len(shops) == 2
        assert all(m["name"] == "Paracetamol" for s in shops for m in s["matches"])

        # Zero-stock filtering toggle
        sal_hide = client.get(
            f"/shops/search?q=salbutamol&lat={LAT}&lng={LNG}&radius_km=3"
        ).json()
        sal_show = client.get(
            f"/shops/search?q=salbutamol&lat={LAT}&lng={LNG}&radius_km=3&include_out_of_stock=true"
        ).json()
        assert len(sal_hide) == 1
        assert len(sal_show) == 2

        # Public view exposes ONLY available_quantity (never internal shelf/reserved)
        dolo = client.get(
            f"/shops/search?q=dolo&lat={LAT}&lng={LNG}&radius_km=5&sort=stock"
        ).json()
        verma_shop = next(s for s in dolo if s["id"] == 1)
        verma_match = verma_shop["matches"][0]
        assert verma_match["available_quantity"] == expected_verma_dolo_avail
        assert "stock_quantity" not in verma_match
        assert "reserved_quantity" not in verma_match
        assert dolo[0]["matches"][0]["available_quantity"] >= dolo[1]["matches"][0]["available_quantity"]

        # Search logs round coordinates to ~1.1 km grid
        with SessionLocal() as db:
            latest = db.query(SearchLog).order_by(SearchLog.id.desc()).first()
            assert latest is not None
            assert latest.approx_latitude == 28.63
            assert latest.approx_longitude == 77.22
    finally:
        with SessionLocal() as db:
            if orig_salbutamol is not None:
                row_id, s_qty, r_qty = orig_salbutamol
                row = db.get(ShopInventory, row_id)
                if row:
                    row.stock_quantity = s_qty
                    row.reserved_quantity = r_qty
            db.execute(delete(SearchLog))
            db.commit()
