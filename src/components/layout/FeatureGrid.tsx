import {
  Users,
  BarChart3,
  MousePointer2,
  Sparkles,
  ShieldAlert,
  TrendingUp
} from 'lucide-react';
import styles from './FeatureGrid.module.css';
import content from '@/content/content.json';

interface Feature {
  id: number;
  title: string;
  desc: string;
  icon: React.ReactNode;
}

const features: Feature[] = content.sections.ecosystem.features.map((f, i) => ({
  id: i + 1,
  ...f,
  icon: [
    <Users className="w-6 h-6" />,
    <BarChart3 className="w-6 h-6" />,
    <MousePointer2 className="w-6 h-6" />,
    <Sparkles className="w-6 h-6" />,
    <ShieldAlert className="w-6 h-6" />,
    <TrendingUp className="w-6 h-6" />
  ][i]
}));

const FeatureGrid: React.FC = () => {
  return (
    <div className={styles.gridContainer}>
      {features.map((feature) => (
        <div key={feature.id} className={styles.card}>
          <div className={styles.slideOverlay} />

          <div className={styles.contentWrapper}>
            <div className={styles.iconContainer}>
              <div className={styles.iconCircle}>
                {feature.icon}
              </div>
            </div>

            <h4 className={styles.title}>{feature.title}</h4>
            <p className={styles.description}>{feature.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FeatureGrid;
