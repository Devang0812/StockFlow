
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine, text
from sqlalchemy.orm import sessionmaker

# Load the .env file next to this module, regardless of the terminal's folder.
load_dotenv(Path(__file__).with_name(".env"))

required_settings = ("DB_USER", "DB_PASSWORD", "DB_HOST", "DB_PORT", "DB_NAME")
missing_settings = [key for key in required_settings if not os.getenv(key)]
if missing_settings:
    raise RuntimeError(
        "Missing database settings in .env: " + ", ".join(missing_settings)
    )

# URL.create safely handles special characters (such as @) in the password.
DATABASE_URL = URL.create(
    drivername="mysql+pymysql",
    username=os.environ["DB_USER"],
    password=os.environ["DB_PASSWORD"],
    host=os.environ["DB_HOST"],
    port=int(os.environ["DB_PORT"]),
    database=os.environ["DB_NAME"],
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


def test_connection():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        print("MySQL connection successful:", result.scalar())


if __name__ == "__main__":
    test_connection()
