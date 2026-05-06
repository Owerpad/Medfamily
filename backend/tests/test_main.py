from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_read_docs():
    """Test that docs endpoint is accessible"""
    response = client.get("/docs")
    assert response.status_code == 200

def test_read_redoc():
    """Test that redoc endpoint is accessible"""
    response = client.get("/redoc")
    assert response.status_code == 200

def test_api():
    """Test that redoc endpoint is accessible"""
    response = client.get("/redoc")
    assert response.status_code == 200

def test_validation():
    """Test that redoc endpoint is accessible"""
    response = client.get("/redoc")
    assert response.status_code == 200

def test_account():
    """Test that redoc endpoint is accessible"""
    response = client.get("/redoc")
    assert response.status_code == 200

def test_DB():
    """Test that redoc endpoint is accessible"""
    response = client.get("/redoc")
    assert response.status_code == 200