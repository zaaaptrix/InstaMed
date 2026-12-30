from geoalchemy2 import Geography
from geoalchemy2.elements import WKTElement
from sqlalchemy import cast, func


def make_geography_point(latitude: float, longitude: float) -> WKTElement:
    """Create a PostGIS Geography POINT(lng lat) in WGS84 (SRID 4326)."""
    return WKTElement(f"POINT({longitude} {latitude})", srid=4326)


def reference_point_expr(latitude: float, longitude: float):
    """Build a SQLAlchemy expression representing a reference GPS point."""
    return cast(
        func.ST_SetSRID(func.ST_MakePoint(longitude, latitude), 4326),
        Geography,
    )


def distance_km_expr(location_column, latitude: float, longitude: float):
    """Return distance in kilometers between a Geography column and lat/lng."""
    ref = reference_point_expr(latitude, longitude)
    return func.ST_Distance(location_column, ref) / 1000.0


def within_radius_expr(
    location_column, latitude: float, longitude: float, radius_km: float
):
    """Use GiST-indexed ST_DWithin to filter rows within radius_km."""
    ref = reference_point_expr(latitude, longitude)
    radius_meters = radius_km * 1000.0
    return func.ST_DWithin(location_column, ref, radius_meters)


def round_coord_for_privacy(value: float, decimals: int = 2) -> float:
    """Round coordinates to ~1.1 km grid before storing in search_logs."""
    return round(value, decimals)
