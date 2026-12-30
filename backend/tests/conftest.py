import pytest
from fastapi.testclient import TestClient

from app.core.rate_limit import clear_rate_limits
from app.main import app


@pytest.fixture
def client():
    clear_rate_limits()
    with TestClient(app) as test_client:
        yield test_client
    clear_rate_limits()
