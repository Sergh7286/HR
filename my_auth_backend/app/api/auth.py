import os
import shutil
import zipfile
import io
import urllib.parse
import uuid
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Header, UploadFile, File
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session
from jose import jwt
from pydantic import BaseModel
from datetime import datetime
from app.db.session import get_db
from app.db.models import User, UserDocument
from app.schemas.user import AuthRequest, VerifyRequest, AvailableDatesRequest
from app.core.security import create_token, verify_password, get_password_hash
from app.core.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)
temp_storage = {}

class ProfileUpdate(BaseModel):
    lastname: str
    name: str
    patronymic: Optional[str] = ""
    city: Optional[str] = ""
    specialty: Optional[str] = ""
    nationality: Optional[str] = ""

class ArrivalDateUpdate(BaseModel):
    arrival_date: str

class StepUpdate(BaseModel):
    step: int
    status: str

def remove_file(path: str):
    if os.path.exists(path):
        os.remove(path)


@router.post("/send-code/")
async def send_code(data: AuthRequest):
    if data.password and len(data.password) < 6:
        raise HTTPException(400, "Пароль слишком короткий (минимум 6 символов)")

    code = "1234"
    temp_storage[data.phone_number] = {
        "code": code,
        "name": data.name,
        "lastname": data.lastname,
        "hashed_password": get_password_hash(data.password) if data.password else None
    }
    print(f"--- [SMS DEBUG] Код для {data.phone_number}: {code} ---")
    return {"message": "Код отправлен"}


@router.post("/verify-code/")
async def verify_code(data: VerifyRequest, db: Session = Depends(get_db)):
    cached = temp_storage.get(data.phone_number)
    if not cached or str(cached["code"]) != str(data.code):
        raise HTTPException(400, "Неверный код")
    if cached.get("name"):
        existing = db.query(User).filter(User.phone == data.phone_number).first()
        if not existing:
            new_user = User(
                phone=data.phone_number,
                lastname=cached.get("lastname", ""),
                name=cached.get("name", ""),
                hashed_password=cached.get("hashed_password"),
                role="candidate",
                step=1,
                status="new"
            )
            db.add(new_user)
            db.commit()

    return {"access_token": create_token(data.phone_number), "token_type": "bearer"}

@router.post("/login/")
async def login(data: AuthRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == data.phone_number).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(400, "Неверный телефон или пароль")
    return {
        "access_token": create_token(user.phone),
        "token_type": "bearer",
        "user": {"name": user.name, "lastname": user.lastname, "phone": user.phone, "role": user.role}
    }


@router.post("/forgot-password/request-code")
async def request_reset_code(data: AuthRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == data.phone_number).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    code = "1234"
    temp_storage[data.phone_number] = {"code": code}
    return {"message": "Код отправлен"}

@router.post("/forgot-password/verify-code")
async def verify_reset_code(data: VerifyRequest):
    cached = temp_storage.get(data.phone_number)
    if not cached or str(cached["code"]) != str(data.code):
        raise HTTPException(400, "Неверный код")
    return {"message": "Код подтвержден"}

@router.post("/forgot-password/set-new-password")
async def set_new_password(data: AuthRequest, db: Session = Depends(get_db)):
    if not data.password or len(data.password) < 6:
        raise HTTPException(400, "Новый пароль слишком короткий")
    user = db.query(User).filter(User.phone == data.phone_number).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    user.hashed_password = get_password_hash(data.password)
    db.commit()
    return {"message": "Пароль успешно изменен"}

@router.get("/me")
async def get_me(authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization:
        raise HTTPException(status_code=401, detail="Заголовок отсутствует")
    try:
        token = authorization.replace("Bearer ", "").replace("bearer ", "").strip()
        token = token.replace('"', '')
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        phone = payload.get("sub")
        user = db.query(User).filter(User.phone == phone).first()

        if not user:
            raise HTTPException(status_code=404, detail="Пользователь не найден")
        user_docs = db.query(UserDocument).filter(UserDocument.user_id == user.id).all()
        uploaded_ids = list(set([str(doc.doc_type) for doc in user_docs]))
        doc_statuses = {str(doc.doc_type): doc.status for doc in user_docs}
        return {
            "id": user.id,
            "lastname": user.lastname or "",
            "name": user.name or "",
            "patronymic": user.patronymic or "",
            "phone": user.phone,
            "role": user.role,
            "status": user.status,
            "step": user.step,
            "city": getattr(user, 'city', ""),
            "specialty": getattr(user, 'specialty', ""),
            "nationality": getattr(user, 'nationality', ""),
            "uploadedDocs": uploaded_ids,
            "docStatuses": doc_statuses,
            "medicalForm": bool(user.medical_form_path),
            "available_dates": user.available_dates.split(",") if user.available_dates else []
        }
    except Exception as e:
        print(f"--- [DEBUG] Auth error in get_me: {str(e)} ---")
        raise HTTPException(status_code=401, detail="Ошибка авторизации")

@router.patch("/update-profile")
async def update_profile(
        data: ProfileUpdate,
        authorization: str = Header(None),
        db: Session = Depends(get_db)
):
    if not authorization:
        raise HTTPException(401, "Токен не предоставлен")
    token = authorization.replace("Bearer ", "").replace("bearer ", "").strip()
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    phone = payload.get("sub")
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    user.lastname = data.lastname
    user.name = data.name
    user.patronymic = data.patronymic
    user.city = data.city
    user.specialty = data.specialty
    user.nationality = data.nationality

    if all([user.lastname, user.name, user.city, user.specialty]) and user.step == 1:
        user.step = 2
    db.commit()
    return {"message": "Данные сохранены", "step": user.step}

@router.post("/upload-doc")
async def upload_document(
        doc_type: str,
        files: List[UploadFile] = File(...),
        authorization: str = Header(None),
        db: Session = Depends(get_db)
):
    if not authorization: raise HTTPException(401)
    token = authorization.replace("Bearer ", "").replace("bearer ", "").strip()
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    user = db.query(User).filter(User.phone == payload.get("sub")).first()
    if not user: raise HTTPException(404)
    multi_file_docs = ["3", "6"]
    if doc_type not in multi_file_docs:
        existing_docs = db.query(UserDocument).filter(
            UserDocument.user_id == user.id,
            UserDocument.doc_type == doc_type
        ).all()
        for d in existing_docs:
            if d.file_path and os.path.exists(d.file_path):
                remove_file(d.file_path)
            db.delete(d)
        db.commit()
    saved_count = 0
    for file in files:
        file_ext = os.path.splitext(file.filename)[1]
        unique_name = f"{user.id}_{doc_type}_{uuid.uuid4().hex}{file_ext}"
        file_path = os.path.join(UPLOAD_DIR, unique_name)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        new_doc = UserDocument(
            user_id=user.id,
            file_name=file.filename,
            file_path=file_path,
            doc_type=doc_type,
            status="pending"
        )
        db.add(new_doc)
        saved_count += 1
    db.commit()
    uploaded_types = db.query(UserDocument.doc_type).filter(
        UserDocument.user_id == user.id
    ).distinct().all()
    uploaded_set = {str(t[0]) for t in uploaded_types}
    if user.step == 2:
        required_ids = {"1", "2", "3", "4", "5","6", "7", "8"}
        if required_ids.issubset(uploaded_set):
            user.step = 3
            db.commit()
    return {
        "message": f"Загружено файлов: {saved_count}",
        "step": user.step,
        "uploadedDocs": list(uploaded_set)
    }

@router.get("/admin/users")
async def get_all_users(db: Session = Depends(get_db)):
    return db.query(User).all()

@router.post("/admin/upload-referral/{user_id}")
async def upload_referral(user_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    file_ext = os.path.splitext(file.filename)[1]
    unique_name = f"referral_{user_id}_{uuid.uuid4().hex}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    user.medical_form_path = file_path
    user.step = 5
    db.commit()
    return {"message": "Направление загружено, кандидат переведен на шаг 5"}


@router.get("/admin/download-packet/{user_id}")
async def download_packet(
        user_id: int,
        type: str,
        db: Session = Depends(get_db)
):
    type_list = type.split(',')
    docs = db.query(UserDocument).filter(
        UserDocument.user_id == user_id,
        UserDocument.doc_type.in_(type_list)
    ).all()
    if not docs:
        raise HTTPException(status_code=404, detail="Файлы не найдены")
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for doc in docs:
            if doc.file_path and os.path.exists(doc.file_path):
                zip_file.write(doc.file_path, arcname=os.path.basename(doc.file_path))

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer,
        media_type="application/x-zip-compressed",
        headers={"Content-Disposition": f"attachment; filename=packet_{user_id}.zip"}
    )
@router.get("/download-medical-referral")
async def download_medical_referral(authorization: str = Header(None), db: Session = Depends(get_db)):
    token = authorization.replace("Bearer ", "").replace("bearer ", "").strip()
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    user = db.query(User).filter(User.phone == payload.get("sub")).first()
    if not user or not user.medical_form_path:
        raise HTTPException(404, "Направление еще не загружено")
    if not os.path.exists(user.medical_form_path):
        raise HTTPException(404, "Файл не найден на сервере")
    return FileResponse(user.medical_form_path, filename="Referral.pdf")

@router.get("/admin/download-medical-result/{user_id}")
async def download_medical_result(user_id: int, db: Session = Depends(get_db)):
    doc = db.query(UserDocument).filter(
        UserDocument.user_id == user_id,
        UserDocument.doc_type == "10"
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Заключение еще не загружено кандидатом")
    if not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Файл физически не найден на сервере")
    return FileResponse(
        path=doc.file_path,
        filename=f"Medical_Result_User_{user_id}.pdf",
        media_type='application/pdf'
    )
@router.post("/admin/set-available-dates/{user_id}")
async def set_available_dates(user_id: int, data: AvailableDatesRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    user.available_dates = ",".join(data.available_dates)
    user.step = 6
    db.commit()
    return {"message": f"Добавлено дат: {len(data.available_dates)}"}
@router.patch("/admin/users/{user_id}/update-status")
async def update_status(user_id: int, data: StepUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "Пользователь не найден")
    user.step = data.step
    user.status = data.status
    db.commit()
    return {"message": "Статус и этап успешно обновлены", "step": user.step, "status": user.status}

@router.patch("/admin/users/{user_id}/reject-doc/{doc_type}")
async def reject_doc(user_id: int, doc_type: str, db: Session = Depends(get_db)):
    doc = db.query(UserDocument).filter(
        UserDocument.user_id == user_id,
        UserDocument.doc_type == doc_type
    ).order_by(UserDocument.id.desc()).first()
    if not doc:
        raise HTTPException(404, "Кандидат еще не загрузил этот документ")
    doc.status = "rejected"
    db.commit()
    return {"message": f"Документ {doc_type} отклонен. Кандидат увидит уведомление."}

@router.patch("/update-arrival-date")
async def update_arrival_date(
        data: ArrivalDateUpdate,
        authorization: str = Header(None),
        db: Session = Depends(get_db)
):
    if not authorization:
        raise HTTPException(401, "Заголовок отсутствует")
    try:
        token = authorization.replace("Bearer ", "").replace("bearer ", "").strip()
        token = token.replace('"', '')
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        phone = payload.get("sub")
        user = db.query(User).filter(User.phone == phone).first()
        if not user:
            raise HTTPException(404, "Пользователь не найден")
        user.arrival_date = data.arrival_date
        user.step = 7
        db.commit()
        return {"message": "Дата заезда успешно подтверждена", "step": 7}
    except Exception as e:
        print(f"Update Arrival Date Error: {e}")
        raise HTTPException(401, detail="Ошибка авторизации")