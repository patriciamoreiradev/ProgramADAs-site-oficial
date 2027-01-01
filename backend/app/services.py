import csv
import io
import re
import unicodedata
from datetime import date, timedelta

from app.models import Affiliation, Member
from app.schemas import AffiliationOut, MemberAdminOut, MemberPublicOut


def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", normalized.lower()).strip("-")
    return cleaned or "item"


def compute_merged_days(affiliations: list[Affiliation], today: date | None = None) -> tuple[int, int]:
    """Calcula dias totais sem dupla contagem de períodos sobrepostos + soma bruta."""
    ref = today or date.today()
    if not affiliations:
        return 0, 0

    intervals: list[tuple[date, date]] = []
    raw_days = 0
    for aff in affiliations:
        start = aff.start_date
        end = aff.end_date if aff.end_date is not None else ref
        if end < start:
            continue
        intervals.append((start, end))
        raw_days += (end - start).days + 1

    if not intervals:
        return 0, 0

    intervals.sort(key=lambda pair: pair[0])
    merged: list[tuple[date, date]] = [intervals[0]]
    for cur_start, cur_end in intervals[1:]:
        prev_start, prev_end = merged[-1]
        if cur_start <= prev_end + timedelta(days=1):
            merged[-1] = (prev_start, max(prev_end, cur_end))
        else:
            merged.append((cur_start, cur_end))

    total_days = sum((end - start).days + 1 for start, end in merged)
    return total_days, raw_days


def format_duration_pt(total_days: int) -> str:
    if total_days <= 0:
        return "Sem vínculo registrado"
    years = total_days // 365
    rem = total_days % 365
    months = rem // 30
    days = rem % 30
    parts: list[str] = []
    if years:
        parts.append(f"{years} ano" if years == 1 else f"{years} anos")
    if months:
        parts.append(f"{months} mês" if months == 1 else f"{months} meses")
    if days and not years:
        parts.append(f"{days} dia" if days == 1 else f"{days} dias")
    return ", ".join(parts) if parts else f"{total_days} dias"


def serialize_affiliation(aff: Affiliation) -> AffiliationOut:
    end = aff.end_date if aff.end_date is not None else date.today()
    duration = max((end - aff.start_date).days + 1, 0)
    return AffiliationOut(
        id=aff.id,
        member_id=aff.member_id,
        member_name=aff.member.full_name if aff.member else None,
        role_type=aff.role_type,
        semester=aff.semester,
        start_date=aff.start_date,
        end_date=aff.end_date,
        scholarship_source=aff.scholarship_source,
        notes=aff.notes,
        duration_days=duration,
        is_active=aff.end_date is None,
    )


def serialize_member_public(member: Member) -> MemberPublicOut:
    total_days, _ = compute_merged_days(member.affiliations)
    is_active = any(aff.end_date is None for aff in member.affiliations)
    role_types = sorted({aff.role_type for aff in member.affiliations})
    first_start = min((aff.start_date for aff in member.affiliations), default=None)
    return MemberPublicOut(
        id=member.id,
        full_name=member.full_name,
        course=member.course,
        member_type=member.member_type,
        bio=member.bio,
        photo_url=member.photo_url,
        linkedin_url=member.linkedin_url,
        github_url=member.github_url,
        total_days=total_days,
        total_duration_label=format_duration_pt(total_days),
        is_currently_active=is_active,
        role_types=role_types,
        first_start_date=first_start,
    )


def serialize_member_admin(member: Member) -> MemberAdminOut:
    total_days, raw_days = compute_merged_days(member.affiliations)
    is_active = any(aff.end_date is None for aff in member.affiliations)
    role_types = sorted({aff.role_type for aff in member.affiliations})
    first_start = min((aff.start_date for aff in member.affiliations), default=None)
    return MemberAdminOut(
        id=member.id,
        full_name=member.full_name,
        email=member.email,
        course=member.course,
        member_type=member.member_type,
        bio=member.bio,
        photo_url=member.photo_url,
        linkedin_url=member.linkedin_url,
        github_url=member.github_url,
        is_public=member.is_public,
        total_days=total_days,
        raw_affiliation_days=raw_days,
        total_duration_label=format_duration_pt(total_days),
        is_currently_active=is_active,
        role_types=role_types,
        first_start_date=first_start,
        affiliations=[serialize_affiliation(aff) for aff in member.affiliations],
    )


def build_csv_bytes(headers: list[str], rows: list[list[object]]) -> bytes:
    """Gera CSV UTF-8 com BOM para abertura correta no Excel."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=";", quoting=csv.QUOTE_MINIMAL)
    writer.writerow(headers)
    writer.writerows(rows)
    return ("\ufeff" + buffer.getvalue()).encode("utf-8")
