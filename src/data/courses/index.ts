import course_101 from './course_101.json';
import course_102 from './course_102.json';
import course_103 from './course_103.json';
import course_104 from './course_104.json';
import course_105 from './course_105.json';
import course_106 from './course_106.json';
import course_107 from './course_107.json';
import course_108 from './course_108.json';
import course_109 from './course_109.json';
import course_110 from './course_110.json';

export const COURSE_REGISTRY: Record<string, any> = {
  'course_101': course_101,
  'course_102': course_102,
  'course_103': course_103,
  'course_104': course_104,
  'course_105': course_105,
  'course_106': course_106,
  'course_107': course_107,
  'course_108': course_108,
  'course_109': course_109,
  'course_110': course_110
};

export const ALL_COURSES = Object.values(COURSE_REGISTRY);
