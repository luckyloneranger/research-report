import pytest


@pytest.mark.asyncio
async def test_list_opportunities(client):
    response = await client.get("/api/v1/opportunities/")
    assert response.status_code == 200
    assert isinstance(response.json(), list)
