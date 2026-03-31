from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String, unique=True, index=True)
    lastname = Column(String, index=True)
    name = Column(String)
    hashed_password = Column(String)
    patronymic = Column(String, default="")
    city = Column(String, default="")
    specialty = Column(String, default="")
    nationality = Column(String, default="")
    role = Column(String, default="candidate")
    status = Column(String, default="new")
    step = Column(Integer, default=1)
    medical_form_path = Column(String, nullable=True)
    documents = relationship("UserDocument", back_populates="owner", cascade="all, delete-orphan")
    available_dates = Column(String, default="")
    arrival_date = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UserDocument(Base):
    __tablename__ = "user_documents"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    file_name = Column(String)
    file_path = Column(String)
    doc_type = Column(String)
    status = Column(String, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    owner = relationship("User", back_populates="documents")
