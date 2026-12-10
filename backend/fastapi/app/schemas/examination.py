from datetime import date, datetime
from typing import Literal, Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)

RequiredText = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=200,
    ),
]

Text = Annotated[str, StringConstraints(max_length=500)]
Identifier = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=100,
    ),
]

Clock = Annotated[
    str,
    StringConstraints(
        pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$"
    ),
]


class RecordModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False,
    )


class GradeRecord(RecordModel):
    id: Identifier
    semester: RequiredText
    course_code: RequiredText
    course_title: RequiredText
    course_type: Text
    credits: float = Field(ge=0, le=100)
    grade: Literal["S", "A", "B", "C", "D", "E", "F"]
    faculty: Text
    published_date: date | None
    remark: Text
    updated_at: datetime

    @field_validator("course_code")
    @classmethod
    def normalize_code(cls, value):
        return value.upper()


class AssessmentMark(RecordModel):
    id: Identifier
    mark_title: RequiredText
    max_mark: float = Field(gt=0, le=10000)
    weightage_percent: float = Field(ge=0, le=100)
    status: Text
    scored_mark: float | None = Field(ge=0)
    weightage_mark: float | None = Field(ge=0)
    class_average: float | None = Field(ge=0)
    mark_posted_strength: int | None = Field(ge=0)
    remark: Text

    @model_validator(mode="after")
    def validate_marks(self):
        if (
            self.scored_mark is not None
            and self.scored_mark > self.max_mark
        ):
            raise ValueError("Score exceeds maximum marks.")

        if (
            self.class_average is not None
            and self.class_average > self.max_mark
        ):
            raise ValueError("Invalid class average.")

        if self.weightage_mark is not None:
            if self.scored_mark is None:
                raise ValueError(
                    "Pending assessment cannot have weighted marks."
                )

            if self.weightage_mark > self.weightage_percent + 0.01:
                raise ValueError("Weighted mark exceeds weightage.")

        return self


class CourseMarks(RecordModel):
    id: Identifier
    semester: RequiredText
    class_number: Text
    course_code: RequiredText
    course_title: RequiredText
    course_type: Text
    course_system: Text
    faculty: Text
    slot: Text
    course_mode: Text
    assessments: list[AssessmentMark] = Field(max_length=50)
    updated_at: datetime

    @model_validator(mode="after")
    def validate_assessments(self):
        ids = [a.id for a in self.assessments]
        titles = [
            a.mark_title.strip().casefold()
            for a in self.assessments
        ]

        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate assessment IDs.")

        if len(titles) != len(set(titles)):
            raise ValueError("Duplicate assessment titles.")

        total = sum(
            a.weightage_percent
            for a in self.assessments
        )

        if total > 100.01:
            raise ValueError("Total weightage exceeds 100.")

        return self


class ExamEntry(RecordModel):
    id: Identifier
    semester: RequiredText

    exam_type: Literal[
        "CAT1", "CAT2", "FAT",
        "MT", "Lab FAT", "Other",
    ]

    course_code: RequiredText
    course_title: RequiredText
    course_type: Text
    class_id: Text
    slot: Text

    exam_date: date | None
    exam_session: Text | None
    reporting_time: Clock | None
    start_time: Clock | None
    end_time: Clock | None

    venue: Text | None
    seat_location: Text | None
    seat_number: Text | None

    source: Literal["manual", "import"]
    updated_at: datetime

    @model_validator(mode="after")
    def validate_times(self):
        if (
            self.start_time
            and self.end_time
            and self.end_time <= self.start_time
        ):
            raise ValueError("Exam end must follow start.")

        if (
            self.reporting_time
            and self.start_time
            and self.reporting_time > self.start_time
        ):
            raise ValueError("Reporting time exceeds start time.")

        return self


def unique_keys(keys, message):
    if len(keys) != len(set(keys)):
        raise ValueError(message)


class RevisionUpdate(RecordModel):
    revision: int = Field(ge=0)


class GradeUpdate(RevisionUpdate):
    records: list[GradeRecord] = Field(max_length=500)

    @model_validator(mode="after")
    def validate_records(self):
        unique_keys(
            [r.id for r in self.records],
            "Duplicate grade IDs.",
        )

        unique_keys(
            [
                (
                    r.semester.casefold(),
                    r.course_code.casefold(),
                )
                for r in self.records
            ],
            "Duplicate course grade in semester.",
        )

        return self


class MarksUpdate(RevisionUpdate):
    records: list[CourseMarks] = Field(max_length=500)

    @model_validator(mode="after")
    def validate_records(self):
        unique_keys(
            [r.id for r in self.records],
            "Duplicate marks record IDs.",
        )

        keys = []

        for r in self.records:
            semester = r.semester.strip().casefold()

            if r.class_number.strip():
                key = (
                    semester,
                    "class",
                    r.class_number.strip().casefold(),
                )
            else:
                key = (
                    semester,
                    "course",
                    r.course_code.strip().casefold(),
                    r.course_type.strip().casefold(),
                )

            keys.append(key)

        unique_keys(keys, "Duplicate course marks.")

        return self


class ExamUpdate(RevisionUpdate):
    records: list[ExamEntry] = Field(max_length=1000)

    @model_validator(mode="after")
    def validate_records(self):
        unique_keys(
            [r.id for r in self.records],
            "Duplicate exam IDs.",
        )

        unique_keys(
            [
                (
                    r.semester.strip().casefold(),
                    r.exam_type,
                    r.class_id.strip().casefold(),
                    r.course_code.strip().casefold(),
                )
                for r in self.records
                if r.class_id.strip()
            ],
            "Duplicate examination entry.",
        )

        return self
