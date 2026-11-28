export const SITE_TITLE = 'Blog ColaboRHa';
export const SITE_DESCRIPTION =
  'Benefícios corporativos sem complicação: conteúdo para quem cuida do RH e para quem usa os benefícios no dia a dia.';
export const COMPANY_URL = 'https://colaborha.com.br/';
export const DIAGNOSTICO_URL = 'https://colaborha.com.br/#diagnostico';

export const CATEGORIES = [
  'Benefícios',
  'Saúde e Bem-estar',
  'Legislação e Compliance',
  'Gestão de RH',
  'Custos e Reajustes',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
