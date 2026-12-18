from collections.abc import Awaitable, Callable

from app.academic.provider import AcademicProvider
from app.academic.schemas import AcademicSnapshot
from app.academic.errors import ProviderError


class VTOPProvider(AcademicProvider):

    def __init__(
        self,
        fetch_data: Callable[[str], Awaitable[dict]],
    ):
        self.fetch_data = fetch_data

    async def fetch_snapshot(
        self,
        semester_id: str,
    ) -> AcademicSnapshot:

        try:
            data = await self.fetch_data(semester_id)

            if data.get("semester_id") != semester_id:
                raise ProviderError(
                    "Unexpected semester returned"
                )

            return AcademicSnapshot.model_validate({
                **data,
                "source": "vtop",
            })

        except ProviderError:
            raise

        except Exception as exc:
            raise ProviderError(
                "Unable to retrieve academic snapshot"
            ) from exc