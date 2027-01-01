from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Affiliation, CmsSection, Event, EventParticipant, Member, Post
from app.schemas import CmsSectionOut, EventOut, MemberPublicOut, PostOut, StatsOut
from app.services import serialize_member_public

router = APIRouter(tags=["Público"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(select(1))
    return {"status": "ok", "service": "programadas-api"}


@router.get("/stats", response_model=StatsOut)
def get_public_stats(db: Session = Depends(get_db)) -> StatsOut:
    total_members = db.scalar(select(func.count(Member.id))) or 0
    total_egressas = db.scalar(select(func.count(Member.id)).where(Member.member_type == "egressa")) or 0
    total_docentes = db.scalar(select(func.count(Member.id)).where(Member.member_type == "docente")) or 0
    active_affiliations = db.scalar(select(func.count(Affiliation.id)).where(Affiliation.end_date.is_(None))) or 0
    active_members = db.scalar(
        select(func.count(func.distinct(Affiliation.member_id))).where(Affiliation.end_date.is_(None))
    ) or 0
    total_events = db.scalar(select(func.count(Event.id)).where(Event.is_published.is_(True))) or 0
    realized_events = db.scalar(
        select(func.count(Event.id)).where(Event.is_published.is_(True), Event.status == "realizado")
    ) or 0
    total_posts = db.scalar(select(func.count(Post.id)).where(Post.is_published.is_(True))) or 0
    total_articles = db.scalar(
        select(func.count(Post.id)).where(Post.is_published.is_(True), Post.kind == "artigo")
    ) or 0
    total_participations = db.scalar(select(func.count(EventParticipant.id))) or 0

    return StatsOut(
        total_members=total_members,
        active_members=active_members,
        total_egressas=total_egressas,
        total_docentes=total_docentes,
        active_affiliations=active_affiliations,
        total_events=total_events,
        realized_events=realized_events,
        total_posts=total_posts,
        total_articles=total_articles,
        total_participations=total_participations,
        founded_year=2018,
    )


@router.get("/cms", response_model=list[CmsSectionOut])
def list_cms_sections(db: Session = Depends(get_db)) -> list[CmsSection]:
    return list(db.scalars(select(CmsSection).where(CmsSection.is_visible.is_(True)).order_by(CmsSection.id)))


@router.get("/cms/{section_key}", response_model=CmsSectionOut)
def get_cms_section(section_key: str, db: Session = Depends(get_db)) -> CmsSection:
    section = db.scalar(select(CmsSection).where(CmsSection.section_key == section_key, CmsSection.is_visible.is_(True)))
    if not section:
        raise HTTPException(status_code=404, detail="Seção não encontrada.")
    return section


@router.get("/posts", response_model=list[PostOut])
def list_posts(
    kind: str | None = Query(default=None),
    featured: bool | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Post]:
    stmt = select(Post).where(Post.is_published.is_(True))
    if kind:
        stmt = stmt.where(Post.kind == kind)
    if featured is not None:
        stmt = stmt.where(Post.is_featured.is_(featured))
    stmt = stmt.order_by(Post.is_featured.desc(), Post.published_at.desc().nulls_last(), Post.id.asc())
    return list(db.scalars(stmt))


@router.get("/posts/{slug}", response_model=PostOut)
def get_post(slug: str, db: Session = Depends(get_db)) -> Post:
    post = db.scalar(select(Post).where(Post.slug == slug, Post.is_published.is_(True)))
    if not post:
        raise HTTPException(status_code=404, detail="Publicação não encontrada.")
    return post


@router.get("/events", response_model=list[EventOut])
def list_events(
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[EventOut]:
    stmt = (
        select(Event)
        .options(selectinload(Event.participants))
        .where(Event.is_published.is_(True))
    )
    if status:
        stmt = stmt.where(Event.status == status)
    if category:
        stmt = stmt.where(Event.category == category)
    stmt = stmt.order_by(Event.event_date.desc().nulls_last(), Event.id.asc())
    events = list(db.scalars(stmt))
    return [
        EventOut(
            id=ev.id,
            title=ev.title,
            slug=ev.slug,
            category=ev.category,
            summary=ev.summary,
            description=ev.description,
            event_date=ev.event_date,
            location=ev.location,
            image_url=ev.image_url,
            registration_url=ev.registration_url,
            status=ev.status,
            is_published=ev.is_published,
            participants_count=len(ev.participants),
            created_at=ev.created_at,
            updated_at=ev.updated_at,
        )
        for ev in events
    ]


@router.get("/members", response_model=list[MemberPublicOut])
def list_public_members(
    member_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[MemberPublicOut]:
    stmt = (
        select(Member)
        .options(selectinload(Member.affiliations))
        .where(Member.is_public.is_(True))
    )
    if member_type:
        stmt = stmt.where(Member.member_type == member_type)
    stmt = stmt.order_by(Member.member_type.asc(), Member.full_name.asc())
    members = list(db.scalars(stmt))
    return [serialize_member_public(m) for m in members]
