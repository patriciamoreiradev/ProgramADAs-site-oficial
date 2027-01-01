from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


MemberType = Literal["aluna", "egressa", "docente", "colaboradora"]
RoleType = Literal["voluntaria", "bolsista", "docente"]
EventCategory = Literal["oficina", "palestra", "desplugada", "help_hour", "evento"]
EventStatus = Literal["agendado", "realizado", "cancelado"]
AttendanceRole = Literal["participante", "organizadora", "ministrante", "palestrante"]
PostKind = Literal["post", "artigo", "destaque"]


# --- Auth ---
class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=180)
    password: str = Field(min_length=1, max_length=200)


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AdminUserOut


# --- Affiliations ---
class AffiliationBase(BaseModel):
    member_id: int
    role_type: RoleType
    semester: str = Field(min_length=4, max_length=20)
    start_date: date
    end_date: date | None = None
    scholarship_source: str | None = Field(default=None, max_length=150)
    notes: str | None = None

    @model_validator(mode="after")
    def validate_dates(self) -> "AffiliationBase":
        if self.end_date is not None and self.end_date < self.start_date:
            raise ValueError("A data de saída não pode ser anterior à data de início.")
        return self


class AffiliationCreate(AffiliationBase):
    pass


class AffiliationUpdate(BaseModel):
    role_type: RoleType | None = None
    semester: str | None = Field(default=None, min_length=4, max_length=20)
    start_date: date | None = None
    end_date: date | None = None
    scholarship_source: str | None = Field(default=None, max_length=150)
    notes: str | None = None


class AffiliationClose(BaseModel):
    end_date: date


class AffiliationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    member_id: int
    member_name: str | None = None
    role_type: str
    semester: str
    start_date: date
    end_date: date | None
    scholarship_source: str | None
    notes: str | None
    duration_days: int
    is_active: bool


# --- Members ---
class MemberBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=180)
    email: str | None = Field(default=None, max_length=180)
    course: str | None = Field(default="Sistemas de Informação", max_length=150)
    member_type: MemberType = "aluna"
    bio: str | None = None
    photo_url: str | None = Field(default=None, max_length=500)
    linkedin_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    is_public: bool = True


class MemberCreate(MemberBase):
    pass


class MemberUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=180)
    email: str | None = Field(default=None, max_length=180)
    course: str | None = Field(default=None, max_length=150)
    member_type: MemberType | None = None
    bio: str | None = None
    photo_url: str | None = Field(default=None, max_length=500)
    linkedin_url: str | None = Field(default=None, max_length=500)
    github_url: str | None = Field(default=None, max_length=500)
    is_public: bool | None = None


class MemberPublicOut(BaseModel):
    id: int
    full_name: str
    course: str | None
    member_type: str
    bio: str | None
    photo_url: str | None
    linkedin_url: str | None
    github_url: str | None
    total_days: int
    total_duration_label: str
    is_currently_active: bool
    role_types: list[str]
    first_start_date: date | None


class MemberAdminOut(MemberPublicOut):
    email: str | None
    is_public: bool
    raw_affiliation_days: int
    affiliations: list[AffiliationOut]


# --- Events ---
class EventBase(BaseModel):
    title: str = Field(min_length=2, max_length=220)
    slug: str | None = Field(default=None, max_length=240)
    category: EventCategory = "oficina"
    summary: str = Field(min_length=2)
    description: str | None = None
    event_date: date | None = None
    location: str | None = Field(default=None, max_length=220)
    image_url: str | None = Field(default=None, max_length=500)
    registration_url: str | None = Field(default=None, max_length=500)
    status: EventStatus = "agendado"
    is_published: bool = True


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=220)
    slug: str | None = Field(default=None, max_length=240)
    category: EventCategory | None = None
    summary: str | None = None
    description: str | None = None
    event_date: date | None = None
    location: str | None = Field(default=None, max_length=220)
    image_url: str | None = Field(default=None, max_length=500)
    registration_url: str | None = Field(default=None, max_length=500)
    status: EventStatus | None = None
    is_published: bool | None = None


class EventParticipantCreate(BaseModel):
    member_id: int
    attendance_role: AttendanceRole = "participante"
    notes: str | None = None


class EventParticipantOut(BaseModel):
    id: int
    event_id: int
    member_id: int
    member_name: str
    member_type: str
    attendance_role: str
    notes: str | None
    registered_at: datetime


class EventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    category: str
    summary: str
    description: str | None
    event_date: date | None
    location: str | None
    image_url: str | None
    registration_url: str | None
    status: str
    is_published: bool
    participants_count: int = 0
    created_at: datetime
    updated_at: datetime


# --- CMS ---
class CmsSectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    section_key: str
    title: str
    subtitle: str | None
    body: str
    cta_label: str | None
    cta_url: str | None
    image_url: str | None
    metadata_json: dict[str, Any]
    is_visible: bool
    updated_at: datetime


class CmsSectionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=240)
    subtitle: str | None = None
    body: str | None = None
    cta_label: str | None = Field(default=None, max_length=120)
    cta_url: str | None = Field(default=None, max_length=500)
    image_url: str | None = Field(default=None, max_length=500)
    metadata_json: dict[str, Any] | None = None
    is_visible: bool | None = None


# --- Posts / Articles ---
class PostBase(BaseModel):
    kind: PostKind = "post"
    title: str = Field(min_length=2, max_length=260)
    slug: str | None = Field(default=None, max_length=260)
    excerpt: str = Field(min_length=2)
    content: str = Field(min_length=2)
    author_label: str | None = Field(default=None, max_length=220)
    venue: str | None = Field(default=None, max_length=220)
    external_url: str | None = Field(default=None, max_length=500)
    cover_image_url: str | None = Field(default=None, max_length=500)
    published_at: date | None = None
    is_featured: bool = False
    is_published: bool = True


class PostCreate(PostBase):
    pass


class PostUpdate(BaseModel):
    kind: PostKind | None = None
    title: str | None = Field(default=None, min_length=2, max_length=260)
    slug: str | None = Field(default=None, max_length=260)
    excerpt: str | None = None
    content: str | None = None
    author_label: str | None = Field(default=None, max_length=220)
    venue: str | None = Field(default=None, max_length=220)
    external_url: str | None = Field(default=None, max_length=500)
    cover_image_url: str | None = Field(default=None, max_length=500)
    published_at: date | None = None
    is_featured: bool | None = None
    is_published: bool | None = None


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    title: str
    slug: str
    excerpt: str
    content: str
    author_label: str | None
    venue: str | None
    external_url: str | None
    cover_image_url: str | None
    published_at: date | None
    is_featured: bool
    is_published: bool
    created_at: datetime
    updated_at: datetime


# --- Public Real-time Stats ---
class StatsOut(BaseModel):
    total_members: int
    active_members: int
    total_egressas: int
    total_docentes: int
    active_affiliations: int
    total_events: int
    realized_events: int
    total_posts: int
    total_articles: int
    total_participations: int
    founded_year: int = 2018
