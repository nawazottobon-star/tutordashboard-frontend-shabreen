import React, { useState, useRef } from "react";
import styles from "./WaveGallery.module.css";
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  BarChart3,
  AlertTriangle,
  Mail,
  LayoutGrid,
  Activity
} from "lucide-react";
import realGapAdmin from "@/assets/images/real_gap_admin.png";
import realGapVisibility from "@/assets/images/real_gap_visibility.png";
import realGapRevenue from "@/assets/images/real_gap_revenue.png";
import realGapContent from "@/assets/images/real_gap_content.png";
import supportLatencyGap from "@/assets/images/support_latency_gap.png";
import insightGapNoise from "@/assets/images/insight_gap_noise_overload.png";
import content from "@/content/content.json";

interface Challenge {
  id: number;
  label: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  image: string;
}

const challenges: Challenge[] = content.sections.intelligenceGap.challenges.map((c, i) => ({
  ...c,
  icon: [
    <EyeOff className="w-8 h-8" />,
    <BarChart3 className="w-8 h-8" />,
    <AlertTriangle className="w-8 h-8" />,
    <Mail className="w-8 h-8" />,
    <LayoutGrid className="w-8 h-8" />,
    <Activity className="w-8 h-8" />
  ][i],
  image: [
    realGapAdmin,
    realGapVisibility,
    realGapRevenue,
    realGapContent,
    supportLatencyGap,
    insightGapNoise
  ][i]
}));

const WaveGallery: React.FC = () => {
  const [activeCardId, setActiveCardId] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (id: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setActiveCardId(id);
    }, 300);
  };

  const handleMouseLeave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveCardId(null);
  };

  const handleNav = (direction: "next" | "prev", e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveCardId((prev) => {
      const current = prev ?? (direction === "next" ? 0 : 1);
      if (direction === "next") {
        const next = current + 1;
        return next > challenges.length ? 1 : next;
      } else {
        const prevId = current <= 1 ? challenges.length : current - 1;
        return prevId;
      }
    });
  };

  return (
    <section id="gap" className={styles.galleryWrapper}>
      <div className={styles.intro}>
        <span className={styles.badge}>{content.sections.intelligenceGap.badge}</span>
        <h2 className={styles.introTitle}>
          {content.sections.intelligenceGap.title.split('Gap')[0]} <span className={styles.highlight}>Gap</span> {content.sections.intelligenceGap.title.split('Gap')[1]}
        </h2>
      </div>

      <div
        className={styles.galleryContainer}
        data-has-active={activeCardId !== null}
      >
        <button
          className={`${styles.navButton} ${styles.prevButton}`}
          onClick={(e) => handleNav("prev", e)}
          aria-label="Previous challenge"
        >
          <ChevronLeft />
        </button>

        <button
          className={`${styles.navButton} ${styles.nextButton}`}
          onClick={(e) => handleNav("next", e)}
          aria-label="Next challenge"
        >
          <ChevronRight />
        </button>

        {challenges.map((item) => (
          <div
            key={item.id}
            className={styles.card}
            data-active={activeCardId === item.id}
            onMouseEnter={() => handleMouseEnter(item.id)}
            onMouseLeave={handleMouseLeave}
          >
            <div
              className={styles.imageLayer}
              style={{ backgroundImage: `url(${item.image})` }}
            />
            <div className={styles.overlay} />

            <div className={styles.iconWrapper}>
              <div className={styles.iconInner}>
                {item.icon}
              </div>
            </div>

            <div className={styles.content}>
              <span className={styles.label}>Friction Point: {item.label}</span>
              <h3 className={styles.title}>{item.title}</h3>
              <p className={styles.description}>{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WaveGallery;
