import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import AdminUser
from app.security import hash_password

logger = logging.getLogger(__name__)


def seed_initial_admins(db: Session) -> None:
    """Cria as contas iniciais das professoras docentes a partir das variáveis de ambiente."""
    settings = get_settings()
    candidates = [
        (settings.ADMIN_1_NAME, settings.ADMIN_1_EMAIL, settings.ADMIN_1_PASSWORD, "coordenadora"),
        (settings.ADMIN_2_NAME, settings.ADMIN_2_EMAIL, settings.ADMIN_2_PASSWORD, "docente"),
    ]

    for name, email, password, role in candidates:
        clean_email = (email or "").strip().lower()
        clean_password = password or ""
        if not clean_email or not clean_password:
            continue

        existing = db.scalar(select(AdminUser).where(AdminUser.email == clean_email))
        if existing:
            continue

        clean_name = (name or "").strip() or "Docente ProgramADAs"
        db.add(
            AdminUser(
                name=clean_name,
                email=clean_email,
                password_hash=hash_password(clean_password),
                role=role,
                is_active=True,
            )
        )
        logger.info("Conta admin inicial criada para %s (%s)", clean_email, role)

    db.commit()
