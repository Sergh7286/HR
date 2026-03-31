import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import beton from "./images/beton.png";
import jbk from "./images/jbk.png";
import armatura from "./images/armatura.png";
import tt from "./images/tt.png";
import svarka from "./images/svarka.png";

gsap.registerPlugin(ScrollTrigger);

export default function VacancyScene() {
  const sectionRef = useRef(null);
  const cardsRef = useRef([]);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const cards = cardsRef.current.filter(Boolean);
      if (cards.length < 2) return;
      gsap.set(cards, { position: "absolute", inset: 0, zIndex: (i) => i });
      gsap.set(cards.slice(1), { autoAlpha: 0, yPercent: 100 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "+=" + (cards.length - 1) * 50 + "%",
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          snap: {
            snapTo: 0.2,
            duration: 1,
            delay: 0,
            ease: "power1.inOut"
          },
        },
      });

      cards.forEach((card, i) => {
        if (i === 0) return;

        const prevCard = cards[i - 1];
        const currentText = card.querySelector(".vacCard2__left");
        const currentImg = card.querySelector(".vacCard2__right");

        tl.to(
          prevCard,
          {
            scale: 1,
            autoAlpha: 0,
            duration: 1.5,
            ease: "power2.inOut",
          },
          i,
        )
          .to(
            card,
            {
              autoAlpha: 1,
              yPercent: 0,
              duration: 1,
              ease: "power2.inOut",
            },
            i,
          )
          .from(currentText, { x: -30, autoAlpha: 0, duration: 0.7 }, i + 0.3)
          .from(currentImg, { scale: 1.1, duration: 1 }, i);
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const data = [
    {
      id: 1,
      title: "Сварщик",
      image: svarka,
      duties: ["Сварка металлоконструкций;", "Умение работать с различными типами металлов и сплавов;", "Знание и соблюдение нормативных требований и стандартов в области сварки;"],
      requirements: ["Наличие квалификационного удостоверения по профессии сварщик;", "Опыт работы на строительных площадках, в качестве сварщика;", "Подготовка и настройка сварочного оборудования перед началом работы;"],
      conditions: ["Вахта 30/30; 45/15", "Официальное оформление по ТК РФ;", "Уровень заработной платы зависит от подтвержденного разряда;"],
    },
    {
      id: 2,
      title: "Монтажник ЖБК",
      image: jbk,
      duties: ["Сборка и монтаж крупногабаритных закладных деталей", "монтаж нестандартных металлоконструкций", " монтаж металлоконструкций облицовок"],
      requirements: ["Наличие квалификационного удостоверения по профессии монтажник ЖБК", "Такелаж и монтаж крупногабаритных МК", "Опыт работы на строительных площадках"],
      conditions: ["Вахта 30/30; 45/15", "Официальное оформление по ТК РФ;", "Уровень заработной платы зависит от подтвержденного разряда;"],
    },
    {
      id: 3,
      title: "Монтажник ТТ",
      image: tt,
      duties: ["Монтаж и установка технологических трубопроводов в соответствии с проектной документацией и нормативными требованиями", "Проведение предварительных измерений и подготовка трубопроводных систем к монтажу", "Участие в испытаниях и наладке трубопроводных систем"],
      requirements: ["Наличие квалификационного удостоверения по профессии монтажник ТТ", "Знание нормативных требований и стандартов в области монтажа трубопроводов", "Опыт работы на строительных площадках"],
      conditions: ["Вахта 30/30; 45/15", "Официальное оформление по ТК РФ;", "Уровень заработной платы зависит от подтвержденного разряда;"],
    },
    {
      id: 4,
      title: "Бетонщик",
      image: beton,
      duties: ["Укладка бетонной смеси в колонны, стены и плиты.", "Опалубка", "Уход за бетоном"],
      requirements: ["Наличие удостоверения бетонщика", "Опыт укладки бетонной смеси в колонны, стены, балки, плиты", "Опыт работы на строительных площадках"],
      conditions: ["Вахта 30/30; 45/15", "Официальное оформление по ТК РФ;", "Уровень заработной платы зависит от подтвержденного разряда;"],
    },
    {
      id: 5,
      title: "Арматурщик",
      image: armatura,
      duties: ["Вязка арматуры", "Установка и разборка опалубки средней сложности и поддерживающих лесов", "Владеть приемами сборки и установки простой арматуры"],
      requirements: ["Наличие удостоверения бетонщика/арматурщика", "Навык резки, гибки и вязки арматуры, а также сборки каркасов;", "Опыт работы на строительных площадках"],
      conditions: ["Вахта 30/30; 45/15", "Официальное оформление по ТК РФ;", "Уровень заработной платы зависит от подтвержденного разряда;"],
    },
  ];


  return (
    <section className="vacStack" ref={sectionRef}>
      <div className="vacStack__stage">
        {data.map((v, idx) => (
          <article
            key={v.title}
            className="vacCard2"
            ref={(el) => {
              cardsRef.current[idx] = el;
            }}
          >
            <div className="vacCard2__left">
              <h2 className="vacCard2__title">{v.title}</h2>
              <div className="vacCard2__block">
                <div className="vacCard2__subtitle">Обязанности:</div>
                <ul className="vacCard2__list">
                  {v.duties.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="vacCard2__block">
                <div className="vacCard2__subtitle">Требования:</div>
                <ul className="vacCard2__list">
                  {v.requirements.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="vacCard2__block">
                <div className="vacCard2__subtitle">Условия:</div>
                <ul className="vacCard2__list">
                  {v.conditions.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
              <div className="vacCard2__actions">
                <button className="vacCard2__btn" type="button">
                  Откликнуться
                </button>
              </div>
            </div>

            <div className="vacCard2__right" aria-hidden="true">
              <img className="vacCard2__imgGlow" src={v.image} alt="" />
              <img
                className="vacCard2__img"
                src={v.image}
                alt=""
                onLoad={() => ScrollTrigger.refresh()}
              />
              <div className="vacCard2__shade" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}