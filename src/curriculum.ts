import { patterns } from './courseData.ts';
import { origin, roadmap } from './pages.ts';
import { interviewCatalog } from '../js/interview-catalog.js';

export const coursePages = patterns.map(pattern => ({
  path: roadmap + pattern.id + '/',
  title: pattern.title + ' in Python · Dryrun',
  heading: pattern.title,
  description: pattern.signal,
}));

const catalog = new Map(interviewCatalog.map(([number, name, key, level]) => [
  Number(number), { title: String(name), slug: String(key), difficulty: String(level) },
]));

export function practiceProblem(id: number) {
  const problem = catalog.get(id);
  if (!problem) throw Error('Problem outside Interview 150: ' + id);
  return problem;
}

export function courseSchema(path: string) {
  const page = coursePages.find(p => p.path === path);
  return {
    '@type': 'LearningResource', isAccessibleForFree: true,
    learningResourceType: page ? 'Worked example' : 'Study guide',
    educationalLevel: page ? 'Beginner to intermediate' : 'Beginner',
    teaches: page ? page.heading : ['Python foundations', ...patterns.map(p => p.title)],
    ...(page ? { isPartOf: { '@type': 'LearningResource', name: 'Python DSA roadmap', url: origin + roadmap } }
      : { hasPart: coursePages.map(p => ({ '@type': 'LearningResource', name: p.heading, url: origin + p.path })) }),
  };
}
