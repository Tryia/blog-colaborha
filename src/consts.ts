export const SITE_TITLE = 'Blog ColaboRHa';
// Título da home (50 a 60 caracteres) e descrição padrão (120 a 160 caracteres).
export const HOME_TITLE = 'Blog ColaboRHa | Benefícios corporativos sem complicação';
export const SITE_DESCRIPTION =
  'Saúde, odonto, PAT, VT, seguros e reajustes explicados sem complicação, para quem cuida do RH e para quem usa os benefícios no dia a dia.';
export const DEFAULT_OG_IMAGE = '/og-default.png';
export const COMPANY_URL = 'https://colaborha.com.br/';
export const DIAGNOSTICO_URL = 'https://colaborha.com.br/#diagnostico';
export const CONTATO_URL = 'https://colaborha.com.br/contato';

// Canais oficiais, os mesmos publicados em colaborha.com.br.
export const CONTACT_EMAIL = 'contato@colaborha.com.br';
export const WHATSAPP_NUMBER = '+55 11 97373-4772';
export const WHATSAPP_URL = 'https://wa.me/5511973734772';
export const SOCIAL = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/company/colaborha-br/' },
  { name: 'Instagram', url: 'https://www.instagram.com/colaborha.br/' },
  { name: 'Facebook', url: 'https://www.facebook.com/colaborha.br' },
] as const;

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
