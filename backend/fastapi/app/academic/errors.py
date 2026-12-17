
class AcademicError(Exception):
    pass


class ProviderError(AcademicError):
    pass


class InvalidAcademicData(AcademicError):
    pass


class SyncError(AcademicError):
    pass


class SemesterMismatch(AcademicError):
    pass
