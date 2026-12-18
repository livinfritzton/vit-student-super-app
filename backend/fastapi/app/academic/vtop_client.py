import ssl

import httpx
import truststore


VTOP_BASE_URL = "https://vtopcc.vit.ac.in"


def create_vtop_client() -> httpx.AsyncClient:
    context = truststore.SSLContext(
        ssl.PROTOCOL_TLS_CLIENT
    )

    return httpx.AsyncClient(
        base_url=VTOP_BASE_URL,
        verify=context,
        timeout=30.0,
        follow_redirects=False,
    )


async def check_vtop_connection() -> bool:
    async with create_vtop_client() as client:
        response = await client.get("/vtop/")
        return response.status_code in (200, 302)