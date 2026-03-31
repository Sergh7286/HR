import React, { useState, useEffect } from "react";
import axiosClient from "../api";
import "./ManagerDashboard.css";
import {
    IoPeopleOutline,
    IoChevronForwardOutline,
    IoCloudDownloadOutline,
    IoSaveOutline,
    IoLocationOutline,
    IoBriefcaseOutline,
    IoFlagOutline,
    IoPhonePortraitOutline,
    IoCalendarClearOutline
} from "react-icons/io5";
import { toast, ToastContainer } from "react-toastify";

export default function ManagerDashboard({ user }) {
    const [candidates, setCandidates] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [referralFile, setReferralFile] = useState(null);
    const [availableDatesInput, setAvailableDatesInput] = useState("");
    const [rejectDocType, setRejectDocType] = useState("1");
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStep, setFilterStep] = useState("all");
    const [filterSpecialty, setFilterSpecialty] = useState("all");
    const [filterDate, setFilterDate] = useState("all");
    const [editStatus, setEditStatus] = useState("");
    const [editStep, setEditStep] = useState(1);

    useEffect(() => {
        const fetchCandidates = async () => {
            try {
                const res = await axiosClient.get("/auth/admin/users");
                setCandidates(res.data);
            } catch (err) {
                toast.error("Ошибка загрузки списка кандидатов");
            }
        };
        fetchCandidates();
    }, []);

    useEffect(() => {
        if (selectedUser) {
            setEditStatus(selectedUser.status || "");
            setEditStep(selectedUser.step || 1);
        }
    }, [selectedUser]);

    const handleUpdateStatus = async () => {
        try {
            const stepInt = parseInt(editStep);
            await axiosClient.patch(`/auth/admin/users/${selectedUser.id}/update-status`, {
                status: editStatus,
                step: stepInt
            });

            setCandidates(prev => prev.map(u =>
                u.id === selectedUser.id ? { ...u, status: editStatus, step: stepInt } : u
            ));

            setSelectedUser({ ...selectedUser, status: editStatus, step: stepInt });
            toast.success("Статус и этап успешно обновлены");
        } catch (err) {
            toast.error("Не удалось обновить статус");
        }
    };

    const handleDownloadPacket = async (userId, type) => {
        const typeParam = Array.isArray(type) ? type.join(',') : type;


        try {
            const res = await axiosClient.get(`/auth/admin/download-packet/${userId}?type=${typeParam}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/zip' }));
            const link = document.createElement('a');
            link.href = url;
            const fileName = Array.isArray(type) ? `Docs_Custom_ID${userId}.zip` : `Docs_${type.toUpperCase()}_ID${userId}.zip`;

            link.setAttribute('download', fileName);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success("Архив успешно сформирован");
        } catch (err) {
            toast.error("Не удалось скачать файлы");
        } finally {
        }
    };

    const rejectDoc = async (userId, docType) => {
        try {
            await axiosClient.patch(`/auth/admin/users/${userId}/reject-doc/${docType}`);
            toast.warn(`Запрос на перефотографирование отправлен`);
        } catch (err) {
            toast.error("Не удалось изменить статус документа");
        }
    };

    const handleUploadReferral = async (userId) => {
        if (!referralFile) return toast.warn("Выберите файл направления");
        const formData = new FormData();
        formData.append("file", referralFile);
        try {
            await axiosClient.post(`/auth/admin/upload-referral/${userId}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            toast.success("Направление отправлено кандидату!");
            setReferralFile(null);
        } catch (err) {
            toast.error("Ошибка загрузки направления");
        }
    };

    const handleToggleCandidateStatus = async (userId) => {
        const isCurrentlyRejected = selectedUser.status === "rejected";
        const newStatus = isCurrentlyRejected ? "verified" : "rejected";
        const confirmMsg = isCurrentlyRejected
            ? "Вернуть кандидата в работу?"
            : "Вы уверены, что хотите отказать кандидату?";

        if (!window.confirm(confirmMsg)) return;

        try {
            await axiosClient.patch(`/auth/admin/users/${userId}/update-status`, {
                status: newStatus,
                step: editStep
            });

            if (isCurrentlyRejected) {
                toast.success("Кандидат возвращен в активную воронку");
            } else {
                toast.error("Статус изменен: Отказано");
            }

            setSelectedUser(prev => ({ ...prev, status: newStatus }));
            setCandidates(prev => prev.map(u =>
                u.id === userId ? { ...u, status: newStatus } : u
            ));
        } catch (err) {
            toast.error("Ошибка при смене статуса");
        }
    };

    const handleSetDates = async (userId) => {
        if (!availableDatesInput) return toast.warn("Введите даты через запятую");

        const datesArray = availableDatesInput
            .split(",")
            .map(d => d.trim())
            .filter(d => d !== "");

        try {
            await axiosClient.post(`/auth/admin/set-available-dates/${userId}`, {
                available_dates: datesArray
            });
            toast.success(`Кандидату отправлено вариантов: ${datesArray.length}`);
        } catch (err) {
            console.error("Ошибка отправки дат:", err);
            toast.error("Не удалось установить даты");
        }
    };

    const handleDateChange = (e) => {
        let value = e.target.value;
        value = value.replace(/[^0-9.,]/g, "");
        const dates = value.split(",");
        const formattedDates = dates.map(date => {
            let d = date.trim().replace(/\D/g, "");
            if (d.length > 8) d = d.slice(0, 8);

            if (d.length >= 5) {
                d = d.slice(0, 2) + "." + d.slice(2, 4) + "." + d.slice(4);
            } else if (d.length >= 3) {
                d = d.slice(0, 2) + "." + d.slice(2);
            }
            return d;
        });

        setAvailableDatesInput(formattedDates.join(", "));
    };

    const downloadMedicalResult = async (userId) => {
        try {
            const res = await axiosClient.get(`/auth/admin/download-medical-result/${userId}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Medical_Result_ID${userId}.pdf`);
            link.click();
        } catch (err) {
            toast.error("Заключение еще не загружено кандидатом");
        }
    };

    const filteredCandidates = (candidates || [])
        .filter(u => {
            const search = (searchTerm || "").toLowerCase().trim();
            const fStep = String(filterStep || "all");
            const fSpec = (filterSpecialty || "all").toLowerCase().trim();
            const now = new Date();
            const regDate = u.registered ? new Date(u.registered.split('.').reverse().join('-')) : null;

            let matchDate = true;
            if (filterDate === "today" && regDate) {
                matchDate = regDate.toDateString() === now.toDateString();
            } else if (filterDate === "week" && regDate) {
                const weekAgo = new Date(now.setDate(now.getDate() - 7));
                matchDate = regDate >= weekAgo;
            }

            const matchSearch = !search ||
                (u.lastname || "").toLowerCase().includes(search) ||
                (u.name || "").toLowerCase().includes(search) ||
                (u.phone || "").includes(search);

            const matchStep = fStep === "all" || String(u.step) === fStep;
            const userSpec = (u.specialty || "").toLowerCase().trim();
            const matchSpec = fSpec === "all" || userSpec === fSpec;

            return matchSearch && matchStep && matchSpec && matchDate;
        })
        .sort((a, b) => {
            const dateA = a.registered ? new Date(a.registered.split('.').reverse().join('-')) : 0;
            const dateB = b.registered ? new Date(b.registered.split('.').reverse().join('-')) : 0;
            return dateB - dateA;
        });
    const allSpecialties = [...new Set((candidates || []).map(u => (u.specialty || "").trim()).filter(Boolean))];

    return (
        <div className="dashboard-container manager-mode">
            <ToastContainer theme="dark" position="bottom-right" />
            <h1 className="section-title">Панель управления персоналом</h1>

            <div className="manager-layout">
                <aside className="glass-card candidates-list-wrapper">
                    <h3 className="sub-title">Кандидаты ({filteredCandidates.length})</h3>

                    <div className="filter-controls-group">
                        <input
                            type="text"
                            className="dash-input search-mini"
                            placeholder="Поиск по Ф.И.О. или номеру телефона"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <div className="select-row">
                            <select className="dash-input select-mini" value={filterStep} onChange={(e) => setFilterStep(e.target.value)}>
                                <option value="all">Все этапы</option>
                                {[1, 2, 3, 4, 5, 6, 7].map(s => <option key={s} value={String(s)}>Этап {s}</option>)}
                            </select>
                            <select className="dash-input select-mini" value={filterDate} onChange={(e) => setFilterDate(e.target.value)}>
                                <option value="all">За всё время</option>
                                <option value="today">За сегодня</option>
                                <option value="week">За неделю</option>
                            </select>
                            <select className="dash-input select-mini" value={filterSpecialty} onChange={(e) => setFilterSpecialty(e.target.value)}>
                                <option value="all">Все проф.</option>
                                {allSpecialties.map(spec => <option key={spec} value={spec}>{spec}</option>)}
                            </select>
                        </div>

                        {(searchTerm || filterStep !== "all" || filterSpecialty !== "all") && (
                            <button className="reset-filter-link" onClick={() => { setSearchTerm(""); setFilterStep("all"); setFilterSpecialty("all") }}>
                                Сбросить всё
                            </button>
                        )}
                    </div>
                    <div className="scroll-area">
                        {filteredCandidates.length > 0 ? (
                            filteredCandidates.map(u => (
                                <div
                                    key={u.id}
                                    className={`candidate-item-card ${selectedUser?.id === u.id ? 'active' : ''}`}
                                    onClick={() => setSelectedUser(u)}
                                >
                                    <div className="can-info">

                                        <div className="can-header-row">
                                            <p className="can-name">
                                                {u.lastname} {u.name}
                                            </p>
                                            <div className="can-phone-top phone-accent">
                                                <IoPhonePortraitOutline />
                                                <span>{u.phone}</span>
                                            </div>
                                        </div>
                                        <div className="can-footer-row">
                                            <div className="can-step-badge">
                                                <IoBriefcaseOutline className="mini-icon" />
                                                <span className="step-text">ЭТАП {u.step}</span>
                                            </div>
                                            <div className="can-spec-tag">
                                                <span className="spec-text-highlight">
                                                    {u.specialty || "ВАКАНСИЯ НЕ УКАЗАНА"}
                                                </span>
                                            </div>
                                            <div className="can-date-colored">
                                                <IoCalendarClearOutline className="date-icon-accent" />
                                                <span className="date-text">{u.registered}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <IoChevronForwardOutline className="arrow-icon" />
                                </div>
                            ))
                        ) : (
                            <p className="no-data">Никто не найден</p>
                        )}
                    </div>
                </aside>
                <main className="glass-card candidate-details-view">
                    {selectedUser ? (
                        <div className="section-fade">
                            <div className="details-header">
                                <h2>
                                    {selectedUser?.lastname} {selectedUser?.name} {selectedUser?.patronymic}
                                </h2>
                                <span className="status-badge">Этап {selectedUser.step}</span>
                            </div>
                            <h4 className="block-label">Управление прогрессом</h4>
                            <div className="status-edit-mini-form">
                                <div className="step-control-wrapper">
                                    <div className="step-counter-box">
                                        <button className="step-arrow-btn" onClick={() => setEditStep(s => Math.max(1, s - 1))}> — </button>
                                        <input type="number" className="step-input-field" value={editStep} readOnly />
                                        <button className="step-arrow-btn" onClick={() => setEditStep(s => Math.min(7, s + 1))}> + </button>
                                    </div>
                                    <button className="packet-btn st" onClick={handleUpdateStatus} title="Сохранить изменения">
                                        <IoSaveOutline /> Сохранить
                                    </button>
                                    <button
                                        className={selectedUser.status === "rejected" ? "packet-btn ot" : "reject-btn st"}
                                        onClick={() => handleToggleCandidateStatus(selectedUser.id)}
                                    >
                                        {selectedUser.status === "rejected" ? "Взять в работу" : "Отказать"}
                                    </button>
                                </div>
                            </div>
                            <h4 className="block-label">Проверка и пакеты документов</h4>
                            <div className="packet-grid-wrapper">
                                <button className="packet-btn sb" onClick={() => handleDownloadPacket(selectedUser.id, [1, 2])}>
                                    <IoCloudDownloadOutline /> СБ (Паспорт + Прописка)
                                </button>
                                <button className="packet-btn check" onClick={() => handleDownloadPacket(selectedUser.id, [3, 7])}>
                                    <IoCloudDownloadOutline /> Согласование (Удост. + ЭТК)
                                </button>
                                <button className="packet-btn full" onClick={() => handleDownloadPacket(selectedUser.id, "all")}>
                                    <IoCloudDownloadOutline /> Полный пакет (ZIP)
                                </button>
                            </div>
                            <div className="admin-actions-block">
                                <h4 className="block-label">Данные профиля кандидата</h4>
                                <div className="candidate-info-grid">
                                    {[
                                        { l: "Город", v: selectedUser.city, i: <IoLocationOutline /> },
                                        { l: "Специальность", v: selectedUser.specialty, i: <IoBriefcaseOutline /> },
                                        { l: "Гражданство", v: selectedUser.nationality, i: <IoFlagOutline /> },
                                        { l: "Телефон", v: selectedUser.phone, i: <IoPhonePortraitOutline /> },
                                        {
                                            l: "Дата заезда",
                                            v: selectedUser.arrival_date ? selectedUser.arrival_date : "Не выбрана",
                                            i: <IoCalendarClearOutline />
                                        }
                                    ].map((item, idx) => (
                                        <div key={idx} className="info-item-card">
                                            <div className="info-item-icon">{item.i}</div>
                                            <div className="info-item-content">
                                                <span className="info-item-label">{item.l}</span>
                                                <p className="info-item-value">{item.v || "—"}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <h4 className="block-label">Медкомиссия (Этап 5)</h4>
                                <div className="hr-action-card">
                                    <div className="file-upload-row">
                                        <div className="custom-file-box">
                                            <input type="file" onChange={(e) => setReferralFile(e.target.files[0])} id="ref-in" hidden />
                                            <label htmlFor="ref-in" className="file-drop-area">
                                                {referralFile ? referralFile.name : "Направление (.pdf)"}
                                            </label>
                                        </div>
                                        <button className="packet-btn mk" onClick={() => handleUploadReferral(selectedUser.id)}>
                                            Отправить
                                        </button>
                                        <button className="packet-btn asc" onClick={() => downloadMedicalResult(selectedUser.id)}>
                                            <IoCloudDownloadOutline /> Ответ
                                        </button>
                                    </div>
                                </div>
                                <h4 className="block-label">Даты заезда (Этап 6)</h4>
                                <div className="hr-action-card">
                                    <div className="dates-row-container">
                                        <input
                                            className="dash-input"
                                            placeholder="ДД.ММ.ГГГГ"
                                            value={availableDatesInput}
                                            onChange={handleDateChange}
                                        />
                                        <button className="packet-btn ok" onClick={() => handleSetDates(selectedUser.id)}>
                                            Назначить даты
                                        </button>
                                    </div>
                                </div>
                                <h4 className="block-label">Исправить документы</h4>
                                <div className="hr-action-card">
                                    <div className="danger-zone-row">
                                        <select
                                            className="dash-input doc-select"
                                            value={rejectDocType}
                                            onChange={(e) => setRejectDocType(e.target.value)}
                                        >
                                            <option value="1">Паспорт</option>
                                            <option value="2">Прописка</option>
                                            <option value="3">Удостоверение</option>
                                            <option value="4">СНИЛС</option>
                                            <option value="5">ИНН</option>
                                            <option value="6">Военный билет</option>
                                            <option value="7">Реквизиты</option>
                                            <option value="8">ЭТК</option>
                                        </select>
                                        <button
                                            className="reject-btn ft"
                                            onClick={() => rejectDoc(selectedUser.id, rejectDocType)}
                                        >
                                            Запросить по новой
                                        </button>
                                    </div>
                                </div>

                            </div>
                        </div>
                    ) : (
                        <div className="empty-state"><IoPeopleOutline /><p>Выберите кандидата из списка</p></div>
                    )}
                </main>
            </div>
        </div>
    );
}
