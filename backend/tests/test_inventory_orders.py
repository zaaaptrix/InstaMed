import uuid

from sqlalchemy import delete

from app.db.session import SessionLocal
from app.models import Reservation, ShopInventory, User


def _login(client, email: str, password: str) -> str:
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def test_reservation_soft_hold_collect_noshow_and_isolation(client):
    temp_email = f"pytest_order_{uuid.uuid4().hex[:8]}@instamed.app"
    created_res_ids: list[int] = []
    orig_inv: dict[int, tuple[int, int]] = {}

    try:
        cust_tok = client.post(
            "/auth/signup",
            json={
                "role": "customer",
                "name": "Order Pytest",
                "email": temp_email,
                "password": "TempPassword1!",
            },
        ).json()["access_token"]
        c1_tok = _login(client, "chemist1@instamed.app", "DemoPass123!")
        c2_tok = _login(client, "chemist2@instamed.app", "DemoPass123!")

        cust_h = {"Authorization": f"Bearer {cust_tok}"}
        c1_h = {"Authorization": f"Bearer {c1_tok}"}
        c2_h = {"Authorization": f"Bearer {c2_tok}"}

        verma = client.get("/shops/me", headers=c1_h).json()
        inv = client.get("/inventory/me", headers=c1_h).json()
        ceti = next(i for i in inv if i["medicine"]["name"] == "Cetirizine")
        orig_inv[ceti["id"]] = (ceti["stock_quantity"], ceti["reserved_quantity"])

        # Role & cross-shop isolation
        assert client.get("/shops/me", headers=cust_h).status_code == 403
        assert (
            client.patch(
                f"/inventory/me/{ceti['id']}", json={"stock_quantity": 5}, headers=c2_h
            ).status_code
            == 404
        )

        # Create -> Accept (soft hold) -> Collect
        o1 = client.post(
            "/reservations",
            json={
                "shop_id": verma["id"],
                "items": [{"medicine_id": ceti["medicine_id"], "quantity": 4}],
            },
            headers=cust_h,
        ).json()
        created_res_ids.append(o1["id"])
        assert o1["status"] == "pending"

        # Cross-shop accept blocked
        assert (
            client.post(f"/reservations/{o1['id']}/accept", headers=c2_h).status_code
            == 404
        )

        # Accept holds reserved_quantity without changing shelf stock
        acc = client.post(f"/reservations/{o1['id']}/accept", headers=c1_h)
        assert acc.status_code == 200 and acc.json()["status"] == "accepted"
        row = next(
            i
            for i in client.get("/inventory/me", headers=c1_h).json()
            if i["id"] == ceti["id"]
        )
        assert row["stock_quantity"] == 30
        assert row["reserved_quantity"] == 4
        assert row["available_quantity"] == 26

        # Chemist cannot reduce shelf stock below reserved hold
        assert (
            client.patch(
                f"/inventory/me/{ceti['id']}", json={"stock_quantity": 2}, headers=c1_h
            ).status_code
            == 409
        )

        # Customer cannot cancel once accepted
        assert (
            client.post(f"/reservations/{o1['id']}/cancel", headers=cust_h).status_code
            == 409
        )

        # Collect deducts both shelf stock & reserved hold
        col = client.post(f"/reservations/{o1['id']}/collect", headers=c1_h)
        assert col.status_code == 200 and col.json()["status"] == "collected"
        row = next(
            i
            for i in client.get("/inventory/me", headers=c1_h).json()
            if i["id"] == ceti["id"]
        )
        assert row["stock_quantity"] == 26
        assert row["reserved_quantity"] == 0

        # No-show releases hold without changing shelf stock
        o2 = client.post(
            "/reservations",
            json={
                "shop_id": verma["id"],
                "items": [{"medicine_id": ceti["medicine_id"], "quantity": 6}],
            },
            headers=cust_h,
        ).json()
        created_res_ids.append(o2["id"])
        assert (
            client.post(f"/reservations/{o2['id']}/accept", headers=c1_h).status_code
            == 200
        )
        assert (
            client.post(f"/reservations/{o2['id']}/no-show", headers=c1_h).status_code
            == 200
        )
        row = next(
            i
            for i in client.get("/inventory/me", headers=c1_h).json()
            if i["id"] == ceti["id"]
        )
        assert row["stock_quantity"] == 26
        assert row["reserved_quantity"] == 0

        # Competing over-reserve blocked (available is 26; two pending orders of 20)
        o3 = client.post(
            "/reservations",
            json={
                "shop_id": verma["id"],
                "items": [{"medicine_id": ceti["medicine_id"], "quantity": 20}],
            },
            headers=cust_h,
        ).json()
        o4 = client.post(
            "/reservations",
            json={
                "shop_id": verma["id"],
                "items": [{"medicine_id": ceti["medicine_id"], "quantity": 20}],
            },
            headers=cust_h,
        ).json()
        created_res_ids.extend([o3["id"], o4["id"]])
        assert (
            client.post(f"/reservations/{o3['id']}/accept", headers=c1_h).status_code
            == 200
        )
        assert (
            client.post(f"/reservations/{o4['id']}/accept", headers=c1_h).status_code
            == 409
        )
    finally:
        with SessionLocal() as db:
            if created_res_ids:
                db.execute(
                    delete(Reservation).where(Reservation.id.in_(created_res_ids))
                )
            db.execute(delete(User).where(User.email == temp_email))
            for inv_id, (stock_qty, reserved_qty) in orig_inv.items():
                inv_row = db.get(ShopInventory, inv_id)
                if inv_row:
                    inv_row.stock_quantity = stock_qty
                    inv_row.reserved_quantity = reserved_qty
            db.commit()
