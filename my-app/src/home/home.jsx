import React, {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  IoCloseOutline,
  IoArrowForwardOutline,
  IoCashOutline,
  IoLocationOutline,
} from "react-icons/io5";
import "./home.css";
import beton from "../Jobs/images/beton.png";
import jbk from "../Jobs/images/jbk.png";
import armatura from "../Jobs/images/armatura.png";
import tt from "../Jobs/images/tt.png";
import svarka from "../Jobs/images/svarka.png";

gsap.registerPlugin(ScrollTrigger);

const VACANCIES = [
  {
    id: 1,
    title: "Монтажник ЖБК",
    img: jbk,
    salary: "от 190 000 ₽",
    loc: "Челябинская обл. г. Касли",
    desc: "Монтаж сборных железобетонных конструкций сложности. Работа в графике 60/30.",
  },
  {
    id: 2,
    title: "Сварщик",
    img: svarka,
    salary: "от 180 000 ₽",
    loc: "Челябинская обл. г. Касли",
    desc: "Сварка технологических трубопроводов (РД/РАД).",
  },
  {
    id: 3,
    title: "Бетонщик",
    img: beton,
    salary: "от 180 000 ₽",
    loc: "Челябинская обл. г. Касли",
    desc: "Укладка бетонной смеси в конструкции атомных станций.",
  },
  {
    id: 4,
    title: "Арматурщик",
    img: armatura,
    salary: "от 182 000 ₽",
    loc: "Челябинская обл. г. Касли",
    desc: "Вязка арматурных каркасов по чертежам.",
  },
  {
    id: 5,
    title: "Монтажник ТТ",
    img: tt,
    salary: "от 160 000 ₽",
    loc: "Челябинская обл. г. Касли",
    desc: "Сборка узлов трубопроводов и систем охлаждения.",
  },
];

const BENEFITS_LOG = [
  {
    id: "01",
    title: "Официальный статус",
    text: "Трудоустройство по ТК РФ с первого дня. Полный соцпакет и белая зарплата.",
    icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zm-2-9l2 2 4-4",
  },
  {
    id: "02",
    title: "Комфортная среда",
    text: "Предоставляем жилье в современных вахтовых городках или общежитиях.",
    icon: "M2 20V8c0-1.1.9-2 2-2h16c1.1 0 2 .9 2 2v12M2 15h20M7 15v-5M17 15v-5",
  },
  {
    id: "03",
    title: "Энергобаланс",
    text: "Трехразовое горячее питание за счет компании. Собственные столовые.",
    icon: "M18 8c0-3.3-3-6-3-6s-3 2.7-3 6c0 2.2 1.3 4.1 3.2 4.9V22h2.8v-9.1c1.9-.8 3-2.7 3-4.9z",
  },
  {
    id: "04",
    title: "ДМС",
    text: "Расширенная медицинская страховка для сотрудников компании.",
    icon: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09",
  },
  {
    id: "05",
    title: "Мобилизация",
    text: "Бронирование сотрудников и поддержка в рамках законодательства.",
    icon: "M12 2L2 7v10c0 5.5 4.5 10 10 10s10-4.5 10-10V7l-10-5z",
  },
  {
    id: "06",
    title: "СИЗы",
    text: "Предоставляем полный комплект качественной спецодежды и защиты.",
    icon: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z",
  },
];

export default function HomeSection() {
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const stepRef = useRef(0);

  const aboutRef = useRef(null);
  const vacanciesRef = useRef(null);
  const benefitsRef = useRef(null);
  const roadmapRef = useRef(null);
  const contentRef = useRef(null);

  const selectedVacancy = VACANCIES.find((v) => v.id === selectedId);

  const changeBenefit = useCallback((index) => {
    if (index === stepRef.current) return;
    gsap.killTweensOf(contentRef.current);
    const tl = gsap.timeline();
    tl.to(contentRef.current, {
      opacity: 0,
      y: -20,
      filter: "blur(10px)",
      duration: 0.4,
      onComplete: () => {
        setCurrentStep(index);
        stepRef.current = index;
      },
    }).to(contentRef.current, {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      duration: 0.6,
    });
  }, []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(".aboutTextMask", { clipPath: "inset(0 0 100% 0)" });
      gsap
        .timeline({
          scrollTrigger: {
            trigger: aboutRef.current,
            start: "top top",
            end: "+=150%",
            pin: true,
            scrub: 1,
            snap: { snapTo: 1, duration: 0.5 },
          },
        })
        .to(".aboutTitle", { y: "-20vh", scale: 0.8 })
        .to(
          ".aboutTextMask",
          { clipPath: "inset(0 0 0% 0)", duration: 0.5 },
          "0.5",
        );

      ScrollTrigger.create({
        trigger: vacanciesRef.current,
        start: "top top",
        pin: true,
      });

      ScrollTrigger.create({
        trigger: benefitsRef.current,
        start: "top top",
        end: "+=3000",
        pin: true,
        scrub: 0.2,
        onUpdate: (self) => {
          const index = Math.round(self.progress * (BENEFITS_LOG.length - 1));
          if (index !== stepRef.current) changeBenefit(index);
        },
      });
    }, [aboutRef, vacanciesRef, benefitsRef]);

    return () => ctx.revert();
  }, [changeBenefit]);

  useEffect(() => {
    if (!roadmapRef.current) return;

    const ctx = gsap.context(() => {
      const steps = gsap.utils.toArray(".roadmap-step");
      const line = roadmapRef.current.querySelector(".roadmap-line");

      gsap.set(line, { scaleX: 0, transformOrigin: "left center" });

      const tl = gsap.timeline({ repeat: -1 });

      steps.forEach((step, i) => {
        const stepNum = step.querySelector(".step-number");
        const stepTitle = step.querySelector("h3");
        const nextProgress = (i + 1) / steps.length;

        tl.to(line, {
          scaleX: nextProgress,
          duration: 1.2,
          ease: "power2.inOut",
        })
          .to(
            stepNum,
            {
              backgroundColor: "#58a6ff",
              borderColor: "#00fff0",
              color: "#0d0e12",
              boxShadow: "0 0 30px rgba(0, 255, 240, 0.8)",
              scale: 1.2,
              duration: 0.6,
            },
            "-=0.4",
          )
          .to(stepTitle, { opacity: 1, color: "#fff", duration: 0.4 }, "<")
          .to({}, { duration: 2 });
      });

      tl.to([line, ".step-number"], {
        scaleX: 0,
        scale: 1,
        backgroundColor: "transparent",
        boxShadow: "none",
        duration: 1,
      });
    }, roadmapRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className="main-page">
      <div className="bg-watermark"></div>
      <div className="scan-layer"></div>

      <section ref={aboutRef} className="aboutSection">
        <div className="about-pin">
          <h1 className="aboutTitle"> КИС «Исток»</h1>
          <div className="aboutTextMask">
            <div className="aboutText">
              <p>
                <span>
                  «В <b>Исток</b> мы объединяем традиции...
                </span>
                <span>Присоединяйтесь к профессионалам будущего.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section ref={vacanciesRef} className="vacancies-section">
        <div className={`ics-header ${selectedId ? "is-hidden" : ""}`}>
          <span className="ics-header-label">Актуальные позиции</span>
          <h2 className="ics-header-title">Наши Вакансии</h2>
        </div>
        <div className="vacancies-grid">
          {VACANCIES.map((v) => (
            <motion.div
              layoutId={`card-${v.id}`}
              key={v.id}
              className="v-card-small"
              onClick={() => setSelectedId(v.id)}
            >
              <motion.img
                src={v.img}
                className="v-card-img"
                layoutId={`img-${v.id}`}
              />
              <div className="v-card-overlay"></div>
              <motion.h3 layoutId={`title-${v.id}`}>{v.title}</motion.h3>
            </motion.div>
          ))}
        </div>
        <AnimatePresence>
          {selectedId && (
            <>
              <motion.div
                className="v-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedId(null)}
              />
              <motion.div
                layoutId={`card-${selectedId}`}
                className="v-card-expanded"
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 25,
                  mass: 0.8,
                }}
              >
                <div className="v-expanded-header">
                  <motion.img
                    src={selectedVacancy.img}
                    layoutId={`img-${selectedId}`}
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                  <button
                    className="v-close"
                    onClick={() => setSelectedId(null)}
                  >
                    <IoCloseOutline size={28} />
                  </button>
                </div>
                <div className="v-expanded-content">
                  <motion.h2 layoutId={`title-${selectedId}`}>
                    {selectedVacancy.title}
                  </motion.h2>
                  <div className="v-tags">
                    <span>
                      <IoCashOutline /> {selectedVacancy.salary}
                    </span>
                    <span>
                      <IoLocationOutline /> {selectedVacancy.loc}
                    </span>
                  </div>
                  <p className="v-desc">{selectedVacancy.desc}</p>
                  <button
                    className="btn-primary-v"
                    onClick={() => navigate("/vacancies")}
                  >
                    Подробнее <IoArrowForwardOutline />
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </section>
      <section ref={benefitsRef} className="benefits-terminal">
        <div className="ics-header">
          <span className="ics-header-label">Преимущества</span>
          <h2 className="ics-header-title">Наши условия</h2>
        </div>
        <div className="terminal-container">
          <div className="benefits-grid">
            <div className="benefits-nav">
              {BENEFITS_LOG.map((item, idx) => (
                <div
                  key={item.id}
                  className={`nav-item ${currentStep === idx ? "active" : ""}`}
                  onClick={() => changeBenefit(idx)}
                >
                  <div className="nav-line" />
                  <span className="nav-title">{item.title}</span>
                </div>
              ))}
            </div>
            <div className="benefits-content" ref={contentRef}>
              <div className="display-box">
                <svg
                  className="benefit-icon"
                  viewBox="0 0 24 24"
                >
                  <path d={BENEFITS_LOG[currentStep]?.icon || ""} />
                </svg>
                <h2>
                  {BENEFITS_LOG[currentStep]?.title}
                </h2>
                <div
                  className="display-divider" />
                <p>
                  {BENEFITS_LOG[currentStep]?.text}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section ref={roadmapRef} className="roadmap_section">
        <div className="roadmap-header">
          <span className="ics-header-label">Процесс</span>
          <h2 className="ics-header-title">Алгоритм трудоустройства</h2>
        </div>
        <div className="roadmap-container">
          <div className="roadmap-line"></div>
          {[
            "Войти в личный кабинет",
            "Загрузка документов",
            "Проверка СБ",
            "Медкомиссия",
            "Согласование заезда",
            "Оффер",
          ].map((step, i) => (
            <div key={i} className="roadmap-step">
              <div className="step-number">0{i + 1}</div>
              <div className="step-content">
                <h3>{step}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
