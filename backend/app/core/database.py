from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Engine configuration depending on DB driver
engine_kwargs = {}
if settings.DATABASE_URL.startswith("sqlite"):
    # Needed for SQLite async configuration
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # standard optimization for PostgreSQL
    engine_kwargs["pool_pre_ping"] = True

engine = create_async_engine(settings.DATABASE_URL, **engine_kwargs)

# Session factory for DB transactions
async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

Base = declarative_base()

# Dependency injection generator for FastAPI endpoints
async def get_db():
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
