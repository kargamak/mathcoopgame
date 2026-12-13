import data from './templatesData.json';
import type { Difficulty, Template } from './types';

export const TEMPLATES = data as Template[];
export const TEMPLATE_MAP = new Map(TEMPLATES.map(template => [template.id, template]));

function metadata(label: string, description: string) {
  return { label, description, maxLevel: 5, questionsPerLevel: 5 };
}

export const DIFFICULTY_META = {
  kolay: metadata('Kolay', 'Toplama, çıkarma ve çarpma ile başlayın.'),
  orta: metadata('Orta', 'Tam bölünen sayıları bulun.'),
  zor: metadata('Zor', 'Parantez içindeki işlemleri birlikte çözün.'),
  usta: metadata('Usta', 'Beş rakamla çok adımlı denklemleri çözün.'),
} satisfies Record<Difficulty, ReturnType<typeof metadata>>;
