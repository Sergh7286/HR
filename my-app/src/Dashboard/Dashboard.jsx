import React, { useState, useEffect } from "react";
import axios from "axios";
import "./dashboard.css";
import {
  IoPersonOutline,
  IoDocumentTextOutline,
  IoCheckmarkCircle,
  IoStatsChartOutline,
  IoSaveOutline,
  IoCreateOutline,
  IoImageOutline,
  IoTrashOutline,
  IoCloudDownloadOutline,
  IoCloudUploadOutline,
  IoCalendarOutline,
} from "react-icons/io5";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const BASE_URL = "http://127.0.0.1:8001";
const steps = ["Заполнение профиля", "Загрузка документов", "Проверка документов", "Проверка СБ", "Медкомиссия", "Дата заезда", "Готов к выезду"];

export default function AppHeaderDashboard({ user }) {
  const [activeSection, setActiveSection] = useState("status");
  const [isEditing, setIsEditing] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [arrivalDate, setArrivalDate] = useState("");
  const [currentStep, setCurrentStep] = useState(user?.step || 1);
  const [docStatuses, setDocStatuses] = useState(user?.docStatuses || {});
  const [availableDates, setAvailableDates] = useState(user?.available_dates || []);
  const [prevStep, setPrevStep] = useState(user?.step || 1);
  const [prevStatuses, setPrevStatuses] = useState(user?.docStatuses || {});
  const [prevDatesLength, setPrevDatesLength] = useState(user?.available_dates?.length || 0);
  const [localFiles, setLocalFiles] = useState({ "3": [], "6": [] });
  const [profileData, setProfileData] = useState({
    name: "", role: "Кандидат", phone: "", city: "",
    lastname: "", patronymic: "", specialty: "", nationality: "", grade: "", has_conviction: "",
  });

  const getHeaders = (isMultipart = false) => {
    const token = localStorage.getItem("authToken") || "";
    const cleanToken = token.replace("Bearer ", "").replace("bearer ", "").trim();
    const headers = { Authorization: `Bearer ${cleanToken}` };
    if (isMultipart) headers["Content-Type"] = "multipart/form-data";
    return { headers };
  };

  useEffect(() => {
    if (activeSection === "status") {
      const timer = setTimeout(() => {
        const activeStep = document.querySelector(".h-step.current");
        if (activeStep) {
          activeStep.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center"
          });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [activeSection, currentStep]);

  useEffect(() => {
    if (user && Object.keys(user).length > 0) {
      setProfileData({
        name: user.name || "",
        role: user.role || "Кандидат",
        phone: user.phone || "",
        city: user.city || "",
        lastname: user.lastname || "",
        patronymic: user.patronymic || "",
        specialty: user.specialty || "",
        nationality: user.nationality || "",
        grade: user.grade || "",
        has_conviction: user.has_conviction || "",
      });

      if (user.arrival_date) setArrivalDate(user.arrival_date);

      if (user.uploadedDocs) {
        const statusMap = {};
        user.uploadedDocs.forEach((id) => { statusMap[String(id)] = true; });
        setUploadedDocs(statusMap);
      }

      if (user.available_dates) {
        setAvailableDates(user.available_dates);
        setPrevDatesLength(user.available_dates.length);
      }
    }
  }, [user]);

  useEffect(() => {
    const checkUpdates = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/auth/me`, getHeaders());
        const data = res.data;

        if (data.step !== prevStep) {
          if (data.step > prevStep) {
            toast.info(`Поздравляем! Вы перешли на этап: ${steps[data.step - 1]}`, { theme: "dark" });
          } else {
            toast.warn(`Менеджер вернул вас на этап: ${steps[data.step - 1]}`, { theme: "dark" });
          }
          setPrevStep(data.step);
          setCurrentStep(data.step);
        }

        if (data.docStatuses) {
          Object.keys(data.docStatuses).forEach(id => {
            if (data.docStatuses[id] === "rejected" && prevStatuses[id] !== "rejected") {
              toast.warn(`Менеджер просит переделать фото документа!`);
            }
          });
          setPrevStatuses(data.docStatuses);
          setDocStatuses(data.docStatuses);
        }

        if (data.available_dates) {
          if (data.available_dates.length > prevDatesLength) {
            toast.success("Менеджер предложил новые даты заезда!");
            setPrevDatesLength(data.available_dates.length);
          }
          setAvailableDates(data.available_dates);
        }

        if (data.uploadedDocs) {
          const map = {};
          data.uploadedDocs.forEach(id => map[String(id)] = true);
          setUploadedDocs(map);
        }
      } catch (err) {
        console.log("Ошибка фонового обновления");
      }
    };

    const interval = setInterval(checkUpdates, 5000);
    return () => clearInterval(interval);
  }, [prevStep, prevStatuses, prevDatesLength]);

  useEffect(() => {
    return () => {
      Object.values(localFiles).flat().forEach(item => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
    };
  }, [localFiles]);


  const handleSaveProfile = async () => {
    try {
      const res = await axios.patch(`${BASE_URL}/auth/update-profile`, profileData, getHeaders());

      toast.success("Профиль успешно обновлен!", { theme: "dark" });
      setIsEditing(false);


      if (res.data.step) {
        setCurrentStep(res.data.step);
      }
    } catch (err) {
      toast.error("Ошибка сохранения данных");
    }
  };


  const toggleEdit = () => (isEditing ? handleSaveProfile() : setIsEditing(true));
  const downloadReferral = async () => {
    try {
      const response = await axios.get(`${BASE_URL}/auth/download-medical-referral`, {
        ...getHeaders(),
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Направление на Медосмотр.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Файл успешно скачан", { theme: "dark" });
    } catch (err) {
      console.error(err);
      toast.error("Направление не готово", { theme: "dark" });
    }
  };

  const handleSaveArrivalDate = async () => {
    if (!arrivalDate) return toast.warn("Выберите дату", { theme: "dark" });

    try {
      setIsUploading(true);
      const res = await axios.patch(`${BASE_URL}/auth/update-arrival-date`, { arrival_date: arrivalDate }, getHeaders());

      toast.success("Дата заезда подтверждена!", { theme: "dark" });
      if (res.data.step) {
        setCurrentStep(res.data.step);
      }

    } catch (err) {
      toast.error("Ошибка согласования даты", { theme: "dark" });
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (user?.step) {
      setCurrentStep(user.step);
    }
  }, [user?.step]);
  const handleSelectMulti = (e, docType) => {
    const files = Array.from(e.target.files);
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'image/jpg'];
    const maxSize = 14 * 1024 * 1024;
    const validFiles = files.filter(file => {
      const isTypeValid = allowedTypes.includes(file.type);
      const isSizeValid = file.size <= maxSize;
      if (!isTypeValid) toast.error(`Файл ${file.name}: неверный формат`);
      if (!isSizeValid) toast.error(`Файл ${file.name}: слишком большой`);
      return isTypeValid && isSizeValid;
    });

    const newItems = validFiles.map(file => ({
      file,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }));

    setLocalFiles(prev => ({
      ...prev,
      [docType]: [...(prev[docType] || []), ...newItems]
    }));
    e.target.value = "";
  };

  const removeLocalFile = (docType, index) => {
    setLocalFiles(prev => {
      const updated = [...prev[docType]];
      if (updated[index].preview) URL.revokeObjectURL(updated[index].preview);
      updated.splice(index, 1);
      return { ...prev, [docType]: updated };
    });
  };

  const uploadMultiPacket = async (docType) => {
    const items = localFiles[docType];
    if (items.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    items.forEach(item => formData.append("files", item.file));

    try {
      const res = await axios.post(`${BASE_URL}/auth/upload-doc?doc_type=${docType}`, formData, getHeaders(true));

      // --- ИСПРАВЛЕННАЯ ЛОГИКА ОБНОВЛЕНИЯ ИКОНОК ---
      // Вместо одной иконки берем актуальный список от сервера
      if (res.data.uploadedDocs) {
        const newStatusMap = {};
        res.data.uploadedDocs.forEach(id => { newStatusMap[String(id)] = true; });
        setUploadedDocs(newStatusMap); // Теперь локальный стейт = базе данных
      }
      // ----------------------------------------------

      setLocalFiles(prev => ({ ...prev, [docType]: [] }));

      if (res.data.step) {
        setCurrentStep(res.data.step);
      }

      toast.success("Пакет документов загружен!");
    } catch (err) {
      toast.error("Ошибка при загрузке файлов");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (e, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'image/jpg'];
    const maxSize = 14 * 1024 * 1024;

    if (!allowedTypes.includes(file.type) || file.size > maxSize) {
      toast.error("Файл не подходит по формату или размеру");
      return;
    }

    const formData = new FormData();
    formData.append("files", file);

    try {
      setIsUploading(true);
      const res = await axios.post(`${BASE_URL}/auth/upload-doc?doc_type=${docType}`, formData, getHeaders(true));

      if (res.data.uploadedDocs) {
        const newStatusMap = {};
        res.data.uploadedDocs.forEach(id => { newStatusMap[String(id)] = true; });
        setUploadedDocs(newStatusMap);
      }

      if (res.data.step) {
        setCurrentStep(res.data.step);
      }

      toast.success("Файл успешно загружен!");
    } catch (err) {
      toast.error("Ошибка загрузки");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="dashboard-container">
      <ToastContainer position="bottom-right" theme="dark" autoClose={2000} />

      <aside className="dashboard-sidebar">
        <div className="sidebar-user">
          <div className="user-avatar">{profileData.name?.charAt(0) || "?"}</div>
          <div className="user-info">
            <p className="user-name">{profileData.lastname} {profileData.name}</p>
            <p className="user-role">{profileData.role}</p>
          </div>
        </div>
        <nav className="sidebar-nav">
          {[
            { id: "status", l: "Мой статус", i: <IoStatsChartOutline /> },
            { id: "profile", l: "Профиль", i: <IoPersonOutline /> },
            { id: "documents", l: "Документы", i: <IoDocumentTextOutline /> },
          ].map((item) => (
            <button key={item.id} className={`nav-item ${activeSection === item.id ? "active" : ""}`} onClick={() => setActiveSection(item.id)}>
              {item.i} <span className="nav-label">{item.l}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="dashboard-content">
        {activeSection === "status" && (
          <section className="section-fade status-page-container">
            <h1 className="status-title-top">Процесс трудоустройства</h1>

            {user?.status === "rejected" ? (
              <div className="status-action-central-zone">
                <div className="glass-card status-rejected-card section-fade">
                  <div className="action-card-header">
                    <div className="action-icon-circle ot">
                      <IoTrashOutline />
                    </div>
                    <div className="action-info ot">
                      <h2>В трудоустройстве отказано</h2>
                      <p>К сожалению, на данный момент мы не готовы продолжить сотрудничество.</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="status-horizontal-container">
                  <div className="status-horizontal-tracker">
                    {steps.map((label, index) => {
                      const isDone = index + 1 < currentStep;
                      const isCurrent = index + 1 === currentStep;
                      return (
                        <div key={index} className={`h-step ${isDone ? "done" : ""} ${isCurrent ? "current" : ""}`}>
                          {index !== 0 && <div className="h-step-line"></div>}
                          <div className="h-step-node-wrapper">
                            <div className="h-step-node">{isDone ? <IoCheckmarkCircle /> : index + 1}</div>
                            <div className="h-step-content">
                              <h4 className="h-step-label">{label}</h4>
                              <p className="h-step-status">
                                {isDone ? "Готово" : isCurrent ? "В процессе" : "Ждем"}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="status-action-central-zone">
                  {currentStep === 5 && (
                    <div className="glass-card action-card-modern section-fade">
                      <div className="action-card-header">
                        <div className="action-icon-circle"><IoStatsChartOutline /></div>
                        <div className="action-info">
                          <h3>Медкомиссия</h3>
                          <p>Скачайте направление и загрузите результат осмотра</p>
                        </div>
                      </div>
                      <div className="action-grid-buttons">
                        <button className="packet-btn" onClick={downloadReferral}>
                          <IoCloudDownloadOutline /> Направление (.pdf)
                        </button>
                        <label className="upload-btn">
                          <input type="file" onChange={(e) => handleFileUpload(e, "10")} hidden />
                          <IoCloudUploadOutline />
                          {uploadedDocs["10"] ? "Заключение загружено" : "Загрузить результат"}
                        </label>
                      </div>
                    </div>
                  )}
                  {currentStep === 6 && (
                    <div className="glass-card action-card-modern section-fade">
                      <div className="action-card-header">
                        <div className="action-icon-circle"><IoCalendarOutline /></div>
                        <div className="action-info">
                          <h3>Дата прибытия</h3>
                          <p>Выберите один из вариантов, предложенных менеджером:</p>
                        </div>
                      </div>

                      <div className="date-slots-grid">
                        {availableDates && availableDates.length > 0 ? (
                          availableDates.map((dateStr, idx) => {
                            let d = new Date(dateStr);
                            if (isNaN(d.getTime()) && dateStr.includes('.')) {
                              const [day, month, year] = dateStr.split('.');
                              d = new Date(`${year}-${month}-${day}`);
                            }
                            const displayDate = isNaN(d.getTime())
                              ? dateStr
                              : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

                            return (
                              <button
                                key={idx}
                                className={`date-slot-item ${arrivalDate === dateStr ? "selected" : ""}`}
                                onClick={() => setArrivalDate(dateStr)}
                              >
                                <IoCalendarOutline />
                                <span>{displayDate}</span>
                              </button>
                            );
                          })
                        ) : (
                          <div className="no-dates-msg">Менеджер еще не предложил даты заезда</div>
                        )}
                      </div>
                      <button
                        className="packet-btn check"
                        onClick={handleSaveArrivalDate}
                        disabled={!arrivalDate || isUploading}
                        style={{ marginTop: '20px', width: '100%' }}
                      >
                        {isUploading ? "Согласование..." : "Подтвердить прибытие"}
                      </button>
                    </div>
                  )}

                  {currentStep < 5 && (
                    <div className="glass-card info-card-simple">
                      <p>Инструкции появятся здесь после завершения проверки документов</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        )}
        {activeSection === "profile" && (
          <div className="section-fade">
            <div className="section-header-row">
              <h1 className="section-title">Личные данные</h1>
            </div>
            <div className="profile-edit-grid">
              {[
                { l: "Фамилия", k: "lastname" },
                { l: "Имя", k: "name" },
                { l: "Отчество", k: "patronymic" },
                { l: "Город", k: "city" },
                { l: "Специальность", k: "specialty" },
                { l: "Разряд по удостоверению", k: "grade" },
                { l: "Гражданство", k: "nationality" },
                { l: "Имеете судимость", k: "has_conviction" }
              ].map(f => (
                <div key={f.k} className="glass-card input-group">
                  <label className="input-label">{f.l}</label>

                  {isEditing ? (
                    f.k === "specialty" ? (
                      <select
                        className="dash-input"
                        value={profileData.specialty || ""}
                        onChange={e => setProfileData({ ...profileData, specialty: e.target.value })}
                      >
                        <option value="Нет удостоверения">Нет удостоверения</option>
                        <option value="Сварщик">Сварщик</option>
                        <option value="Монтажник">Монтажник</option>
                        <option value="Электрик">Электрик</option>
                        <option value="Бетонщик">Бетонщик</option>
                        <option value="Разнорабочий">Разнорабочий</option>
                      </select>
                    ) :
                      // НОВАЯ ЛОГИКА: Если поле - Разряд
                      f.k === "grade" ? (
                        <select
                          className="dash-input"
                          value={profileData.grade || ""}
                          onChange={e => setProfileData({ ...profileData, grade: e.target.value })}
                        >
                          <option value="">нет</option>
                          <option value="2">2 разряд</option>
                          <option value="3">3 разряд</option>
                          <option value="4">4 разряд</option>
                          <option value="5">5 разряд</option>
                          <option value="6">6 разряд</option>
                        </select>
                      ) :
                        f.k === "has_conviction" ? (
                          <select
                            className="dash-input"
                            value={profileData.has_conviction || ""}
                            onChange={e => setProfileData({ ...profileData, has_conviction: e.target.value })}
                          >
                            <option value="Да">Да</option>
                            <option value="Нет">Нет</option>
                          </select>
                        ) :
                          f.k === "nationality" ? (
                            <select
                              className="dash-input"
                              value={profileData.nationality || ""}
                              onChange={e => setProfileData({ ...profileData, nationality: e.target.value })}
                            >
                              <option value="РФ">РФ</option>
                              <option value="Другой страны"> Другая страна</option>
                            </select>
                          ) :
                            (
                              // Для остальных полей оставляем обычный ввод (input)
                              <input
                                className="dash-input"
                                value={profileData[f.k] || ""}
                                onChange={e => setProfileData({ ...profileData, [f.k]: e.target.value })}
                              />
                            )
                  ) : (
                    // Режим просмотра (просто текст)
                    <p className="display-value">{profileData[f.k] || "—"}</p>
                  )}
                </div>
              ))}
            </div>
            <button className="edit-toggle-btn" onClick={toggleEdit}>
              {isEditing ? <><IoSaveOutline /> Сохранить</> : <><IoCreateOutline /> Изменить</>}
            </button>
          </div>
        )}

        {activeSection === "documents" && (
          <div className="section-fade">
            <h1 className="section-title">Мои документы</h1>
            <div className="docs-upload-grid">
              {[
                { id: "1", n: "Паспорт" }, { id: "2", n: "Прописка" },
                { id: "3", n: "Удостоверение", multi: true },
                { id: "4", n: "СНИЛС" }, { id: "5", n: "ИНН" },
                { id: "6", n: "Военный билет", multi: true },
                { id: "7", n: "Реквизиты" }, { id: "8", n: "ЭТК" },
              ].map((doc) => {
                const isRejected = docStatuses[doc.id] === "rejected";
                const isDone = uploadedDocs[doc.id];

                return (
                  <div key={doc.id} className={`glass-card doc-card ${isDone ? "is-done" : ""} ${isRejected ? "rejected-style" : ""}`}>
                    <div className="doc-card-main">
                      <IoDocumentTextOutline className="doc-icon" />
                      <div className="doc-card-info">
                        <h4>{doc.n}</h4>
                        {isRejected && <span className="reject-badge">Исправить</span>}
                      </div>
                      {!isRejected && isDone && <IoCheckmarkCircle className="done-icon" />}
                    </div>

                    {isRejected && <p className="reject-text-hint">Менеджер просит переделать фото</p>}
                    {doc.multi ? (
                      <div className="multi-upload-zone">
                        <div className="preview-mini-grid">
                          {localFiles[doc.id]?.map((img, idx) => (
                            <div key={idx} className="mini-preview">
                              <img src={img.preview} alt="p" />
                              <button className="remove-file-btn" onClick={() => removeLocalFile(doc.id, idx)}>
                                <IoTrashOutline />
                              </button>
                            </div>
                          ))}
                          <label className="add-slot-btn" htmlFor={`file-${doc.id}`}>
                            <input id={`file-${doc.id}`} type="file" multiple accept="image/*,.pdf" onChange={(e) => handleSelectMulti(e, doc.id)} hidden />
                            <IoImageOutline size={20} />
                          </label>
                        </div>
                        {localFiles[doc.id]?.length > 0 && (
                          <button className="save-multi-batch-btn" onClick={() => uploadMultiPacket(doc.id)} disabled={isUploading}>
                            {isUploading ? "..." : `Сохранить (${localFiles[doc.id].length})`}
                          </button>
                        )}
                      </div>
                    ) : (
                      <label className="upload-btn" htmlFor={`file-${doc.id}`}>
                        <input id={`file-${doc.id}`} type="file" accept="image/*,.pdf" onChange={(e) => handleFileUpload(e, doc.id)} hidden />
                        <span>{isRejected ? "Загрузить новое фото" : isDone ? "Изменить фото" : "Загрузить фото"}</span>
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
