from pydantic import BaseModel, ConfigDict
from typing import Optional, List


# 1. Схема для авторизации/регистрации
class AuthRequest(BaseModel):
    phone_number: str
    password: Optional[str] = None
    name: Optional[str] = None
    lastname: Optional[str] = None


# 2. Схема для верификации (если используется SMS/Код)
class VerifyRequest(BaseModel):
    phone_number: str
    code: str


# 3. Схема для обновления профиля (Dashboard.jsx -> handleSaveProfile)
class UserUpdate(BaseModel):
    name: Optional[str] = None
    lastname: Optional[str] = None
    patronymic: Optional[str] = None
    city: Optional[str] = None
    specialty: Optional[str] = None
    nationality: Optional[str] = None
    phone: Optional[str] = None


# 4. ГЛАВНАЯ СХЕМА: То, что бэкенд отдает фронтенду (Dashboard и ManagerDashboard)
class UserResponse(BaseModel):
    id: int
    phone: str
    name: str
    lastname: str = ""
    patronymic: str = ""
    city: str = ""
    specialty: str = ""
    nationality: str = ""
    role: str = "Кандидат"
    status: str = "new"
    step: int = 1

    # Поля для медкомиссии и дат (из ManagerDashboard)
    arrival_date: Optional[str] = None
    available_dates: List[str] = []

    # Список ID типов документов, которые уже загружены (для галочек в Dashboard.jsx)
    uploadedDocs: List[int] = []

    # Настройка для работы с SQLAlchemy моделями (Pydantic v2)
    model_config = ConfigDict(from_attributes=True)


# 5. Схема для обновления статуса менеджером (ManagerDashboard -> handleUpdateStatus)
class StatusUpdate(BaseModel):
    status: str
    step: int


# 6. Схема для установки дат заезда (ManagerDashboard -> handleSetDates)
class AvailableDatesRequest(BaseModel):
    available_dates: List[str]
