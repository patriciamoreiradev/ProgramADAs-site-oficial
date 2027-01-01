from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import (
    AdminUser,
    Affiliation,
    CmsSection,
    Event,
    EventParticipant,
    Member,
    Post,
)
from app.schemas import (
    AffiliationClose,
    AffiliationCreate,
    AffiliationOut,
    AffiliationUpdate,
    CmsSectionOut,
    CmsSectionUpdate,
    EventCreate,
    EventOut,
    EventParticipantCreate,
    EventParticipantOut,
    EventUpdate,
    MemberAdminOut,
    MemberCreate,
    MemberUpdate,
    PostCreate,
    PostOut,
    PostUpdate,
)
from app.security import get_current_admin
from app.services import (
    build_csv_bytes,
    compute_merged_days,
    format_duration_pt,
    serialize_affiliation,
    serialize_member_admin,
    slugify,
)

router = APIRouter(
    prefix="/admin",
    tags=["Admin (Protegido JWT)"],
    dependencies=[Depends(get_current_admin)],
)


def _unique_slug(db: Session, model: type[Event] | type[Post], base_text: str, exclude_id: int | None = None) -> str:
    candidate = slugify(base_text)
    suffix = 1
    while True:
        slug = candidate if suffix == 1 else f"{candidate}-{suffix}"
        stmt = select(model).where(model.slug == slug)
        if exclude_id is not None:
            stmt = stmt.where(model.id != exclude_id)
        if db.scalar(stmt) is None:
            return slug
        suffix += 1


# ==============================================================================
# Membros (Alunas, Egressas, Docentes)
# ==============================================================================
@router.get("/members", response_model=list[MemberAdminOut])
def admin_list_members(db: Session = Depends(get_db)) -> list[MemberAdminOut]:
    members = list(
        db.scalars(
            select(Member)
            .options(selectinload(Member.affiliations))
            .order_by(Member.member_type.asc(), Member.full_name.asc())
        )
    )
    return [serialize_member_admin(m) for m in members]


@router.post("/members", response_model=MemberAdminOut, status_code=status.HTTP_201_CREATED)
def admin_create_member(payload: MemberCreate, db: Session = Depends(get_db)) -> MemberAdminOut:
    data = payload.model_dump()
    if data.get("email"):
        data["email"] = data["email"].strip().lower()
        if db.scalar(select(Member).where(Member.email == data["email"])):
            raise HTTPException(status_code=400, detail="Já existe integrante com este e-mail.")
    else:
        data["email"] = None

    member = Member(**data)
    db.add(member)
    db.commit()
    db.refresh(member)
    return serialize_member_admin(member)


@router.put("/members/{member_id}", response_model=MemberAdminOut)
def admin_update_member(member_id: int, payload: MemberUpdate, db: Session = Depends(get_db)) -> MemberAdminOut:
    member = db.scalar(
        select(Member).options(selectinload(Member.affiliations)).where(Member.id == member_id)
    )
    if not member:
        raise HTTPException(status_code=404, detail="Integrante não encontrada.")

    updates = payload.model_dump(exclude_unset=True)
    if "email" in updates:
        if updates["email"]:
            clean_email = updates["email"].strip().lower()
            existing = db.scalar(select(Member).where(Member.email == clean_email, Member.id != member_id))
            if existing:
                raise HTTPException(status_code=400, detail="Já existe integrante com este e-mail.")
            updates["email"] = clean_email
        else:
            updates["email"] = None

    for key, value in updates.items():
        setattr(member, key, value)
    db.commit()
    db.refresh(member)
    return serialize_member_admin(member)


@router.delete("/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_member(member_id: int, db: Session = Depends(get_db)) -> None:
    member = db.get(Member, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Integrante não encontrada.")
    db.delete(member)
    db.commit()


# ==============================================================================
# Vínculos (Voluntária e/ou Bolsista, múltiplos no mesmo semestre, retroativos)
# ==============================================================================
@router.get("/affiliations", response_model=list[AffiliationOut])
def admin_list_affiliations(
    member_id: int | None = Query(default=None),
    semester: str | None = Query(default=None),
    active_only: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> list[AffiliationOut]:
    stmt = select(Affiliation).options(selectinload(Affiliation.member))
    if member_id is not None:
        stmt = stmt.where(Affiliation.member_id == member_id)
    if semester:
        stmt = stmt.where(Affiliation.semester == semester)
    if active_only:
        stmt = stmt.where(Affiliation.end_date.is_(None))
    stmt = stmt.order_by(Affiliation.start_date.desc(), Affiliation.id.desc())
    return [serialize_affiliation(a) for a in db.scalars(stmt)]


@router.post("/affiliations", response_model=AffiliationOut, status_code=status.HTTP_201_CREATED)
def admin_create_affiliation(payload: AffiliationCreate, db: Session = Depends(get_db)) -> AffiliationOut:
    member = db.get(Member, payload.member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Integrante não encontrada.")

    aff = Affiliation(**payload.model_dump())
    db.add(aff)
    db.commit()
    db.refresh(aff)
    aff.member = member
    return serialize_affiliation(aff)


@router.put("/affiliations/{affiliation_id}", response_model=AffiliationOut)
def admin_update_affiliation(
    affiliation_id: int,
    payload: AffiliationUpdate,
    db: Session = Depends(get_db),
) -> AffiliationOut:
    aff = db.scalar(
        select(Affiliation).options(selectinload(Affiliation.member)).where(Affiliation.id == affiliation_id)
    )
    if not aff:
        raise HTTPException(status_code=404, detail="Vínculo não encontrado.")

    updates = payload.model_dump(exclude_unset=True)
    new_start = updates.get("start_date", aff.start_date)
    new_end = updates.get("end_date", aff.end_date)
    if new_end is not None and new_end < new_start:
        raise HTTPException(status_code=400, detail="A data de saída não pode ser anterior à data de início.")

    for key, value in updates.items():
        setattr(aff, key, value)
    db.commit()
    db.refresh(aff)
    return serialize_affiliation(aff)


@router.patch("/affiliations/{affiliation_id}/close", response_model=AffiliationOut)
def admin_close_affiliation(
    affiliation_id: int,
    payload: AffiliationClose,
    db: Session = Depends(get_db),
) -> AffiliationOut:
    aff = db.scalar(
        select(Affiliation).options(selectinload(Affiliation.member)).where(Affiliation.id == affiliation_id)
    )
    if not aff:
        raise HTTPException(status_code=404, detail="Vínculo não encontrado.")
    if payload.end_date < aff.start_date:
        raise HTTPException(status_code=400, detail="A data de saída não pode ser anterior à data de início.")

    aff.end_date = payload.end_date
    db.commit()
    db.refresh(aff)
    return serialize_affiliation(aff)


@router.delete("/affiliations/{affiliation_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_affiliation(affiliation_id: int, db: Session = Depends(get_db)) -> None:
    aff = db.get(Affiliation, affiliation_id)
    if not aff:
        raise HTTPException(status_code=404, detail="Vínculo não encontrado.")
    db.delete(aff)
    db.commit()


# ==============================================================================
# Eventos e Participantes
# ==============================================================================
def _serialize_event(ev: Event) -> EventOut:
    return EventOut(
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


@router.get("/events", response_model=list[EventOut])
def admin_list_events(db: Session = Depends(get_db)) -> list[EventOut]:
    events = list(
        db.scalars(
            select(Event)
            .options(selectinload(Event.participants))
            .order_by(Event.event_date.desc().nulls_last(), Event.id.desc())
        )
    )
    return [_serialize_event(ev) for ev in events]


@router.post("/events", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def admin_create_event(payload: EventCreate, db: Session = Depends(get_db)) -> EventOut:
    data = payload.model_dump()
    data["slug"] = _unique_slug(db, Event, data.get("slug") or data["title"])
    ev = Event(**data)
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return _serialize_event(ev)


@router.put("/events/{event_id}", response_model=EventOut)
def admin_update_event(event_id: int, payload: EventUpdate, db: Session = Depends(get_db)) -> EventOut:
    ev = db.scalar(select(Event).options(selectinload(Event.participants)).where(Event.id == event_id))
    if not ev:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")

    updates = payload.model_dump(exclude_unset=True)
    if "slug" in updates and updates["slug"]:
        updates["slug"] = _unique_slug(db, Event, updates["slug"], exclude_id=event_id)
    for key, value in updates.items():
        setattr(ev, key, value)
    db.commit()
    db.refresh(ev)
    return _serialize_event(ev)


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_event(event_id: int, db: Session = Depends(get_db)) -> None:
    ev = db.get(Event, event_id)
    if not ev:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    db.delete(ev)
    db.commit()


@router.get("/events/{event_id}/participants", response_model=list[EventParticipantOut])
def admin_list_event_participants(event_id: int, db: Session = Depends(get_db)) -> list[EventParticipantOut]:
    ev = db.get(Event, event_id)
    if not ev:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    rows = list(
        db.scalars(
            select(EventParticipant)
            .options(selectinload(EventParticipant.member))
            .where(EventParticipant.event_id == event_id)
            .order_by(EventParticipant.registered_at.desc())
        )
    )
    return [
        EventParticipantOut(
            id=r.id,
            event_id=r.event_id,
            member_id=r.member_id,
            member_name=r.member.full_name,
            member_type=r.member.member_type,
            attendance_role=r.attendance_role,
            notes=r.notes,
            registered_at=r.registered_at,
        )
        for r in rows
    ]


@router.post(
    "/events/{event_id}/participants",
    response_model=EventParticipantOut,
    status_code=status.HTTP_201_CREATED,
)
def admin_add_event_participant(
    event_id: int,
    payload: EventParticipantCreate,
    db: Session = Depends(get_db),
) -> EventParticipantOut:
    ev = db.get(Event, event_id)
    if not ev:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    member = db.get(Member, payload.member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Integrante não encontrada.")

    existing = db.scalar(
        select(EventParticipant).where(
            EventParticipant.event_id == event_id,
            EventParticipant.member_id == payload.member_id,
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Integrante já registrada neste evento.")

    row = EventParticipant(
        event_id=event_id,
        member_id=payload.member_id,
        attendance_role=payload.attendance_role,
        notes=payload.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return EventParticipantOut(
        id=row.id,
        event_id=row.event_id,
        member_id=row.member_id,
        member_name=member.full_name,
        member_type=member.member_type,
        attendance_role=row.attendance_role,
        notes=row.notes,
        registered_at=row.registered_at,
    )


@router.delete("/events/{event_id}/participants/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_remove_event_participant(event_id: int, member_id: int, db: Session = Depends(get_db)) -> None:
    row = db.scalar(
        select(EventParticipant).where(
            EventParticipant.event_id == event_id,
            EventParticipant.member_id == member_id,
        )
    )
    if not row:
        raise HTTPException(status_code=404, detail="Participação não encontrada.")
    db.delete(row)
    db.commit()


# ==============================================================================
# CMS (Seções da Home) e Posts/Artigos
# ==============================================================================
@router.get("/cms", response_model=list[CmsSectionOut])
def admin_list_cms(db: Session = Depends(get_db)) -> list[CmsSection]:
    return list(db.scalars(select(CmsSection).order_by(CmsSection.id)))


@router.put("/cms/{section_key}", response_model=CmsSectionOut)
def admin_update_cms(
    section_key: str,
    payload: CmsSectionUpdate,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin),
) -> CmsSection:
    section = db.scalar(select(CmsSection).where(CmsSection.section_key == section_key))
    if not section:
        raise HTTPException(status_code=404, detail="Seção CMS não encontrada.")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(section, key, value)
    section.updated_by = current_admin.id
    db.commit()
    db.refresh(section)
    return section


@router.get("/posts", response_model=list[PostOut])
def admin_list_posts(db: Session = Depends(get_db)) -> list[Post]:
    return list(db.scalars(select(Post).order_by(Post.updated_at.desc(), Post.id.desc())))


@router.post("/posts", response_model=PostOut, status_code=status.HTTP_201_CREATED)
def admin_create_post(payload: PostCreate, db: Session = Depends(get_db)) -> Post:
    data = payload.model_dump()
    data["slug"] = _unique_slug(db, Post, data.get("slug") or data["title"])
    post = Post(**data)
    db.add(post)
    db.commit()
    db.refresh(post)
    return post


@router.put("/posts/{post_id}", response_model=PostOut)
def admin_update_post(post_id: int, payload: PostUpdate, db: Session = Depends(get_db)) -> Post:
    post = db.get(Post, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Publicação não encontrada.")

    updates = payload.model_dump(exclude_unset=True)
    if "slug" in updates and updates["slug"]:
        updates["slug"] = _unique_slug(db, Post, updates["slug"], exclude_id=post_id)
    for key, value in updates.items():
        setattr(post, key, value)
    db.commit()
    db.refresh(post)
    return post


@router.delete("/posts/{post_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_post(post_id: int, db: Session = Depends(get_db)) -> None:
    post = db.get(Post, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Publicação não encontrada.")
    db.delete(post)
    db.commit()


# ==============================================================================
# Exportações CSV
# ==============================================================================
@router.get("/export/affiliations.csv")
def export_affiliations_csv(db: Session = Depends(get_db)) -> Response:
    members = list(
        db.scalars(
            select(Member)
            .options(selectinload(Member.affiliations))
            .order_by(Member.full_name.asc())
        )
    )
    headers = [
        "ID Integrante",
        "Nome Completo",
        "E-mail",
        "Curso",
        "Categoria",
        "Tempo Total (dias únicos)",
        "Tempo Total (formatado)",
        "ID Vínculo",
        "Tipo de Vínculo",
        "Semestre",
        "Data de Início",
        "Data de Saída",
        "Status do Vínculo",
        "Fonte da Bolsa",
        "Observações",
    ]
    rows: list[list[object]] = []
    for member in members:
        total_days, _ = compute_merged_days(member.affiliations)
        duration_label = format_duration_pt(total_days)
        if not member.affiliations:
            rows.append([
                member.id, member.full_name, member.email or "", member.course or "",
                member.member_type, 0, duration_label, "", "", "", "", "", "", "", "",
            ])
        else:
            for aff in member.affiliations:
                rows.append([
                    member.id,
                    member.full_name,
                    member.email or "",
                    member.course or "",
                    member.member_type,
                    total_days,
                    duration_label,
                    aff.id,
                    aff.role_type,
                    aff.semester,
                    aff.start_date.isoformat(),
                    aff.end_date.isoformat() if aff.end_date else "",
                    "Ativo" if aff.end_date is None else "Encerrado",
                    aff.scholarship_source or "",
                    aff.notes or "",
                ])

    content = build_csv_bytes(headers, rows)
    filename = f"programadas-vinculos-{date.today().isoformat()}.csv"
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/export/event-participants.csv")
def export_event_participants_csv(
    event_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    stmt = (
        select(EventParticipant)
        .options(selectinload(EventParticipant.event), selectinload(EventParticipant.member))
        .order_by(EventParticipant.event_id.asc(), EventParticipant.registered_at.asc())
    )
    if event_id is not None:
        stmt = stmt.where(EventParticipant.event_id == event_id)
    records = list(db.scalars(stmt))

    headers = [
        "ID Evento",
        "Evento",
        "Categoria",
        "Data do Evento",
        "Local",
        "Status do Evento",
        "ID Integrante",
        "Nome Completo",
        "E-mail",
        "Tipo de Integrante",
        "Papel no Evento",
        "Observações",
        "Data de Registro",
    ]
    rows = [
        [
            r.event.id,
            r.event.title,
            r.event.category,
            r.event.event_date.isoformat() if r.event.event_date else "",
            r.event.location or "",
            r.event.status,
            r.member.id,
            r.member.full_name,
            r.member.email or "",
            r.member.member_type,
            r.attendance_role,
            r.notes or "",
            r.registered_at.isoformat(),
        ]
        for r in records
    ]

    content = build_csv_bytes(headers, rows)
    filename = f"programadas-participantes-eventos-{date.today().isoformat()}.csv"
    return Response(
        content=content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
