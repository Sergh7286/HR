import React, { useState, useEffect } from "react";
import axiosClient from "../../api";
import "./AuthModal.css";
import {
  IoCloseOutline,
  IoArrowBackOutline,
  IoAlertCircleOutline,
} from "react-icons/io5";

export default function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState("login");
  const [regStep, setRegStep] = useState(1);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const [cleanPhone, setCleanPhone] = useState("");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [name, setName] = useState("");
  const [lastname, setLastname] = useState("");
  const [timer, setTimer] = useState(0);

  const formatPhoneNumber = (value) => {
    if (!value) return value;
    let digits = value.replace(/\D/g, "");
    if (digits.startsWith("8")) digits = "7" + digits.slice(1);
    if (digits.length > 0 && !digits.startsWith("7")) digits = "7" + digits;

    let formatted = "+7";
    if (digits.length > 1) formatted += " (" + digits.slice(1, 4);
    if (digits.length >= 5) formatted += ") " + digits.slice(4, 7);
    if (digits.length >= 8) formatted += "-" + digits.slice(7, 9);
    if (digits.length >= 10) formatted += "-" + digits.slice(9, 11);

    return formatted.slice(0, 18);
  };


  useEffect(() => {
    let interval;
    if (timer > 0)
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const startTimer = () => setTimer(59);

  const handleBack = () => {
    setError("");
    if (mode === "forgot-code") setMode("forgot");
    else if (mode === "forgot-new-pass") setMode("forgot-code");
    else if (mode === "forgot") setMode("login");
    else if (mode === "register" && regStep === 2) setRegStep(1);
    else setMode("login");
  };

  const handleNameChange = (value, setter) => {
    const cleanValue = value.replace(/[^a-zA-Zа-яА-ЯёЁ\s-]/g, "");
    setter(cleanValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const phoneToSubmit = cleanPhone;

    try {
      if (mode === "login") {
        const res = await axiosClient.post(`/auth/login/`, {
          phone_number: phoneToSubmit,
          password: pass,
        });

        const token = res.data.access_token;
        localStorage.setItem("authToken", token);
        onSuccess(res.data);
      }

      else if (mode === "register") {
        if (regStep === 1) {
          if (name.trim().length < 2 || lastname.trim().length < 2) {
            return setError("Имя и фамилия должны быть длиннее 1 символа");
          }
          await axiosClient.post(`/auth/send-code/`, {
            phone_number: phoneToSubmit,
            lastname: lastname,
            name: name,
            password: pass,
          });

          startTimer();
          setRegStep(2);
        }
        else {
          const res = await axiosClient.post(`/auth/verify-code/`, {
            phone_number: phoneToSubmit,
            code: smsCode,
          });

          const token = res.data.access_token;
          localStorage.setItem("authToken", token);
          onSuccess(res.data);
        }
      }
      else if (mode === "forgot") {
        await axiosClient.post(`/auth/forgot-password/request-code`, {
          phone_number: phoneToSubmit
        });
        startTimer();
        setMode("forgot-code");
      }
      else if (mode === "forgot-code") {
        await axiosClient.post(`/auth/forgot-password/verify-code`, {
          phone_number: phoneToSubmit,
          code: smsCode
        });
        setMode("forgot-new-pass");
      }
      else if (mode === "forgot-new-pass") {
        if (pass !== confirmPass) return setError("Пароли не совпадают");

        await axiosClient.post(`/auth/forgot-password/set-new-password`, {
          phone_number: phoneToSubmit,
          password: pass,
        });
        setMode("login");
        alert("Пароль успешно изменен!");
      }

    } catch (err) {
      const errorMsg = err.response?.data?.detail || "Ошибка сервера";
      setError(Array.isArray(errorMsg) ? errorMsg[0].msg : errorMsg);
    }
  };

  const isFormValid = () => {
    const isPhoneComplete = cleanPhone.length === 11;
    const isPasswordValid = pass.length >= 6;
    if (mode === "login") {
      return isPhoneComplete && isPasswordValid;
    }
    if (mode === "register") {
      if (regStep === 1) {
        return isPhoneComplete && name && lastname && isPasswordValid && pass === confirmPass;
      }
      return smsCode.length === 4;
    }
    if (mode === "forgot") {
      return isPhoneComplete;
    }

    if (mode === "forgot-code") {
      return smsCode.length === 4;
    }

    if (mode === "forgot-new-pass") {
      return isPasswordValid && pass === confirmPass;
    }

    return false;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <IoCloseOutline />
        </button>
        {mode !== "login" && (
          <button className="modal-back" onClick={handleBack}>
            <IoArrowBackOutline /> Назад
          </button>
        )}
        <h2>
          {mode === "login" && "Вход"}
          {mode === "register" && (regStep === 1 ? "Регистрация" : "Код из СМС")}
          {mode === "forgot" && "Сброс пароля"}
          {mode === "forgot-code" && "Подтверждение"}
          {mode === "forgot-new-pass" && "Новый пароль"}
        </h2>
        {error && (
          <div className="auth-error-msg">
            <IoAlertCircleOutline /> {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          {(mode === "login" || (mode === "register" && regStep === 1) || mode === "forgot") && (
            <div className="input-group">
              <label>Номер телефона</label>
              <input
                type="tel"
                placeholder="+7 (___) ___-__-__"
                value={phone}
                onFocus={() => !phone && setPhone("+7")}
                onChange={(e) => {
                  const formatted = formatPhoneNumber(e.target.value);
                  setPhone(formatted);
                  setCleanPhone(formatted.replace(/\D/g, ""));
                }}
                required
                maxLength={18}
              />
            </div>
          )}
          {mode === "register" && regStep === 1 && (
            <>
              <div className="input-group">
                <label>Фамилия</label>
                <input
                  type="text"
                  placeholder="Введите Фамилию"
                  value={lastname}
                  onChange={(e) => handleNameChange(e.target.value, setLastname)}
                  required
                />
              </div>
              <div className="input-group">
                <label>Имя</label>
                <input
                  type="text"
                  placeholder="Введите Имя"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value, setName)}
                  required
                />
              </div>
            </>
          )}
          {(mode === "login" || (mode === "register" && regStep === 1) || mode === "forgot-new-pass") && (
            <div className="input-group">
              <label>{mode === "forgot-new-pass" ? "Придумайте пароль" : "Пароль"}</label>
              <input
                type="password"
                placeholder="••••••"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                required
              />
            </div>
          )}
          {((mode === "register" && regStep === 1) || mode === "forgot-new-pass") && (
            <div className="input-group">
              <label>Подтвердите пароль</label>
              <input
                type="password"
                placeholder="••••••"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                required
              />
            </div>
          )}
          {((mode === "register" && regStep === 2) || mode === "forgot-code") && (
            <div className="input-group">
              <label>Код из СМС</label>
              <input
                type="tel"
                placeholder="____"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                required
              />
              {timer > 0 ? (
                <p className="timer-text">Повтор через {timer} сек.</p>
              ) : (
                <p
                  className="resend-text"
                  style={{ cursor: "pointer", color: "#007bff" }}
                  onClick={() => startTimer()}
                >
                  Отправить повторно
                </p>
              )}
            </div>
          )}<button
            type="submit"
            className="auth-submit"
            disabled={!isFormValid()}
          >
            {mode === "login" && "Войти"}
            {mode === "register" && (regStep === 1 ? "Далее" : "Зарегистрироваться")}
            {mode === "forgot" && "Получить код"}
            {mode === "forgot-code" && "Подтвердить"}
            {mode === "forgot-new-pass" && "Сохранить"}
          </button>
        </form>

        <div className="auth-extra-links">
          {mode === "login" && (
            <>
              <span onClick={() => setMode("forgot")}>Забыли пароль?</span>
              <p>Нет аккаунта? <span onClick={() => setMode("register")}>Создать</span></p>
            </>
          )}
        </div>
      </div>
    </div>
  );

}
