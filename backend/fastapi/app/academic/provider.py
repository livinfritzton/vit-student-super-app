
from abc import ABC, abstractmethod

from app.academic.schemas import AcademicSnapshot


class AcademicProvider(ABC):

    @abstractmethod
    async def fetch_snapshot(
        self,
        semester_id: str
    ) -> AcademicSnapshot:
        raise NotImplementedError
