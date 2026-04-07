import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import styles from './OperationalJourney.module.css';
import content from '@/content/content.json';

const OperationalJourney: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"]
  });

  const pathLength = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  const steps = content.sections.journey.steps;

  return (
    <section id="process" ref={containerRef} className={styles.sectionContainer}>
      <div className={styles.backgroundAtmosphere}>
        <div className={styles.gridPattern} />
        <div className={styles.glowTop} />
        <div className={styles.glowBottom} />
      </div>

      <div className={styles.contentWrapper}>
        <div className={styles.header}>
          <motion.span 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={styles.badge}
          >
            {content.sections.journey.badge}
          </motion.span>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className={styles.title}
          >
            {content.sections.journey.titlePrefix} <span className={styles.highlight}>{content.sections.journey.titleHighlight}</span> {content.sections.journey.titleSuffix}
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className={styles.subline}
          >
            {content.sections.journey.subline}
          </motion.p>
        </div>

        <div className={styles.pipelineContainer}>
          {/* Animated Connection Line - Desktop Only */}
          <svg className={styles.svgConnection} viewBox="0 0 1000 40">
            <path d="M 0 20 L 1000 20" className={styles.basePath} />
            <motion.path 
              d="M 0 20 L 1000 20" 
              className={styles.activePath}
              style={{ pathLength }}
            />
          </svg>

          {steps.map((step, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15 }}
              className={styles.stepNode}
            >
              <div className={styles.nodeCard}>
                <div className={styles.stepIndicator}>
                  <span className={styles.stepNumber}>0{index + 1}</span>
                </div>
                
                <h4 className={styles.stepTitle}>{step.title}</h4>
                <p className={styles.stepDesc}>{step.description}</p>
                
                <div className={styles.hoverAccent} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OperationalJourney;
